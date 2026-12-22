---
paths:
  - "plugins/sa-visualization/**"
---

# The sa-visualization plugin

- `plugins/sa-visualization/` — **the `sa-visualization` plugin** (marketplace source `./plugins/sa-visualization`; 8.129.0, moves with sa-skills): the visualization category — `architecture-command-center` (the viewer template, `render.js`, `scene-from-docs.js`, `dossier.js`, `simulation.js`, `sim-export.js`) and `architecture-video` (`video-prepare.js`, `video-build.js`, Alia's assets; 10.30.0). Invoked as `sa-visualization:<skill>`; `sa-skills` depends on it. Its scripts read the architecture through sa-skills (component facts, capacity, header parser, judge, name resolver, the findings contract) via `plugins/sa-visualization/scripts/sa-skills.js`. Two optional readers reach it through sa-skills' copy (sa-skills' cache carries `plugins/`): `architecture-docs`' release and edit refresh (`[plugin_dir]/plugins/sa-visualization/skills/architecture-command-center/scripts/{dossier,render}.js`) and sa-analysis' load model (`fromSaSkills('plugins', 'sa-visualization', …, 'simulation.js')`).
