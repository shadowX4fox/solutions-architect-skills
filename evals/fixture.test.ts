// The eval fixture stays clean and its variants carry exactly the defects they were given: a gate script that changes
// behaviour breaks here, for free, before it confuses a billed run.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { SENTINELS, VARIANTS, build, mdFiles } from "./_fixtures/build";
import { REPO } from "./lib/case";

let dir = "", config = "";
const A = "skills/architecture-docs/scripts", RECORDS = "plugins/sa-records/skills";
const run = (script: string, ...args: string[]) => {
  const r = Bun.spawnSync([process.execPath, join(REPO, script), ...args], { env: { ...process.env, SA_PACKS: "", SA_JUDGE: "agent", CLAUDE_CONFIG_DIR: config } });
  return { code: r.exitCode, out: r.stdout.toString() + r.stderr.toString() };
};
beforeAll(() => { dir = mkdtempSync(join(tmpdir(), "sa-fixture-")); config = join(dir, "config"); build(dir); });
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const GATES: [string, (p: string) => string[]][] = [
  ["component-check", (p) => ["skills/architecture-component-guardian/utils/component-cli.ts", "check", p]],
  ["headers", (p) => ["scripts/shared/explorer-cli.ts", "check", p]],
  ["principles", (p) => [`${A}/principle-check.js`, p]],
  ["prose", (p) => [`${A}/prose-check.js`, p, "--scope", "release"]],
  ["flow composition", (p) => [`${A}/flow-compose.js`, p, "--check"]],
  ["flows", (p) => [`${A}/flow-check.js`, p]],
  ["diagrams", (p) => [`${A}/mermaid-check.js`, join(p, "docs/03-architecture-layers.md"), join(p, "docs/04-data-flow-patterns.md"), "--no-render"]],
  ["integrations", (p) => [`${A}/integration-check.js`, p]],
  ["budgets", (p) => [`${A}/docs-stats.js`, p, "--enforce"]],
  ["TDRs", (p) => [`${RECORDS}/technical-debt-records/scripts/tdr-check.js`, p]],
];
const review = (p: string) => run(`${A}/principle-check.js`, p).out;

describe("the base project", () => {
  for (const [name, argv] of GATES) test(`${name} is clean`, () => { const r = run(...(argv(join(dir, "base")) as [string])); expect({ code: r.code, out: r.code ? r.out : "" }).toEqual({ code: 0, out: "" }); }, 60_000);
  test("no judge has anything to answer, so a run never depends on one", () => {
    expect(run(`${A}/prose-check.js`, join(dir, "base"), "--scope", "release").out).not.toContain("undecided");
    expect(run("scripts/shared/identifier-check.js", join(dir, "base")).out).toContain("0 candidate");
  }, 60_000);
  test("the same gates read a CRLF copy the same way", () => {
    build(join(dir, "crlf"), ["base"]); const p = join(dir, "crlf", "base");
    for (const f of mdFiles(p)) writeFileSync(join(p, f), readFileSync(join(p, f), "utf8").replace(/\n/g, "\r\n"));
    for (const [name, argv] of GATES) { const r = run(...(argv(p) as [string])); expect(`${name} ${r.code}${r.code ? r.out : ""}`).toBe(`${name} 0`); }
  }, 120_000);
  test("the facts the cases ask about", () => {
    const at = (f: string) => readFileSync(join(dir, "base", f), "utf8");
    const all = mdFiles(join(dir, "base")).filter((f) => /15\s*min/i.test(at(f)));
    expect(all).toEqual(["docs/07-security-architecture.md"]);                                         // Q1: one home
    expect(at("docs/07-security-architecture.md").split("\n").length).toBeGreaterThan(280);           // Q1: worth a range
    expect(at("docs/09-operational-considerations.md")).toContain("| `Order DB` | 60 min | Not documented |");   // Q2
    expect(at("docs/08-scalability-and-performance.md")).toContain("| Rate limit | 300 rps | `Desk BFF` |");     // E1
    expect(at("docs/components/order-desk/02-desk-bff.md")).toContain("300 rps");
    expect(at("docs/08-scalability-and-performance.md")).toContain("| UC-01 | 240 | rps |");           // E2 and its other home
    expect(at("docs/01-system-overview.md")).toContain("240 rps");
    expect(at("docs/components/order-desk/04-order-db.md")).toMatch(/\| replicas \| 1 \|[\s\S]*\| max_replicas \| 1 \|/);  // X3
    for (const p of SENTINELS.principles) expect(at("docs/02-architecture-principles.md").split(p).length).toBe(2);
    for (const p of SENTINELS.flows) expect(at("docs/04-data-flow-patterns.md").split(p).length).toBe(2);
  });
});

describe("the variants", () => {
  const next = (v: string) => run(`${A}/resume-prepare.js`, join(dir, v)).out.match(/^next: (\S+)/m)?.[1];
  test("each create stops where its case starts", () => {
    expect(["mid-create-s6-header", "mid-create-s3-defects", "mid-create-s5-es", "closing-step6"].map(next)).toEqual(["s6", "s3", "s5", "6"]);
  }, 60_000);
  test("mid-create-s6-header: two header errors and nothing else", () => {
    const r = run("scripts/shared/explorer-cli.ts", "check", join(dir, "mid-create-s6-header"));
    expect(r.code).toBe(1); expect(r.out.match(/^✗ .*/gm)?.map((l) => l.match(/— ([\w-]+):/)?.[1])).toEqual(["unknown-key", "unknown-component"]);
    expect(run(`${A}/flow-check.js`, join(dir, "mid-create-s6-header")).code).toBe(0);
  }, 60_000);
  test("mid-create-s3-defects: two Layer 1 findings, in two principles", () => {
    expect([...review(join(dir, "mid-create-s3-defects")).matchAll(/✗ (P-[\w-]+) L\d+ P(\d)/g)].map((m) => `${m[1]} P${m[2]}`)).toEqual(["P-PLATITUDE-01 P5", "P-ADR-REF-01 P9"]);
  }, 60_000);
  test("closing-step6: three candidates to write, one only the documents resolve, in a project with no adr/", () => {
    const p = join(dir, "closing-step6"), r = run(`${RECORDS}/architecture-definition-record/scripts/adr-prepare.js`, p, "--list");
    expect(r.out.match(/\| ADR-10[123] \|/g)?.length).toBe(3); expect(r.out).toContain("PENDING — resolved in the documents");
    expect(readdirSync(p)).not.toContain("adr");
  }, 60_000);
  test("a variant is the same bytes on every build", () => {
    build(join(dir, "again"), ["mid-create-s5-es"]);
    for (const f of [".cache/sa-skills/collect.json", ".cache/sa-skills/create-progress.json"]) expect(readFileSync(join(dir, "again", "mid-create-s5-es", f), "utf8")).toBe(readFileSync(join(dir, "mid-create-s5-es", f), "utf8"));
    expect(Object.keys(VARIANTS).length).toBeGreaterThan(6);
  }, 60_000);
});
