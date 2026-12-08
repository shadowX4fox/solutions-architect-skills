# RUN teams: Tier 0 and escalations

A RUN team maintains a component built from a released architecture, without an architect at hand. The policy is
the architecture's, and it applies to the components' repositories: from a component's IDE, the AI requests small,
safe changes to the architecture (**Tier 0**), which the architecture repository applies without an architect, and
turns everything else into an **escalation**, a structured request a human architect answers. The architecture is
never changed behind the architect's back.

**The architecture repository is the architect's** (11.2.0). The declaration changes nothing about a session there:
every edit is confirmed first (before → after) and no request becomes an escalation on its own. That repository is
where the requests arrive and are answered: Tier 0 requests applied by `architecture-tier0.yml`, escalations imported,
listed and closed, a release naming the ones it resolves.

| Tier | Who decides | What it covers |
|---|---|---|
| **Tier 0** | The AI in a component's repository, under the architecture's policy | Four writes, requested from the IDE and applied by the architecture repository, when nothing is in doubt and no trigger is crossed |
| **Tier 1** | SA office hours | An escalation: a question or a change that needs an architect |
| **Tier 2** | Design authority | An escalation that is CHANGE work: scope, structure, a new direction |

## Turning it on

1. Declare the project a RUN-team project:
   `bun <sa_skills_dir>/scripts/shared/support.js <project> --declare run`. This writes `"support": "run"` into
   `.sa-skills/project.json`.
2. Release the architecture once (`release my architecture`). Tier 0 applies only after the first `architecture-v*`
   tag. Before it, every write is confirmed.
3. Check it: `bun <sa_skills_dir>/scripts/shared/support.js <project>` prints whether Tier 0 applies and lists the
   triggers.

`/setup` writes the rules into the project's `CLAUDE.md` (§ RUN teams): that the policy is for the components, that
an edit in the architecture repository is confirmed first, and how escalations are imported, answered and — only when
the user asks — opened there. The components get theirs in the build packs' `BUILD.md` (rules 9 and 10).

## The policy

### The four Tier 0 writes

| Kind | What |
|---|---|
| `tdr-workaround` | A workaround recorded as a new TDR, status `Open` |
| `tdr-status` | A TDR status move that `tdr-check.js --move` accepts, with a dated History note. `Won't Fix` is excluded: that is the architect's decision |
| `adr-proposed` | A project ADR (101+) with status `Proposed`, never `Accepted` |
| `doc-fix` | A wording, typo or link fix in `docs/` that changes no fact: no value, name, id, integration, technology, decision or status |

A component's IDE agent requests them (`preview_tier0`); the architecture repository writes them without an architect
(`architecture-tier0.yml`, § Tier 0 from the IDE). **A doubt is not Tier 0**: a request that leaves anything open is
an escalation. In the architecture repository itself the architect edits, and every write is confirmed.

### The triggers

| Trigger | Crossed by, for example |
|---|---|
| `new-integration` | An external system or an integration the architecture does not have |
| `data-classification` | Data moving to a new class, or personal data leaving through a new path |
| `cross-domain` | A change another domain or team owns |
| `security-iam` | Authentication, authorization, secrets, trust boundaries — including an interface whose authentication is not documented |
| `regulatory` | Regulatory or audit scope |
| `new-technology` | A new technology, product or vendor |
| `low-confidence` | Anything the AI cannot settle from the documents: an empty contract, a missing fact, a decision still `Proposed` the code depends on |

A crossed trigger **writes nothing to the architecture**: the request becomes an escalation.

## Escalations

### The record

Every escalation is a file, `escalations/ESC-NNN-<slug>.md`, in the architecture repository. Its front matter holds
`status` (`Open`, `In Review`, `Resolved`, `Rejected`), `date`, `architecture`, `route`, `triggers`, `components`,
`integrations`, `adrs`, `tdrs`, `requested_by`, `issue`, `resolution` and `closed`. Its body has these sections:

| Section | Content |
|---|---|
| Request | What was asked, verbatim: the task, never a "yes" to a question |
| Why it needs an architect | One row per trigger, with its evidence: a file and line, or a build-pack part and line |
| What the AI would propose (not applied) | The change the AI would have made, one line per item, using canonical names |
| Open questions for the architect | What only the architect can answer |
| Resolution | Written when it is closed |

The same content becomes an issue on the project's git host. GitHub, GitLab, Gitea and Azure DevOps are supported,
and the host is read from `origin`. The issue is titled `[ESC-NNN] <title>` and labelled `architecture-escalation`,
`tier-1` or `tier-2`, and `trigger:<id>`.

### Opened in the architecture repository, when asked

A session in the architecture repository never escalates on its own: the architect is there and decides. When the
user asks to escalate — to hand a decision to SA office hours or the design authority —:

1. The session writes the request as JSON and runs `escalate.js new <project> --from request.json`.
2. `escalate.js issue <project> ESC-NNN` prints the issue it would open: title, labels and body.
3. The session shows it to the user and asks. Only after a yes does it run `--create`.

Before 11.2.0 a session here escalated by itself whenever a request crossed a trigger, as if the architecture
repository were a RUN team's; it wrote records the architect then had to reject.

### From the IDE (the architecture MCP server)

A developer builds a component from its build pack, served by the MCP server (Alia). When something only the
architect can answer blocks the build, `BUILD.md` rule 9 makes the IDE agent escalate it instead of guessing or
keeping the questions in a local file.

```mermaid
sequenceDiagram
  participant D as Developer + IDE agent
  participant A as Alia (MCP server)
  participant G as Architecture repository
  D->>A: preview_escalation(request, questions, triggers, evidence)
  A-->>D: the issue [ESC-?] as it would be opened, and file_with
  D->>D: the user sees it and says yes
  D->>G: file_with.steps: the issue opened with the developer's own access
  D->>A: record_escalation(issue URL)
  G->>G: escalate.js import: the record ESC-NNN, numbered here
  G->>G: escalate.js retitle --apply: [ESC-?] becomes [ESC-NNN]
```

The server holds no token: the issue is filed with the developer's own access. The number is assigned in the
architecture repository on import, so two IDEs never collide. The server files escalations only for the projects it
is configured for (`archindex.escalation.projects`; locally, `local/compose.escalation.yaml` with
`SA_INDEX_ESCALATION_PROJECT` and `SA_INDEX_ESCALATION_REPOSITORY`). For any other project it hands the questions back
for the architects.

### Closing

The architect answers with a decision, a debt record or a release:

- `escalate.js close <project> ESC-NNN --by ADR-NNN|TDR-NNN|architecture-vX.Y.Z`
- `escalate.js close <project> ESC-NNN --rejected "<reason>"`

**When a release answers it**, name the escalation in the release:
`lifecycle.js plan <project> --resolves ESC-NNN`. The changelog entry says "ESC-NNN resolved by this release", and
`apply` closes the record by the new tag in the release commit itself. The receipt names the issue, so the release
PR can carry `Closes #N`. Escalations closed in any other way since the last tag are listed in the next release's
entry.

`escalate.js list <project>` is the open queue, and `escalate.js status <project> ESC-NNN "In Review"` marks one as
taken.

## Tier 0 from the IDE

The IDE agent works in the service repository, where the four Tier 0 writes do not belong. `BUILD.md` rule 10 makes
it request them. The architecture repository then writes them, after checking the policy again.

```mermaid
sequenceDiagram
  participant D as Developer + IDE agent
  participant A as Alia (MCP server)
  participant G as Architecture repository (CI)
  D->>A: preview_tier0(kind, request, components, evidence, fields)
  A-->>D: the issue [T0-?] as it would be opened, and file_with
  D->>D: the user sees it and says yes
  D->>G: the issue opened, labelled architecture-tier0
  D->>A: record_tier0(issue URL)
  G->>G: tier0.js prepare: the policy read again, a refusal commented
  G->>G: written: a doc fix by code, the others by Claude from the payload
  G->>G: tier0.js verify, then the release gates
  G->>G: PR tier0/issue-N with Closes #N, merged when the gates pass
  G->>A: architecture-index.yml dispatched as a draft: the record is searchable now
```

- **Typical uses**: a shortcut the build pack does not state (a cache, a retry, a stub), recorded as a workaround TDR,
  or a TDR the code has resolved, moved to `Resolved`. The merge dispatches the index as a draft (10.10.11), so the
  IDE reads the new record — and previews the next move on it — before the next release, which carries it as
  released (`what_changed`).
- **The label is the key.** The workflow runs only when someone who can triage or write puts the
  `architecture-tier0` label. On a public repository anyone may open an issue, and its text reaches Claude.
  The key is a person's: a label put by a bot, or by an account listed in `SA_TIER0_AGENTS`, is refused even with
  write access, so an automation account never authorizes its own request. A refused key comments on the issue
  who applied the label and why it does not count, and takes the label off; the request stands, so it is not
  labelled `tier0-refused`.
- **The IDE's classification is a claim.** `tier0.js prepare` reads the policy again in the architecture repository
  and refuses, with its reasons, a request that is not a Tier 0 write. That covers a kind outside the four, a
  component name that is not canonical, a status move that is not allowed, `Won't Fix`, and a doc fix whose text is
  not where it says.
- **The write propagates, and is checked.** A record is not one file: the TDR skill links both ways (TDR ↔ affected
  components — the descriptor's `**Technical Debt:**` line —, TDR ↔ ADR) and adds its row to the Risks and Technical Debt section; the ADR skill indexes and links.
  `tier0.js verify` allows that propagation over `docs/` and the project ADRs where every changed hunk names the
  record's id, and refuses an unrelated change, any institutional ADR (001–100), a fact of the ledger outside the
  record's own part (a name, type, technology, integration, flow, figure or another record's status), a new TDR
  without its Section 13 row or its link from each affected component, a record that does not match the request, and a doc fix that moves any fact of the ledger.
- **Merge**: with `SA_TIER0_AUTOMERGE=true`, the pull request is merged as soon as the gates pass. Tier 0 needs no
  architect's approval. Without the variable, or when a gate blocks, a team member merges it.

The issue format (`[T0-?] <title>`, labels `architecture-tier0` and `tier0:<kind>`, the kind's fields as JSON) is
defined by `scripts/shared/tier0.js`. The MCP server's `preview_tier0` renders it the same way.

## Who consumes the index

The build packs and the MCP server do not depend on an IDE. Three kinds of consumer read them:

| Consumer | How it reads | A person beside it |
|---|---|---|
| **A developer's IDE** | MCP: `get_build_pack`, `what_changed`, `preview_*` | Yes: answers, approves, files with their own access |
| **An unattended build agent** (a CI job, a platform's agent) | MCP, as the IDE | No: its work ends in a pull request a person reviews |
| **A deterministic pipeline** (client or migration generation) | Each part's `download_url`, pinned by `pack_revision` | Not needed: it interprets nothing, it copies the contract byte for byte |

An unattended build is declared in the service repository's binding: `"supervision": "unattended"` in
`.architecture.json`. Without the field, a person attends. `BUILD.md` then changes four things:

| Rule | Attended | Unattended |
|---|---|---|
| 3 and 5. A gap, or a choice the standards leave open | Ask; with no answer, a `TODO(architecture)` | A `TODO(architecture)` at once |
| 4. Security | Fail closed | The same: an agent never opens an interface |
| 9. Escalation | Preview, the person's yes, filed with their access | Preview, filed with the build's own identity: an escalation writes nothing |
| 10. Tier 0 | Preview, the person's yes, filed with `architecture-tier0` | `preview_tier0(…, supervision: "unattended")`, filed **without** `architecture-tier0` — the repository keys a kind in `tier0.auto` |

```mermaid
sequenceDiagram
  participant B as Build agent (unattended)
  participant A as Alia (MCP server)
  participant G as Architecture repository
  participant S as Service repository
  participant P as Reviewer
  B->>A: preview_tier0(supervision unattended)
  A-->>B: the issue [T0-?] with tier0 kind label only
  B->>G: the issue filed with the build's own identity
  B->>A: record_tier0(issue URL)
  B->>S: pull request listing Architecture requests
  P->>S: reviews the pull request
  P->>G: applies architecture-tier0 (the approval)
  G->>G: architecture-tier0.yml writes it, as for an IDE
```

The build's pull request lists every `TODO(architecture)` and every issue it filed under **Architecture requests**.
Its reviewer reads them there and applies `architecture-tier0` to the requests that should be written. The agent never
applies that label: the workflow refuses a bot, and the accounts listed in `SA_TIER0_AGENTS`.

### Fully unattended (10.12.0 – 10.14.0)

An architecture can let its build agents start some Tier 0 writes with no person between the request and the merge.
The agent still never applies `architecture-tier0`: when it opens the issue, the architecture repository keys it.
Two settings, both in the architecture repository:

- **Which kinds**: `"tier0": { "auto": [...] }` in `.sa-skills/project.json`, a subset of the four or `"all"`
  (`support.js <project> --declare-auto all|none|<kind,kind>`). The policy is versioned, so changing it is a reviewed
  change of its own. The bundle carries it as `support.tier0_auto`, and `BUILD.md` rule 10 names the kinds.
- **Which agents**: `SA_TIER0_TRUSTED_AGENTS`, a machine user's login or a GitHub App's `name[bot]`.

`architecture-tier0.yml` runs on `issues: opened` as well as on `labeled`. On an issue a trusted agent opened, it
checks four conditions:

| Condition | Why |
|---|---|
| The author is in `SA_TIER0_TRUSTED_AGENTS` | Only the build agents the architecture trusts |
| The issue carries the `<!-- sa-tier0 -->` marker `preview_tier0` renders | Only a request the server previewed |
| Its kind is in `tier0.auto`; `prepare --auto` checks it again | The policy is the architecture's |
| At most `SA_TIER0_AUTO_DAILY` (default 10) per agent per 24 hours | A runaway agent stops |

When they hold, the workflow applies `architecture-tier0` and `tier0-auto` itself and writes the request. A kind
outside `tier0.auto` gets a comment and waits for a person's label, and a failed limit is refused on the issue. The
pull request says no person read the request before the write. The review moves after the write: the PR, the release
entry, and a revert.

**A move to `Resolved` waits for the code.** The build files it with its own pull request and cites it as
`owner/repo#N`, or a commit as `owner/repo@sha`. `prepare --auto` asks GitHub whether that change is merged into the
service's default branch:

| The change | The request |
|---|---|
| Merged | Written |
| Open, or a commit not on the default branch yet | Waits: labelled `tier0-waiting`, a comment, re-checked every 30 minutes by the workflow's schedule |
| A pull request closed without a merge, or still waiting after `SA_TIER0_WAIT_DAYS` (default 7) | Refused |

A private service repository needs `SA_TIER0_EVIDENCE_TOKEN`, a secret that reads it.

**The handoff kit merges itself** (10.14.0). After a release, `architecture-handoff.yml` regenerates the kit and opens
its pull request. With `SA_HANDOFF_AUTOMERGE=true` the workflow merges it when two gates pass:
`kit-check.js`, and `kit-drift.js`, which blocks on an operation, an `operationId` or a contract version that the docs
still state but the kit dropped or moved. It then dispatches `architecture-index.yml`, because a merge made with
`GITHUB_TOKEN` starts no push workflow. If a gate blocks, the pull request stays open with a comment that says why.

**A Tier 0 write is analysed before it merges** (11.7.0). With `architecture-analysis.yml` in the architecture repository,
`architecture-tier0.yml` does not merge its pull request itself: it labels it `analysis-automerge` and dispatches the
analysis workflow. That workflow re-runs the analyses the write impacts (`analysis-impact.js`: only the lenses the
architecture already analyses) and commits their reports, with the ones they replace moved to `analysis/archive/`, to the
pull request's branch. Then:

| The analyses | What happens |
|---|---|
| Keep the state — no critical or high finding new or raised on an element the write touches (`analysis-diff.js`) | Merged there; the issue closed, the draft index dispatched. A finding that names only elements the write left alone is listed in the comment and never holds (11.9.0) |
| Move it | The status `architecture-analysis` stays pending, `analysis-held`, Alia names what rose; the architect labels it `analysis-accepted`, then it merges. What was accepted goes into `analysis/accepted.json` and does not hold again |
| Did not finish | The status fails; nothing merges |

A person's pull request runs the same analyses and carries the reports, but the architect merges it. Make
`architecture-analysis` a required status check of the default branch.

Alia's comment opens on a picture of the verdict (`analysis-chart.js`): each re-run lens before → after by severity, the
verdict, and every finding that is new or rose. It is committed with the reports as `analysis/evidence/pr-<n>.png`, and
the previous pull request's picture moves to `analysis/archive/evidence/`. The same script answers a chat's request for a
picture of the analyses (`docs/ALIA.md` § In the transcript).

![The verdict picture on a pull request: latency budget before and after, one finding raised to critical](images/analysis/verdict.webp)

**The service side** ships with the plugin under `architecture-index-export/ci/service/`:

- `architecture-index.yml` dispatches `architecture-released` to every repository in `SA_SERVICE_REPOS`, using
  `SA_DISPATCH_TOKEN`, once a released version's build packs are published.
- `architecture-build.yml` in the service repository answers that dispatch. Claude builds from the pack with the
  build's identity (`SA_BUILD_TOKEN`) and opens a pull request, or opens none when nothing changed.
- `architecture-build-merge.yml`, opt in, merges that pull request once the repository's tests pass, but only one
  opened by `SA_BUILD_AGENT` and only at the tested commit.

`sa-delivery:architecture-ci-setup` sets up both sides. Escalations never go this way: a crossed trigger is always an
architect's.

### The service's reviewer (10.16.0, unattended 11.4.0)

`architecture-review.yml` holds each pull request of a service to the pack, whoever wrote the code: people in an IDE on
an attended service, the build agent on an unattended one (`ci-setup.js service … --review`, either kind, 11.4.0). On an
unattended service with `architecture-build-merge.yml`, the merge waits for it: the merge workflow starts when the tests
or the review finish, whichever is last, and merges only when every check of the pull request passed — a HELD review is
`pending` and a FAIL fails, so the build agent's pull request stays for the architect or a person. "Architecture review" is a required status check of the default branch, enforced for
admins too. It has three steps:

| Step | Who | What |
|---|---|---|
| Code | `review-check.js` | The copies under `architecture/` are the pack's bytes, contracts are committed alone, commits name the version and `pack_revision`, and the binding isn't behind. New `TODO(architecture)` lines are listed |
| Judgement | Claude, through the MCP server | The diff is checked against BUILD.md's rules (contracts, names, gaps, security, standards and ADRs, budgets). Every finding cites the pack part |
| Verdict | `review-check.js` | A blocking finding stands unless it cites a pack part that doesn't exist, which makes it a warning. A missing review fails closed |

A departure gets through only one way. The IDE files an escalation (`preview_escalation`), and the pull request
cites that `[ESC-…]` issue as `owner/repo#N`. The architect answers it, and the next release settles it. Code findings
are never cleared this way: the contract copies belong to the architecture.

**A cited escalation holds the pull request; it doesn't pass it** (10.19.0). When open escalations clear every blocking
finding, the verdict is HELD (`review-check.js` exits 3): nothing blocks, but the status "Architecture review" stays
`pending`, described as "waiting for `owner/repo#N`". Branch protection doesn't accept `pending`, so the pull request
can't merge before the architect answers. A pass that rests on no escalation is `success`, as before. Claude reads only the checkout and runs
no shell. A pull request from a fork fails the check.

**A held pull request fails when its escalation closes** (10.18.0). The review reads the escalation's state only when
it runs, so nothing would change the status once the architect closes the escalation. When an `[ESC-…]` issue is closed, transferred, deleted, or retitled so it no longer starts
with `[ESC-…]`, the architecture repository's `architecture-escalations.yml` sends `architecture-escalation-closed` to
every repository in `SA_SERVICE_REPOS` (with `SA_DISPATCH_TOKEN`). The `recheck` job of `architecture-review.yml`
answers it, and also runs every hour as a fallback. It runs no model and checks out nothing. The review comment of a
held pull request records the escalations it waits on and the head commit it reviewed. For each open pull
request still at that head, `review-check.js --recheck` asks GitHub for those escalations' state. If one no longer
covers the departure, the status "Architecture review" fails and the comment says why. An escalation closed as not
planned is read as the architect's rejection (10.19.1): the status says to fix the code, since no release will answer it.
`escalate.js close … --rejected` says to close the issue that way. A push, an edit of the body or
a re-run of the review then decides again.

**A schedule can stop without a word** (10.19.3). GitHub turns off the scheduled workflows of a public repository after
60 days without activity: the workflow's state becomes `disabled_inactivity` and nobody is notified. Two schedules here
are fallbacks: the review's hourly sweep, for a dispatch that never came, and the Tier 0 workflow's 30-minute re-check of a
waiting request. `ci-setup.js` reports either one disabled as a required row (`service … --review`, and `architecture`
on a RUN team); `--settings` runs `gh workflow enable <file> -R <repo>`. A workflow someone disabled by hand is reported,
never re-enabled. A failed `architecture-escalation-closed` dispatch fails `architecture-escalations.yml`'s run, since
the sweep is then the only re-check. The review comment is read only from the identity the review writes as — Alia's
App (`<slug>[bot]`) when the repository has one, else `github-actions[bot]`: a comment anyone else starts with the
review's marker is neither read nor patched (`--author` names the identity to `review-check.js --recheck`).

**A public repository must allow `pull_request_target`** (11.10.2). GitHub blocks that event on public repositories by
default, enforced since 2026-12-02, unless an Actions event policy allows it. The review then never starts: the run ends in
`startup_failure` with no job and no log, the status "Architecture review" is never posted, and `architecture-build-merge.yml`
cannot merge the build's pull request. The fix is a repository setting the owner makes on purpose, since it relaxes a GitHub
protection: Settings → Actions → Policies, a policy with enforcement Active, workflow path
`.github/workflows/architecture-review.yml`, and an event rule allowing `pull_request_target`, `repository_dispatch`,
`schedule` and `workflow_dispatch` (Restrict events). Scope it to that file, because an event allowlist blocks every event it does not name.
The policy as the API returns it ships beside the template, `ci/service/architecture-review.policy.json`.
`ci-setup.js service … --review` reports a public repository without it as a ✗ row and never changes it. The `recheck`
job sets the status of a pull request whose review never started to `error`, naming the cause. After the policy is in
place, close and reopen the pull request to run the review.

**A pull request never runs its own review** (10.16.2). The review runs on `pull_request_target`, so the file that runs
is always the default branch's. A pull request that edits the review (the verdict, the prompt, the tools) is reviewed by
the review in force. The PR's code is only read: the checkout keeps no credential, Claude has no shell, and
`review-check.js` comes from the pinned plugin and runs outside the checkouts (Bun reads `bunfig.toml` from its working
directory). The default branch is checked out at the root, where Claude runs and the MCP server's URL comes from. The
PR goes into `pr-head/` (10.16.3), which Claude reads through `--add-dir`. The action uses the job's `GITHUB_TOKEN`,
because `pull_request_target` refuses the Claude app's OIDC exchange. `.sa-review/` is made fresh on every run. The result is the commit status "Architecture review" on the
PR's head commit, which is the required check. Moving a repository from 10.16.0 or 10.16.1 to it takes one merge by an
admin: that PR gets no check, because neither version of the file runs on it.

**A self-hosted runner is someone's machine** (10.16.1). The runner user's `~/.claude` is a person's configuration: their
plugins, MCP servers, settings and hooks. claude-code-action also writes its own settings there. So the Claude steps of
`architecture-review.yml` and `architecture-build.yml` get their own `HOME` and `CLAUDE_CONFIG_DIR` under
`$RUNNER_TEMP`, which is cleared with the job. The action still authenticates with `CLAUDE_CODE_OAUTH_TOKEN`, from the
environment, so no API key is needed. Running the runner as a dedicated system user, `./svc.sh install <user>`, is
still the stronger isolation.

`ci-setup.js service <dir> --attended --review --architecture <owner/repo> [--runs-on self-hosted,<label>] --write --settings`
sets it up: the workflow, `SA_ARCHITECTURE_REPO`, `SA_REVIEW_RUNS_ON`, `SA_DOC_LANGUAGE`, the runner check, and the
required check.

**CI speaks the architecture's language** (10.17.0). Everything a workflow writes for a person is in the architecture's
`DOC_LANGUAGE`: pull request titles and bodies, issue and pull request comments, commit statuses, commit messages and
summary headings. That covers the gates comment, the handoff kit's pull request, every Tier 0 comment and pull request,
the review's comment and status, and the unattended build's pull request and issues. The architecture repository reads
the marker from `ARCHITECTURE.md`. A service repository has no `ARCHITECTURE.md` and the build pack does not state its
language, so it reads the variable `SA_DOC_LANGUAGE`, which `ci-setup.js service … --settings` sets from the
architecture's marker. The sentences live in `scripts/shared/ci-text.js`; a script's reasons (`tier0.js`,
`review-check.js`) are `{ en, es }` pairs beside their logic. The tools' own receipts, quoted in a comment under a heading
in the language, stay as the tools print them, and so do the logs. Identifiers stay as they are: labels, rule codes,
part ids, record ids and the architecture's names.

### @alia: a mention with the architecture (10.20.0)

The stock `claude.yml` that `/install-github-app` writes answers `@claude` on a GitHub-hosted runner, with no
architecture: it can't reach a server on a private network, and nothing tells it the contracts under `architecture/`
are the architecture's. `architecture-mention.yml` answers its own phrase, `@alia`, on an attended or an unattended
service. Claude does the work and replies as the Claude GitHub App:

| | What |
|---|---|
| Trigger | `@alia` in an issue, a comment, a pull request review or a review comment, by the owner, a member or a collaborator. The `author_association` test runs before a runner is chosen, so nobody else's comment queues a job on a machine of yours. The action also requires write access |
| Context | The MCP server from `SA_INDEX_MCP_URL` or the binding. Claude runs on `SA_MENTION_RUNS_ON`, with its own `HOME` and `CLAUDE_CONFIG_DIR` |
| Rules | The action's mention mode keeps the comment as the instruction. `--append-system-prompt` adds the standing rules: read the build pack and its BUILD.md before changing code, ask in the reply, keep the contracts byte for byte, and when the request needs a departure, put the escalation `preview_escalation` renders in the reply for a person to file. The job's token reaches only this repository |
| Result | A branch and a link to open the pull request, the action's default. It is on an `alia/` branch, and a person merges it: `architecture-build-merge.yml` never merges an `alia/` or `claude/` branch, whoever opens its pull request, and on an attended service `architecture-review.yml` holds it to the pack like any other |

`ci-setup.js service <dir> … --mention [--runs-on self-hosted,<label>] --write --settings` writes it. The stock
`claude.yml` can stay: the phrases differ, so nothing runs twice. The report notes (`·`) that `@claude` there answers
without the architecture.

## Alia on GitHub

What the workflows say on GitHub is Alia's (11.3.0). Every comment and pull request body they write opens with her codec:
her face in a mood ring, 64 px, beside her name and the message's heading. The mood follows the outcome:

| Mood | Where |
|---|---|
| pleased | the gates pass, a review passes, a Tier 0 write closes its request |
| stern | a gate blocks, a review fails, a Tier 0 write is refused at verify |
| worried | a Tier 0 request refused or not started, a review held on an escalation, a pull request left for a reviewer |
| thinking | a Tier 0 request waiting for its service pull request |
| calm | the handoff and Tier 0 pull requests, a kind left to a person |

<p align="center">
  <img src="images/github/review-dark.webp" alt="Alia's architecture review on a pull request, GitHub dark theme: her App posts it, her pleased codec on the night disc" width="49%">
  <img src="images/github/review-light.webp" alt="The same review on GitHub's light theme: the codec switches to the silver edition" width="49%">
</p>

Each codec comes in two editions — her night disc, and silver with a deeper ring for a light theme — and GitHub shows the
one that matches the reader's theme (`<picture>`, 11.3.1; `bun brand/alia/github/make.js` renders both). The pictures come
from this plugin's public repository at the pinned release (`brand/alia/github/`), because GitHub
shows a comment's images through a proxy that only reaches public URLs. A private repository shows them too. A GitHub
Enterprise Server that cannot reach github.com sets `SA_ALIA_IMAGES` to its own copy; `SA_ALIA_IMAGES=none` writes her
sparkle (✦) instead. The escalation and Tier 0 labels use her palette, and `escalate.js labels <project> --create`
repaints the labels a repository already has.

**Her face on the comments (optional).** Without more, the comments are posted by `github-actions[bot]`. A GitHub App
posts them as Alia:

1. Create the App: *Settings → Developer settings → GitHub Apps → New GitHub App* (an organization's settings for its
   repositories). Name it, for example `alia-architect` (App names are unique on GitHub). Untick *Webhook*. Leave the
   redirect, setup and webhook URLs empty (untick *Webhook → Active*). Repository permissions: *Issues* and *Pull
   requests* read and write; *Contents* read and write only for `@alia`, which commits. Check the App's page lists them
   after saving: an App with *No permissions* installs on *No repositories*, and its token fails with 404.
2. Upload `brand/alia/github/app-avatar.png` as its logo (badge background `0C9DA3`, a mid-tone that reads on GitHub's
   dark and light themes), and generate a private key under *Credentials → Key pairs* — not a client secret.
3. Install it on the architecture repository and on each service repository (*Only select repositories*).
4. On each repository: `gh variable set SA_ALIA_CLIENT_ID --body <client id>` and
   `gh secret set SA_ALIA_APP_KEY < <app>.private-key.pem`. `ci-setup.js` reports both.

The App posts comments, edits the review comment and answers `@alia`, and nothing else. Labels, pushes, merges and commit
statuses stay `GITHUB_TOKEN`'s: an App's label or merge would start workflows a `GITHUB_TOKEN` event never starts (a
label by a bot is refused as a Tier 0 key), and a status from another source would not satisfy a required check
pinned to GitHub Actions. If the App's token cannot be made (no App, not installed, a wrong key), the job goes on as
`github-actions[bot]`. Switching identity leaves the old review comment in place: the next review writes a new one.

## Setting up the repository

| What | Where |
|---|---|
| `"support": "run"` and a first release | `.sa-skills/project.json`, `release my architecture` |
| The workflows | `skills/architecture-lifecycle/ci/`: `architecture-gates.yml`, `architecture-release.yml`, `architecture-handoff.yml`, `architecture-analysis.yml` and `architecture-tier0.yml`, copied to `.github/workflows/` |
| Secret | `CLAUDE_CODE_OAUTH_TOKEN` (`/install-github-app`) |
| Variables | `SA_TIER0_AUTOMERGE=true` to merge Tier 0 writes without a reviewer; `SA_TIER0_AGENTS`, the automation accounts (comma- or space-separated) that may file a request but never apply `architecture-tier0`; `SA_TIER0_TRUSTED_AGENTS`, `SA_TIER0_AUTO_DAILY` and `SA_TIER0_WAIT_DAYS` for agents whose requests the repository keys, `SA_HANDOFF_AUTOMERGE=true` to merge the regenerated kit without a reviewer, `SA_SERVICE_REPOS` (with the secret `SA_DISPATCH_TOKEN`) for the service builds (§ Fully unattended) |
| Labels | `architecture-tier0`, `tier0-refused`, `tier0-auto`, `tier0-waiting` and the four `tier0:<kind>` (`tdr-workaround`, `tdr-status`, `adr-proposed`, `doc-fix`) — required: without `architecture-tier0` nobody can apply a request; for escalations `architecture-escalation`, `tier-1`, `tier-2` and `trigger:<id>`. `gh issue create --label` fails outright on a missing label: `escalate.js issue --create` and the IDE agent (`BUILD.md` rules 9 and 10) file the issue again without the labels refused — the `[ESC-…]` / `[T0-?]` title still identifies it, and the Kind row carries a request's kind — and name the missing labels beside the issue. `escalate.js labels <project> --create` creates all eighteen |
| Settings | Actions may create pull requests; the default branch accepts a merge by `GITHUB_TOKEN` |
| Alia's identity (optional) | Variable `SA_ALIA_CLIENT_ID` and secret `SA_ALIA_APP_KEY`, her GitHub App's (§ Alia on GitHub) |
| MCP server | The escalation host configured for the project (`archindex.escalation.projects`) |

## Command reference

| Command | Does |
|---|---|
| `support.js <project> [--declare run\|none]` | The policy: whether Tier 0 applies, and the triggers |
| `support.js <project> --declare-auto all\|none\|<kinds>` | The kinds the repository keys for a trusted agent (`tier0.auto`) |
| `ci-setup.js architecture\|service <dir> [--write]` | Both sides' workflows, binding, MCP server and settings, checked and written (`sa-delivery:architecture-ci-setup`) |
| `escalate.js new <project> --from <request.json>` | Writes the record |
| `escalate.js issue <project> ESC-NNN [--create]` | The issue, previewed, or opened with `--create` |
| `escalate.js import <project> <issue>` | An `[ESC-?]` issue filed from the IDE becomes a numbered record |
| `escalate.js retitle <project> ESC-NNN [--apply]` | The issue's title becomes `[ESC-NNN] …` |
| `escalate.js status <project> ESC-NNN "In Review"` | Marks it taken |
| `escalate.js close <project> ESC-NNN --by … \| --rejected "…"` | Closes it |
| `escalate.js list <project> [--all]` | The queue |
| `escalate.js labels <project> [--create]` | The labels escalations and Tier 0 requests carry, present or missing on `origin`'s host; `--create` adds the missing (`/setup` Step 12 asks first) |
| `lifecycle.js plan <project> --resolves ESC-NNN` | A release that answers an escalation closes it |
| `tier0.js render <request.json>` | The `[T0-?]` issue for a request |
| `tier0.js prepare <project> <issue>` | The policy read again; the payload, or the reasons for a refusal |
| `tier0.js apply \| verify <project> <payload>` | The doc fix written by code; the write held to the request |

All of them live under `<sa_skills_dir>/scripts/shared/` except `lifecycle.js`, which is
`skills/architecture-lifecycle/scripts/`.
