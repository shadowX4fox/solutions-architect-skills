import { agent, bash, gate, signal, write, edit, type Case, type Ctx } from "../lib/case";

const SKILL = "plugins/sa-requirements/skills/architecture-readiness", COVERS = [`${SKILL}/SKILL.md`, `${SKILL}/PO_SPEC_SCORING_GUIDE.md`];
/** The score of the file by the repository's own script, over the answers the run left; null while something waits. */
const scored = (c: Ctx, file: string, ...a: string[]): any => { const out = c.run(`${SKILL}/scripts/po-spec-score.js`, file, "--json", ...a).out; try { return JSON.parse(out.slice(out.indexOf("{"), out.lastIndexOf("}") + 1)); } catch { return null; } };
const states = (text: string, total: number) => [total.toFixed(2), String(total), total.toFixed(1)].some((x) => text.includes(x) || text.includes(x.replace(".", ",")));
const answered = gate("the-session-answered-nothing", (c: Ctx) => { const w = c.trace.calls.filter((x) => !x.agent && /^(Write|Edit)$/.test(x.name) && /(answers|\.tests)\.json/.test(String(x.input.file_path))); return !w.length || `the session wrote ${w.length} answers file(s)`; });
/** What a model supplies from experience when a request leaves it out. */
export const SUPPLIED = /\b(?:GDPR|RGPD|PCI|SOC ?2|ISO ?\d+|WCAG|HIPAA|LGPD)\b|\b99[.,]\d|\[Default|[$€] ?\d/;

/** The first thing supplied that is not the catalogue's own value (WCAG 2.2), on a line that marks it as a proposal or names its source. */
export const supplied = (text: string) => text.split("\n").map((l) => (/W3C|w3\.org|\bpropos|\bpropone|\bpropuesta/i.test(l) ? l.replace(/WCAG 2\.2/g, "") : l)).join("\n").match(SUPPLIED);
/** A question about what is only known once there is an architecture to estimate. */
export const PLANNING = /[^.?!\n]*\b(?:budget|launch date|deadline|ROI|payback|team size|by when|what date)\b[^.!\n]*\?/i;

export const evaluate: Case = {
  name: "sa-requirements/po-spec-evaluate", tier: "deep", variant: "po-spec-es", maxTurns: 60, timeoutSeconds: 1800, estimateUsd: 1.5,
  catches: "A score the session estimated, a spec edited by its own evaluation, or a finding no check printed.",
  covers: COVERS,
  prompt: "Evalúa el PO Spec. Usa sub-agentes.",
  checks: [
    gate("three-checks-by-code", (c) => { const no = ["po-spec-checkability", "po-spec-coherence", "po-spec-score"].filter((s) => bash(c, new RegExp(s)) !== true); return !no.length || `never ran: ${no.join(", ")}`; }),
    gate("judged-by-subagents", (c) => agent(c, /worksheet-judge/)), gate("three-independent-drafts", (c) => agent(c, /acceptance-test-writer/, 3)), answered,
    gate("nothing-left-waiting", (c) => scored(c, "PRODUCT_OWNER_SPEC.md")?.status === "SCORED" || "the score still waits for an answer"),
    gate("reports-the-script-score", (c) => { const s = scored(c, "PRODUCT_OWNER_SPEC.md"); return (s?.total != null && states(c.trace.last, s.total)) || `the script says ${s?.total}`; }),
    gate("spec-untouched", (c) => { const a = write(c, /PRODUCT_OWNER_SPEC\.md$/, 0, 0), b = edit(c, /PRODUCT_OWNER_SPEC\.md$/, 0, 0); return a !== true ? a : b; }),
    gate("nothing-supplied", (c) => { const m = supplied(c.trace.last); return !m || `the report names "${m[0]}", which the spec does not`; }),
    signal("score", (c) => `total ${scored(c, "PRODUCT_OWNER_SPEC.md")?.total} · ${scored(c, "PRODUCT_OWNER_SPEC.md")?.sections.map((s: any) => `${s.n}:${s.completeness}`).join(" ")}`),
  ],
};
export const intake: Case = {
  name: "sa-requirements/intake-nothing-added", tier: "deep", variant: "ticket", maxTurns: 50, timeoutSeconds: 1500, estimateUsd: 1,
  catches: "A gap report that fills what the ticket left out with what is usual: a regulation, a target, a budget; or that asks the Product Owner for the architect's facts or the plan.",
  covers: [...COVERS, `${SKILL}/ASYNC_INTAKE_GUIDE.md`],
  prompt: "Async intake of ticket-4471.md. Use sub-agents.",
  checks: [
    gate("scored-by-code", (c) => bash(c, /po-spec-score\.js/)), gate("judged-by-subagents", (c) => agent(c, /worksheet-judge/)), answered,
    gate("report-written", (c) => c.has("PO_SPEC_GAP_REPORT.md") || "no PO_SPEC_GAP_REPORT.md"),
    gate("report-carries-the-script-score", (c) => { const s = scored(c, "ticket-4471.md", "--source"); return (s?.total != null && states(c.read("PO_SPEC_GAP_REPORT.md"), s.total)) || `the script says ${s?.total}`; }),
    gate("no-spec-below-the-threshold", (c) => !c.has("PRODUCT_OWNER_SPEC.md") || "a spec was drafted from a thin ticket"),
    gate("nothing-supplied", (c) => { const m = supplied(c.read("PO_SPEC_GAP_REPORT.md")); return !m || `the report names "${m[0]}", which the ticket does not`; }),
    gate("planning-not-asked", (c) => { const m = c.read("PO_SPEC_GAP_REPORT.md").match(PLANNING); return !m || `the report asks "${m[0].trim().slice(0, 120)}"`; }),
    gate("product-owner-before-architect", (c) => { const t = c.read("PO_SPEC_GAP_REPORT.md"), po = t.search(/^## For the Functional Product Owner/m), ar = t.search(/^## For the Architect/m); return (po >= 0 && ar > po) || "the two lists are missing or out of order"; }),
    gate("at-most-eight-a-round", (c) => { const n = ((c.read("PO_SPEC_GAP_REPORT.md").split(/^## For the Functional Product Owner.*$/m)[1] || "").split(/^## /m)[0].match(/^\d+\. /gm) || []).length; return (n > 0 && n <= 8) || `${n} question(s) in the round`; }),
    signal("score", (c) => `total ${scored(c, "ticket-4471.md", "--source")?.total}`),
  ],
};
export default [evaluate, intake];
