---
paths:
  - "skills/architecture-docs/workflow1/**"
  - "skills/architecture-docs/SKILL.md"
  - "skills/architecture-docs/ARCHITECTURE_TYPE_SELECTION_WORKFLOW.md"
  - "skills/architecture-docs/scripts/{gates-check,collect-save,create-progress,resume-prepare}.js"
  - "agents/generators/segment-runner.md"
---

# architecture-docs: creating and resuming

Workflow 1 resume — `workflow1/resume.md`. A create stops at four checkpoints (`scripts/create-progress.js`: after the collection, after S1+2 · S13 · S4 · S5, after S8 · S3 · S6, after the remaining sections and the index) so each segment starts in a cleared session; with **automatic checkpoints** (chosen at Step 4.9 with the C4 systems confirmed there) the stops are not stops: segments 2–4 run in series in `segment-runner` sub-agents (`workflow1/05-auto.md`) and the orchestrator keeps only their results; with manual ones the resume is one receipt (`scripts/resume-prepare.js`: progress, collection, ADR Context Block, facts, files written, the next command — and no `ls`/`grep` of the project) and never re-runs Steps 0.1–4.9. Step 5 is split so a segment loads only its part (`05-sections.md` the loop, `05-components.md` for S5, `05-index.md` for the index), and the S1 payload cuts the PO Spec by anchor. The entry gates run by code (`scripts/gates-check.js`, read from `workflow1/00-gates-run.md`); `00-gates.md` is read by the line range the receipt names. Why: a create run in one session averaged 243K tokens of context per call.

## Workflow 1 gates

**Documentation Language Gate (Phase 2, Step 0.1)**: The **first** gate of Workflow 1, ahead of the PO Spec gate. The architect selects `en` or `es`; the answer is stamped as `<!-- DOC_LANGUAGE: xx -->` in `ARCHITECTURE.md` and governs the authored language of every artifact produced downstream in Phases 2–4. No skip override. Re-runs resolve silently from the marker. See "Documentation Language (EN / ES)" below.

**PO Spec Gate (Phase 2)**: When no PO Spec exists, the user chooses: (1) full `/skill architecture-readiness` elicitation, (2) async intake from a file, (3) provide context inline (scored against rubric with gap interviews), or (4) skip with `SKIP PO SPEC`. Applies only to new document creation, not editing.

**Capability Alignment Gate (Phase 1.5)**: BIAN is banking's reference model, not every industry's, so the gate aligns the PO Spec to the **capability framework the project declares** — `.sa-skills/project.json` (`frameworks.js --declare <id|none>`), else an institution pack's `defaults.framework`, else an existing `BIAN_ALIGNMENT.md` / `ENTERPRISE_ALIGNMENT.md` (BIAN), else Workflow 1 Step 0.3 asks once. `gates-check.js` reports it on the `0.3 align` line: declared `none` passes and `docs/01` § 1.5 is omitted; a declared framework requires its report — no skip override; it cascades-skips only when the PO Spec gate was skipped. The architect runs `/sa-requirements:architecture-capability-alignment [--framework <id>]`; the Summary, the impacted domains and units — and, for BIAN, the Diagram ID Segments and the API Surface — are lifted into `docs/01-system-overview.md` § 1.5 (`BIAN Capability Alignment` for BIAN, `Capability Alignment` otherwise), with the `BIAN_ALIGNMENT_GATE` / `ALIGNMENT_GATE` markers `collect-save.js --framework --alignment` records. A pre-v6.0.0 `ENTERPRISE_ALIGNMENT.md`, or a BIAN report below `BIAN_ALIGNMENT_VERSION: 3.0`, blocks with a regeneration message rather than being rendered.

**HLD Intake Gate (Phase 2, Step 0.4)**: Workflow 1 will not create a new `ARCHITECTURE.md` without a
High-Level Design file. Mandatory — there is no `SKIP HLD` override; it cascades-skips only when the PO
Spec or BIAN Alignment gate was itself skipped. Accepted formats, **best extraction first**:
**Mermaid** (`.mmd`, `.mermaid`, or a `.md` carrying ```mermaid fences), **PDF**, **PNG**, **SVG**.
Mermaid is preferred because components, groupings and connections are stated explicitly as nodes,
`subgraph` bands and typed edges — nothing is inferred from pixels or from absolute-positioned markup.

The HLD anchors S4 (Layers), S5 (Components) and S6 (Data Flow) so they reflect upstream design intent
instead of being reverse-derived from the PO Spec. `C4Context` / `C4Container` blocks are extracted using
the rules in `skills/architecture-docs/references/C4-ELEMENT-GRAMMAR.md` — that file is the single source of
truth for the C4 element grammar, and the gate cites it rather than restating it.

**An inbound HLD is not held to the house diagram conventions.** The four-role palette, canonical
component names, the subgraph-ids-only edge rule and the Diagram ID / `SUBJ` rules are *output* rules
binding what Workflow 8 writes. A hand-drawn diagram with node-to-node edges, ad-hoc ids or `LR`
direction is valid input; normalization happens later at Step 7, never by rejecting the architect's file
at the gate. Traceability lands in `docs/01-system-overview.md` as `HLD_GATE` / `HLD_SOURCE` /
`HLD_FORMAT` (`mermaid | pdf | svg | png`), plus `HLD_MERMAID` for a picture. **A PDF / PNG / SVG HLD is transcribed at the gate** (8.93.1): `gates-check.js` holds it at `TRANSCRIBE` until `<name>.hld.mmd` exists beside it and states at least one edge (every box, grouping and arrow verbatim — a transcription, not a redesign); `collect-save.js` records it as `hld.mermaid`, the section payloads carry it instead of the picture, and `integration-check.js` reads its edges — a picture without one is an `untranscribed` finding. Gate lives in `skills/architecture-docs/workflow1/00-gates.md` (Workflow 1 is partitioned by step since 8.13.0; `ARCHITECTURE_TYPE_SELECTION_WORKFLOW.md` is the router with the load map).
