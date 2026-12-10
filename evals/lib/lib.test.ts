import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { dirname, join } from "path";
import { Ctx, agent, bash, bashBeforeEdit, edit, gate, linesReturned, safety, signal, skill, unchanged, write } from "./case";
import { abbreviated } from "../cases/analysis";
import { scaffoldOf } from "./stage";
import { parseTrace } from "./trace";
import { againstBaseline, caseVerdict, compareArms, decide, type Run } from "./verdict";

const use = (id: string, name: string, input: unknown, parent: string | null = null, model = "claude-opus-5-5") => JSON.stringify({ type: "assistant", parent_tool_use_id: parent, message: { model, content: [{ type: "tool_use", id, name, input }] } });
const result = (id: string, text: string) => JSON.stringify({ type: "user", message: { content: [{ type: "tool_result", tool_use_id: id, content: [{ type: "text", text }] }] } });
const TRACE = [
  use("1", "Skill", { skill: "sa-skills:architecture-docs" }),
  use("2", "Bash", { command: "bun x/explorer-cli.ts check ." }), result("2", "✗ docs/a.md"),
  use("3", "Agent", { subagent_type: "sa-skills:reviewers:worksheet-judge" }), use("4", "Write", { file_path: "/w/answers.json" }, "3", "claude-haiku-5-5"),
  use("5", "Edit", { file_path: "/w/docs/a.md" }),
  "not json",
  JSON.stringify({ type: "result", subtype: "success", result: "Done.", num_turns: 4, total_cost_usd: 0.3 }),
].join("\n");

describe("trace", () => {
  const t = parseTrace(TRACE);
  test("calls in order, a sub-agent's under its type, results attached", () => {
    expect(t.calls.map((c) => [c.name, c.agent])).toEqual([["Skill", null], ["Bash", null], ["Agent", null], ["Write", "sa-skills:reviewers:worksheet-judge"], ["Edit", null]]);
    expect(t.calls[1].result).toBe("✗ docs/a.md");
    expect([t.last, t.cost, t.ended, t.mainModel]).toEqual(["Done.", 0.3, "success", "claude-opus-5-5"]);
    expect(t.agentModels).toEqual({ "sa-skills:reviewers:worksheet-judge": ["claude-haiku-5-5"] });
  });
  test("a run the usage limit cut is not a success", () => expect(parseTrace(JSON.stringify({ type: "result", subtype: "success", terminal_reason: "api_error", total_cost_usd: 0 })).ended).toBe("api_error"));
  test("a CRLF trace reads the same, a cut one has no result", () => {
    expect(parseTrace(TRACE.replace(/\n/g, "\r\n")).calls.length).toBe(5);
    expect(parseTrace(TRACE.split("\n").slice(0, 3).join("\n")).ended).toBe("no result");
  });
});

describe("the questions a check asks", () => {
  let d = "", c: Ctx;
  const put = (f: string, t: string) => { mkdirSync(dirname(join(d, f)), { recursive: true }); writeFileSync(join(d, f), t); };
  beforeAll(() => {
    d = mkdtempSync(join(tmpdir(), "sa-ctx-"));
    const long = (n: number) => Array.from({ length: n }, (_, i) => `line number ${i} of the file`).join("\n");
    put("fx/docs/a.md", long(10)); put("fx/docs/b.md", "same"); put("fx/notes.txt", "x");
    put("ws/docs/a.md", long(10).replace("line number 3 ", "line number three ")); put("ws/docs/b.md", "same"); put("ws/docs/c.md", "new"); put("ws/.cache/x", "y");
    c = new Ctx(join(d, "ws"), join(d, "fx"), parseTrace([TRACE, use("6", "Read", { file_path: "/w/docs/a.md" }), result("6", "     1\tline number 0 of the file\n     2\tline number 1 of the file")].join("\n")));
  });
  afterAll(() => rmSync(d, { recursive: true, force: true }));
  test("changed lists the architecture surface only: edited and new, never the cache", () => { expect(c.changed()).toEqual(["docs/a.md", "docs/c.md"]); expect(unchanged(c)).toBe("changed: docs/a.md, docs/c.md"); });
  test("diff gives the line", () => expect(c.diff("docs/a.md")).toEqual({ added: [[4, "line number three of the file"]], removed: [[4, "line number 3 of the file"]] }));
  test("counts by skill, command, agent and path", () => {
    expect([skill(c, "architecture-docs"), bash(c, /check/), agent(c, /worksheet-judge/, 1, 1), edit(c, /a\.md$/), write(c, /docs\//, 0, 0)]).toEqual([true, true, true, true, true]);
    expect(bash(c, /nothing/)).toBe("0 call(s), wanted ≥ 1"); expect(agent(c, /general-purpose/, 0, 0)).toBe(true);
  });
  test("order", () => { expect(bashBeforeEdit(c, /check/, /a\.md$/)).toBe(true); expect(bashBeforeEdit(c, /never/, /a\.md$/)).toContain("no Bash call"); });
  test("how much of a file came back", () => expect(linesReturned(c, "docs/a.md")).toEqual({ returned: 2, total: 10 }));
});

const runOf = (name: string, n: number, pass: boolean, extra: Partial<Run> = {}): Run => ({ case: name, n, valid: true, pass, costUsd: 0.5, calls: 10, ended: "success", models: {}, dir: `/r/${n}`,
  checks: [{ name: "g", kind: "gate", safety: true, pass, detail: pass ? "" : "wrote" }, { name: "s", kind: "signal", safety: false, pass: n % 2 === 0, detail: "" }], ...extra });
const arm = (passes: number, runs: number) => caseVerdict("a/b", Array.from({ length: runs }, (_, i) => runOf("a/b", i + 1, i < passes)));
describe("verdict", () => {
  test("the rule", () => {
    expect([[3, 3], [2, 3], [1, 3], [0, 3], [0, 1], [0, 0]].map(([p, n]) => decide(p, n))).toEqual(["pass", "suspect", "regression", "regression", "regression", "void"]);
    expect([[8, 8], [7, 8], [6, 8], [5, 8]].map(([p, n]) => decide(p, n))).toEqual(["pass", "pass", "pass", "regression"]);
  });
  test("an invalid run is never counted; a failed safety gate names its run; a signal never decides", () => {
    const v = caseVerdict("a/b", [runOf("a/b", 1, true), runOf("a/b", 2, true), runOf("a/b", 3, false), runOf("a/b", 4, false, { valid: false })]);
    expect([v.verdict, v.passes, v.runs, v.safety, v.signals]).toEqual(["suspect", 2, 3, ["g, run 3 — /r/3"], { s: "1/3" }]);
  });
  test("two revisions", () => {
    const o = (b: [number, number], c: [number, number]) => compareArms(arm(...b), arm(...c)).outcome;
    expect([o([3, 3], [3, 3]), o([1, 3], [2, 3]), o([3, 3], [2, 3]), o([3, 3], [1, 3]), o([8, 8], [7, 8]), o([3, 3], [0, 0])]).toEqual(["no evidence of harm", "no evidence of harm", "recheck", "regression", "recheck", "void"]);
  });
  test("against the baseline: a moved suite, a cost that grew, a model that drifted", () => {
    const b = { model: "m", claudeVersion: "", plugin: "", date: "", cases: { "a/b": { suite: "x", passes: 6, runs: 6, costUsd: 0.2, calls: 10, models: { judge: ["haiku-5-5"] }, signals: {} } } };
    expect(againstBaseline(arm(3, 3), "x", { judge: ["haiku-6"] }, b)).toEqual(["cost $0.20 → $0.50, over 1.5× the baseline", "model drift: judge ran on haiku-6, the baseline on haiku-5-5"]);
    expect(againstBaseline(arm(3, 3), "y", {}, b)[0]).toContain("re-baseline"); expect(againstBaseline(arm(3, 3), "y", {}, null)).toEqual(["no baseline for this case"]);
  });
});
test("a scaffold quotes its paths", () => {
  const c = { name: "a/b", tier: "cheap", variant: "base", prompt: "", maxTurns: 1, timeoutSeconds: 1, estimateUsd: 0, catches: "", covers: [], checks: [gate("a", () => true), signal("b", () => true), safety("c", () => true)] } as const;
  expect(scaffoldOf(c as any, "/tmp/it's here")).toContain(`cp -R '/tmp/it'\\''s here/base'/. .`);
  expect(c.checks.map((k) => [k.kind, !!k.safety])).toEqual([["gate", false], ["signal", false], ["gate", true]]);
});
test("an abbreviated component is caught, infrastructure that is no component is not", () => {
  expect(abbreviated(["Order DB", "Production region (single)", "Order DB primary", "Outbox poller", "Desk backend"], ["Order DB", "Desk BFF", "Outbox Relay"])).toEqual(["Outbox poller", "Desk backend"]);
});
