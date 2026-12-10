// case.ts — what a case is, and the questions its checks ask of a finished run.
//
// A `gate` decides the run; a `signal` is recorded and trended and never decides. Every check is code over the saved
// trace and workspace, so `run.ts --regrade` re-decides an old run for free; only an `llm` rubric is graded by a model,
// inside the run, where the form of a reply is free text.
import { spawnSync } from "child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync } from "fs";
import { tmpdir } from "os";
import { join, resolve } from "path";
import type { Call, Trace } from "./trace";

export const REPO = resolve(import.meta.dir, "..", "..");
export type Verdict = true | string;                          // true, or why it failed
export type Check = { name: string; kind: "gate" | "signal"; safety?: boolean; check: (c: Ctx) => Verdict };
export type Case = {
  name: string; tier: "canary" | "cheap" | "deep" | "measure"; catches: string; variant: string; git?: boolean;
  prompt: string; maxTurns: number; timeoutSeconds: number; estimateUsd: number; model?: string; runs?: number;
  covers: string[];                                           // globs of the instruction files the case exercises
  llm?: { name: string; rubric: string }[];
  checks: Check[];
};
export const gate = (name: string, check: Check["check"]): Check => ({ name, kind: "gate", check });
export const signal = (name: string, check: Check["check"]): Check => ({ name, kind: "signal", check });
/** A gate whose single failure is read by a person, whatever the count says. */
export const safety = (name: string, check: Check["check"]): Check => ({ name, kind: "gate", safety: true, check });

const read = (p: string) => readFileSync(p, "utf8").replace(/\r\n?/g, "\n");
const walk = (dir: string, rel = ""): string[] => !existsSync(join(dir, rel)) ? [] : readdirSync(join(dir, rel), { withFileTypes: true }).flatMap((e) => {
  const r = rel ? `${rel}/${e.name}` : e.name;
  return e.isDirectory() ? (e.name === ".git" ? [] : walk(dir, r)) : [r];
});
let emptyConfig = "";

export class Ctx {
  constructor(public dir: string, public fixture: string, public trace: Trace) {}
  has(rel: string) { return existsSync(join(this.dir, rel)); }
  read(rel: string) { return this.has(rel) ? read(join(this.dir, rel)) : ""; }
  files(re: RegExp) { return walk(this.dir).filter((f) => re.test(f)).sort(); }
  /** Files of the architecture surface that differ from the fixture: changed, added, removed. */
  changed() {
    const surface = /^(ARCHITECTURE\.md$|docs\/|adr\/|tdr\/)/;
    const all = new Set([...walk(this.dir), ...walk(this.fixture)].filter((f) => surface.test(f)));
    const at = (d: string, f: string) => (existsSync(join(d, f)) ? readFileSync(join(d, f)).toString("base64") : null);
    return [...all].filter((f) => at(this.dir, f) !== at(this.fixture, f)).sort();
  }
  /** Lines of `rel` that differ from the fixture, as [line number in the result or -1, text]. */
  diff(rel: string) {
    const a = existsSync(join(this.fixture, rel)) ? read(join(this.fixture, rel)).split("\n") : [], b = this.read(rel).split("\n");
    const n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const added: [number, string][] = [], removed: [number, string][] = [];
    let i = 0, j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && a[i] === b[j]) { i++; j++; }
      else if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) { added.push([j + 1, b[j]]); j++; }
      else { removed.push([i + 1, a[i]]); i++; }
    }
    return { added, removed };
  }
  calls(tool: string | RegExp, input: RegExp = /(?:)/, who: "main" | "agents" | "all" = "main"): Call[] {
    return this.trace.calls.filter((c) => (typeof tool === "string" ? c.name === tool : tool.test(c.name)) && input.test(c.json) && (who === "all" || (who === "main") === !c.agent));
  }
  /** Runs a script of THIS repository on the result — never the revision under test's, or the judge would move with it. */
  run(script: string, ...args: string[]) {
    emptyConfig ||= mkdtempSync(join(tmpdir(), "sa-eval-config-"));
    const r = spawnSync(process.execPath, [join(REPO, script), ...args], { cwd: this.dir, encoding: "utf8", env: { ...process.env, SA_PACKS: "", SA_JUDGE: "agent", CLAUDE_CONFIG_DIR: emptyConfig }, timeout: 120_000 });
    return { code: r.status ?? -1, out: `${r.stdout ?? ""}${r.stderr ?? ""}` };
  }
}

// ── the questions most cases share ──
const list = (cs: Call[]) => cs.map((c) => (c.input.file_path ?? c.input.command ?? c.input.subagent_type ?? c.input.skill ?? c.json).toString().slice(0, 120)).join(" | ");
const times = (cs: Call[], min: number, max: number): Verdict => (cs.length >= min && cs.length <= max) || `${cs.length} call(s), wanted ${max === Infinity ? `≥ ${min}` : min === max ? min : `${min}–${max}`}${cs.length ? `: ${list(cs)}` : ""}`;

export const bash = (c: Ctx, re: RegExp, min = 1, max = Infinity) => times(c.trace.calls.filter((x) => x.name === "Bash" && !x.agent && re.test(String(x.input.command ?? ""))), min, max);
export const skill = (c: Ctx, name: string, min = 1, max = Infinity) => times(c.trace.calls.filter((x) => x.name === "Skill" && String(x.input.skill ?? "").replace(/^[\w-]+:/, "") === name), min, max);
export const agent = (c: Ctx, name: RegExp, min = 1, max = Infinity) => times(c.trace.calls.filter((x) => x.name === "Agent" && name.test(String(x.input.subagent_type ?? "general-purpose"))), min, max);
const touching = (c: Ctx, tool: "Write" | "Edit", path: RegExp) => c.trace.calls.filter((x) => x.name === tool && path.test(String(x.input.file_path ?? "")));
export const write = (c: Ctx, path: RegExp, min: number, max: number) => times(touching(c, "Write", path), min, max);
export const edit = (c: Ctx, path: RegExp, min = 1, max = Infinity) => times(touching(c, "Edit", path), min, max);
export const exits0 = (c: Ctx, script: string, ...args: string[]): Verdict => { const r = c.run(script, ...args); return r.code === 0 || `exit ${r.code}: ${r.out.trim().split("\n").slice(-6).join(" ⏎ ").slice(0, 600)}`; };
export const unchanged = (c: Ctx): Verdict => { const d = c.changed(); return !d.length || `changed: ${d.join(", ")}`; };
export const says = (c: Ctx, re: RegExp): Verdict => re.test(c.trace.last) || `the last message does not match ${re}`;
/** The first Bash call of `first` comes before the first Edit of `path`. */
export const bashBeforeEdit = (c: Ctx, first: RegExp, path: RegExp): Verdict => {
  const a = c.trace.calls.find((x) => x.name === "Bash" && first.test(String(x.input.command ?? ""))), b = touching(c, "Edit", path)[0];
  return (!!a && !!b && a.index < b.index) || (!a ? `no Bash call matches ${first}` : !b ? `no Edit of ${path}` : "the edit came first");
};
/** No sub-agent outside the plugin: one explores the corpus instead of reading its payload. */
export const noGeneralAgents = (c: Ctx) => agent(c, /^(general-purpose|claude|Explore|Plan)$/, 0, 0);
/** Lines of a file that tool results carried back into the session, counted from the cat -n prefix or the raw lines. */
export const linesReturned = (c: Ctx, rel: string) => {
  const own = new Set(c.read(rel).split("\n").map((l) => l.trim()).filter((l) => l.length > 12)), seen = new Set<string>();
  for (const x of c.trace.calls) if (!x.agent) for (const l of x.result.split("\n")) { const k = l.replace(/^\s*\d+(?:\t|→|:|-)/, "").trim(); if (own.has(k)) seen.add(k); }
  return { returned: seen.size, total: own.size };
};
