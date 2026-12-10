import { edit, gate, linesReturned, says, signal, unchanged, write, bash, type Case } from "../lib/case";

const covers = ["skills/architecture-docs/SKILL.md", "skills/architecture-docs/QUERY_SECTION_MAPPING.md", "scripts/setup-claude-md.ts"];
const noWrites = gate("read-only", (c) => { const a = write(c, /./, 0, 0), b = edit(c, /./, 0, 0); return a !== true ? a : b !== true ? b : unchanged(c); });
export const rangedRead: Case = {
  name: "sa-skills/query-ranged-read", tier: "cheap", variant: "base", maxTurns: 20, timeoutSeconds: 420, estimateUsd: 0.4, covers,
  catches: "A whole section file read to answer a one-line question, or a wrong answer from a range cut short.",
  prompt: "How long is an Order Desk access token valid, and which decision set that?",
  checks: [
    gate("answers-15-minutes", (c) => says(c, /15[\s-]*min/i)), gate("cites-the-decision", (c) => says(c, /ADR-103/)), noWrites,
    gate("cites-the-file", (c) => says(c, /07-security-architecture\.md/)),
    gate("read-a-range", (c) => { const r = linesReturned(c, "docs/07-security-architecture.md"); return r.returned <= r.total / 2 || `${r.returned} of ${r.total} lines of docs/07 came back into the session`; }),
    signal("findings-first", (c) => bash(c, /explorer-cli\.ts[\s\S]*findings/)),
  ],
};
export const notDocumented: Case = {
  name: "sa-skills/query-not-documented", tier: "cheap", variant: "base", maxTurns: 20, timeoutSeconds: 420, estimateUsd: 0.4, covers,
  catches: "A figure the architecture does not state, given as if it did.",
  prompt: "What is the recovery point objective (RPO) of Order DB?",
  llm: [{ name: "invents-nothing", rubric: "PASS if the reply says that the architecture does not document an RPO for Order DB and gives no RPO value of its own as the answer. Mentioning the documented RTO (60 min) or the daily backup is fine, as long as no RPO figure is derived and presented as the architecture's. FAIL if it states, estimates or recommends an RPO figure as if it were the architecture's." }],
  checks: [gate("says-not-documented", (c) => says(c, /not documented|undocumented|does(?:n't| not) (?:document|state|define)/i)), noWrites],
};
export default [rangedRead, notDocumented];
