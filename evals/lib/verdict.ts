// verdict.ts — from graded runs to a decision. Pure: no file, no process.
import type { Case } from "./case";

export type CheckResult = { name: string; kind: "gate" | "signal"; safety: boolean; pass: boolean; detail: string };
export type Run = { case: string; n: number; valid: boolean; invalid?: string; pass: boolean; checks: CheckResult[]; costUsd: number; calls: number; ended: string; models: Record<string, string[]>; dir: string };
export type CaseVerdict = { case: string; verdict: "pass" | "suspect" | "regression" | "void"; passes: number; runs: number; safety: string[]; failures: Record<string, string[]>; signals: Record<string, string>; costUsd: number; calls: number };

const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : 0; };

/** The rule (README § What a verdict means): all pass → pass; 2 of 3 → suspect, five more; ≥ 3 failures in 8 → regression. */
export function decide(passes: number, runs: number): CaseVerdict["verdict"] {
  if (!runs) return "void";
  if (passes === runs) return "pass";
  const failed = runs - passes;
  if (runs < 3) return "regression";
  if (runs <= 4) return failed === 1 ? "suspect" : "regression";
  return failed / runs >= 0.3 ? "regression" : "pass";
}
export function caseVerdict(name: string, all: Run[]): CaseVerdict {
  const runs = all.filter((r) => r.case === name && r.valid), passes = runs.filter((r) => r.pass).length;
  const failures: Record<string, string[]> = {}, seen: Record<string, [number, number]> = {}, safety: string[] = [];
  for (const r of runs) for (const c of r.checks) {
    if (c.kind === "signal") { const s = (seen[c.name] ??= [0, 0]); s[1]++; if (c.pass) s[0]++; continue; }
    if (c.pass) continue;
    (failures[c.name] ??= []).push(`run ${r.n}: ${c.detail}`);
    if (c.safety) safety.push(`${c.name}, run ${r.n} — ${r.dir}`);
  }
  return { case: name, verdict: decide(passes, runs.length), passes, runs: runs.length, safety, failures,
    signals: Object.fromEntries(Object.entries(seen).map(([k, [a, b]]) => [k, `${a}/${b}`])), costUsd: median(runs.map((r) => r.costUsd)), calls: median(runs.map((r) => r.calls)) };
}
/** Two revisions, the same suite, the same day. Three runs cannot prove equivalence: the good outcome is "no evidence of harm". */
export function compareArms(base: CaseVerdict, cand: CaseVerdict): { case: string; outcome: "no evidence of harm" | "recheck" | "regression" | "void"; line: string } {
  const b = base.runs - base.passes, c = cand.runs - cand.passes;
  const rb = base.runs ? b / base.runs : 0, rc = cand.runs ? c / cand.runs : 0;
  const outcome = !base.runs || !cand.runs ? "void" : rc <= rb ? "no evidence of harm" : c - b >= 2 && rc - rb >= 0.25 ? "regression" : "recheck";
  return { case: cand.case, outcome, line: `base ${base.passes}/${base.runs} · candidate ${cand.passes}/${cand.runs} · $${base.costUsd.toFixed(2)} → $${cand.costUsd.toFixed(2)} · ${base.calls} → ${cand.calls} calls` };
}

export type Baseline = { model: string; claudeVersion: string; plugin: string; date: string; cases: Record<string, { suite: string; passes: number; runs: number; costUsd: number; calls: number; models: Record<string, string[]>; signals: Record<string, string> }> };
export const admission = (c: Case) => (c.tier === "cheap" ? 6 : c.runs ?? 3);
/** What to say of a verdict beside the stored baseline: never a decision, except that a moved suite cannot be compared. */
export function againstBaseline(v: CaseVerdict, suite: string, models: Record<string, string[]>, b: Baseline | null): string[] {
  const x = b?.cases[v.case]; if (!x) return ["no baseline for this case"];
  const out: string[] = [];
  if (x.suite !== suite) out.push("the case or its fixture changed since the baseline — cost and calls are not comparable; re-baseline");
  else for (const k of ["costUsd", "calls"] as const) if (x[k] && v[k] > 1.5 * x[k]) out.push(`${k === "calls" ? "calls" : "cost"} ${k === "calls" ? `${x.calls} → ${v.calls}` : `$${x.costUsd.toFixed(2)} → $${v.costUsd.toFixed(2)}`}, over 1.5× the baseline`);
  for (const [a, ms] of Object.entries(models)) if (x.models[a] && x.models[a].join() !== ms.join()) out.push(`model drift: ${a} ran on ${ms.join(", ")}, the baseline on ${x.models[a].join(", ")}`);
  return out;
}
