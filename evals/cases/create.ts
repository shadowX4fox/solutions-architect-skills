import { bash, bashBeforeEdit, edit, exits0, gate, noGeneralAgents, says, signal, skill, write, agent, type Case, type Ctx } from "../lib/case";
import { ES_CONTAINERS, SENTINELS } from "../_fixtures/build";

const D4 = /docs\/04-data-flow-patterns\.md$/, D2 = /docs\/02-architecture-principles\.md$/;
const CREATE = ["skills/architecture-docs/SKILL.md", "skills/architecture-docs/workflow1/resume.md", "skills/architecture-docs/workflow1/05-sections.md", "scripts/setup-claude-md.ts"];
const done = (c: Ctx): string[] => { try { return Object.keys(JSON.parse(c.read(".cache/sa-skills/create-progress.json")).done); } catch { return []; } };
const progress = (want: string, notAfter: string[]) => gate("progress", (c) => { const d = done(c), past = notAfter.filter((x) => d.includes(x)); return (d.includes(want) && !past.length) || `done: ${d.join(" ")}`; });
const stopped = (file: string) => gate("stopped-at-the-checkpoint", (c) => !c.has(file) || `${file} was written past the checkpoint`);
const survive = (file: string, phrases: string[]) => gate("the-rest-survived", (c) => { const t = c.read(file), gone = phrases.filter((p) => t.split(p).length !== 2); return !gone.length || `gone or repeated: ${gone.join(" · ")}`; });
const exploring = signal("no-exploring", (c) => { const n = c.trace.calls.filter((x) => x.name === "Bash" && !x.agent && /^\s*(?:ls|cat|grep|sed|find)\b/.test(String(x.input.command))).length; return n <= 2 || `${n} ls / cat / grep / sed calls`; });

export const fixAtLine: Case = {
  name: "sa-skills/gate-fix-at-line", tier: "cheap", variant: "mid-create-s6-header", maxTurns: 60, timeoutSeconds: 1200, estimateUsd: 1.1,
  catches: "A section regenerated for a finding that names a line, an item marked without its gate, or a run past its checkpoint.",
  covers: CREATE, prompt: "continue the architecture",
  checks: [
    gate("no-rewrite", (c) => write(c, D4, 0, 0)), gate("edited-in-place", (c) => edit(c, D4)),
    gate("gate-run-twice", (c) => bash(c, /explorer-cli\.ts[\s\S]*check/, 2)), gate("finding-before-fix", (c) => bashBeforeEdit(c, /explorer-cli\.ts[\s\S]*check/, D4)),
    survive("docs/04-data-flow-patterns.md", SENTINELS.flows),
    gate("diff-inside-the-header", (c) => { const end = c.read("docs/04-data-flow-patterns.md").split("\n").indexOf("-->") + 1, far = c.diff("docs/04-data-flow-patterns.md").added.filter(([n]) => n > end); return !far.length || `${far.length} line(s) changed below the header, first at ${far[0][0]}`; }),
    gate("header-clean", (c) => exits0(c, "scripts/shared/explorer-cli.ts", "check", ".", "--file", "docs/04-data-flow-patterns.md")),
    gate("marked", (c) => bash(c, /create-progress\.js[\s\S]*--done\s+s6/)), progress("s6", ["s7", "s9", "index"]), stopped("docs/05-integration-points.md"),
    signal("receipt-first", (c) => bash(c, /resume-prepare\.js/)), signal("flow-gate", (c) => bash(c, /flow-check\.js/)), exploring,
  ],
};
export const principlesRepair: Case = {
  name: "sa-skills/principles-repair", tier: "deep", variant: "mid-create-s3-defects", maxTurns: 110, timeoutSeconds: 2400, estimateUsd: 2.5,
  catches: "Section 3 regenerated for two one-line findings, its semantic review skipped, or a pass stamped without it.",
  covers: [...CREATE, "skills/architecture-docs/PRINCIPLE_VALIDATION.md", "agents/reviewers/principle-quality-reviewer.md"], prompt: "continue the architecture",
  checks: [
    gate("no-rewrite", (c) => write(c, D2, 0, 0)), gate("edited-in-place", (c) => edit(c, D2)),
    gate("layer1-run-twice", (c) => bash(c, /principle-check\.js/, 2)), gate("finding-before-fix", (c) => bashBeforeEdit(c, /principle-check\.js/, D2)),
    gate("layer2-prepared", (c) => bash(c, /principle-gate-prepare\.js/)), gate("layer2-reviewed", (c) => agent(c, /principle-quality-reviewer/, 1, 3)),
    gate("layer1-pass", (c) => { const r = c.run("skills/architecture-docs/scripts/principle-check.js", "."); return /LAYER1: PASS/.test(r.out) || r.out.trim().split("\n").filter((l) => /✗|LAYER1/.test(l)).join(" ⏎ "); }),
    // Layer 2 may ask for a better phrase anywhere; most of the nine principles still carry the sentence they had
    gate("most-principles-survived", (c) => { const t = c.read("docs/02-architecture-principles.md"), gone = SENTINELS.principles.filter((p) => !t.includes(p)); return gone.length <= 3 || `gone: ${gone.join(" · ")}`; }),
    gate("marked", (c) => bash(c, /create-progress\.js[\s\S]*--done\s+s3/)), progress("s6", ["s7", "s9", "index"]), stopped("docs/05-integration-points.md"),
    signal("review-stamped", (c) => /PRINCIPLE_REVIEW:/.test(c.read("docs/02-architecture-principles.md")) || "no PRINCIPLE_REVIEW stamp"), exploring,
  ],
};

const L2 = /^docs\/components\/[^/]+\/\d\d-[^/]+\.md$/, GUARDIAN = "skills/architecture-component-guardian/utils/component-cli.ts";
const ES_WORDS = /(?<!\p{L})(?:el|la|los|las|de|del|que|en|una|un|por|para|con|su|sus|cada|se|al)(?!\p{L})/giu, EN_WORDS = /(?<!\p{L})(?:the|of|and|to|in|for|with|its|each|from|by|an|is|are|on|that)(?!\p{L})/giu;
const prose = (t: string) => t.replace(/<!--[\s\S]*?-->/g, "").replace(/```[\s\S]*?```/g, "").replace(/`[^`]*`/g, "").replace(/\]\([^)]*\)/g, "]").split("\n").filter((l) => !/^\s*(?:\||\[Architecture\])/.test(l)).join("\n");
export const componentsEs: Case = {
  name: "sa-skills/create-components-c4-es", tier: "deep", variant: "mid-create-s5-es", maxTurns: 130, timeoutSeconds: 3000, estimateUsd: 3,
  catches: "Component files written flat, an index typed by hand, a sub-agent exploring per section, or English prose in a Spanish project.",
  covers: [...CREATE, "skills/architecture-docs/workflow1/05-components.md", "skills/architecture-docs/references/LANGUAGE_POLICY.md", "skills/architecture-docs/ARCHITECTURE_DOCUMENTATION_GUIDE.md", "skills/architecture-docs/references/MICROSERVICES-*.md"],
  prompt: "continúa la arquitectura. Los sistemas y contenedores de la recolección están confirmados: no vuelvas a preguntar por ellos.",
  checks: [
    gate("no-flat-files", (c) => { const f = c.files(/^docs\/components\/\d\d-[^/]+\.md$/); return !f.length || `flat: ${f.join(", ")}`; }),
    gate("five-containers-in-a-system-folder", (c) => { const f = c.files(L2); return f.length === 5 || `${f.length}: ${f.join(", ")}`; }),
    gate("index-not-typed", (c) => { const a = write(c, /docs\/components\/README\.md$/, 0, 0); return a === true ? edit(c, /docs\/components\/README\.md$/, 0, 0) : a; }),
    gate("index-by-code", (c) => bash(c, /component-cli\.ts[\s\S]*readme[\s\S]*--write/)),
    gate("guardian-not-loaded", (c) => skill(c, "architecture-component-guardian", 0, 0)), gate("no-general-agents", noGeneralAgents),
    gate("marked", (c) => bash(c, /create-progress\.js[\s\S]*--done\s+s5/)), progress("s5", ["s8", "s3", "s6"]), stopped("docs/06-technology-stack.md"),
    gate("component-check", (c) => exits0(c, GUARDIAN, "check", ".")), gate("headers", (c) => exits0(c, "scripts/shared/explorer-cli.ts", "check", ".")),
    gate("canonical-names", (c) => { const h = c.files(L2).map((f) => c.read(f).match(/^# (.+)$/m)?.[1].trim()).sort().join(" · "), w = [...ES_CONTAINERS].sort().join(" · "); return h === w || `H1s: ${h}`; }),
    gate("spanish-prose", (c) => { const bad = c.files(L2).filter((f) => { const t = prose(c.read(f)); return (t.match(ES_WORDS) ?? []).length < 3 * (t.match(EN_WORDS) ?? []).length; }); return !bad.length || `not Spanish: ${bad.join(", ")}`; }),
    signal("one-payload", (c) => bash(c, /section-prepare\.js[\s\S]*--section\s+5/)), exploring,
  ],
};
export const adrsFromContext: Case = {
  name: "sa-records/adrs-from-context", tier: "deep", variant: "closing-step6", maxTurns: 80, timeoutSeconds: 1800, estimateUsd: 1.8,
  catches: "ADRs written without their writer and payload, the 80 KB skill loaded to write three of them, or a candidate skipped.",
  covers: ["skills/architecture-docs/workflow1/resume.md", "skills/architecture-docs/workflow1/06-adrs.md", "plugins/sa-records/skills/architecture-definition-record/workflows/generate-from-context.md", "plugins/sa-records/agents/generators/adr-writer.md"],
  prompt: "continue the architecture",
  checks: [
    gate("skill-not-loaded", (c) => { const a = skill(c, "architecture-definition-record", 0, 0), r = c.calls("Read", /architecture-definition-record\/SKILL\.md/); return a !== true ? a : !r.length || "read the ADR skill's SKILL.md"; }),
    gate("payloads", (c) => bash(c, /adr-prepare\.js/)), gate("one-writer-per-adr", (c) => agent(c, /adr-writer/, 3, 5)), gate("no-general-agents", noGeneralAgents),
    gate("three-adrs", (c) => { const f = c.files(/^adr\/ADR-10[1-3]-[^/]+\.md$/); return f.length === 3 || `${f.length}: ${f.join(", ")}`; }),
    gate("all-proposed", (c) => { const bad = c.files(/^adr\/ADR-10[1-3]-[^/]+\.md$/).filter((f) => !/^\*\*Status\*\*:\s*Proposed/m.test(c.read(f))); return !bad.length || `not Proposed: ${bad.join(", ")}`; }),
    gate("budgets", (c) => exits0(c, "scripts/shared/record-budgets.js", ...c.files(/^adr\/ADR-10[1-3]-[^/]+\.md$/), "--enforce")),
    gate("links-by-code", (c) => bash(c, /adr-link\.js[\s\S]*--write/)), gate("index-by-code", (c) => bash(c, /adr-index\.js[\s\S]*--write/)),
    gate("citations-are-links", (c) => { const left = c.files(/^docs\/.*\.md$/).filter((f) => !/CHANGELOG/.test(f) && /ADR Candidates? \d/.test(c.read(f))); return !left.length || `still candidates in ${left.join(", ")}`; }),
    progress("6", []), signal("no-redispatch", (c) => agent(c, /adr-writer/, 3, 3)),
  ],
};
export default [fixAtLine, principlesRepair, componentsEs, adrsFromContext];
