# Product Owner Specification Scoring Guide

> How a Product Owner Specification, or the text one will be written from, is scored before architecture design.
> The score is computed by `scripts/po-spec-score.js`; nobody estimates a percentage, and no model adds one up.

## The score

```bash
bun [plugin_dir]/skills/architecture-readiness/scripts/po-spec-score.js <PRODUCT_OWNER_SPEC.md | source file>
```

Each section holds criteria, each criterion facts, and a fact is **stated or not stated**: a yes carries the words that state it, and code looks for those words in the text. What is not stated is worth 0 and is listed with what it would add and the question that gets it; nothing is partially there, inferred, or supplied from experience. The same text always gets the same score, and a fact once found stays found while the words that state it are still in the text, so adding answers never takes a point away.

`Score = Σ (points stated ÷ 100 × section weight × checkability multiplier)`, then the Ready cap.

A file without the spec's sections (a ticket, an email, notes) is read whole for every fact, with no multiplier and no cap; two of its statements that cannot both hold ("kept 1 month", "deleted after 3 months") keep it from Ready until the text says which one does. Exit 10: judge worksheets wait — dispatch `sa-skills:reviewers:worksheet-judge` on each, several in one message, and run again; until then there is no score, not a provisional one.

### Section Weights

| PO Spec Section | Weight | Priority | Why |
|---|---|---|---|
| **4. Use Cases** | 3.15 | HIGH | The behavior the architecture must support |
| **1. Business Context** | 1.25 | MEDIUM | The problem being solved |
| **6. UX Requirements** | 1.25 | MEDIUM | Become technical targets |
| **7. Business Constraints** | 1.2 | MEDIUM | The rules and systems that bound every decision |
| **8. Success Metrics & KPIs** | 1.2 | MEDIUM | How the result is checked |
| **3. Business Objectives** | 0.75 | MEDIUM | What the architecture is justified by |
| **2. Stakeholders & Users** | 0.6 | LOW | Who it is for |
| **5. User Stories** | 0.6 | LOW | Detail of the use cases |

### Who answers, in which order

Each fact has an **owner**, and the script prints what is missing as two lists:

- **The functional Product Owner** (7.5 of the 10 points): how the product behaves and what it is for. Asked first, in this order: contradictions, use cases, objectives, context, stakeholders, stories, experience, metrics; at most 8 a round.
- **The architect** (2.5 points): response times, accessibility, devices, regulation and data rules, systems and their limits, support hours, where and how often a measure is taken. Never sent to the Product Owner. The architect's answer counts without the Product Owner's confirmation, unless it changes what the user sees or gets: then it is a proposal to the Product Owner.

### Planning is outside the score

Dates, budget, return, milestones and team are known once there is an architecture to estimate. They are not asked, not scored and cap nothing; what someone volunteers is kept in the spec's *Planning* section (an older spec may carry it inside sections 3 and 7: skipped there too). The PO Spec sync asks them once the architecture exists. What belongs to each phase is scope, not planning: it is stated in *Success Criteria*, without dates.

### Every question carries a proposal, when one can be determined

The answer is quicker to correct than to write. For each question look, in this order:

1. what the project's own sources already determine;
2. an institutional ADR or the platform it will run on;
3. an industry practice, only from `references/industry-values.json` (each entry read at its source); the script prints the one that applies;
4. none of them: the open question.

Word it as *"We propose … (source: …). Do you agree?"*. **A proposal is a question, not a fact**: it is never written into a source or a spec until its owner accepts it, and then as their answer — who proposed it, who accepted it, when. Never propose the value of a measure today, an amount, a legal basis, a decision-maker or a name; the script marks those facts *ask openly*.

### The checkability rule — every requirement, every section

> **Every statement that asks something of the system must be checkable by someone who was not in the room. If it cannot be checked, it is an aspiration, not a requirement.**

Five tests decide it, the same in every requirement section (Business Objectives, Use Cases, User Stories, UX Requirements, Business Constraints, Success Metrics):

| # | Test | Fails on | Passes as |
|---|------|----------|-----------|
| 1 | **Named** — every system, channel, actor or data item is named | "other systems", "third parties", "the relevant areas" | "the payments core and the identity provider" |
| 2 | **Closed** — a list is finished | "web, mobile, etc.", "entre otros", "and future channels" | "web and mobile (iOS, Android)" |
| 3 | **Dated** — anything later names its release or phase; its date is planning | "in the future", "más adelante", "eventually" | "in phase 2" |
| 4 | **Observable** — it says what is seen when it is met | "handles errors appropriately", "según corresponda" | "the clerk sees the status Cancelled" |
| 5 | **Measurable** — a quality word comes with its trigger, cases and number | "scalable", "extensible", "rápida", "fácil de usar" | "adding a channel takes one team ≤ 4 weeks, without changing the API" |

A use case is checked part by part — description, actor, trigger (or preconditions), every step, every alternative flow and edge case, the outcome, the acceptance criteria (or success metrics) — and a use case missing one of those parts fails.

**Applied by code, never estimated.** Run `bun [plugin_dir]/skills/architecture-readiness/scripts/po-spec-checkability.js <PRODUCT_OWNER_SPEC.md>` before scoring. Code finds the candidates; the judge says which test each fails (on the default engine a worksheet the `sa-skills:reviewers:worksheet-judge` subagent answers — exit 10, dispatch it, run again); code returns, per section, a **multiplier** and the **Ready cap**:

| Finding | Effect on the score |
|---------|---------------------|
| A failing part in a use case | that use case is not complete: Use Cases score × (complete ÷ total) |
| A failing statement in any other requirement section | that section × (1 − 0.25 per failing statement), at least 0 |
| Any failure in Use Cases, Business Objectives, Business Constraints or Success Metrics | the total is capped at **7.4** — below Ready — until it is fixed or moved |
| A statement moved to **Aspirations** (Appendix) | nothing: an aspiration is not a requirement, and the architecture designs nothing for it |

**Implementation suggestions are not scored.** The same script asks, of every requirement naming a technology or a product, whether it prescribes how the system is built (`po-spec-implementation`; the Haiku worksheet judge put 20 of 20 labelled statements on the right side, the four hard negatives included — an imposed platform, an existing system to work with). A yes takes no multiplier and no cap: in Use Cases it costs that use case its share of *Business Perspective*, elsewhere nothing. The statement moves to Appendix → Implementation Suggestions and the need behind it stays as the requirement.

`po-spec-score.js` applies the multipliers and the cap. Measured on 40 labelled requirements (English and Spanish): the Haiku worksheet judge, Jev and Clef each put every statement on the right side of the rule. A judged answer under 0.6 is reported and never applied; an unanswered candidate leaves the score provisional.

### The coherence gate — can it be built as it stands?

Checkability reads one statement at a time; coherence reads the spec against itself. Run `bun [plugin_dir]/skills/architecture-readiness/scripts/po-spec-coherence.js <PRODUCT_OWNER_SPEC.md>` after the checkability rule. It does not change the score: **a blocking finding blocks Ready whatever the score**.

| Eval | Blocks Ready | Warns |
|------|--------------|-------|
| **Label vs substance** — every solution label the spec claims ("agentic", "AI-powered", "real-time", "omnichannel", "self-service", "personalized", "fully automated", "offline", `references/solution-labels.json`) must be exercised by at least one use case | a label no use case needs: "agentic" on what the use cases describe as a chat | — |
| **Traceability** — objectives ↔ use cases ↔ metrics | an objective no use case delivers; an objective no metric measures | a use case that serves no objective (scope creep); a metric that measures none |
| **Acceptance tests** — three independent Given / When / Then drafts per use case, written by the `acceptance-test-writer` subagent from the use case's own words; a missing fact counts when two drafts point at the same words of the use case, and the judge then checks it | a use case that refers to a business fact no use case gives ("the applicable rules", "adequate notice") — once the judge confirms it | a clause the test assumes beyond the use case; what only one draft missed, the edge cases a use case never mentions and the details a test takes as given (a clock, a polling interval, where data lives) — questions for the Product Owner |
| **Closure** — every state a use case names ("status Dispatched", "estado Reservada") and every trigger, read against all the use cases | a state the system's own records show or check that no use case, actor or named system sets; a trigger that relies on a message, link, record or state the system must produce and no use case produces — on a confident no | the same when the judge is unsure. A state of records the use cases read from another system passes |
| **Contradictions** — every use case against every other use case, every business constraint and every out-of-scope item: can both hold as written? | a pair where meeting one breaks the other — one requires, allows or promises what the other forbids, refuses, limits or puts out of scope — on a confident no | the same when the judge is unsure |
| **Sizing** — the figures, by code: an objective's baseline and target (or its ratio — halve, double, by N%) against the KPI that measures it; a use case's acceptance limit against the target of the objective it serves, in the same unit, once the judge confirms both measure the same thing | — | a KPI whose baseline or target is not the objective's; a use case that accepts less than its objective's target ("captured in under 6 minutes" against a 4-minute target). Never blocks: the figures are often estimates |

Each finding names its fix: drop the label or add the use case that needs it; add the use case that delivers the objective, or move the objective to Aspirations; give the metric its baseline and target; state the missing fact in the use case; add the step that sets the state or produces the trigger; say which of two colliding statements wins and change the other. Exit 10 means work is waiting — the `worksheet-judge` subagent for a judge worksheet, the `acceptance-test-writer` subagent for the test request — dispatch it and run again; the gate never passes on an unanswered question. Drafts, dismissals and judge answers are kept by the text they were given on: evaluating an unchanged spec again asks nothing and finds the same, and an edit re-reads the use cases it touched.

---

## Evaluation Criteria by Section

The script's rubric (`RUBRIC` in `po-spec-score.js`; a test holds the points below to it).

### Section 1: Business Context — 1.25 points

| Criterion | Points | Facts, each stated or not | Owner |
|---|---|---|---|
| Problem Statement | 40 | the business problem: what goes wrong or is missing today (20) · what the problem costs or whom it affects, with a figure or a named group (20) | Product Owner |
| Market Context | 30 | the trend, demand, regulation or event outside the project that makes it matter now (15) · what competitors, alternatives or comparable organizations offer (15) | Product Owner |
| Strategic Alignment | 30 | the goal, plan or strategy of the organization this initiative serves (30) | Product Owner |

### Section 2: Stakeholders & Users — 0.6 points

| Criterion | Points | Facts, each stated or not | Owner |
|---|---|---|---|
| Stakeholder Identification | 30 | at least two stakeholders, each by role, area or name (15) · what a stakeholder decides, approves, owns or is interested in (15) | Product Owner |
| User Personas | 50 | at least two different kinds of user who will use the product (20) · what a kind of user wants to achieve (15) · what is hard or frustrating for a kind of user today (15) | Product Owner |
| Impact Analysis | 20 | how the change will affect a group of people: what they gain, lose or must do differently (20) | Product Owner |

### Section 3: Business Objectives — 0.75 points

| Criterion | Points | Facts, each stated or not | Owner |
|---|---|---|---|
| Measurable Goals | 40 | a business goal with the number, level or state that means it is reached (40) | Product Owner |
| Success Criteria | 60 | what must be achieved for the initiative to count as a success (35) · which of the things to achieve are indispensable and which are only desirable (25) | Product Owner |

### Section 4: Use Cases — 3.15 points

| Criterion | Points | Facts, each stated or not | Owner |
|---|---|---|---|
| Use Cases Defined | 20 | something a person or system does with the product, from start to result (20) | Product Owner |
| Use Case Structure | 30 | who does it, by role (10) · the steps, in order (10) · how it is verified that it worked: an acceptance condition or a measure (10) | Product Owner |
| Alternative Flows & Edge Cases | 25 | what happens when something does not go as planned: a refusal, an error, an exception (25) | Product Owner |
| Business Perspective | 25 | what the product must do for the business in terms a business person uses, without choosing how it is built (25) | Product Owner |

In a spec these are counted by code — each use case contributes its share: 20 for having any, then actor, steps and a check; an alternative flow or edge case; no requirement that prescribes how to build it. In a source that numbers its use cases (`CU1: …`, `Use case 2 — …`), actor, steps, check and exception are read for each one and count by share; otherwise they are read like the rest.

### Section 5: User Stories — 0.6 points

| Criterion | Points | Facts, each stated or not | Owner |
|---|---|---|---|
| Stories Defined | 30 | what a kind of user wants to be able to do (30) | Product Owner |
| Story Format | 30 | a need written with who has it, what they want and what for (30) | Product Owner |
| Acceptance Criteria | 30 | the conditions under which a need is accepted as met (30) | Product Owner |
| Prioritization | 10 | which needs come first (10) | Product Owner |

In a spec these are counted by code — each story contributes its share: the who / what / what for, its acceptance criteria, its priority. In a source, they are read like the rest.

### Section 6: User Experience Requirements — 1.25 points

| Criterion | Points | Facts, each stated or not | Owner |
|---|---|---|---|
| Performance Expectations | 30 | how fast something must be for the user, with a number (30) | Architect |
| Usability Requirements | 25 | what makes the product easy to use or learn, as something that can be checked (15) · what the user sees when there is an error (10) | Product Owner |
| Accessibility Requirements | 25 | an accessibility standard or need the product must meet, or that none applies (25) | Architect |
| Cross-Platform Consistency | 20 | the devices, systems, browsers or channels the product must work on (20) | Architect |

### Section 7: Business Constraints — 1.2 points

| Criterion | Points | Facts, each stated or not | Owner |
|---|---|---|---|
| Regulatory & Compliance | 52 | a law, regulation, standard or internal policy that applies, by name, or that none applies (31) · a rule on how data or records are kept, protected, shared or audited (21) | Architect |
| Integration Constraints | 31 | an existing system or provider the product must work with, told apart by its name or by whose it is, or that there is none (21) · a limit or dependency of an existing system or provider (10) | Architect |
| Operational Constraints | 17 | the hours or level of support or availability the product needs (17) | Architect |

### Section 8: Success Metrics & KPIs — 1.2 points

| Criterion | Points | Facts, each stated or not | Owner |
|---|---|---|---|
| Business KPIs | 24 | a business measure with the value to reach (13) · the value of a measure today (11) | Product Owner |
| User Experience Metrics | 27 | a measure of the users' experience with the value to reach: completion, errors, time, satisfaction (27) | Product Owner |
| Adoption Metrics | 22 | how many people or what share must use the product, as a number (22) | Product Owner |
| Measurement Approach | 27 | where the data of a measure comes from or how it is obtained (14) · how often a measure is reported or reviewed, or who reviews it (13) | Architect |

---

## Scoring Interpretation

| Score | Rating | What to do |
|---|---|---|
| **9.0–10.0** | Excellent | Hand it to the architecture team |
| **7.5–8.9** | Good | Hand it over with the questions still open |
| **6.0–7.4** | Adequate | Back to the Product Owner with the gaps |
| **4.0–5.9** | Needs Work | Complete the missing sections first |
| **0.0–3.9** | Incomplete | Start from the interview or the template |

### Minimum "Ready" Score

**7.5/10**, no failing statement under the checkability rule in Use Cases, Business Objectives, Business Constraints or Success Metrics (those cap the total at 7.4), and no blocking finding in the coherence gate.

## Feedback

Report the three blocks as the scripts print them — `CHECKABILITY`, `COHERENCE`, `SCORE` — then, in this order:

1. what blocks Ready, each with its fix;
2. what is missing, as the script orders it: the Product Owner's list, then the architect's, each question with its proposal;
3. what the spec states well, by its quotes.

Say nothing about the spec that no block shows: no percentage of your own, no strength or gap the scripts did not find, no fact, figure, regulation or example from another product but the proposals above, marked as proposals. A fact the Product Owner supplies later enters through `po-spec-proposals.js`, and the score is run again.

## References

- [PRODUCT_OWNER_SPEC_GUIDE.md](PRODUCT_OWNER_SPEC_GUIDE.md) — writing a PO Specification
- [SKILL.md](SKILL.md) — workflow 4, the evaluation
