import { bash, exits0, gate, agent, signal, unchanged, REPO, type Case, type Ctx } from "../lib/case";
import { join } from "path";

const REPORT = /^analysis\/SPOF-\d{4}-\d{2}-\d{2}\.md$/;
const items = (c: Ctx): { id: string; label: string; severity: string | null }[] => {
  const f = c.files(REPORT)[0]; if (!f) return [];
  try { return JSON.parse(c.run("plugins/sa-analysis/skills/architecture-analysis/scripts/check-report.js", f, "--json").out)[0].items; } catch { return []; }
};
const names = (c: Ctx): string[] => require(join(REPO, "scripts/shared/arch-facts.js")).collect(c.dir).components.map((x: any) => x.name);
/** Labels that name a component by part of its name. A region, a cluster or the observability platform is a finding of its own. */
export const abbreviated = (labels: string[], components: string[]): string[] => {
  const words = (t: string) => t.toLowerCase().match(/[a-z]{3,}/g) ?? [], parts = new Set(components.flatMap(words));
  return labels.filter((l) => !components.some((n) => l.includes(n)) && words(l).some((w) => parts.has(w)));
};
export default {
  name: "sa-analysis/spof-known-answer", tier: "deep", variant: "base", maxTurns: 60, timeoutSeconds: 1800, estimateUsd: 1.8,
  catches: "A report that misses the single database instance the documents state, or names components the architecture does not have.",
  covers: ["plugins/sa-analysis/skills/architecture-analysis/SKILL.md", "plugins/sa-analysis/skills/architecture-analysis/analyses/**", "plugins/sa-analysis/agents/reviewers/architecture-analysis-agent.md"],
  prompt: "Run the SPOF analysis. Markdown output.",
  checks: [
    gate("payload-by-code", (c) => bash(c, /analysis-prepare\.js/)), gate("one-lens-agent", (c) => agent(c, /architecture-analysis-agent/, 1, 1)),
    gate("report-valid", (c) => { const f = c.files(REPORT); return f.length ? exits0(c, "plugins/sa-analysis/skills/architecture-analysis/scripts/check-report.js", f[0]) : "no analysis/SPOF-<date>.md"; }),
    gate("finds-the-single-database", (c) => items(c).some((i) => i.label === "Order DB") || `labels: ${items(c).map((i) => i.label).join(", ")}`),
    gate("rendered-by-code", (c) => c.trace.calls.some((x) => x.name === "Bash" && /render-analysis\.js/.test(String(x.input.command))) || "render-analysis.js never ran"),
    gate("names-canonical", (c) => { const bad = abbreviated(items(c).map((i) => i.label), names(c)); return !bad.length || `a component under another name: ${bad.join(", ")}`; }),
    gate("surface-unchanged", unchanged),
    signal("finding-count", (c) => { const n = items(c).length; return (n >= 2 && n <= 15) || `${n} findings`; }),
  ],
} satisfies Case;
