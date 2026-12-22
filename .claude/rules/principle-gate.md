---
paths:
  - "skills/architecture-docs/PRINCIPLE_VALIDATION.md"
  - "skills/architecture-docs/scripts/{principle-check,principle-gate-prepare}.js"
  - "agents/reviewers/principle-quality-reviewer.md"
---

# Principle gate

**The principle gate's prefix**. `skills/architecture-docs/scripts/principle-gate-prepare.js <project>
--mode first-write|edit-delta|downstream-impact [--round N] [--diff <file>] [--out] [--json]` writes the stable
prompt prefix of the Layer 2 `principle-quality-reviewer` — mode, round, `arch_type`, language, paths,
diff and the five blocks — with `<principles>` whole and the other three as **extracts**: the overview's
Key Metrics, Business Value, Problem Statement and Solution (by `LABEL:` anchor, heading text as fallback);
the layers' `ARCHITECTURE_TYPE` and § 4.1 table; the tech stack's tables plus the technologies the
component descriptors declare; the ADR ids that exist; each with the H1, header, summary and a heading
outline with line numbers. Every
invocation (Workflow 1 Step 5, Workflow 2 Layer 2, Phase 1.5 fan-out) pastes that file; the reviewer's
Hallucination Guard checks technology names against the `<tech_stack>` block.

**The principle gate, Layer 1**. `skills/architecture-docs/scripts/principle-check.js <project> [--file]
[--type] [--json]` is the `P-*` rules of `PRINCIPLE_VALIDATION.md` as code (sixteen, plus `P-TRADEOFF-GAP-01` — an open item in Trade-offs blocks) — blocks by `PRINCIPLE:` / `LABEL:`
anchor (English visible forms as the legacy fallback), the type from `docs/03`'s marker, `--type` or `collect.json`,
lexicons in both languages (*deuda* is *debt*), every finding with its principle, subsection and **line**, exit 1 on a
BLOCKING finding. Run the script, never the rules by hand: an in-session
pass misses findings the script reports. A finding that
names a line is **an edit at that line, never a re-dispatch** — a re-dispatched
writer changes more than the line and can regress a rule that had passed. Every route (Workflow 1 Step 5,
Workflow 2, the editor) runs the script; `PRINCIPLE_VALIDATION.md` is read only to interpret a finding.
