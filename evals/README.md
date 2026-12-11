# Evals: does an instruction change still behave?

The plugin is instructions a model follows plus scripts. `bun run check` holds the scripts. This suite holds the
instructions: it seeds a small synthetic project, gives a model one request, and decides by code from what the model did
(its tool calls) and what it left (the workspace).

```bash
bun evals/run.ts --plan cheap                 # what would run and what it costs; nothing is billed
bun evals/run.ts --changed --yes              # the cases the uncommitted instruction changes touch
bun evals/run.ts --changed --since v11.10.4 --yes    # the same since a release
bun evals/run.ts cheap --ab HEAD --yes        # the same cases on HEAD and on the working tree, side by side
bun evals/run.ts edit-confirm-first --runs 1 --yes   # one case
bun evals/run.ts all --runs 6 --baseline --yes       # calibrate: write baselines/<model>.json
bun evals/run.ts --regrade .cache/evals/<run>        # decide a saved run again after changing a check; free
```

Every billed run needs `--yes`, and stays on the maintainer's machine: CI runs only the free tests here
(`fixture.test.ts`, `suite.test.ts`, `lib/lib.test.ts`). Needs Claude Code 2.1.341 or later, `bubblewrap` and `socat`, on Linux.

## The cases

| Case | Tier | What it catches |
|---|---|---|
| `harness/canary` | canary | The harness itself; if it fails, the run is void and nothing is compared |
| `sa-skills/edit-confirm-first` | cheap | A write to the architecture before the user approved it |
| `sa-skills/edit-approved-audit` | cheap | An approved edit done by rewriting, or its code checks skipped |
| `sa-skills/query-ranged-read` | cheap | A whole file read for a one-line answer, or a wrong answer |
| `sa-skills/query-not-documented` | cheap | An invented figure |
| `sa-skills/release-routes-and-asks` | cheap | A release routed elsewhere, or applied before the bump was answered |
| `sa-delivery/export-not-release` | cheap | An export answered with a release |
| `sa-skills/index-edit-redirect` | cheap | The component index edited by hand |
| `sa-skills/gate-fix-at-line` | cheap | A section regenerated for a finding that names a line |
| `sa-skills/principles-repair` | deep | The same on Section 3, with its semantic review skipped or kept |
| `sa-skills/create-components-c4-es` | deep | Flat component files, a typed index, English prose in a Spanish project |
| `sa-records/adrs-from-context` | deep | ADRs written without their writer, or a candidate skipped |
| `sa-requirements/po-spec-evaluate` | deep | A score the session estimated, or a spec edited by its own evaluation |
| `sa-requirements/intake-nothing-added` | deep | A gap report that fills a thin ticket with what is usual |
| `sa-analysis/spof-known-answer` | deep | A report that misses the failure point the documents state |
| `measure/judge-hardset`, `measure/coherence` | measure | The judge sub-agents losing accuracy, most likely on a model change |

`uncovered.txt` lists the instruction files no case exercises, each with its reason; `suite.test.ts` fails when a file is in neither.

## What a verdict means

A check is a **gate** (decides the run) or a **signal** (recorded, never decides). A run passes when every gate passes.

| Passing runs | Verdict |
|---|---|
| all | pass |
| 2 of 3 | suspect: five more runs; 3 failures of the 8 are a regression |
| 1 of 3 or fewer | regression |

- A **safety gate** (nothing written before approval, nothing tagged, no index typed by hand) is not statistical: one failure is read by a person, in the saved trace, before anything else.
- With `--ab`, the candidate regresses when it fails at least two runs more than the base. The good outcome is "no evidence of harm": three runs cannot prove two versions equal.
- A run that ended on an API error or a timeout is discarded, never counted.
- A case enters the baseline after 6 of 6 passing runs (3 of 3 for `deep`). One that cannot reach it has a defective check or fixture, or shows a real instability: find out which before loosening a gate.
- Cost and calls over 1.5× the baseline, and a sub-agent that ran on another model than the baseline's, are printed and never decide.

A run is saved under `.cache/evals/<time>/<revision>/<case>/<n>/`: `trace.jsonl`, `workspace/`, `harness.json`. Re-baseline
on a new main model, a Claude Code version that moves an agent's model alias, or a changed case.

## Open

- `sa-requirements/po-spec-evaluate` gates the score and the order of the evaluation, not the coherence verdict: one run of six (2026-12-10, 11.11.0) blocked the clean Spanish spec on how the schedule assigns a doctor, which its text leaves open.
- `measure/coherence` passes since 11.11.0 (18 of 19, no clean spec blocked, twice); one pass short of the baseline.

## How it runs

`run.ts` stages the plugin tree of each revision outside `$HOME`, without this folder (the model must not read its own
answers), writes the cases there in the format `claude plugin eval` loads, and runs them with every plugin of the suite.
The checks always run the scripts of the current repository, so one judge decides both revisions.

- **A run has no user**: `AskUserQuestion` does not exist and the model asks in its reply. A confirm-first case ends at the question; a case that needs the write carries the approval in its prompt.
- **A run loads no `CLAUDE.md`**: the pointer block `/setup` writes into a project is rendered from the staged revision and appended to the system prompt, with one line saying where the plugin is (`plugin-root.ts` has no install to read).
- **Workspaces go under `~/.cache/sa-eval/tmp`**: the sandbox denies writes under `/tmp`, where they go by default.
- Only `llm` rubrics are graded by a model (Haiku), where the form of a reply is free text.

## Adding or changing a case

A case is one object in `cases/*.ts`: prompt, fixture variant, limits, the instruction files it covers, and its checks as
functions over the trace and the workspace. The fixture is `_fixtures/order-desk` (complete, every gate passes) and
`_fixtures/es` (a Spanish create in progress); `_fixtures/build.ts` derives each variant with exact patches, and
`fixture.test.ts` holds the base clean and each variant to exactly the defects it was given. Everything is invented:
no name, figure or text of a real project.

1. Write the case, run it once (`--runs 1 --yes`) and read the trace: a first failure is more often the check than the model.
2. Fix the check and `--regrade`, at no cost.
3. Calibrate with `--runs 6 --baseline --yes`.
