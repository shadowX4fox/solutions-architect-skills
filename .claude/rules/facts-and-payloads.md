---
paths:
  - "scripts/shared/arch-facts.js"
  - "skills/architecture-docs/scripts/{section-prepare,arch-facts}.js"
  - "skills/architecture-docs/scripts/SECTION_MAP.json"
  - "skills/architecture-docs/ARCHITECTURE_DOCUMENTATION_GUIDE.md"
---

# Facts ledger and payloads

**The facts ledger**. `scripts/shared/arch-facts.js` (the old path `skills/architecture-docs/scripts/arch-facts.js` still runs it) `<project> [--out] [--json]
[--section <name>] [--summary]` collects, once by code, everything a workflow would otherwise reopen documents
to remember: `architecture` (markers, H1, architect, supersedes), `docs` (section files with header
fields and bytes), `systems` / `components` (component-cli's facts plus component version and last
updated), `adrs` (id, title, status, scope — the explorer's manifest), `tdrs`, `layers` (docs/03 § 4.1),
`integrations` (docs/05 `I-nn` rows, retired ones flagged), `phases` and `flows` (docs/04 catalogs with
the Hops / budget / Phases / Governed by lines), `diagrams` (every `#### Diagram:` heading), `releases`
(docs/CHANGELOG.md). Written to `.cache/sa-skills/facts.json`; `--section` prints one part so a workflow
reads a name or an id without opening the corpus. Workflow 2 (EDIT_WORKFLOW step 0) and the release (`lifecycle.js`)
read it first; the document wins over a stale ledger — re-run after every write.

**The section payload**. `skills/architecture-docs/scripts/section-prepare.js <project> --section <N>
[--type] [--lang] [--po-spec] [--bian] [--hld] [--adr-context] [--full <NN,NN>] [--out] [--json] | --list` cuts,
per section of Workflow 1, what its writer reads instead of the 90 KB guide: the guide's own `## Section N:`
block by line range plus the authoring-budget and explorer-header rules and the section's visible-name
registry row; the type templates and references (S4: `SECTION_4_<TYPE>.md` + `<TYPE>-ARCHITECTURE.md`;
S5: `SECTION_5_<TYPE>.md` + `<TYPE>-TO-C4-TRANSLATION.md`), metadata comments stripped; the inputs the
section takes (PO Spec whole for S1+2, its constraints section for S3, its outline otherwise; BIAN
alignment; a Mermaid HLD verbatim; the ADR Context Block when saved; the ADR index for S3/S4/S12); the
parents per the Foundational Context Anchor Protocol as outlines — H1, header, summary, headings —
or whole under `--full`; and the facts the section cites from `arch-facts.js` as tables. Written to
`.cache/sa-skills/payloads/section-NN.md` with a manifest of what went in and what was **missing**, which
the writer reports and never fills. The same
payload feeds a `segment-runner` when the create runs with automatic checkpoints.
