---
paths:
  - "plugins/sa-analysis/**"
---

# The sa-analysis plugin

- `plugins/sa-analysis/` — **the `sa-analysis` plugin** (marketplace source `./plugins/sa-analysis`; 8.125.0, moves with sa-skills): `architecture-analysis` (the ten lenses, `analyses/plans/`, the renderer) and `architecture-traceability` (PO Spec coverage), with the analysis agent (`agents/reviewers/architecture-analysis-agent.md`, invoked `sa-analysis:reviewers:architecture-analysis-agent`). Invoked as `sa-analysis:<skill>`; `sa-skills` depends on it. It reads the architecture through sa-skills — the facts ledger, the explorer, the judge, the name resolver, the findings contract (`scripts/shared/findings.js`, which the command center also reads) and the PO Spec parser — found by `plugins/sa-analysis/scripts/sa-skills.js` (`--sa-skills`, `SA_SKILLS_DIR`, the repo layout, the install registry), which stops with the install command when sa-skills is absent; the skill steps name it `[sa_skills_dir]`. The dev-handoff kit reads its reports from `analysis/` and marks `[NOT DOCUMENTED]` when they are absent.
