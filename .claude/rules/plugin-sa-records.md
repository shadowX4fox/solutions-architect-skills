---
paths:
  - "plugins/sa-records/**"
---

# The sa-records plugin

- `plugins/sa-records/` — **the `sa-records` plugin** (marketplace source `./plugins/sa-records`; the records category, named `sa-adr` in 8.96.0 until TDR joined it in 8.97.0): the ADR skill (`skills/architecture-definition-record/`), the TDR skill (`skills/technical-debt-records/`), the ADR skill's agent (`agents/generators/adr-writer.md` — invoked as `sa-records:generators:adr-writer`), and the files it runs (`scripts/shared/record-budgets.js`, `record-structure.js`). The judge (`scripts/judge.js`) is sa-skills': the ADR catalog sync (Workflow 9) finds it through `--sa-skills` and runs its default engine, `agent` — a worksheet on the pairs classified cosmetic that the session answers, applied by a second `diff … --answers`; without sa-skills those pairs stay cosmetic, unjudged (`engine: "none"`). Every file exists once: `sa-skills` declares `"dependencies": ["sa-records"]`, so installing it installs sa-records; its own code reaches those files through re-exports at their old paths, since `plugins/` sits inside sa-skills' root and ships in its cache. The ADR skill resolves its directory with `plugin-root.ts --plugin sa-records` and sa-skills' (`[sa_skills_dir]`) only for optional `architecture-docs` steps; `architecture-docs` Step 6 reads the workflow from the copy it carries (`[plugin_dir]/plugins/sa-records/…`). `check:catalog` holds the plugin's version, marketplace entry and dependency to sa-skills'. A catalog repository installs sa-records alone.
