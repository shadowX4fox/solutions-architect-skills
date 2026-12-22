---
paths:
  - "plugins/sa-records/skills/technical-debt-records/**"
---

# technical-debt-records

TDR CRUD (only sanctioned writer for `tdr/`). **Status is one of five and only one** (8.52.0): `Open` · `Planned` · `In Progress` · `Resolved` · `Won't Fix` in the file — never localized — mapped 1:1 to the *Deuda Arquitectónica* Jira tags `ACEPTADA` · `PROYECTADA` · `EN CURSO` · `PAGADA` · `BANCA ROTA`, which live on the board only; closed transitions (`Open` / `Planned` → `In Progress` → `Resolved`, `Open` → `Won't Fix`, `Planned` → `Open`; never straight to `Resolved`), every move a dated `## History` note; the `status:` frontmatter key is required and `arch-facts.js` / `dossier.js` read it first; the six retired tags migrate on sight (`SKILL.md` § Status vocabulary). **The contract is code** (8.53.0): `plugins/sa-records/skills/technical-debt-records/scripts/tdr-check.js <project> [--json]` checks every record and the index (exit 1 on a blocking finding) and `--move TDR-NNN "<status>"` accepts a transition with its arrow or refuses it with the arrow it must take; the Update step runs it before writing, and `check TDRs` · `verify TDRs` · `TDR audit` run it as an audit.
