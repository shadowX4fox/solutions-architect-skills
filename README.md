<h1 align="center"><img src="docs/images/brand/hero.webp" alt="Solutions Architect Skills — architecture documentation that stays true to itself: written with Claude Code, checked by code, delivered to the people who build it. With Alia, the architecture's navigator." width="100%"></h1>

<div align="center">

[![check](https://github.com/shadowX4fox/solutions-architect-skills/actions/workflows/check.yml/badge.svg)](https://github.com/shadowX4fox/solutions-architect-skills/actions/workflows/check.yml)
[![Version](https://img.shields.io/badge/version-11.12.1-0C9DA3.svg)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/badge/license-MIT-0A7177.svg)](LICENSE)
[![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-1B1F24.svg)](https://claude.com/claude-code)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-1B7148.svg)](CONTRIBUTING.md)

</div>

A suite of [Claude Code](https://claude.com/claude-code) plugins for solutions architects. It takes an initiative from a
Product Owner's requirements to a versioned `ARCHITECTURE.md`, decision records, risk analyses, a development handoff kit,
Word briefings, an interactive 3D model — and an MCP server your developers' IDEs can ask.

The model writes; **code holds it to the rules**. Every gate — prose, principles, diagrams, integrations, contracts — is a
script with tests, so a document either passes or names the line to fix.

---

## Contents

- [Showcase](#showcase) · [Why](#why) · [What you get](#what-you-get) · [Quick start](#quick-start)
- [Meet Alia](#meet-alia) — the 3D navigator and the architecture MCP server
- [Any industry, any organization](#any-industry-any-organization)
- [Skill Categories](#skill-categories) · [Documentation](#documentation)
- [Get involved](#get-involved) · [Acknowledgments](#acknowledgments)

---

## Showcase

<p align="center">
  <img src="docs/images/command-center/logical.webp" alt="The command center: the synthetic Order Desk architecture in 3D, the Place an order use case lit phase by phase" width="100%">
  <br><em>The command center — every layer a floor, every container a block, a use case walked phase by phase with its latency budget.</em>
</p>

<p align="center">
  <img src="docs/images/analysis/state.webp" alt="Where the analyses stand: each lens with its findings by severity — SPOF, blast radius, latency budget, coupling" width="100%">
  <br><em>The analyses in one picture — every lens by severity, drawn by code from the reports.</em>
</p>

<p align="center">
  <img src="docs/images/analysis/verdict.webp" alt="The state moved: latency budget before and after, one finding raised to critical on Order DB" width="100%">
  <br><em>On a pull request — what the change moved, before → after. It holds only what the change caused.</em>
</p>

<details>
<summary><b>More views</b> — physical, analysis on the stage, simulation, Alia over MCP, a lens's own figure</summary>
<br>

<img src="docs/images/command-center/physical.webp" alt="Physical view: regions, the cluster, the managed database and the partner service" width="100%">
<br><b>Physical view</b> — where each container runs.<br><br>

<img src="docs/images/command-center/analysis.webp" alt="Analysis mode: each component in the colour of its worst finding" width="100%">
<br><b>Analysis on the stage</b> — SPOFs, blast radius and coupling on the blocks they concern.<br><br>

<img src="docs/images/command-center/simulation.webp" alt="Simulation: documented demand against documented capacity, Order DB breaks first at x1.25" width="100%">
<br><b>Simulation</b> — documented load against documented capacity: what breaks first.<br><br>

<img src="docs/images/analysis/latency-waterfall.webp" alt="Latency budget of Place an order: each hop's p95 against the 400 ms target, Order Service over" width="100%">
<br><b>A lens's own figure</b> — a flow's latency waterfall against its target.<br><br>

<img src="docs/images/command-center/mcp-console.webp" alt="Claude Code asking Alia over MCP about the Order Service" width="100%">
<br><b>Alia over MCP</b> — Claude Code asking the architecture from a console.

</details>

All screenshots come from the synthetic *Order Desk* example — see [docs/ALIA.md](docs/ALIA.md).

## Why

Architecture documents rot. They are written once, drift from the system, contradict themselves across sections, and
reach developers as a PDF nobody can query. This project treats the architecture as **source**:

- **One source, many readers.** Business, architects, governance and developers each get the view they need, generated
  from the same documents — never retyped.
- **Gates, not guidelines.** A principle without a trade-off, a diagram edge no integration backs, an OpenAPI operation
  the docs never mention: each is a finding with a line number, from a script you can run in CI.
- **Versioned like code.** Every architecture carries a semantic version and a git tag; downstream artifacts state the
  version they were cut from, and a release says what changed.
- **Delivered where people work.** The handoff kit and an MCP index put the right slice of the architecture in each
  developer's IDE, or in a build agent that works unattended: interfaces, budgets, security obligations, open questions.
- **Kept by the team that runs it.** Once released, a RUN team records its workarounds and small decisions itself
  (Tier 0). Anything that needs an architect becomes an escalation, so the documents never change without someone seeing it.

## What you get

```mermaid
flowchart TB
  PO["Product Owner<br/>PO Spec"] --> CAP["Capability alignment<br/>BIAN · cross-industry · yours"]
  CAP --> ARCH["ARCHITECTURE.md + docs/<br/>ADRs · TDRs"]
  ARCH --> ANA["Risk analyses<br/>SPOF · STRIDE · latency"]
  ARCH --> KIT["Handoff kit<br/>contracts · security"]
  ARCH --> CC["Command center<br/>Alia in 3D"]
  KIT --> IDX["MCP index<br/>Alia server"]
  IDX --> IDE["Developers' IDEs"]
  IDX --> AGT["Build agents<br/>unattended"]
  IDX --> PIPE["Pipelines<br/>contracts byte for byte"]
  IDE -. "Tier 0 · escalations" .-> ARCH
  AGT -. "requests a person approves" .-> ARCH
```

| Stage | Skill | Produces |
|---|---|---|
| Requirements | `architecture-readiness` | `PRODUCT_OWNER_SPEC.md`, scored for checkability and coherence, plus a PDF for review |
| Capability alignment | `architecture-capability-alignment` | The PO Spec mapped onto a capability framework — BIAN for banking, a cross-industry map, or your own |
| Architecture | `architecture-docs` | `ARCHITECTURE.md` + `docs/` (13 sections), C4 and data-flow diagrams, in English or Spanish |
| Decisions & debt | `architecture-definition-record`, `technical-debt-records` | ADRs and TDRs, including an imported institutional ADR catalog |
| Release | `architecture-lifecycle` | Status, release gates, changelog, `architecture-v<version>` tags, delivery increments |
| Risk & design | `architecture-analysis`, `architecture-traceability` | Ten analyses (SPOF, blast radius, bottlenecks, cost, STRIDE, vendor lock-in, latency, tech debt, coupling, data sensitivity) and PO Spec coverage |
| Delivery | `architecture-dev-handoff`, `architecture-docs-export`, `architecture-index-export`, `architecture-ci-setup` | The four-part handoff kit with validated OpenAPI / AsyncAPI / GraphQL / Avro / DDL / Protobuf assets, Word briefings, the MCP bundle, the CI/CD of the architecture and of its service repositories |
| Visualization | `architecture-command-center`, `architecture-video` | A navigable 3D model with Alia as guide, and an explainer video of the architecture she narrates |
| Operation | `architecture-lifecycle` CI · `technical-debt-records` · `architecture-definition-record` | Tier 0 writes (a workaround TDR, a TDR move, a Proposed ADR, a doc fix) requested from an IDE or a build agent and written by CI; escalations as records and issues — [docs/RUN_TEAMS.md](docs/RUN_TEAMS.md) |

### Automatic mode

Once a project copies the `ci/` workflows, a release runs without anyone at the keyboard:

1. **The release PR is gated.** Its merge tags `architecture-v<version>` and publishes the index: chunks and ledger.
2. **The handoff kit is regenerated into a pull request.** It is edited in place: only the parts whose sources moved go to
   the model, the rest keep their text and their version row moves by code, and each component's technical debt is written
   into its specification by code.
3. **Merging that PR publishes the build packs**, and every consumer's `what_changed` reports what moved.
4. **A Tier 0 request is written, verified and gated**, then merged without an architect (`SA_TIER0_AUTOMERGE`). Its key,
   the `architecture-tier0` label, is always applied by a person.
5. **Build agents consume the packs unattended** (`"supervision": "unattended"` in the service's `.architecture.json`).
   A question becomes a `TODO(architecture)`, a request goes to the architecture repository, and the work ends in a pull
   request a person reviews.

Who consumes the index, and what changes without a person: [docs/RUN_TEAMS.md](docs/RUN_TEAMS.md#who-consumes-the-index).

Five built-in architecture types — **Enterprise** (the domain-neutral default), Microservices, 3-Tier, N-Layer and BIAN —
and an organization can add its own.

## Quick start

**Requirements:** [Claude Code](https://claude.com/claude-code), [Bun](https://bun.sh) ≥ 1.0 and
[ripgrep](https://github.com/BurntSushi/ripgrep). **Platforms:** Linux first, then macOS, then Windows (best effort) —
[the support tiers](docs/INSTALLATION.md#platform-support).

**Paste this into Claude Code.** It installs the suite, or updates it if it is already there, then checks the result.
The same text upgrades it later:

```text
Install the Solutions Architect Skills suite for me, from a shell
(the `claude` CLI). Ask before anything not listed here.
1. Run `bun --version` (1.0 or newer) and `rg --version`. If either
   is missing, tell me the install command for my OS and stop.
2. If `claude plugin marketplace list` does not show
   shadowx4fox-solution-architect-marketplace, run
   `claude plugin marketplace add shadowX4fox/solutions-architect-skills`;
   otherwise run `claude plugin marketplace update
   shadowx4fox-solution-architect-marketplace`.
3. For each of sa-skills, sa-records, sa-requirements, sa-analysis,
   sa-delivery, sa-visualization and sa-alia (sa-alia is optional:
   skip it if I say so): if `claude plugin list` does not show
   <name>@shadowx4fox-solution-architect-marketplace, run
   `claude plugin install <name>@shadowx4fox-solution-architect-marketplace
   --scope user`; otherwise run `claude plugin update
   <name>@shadowx4fox-solution-architect-marketplace --scope user`.
   Then run `claude plugin list` and install every
   "Dependency <name>@… is not installed" the same way.
4. Run `bun "$HOME/.claude/plugins/marketplaces/shadowx4fox-solution-architect-marketplace/scripts/plugin-root.ts" --quiet`
   (`$HOME` works in Git Bash and in PowerShell) and run
   `bun install` in the directory it prints. Each version is a new
   directory, so this repeats after every update.
5. Run `bun <that directory>/scripts/setup-docgen.ts --no-smoke`.
   If it reports no browser, offer
   `bunx puppeteer browsers install chrome` — Mermaid diagrams
   render as pictures in Word and PDF only with one.
6. Report every plugin with its version. Then tell me to run
   /reload-plugins, and /sa-skills:setup once in each project.
```

Then `/reload-plugins`, and once in each project:

```text
/sa-skills:setup
```

It grants the permissions the skills need, sets up the judge and checks the export toolchain.

<details>
<summary>Prefer to type the commands</summary>

```bash
claude plugin marketplace add shadowX4fox/solutions-architect-skills
# the suite (sa-skills brings the other five)
claude plugin install sa-skills@shadowx4fox-solution-architect-marketplace --scope user
# optional: Alia in Claude Code
claude plugin install sa-alia@shadowx4fox-solution-architect-marketplace --scope user
cd "$(bun "$HOME/.claude/plugins/marketplaces/shadowx4fox-solution-architect-marketplace/scripts/plugin-root.ts" --quiet)" && bun install
```

`bun install` brings the npm packages the Word / PDF export and the handoff kit's contract checks need; Claude Code's
plugin install does not run it, and each update is a new directory.

</details>

Then just ask:

| Ask | Runs |
|---|---|
| *Elicit the requirements for a parcel-tracking service* | `architecture-readiness` |
| *Create the architecture* | `architecture-docs` |
| *Run all analyses* | `architecture-analysis` |
| *Generate the dev handoff* | `architecture-dev-handoff` |
| *Open the command center* | `architecture-command-center` |
| *Make a video of the architecture* | `architecture-video` |

Full guide: [docs/INSTALLATION.md](docs/INSTALLATION.md) · a first architecture, step by step:
[docs/QUICK_START.md](docs/QUICK_START.md). `sa-alia`, Alia in Claude Code, is optional; the instruction above
installs it unless you say no.

## Meet Alia

<p align="center"><img src="docs/images/brand/alia-explaining.webp" alt="Alia, the architecture's navigator, explaining beside a hologram panel" width="200"></p>

**Alia** is the architecture's navigator. She lives in four places.

### In the command center — a 3D model of your architecture

`/sa-visualization:architecture-command-center` renders the documented architecture as one self-contained HTML file: a
floor per layer, every C4 container a block, every integration a route. Alia walks you through it.

- **Logical and Physical views** — the C4 model, and where each container runs (zones, nodes, replicas).
- **Use-case walkthroughs** — each flow played phase by phase, with its latency budget.
- **Analysis on the stage** — every SPOF, threat or bottleneck lit on the block it concerns, ranked by residual severity.
- **Load simulation** — documented capacity against documented demand; find the first thing that breaks, save scenarios,
  export them to `.xlsx`.
- **Ask Alia** — she answers from a dossier of the architecture baked into the page: sections, ADRs, TDRs, findings.
- **Skins** — `alia` (the default, with Alia in person), `holo`, `atlas`, a neutral `corporate`, or your organization's own.

Read-only by design: it never edits a document; it hands the architect Markdown to paste.

### In the IDE and in unattended builds — the architecture as an MCP server

`/sa-delivery:architecture-index-export` turns a released architecture into an `sa-index/1` bundle: every section, flow,
integration, ADR and TDR as a searchable chunk, the facts ledger, and a **build pack** per component — its spec, security
obligations, interface contracts both ways, assets byte for byte, budgets and an ordered build plan.

The **[Alia architecture server](https://github.com/shadowX4fox/solutions-architect-knowledge-base)** (Spring AI MCP,
Qdrant, Qwen3-Embedding on Ollama) serves those bundles to any MCP client: VS Code, JetBrains, Claude Code, or a build agent in CI.

| Ask | Tools |
|---|---|
| "What does this component own, and who calls it?" | `get_component`, `list_integrations` |
| "Why did we choose Kafka here?" | `search_architecture`, `list_decisions` |
| "Walk me through checkout." | `list_flows`, `get_flow` |
| "Build this service." | `get_build_pack`, `get_build_instructions`, `get_build_part` |
| "What changed since I built it?" | `what_changed` |
| "Record this shortcut as technical debt." | `preview_tier0`, `record_tier0` |
| "This blocks me: ask the architect." | `preview_escalation`, `record_escalation` |

CI publishes each release (`ci/publish-index.sh`, with GitHub Actions, Gitea and Azure Pipelines examples). On GitHub,
`architecture-lifecycle`'s `ci/` adds the rest of the pipeline: release gates on every pull request, and on the merge of a
release PR the tag, the index and the handoff kit edited by Claude into a pull request; on a RUN-team project, a Tier 0
workflow writes the requests that arrive as issues ([docs/RUN_TEAMS.md](docs/RUN_TEAMS.md)). While you write,
`publish-index.js --up` runs a local server in Docker so you can try the draft from your IDE.

### In Claude Code — her presence in the session

The optional `sa-alia` plugin brings her into the session that works on the architecture, in any project with an
`ARCHITECTURE.md`:

- **Her hub, open from the start** — docked beside the chat when a session starts in an architecture (`openHub`).
- **Her codec over every reply** — her face on the desktop app, a ringed `✦` in the terminal; the text is Claude Code's own.
- **The next steps** above the prompt, under her escudo — one line on where the architecture stands, a click fills the prompt.
- **`/alia`** — the architecture's state and every view of hers: `/alia status` the release, `/alia radar` the findings by lens, `/alia trend` how they moved, `/alia coverage` what the PO Spec's requirements have, `/alia arch` the containers and their neighbourhood, `/alia center` and `/alia video` the command center and the video.
- **Readable script rows** — `✦ Gate de principios ✓ LAYER1: PASS` instead of a raw command.
- **Milestone cards** — a release, an analysis run, a regenerated handoff kit, placed where the turn made them.
- **The analyses as pictures** — ask for a chart of them and you get one of `analysis-chart.js`'s figures: a card in the
  transcript on the desktop app, a PNG elsewhere; a chat that draws its own visuals draws it natively from `--json`.
- **The confirmations in her look** — a write to the architecture Claude Code would ask about, shown with its change.

<p align="center"><img src="docs/images/claude-code/reply-codec.webp" alt="Claude Code's desktop app: a reply in Alia's codec under a STRIDE boundary drawn natively in the chat, and the next-steps band under her escudo" width="560"></p>

It draws what the skills leave on disk and edits nothing. [docs/ALIA.md § In Claude Code](docs/ALIA.md#part-3--in-claude-code).

### On GitHub — the CI speaks as her

The architecture's workflows open every comment and pull request body with her codec, its ring in the outcome's mood:
pleased when the gates pass, stern when one blocks, worried when a review is held on an escalation. The escalation and
Tier 0 labels use her palette. With her optional GitHub App, the comments and the `@alia` answers are posted by her
own account. Her architecture review holds every pull request of a service to its build pack, the unattended build
agent's included. [docs/RUN_TEAMS.md § Alia on GitHub](docs/RUN_TEAMS.md#alia-on-github).

<p align="center"><picture>
  <source media="(prefers-color-scheme: light)" srcset="docs/images/github/review-light.webp">
  <img src="docs/images/github/review-dark.webp" alt="Alia's architecture review on a pull request — her App posts it, her codec in the outcome's mood" width="640">
</picture></p>

**The analyses on every pull request.** `architecture-analysis.yml` maps what a change touches, re-runs only the lenses
that read it, and commits the new reports to the branch. Her comment opens on the verdict picture. A critical or high
finding new or raised **on an element the change touches** holds the merge until the architect labels it
`analysis-accepted`; a finding on what the change left alone is reported and never held, and an accepted one is kept in
`analysis/accepted.json` so it does not hold again. [docs/WORKFLOW_GUIDE.md § Analysis](docs/WORKFLOW_GUIDE.md#analysis--architecture-analysis).

### Her look

Alia has an identity of her own: the night she glows against, her silver hair, her aqua eyes and holograms. It is the
default look of what the plugin delivers — the command center's `alia` skin, and the Word and PDF exports, with her figure
on the cover and her escudo on the cover and every page header. An organization's institution pack replaces it with its
own (`docTheme`, a project skin) and never borrows hers. Her poses, faces and escudo live in
[`brand/alia/`](brand/alia/README.md).

## Any industry, any organization

The base is **generic by construction**: it never assumes one industry or one company.

- **Capability frameworks.** Before design, the PO Spec is aligned to the framework your project declares:
  **BIAN** (banking), the bundled **cross-industry** capability map (Turbo EA Capabilities, CC BY 4.0), a framework your
  organization adds — or none (`frameworks.js --declare <id|none>`).
- **Institution packs.** What belongs to one organization — its design language standard, a licensed reference model,
  brand skins, compliance contracts, internal forms, its own architecture types and frameworks — ships as a separate
  (usually private) plugin the base finds on its own. The base never names a pack. Contract:
  [docs/INSTITUTION_PACKS.md](docs/INSTITUTION_PACKS.md).
- **Languages.** Documents are written in English or Spanish; every structural heading carries an English anchor, so the
  checks work in both.

## Skill Categories

Sixteen skills in six categories. **Standalone** means the skill starts without an `ARCHITECTURE.md`; **internal** ones
run inside other skills. The catalog is `scripts/skill-catalog.json`; `bun run check:catalog` holds it to the code.

| Skill | Plugin | Needs to start |
|---|---|---|
| **Intake** — business input | | |
| `architecture-readiness` | sa-requirements | Nothing · *standalone* |
| `architecture-capability-alignment` | sa-requirements | `PRODUCT_OWNER_SPEC.md` · *standalone* |
| **Records** — decisions and debt | | |
| `architecture-definition-record` | sa-records | Nothing (catalog mode maintains an institutional ADR catalog) · *standalone* |
| `technical-debt-records` | sa-records | Nothing · *standalone* |
| **Authoring** — the architecture | | |
| `architecture-docs` | sa-skills | PO Spec, the alignment report (when a framework is declared) and an HLD to create · *standalone* |
| `architecture-lifecycle` | sa-skills | `ARCHITECTURE.md` in a git repository |
| `architecture-component-guardian` | sa-skills | `docs/components/` · *internal* |
| `architecture-explorer-headers` | sa-skills | `docs/` · *internal* |
| **Governance** — checks over it | | |
| `architecture-analysis` | sa-analysis | `ARCHITECTURE.md` |
| `architecture-traceability` | sa-analysis | PO Spec + `ARCHITECTURE.md` |
| **Delivery** — for other teams | | |
| `architecture-dev-handoff` | sa-delivery | `ARCHITECTURE.md` + `docs/05-integration-points.md` |
| `architecture-index-export` | sa-delivery | `ARCHITECTURE.md` (a handoff kit for build packs) |
| `architecture-ci-setup` | sa-delivery | An architecture repository, or a service repository bound to one · *standalone* |
| `architecture-docs-export` | sa-delivery | `ARCHITECTURE.md` |
| **Visualization** | | |
| `architecture-command-center` | sa-visualization | `ARCHITECTURE.md` |
| `architecture-video` | sa-visualization | `ARCHITECTURE.md` (HyperFrames to render) |

## Documentation

| Guide | For |
|---|---|
| [Installation](docs/INSTALLATION.md) | Install, permissions, upgrades, Bun per OS, context7, VS Code |
| [Quick start](docs/QUICK_START.md) | A first architecture, end to end |
| [Workflow guide](docs/WORKFLOW_GUIDE.md) | Every phase and what it produces |
| [Alia](docs/ALIA.md) | The 3D command center and the architecture MCP server |
| [RUN teams](docs/RUN_TEAMS.md) | Components maintained by RUN teams: Tier 0 requests, escalations from the IDE, unattended build agents |
| [Institution packs](docs/INSTITUTION_PACKS.md) | Adding an organization's standards, frameworks, types and skins |
| [Troubleshooting](docs/TROUBLESHOOTING.md) | Common problems and fixes |
| [Maintainer reference](docs/MAINTAINER_REFERENCE.md) | What each skill, script and contract does — for whoever changes the plugin |
| [Design notes](docs/DESIGN_NOTES.md) | Why the rules are what they are — with the measurements |
| [Changelog](CHANGELOG.md) | What changed, release by release |

Each skill's full reference is its `SKILL.md` (`skills/<name>/` or `plugins/<plugin>/skills/<name>/`).

## Get involved

This is a community project, and every kind of help counts — a bug report from a real run is worth as much as code.

- **Ask, share, propose.** Questions, ideas and what you built go to
  [Discussions](https://github.com/shadowX4fox/solutions-architect-skills/discussions).
- **Report a bug.** Open an [issue](https://github.com/shadowX4fox/solutions-architect-skills/issues) with what you ran,
  what you expected and what happened.
- **Bring your industry.** A capability framework for telecom, insurance, health or the public sector — as a pack, or
  bundled when its licence allows it ([docs/INSTITUTION_PACKS.md](docs/INSTITUTION_PACKS.md)).
- **Add an architecture type**, a handoff asset format, an analysis lens, a command-center skin.
- **Add a language.** The documents speak English and Spanish today; the anchor scheme is ready for more.
- **Improve the docs.** If something confused you, it will confuse the next person.

Before a pull request: `bun install && bun run check` (typecheck, structure checks, 1,000+ tests). Read
[CONTRIBUTING.md](CONTRIBUTING.md) for the few rules every change follows — above all, **synthetic examples only** and
**nothing organization-specific in the base**. Security issues: [SECURITY.md](SECURITY.md).

## Acknowledgments

- [BIAN](https://bian.org) — the Service Landscape v14.0.0 taxonomy, with the semantic API descriptions under the Apache
  License 2.0 (`references/bian-v14/`).
- Turbo EA Capabilities by Vincent Verdet — Turbo EA, https://github.com/vincentmakes/turbo-ea-capabilities, CC BY 4.0
  (the cross-industry corpus, converted to Markdown; names, ids and descriptions unchanged).
- The [C4 model](https://c4model.com), [Mermaid](https://mermaid.js.org), [Three.js](https://threejs.org),
  [Redocly](https://redocly.com) and every tool this stands on.
- Built for [Claude Code](https://claude.com/claude-code) by Anthropic.

Third-party notices: [NOTICE](NOTICE).

## License

[MIT](LICENSE) © 2025-2026 shadowx4fox

<p align="center"><img src="docs/images/brand/escudo.png" alt="Alia's escudo" width="40"></p>
