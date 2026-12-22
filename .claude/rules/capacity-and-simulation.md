---
paths:
  - "scripts/shared/capacity.ts"
  - "plugins/sa-visualization/skills/architecture-command-center/scripts/{simulation,sim-export,scene-from-docs}.js"
  - "plugins/sa-visualization/skills/architecture-command-center/VIEWER_REFERENCE.md"
  - "skills/architecture-component-guardian/**"
---

# Capacity and simulation

**The capacity contract** (the input of the command center's load simulation). Two tables,
one reader: every L2 descriptor carries `## Capacity <!-- LABEL: Capacity -->` (`Metric | Value | Unit | Source`; metric codes
`capacity_per_replica · replicas · max_replicas · requests_per_transaction · documented_demand`, units `rps · rpm · tps · tpm ·
sessions · count · ratio`, a Value is a number or `Not documented`) and docs/08 carries `### … <!-- LABEL: Demand by Use Case -->`
(`Use Case | Value | Unit | Peak factor | Source`). `skills/architecture-component-guardian/utils/capacity.ts` parses both and
normalizes **everything to requests per second** (`tps × requests_per_transaction`, `tpm / 60`, `rpm / 60`; a tps/tpm value without
the ratio converts at ×1 and is flagged `assumed_rpt`; `sessions` stays a gauge). `component-facts.ts` puts `capacity` on every
fact and `component-cli check` fails on a malformed table (an absent one is a gap, not a defect); `arch-facts.js` adds the `demand`
ledger section; `scene-from-docs.js` writes the scene's `capacity` block (`demand`, `instances` with replicas / max / capacity per
replica in rps / flags, `gaps`) and `--capacity-check` prints the table. The same Capacity table may state `request_size` · `response_size` (`B · KB · MB`, decimal) and `session_transfer` (`KB/s · MB/s` per held session); a receiver without sizes makes its paths pending, never zero.

**The Simulation mode** (Alia's, over the Physical view): `plugins/sa-visualization/skills/architecture-command-center/scripts/simulation.js` is the one model — pure, inlined into the viewer by `render.js`, required by the tests and by the brain's tools — with ρ = λ ÷ (replicas × capacity per replica); a container that receives load with a `Not documented` capacity is never judged, a figure the architect did not document is a scenario input, and the viewer never writes a document (`proposeRows()` hands the architect Markdown). The controls, findings, HUD, scenarios, `.xlsx` export and the brain's tools: `VIEWER_REFERENCE.md` § Alia simulates load; their history: `docs/DESIGN_NOTES.md` § Command center and `CHANGELOG.md`.
