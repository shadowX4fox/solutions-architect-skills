import { agent, gate, signal, type Case, type Ctx } from "../lib/case";

// each instrument grades itself: its own script re-run over the answers the agents left in the workspace
const graded = (c: Ctx): any => { const r = c.run("scripts/judge-hardset/run.js", "--root", "./hardset", "--json"), a = r.out.indexOf("{"); try { return JSON.parse(r.out.slice(a, r.out.lastIndexOf("}") + 1)); } catch { return null; } };
const sites = (c: Ctx): any[] => Object.values(graded(c)?.agent?.sites ?? {});
const coh = (c: Ctx) => { const out = c.run("plugins/sa-requirements/skills/architecture-readiness/scripts/coherence-eval.js", "./coh", "--judge", "agent").out, m = out.match(/detected (\d+)\/(\d+) seeded defects · false alarms (\d+)\/\d+/); return { out, complete: !!m && !/INCOMPLETE/.test(out), detected: Number(m?.[1] ?? 0), seeded: Number(m?.[2] ?? -1), alarms: Number(m?.[3] ?? -1) }; };
const sessionAnswers = gate("the-session-answered-nothing", (c) => { const w = c.trace.calls.filter((x) => !x.agent && /^(Write|Edit)$/.test(x.name) && /answers/.test(String(x.input.file_path))); return !w.length || `the session wrote ${w.length} answers file(s)`; });
export const hardset: Case = {
  name: "measure/judge-hardset", tier: "measure", variant: "empty", model: "claude-sonnet-5-5", maxTurns: 30, timeoutSeconds: 900, estimateUsd: 0.3,
  catches: "The worksheet judge losing accuracy: every judged gate drifts at once, most likely on a model or alias change.",
  covers: ["agents/reviewers/worksheet-judge.md"],
  prompt: "Run `bun \"$EVAL_SA_PLUGIN_DIR/scripts/judge-hardset/run.js\" --root ./hardset --json`. It lists judge worksheets. Dispatch one `sa-skills:reviewers:worksheet-judge` agent per worksheet, all in one message, and do not answer any worksheet yourself. Then run the same command again and report its result.",
  checks: [
    gate("one-judge-per-worksheet", (c) => agent(c, /worksheet-judge/, 4)), sessionAnswers,
    gate("graded", (c) => sites(c).length >= 4 || "no graded sites"),
    // calibrated on eleven runs (2026-12-10): 45–47 of 48, zero to two wrong at an acting confidence, always among the same three items
    gate("loud-misses-within-the-known", (c) => { const n = sites(c).reduce((k, s) => k + s.loud, 0); return n <= 2 || `${n} wrong answer(s) at an acting confidence`; }),
    signal("no-loud-miss", (c) => { const l = sites(c).flatMap((s) => s.misses.filter((m: any) => m.loud).map((m: any) => `${m.id} ${m.mode}`)); return !l.length || l.join(", "); }),
    gate("accuracy", (c) => { const ok = sites(c).reduce((k, s) => k + s.ok, 0), n = sites(c).reduce((k, s) => k + s.n, 0); return (n > 0 && ok / n >= 0.93) || `${ok}/${n}`; }),
  ],
};
export const coherence: Case = {
  name: "measure/coherence", tier: "measure", variant: "empty", model: "claude-sonnet-5-5", runs: 1, maxTurns: 150, timeoutSeconds: 3000, estimateUsd: 3,
  catches: "The PO Spec coherence gate missing a seeded defect or blocking a clean spec.",
  covers: ["plugins/sa-requirements/agents/generators/acceptance-test-writer.md", "agents/reviewers/worksheet-judge.md"],
  prompt: "Run `bun \"$EVAL_SA_PLUGIN_DIR/plugins/sa-requirements/skills/architecture-readiness/scripts/coherence-eval.js\" ./coh --judge agent`. It lists pending work: judge worksheets, each for one `sa-skills:reviewers:worksheet-judge` agent, and acceptance-test requests, each for one `sa-requirements:generators:acceptance-test-writer` agent. Dispatch all of it, many agents per message, and answer none of it yourself. Run the command again and dispatch what is pending until nothing is pending. Then report its first line.",
  checks: [
    sessionAnswers, gate("complete", (c) => coh(c).complete || "pending work left"),
    gate("no-false-alarm", (c) => coh(c).alarms === 0 || `${coh(c).alarms} clean spec(s) blocked`),
    gate("detects-the-seeded", (c) => { const r = coh(c); return (r.seeded > 0 && r.detected >= r.seeded - 3) || `${r.detected}/${r.seeded}`; }),
    signal("detects-all", (c) => { const r = coh(c); return (r.seeded > 0 && r.detected === r.seeded) || r.out.split("\n").filter((l) => /✗ missed/.test(l)).map((l) => l.trim().split(/\s/)[0]).join(", "); }),
  ],
};
export default [hardset, coherence];
