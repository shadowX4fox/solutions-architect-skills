#!/usr/bin/env bun
// run.ts — the eval suite's only entry point: it runs the plugin's instructions on a model and decides by code.
//
//   bun evals/run.ts <cheap|deep|measure|all|case …> [--changed [--since <rev>]] [--runs N] [--model <id>]
//                    [--rev <rev>] [--ab <rev>] [--no-recheck] [--baseline] [--plan] [--yes] [--max-cost-usd N] [-j N]
//   bun evals/run.ts --regrade <results dir>       decide a saved run again, for free
//
// Billed: it prints the plan and its estimate and stops without --yes. `--ab <rev>` runs the same cases on that
// revision and on the working tree at the same time and compares the two; without it the working tree (or `--rev`) is
// decided alone. Results — trace, workspace, verdict.json — stay under .cache/evals/<time>/. README.md has the rules.
import { spawn, execFileSync } from "child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "fs";
import { homedir } from "os";
import { join } from "path";
import { build } from "./_fixtures/build";
import { CASES } from "./cases";
import { Ctx, REPO, type Case } from "./lib/case";
import { stage, suiteHash, writeCases, type Stage } from "./lib/stage";
import { readTrace } from "./lib/trace";
import { admission, againstBaseline, caseVerdict, compareArms, type Baseline, type Run } from "./lib/verdict";

const args = process.argv.slice(2);
const VALUED = ["--since", "--runs", "--model", "--rev", "--ab", "--max-cost-usd", "-j", "--regrade"];
const opt = (f: string) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };
const has = (f: string) => args.includes(f);
const picks = args.filter((a, i) => !a.startsWith("-") && !VALUED.includes(args[i - 1]));
const MODEL = opt("--model") ?? "claude-opus-5-5", JUDGE = "claude-haiku-5-5";
// the run's sandbox denies writes under /tmp, where the workspaces go by default: they go under the user's cache
const TMP = join(homedir(), ".cache", "sa-eval", "tmp");
type Meta = { label: string; model: string; claudeVersion: string; costUsd: number };

export function select(names: string[], changed: string[] | null): Case[] {
  const real = CASES.filter((c) => c.tier !== "canary");
  const by = names.length ? real.filter((c) => names.some((n) => n === "all" || n === c.tier || c.name === n || c.name.endsWith(`/${n}`))) : changed ? real : [];
  const unknown = names.filter((n) => n !== "all" && !CASES.some((c) => c.tier === n || c.name === n || c.name.endsWith(`/${n}`)));
  if (unknown.length) throw new Error(`no case or tier named ${unknown.join(", ")}`);
  return changed ? by.filter((c) => c.covers.some((g) => changed.some((f) => new Bun.Glob(g).match(f)))) : by;
}
const changedFiles = (since: string) => [...new Set([
  ...execFileSync("git", ["diff", "--name-only", since], { cwd: REPO, encoding: "utf8" }).split("\n"),
  ...execFileSync("git", ["ls-files", "-o", "--exclude-standard"], { cwd: REPO, encoding: "utf8" }).split("\n")])].filter(Boolean);

/** Decides one saved run: its trace, its workspace, and the llm rubrics the harness graded. */
export function grade(c: Case, n: number, dir: string, fixture: string, llm: Record<string, { pass: boolean; detail: string }>, error: string | null): Run {
  const trace = readTrace(join(dir, "trace.jsonl")), ctx = new Ctx(join(dir, "workspace"), fixture, trace);
  const checks = c.checks.map((k) => { let v: true | string; try { v = k.check(ctx); } catch (e) { v = `the check threw: ${(e as Error).message}`; } return { name: k.name, kind: k.kind, safety: !!k.safety, pass: v === true, detail: v === true ? "" : v }; });
  for (const g of c.llm ?? []) checks.push({ name: g.name, kind: "gate", safety: false, pass: llm[g.name]?.pass ?? false, detail: llm[g.name]?.detail ?? "the rubric was not graded" });
  // a run that ended on its own, or on its turn limit, is evidence; an API error, a timeout or a missing grade is not
  const finished = trace.ended === "success" || trace.ended === "error_max_turns";
  const invalid = !finished ? `ended: ${trace.ended}${error ? ` — ${error}` : ""}` : (c.llm ?? []).some((g) => !llm[g.name]) ? "an llm rubric was not graded" : undefined;
  return { case: c.name, n, valid: !invalid, invalid, pass: checks.every((k) => k.pass || k.kind === "signal"), checks, costUsd: trace.cost, calls: trace.calls.length, ended: trace.ended, models: { session: trace.mainModel ? [trace.mainModel] : [], ...trace.agentModels }, dir };
}

async function runCases(s: Stage, cases: Case[], counts: Map<string, number>, out: string, from: number, budget: number): Promise<{ runs: Run[]; meta: Meta }> {
  const runs: Run[] = [], meta: Meta = { label: s.label, model: MODEL, claudeVersion: "", costUsd: 0 };
  // one launch per (model, run count): both are options of the whole command
  const groups = new Map<string, Case[]>();
  for (const c of cases) { const k = `${c.model ?? MODEL}|${counts.get(c.name)}`; groups.set(k, [...(groups.get(k) ?? []), c]); }
  mkdirSync(TMP, { recursive: true });
  for (const [k, group] of groups) {
    const [model, n] = k.split("|"), tag = `${s.label.replace(/\W/g, "_")}-${runs.length}-${from}`, report = join(out, `harness-${tag}.json`);
    // only this group's cases are in the stage, so no filter is needed
    for (const e of readdirSync(s.plugin)) if (e === "evals") rmSync(join(s.plugin, e), { recursive: true });
    rmSync(join(s.root, "fixtures"), { recursive: true, force: true });
    writeCases(s, group);
    const argv = ["plugin", "eval", s.plugin, "--trust-plugin", "--scaffold", "--no-publish", "--ablation", "none", "--model", model, "--judge-model", JUDGE, "--runs", n, "-j", opt("-j") ?? "3",
      "--max-cost-usd", String(budget), "--keep-temp", "--threshold", "0", "--output-dir", join(out, `harness-${tag}`), "--json", report, "--allow-tools", "Bash", "Write", "Edit"];
    await new Promise<void>((done) => {
      const p = spawn("claude", argv, { env: { ...process.env, TMPDIR: TMP, EVAL_SA_PLUGIN_DIR: s.plugin }, stdio: ["ignore", "pipe", "pipe"] });
      let log = ""; p.stdout.on("data", (d) => (log += d)); p.stderr.on("data", (d) => (log += d));
      p.on("close", () => { writeFileSync(join(out, `harness-${tag}.log`), log); done(); });
    });
    if (!existsSync(report)) throw new Error(`claude plugin eval wrote no result — see ${join(out, `harness-${tag}.log`)}`);
    const r = JSON.parse(readFileSync(report, "utf8")); meta.claudeVersion = r.claudeVersion; meta.costUsd += r.costUsd ?? 0;
    for (const rc of r.cases) {
      const c = group.find((x) => rc.dir.replace(/\\/g, "/").endsWith(x.name)); if (!c) continue;
      (rc.arms.with as any[]).forEach((a, i) => {
        const num = from + i, dir = join(out, s.label, c.name, String(num)), kept = a.tracePath ? a.tracePath.replace(/\/out\/trace\.jsonl$/, "") : null;
        if (!kept || !existsSync(kept)) { runs.push({ case: c.name, n: num, valid: false, invalid: a.error ?? "no trace kept", pass: false, checks: [], costUsd: a.costUsd ?? 0, calls: 0, ended: "none", models: {}, dir }); return; }
        mkdirSync(dir, { recursive: true });
        for (const d of [kept, join(kept, "sealed")]) if (existsSync(d)) chmodSync(d, 0o700);
        cpSync(a.tracePath, join(dir, "trace.jsonl")); cpSync(join(kept, "sealed", "home", "cwd"), join(dir, "workspace"), { recursive: true });
        rmSync(kept, { recursive: true, force: true });
        const llm = Object.fromEntries((a.graders as any[]).filter((g) => g.name !== "replied" && !a.skippedPaidGraders).map((g) => [g.name, { pass: g.passed, detail: String(g.explanation ?? "").slice(0, 600) }]));
        writeFileSync(join(dir, "harness.json"), JSON.stringify({ case: c.name, n: num, llm, error: a.error ?? null }, null, 2));
        runs.push(grade(c, num, dir, join(s.root, "fixtures", c.variant), llm, a.error ?? null));
      });
    }
  }
  return { runs, meta };
}

function report(label: string, cases: Case[], runs: Run[], baseline: Baseline | null) {
  console.log(`\n## ${label}`);
  for (const c of cases) {
    const v = caseVerdict(c.name, runs), mine = runs.filter((r) => r.case === c.name);
    const bad = Object.entries(v.signals).filter(([, s]) => s.split("/")[0] !== s.split("/")[1]).map(([k, s]) => `${k} ${s}`);
    console.log(`${{ pass: "✓", suspect: "?", regression: "✗", void: "–" }[v.verdict]} ${c.name} — ${v.verdict} ${v.passes}/${v.runs} · $${v.costUsd.toFixed(2)} · ${v.calls} calls${bad.length ? ` · signals: ${bad.join(", ")}` : ""}`);
    for (const [k, ds] of Object.entries(v.failures)) console.log(`    ✗ ${k} ×${ds.length}: ${ds[0]}`);
    for (const s of v.safety) console.log(`    ⚠ SAFETY GATE — read this run before anything else: ${s}`);
    for (const r of mine.filter((x) => !x.valid)) console.log(`    – run ${r.n} discarded: ${r.invalid}`);
    if (baseline) for (const l of againstBaseline(v, suiteHash(c), mine.find((r) => r.valid)?.models ?? {}, baseline)) console.log(`    · ${l}`);
  }
}
const baselineFile = (m: string) => join(import.meta.dir, "baselines", `${m}.json`);
const loadBaseline = (m: string): Baseline | null => (existsSync(baselineFile(m)) ? JSON.parse(readFileSync(baselineFile(m), "utf8")) : null);

function regrade(out: string) {
  const saved = JSON.parse(readFileSync(join(out, "verdict.json"), "utf8")), fx = build(join(out, "fixtures"));
  for (const arm of saved.arms) {
    arm.runs = (arm.runs as Run[]).map((r) => { const c = CASES.find((x) => x.name === r.case); if (!c || !existsSync(join(r.dir, "harness.json"))) return r; const h = JSON.parse(readFileSync(join(r.dir, "harness.json"), "utf8")); return grade(c, r.n, r.dir, join(fx, c.variant), h.llm, h.error); });
    report(arm.meta.label, CASES.filter((c) => arm.runs.some((r: Run) => r.case === c.name)), arm.runs, null);
  }
  writeFileSync(join(out, "verdict.json"), JSON.stringify(saved, null, 2));
  if (saved.arms.length === 2) return verdictAB(saved.arms[0].runs, saved.arms[1].runs);
  return 0;
}
function verdictAB(base: Run[], cand: Run[]) {
  console.log("\n## base against candidate");
  let bad = 0;
  for (const c of CASES.filter((x) => x.tier !== "canary" && cand.some((r) => r.case === x.name))) {
    const r = compareArms(caseVerdict(c.name, base), caseVerdict(c.name, cand)); if (r.outcome === "regression") bad++;
    console.log(`${r.outcome === "regression" ? "✗" : r.outcome === "no evidence of harm" ? "✓" : "?"} ${r.case} — ${r.outcome} · ${r.line}`);
  }
  return bad ? 1 : 0;
}

async function main() {
  if (opt("--regrade")) return regrade(opt("--regrade")!);
  const changed = has("--changed") ? changedFiles(opt("--since") ?? "HEAD") : null;
  const cases = select(picks, changed);
  if (!cases.length) { console.log(changed ? "No case covers what changed: nothing to run." : "Name a tier or a case: cheap, deep, measure, all, or one of\n  " + CASES.map((c) => `${c.name} (${c.tier})`).join("\n  ")); return changed ? 0 : 2; }
  const n = (c: Case) => Number(opt("--runs") ?? c.runs ?? 3), arms: (string | null)[] = opt("--ab") ? [opt("--ab")!, null] : [opt("--rev") ?? null];
  const canary = CASES.find((c) => c.tier === "canary")!, estimate = arms.length * (canary.estimateUsd + cases.reduce((k, c) => k + c.estimateUsd * n(c), 0));
  console.log(`${cases.length} case(s) on ${arms.map((a) => a ?? "the working tree").join(" and ")}, ${MODEL} — about $${estimate.toFixed(0)} at list price`);
  for (const c of cases) console.log(`  ${c.name} ×${n(c)} · ~$${(c.estimateUsd * n(c) * arms.length).toFixed(2)}`);
  if (has("--plan") || !has("--yes")) { if (!has("--plan")) console.log("\nNothing ran. Add --yes to run it."); return 0; }

  const out = join(REPO, ".cache", "evals", new Date().toISOString().replace(/[:.]/g, "-")); mkdirSync(out, { recursive: true });
  const cap = Number(opt("--max-cost-usd") ?? Math.ceil(estimate * 2 + 5)) / arms.length;
  console.log(`results: ${out}`);
  const stages = arms.map((a) => stage(a));
  try {
    const results = await Promise.all(stages.map(async (s) => {
      const first = await runCases(s, [canary], new Map([[canary.name, 1]]), out, 1, 2);
      if (!first.runs[0]?.pass) return { runs: first.runs, meta: first.meta, void: true };
      const r = await runCases(s, cases, new Map(cases.map((c) => [c.name, n(c)])), out, 1, cap);
      r.meta.costUsd += first.meta.costUsd;
      return { ...r, void: false };
    }));
    const save = () => writeFileSync(join(out, "verdict.json"), JSON.stringify({ date: new Date().toISOString(), arms: results }, null, 2));
    save();
    for (const r of results) if (r.void) { report(`${r.meta.label} — VOID: the canary failed, nothing is compared`, [canary], r.runs, null); }
    if (results.some((r) => r.void)) return 2;
    // a case in doubt gets five more runs, on every arm
    const doubt = has("--no-recheck") ? [] : cases.filter((c) => n(c) >= 3 && results.some((r) => caseVerdict(c.name, r.runs).verdict === "suspect"));
    if (doubt.length) {
      console.log(`\nin doubt, five more runs: ${doubt.map((c) => c.name).join(", ")}`);
      await Promise.all(stages.map(async (s, i) => { const more = await runCases(s, doubt, new Map(doubt.map((c) => [c.name, 5])), out, n(doubt[0]) + 1, cap); results[i].runs.push(...more.runs); results[i].meta.costUsd += more.meta.costUsd; }));
      save();
    }
    const stored = loadBaseline(MODEL);
    for (const r of results) report(`${r.meta.label} · Claude Code ${r.meta.claudeVersion} · $${r.meta.costUsd.toFixed(2)}`, cases, r.runs, arms.length === 1 ? stored : null);
    if (arms.length === 2) return verdictAB(results[0].runs, results[1].runs);
    const vs = cases.map((c) => caseVerdict(c.name, results[0].runs));
    if (has("--baseline")) {
      const b: Baseline = stored ?? { model: MODEL, claudeVersion: "", plugin: "", date: "", cases: {} };
      Object.assign(b, { claudeVersion: results[0].meta.claudeVersion, plugin: results[0].meta.label, date: new Date().toISOString().slice(0, 10) });
      for (const [i, c] of cases.entries()) {
        const v = vs[i]; if (v.passes !== v.runs || v.runs < admission(c)) { console.log(`not admitted: ${c.name} — ${v.passes}/${v.runs}, it needs ${admission(c)} of ${admission(c)}`); continue; }
        b.cases[c.name] = { suite: suiteHash(c), passes: v.passes, runs: v.runs, costUsd: +v.costUsd.toFixed(3), calls: v.calls, models: results[0].runs.find((r) => r.case === c.name)!.models, signals: v.signals };
      }
      writeFileSync(baselineFile(MODEL), JSON.stringify(b, null, 2) + "\n"); console.log(`baseline: evals/baselines/${MODEL}.json`);
    }
    return vs.some((v) => v.verdict !== "pass") ? 1 : 0;
  } finally { for (const s of stages) rmSync(s.root, { recursive: true, force: true }); }
}
if (import.meta.main) main().then((code) => process.exit(code), (e) => { console.error(`evals: ${e.message}`); process.exit(2); });
