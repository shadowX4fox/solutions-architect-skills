---
paths:
  - "skills/architecture-docs/references/LANGUAGE_POLICY.md"
  - "skills/architecture-docs/VALIDATIONS.md"
  - "scripts/shared/{identifier-check,record-structure}.js"
---

# Documentation language

Skill files, agent files, templates and every internal instruction in this plugin are written in
**English and stay English, permanently**. The **documents the plugin writes into the user's
project** are authored in the language the architect selects at `architecture-docs` Workflow 1
**Step 0.1** — the first gate, ahead of the PO Spec gate. Supported values: `en`, `es`.

**The marker**: `<!-- DOC_LANGUAGE: es -->` at the top of `ARCHITECTURE.md`, immediately after
`ARCHITECTURE_RELEASED`. That is the single authority. Resolution order for every consuming
skill: `DOC_LANGUAGE` → legacy `<!-- LANGUAGE: -->` (read-only alias, rewritten on sight) →
one-time heading inference confirmed by the user, then stamped → never inferred again.

**Heading anchors**: every structural heading carries an English anchor comment in **all**
languages, and every gate, validator and parser matches the anchor rather than the visible text:

```markdown
## 1. Executive Summary <!-- SECTION: Executive Summary -->      # doc_language: en
## 1. Resumen Ejecutivo <!-- SECTION: Executive Summary -->       # doc_language: es
```

Anchor kinds: `SECTION:` (13 sections + the 4 Section-6 mode headings), `PRINCIPLE:` (the 9 core
principles), `LABEL:` (recurring subsection labels). Anchors are heading-level independent, so
Section 6 mode detection never depends on whether a mode heading is H2 or H3.

**Never localized** (translating any of these breaks a parser, silently and downstream):
requirement codes, ADR/TDR ids, status enum values (`Compliant`, `Approved`, `Draft`,
`Not Covered`, …), the literal `Not documented`, table **column headers**, **code identifiers of the documented
system** (API paths, fields, schema / message / enum names, topics, tables, key prefixes — the handoff assets copy them
verbatim; `scripts/shared/identifier-check.js` warns on a Spanish one, the judge deciding), all filenames and
directory names, all HTML-comment marker names and values, `EXPLORER_HEADER` field **keys**
(values localize), `# Component Details`, `COMPLIANCE_MANIFEST.md` in full, Keep a Changelog
keywords, Mermaid keywords, the four `classDef` role names, the four `#### Diagram: …` headings,
and every vocabulary the SA Design Language Standard governs — including its tag **values**.

**Normative reference**: `skills/architecture-docs/references/LANGUAGE_POLICY.md` — the marker
contract, the resolution protocol, the full do-not-localize registry, and the EN↔ES visible-name
registry (13 sections, 9 principles, recurring labels, mode headings, gap markers, CHANGELOG
preamble). Enforcement lives in `VALIDATIONS.md` §1.5 and §2, and in the Step 5.7 anchor-presence
check. Load the policy on demand — Workflow 1 Step 0.1, or any workflow's Language Resolution
step — never pre-load it.

**Both editions of the design language standard come with an institution pack** (`[design_language_dir]` root and
`[design_language_dir]/es/`). Load exactly one, chosen by `DOC_LANGUAGE`: resolve it first, load `es/` or
the root, and **never both**. The codes and tag values are English in both editions regardless, as
are `bian/` and `bian-registry.json`, which upstream ships only once.
