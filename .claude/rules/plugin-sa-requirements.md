---
paths:
  - "plugins/sa-requirements/**"
---

# The sa-requirements plugin

- `plugins/sa-requirements/` — **the `sa-requirements` plugin** (marketplace source `./plugins/sa-requirements`; 8.98.0): the `architecture-readiness` skill — the Product Owner Specification, elicited and scored before any architecture exists, for Product Owners — and, since 8.100.0, `architecture-capability-alignment` with its bundled BIAN v14 corpus and `scripts/shared/po-spec.js` (sa-skills re-exports it). Invoked as `sa-requirements:<skill>`; `sa-skills` depends on it. It runs without sa-skills: only the distribution PDF (workflow 5, sa-skills' `tools/docgen` — a warning when absent, never a blocked spec) and the PO Spec sync (workflow 6, `po-spec-delta.js --sa-skills`, which reads the architecture through `arch-facts.js`) use `[sa_skills_dir]`. BIAN alignment's claims are the judge's, which is sa-skills': `capability-prepare.js` finds it (`--sa-skills`, `SA_SKILLS_DIR`, the repo layout, the install registry), with the Design Language Standard's `bian-registry.json`; without sa-skills no judge is available: every claim is undecided, the report says so (8.119.0) and carries no Diagram ID Segments.
