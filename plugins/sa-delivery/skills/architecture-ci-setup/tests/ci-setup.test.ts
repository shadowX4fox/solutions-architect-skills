// ci-setup.js — the CI/CD of an architecture and of a service repository built from it: the workflows from the plugin's
// templates (written, pin moved, never over changes of their own unless named), the binding and the IDE's MCP server, and
// the repositories' settings read through gh. Synthetic repositories (Order Desk, Hub API) in a temporary directory.
import { describe, test, expect, beforeEach, afterAll } from "bun:test";
import { mkdirSync, rmSync, writeFileSync, readFileSync, existsSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";
import { spawnSync } from "child_process";

// eslint-disable-next-line @typescript-eslint/no-var-requires
const C = require("../scripts/ci-setup.js");
const TMP = join(tmpdir(), `sa-ci-setup-test-${process.pid}`);
process.env.GIT_CEILING_DIRECTORIES = TMP;
const ARCH = join(TMP, "order-desk"), SVC = join(TMP, "hub-api");
const w = (root: string, rel: string, body: string) => { mkdirSync(join(root, rel, ".."), { recursive: true }); writeFileSync(join(root, rel), body, "utf-8"); };
const git = (root: string, ...a: string[]) => spawnSync("git", ["-C", root, ...a], { encoding: "utf8" });
const repo = (root: string, slug: string) => { mkdirSync(root, { recursive: true }); git(root, "init", "-q", "-b", "main"); git(root, "remote", "add", "origin", `https://github.com/acme/${slug}.git`); };

// gh as GitHub answers it: per repository its variables, secrets and labels; the workflow permission
type Repo = { vars?: Record<string, string>; secrets?: string[]; labels?: string[]; canPr?: boolean; runners?: { name: string; status: string; labels: string[] }[]; protection?: any; architecture?: string; workflows?: Record<string, string>; public?: boolean; policies?: any[] | "error"; reviewRuns?: string[] };
const calls: string[][] = [];
const fakeGh = (repos: Record<string, Repo>) => (args: string[]) => {
  calls.push(args);
  const ok = (v: any) => ({ status: 0, stdout: JSON.stringify(v), stderr: "" });
  const r = repos[args[args.indexOf("-R") + 1]] || {};
  if (args[0] === "variable" && args[1] === "set") { (r.vars ||= {})[args[2]] = args[args.indexOf("--body") + 1]; return ok(null); }
  if (args[0] === "api" && /^repos\/[^/]+\/[^/]+$/.test(args[1])) { const x = repos[args[1].slice(6)] || {};
    return ok({ default_branch: "main", ...(x.public === undefined ? {} : { visibility: x.public ? "public" : "private", private: !x.public }) }); }
  if (args[0] === "api" && /actions\/policies\?/.test(args[1])) { const x = repos[args[1].split("/").slice(1, 3).join("/")] || {};
    // as GitHub lists them: without conditions and rules, which come one policy at a time
    return x.policies === "error" ? { status: 1, stdout: "", stderr: "gh: Not Found (HTTP 404)" }
      : ok({ total_count: (x.policies || []).length, policies: (x.policies || []).map(({ conditions, rules, ...p }: any, i: number) => ({ id: i + 1, ...p })) }); }
  if (args[0] === "api" && /actions\/policies\/\d+$/.test(args[1])) { const x = repos[args[1].split("/").slice(1, 3).join("/")] || {};
    const p = Array.isArray(x.policies) && x.policies[Number(args[1].split("/").pop()) - 1];
    return p ? ok({ id: Number(args[1].split("/").pop()), ...p }) : { status: 1, stdout: "", stderr: "HTTP 404" }; }
  if (args[0] === "api" && /actions\/workflows\/architecture-review\.yml\/runs\?/.test(args[1])) { const x = repos[args[1].split("/").slice(1, 3).join("/")] || {};
    return ok({ workflow_runs: (x.reviewRuns || []).map((conclusion, i) => ({ conclusion, html_url: `https://gh/run/${i}` })) }); }
  if (args[0] === "api" && args.includes("-X") && args.some((x) => /branches\/main\/protection/.test(x))) return ok(null);
  if (args[0] === "api" && /branches\/main\/protection/.test(args[1])) { const x = repos[args[1].split("/").slice(1, 3).join("/")] || {};
    return x.protection ? ok(x.protection) : { status: 1, stdout: "", stderr: "gh: Branch not protected (HTTP 404)" }; }
  if (args[0] === "api" && /contents\/ARCHITECTURE\.md$/.test(args[1])) { const x = repos[args[1].split("/").slice(1, 3).join("/")];
    return x && x.architecture ? { status: 0, stdout: Buffer.from(x.architecture).toString("base64") + "\n", stderr: "" } : { status: 1, stdout: "", stderr: "HTTP 404" }; }
  if (args[0] === "api" && /actions\/runners$/.test(args[1])) { const x = repos[args[1].split("/").slice(1, 3).join("/")];
    return x && x.runners ? ok({ runners: x.runners.map((n) => ({ ...n, labels: n.labels.map((name) => ({ name })) })) }) : { status: 1, stdout: "", stderr: "HTTP 404" }; }
  if (args[0] === "workflow" && args[1] === "enable") { (r.workflows ||= {})[args[2]] = "active"; return ok(null); }
  if (args[0] === "api" && /actions\/workflows\/[^/]+$/.test(args[1])) { const x = repos[args[1].split("/").slice(1, 3).join("/")] || {}, f = args[1].split("/").pop()!;
    return x.workflows && x.workflows[f] ? ok({ state: x.workflows[f] }) : { status: 1, stdout: "", stderr: "HTTP 404" }; }
  if (args[0] === "variable") return ok(Object.entries(r.vars || {}).map(([name, value]) => ({ name, value })));
  if (args[0] === "secret") return ok((r.secrets || []).map((name) => ({ name })));
  if (args[0] === "label") return ok((r.labels || []).map((name) => ({ name })));
  if (args[0] === "api" && /actions\/permissions\/workflow$/.test(args[1])) return ok({ can_approve_pull_request_reviews: (repos[args[1].split("/").slice(1, 3).join("/")] || {}).canPr ?? true });
  return { status: 1, stdout: "", stderr: "unexpected" };
};
const states = (r: any) => Object.fromEntries(r.rows.map((x: any) => [x.item.split(" — ")[0], x.state]));

beforeEach(() => {
  rmSync(TMP, { recursive: true, force: true });
  repo(ARCH, "order-desk"); w(ARCH, "ARCHITECTURE.md", "<!-- ARCHITECTURE_VERSION: 1.0.0 -->\n# Order Desk\n");
  repo(SVC, "hub-api");
});
afterAll(() => rmSync(TMP, { recursive: true, force: true }));

describe("ci-setup.js architecture", () => {
  test("the four workflows are written from the templates with the plugin's pin; the index keeps no tag trigger; then current", () => {
    const gh = fakeGh({ "acme/order-desk": { vars: { SA_INDEX_PROJECT_KEY: "order-desk", SA_INDEX_SERVER: "https://idx" }, secrets: ["CLAUDE_CODE_OAUTH_TOKEN"] } });
    let r = C.architecture(ARCH, { gh, version: "9.9.9" });
    expect(states(r)[".github/workflows/architecture-gates.yml"]).toBe("✗");
    r = C.architecture(ARCH, { gh, version: "9.9.9", write: true, runner: "self-hosted,idx" });
    for (const f of ["gates", "release", "handoff", "index"]) expect(readFileSync(join(ARCH, `.github/workflows/architecture-${f}.yml`), "utf8")).toContain("SA_PLUGIN_REF: v9.9.9");
    expect(existsSync(join(ARCH, ".github/workflows/architecture-tier0.yml"))).toBe(false);   // not a RUN team
    expect(readFileSync(join(ARCH, ".github/workflows/architecture-escalations.yml"), "utf8")).toContain("event_type=architecture-escalation-closed");   // every team (10.18.0)
    const idx = readFileSync(join(ARCH, ".github/workflows/architecture-index.yml"), "utf8");
    expect(idx).not.toMatch(/^\s+tags: \['architecture-v\*'\]/m);
    expect(idx).toContain("  index:\n    runs-on: [self-hosted, idx]");
    expect(readFileSync(join(ARCH, ".github/workflows/architecture-release.yml"), "utf8")).toContain("runs-on: [self-hosted, idx]");
    r = C.architecture(ARCH, { gh, version: "9.9.9", runner: "self-hosted,idx" });
    expect(r.rows.filter((x: any) => x.item.startsWith(".github")).every((x: any) => x.state === "✓")).toBe(true);
    expect(states(r)["variable SA_INDEX_PROJECT_KEY = order-desk"]).toBe("✓");
    expect(r.rows.find((x: any) => x.item.startsWith("variable SA_HANDOFF_AUTOMERGE"))).toMatchObject({ state: "·", fix: "gh variable set SA_HANDOFF_AUTOMERGE -R acme/order-desk --body true" });
  });

  test("a pin of another version moves; a workflow with changes of its own is kept until it is named in --replace", () => {
    const gh = fakeGh({});
    C.architecture(ARCH, { gh, version: "9.9.9", write: true });
    const gates = join(ARCH, ".github/workflows/architecture-gates.yml"), handoff = join(ARCH, ".github/workflows/architecture-handoff.yml");
    writeFileSync(gates, readFileSync(gates, "utf8").replace("SA_PLUGIN_REF: v9.9.9", "SA_PLUGIN_REF: v1.0.0"));
    writeFileSync(handoff, readFileSync(handoff, "utf8") + "# our own step\n");
    let r = C.architecture(ARCH, { gh, version: "9.9.9" });
    expect(r.rows.find((x: any) => x.item.includes("architecture-gates.yml")).item).toContain("pinned to another plugin version");
    expect(r.rows.find((x: any) => x.item.includes("architecture-handoff.yml")).state).toBe("!");
    C.architecture(ARCH, { gh, version: "9.9.9", write: true });
    expect(readFileSync(gates, "utf8")).toContain("SA_PLUGIN_REF: v9.9.9");
    expect(readFileSync(handoff, "utf8")).toContain("# our own step");
    r = C.architecture(ARCH, { gh, version: "9.9.9", write: true, replace: ["architecture-handoff.yml"] });
    expect(readFileSync(handoff, "utf8")).not.toContain("# our own step");
    expect(r.rows.find((x: any) => x.item.includes("architecture-handoff.yml")).item).toContain("replaced with the template");
  });

  test("a RUN team: the Tier 0 workflow, its labels, the trusted agents tier0.auto needs, the dispatch token SA_SERVICE_REPOS needs", () => {
    w(ARCH, ".sa-skills/project.json", JSON.stringify({ support: "run", tier0: { auto: ["tdr-status"] } }));
    const gh = fakeGh({ "acme/order-desk": { vars: { SA_SERVICE_REPOS: "acme/hub-api" }, labels: ["architecture-tier0"], canPr: false } });
    const r = C.architecture(ARCH, { gh, version: "9.9.9", write: true });
    expect(existsSync(join(ARCH, ".github/workflows/architecture-tier0.yml"))).toBe(true);
    const s = states(r);
    expect(s["variable SA_TIER0_TRUSTED_AGENTS"]).toBe("✗");
    expect(s["secret SA_DISPATCH_TOKEN"]).toBe("✗");
    expect(s["setting"]).toBe("✗");
    expect(r.rows.find((x: any) => x.item.startsWith("labels")).item).toMatch(/^labels — 20 of 21 missing: architecture-escalation/);
  });

  test("no GitHub origin: said, and nothing read from gh", () => {
    git(ARCH, "remote", "set-url", "origin", "https://gitlab.example.com/acme/order-desk.git");
    const r = C.architecture(ARCH, { gh: () => { throw new Error("gh called"); }, version: "9.9.9" });
    expect(r.rows.some((x: any) => /not a GitHub repository/.test(x.item))).toBe(true);
  });
});

describe("ci-setup.js service", () => {
  const svcGh = (svc: Repo = {}, arch: Repo = {}) => fakeGh({ "acme/hub-api": svc, "acme/order-desk": arch });

  test("the binding and the IDE's MCP server: written, other servers kept, the recorded version never touched", () => {
    w(SVC, ".mcp.json", JSON.stringify({ mcpServers: { docs: { type: "http", url: "https://docs/mcp" } } }));
    w(SVC, ".architecture.json", JSON.stringify({ project: "order-desk", architecture_version: "1.0.0", pack_revision: "abc" }));
    let r = C.service(SVC, { gh: svcGh(), attended: true });
    expect(r.rows[0]).toMatchObject({ state: "✗", item: ".architecture.json — no server, component" });
    r = C.service(SVC, { gh: svcGh(), attended: true, write: true, server: "https://idx/mcp", component: "hub-api" });
    expect(JSON.parse(readFileSync(join(SVC, ".architecture.json"), "utf8"))).toEqual({ project: "order-desk", architecture_version: "1.0.0", pack_revision: "abc", server: "https://idx/mcp", component: "hub-api" });
    expect(JSON.parse(readFileSync(join(SVC, ".mcp.json"), "utf8")).mcpServers).toEqual({ docs: { type: "http", url: "https://docs/mcp" }, architecture: { type: "http", url: "https://idx/mcp" } });
    expect(existsSync(join(SVC, ".github/workflows/architecture-build.yml"))).toBe(false);   // attended: no build workflow
  });

  test("unattended with --review (11.4.0): the review holds the build agent's pull requests and the merge waits for it", () => {
    const opts = { server: "http://localhost:18080/mcp", project: "order-desk", component: "hub-api", architecture: "acme/order-desk", merge: true, review: true, tests: "Unit tests", version: "9.9.9", write: true };
    w(SVC, ".github/workflows/tests.yml", "name: Unit tests\non: [pull_request]\n");
    const r = C.service(SVC, { gh: svcGh({ vars: { SA_ARCHITECTURE_REPO: "acme/order-desk" } }), ...opts });
    expect(existsSync(join(SVC, ".github/workflows/architecture-build.yml"))).toBe(true);
    expect(readFileSync(join(SVC, ".github/workflows/architecture-review.yml"), "utf8")).toContain("SA_PLUGIN_REF: v9.9.9");
    const merge = readFileSync(join(SVC, ".github/workflows/architecture-build-merge.yml"), "utf8");
    expect(merge).toContain('workflows: ["Unit tests", "Architecture review"]');   // whichever finishes last merges
    expect(merge).toContain("statusCheckRollup");                                 // every check passed, a HELD review pending
    expect(merge).toContain("pull_request_target");                               // the review's own event
    expect(r.rows.some((x: any) => x.item.startsWith("branch protection"))).toBe(true);
    expect(r.rows.some((x: any) => x.item.startsWith("@alia's pull requests"))).toBe(false);
  });

  test("unattended: the build workflow, the merge workflow on the named test workflow, and the secrets and variables they read", () => {
    const opts = { server: "http://localhost:18080/mcp", project: "order-desk", component: "hub-api", architecture: "acme/order-desk", merge: true };
    let r = C.service(SVC, { gh: svcGh(), ...opts, write: true });
    expect(r.rows.some((x: any) => x.state === "✗" && /no test workflow named/.test(x.item))).toBe(true);
    expect(JSON.parse(readFileSync(join(SVC, ".architecture.json"), "utf8")).supervision).toBe("unattended");
    w(SVC, ".github/workflows/tests.yml", "name: Unit tests\non: [pull_request]\n");
    r = C.service(SVC, { gh: svcGh({ secrets: ["CLAUDE_CODE_OAUTH_TOKEN"] }, { vars: { SA_SERVICE_REPOS: "acme/other" }, secrets: [] }), ...opts, tests: "Unit tests", write: true });
    expect(readFileSync(join(SVC, ".github/workflows/architecture-build-merge.yml"), "utf8")).toContain('workflows: ["Unit tests"]');
    expect(existsSync(join(SVC, ".github/workflows/architecture-build.yml"))).toBe(true);
    const s = states(r);
    expect(s["secret SA_BUILD_TOKEN"]).toBe("✗");
    expect(s["variable SA_BUILD_RUNS_ON"]).toBe("✗");
    expect(s["variable SA_BUILD_AGENT"]).toBe("✗");
    const listed = r.rows.find((x: any) => /SA_SERVICE_REPOS does not list/.test(x.item));
    expect(listed.fix).toBe("gh variable set SA_SERVICE_REPOS -R acme/order-desk --body acme/other,acme/hub-api");
    expect(r.rows.some((x: any) => /no workflow named/.test(x.item))).toBe(false);
  });

  test("attaching an unattended build with --merge is full auto: --settings sets every required variable on both sides, never a secret", () => {
    w(SVC, ".github/workflows/tests.yml", "name: Tests\non: [pull_request]\n");
    const svc: Repo = { secrets: ["CLAUDE_CODE_OAUTH_TOKEN"], runners: [{ name: "box-1", status: "online", labels: ["self-hosted", "Linux", "idx"] }] };
    const arch: Repo = { vars: { SA_SERVICE_REPOS: "acme/other", SA_TIER0_TRUSTED_AGENTS: "ci-bot" }, secrets: [] };
    const gh = fakeGh({ "acme/hub-api": svc, "acme/order-desk": arch });
    const opts = { server: "http://localhost:18080/mcp", project: "order-desk", component: "hub-api", architecture: "acme/order-desk", merge: true, tests: "Tests", write: true };
    // without the values: required, with the command to run — and nothing set
    let r = C.service(SVC, { gh, ...opts });
    let s = states(r);
    expect(s["variable SA_BUILD_RUNS_ON"]).toBe("✗");
    expect(s["acme/order-desk SA_HANDOFF_AUTOMERGE"]).toBe("✗");
    expect(s["variable SA_BUILD_AGENT"]).toBe("✗");
    // the values, then --settings
    calls.length = 0;
    r = C.service(SVC, { gh, ...opts, agent: "hub-builder", runsOn: "self-hosted,idx", settings: true });
    const set = calls.filter((c) => c[0] === "variable" && c[1] === "set").map((c) => `${c[4]} ${c[2]}=${c[6]}`);
    expect(set).toEqual(expect.arrayContaining([
      'acme/hub-api SA_BUILD_RUNS_ON=["self-hosted","idx"]', "acme/hub-api SA_BUILD_AGENT=hub-builder",
      "acme/order-desk SA_SERVICE_REPOS=acme/other,acme/hub-api", "acme/order-desk SA_TIER0_TRUSTED_AGENTS=ci-bot,hub-builder", "acme/order-desk SA_HANDOFF_AUTOMERGE=true"]));
    expect(calls.some((c) => c[0] === "secret" && c[1] === "set")).toBe(false);
    s = states(r);
    expect(s["runner [self-hosted, idx]"]).toBe("✓");
    expect(r.rows.find((x: any) => x.item.startsWith("variable SA_BUILD_AGENT")).item).toMatch(/— set$/);
    expect(s["secret SA_BUILD_TOKEN"]).toBe("✗");                        // the user's, in the prompt
    expect(s["acme/order-desk has no SA_DISPATCH_TOKEN"]).toBe("✗");
    // run again: what was set reads back as done
    r = C.service(SVC, { gh, ...opts });
    s = states(r);
    for (const k of ["variable SA_BUILD_AGENT = hub-builder", "acme/order-desk SA_SERVICE_REPOS lists acme/hub-api", "acme/order-desk SA_TIER0_TRUSTED_AGENTS trusts hub-builder", "acme/order-desk SA_HANDOFF_AUTOMERGE = true"]) expect(s[k]).toBe("✓");
  });

  test("the service speaks the architecture's language: SA_DOC_LANGUAGE read from its ARCHITECTURE.md, set by --settings (10.17.0)", () => {
    const svc: Repo = { secrets: ["CLAUDE_CODE_OAUTH_TOKEN"] };
    const gh = fakeGh({ "acme/hub-api": svc, "acme/order-desk": { architecture: "<!-- ARCHITECTURE_VERSION: 1.0.0 -->\n<!-- DOC_LANGUAGE: es -->\n# Order Desk\n" } });
    const opts = { server: "https://idx/mcp", project: "order-desk", component: "hub-api", architecture: "acme/order-desk", attended: true, review: true, write: true };
    let r = C.service(SVC, { gh, ...opts });
    const row = r.rows.find((x: any) => x.item.startsWith("variable SA_DOC_LANGUAGE"));
    expect(row.state).toBe("✗");
    expect(row.item).toContain("the architecture is written in es");
    r = C.service(SVC, { gh, ...opts, settings: true });
    expect(svc.vars!.SA_DOC_LANGUAGE).toBe("es");
    expect(states(C.service(SVC, { gh, ...opts }))["variable SA_DOC_LANGUAGE = es"]).toBe("✓");
    // the architecture states none, or cannot be read: said, never guessed
    const quiet = fakeGh({ "acme/hub-api": { secrets: [] }, "acme/order-desk": {} });
    expect(C.service(SVC, { gh: quiet, ...opts }).rows.find((x: any) => x.item.startsWith("variable SA_DOC_LANGUAGE")).state).toBe("!");
  });

  test("attended with --review: the review workflow pinned, its variables, and the required check on the default branch", () => {
    const svc: Repo = { secrets: ["CLAUDE_CODE_OAUTH_TOKEN"], runners: [{ name: "box-2", status: "online", labels: ["self-hosted", "idx"] }] };
    const gh = fakeGh({ "acme/hub-api": svc, "acme/order-desk": {} });
    const opts = { server: "http://localhost:18080/mcp", project: "order-desk", component: "hub-api", architecture: "acme/order-desk", attended: true, review: true, version: "9.9.9", write: true };
    let r = C.service(SVC, { gh, ...opts });
    const yml = readFileSync(join(SVC, ".github/workflows/architecture-review.yml"), "utf8");
    expect(yml).toContain("SA_PLUGIN_REF: v9.9.9");
    expect(existsSync(join(SVC, ".github/workflows/architecture-build.yml"))).toBe(false);   // attended: no build
    expect(JSON.parse(readFileSync(join(SVC, ".architecture.json"), "utf8")).supervision).toBeUndefined();
    let s = states(r);
    expect(s["variable SA_REVIEW_RUNS_ON"]).toBe("✗");
    expect(s["variable SA_ARCHITECTURE_REPO"]).toBe("✗");
    const prot = (x: any) => r.rows.find((y: any) => y.item.startsWith("branch protection"));
    expect(prot(r)).toMatchObject({ state: "✗", item: expect.stringContaining("not required (the branch is not protected)") });
    expect(r.rows.some((x: any) => /SA_BUILD_TOKEN|SA_HANDOFF_AUTOMERGE|SA_TIER0_TRUSTED_AGENTS/.test(x.item))).toBe(false);  // the unattended pair's, not this
    // a closed escalation reaches the review's re-check through the architecture's SA_SERVICE_REPOS (10.18.0)
    expect(r.rows.find((x: any) => String(x.item).startsWith("acme/order-desk SA_SERVICE_REPOS"))).toMatchObject({ state: "✗", item: expect.stringContaining("only on the hourly sweep"), fix: "gh variable set SA_SERVICE_REPOS -R acme/order-desk --body acme/hub-api" });
    expect(r.rows.find((x: any) => String(x.item).includes("has no SA_DISPATCH_TOKEN")).item).toContain("closed escalation");
    calls.length = 0;
    r = C.service(SVC, { gh, ...opts, runsOn: "self-hosted,idx", settings: true });
    expect(calls.some((c) => c.join(" ") === "api -X PUT repos/acme/hub-api/branches/main/protection -F required_status_checks[strict]=false -F required_status_checks[contexts][]=Architecture review -F enforce_admins=true -F required_pull_request_reviews=null -F restrictions=null")).toBe(true);
    expect(calls.filter((c) => c[0] === "variable" && c[1] === "set").map((c) => `${c[2]}=${c[6]}`)).toEqual(expect.arrayContaining(['SA_REVIEW_RUNS_ON=["self-hosted","idx"]', "SA_ARCHITECTURE_REPO=acme/order-desk"]));
    s = states(r);
    expect(s["runner [self-hosted, idx]"]).toBe("✓");
    expect(r.rows.find((y: any) => y.item.startsWith("branch protection")).item).toBe('branch protection — "Architecture review" required, enforced for admins on main — set');
    // a protection that already requires checks: the review is added to them, nothing else touched
    svc.protection = { required_status_checks: { contexts: ["Tests"], checks: [{ context: "Tests" }] } };
    calls.length = 0;
    C.service(SVC, { gh, ...opts, settings: true });
    expect(calls.filter((c) => c.includes("-X")).map((c) => c.join(" "))).toEqual(["api -X POST repos/acme/hub-api/branches/main/protection/required_status_checks/contexts -f contexts[]=Architecture review"]);
    svc.protection = { required_status_checks: { contexts: ["Tests", "Architecture review"] } };
    expect(C.service(SVC, { gh, ...opts }).rows.find((y: any) => y.item.startsWith("branch protection"))).toMatchObject({ state: "✓", item: 'branch protection — "Architecture review" required on main' });
  });

  test("a schedule GitHub disabled after 60 days without activity is a required row, enabled by --settings (#20)", () => {
    const svc: Repo = { secrets: ["CLAUDE_CODE_OAUTH_TOKEN"], vars: { SA_ARCHITECTURE_REPO: "acme/order-desk" } };
    const gh = fakeGh({ "acme/hub-api": svc, "acme/order-desk": {} });
    const opts = { server: "https://idx/mcp", project: "order-desk", component: "hub-api", architecture: "acme/order-desk", attended: true, review: true, write: true };
    const wf = (r: any) => r.rows.find((x: any) => x.item.startsWith("workflow architecture-review.yml"));
    expect(wf(C.service(SVC, { gh, ...opts })).state).toBe("·");   // not pushed yet
    svc.workflows = { "architecture-review.yml": "disabled_inactivity" };
    expect(wf(C.service(SVC, { gh, ...opts }))).toMatchObject({ state: "✗", item: expect.stringContaining("60 days"), fix: "gh workflow enable architecture-review.yml -R acme/hub-api" });
    expect(wf(C.service(SVC, { gh, ...opts, settings: true }))).toMatchObject({ state: "✓", item: "workflow architecture-review.yml — enabled — set" });
    expect(wf(C.service(SVC, { gh, ...opts }))).toMatchObject({ state: "✓", item: "workflow architecture-review.yml — active" });
    svc.workflows = { "architecture-review.yml": "disabled_manually" };
    calls.length = 0;
    expect(wf(C.service(SVC, { gh, ...opts, settings: true })).state).toBe("!");   // someone's choice: reported, never undone
    expect(calls.some((c) => c[0] === "workflow")).toBe(false);
  });

  test("a public repository: GitHub's default event policy blocks pull_request_target — a ✗ row with the setting, never changed (#30)", () => {
    const svc: Repo = { secrets: ["CLAUDE_CODE_OAUTH_TOKEN"], vars: { SA_ARCHITECTURE_REPO: "acme/order-desk" } };
    const gh = fakeGh({ "acme/hub-api": svc, "acme/order-desk": {} });
    const opts = { server: "https://idx/mcp", project: "order-desk", component: "hub-api", architecture: "acme/order-desk", attended: true, review: true, write: true };
    const pol = (r: any) => r.rows.find((x: any) => x.item.startsWith("Actions event policy"));
    expect(pol(C.service(SVC, { gh, ...opts }))).toBeUndefined();   // private, or visibility unknown: no default applies
    svc.public = true; svc.reviewRuns = ["startup_failure"];
    const none = pol(C.service(SVC, { gh, ...opts }));
    expect(none.state).toBe("✗");
    expect(none.item).toContain("none: GitHub's default for a public repository blocks pull_request_target");
    expect(none.item).toContain("its last pull request run: startup_failure, https://gh/run/0");
    expect(none.fix).toContain("Settings → Actions → Policies");
    expect(none.fix).toContain("pull_request_target, repository_dispatch, schedule, workflow_dispatch");
    expect(none.apply).toBeUndefined();   // the owner's decision: --settings never makes it
    calls.length = 0;
    C.service(SVC, { gh, ...opts, settings: true });
    expect(calls.some((c) => c.includes("-X") && c.some((x) => /actions\/policies/.test(x)))).toBe(false);
    const rule = (events: string[]) => [{ type: "restrict_action_events", parameters: { allowed_events: events } }];
    const all = ["pull_request_target", "repository_dispatch", "schedule", "workflow_dispatch"];
    svc.policies = [{ name: "events", enforcement: "active", source_type: "Repository", rules: rule(["push", "pull_request"]) }];
    expect(pol(C.service(SVC, { gh, ...opts }))).toMatchObject({ state: "✗", item: expect.stringContaining('"events" (Repository) does not allow pull_request_target') });
    svc.policies = [{ name: "review", enforcement: "active", conditions: { workflow_path: { include: [".github/workflows/architecture-review.yml"] } }, rules: rule(all) }];
    expect(pol(C.service(SVC, { gh, ...opts }))).toMatchObject({ state: "✓", item: 'Actions event policy — "review" allows pull_request_target' });
    svc.policies = [{ name: "review", enforcement: "active", conditions: { workflow_path: { include: [".github/workflows/**"] } }, rules: rule(["pull_request_target"]) }];
    expect(pol(C.service(SVC, { gh, ...opts }))).toMatchObject({ state: "!", item: expect.stringContaining("not repository_dispatch, schedule, workflow_dispatch") });
    // a policy for other files, or a disabled one, does not govern the review: the default still does
    svc.policies = [{ name: "build", enforcement: "active", conditions: { workflow_path: { include: [".github/workflows/build.yml"] } }, rules: rule(all) },
      { name: "off", enforcement: "disabled", rules: rule(all) }];
    expect(pol(C.service(SVC, { gh, ...opts })).item).toContain("none:");
    // the template the plugin ships is the policy that passes
    const tpl = JSON.parse(readFileSync(join(__dirname, "..", "..", "architecture-index-export", "ci", "service", "architecture-review.policy.json"), "utf8"));
    svc.policies = [tpl];
    expect(pol(C.service(SVC, { gh, ...opts }))).toMatchObject({ state: "✓", item: 'Actions event policy — "architecture-review" allows pull_request_target' });
    expect(none.fix).toContain("architecture-review.policy.json");
    svc.policies = "error";
    expect(pol(C.service(SVC, { gh, ...opts }))).toMatchObject({ state: "✗", item: expect.stringContaining("not readable") });
  });

  test("--mention: @alia with the architecture on either kind of service; the stock claude.yml kept beside it (10.20.0, 10.20.1)", () => {
    const stock = "name: Claude Code\non:\n  issue_comment:\n    types: [created]\njobs:\n  claude:\n    steps:\n      - uses: anthropics/claude-code-action@v1\n";
    const review = "name: Claude Code Review\non:\n  pull_request:\njobs:\n  r:\n    steps:\n      - uses: anthropics/claude-code-action@v1\n        with:\n          prompt: review\n";
    w(SVC, ".github/workflows/claude.yml", stock);
    w(SVC, ".github/workflows/claude-code-review.yml", review);
    const svc: Repo = { secrets: ["CLAUDE_CODE_OAUTH_TOKEN"], runners: [{ name: "box-1", status: "online", labels: ["self-hosted", "idx"] }] };
    const opts = { server: "http://localhost:18080/mcp", project: "order-desk", component: "hub-api", attended: true, mention: true, runsOn: "self-hosted,idx", write: true };
    const r = C.service(SVC, { gh: svcGh(svc), ...opts });
    const yml = readFileSync(join(SVC, ".github/workflows/architecture-mention.yml"), "utf8");
    // inline JSON: the action merges its own inline config with another and drops a file path beside it (10.20.2)
    expect(yml).toContain("--mcp-config '${{ steps.mcp.outputs.config }}'");
    expect(yml).not.toMatch(/--mcp-config [^'\n]*mcp\.json/);
    expect(yml).toContain("never state that you read the build pack unless get_build_pack answered");
    expect(yml).toContain("get_build_pack");
    expect(yml).toContain("preview_escalation");
    expect(yml).toMatch(/^\s*trigger_phrase: '@alia'/m);
    expect(yml).toMatch(/^\s*branch_prefix: alia\//m);
    expect(yml).not.toContain("'@claude'");
    expect(readFileSync(join(import.meta.dir, "../../architecture-index-export/ci/service/architecture-build-merge.yml"), "utf8")).toContain('case "$BRANCH" in alia/*|claude/*)');   // never merged on its own, whoever opens it
    expect(yml).not.toMatch(/^\s*prompt:/m);   // tag mode: the mention is the instruction, BUILD.md the standing rules
    expect(yml.match(/author_association\)/g)!.length).toBe(4);   // nobody else's comment queues a job on a runner of yours
    expect(existsSync(join(SVC, ".github/workflows/architecture-review.yml"))).toBe(false);   // attended without --review
    expect(existsSync(join(SVC, ".github/workflows/claude.yml"))).toBe(true);
    const dup = r.rows.find((x: any) => x.item.includes("claude.yml"));
    expect(dup.state).toBe("·"); expect(dup.fix).toBeUndefined();   // its own phrase: nothing runs twice
    expect(r.rows.some((x: any) => x.item.includes("claude-code-review.yml"))).toBe(false);   // a review with its own prompt answers no mention
    const runsOn = r.rows.find((x: any) => x.item.startsWith("variable SA_MENTION_RUNS_ON")), runner = r.rows.find((x: any) => x.item.startsWith("runner"));
    expect(runsOn.state).toBe("✗"); expect(runsOn.fix).toContain('["self-hosted","idx"]');
    expect(runner.state).toBe("✓"); expect(runner.item).toContain("box-1 online");
    expect(r.rows.find((x: any) => x.item.startsWith("secret CLAUDE_CODE_OAUTH_TOKEN")).item).toBe("secret CLAUDE_CODE_OAUTH_TOKEN — @alia");
    const merged = r.rows.find((x: any) => x.item.startsWith("@alia's pull requests"));
    expect(merged.state).toBe("·"); expect(merged.item).toContain("--review adds it");
    // unattended: beside the build, its token row names both
    const u = C.service(SVC, { gh: svcGh(svc), server: "http://localhost:18080/mcp", project: "order-desk", component: "hub-api", mention: true, write: true });
    expect(existsSync(join(SVC, ".github/workflows/architecture-build.yml"))).toBe(true);
    expect(u.rows.find((x: any) => x.item.startsWith("secret CLAUDE_CODE_OAUTH_TOKEN")).item).toBe("secret CLAUDE_CODE_OAUTH_TOKEN — the build, @alia");
    expect(u.rows.find((x: any) => x.item.startsWith("variable SA_MENTION_RUNS_ON")).item).toContain("localhost");
  });

  test("a self-hosted runner that is not registered, or offline, is a required row", () => {
    const gh = (runners: any) => fakeGh({ "acme/hub-api": { vars: { SA_BUILD_RUNS_ON: '["self-hosted","idx"]' }, runners }, "acme/order-desk": {} });
    const opts = { server: "http://localhost:18080/mcp", project: "order-desk", component: "hub-api", write: true };
    expect(C.service(SVC, { gh: gh([]), ...opts }).rows.find((x: any) => x.item.startsWith("runner")).item).toContain("none registered on this repository");
    expect(C.service(SVC, { gh: gh([{ name: "box-1", status: "offline", labels: ["self-hosted", "idx"] }]), ...opts }).rows.find((x: any) => x.item.startsWith("runner"))).toMatchObject({ state: "✗", item: expect.stringContaining("box-1 offline") });
  });
});
