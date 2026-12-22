---
paths:
  - "skills/architecture-docs/references/PROSE_STYLE.md"
  - "skills/architecture-docs/PROSE_{VALIDATION,RETROFIT_WORKFLOW}.md"
  - "skills/architecture-docs/RESTRUCTURING_GUIDE.md"
  - "skills/architecture-docs/scripts/{prose-check,prose-hook,docs-stats,fact-locate,qualifier-check,superseded-claims,edit-check}.js"
  - "scripts/shared/record-budgets.js"
  - "hooks/hooks.json"
  - "commands/restyle-architecture.md"
---

# Prose style and its gate

Workflow 12 — Prose Style Retrofit. Applies `references/PROSE_STYLE.md` to an architecture written before the contract, then stamps `<!-- PROSE_STYLE: v1 -->` so the Content Hygiene Gate switches from `report-only` to `enforcing`. Slash-command alias: `/restyle-architecture` (with optional `--dry-run`, `--file <glob>`, `--force`).

Documentation the plugin writes into a user's project is **minimal prose, direct, technical**.
Skill and agent files in this repo are instructional and are not bound by this — the contract
governs output, not instructions.

**Form ladder** — pick the first form that fits: a table for ≥2 items with ≥2 attributes; bullets
or `**Label**: value.` triplets for ≥2 items with one attribute; a Mermaid diagram for interactions
and structure; a single `**Label**: value.` line for one labelled fact. **Prose is the fallback,
never the default**, and is allowed only in a closed list of designated slots (mission statement,
Problem Statement, Solution, 30-second summary, per-UC delta, out-of-domain clause, ADR
Context/Rationale/Consequences, TDR Impact, principle Description).

**Never**: template boilerplate that leaked into a deliverable ("This section provides a visual
representation…"), filler openers, meta-narration about the document's own layout, hedges,
marketing register, first/second person in `docs/**`, or **mannered prose** — metaphor and flourish
where a literal phrase exists (*a dial worth turning* for *a parameter worth varying*; `PROSE_STYLE.md`
§4.5, from Anthropic's Fable 5.1 prompting guide § Writing density, carried by every agent's Prose Style block). Present tense, active voice, third person
about the system. Both language branches are normative — Spanish adds impersonal `se` and pro-drop
first person (`aprovechamos`), which a pronoun-only check misses.

**No file-length cap.** The contract caps sentences (≤25 words) and paragraphs (≤70 words), and
those are WARNINGs. It never counts lines in a file. The `~400` / `~130` line figures that used to
appear in `RESTRUCTURING_GUIDE.md` were stale and have been removed — do not reintroduce them.
Split, never delete: dropping a fact to satisfy a length finding is a defect, not compliance.

**Enforcement** is three-tier. `ARCHITECTURE.md` + `docs/**` are gate-enforced by
`PROSE_VALIDATION.md` (Step 5.7 Content Hygiene Gate check 3, Post-Write Check F, the release check
release scope) — 5 BLOCKING lexical rules, 8 WARNING judgement rules (`S-DENSITY-02` is mannered prose).
**And at the moment of writing**: the plugin's `PreToolUse` / `PostToolUse` hooks on `Write | Edit`
(`hooks/hooks.json` runs `skills/architecture-docs/scripts/prose-hook.js` on Bun — no `sh`, every OS since 11.8.2) run `prose-check.js` on the **new lines** of a
call to `ARCHITECTURE.md`, `docs/**`, a project ADR or a TDR — before: a BLOCKING lexical rule denies the call under an
enforcing project, with the rule and its fix; after: the length and form warnings come back as context in the same turn.
Judgement rules stay with the gates (no judge, no network in a hook, ~100 ms). Why: without it a first write
comes back with hundreds of warnings fixed pass after pass, and an edit never sees the length rules.
**The rulebook is code**: `skills/architecture-docs/scripts/prose-check.js <project> [--scope] [--file …] [--judge] [--deep] [--json] [--warn-only]`
runs every rule — the blocklists as the regexes the rulebook prints (both branches always), the mechanical warnings by count,
the proper-noun guard from the ledger — and hands the judgement rules to `scripts/judge.js`, one Noul per regex candidate
(`S-VOICE-01` pro-drop verb, `S-VOICE-02`, `S-VOICE-03`, `S-DENSITY-01`, `S-DENSITY-02`; `--deep` reads every paragraph for
mannered prose); a candidate no judge has answered is reported as undecided, never kept, and every dismissal prints with its probability.
**The four workflows call the script**: Step 5.7 check 3 (`--scope first-write`),
Post-Write Check F (`--scope edit --file`, run with G, H, I and the facts ledger by one command, `scripts/edit-check.js`), the release check (`--scope release`, blocking, the waiver reason carried into the
release notes) and Workflow 12 / `/restyle-architecture` (`--scope release`, with the judge where a key is set); the scope map of
Appendix A is code in the script (`SCOPES` / `GROUP_OF` — `edit` runs Groups 1, 2, 6 and 8, `release` enforces whatever the marker says,
`PROSE_STYLE_WAIVED` exempts it and prints). ADRs, TDRs, handoffs,
analysis and alignment carry the contract without a gate.
`S-VOICE-01` runs the pronouns of `DOC_LANGUAGE` only, case-sensitively, outside code spans and quoted text, and code
dismisses accented `-amos` nouns (`préstamos`, `últimos`), since a case-blind bilingual list blocks
`East US` and `us-east-1`; a changelog is checked in its `[Unreleased]` block only and never for length; a multi-line
comment (an `EXPLORER_HEADER`) is not prose; **Group 8 — history** adds `S-HIST-01` dated narration (judged; weak
markers such as "desde el" count only beside a date or an amendment) and `S-HIST-02` edit-marker comments
(`<!-- corregido … -->`, BLOCKING); `S-FORM-01` counts a section's subsection tables; an identifier (`I-04`) is a
density token. Workflow 12 applies size budgets **before** splits, may delete a fact only where `fact-locate.js` finds
it at the kept link ("never drop a fact from the corpus"), and reviews every section with `qualifier-check.js`
(a dropped `Proposed`, `no verificado`, severity, unmeasured threshold or cost against the baseline) and `superseded-claims.js` (retired ADR wording still asserted — a shortlist, not a
gate) before stamping; a restyle is update intent under the confirm-first rule, its change set the `--dry-run` report.
`flow-check.js` flags prose after the phase list on a `**Phases**:` line (`phases-prose`). **ADRs and TDRs are held to
the same standard**: per-section word budgets (ADR Context 250 · Decision 500 · Rationale 250 · Consequences 300 · Alternatives 250,
body ≤ 1,500; TDR Description 200 · Impact 150 · Solutions 150, body ≤ 600) and one line per log entry, in `docs-stats.js`
(`tdr-check.js` requires the same function) and `prose-check.js --scope records` (logs skipped) — BLOCKING once stamped; their **structure is English with no anchor comment** (`LANGUAGE_POLICY.md` §4 *Records*, one vocabulary in `record-structure.js`: `S-STRUCT-01` for a project ADR, `structure-localized` in `tdr-check.js`); the ADR
template's Rationale and Consequences are one-line bullets and Alternatives one table; `architecture-definition-record`
Workflow 10 (Compact ADRs) and `technical-debt-records` Compact rewrite a record to the decision / compromise in force, and
Workflow 12 Stage 6 hands them the records over budget. An institution pack's compliance contracts get the
banned-construction rules only, because their structure is written by code.

No gate scores prose quality beyond the lexical rules — register drift, form choice, whether a
paragraph earns its place. Treat Tier B/C prose quality as an authoring responsibility.

**Retrofit**: documents without `<!-- PROSE_STYLE: v1 -->` run in `report-only` mode — findings
print, nothing blocks — so an unrelated one-line edit never forces a rewrite. `/restyle-architecture`
migrates on demand; the release check enforces it.

**Budgets, not caps**. `skills/architecture-docs/scripts/docs-stats.js <project>` reports
bytes per file against soft budgets (`ARCHITECTURE.md` 8 KB, `docs/02` 24 KB, `docs/04` 40 KB,
`docs/10` and `docs/11` 12 KB, a component descriptor 10 KB — the command center's dossier cuts a
page at 12 KB — a changelog entry 6 KB) and the shapes that inflate a corpus: a principle over its
budget (Description one sentence ≤ 25 words, ≤ 5 Implementation bullets, exactly 3 Trade-offs), a
hand-drawn end-to-end sequence (§ End-to-End Wire Sequences is derived by `flow-compose.js` from the phase
panels, so the `sequenceDiagram` per phase is **required**: the one sequence anyone authors, drawn once,
reused by every flow — without the panels there is nothing to derive), a risk row that argues instead of linking its
ADR / TDR, the ADR index restated in `docs/11` (`adr/README.md` is the index), a component
described outside its file (**describe once**: its file describes it, every other section names
and links it). It runs at Step 5.7 check 4, Post-Write Check G and the release check. **The
shape budgets block a stamped project** (`--enforce`, or `PROSE_STYLE: v1`): principle, risk-register cell **per
column**, ≤ 150 words per `I-nn` block of docs/05, a component descriptor ≤ 12 KB without its header — each with the
fix P-BUDGET-01 gives a principle ("move it to the ADR it cites"). Section-file byte budgets and changelog budgets stay WARNING — the no-file-length-cap rule
holds for section files. Project ADRs (101+) are reported against the ADR size standard (≤ 1,500 words of decision
body, `## Review History` excluded; `ADR_GUIDE.md` § Decision Body and Amendment Log), WARNING only. `--strict` is a
CI opt-in. Table and rules: `ARCHITECTURE_DOCUMENTATION_GUIDE.md` → "Authoring budgets".
