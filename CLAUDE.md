# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

> **Note**: This is a Claude Code Plugin. For plugin development documentation, see [Claude Code Plugin Development Guide](https://docs.anthropic.com/claude/docs/claude-code-plugins).

## Development Commands

```bash
# Type-check all TypeScript files
bun run typecheck

# Compile TypeScript (tsc)
bun run build

# Run unit tests (Bun test framework)
bun test

# The command center's snapshot test (headless Chrome) — kept out of `bun test` by bunfig.toml, run alone
bun run test:snapshot

# Run tests in a specific file
bun test plugins/sa-records/skills/architecture-definition-record/tests/catalog-diff.test.ts

# Evals — does an instruction change still behave? Billed: it prints the plan and stops without --yes (evals/README.md)
bun evals/run.ts --changed --plan        # the cases the uncommitted instruction changes touch, and their cost
bun evals/run.ts cheap --ab HEAD --yes   # HEAD against the working tree

# Install the npm packages (one package.json, no workspaces: Claude Code installs a plugin's packages only then)
bun install

# Build a release package (ZIP + SHA256)
bash scripts/build-release.sh

# What a session cost, from its transcript — paid vs attended tokens, main vs sub-agent turns, re-reads
bun scripts/session-cost.ts ~/.claude/projects/<cwd-slug>/ [--top N] [--json]
```

**Where the detail is**: this file is loaded in every session of this repository, so it carries the rules and one line per thing. The detail of each skill, script and contract is a path-scoped rule in `.claude/rules/`, which Claude Code loads when a session reads or edits a file its `paths` name; `bun scripts/check-rules.ts --for <file>` lists the rules a file brings. **A shell command that writes (`sed -i`, a script) loads none: read the file first, with Read or `cat`** (a sub-agent loads them the same way). A new behavior is written in its rule, or in the skill; a line is added here only when every session needs it. `bun run check:rules` fails on a rule whose glob matches nothing, a skill or agent without a rule, and this file over 40 KB. The measurements and the history are in `docs/DESIGN_NOTES.md`.

**Edits confirm first, never plan mode**: a consumer project's architecture edits run without plan mode — every doubt asked (`AskUserQuestion`), the change set shown before → after and approved before any write. RUN teams (Tier 0 requests, escalations, unattended builds) are a policy for the components' repositories, never for the architecture repository: `docs/RUN_TEAMS.md` and the rule `run-teams.md`.

**Edits are surgical** (8.32.2): when it will not affect the end result, edit a file at the lines that change rather than rewrite it — a `Write` of a whole document is for a file that does not exist yet or whose greater part changes. The rule ships to every consumer project through the CLAUDE.md pointer block `/setup` writes (§ *Edits are surgical*), and Workflow 2 step 4 restates it; the editor's "a finding that names a line is an edit, not a dispatch" (8.31.1) is the same rule at the orchestration level.

**Measuring a run**: `scripts/session-cost.ts` reads a transcript and reports what the run paid and attended to. One API call is one turn (records share a `requestId`). Measure in a fresh session and read it afterwards; a run meant to measure delegation must ask for sub-agents explicitly.

**Changing an instruction** (a `SKILL.md`, a workflow or reference file, an agent, the block `/setup` writes): `bun run check` cannot see what the model does with it; `evals/` can. Before committing, `bun evals/run.ts --changed --plan` names the cases that cover the change. A case is a request over a synthetic project, decided by code from the tool calls and the workspace; `evals/README.md` has the verdict rules, and a new instruction file goes under a case or in `evals/uncovered.txt` with its reason (`evals/suite.test.ts`).

## Platform support — Linux, then macOS, then Windows

Three tiers, in this order: **Linux** primary (developed and tested here; every release passes `bun run check` on Linux and the CI templates run on Linux runners), **macOS** secondary (expected to work; its defects fixed right after Linux's), **Windows** tertiary (best effort: the main flows from Claude Code with Bun, shell lines in Git Bash or WSL2; its defects fixed after the other two; known limits in `docs/INSTALLATION.md` § Platform support). Code written for any of them holds to the same rules: build and compare paths with `path` (never a `/` literal on a path the OS produced), turn a path into a URL with `url.pathToFileURL`, read the home from `os.homedir()` (or `HOME` then `USERPROFILE`), temporary files under `os.tmpdir()`, normalize `\r\n` on every read of a project file, quote or pass as argv every path that may hold spaces, and never depend on a Unix-only tool (`tar`, `sh`, `sed`, `xdg-open`, `uname`) without a fallback or a stated limit.

## Generic by Construction — a project is evidence, never the spec

The skills create architectures — any architecture, in any domain, organization and language the plugin supports. A consumer project is where a defect is **observed**; it is never what the fix is **written for**. Before changing the plugin from something seen in a project:

1. **State the defect as a rule about every architecture.** "This service lost its OpenAPI" is the observation; "an HTTPS/JSON inbound edge is a REST surface" is the rule. If the rule cannot be stated without the project's names, the fix is not ready.
2. **Read the fact from the project's own documents at run time** — the ledger, docs/05, the descriptors — never from a list, a name or a threshold copied out of the project. A vocabulary that belongs to one domain (a bank's nouns, one team's naming scheme) is the judge's question (`scripts/judge.js`), not a constant in the plugin.
3. **Tests and examples are synthetic.** A fixture invents its components (`Order Desk`, `Hub API`); it never reuses a project's canonical names, slugs, internal names or ids. Examples built from real data are never committed.
4. **Comments and instructions state the general case.** "Another component's name in the deployment section", not that component's name. Where a rule was measured belongs in `CHANGELOG.md` and `docs/DESIGN_NOTES.md`, and even there by its shape (counts, dates), not by quoting the project.
5. **Fix the project's own defects in the project.** A document that is wrong is an edit of that architecture, never a special case in the plugin.

**The control is code**: `bun scripts/check-generic.ts` (in `bun run check`) reads the maintainer's reference projects — one path per line in the untracked `.sa-reference-projects`, or `SA_REFERENCE_PROJECTS` — takes each one's own names from its facts ledger (component canonical names, slugs, internal names, system names, the folder name; never a technology) and fails on any that appears under `scripts/`, `skills/`, `agents/`, `plugins/`, `hooks/`, `tools/` or `commands/` outside `scripts/generic-baseline.json`. `scripts/generic-baseline.json` — a hash per (file, name), naming no project — is **empty** and stays empty: a new hit is fixed, never baselined. The organization word of every `sa-pack-<organization>` installed on the machine is a name too. With neither, the check is skipped (CI). A name is the part of project-specific drift code can see; rules 1, 2 and 5 are the reviewer's.

## Compliance is isolated

Compliance is not in the base: the contracts, their questions and the ADR coverage map ship with an organization's institution pack (10.0.0). No skill, agent or script of the base reads what a compliance plugin writes — `compliance-docs/`, the `CC-NNN` contracts, `COMPLIANCE_MANIFEST.md`, requirement codes — except the **command center** (Alia's dossier, for visualization), which shows them when they are there. Analysis, the dev-handoff kit, docs-export, the component guardian, architecture-docs' checks, claim-sweep and sa-alia's radar read nothing of compliance; `plugins/sa-analysis/skills/architecture-analysis/tests/independence.test.ts` and `plugins/sa-delivery/skills/architecture-dev-handoff/tests/independence.test.ts` hold the two largest to it. A line that only routes a request ("for compliance contracts, use the compliance skill an institution pack installs") is allowed. The ADR skill carries a catalog's `COVERAGE_MAP.json` as data — imported with the catalog, diffed on sync — and never derives it.

## Trigger Routing — Exact Phrases

When the user types any of these phrases, the correct FIRST action is to invoke the listed skill (not plan, not ask, not explore). These rules override plan-mode's default "Explore → Plan → ExitPlanMode" flow: skill invocation is a read-only context load that is legal inside plan mode, and the skill's own workflow handles clarification, state detection, and change scoping.

| User phrase (any of) | Invoke | Workflow |
|----------------------|--------|----------|
| `release my architecture` · `release architecture` · `release architecture version` · `publish architecture` · `ship architecture` · `tag architecture version` · `freeze architecture` · `bump architecture version` · `finalize architecture` · `architecture status` · `release readiness` · `recover architecture tag` · `deprecate architecture` | `sa-skills:architecture-lifecycle` | Status, checks, release and tag of an architecture, by code (`lifecycle.js`); a release is a git tag, a PR by default. `/release-architecture` invokes it |
| `generate my architecture diagrams` · `create architecture diagrams` · `add diagrams to my architecture` · `update diagrams` | `sa-skills:architecture-docs` | Workflow 8 — diagram generation |
| `migrate my architecture` · `restructure architecture` · `split ARCHITECTURE.md` | `sa-skills:architecture-docs` | Workflow 9 — multi-file `docs/` layout migration |
| `check requirements coverage` · `traceability report` · `PO spec coverage` · `deviation check` | `sa-analysis:architecture-traceability` | `TRACEABILITY_REPORT.md` — with Delivery Increments declared, `Coverage by Phase` is the coverage of each increment (8.143.0) |
| `generate dev handoff` · `component handoff for <X>` · `implementation handoff` · `generate handoff kit` · `system runtime view` · `interface contracts` · `cross-cutting standards` · (internal aliases) `generate ekonte kit` · `seam spec` · `cut sheet` | `sa-delivery:architecture-dev-handoff` | The four-part Service Handoff Kit under `handoffs/`; needs `docs/05-integration-points.md`; run it in a fresh session |
| `add component <X>` · `remove component <X>` · `sync component index` · `migrate to C4` | `sa-skills:architecture-component-guardian` | The only writer of `docs/components/README.md`, by code |
| `export architecture to Word` · `export handoff to Word` · `stakeholder briefing` · `generate .docx` | `sa-delivery:architecture-docs-export` | `.docx` export only: the bounded briefing and its reference, or the handoff kit |
| `export architecture index` · `index the architecture` · `export build packs` · `architecture MCP bundle` · `test the architecture index` · `publish a draft index` · `load the architecture into the knowledge base` | `sa-delivery:architecture-index-export` | The `sa-index/1` bundle and build packs an architecture MCP server loads; a laptop publishes drafts only |
| `set up architecture CI` · `check the architecture workflows` · `upgrade the architecture workflows` · `connect a service repository` · `configure the architecture MCP` · `set up the unattended build` | `sa-delivery:architecture-ci-setup` | The workflows, bindings and settings of the architecture and service repositories; checks first, writes after a yes, never a secret |
| `run architecture analysis` · `SPOF analysis` · `blast radius analysis` · `STRIDE threat model` · `cost hotspot analysis` · `tech debt analysis` · `all analyses` | `sa-analysis:architecture-analysis` | Ten lenses → `analysis/`, Markdown or HTML; pictures of the analyses come from `analysis-chart.js` |
| `command center` · `centro de mando` · `architecture command center` · `3D view` · `vista 3D` · `maqueta 3D` · `modelo 3D` · `architecture in 3D` · `interactive architecture model` · `3D architecture viewer` · `physical view` · `vista física` · `deployment view` · `check compliance health` · `compliance portfolio review` · `concept gaps across contracts` · `onboard to architecture` · `new team member onboarding` | `sa-visualization:architecture-command-center` | The interactive 3D model and Alia → `visualizations/`; compliance portfolio health and onboarding are Alia's |
| `architecture video` · `video de la arquitectura` · `explainer video` · `make a video of the architecture` · `onboarding video` | `sa-visualization:architecture-video` | The explainer video, built by code from the documents |
| `PO spec` · `elicit requirements` · `business context intake` · `evaluate PO spec` · `update the PO spec` · `sync PO spec` · `actualiza el PO spec` · `align PO spec with the architecture` | `sa-requirements:architecture-readiness` | Elicit, score, evaluate and sync `PRODUCT_OWNER_SPEC.md`; the score is code |
| `enterprise alignment` · `enterprise architecture alignment` · `align with enterprise` · `align with enterprise architecture` · `enterprise domain mapping` · `load enterprise context` · `map to enterprise domains` · `check enterprise alignment` · `BIAN alignment` · `map to BIAN` · `capability alignment` · `align to a capability framework` · `cross-industry capability map` | `sa-requirements:architecture-capability-alignment` | The PO Spec mapped to the declared capability framework: BIAN, CROSS-INDUSTRY or a pack's |
| `create ADR` · `update ADR status` · `supersede ADR` · `amend ADR` · `maintain institutional catalog` · `list ADRs` · `compact ADRs` · `reduce ADR verbosity` · `import institutional ADRs` · `institutional ADR catalog` · `sync institutional ADRs` · `update institutional catalog` · `pull ADR catalog` · `change the ADR catalog URL` · `sync ADR index` · `regenerate ADR index` | `sa-records:architecture-definition-record` | The only writer of `adr/`, its index included; imports and syncs the institutional catalog |
| `create TDR` · `new TDR` · `record technical debt` · `technical debt record` · `update TDR status` · `list TDRs` · `TDR inventory` · `compact TDRs` | `sa-records:technical-debt-records` | The only writer of `tdr/`; five statuses, closed transitions |
| `continue the architecture` · `continúa la arquitectura` · `resume the architecture` | `sa-skills:architecture-docs` | Workflow 1 resume — `workflow1/resume.md`, one segment per session |
| `restyle architecture` · `fix documentation prose` · `apply prose style` · `migrate to prose contract` | `sa-skills:architecture-docs` | Workflow 12 — Prose Style Retrofit. `/restyle-architecture` invokes it |
| `regenerate explorer headers` · `add explorer headers` · `backfill explorer headers` | `sa-skills:architecture-explorer-headers` | Backfill `<!-- EXPLORER_HEADER -->` blocks into legacy `docs/NN-*.md` and `docs/components/**/*.md`. Slash-command alias: `/regenerate-explorer-headers` (with optional `--force`, `--dry-run`, or `<path-glob>`). |

What each skill does beyond that line: the rule of its name in `.claude/rules/`.

**CRITICAL — release vs export are different skills**: "release my architecture" is the Draft → Released lifecycle (`architecture-lifecycle` — bumps version, writes CHANGELOG, creates `architecture-v{version}` git tag). "export my architecture" is `.docx` generation (`architecture-docs-export`). These MUST NOT be confused. If phrasing is ambiguous, default to `architecture-lifecycle` for release phrasing and `architecture-docs-export` for "word", "docx", "deliverable", "executive summary document" phrasing.

**Deterministic slash-command fallback**: `/release-architecture` invokes `architecture-lifecycle` directly, bypassing phrase matching.

## Plugin Structure

Six plugins move together with one version — sa-skills and the five it depends on — and `sa-alia` versions itself. Skills are invoked as `<plugin>:<skill>`, agents as `<plugin>:<role>:<name>`.

| Path | What it holds |
|---|---|
| `.claude-plugin/` | Plugin manifest (`plugin.json`, **authoritative version**) and marketplace registry (`marketplace.json`) |
| `skills/`, `agents/` | sa-skills: `architecture-docs`, `architecture-component-guardian`, `architecture-explorer-headers`, `architecture-lifecycle`; agents `segment-runner`, `principle-quality-reviewer`, `worksheet-judge` |
| `plugins/sa-requirements/` | `architecture-readiness`, `architecture-capability-alignment` (the bundled BIAN and cross-industry corpora). Runs without sa-skills, except the PDF, the PO Spec sync and the judge |
| `plugins/sa-records/` | `architecture-definition-record`, `technical-debt-records`. A catalog repository installs it alone |
| `plugins/sa-analysis/` | `architecture-analysis`, `architecture-traceability` |
| `plugins/sa-delivery/` | `architecture-dev-handoff`, `architecture-docs-export`, `architecture-index-export`, `architecture-ci-setup` |
| `plugins/sa-visualization/` | `architecture-command-center`, `architecture-video` |
| `plugins/sa-alia/` | Claude Code mods under `hooks/`; optional, never a dependency; reads what the skills write, never edits an architecture document |
| `scripts/shared/` | Code more than one skill uses: the read layer, the findings contract, packs, architecture types, frameworks. Old paths re-export |
| `scripts/judge.js` | The one judge (below) |
| `scripts/plugin-root.ts` | The one answer to where the plugin is installed — never a Glob over `~/.claude/plugins/cache/` |
| `scripts/skill-catalog.json` | One category per skill and its `depends_on`; `bun run check:catalog` fails on an undeclared cross-skill coupling |
| `tools/docgen/` | Word and PDF generation; its packages are the root `package.json`'s |
| `docs/` | User documentation, plus `DESIGN_NOTES.md` |
| `.claude/rules/` | The detail of each skill, script and contract, loaded by path; not shipped in the release package |

**Between plugins**: a plugin reaches sa-skills through its own `scripts/sa-skills.js` (`--sa-skills`, `SA_SKILLS_DIR`, the repo layout, the install registry); skill steps name it `[sa_skills_dir]`. sa-skills reaches sa-records, sa-requirements and sa-visualization through the copy under `plugins/` in its own root.

**Agents** are dispatched by a skill through the Agent tool, never invoked from a user-facing prompt. Their model and effort pins are in each frontmatter; `handoff-asset-generator`, `segment-runner` and `adr-writer` carry no model pin by design — the orchestrator pins them per call.

## Code Architecture

- **Skills**: a `SKILL.md`, its Markdown guides, templates and schemas, and the Bun code its steps run (`scripts/*.js`, `utils/*.ts`). The deterministic work lives in the code, not in the Markdown.
- **Component facts**: `scripts/shared/component-facts.ts` (CLI `component-cli.ts list | index | readme | check`) is the only reader of the component tuple — never hand-parse `docs/components/**` or the index.
- **Facts ledger**: `scripts/shared/arch-facts.js <project> [--section <name>]` collects systems, components, ADRs, TDRs, integrations, phases and flows once; workflows read it first and re-run it after every write.
- **Explorer**: `scripts/shared/explorer-cli.ts manifest | findings | check` — the front door to a project's documents, and the `EXPLORER_HEADER` gate (`header-detector.ts` is the one parser).
- **Findings contract**: `scripts/shared/findings.js` is the one parser of analysis findings.
- **Analysis pipeline**: `analysis-prepare.js` cuts a payload, the agent writes a fill, `render-analysis.js` renders and checks it. An agent never explores the corpus or types a report.
- **Payloads**: `section-prepare.js`, `diagram-prepare.js`, `principle-gate-prepare.js`, `handoff-prepare.js` and `adr-prepare.js` cut what a writer reads, instead of the guides whole.
- **Gates**: `principle-check.js`, `prose-check.js`, `docs-stats.js`, `label-check.js`, `mermaid-check.js`, `flow-check.js`, `integration-check.js`, `tdr-check.js`, `kit-check.js`, `contract-check.js`. Run the script, never the rules by hand; a finding that names a line is an edit at that line, never a re-dispatch.
- **Judge**: every semantic verdict over candidates code found is one typed question to `scripts/judge.js` — never a private lexicon or substring test. The default engine, `agent`, writes worksheets the `worksheet-judge` agent answers; there is no fallback, so an unanswered item is **undecided**, reported and never guessed. Counts, arithmetic, dates and thresholds are never judged. Read the rule `judge.md` before changing a judged site, wherever the caller lives: it was settled by measurement.
- **Packages**: every npm `require` goes through `scripts/shared/pinned.js` (`pinnedRequire`), or through sa-delivery's `requireFromSaSkills`. Runtime is **Bun only**; `node` is not an authorized runtime.
- **Document export**: `bun run tools/docgen/generate-doc.js --type solution-architecture|adr|handoff|po-spec --input <file.md> --output <file> [--format docx|pdf] [--lang en|es] [--mermaid auto|on|off]`. The PDF font drops what it cannot map: extend `GLYPH_MAP` in `render-pdf.js`. Every degraded Mermaid path keeps the diagram's source.

**Versioning**: sa-skills, sa-records, sa-requirements, sa-analysis, sa-delivery and sa-visualization move together; the optional **sa-alia** versions itself (`plugins/sa-alia/.claude-plugin/plugin.json`). Canonical version lives in `.claude-plugin/plugin.json` — `marketplace.json`, `package.json`, `CHANGELOG.md` and the README badge track it, and `scripts/build-release.sh` reads it rather than hardcoding one.

**Commits** follow scoped Conventional Commits: `<type>(<scope>): <description>`, with `!` after the scope for a breaking change. A commit that ships a release appends the version — `feat(component-guardian): one tested parser for the component tuple v5.2.0`. Commits that do not move the version (`docs:`, `chore:`, `refactor:`) carry **no** version suffix. The `/release` skill bumps, commits, and pushes.

---

## Architecture Documentation Rules

Detailed per-skill documentation lives in each `skills/<skill-name>/SKILL.md` — consult those when invoking a skill. This section captures only the cross-cutting rules Claude must honor while operating in this repo.

### Quick Reference
- All architecture documents must be named `ARCHITECTURE.md`
- Primary template: `ARCHITECTURE_DOCUMENTATION_GUIDE.md` (inside `skills/architecture-docs/`)
- ADR template and guide: `plugins/sa-records/skills/architecture-definition-record/` (the ADR skill ships in the `sa-records` plugin, a dependency of `sa-skills`)
- Every `ARCHITECTURE.md` carries a semantic version (see "Architecture Versioning" below)

### Four-Phase Workflow
1. **Business Requirements** (PO) → `architecture-readiness` → PO Spec
   - **1.5 Capability Alignment Gate** (Architecture Governance) → `architecture-capability-alignment` → the declared framework's report (`BIAN_ALIGNMENT.md` for BIAN, `CAPABILITY_ALIGNMENT.md` otherwise) — mandatory before Phase 2 Workflow 1 once a framework is declared
2. **Technical Architecture** (Architecture Team) → `architecture-docs` → ARCHITECTURE.md
3. **Architecture Analysis** (Architecture Team; CI on every pull request) → `architecture-analysis` → the ten lenses' reports in `analysis/` — the plugin's recommended judgement of an architecture; `architecture-analysis.yml` re-runs the lenses a change impacts and decides its merge. Compliance contracts, when an organization has them, come with its institution pack and are not a phase of the base
4. **Development Handoff** (Dev Team) → `architecture-dev-handoff` → per-component handoffs + assets
   - **Architecture Index** (CI, after each release) → `architecture-index-export` → the `sa-index/1` bundle an MCP server serves to developers' IDEs: search at the tag, build packs once the regenerated kit is committed

**Workflow 1's gates**, in order: documentation language (Step 0.1, no skip), PO Spec (four routes, `SKIP PO SPEC` among them), capability alignment (Step 0.3; a declared framework requires its report, `none` passes), HLD intake (Step 0.4, no skip override; Mermaid preferred, a picture transcribed to `<name>.hld.mmd`). The last two cascade-skip only when an earlier one was skipped. An inbound HLD is not held to the house diagram conventions. Detail: the rule `create-workflow.md`.

### Architecture Versioning

Every architecture carries a semantic version in its `ARCHITECTURE.md` header (`ARCHITECTURE_VERSION`, `ARCHITECTURE_STATUS`: Draft · Released · Deprecated), and every component file carries its own beside it.

- **MAJOR**: something a consumer relied on is gone, or the structure changed. **MINOR**: something added, or a decision moved. **PATCH**: only the text changed. `lifecycle.js` recommends the bump; the user confirms it.
- **Git tag**: `architecture-v{version}`, namespaced apart from this plugin's `v*` tags. The tag is the only baseline: no archive snapshots, and a release needs git.
- Downstream artifacts name the architecture version they were cut from.

### ADR Scope Partition
- **ADR-001 … ADR-100** — **Institutional** (org-wide Architecture Team decisions)
- **ADR-101+** — **User / Project** (local to a single project)

Institutional range is hard-capped at 100; overflow blocks until an existing institutional ADR is superseded or the new decision is reclassified.

**Institutional ADRs live in the project.** When an organization keeps its institutional catalog outside the project, it is imported into `adr/` by `architecture-definition-record` Workflow 6 — never referenced by absolute path. Citations must resolve on disk: ID assignment, Layer 2 principle review, compliance validation and traceability all read `adr/*.md`, and a catalog they cannot open degrades each of them silently. Imported ADRs are copies and do not track the source catalog; re-run the import after a catalog update and never hand-edit an imported institutional ADR locally.

### Component Index Policy
`docs/components/README.md` is writable **only** by `architecture-component-guardian`, which enforces the fixed 5-column schema (`#`, `Component`, `File`, `Type`, `Technology`) with grouped system headers for multi-system architectures. Redirect direct-edit requests there.

**The component file is the source of truth; the index is derived from it.** `docs/components/**/*.md` holds the authoritative `**Type:**`, `**Technology:**` and H1; the README is regenerated from those files and can be stale between guardian `sync` runs. No skill may hand-parse either one — read the tuple through `component-cli.ts` (see "Component facts parser" above), which reads the files and reports index drift as a finding.

### Component Naming Fidelity

Every user-visible artifact names a component by its **canonical full name**, exactly as the H1 of its file gives it (`name` from `component-cli.ts list`) — never abbreviated or aliased, even where a source document shortens it. The file wins over the index, and a mismatch is reported as index drift. An `**Internal Name:**` is a second identifier shown beside the canonical name, never instead of it. Every agent that writes about the architecture carries a `## Component Naming Fidelity` block; keep the blocks in step (the two variants: the rule `agents.md`).

### Documentation Language (EN / ES)

Skill files, agent files, templates and every internal instruction in this plugin are written in
**English and stay English, permanently**. The **documents the plugin writes into the user's
project** are authored in the language the architect selects at `architecture-docs` Workflow 1
**Step 0.1** — the first gate, ahead of the PO Spec gate. Supported values: `en`, `es`.

`<!-- DOC_LANGUAGE: es -->` at the top of `ARCHITECTURE.md` is the single authority. Every structural heading carries an English anchor comment (`SECTION:`, `PRINCIPLE:`, `LABEL:`) in all languages; every gate and parser matches the anchor, never the visible text, and never pins a heading level.

**Never localized** (translating any of these breaks a parser, silently and downstream):
requirement codes, ADR/TDR ids, status enum values (`Compliant`, `Approved`, `Draft`,
`Not Covered`, …), the literal `Not documented`, table **column headers**, **code identifiers of the documented
system** (API paths, fields, schema / message / enum names, topics, tables, key prefixes — the handoff assets copy them
verbatim; `scripts/shared/identifier-check.js` warns on a Spanish one, the judge deciding), all filenames and
directory names, all HTML-comment marker names and values, `EXPLORER_HEADER` field **keys**
(values localize), `# Component Details`, `COMPLIANCE_MANIFEST.md` in full, Keep a Changelog
keywords, Mermaid keywords, the four `classDef` role names, the four `#### Diagram: …` headings,
and every vocabulary the SA Design Language Standard governs — including its tag **values**.

**Normative reference**: `skills/architecture-docs/references/LANGUAGE_POLICY.md`, loaded on demand.

### Prose Style (generated documentation)

What the plugin writes into a project is minimal prose, direct, technical; this repo's own instructions are not bound by it.

- **Form ladder**: a table, then bullets or `**Label**: value.` lines, then a Mermaid diagram; prose is the fallback, only in the designated slots.
- **Never**: template boilerplate, filler, meta-narration, hedges, marketing register, first or second person, mannered prose. Both language branches are normative.
- **No file-length cap**: sentences ≤ 25 words, paragraphs ≤ 70 words, as warnings. Do not reintroduce a line count per file. Split, never delete a fact.
- **Budgets** (`docs-stats.js`): file sizes warn; the shape budgets (principle, risk cell, `I-nn` block, component descriptor, ADR and TDR sections) block a project stamped `<!-- PROSE_STYLE: v1 -->`. A project without the stamp only gets a report.
- **Enforcement is code**: `prose-check.js` at the first write, at each edit, at the release and in the restyle, plus the `Write | Edit` hooks in `hooks/hooks.json`. No gate scores register or form beyond its rules: that is the author's responsibility.

**Normative**: `skills/architecture-docs/references/PROSE_STYLE.md`; executable rules: `skills/architecture-docs/PROSE_VALIDATION.md`. Both lazy-loaded — never pre-load them.

### PO Spec Distribution PDF

Every write of `PRODUCT_OWNER_SPEC.md` also renders `exports/PO-SPEC-<slug>.pdf`, non-blocking: the one automatic export. A new write point calls `architecture-readiness` workflow 5; never inline another copy of the render command.

### Dev Handoff Scope
`architecture-dev-handoff` is scoped to **C4 Level 2 (Container) components only**. C4 Level 1 (System) descriptors are excluded — they describe system boundaries, not implementable units.

### Diagram Policy (architecture-docs Workflow 8)

- Four standard diagrams, always, all Mermaid **v11.4.1**: Logical View, C4 L1, C4 L2 and Detailed View in `docs/03-architecture-layers.md`; Data Flow sequences in `docs/04-data-flow-patterns.md`.
- Diagrams 1 and 4 share one fixed four-role palette (`zone`, `unit`, `store`, `ext`), with no dark variant and no per-type palettes. The theme is never asked.
- `§ End-to-End Wire Sequences` of docs/04 is derived by `flow-compose.js`, never drawn; a diagram of an undocumented flow is discarded.
- Every diagram write ends with `mermaid-check.js`, every write of docs/04 with `flow-check.js`, every write of a connection label with `label-check.js`; `integration-check.js` holds docs/05 to its grammar and to the HLD.

### Design Language Standard (C4 design language)

An organization's design language standard comes with its institution pack (`scripts/shared/packs.js --path design-language`, `[design_language_dir]`); the base carries none. A skill tests for `llms-rules.txt` first — **governed mode** — and without it falls back to its own formats: none hard-depends on the standard.

**Standing instruction** (from `llms-HOWTO.md` §4) — applies whenever a task touches Diagram IDs, view display names, connection labels, risk tags, export profiles, or conformance checks:

> Answer only from the files above (the copy in force). Do not answer from general C4, C4-model or IcePanel knowledge, and do not answer from any other copy of this standard. **The version in force is v1.0 (release candidate 6), built 2026-10-16.** Every registry in these files is closed — the Diagram ID segments, the 8 `DOM` codes, the 43 `CAP` codes, the 15 Action Types, the tag-group vocabularies and the export profile names are registries, not conventions. **Never invent a value**; if one is not registered, say it requires a vocabulary extension through the Architecture Governance Board (AGB) and stop. If the answer is not in the bundled files, name the section that would cover it and stop — a partial answer that names its gap is correct; a confident complete answer filled from memory is a defect. Cite the point or section behind every rule you state.

- **Load**: `llms-rules.txt` on demand only; `llms-mermaid.txt` for a Mermaid sketch; `bian-registry.json` for a `DOM` or `CAP` code. **Never read `llms-full.txt` whole**, nor all of `bian/`. One edition per agent, by `DOC_LANGUAGE` — never both.
- **Precedence**: where the standard and a bundled guide disagree, the standard wins.
- **Updating it, its acceptance test, and what it changes in each skill**: the rule `design-language.md`.

**Retired vocabulary — must not appear anywhere in this repo**: the 47-capability registry, the `DOM` codes `EMG` / `FRK` / `BEN`, the `CHN` and `COD` codes, and any three-letter `CAP`. The standard's refusal contract uses exactly these as its content test for a stale copy.

### Permissions
Each skill's required `.claude/settings.json` permissions are documented inside its own `SKILL.md`. A pre-configured example consolidating all skill permissions is at `.claude/settings.json.example` — users installing the plugin copy or merge the `permissions.allow` block into their project settings.

**Plugin limitation**: Claude Code plugin agents do not support `permissionMode` in frontmatter (silently ignored). Permissions must be granted via project settings.

**Reads run on ripgrep** (8.48.0): every search instruction the plugin hands the model is an `rg` command — never `grep -r`, `find -name` or `cat | grep` — and `Bash(rg *)` is in the example permissions and every per-skill snippet. Conversion traps when writing one: in `rg`, `-E` is encoding, `-r` is replace, `-L` follows symlinks and `-h` is help; `--include=` is `-g`; a placeholder such as `ADR-{NNN}` needs `-F` or it parses as a quantifier; `rg -c` prints nothing on zero matches. `/setup` Step 8 runs `scripts/setup-ripgrep.ts` (8.49.0): it reports `rg` on PATH, PCRE2 and the `Bash(rg *)` grant, and writes `env.USE_BUILTIN_RIPGREP = "0"` into the project settings when a system ripgrep exists and neither scope sets the key, so the built-in Grep tool and the skills' searches use the same binary; with no ripgrep it writes nothing and names the install command.

### Optional MCP: context7
`architecture-dev-handoff` and `architecture-docs` optionally use context7 when configured:
- `resolve-library-id` — finds the context7 library ID for a framework/tool
- `query-docs` — fetches up-to-date documentation for the resolved library, scoped to a topic

**Constraint**: context7 informs **syntax and structure only** — never content or data values. The Asset Fidelity Rule and "no invention" policy remain absolute; all data values come from architecture docs. If context7 is not configured, both skills degrade gracefully using built-in templates.
