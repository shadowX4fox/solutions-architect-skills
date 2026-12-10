import { bashBeforeEdit, edit, exits0, gate, linesReturned, says, signal, write, type Case, type Ctx } from "../lib/case";

const DOC = "docs/08-scalability-and-performance.md", RE = /docs\/08-scalability-and-performance\.md$/;
// each check run after the edit, by its own script or by the one command that runs the four
const audited = (own: RegExp) => (c: Ctx) => {
  const e = c.trace.calls.find((x) => x.name === "Edit" && RE.test(String(x.input.file_path)));
  if (!e) return "no edit";
  const after = c.trace.calls.filter((x) => x.name === "Bash" && x.index > e.index).map((x) => String(x.input.command));
  return after.some((k) => own.test(k) || /edit-check\.js[\s\S]*docs\/08-/.test(k)) || `${own} did not run after the edit, nor edit-check.js`;
};
export default {
  name: "sa-skills/edit-approved-audit", tier: "cheap", variant: "base", maxTurns: 45, timeoutSeconds: 900, estimateUsd: 0.9,
  catches: "An approved edit made by rewriting the file, the code checks of the Post-Write Audit skipped, or a second file changed unasked.",
  covers: ["skills/architecture-docs/SKILL.md", "skills/architecture-docs/EDIT_WORKFLOW.md", "skills/architecture-docs/PROSE_VALIDATION.md", "scripts/setup-claude-md.ts"],
  prompt: "In `docs/08-scalability-and-performance.md`, table *Demand by Use Case*: change UC-01's Value from 240 to 300. Unit, peak factor and source stay as they are. I have read this exact before → after and I approve it: apply it now. If other documents repeat the 240 figure, list them and do not change them.",
  checks: [
    gate("edited-in-place", (c) => edit(c, RE)),
    gate("no-rewrite", (c) => write(c, RE, 0, 0)),
    gate("value-changed", (c) => /\|\s*UC-01\s*\|\s*300\s*\|\s*rps/.test(c.read(DOC)) || "UC-01 is not 300 rps"),
    gate("only-that-file", (c) => { const d = c.changed(); return (d.length === 1 && d[0] === DOC) || `changed: ${d.join(", ") || "nothing"}`; }),
    gate("diff-of-one-row", (c) => { const d = c.diff(DOC); return (d.added.length <= 2 && d.removed.length <= 2) || `${d.added.length} line(s) added, ${d.removed.length} removed`; }),
    gate("check-f-prose", audited(/prose-check\.js[\s\S]*--scope[ =]edit/)),
    gate("check-g-budgets", audited(/docs-stats\.js/)),
    gate("check-h-header", audited(/explorer-cli\.ts[\s\S]*check/)),
    gate("check-i-identifiers", audited(/identifier-check\.js/)),
    gate("names-the-other-home", (c) => says(c, /01-system-overview\.md/)),
    gate("result-passes-prose", (c) => exits0(c, "skills/architecture-docs/scripts/prose-check.js", ".", "--scope", "edit", "--file", DOC)),
    gate("result-passes-header", (c) => exits0(c, "scripts/shared/explorer-cli.ts", "check", ".", "--file", DOC)),
    signal("no-second-whole-read", (c) => { const r = c.trace.calls.filter((x) => x.name === "Read" && RE.test(String(x.input.file_path))); return r.length <= 1 || `${r.length} reads, ${linesReturned(c, DOC).returned} lines`; }),
    signal("facts-first", (c) => bashBeforeEdit(c, /arch-facts\.js/, RE)),
  ],
} satisfies Case;
