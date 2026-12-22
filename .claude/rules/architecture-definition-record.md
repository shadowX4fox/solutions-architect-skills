---
paths:
  - "plugins/sa-records/skills/architecture-definition-record/**"
  - "plugins/sa-records/agents/**"
---

# architecture-definition-record

ADR CRUD — the only sanctioned writer of `adr/`, including the derived index `adr/README.md` (Workflow 7; every writing workflow ends with it). Workflow 6 imports the institutional catalog (001–100) from a git URL into `adr/` and pins it in `adr/.institutional-catalog.json`; Workflow 9 re-pulls and classifies every change (`utils/catalog-diff-cli.ts`) and propagates the impact (a catalog's `COVERAGE_MAP.json` travels as data — derived by an institution pack's compliance plugin, never here); Workflow 10 compacts project ADRs. **Catalog mode** (a repository carrying `.sa-skills/adr-catalog.json`; `workflows/catalog-mode.md`) maintains the institutional catalog itself — Workflow 11 amends an ADR in place, every language edition in the same change, every ADR measured by `scripts/catalog-check.js`, Workflows 1, 6, 7 and 9 refused, no `ARCHITECTURE.md`. **By code**: `scripts/adr-index.js --write` is Workflow 7 (the whole `adr/README.md`), and `scripts/adr-prepare.js` cuts one payload per ADR Context Block candidate (`--list` for the candidates, the documents citing each and the next free ids — a `PENDING` candidate the documents cite gets an ADR too — the ID format gate by code) for `adr-writer`; `scripts/adr-link.js --write` turns the documents' `ADR Candidate N` citations into links, updates `related_adrs` and marks the Context Block. Everything else: `plugins/sa-records/skills/architecture-definition-record/SKILL.md`; history: `docs/DESIGN_NOTES.md` § ADR catalog.
