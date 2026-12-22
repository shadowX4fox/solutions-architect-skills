---
paths:
  - "plugins/sa-visualization/skills/architecture-video/**"
---

# architecture-video

**An explainer video of the architecture, by code** (10.30.0): `video-prepare.js <project>` cuts the storyboard from the facts ledger — title, what it is (docs/01 Problem Statement and Solution), who it talks to (systems and the docs/05 pairs crossing a boundary, a cell's qualifiers dropped before an exact name match), the layers (docs/03 § 4.1), each use case whose phases resolve (≤ 5: phases in order, owner chains, budgets, target, governing ADRs), the ADRs in force, the open TDRs, the closing — a scene with no material left out and named; the session writes only Alia's lines into `lines.json` (`lines.request.md`: each slot's limit and sources); `video-build.js` refuses a line that breaks a rule (Markdown, a line break, over its limit) and writes the HyperFrames project under `visualizations/architecture-video/` in the Alia Guide look — her poses on the stage, a talking codec at the video size (160 px) on each chapter card, the escudo once —, then `bunx hyperframes@0.8.223 check`, `snapshot`, `render`. Motion graphics only, no 3D, no voice; under it her music, a quiet neon-night bed composed by code that follows her mood scene by scene (`music.js`, original, cut to the video's length; `--no-music`, `--music-volume`; 11.6.0). Tests: `plugins/sa-visualization/skills/architecture-video/tests/video.test.ts`.
