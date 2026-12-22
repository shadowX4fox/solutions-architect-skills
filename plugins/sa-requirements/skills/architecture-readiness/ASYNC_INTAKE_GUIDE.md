# Async Intake Guide

## Purpose

Extract Product Owner Specification requirements from asynchronous sources — tickets, emails, requirements documents, or any text provided out-of-band — and produce a structured gap report the architect can use to gather missing information from the requester without a live conversation.

**Key principle**: This mode never asks the user questions interactively. All gaps are captured in a written gap report with ready-to-send questions.

---

## Step 1: Locate the Context File

Ask the user for the file path if not already provided. Also auto-detect files matching these patterns in the project root:

- `business-context.*`
- `ticket-*.*`
- `requirements-*.*`
- `email-*.*`
- `intake-*.*`

If multiple files match, list them and ask which one to process.

---

## Step 2: Read what the source states — by code

```bash
bun [plugin_dir]/skills/architecture-readiness/scripts/po-spec-score.js <source file> --source
```

The script asks, for every fact of the rubric (`PO_SPEC_SCORING_GUIDE.md` § Evaluation Criteria by Section), whether the source states it, and checks that the words given as proof are in the file. Exit 10: dispatch `sa-skills:reviewers:worksheet-judge` on each worksheet it names, in one message, and run again.

Its output is the report's data: the table, the total, the quotes ("What Was Found"), the contradictions, and the questions in two lists, the Product Owner's and the architect's. Never fill a gap with what is usual in the industry, what a similar project had, or what the text seems to imply; when in doubt whether the source says something, it does not.

---

## Step 3: Whose gap it is

- **Functional Product Owner** — the script's first list, in its order: contradictions, use cases, objectives, then the rest. Only this list goes in the message.
- **Architect** — the second list. The report leaves them in the architect's table, each with its proposal from the ADRs or the platform, for the architect to confirm; an answer that changes what the user sees goes to the Product Owner as a proposal.
- **Delegated or left open** — when the Product Owner answers "TBD", "N/A" or "that is the project's", do not ask again: a functional fact goes to Open Questions with its owner, an architecture fact to the architect's list, a planning one to Planning. "N/A" answers a question about a rule only when it says that none applies.
- **Planning** (dates, budget, return, team) is not a gap (`PO_SPEC_SCORING_GUIDE.md` § Planning is outside the score).

---

## Step 4: What is stated but not checkable

Hold every requirement the source states to the checkability rule (`PO_SPEC_SCORING_GUIDE.md` § The checkability rule). Each one that fails is quoted verbatim in *Aspirational Statements to Complete*.

---

## Step 5: Question Generation Rules

Start from the question the script prints for each fact and word it for this requester and this initiative. Give it a **proposal** whenever one can be determined (`PO_SPEC_SCORING_GUIDE.md` § Every question carries a proposal): from the source itself first, then the ADRs or the platform, then the industry value the script printed, with where it comes from. No proposal where the script says *ask openly*.

Questions must be:
- **Specific** — not "tell me more about stakeholders" but "Who are the 3 primary user groups and what daily task does each struggle with today?"
- **Answerable** — with "agreed" or one correction; an open one in 1-3 sentences without a meeting
- **Business-language** — no technical jargon
- **Independent** — each question stands alone; the requester can answer them in any order

### Question Templates by Section

**Business Context (1.25)**
- "What specific business problem is this initiative solving, and why is solving it urgent now?"
- "What is the current state (manual process, existing system, competitor gap) that this replaces or improves?"
- "Which business unit or strategic objective does this initiative directly support?"

**Stakeholders & Users (0.6)**
- "Who are the primary users of this system — list up to 3 roles with a one-sentence description of each?"
- "Which internal teams (other than the requesting team) are affected by or depend on this initiative?"
- "Is there a specific user persona or customer segment that is the priority target for launch?"

**Business Objectives (0.75)**
- "What are the 2-3 most important business outcomes expected from this initiative?"
- "How will leadership know this initiative was successful — what does 'done' look like?"

**Use Cases (3.15)**
- "Walk me through the most common scenario a user will perform: what triggers it, what steps do they take, and what is the expected result?"
- "What happens when the normal flow fails or an exception occurs — how should the system or user respond?"
- "List 2-3 other scenarios (beyond the main one) that the system must support at launch."

**User Stories (0.6)**
- "Can you provide 3-5 user stories in the format: As a [role], I want [capability] so that [benefit]?"
- "What acceptance criteria would make each story 'done' from a business perspective?"

**UX Requirements (1.25)**
- "What must a first-time user be able to do without help?"
- "What does the user see when something fails? We propose …"

**For the architect — UX Requirements and Business Constraints**
- "How long may a user wait for each result? We propose …"
- "Which accessibility standard applies, and on which devices and browsers must it work? We propose …"
- "Which laws, standards or internal policies apply, and what do they say about how long data is kept and who sees it?"
- "Which existing systems must it work with, what limits do they have, and in which hours is it supported?"

**Success Metrics & KPIs (1.2)**
- "What are the 2-3 key metrics that will be tracked to measure success?"
- "What is the current baseline for each metric (where things stand today)?"
- "What value must each metric reach?"

---

## Step 6: Gap Report Template

Save as `PO_SPEC_GAP_REPORT.md` in the project root:

```markdown
# PO Spec Gap Report

**Source file**: [filename]
**Processed**: [YYYY-MM-DD]
**Score**: [X.X]/10.0 — [Interpretation: Not ready / Ready with gaps / Ready]
**Threshold**: ≥7.5/10 required for architecture handoff

---

## Extraction Summary

| Section | Weight | Completeness | Score | Status |
|---------|--------|-------------|-------|--------|
| Business Context | 1.25 | [X]% | [X.XX] | ✅ / ⚠️ / ❌ |
| Stakeholders & Users | 0.6 | [X]% | [X.XX] | ✅ / ⚠️ / ❌ |
| Business Objectives | 0.75 | [X]% | [X.XX] | ✅ / ⚠️ / ❌ |
| Use Cases | 3.15 | [X]% | [X.XX] | ✅ / ⚠️ / ❌ |
| User Stories | 0.6 | [X]% | [X.XX] | ✅ / ⚠️ / ❌ |
| UX Requirements | 1.25 | [X]% | [X.XX] | ✅ / ⚠️ / ❌ |
| Business Constraints | 1.2 | [X]% | [X.XX] | ✅ / ⚠️ / ❌ |
| Success Metrics & KPIs | 1.2 | [X]% | [X.XX] | ✅ / ⚠️ / ❌ |
| **Total** | **10.0** | | **[X.X]** | |

Legend: ✅ ≥75% · ⚠️ 50–74% · ❌ <50%

---

## What Was Found

> What the source states, by criterion, each with its quote as the script printed it.

---

## For the Functional Product Owner

> In the script's order, at most 8 a round. Contradictions block the spec until one side is chosen.

1. **[Contradiction]** "[statement, verbatim]" and "[statement, verbatim]": which one holds? [We propose … (source).]
2. **[Use case or topic]** [Question] We propose: [value] (source: [where it comes from]). Do you agree?
3. **[Topic]** [Open question, when nothing determines a value]

**Next round, only if still open**: [the rest, one line each]

## For the Architect

> Not sent to the Product Owner.

| Fact | Proposal and its source | Answer |
|---|---|---|
| [fact not stated] | [ADR, platform or industry value — or "open"] | [confirmed by, date] |

## Planning

> Not a gap: settled once there is an architecture. What the source already says of dates, budget or team, by its quotes, or "Nothing stated".

---

## Aspirational Statements to Complete

> Statements in the source that state a valid intent but cannot be checked as written. Each is quoted verbatim, with what
> is missing to make it a requirement. Any not made concrete is recorded under Appendix → Aspirations: kept, but not designed for.

### [Objectives / Use cases and capabilities / Constraints / Metrics and reports]

- **A1.** "[statement, verbatim from the source]": [what is missing — which systems, which items, which phase, what must be true, which number]
- **A2.** …

---

## Next Steps

1. Send the message below to the Product Owner, and settle the architect's table with the architect
2. Once you receive their answers, either:
   - **Re-run async intake**: Add the answers to the source file — an accepted proposal as what was accepted, by whom and when; a proposal nobody answered is not added and re-run `/skill architecture-readiness` with async intake
   - **Paste inline**: Share the answers directly in this conversation — the skill will score and draft the PO Spec
3. Target score ≥7.5/10 before proceeding to architecture design

[If score ≥ 7.5 — add this section instead:]
## PO Spec Draft

A draft `PRODUCT_OWNER_SPEC.md` has been saved based on extracted data.
It holds only what the source says; what it does not say is under Open Questions.
```

---

## Step 7: Score-Based Output Decision

| Score | Action |
|-------|--------|
| ≥ 7.5, no blocking contradiction | Save `PO_SPEC_GAP_REPORT.md` + draft `PRODUCT_OWNER_SPEC.md` (held to the source by `po-spec-grounding.js`) + render `exports/PO-SPEC-<slug>.pdf` via `SKILL.md` workflow 5 |
| < 7.5, or a blocking contradiction | Save `PO_SPEC_GAP_REPORT.md` only — do NOT draft a PO Spec, and therefore no PDF |

In both cases: report the score, name the first 3 items of the Product Owner's list and how many wait on the architect, and present the next steps to the user.

The distribution PDF follows the spec, not the gap report: it is rendered only on the `≥ 7.5` branch, because that is the only branch that writes a `PRODUCT_OWNER_SPEC.md`. A failed render warns and continues — it never blocks the save.

⛔ **This flow NEVER transitions to elicitation.** The gap report with its Ready-to-Send Message is the final output. Do NOT start a discovery interview.

---

## Step 8: Ready-to-Send Message (Email/Ticket/Slack)

**Always include this section at the end of `PO_SPEC_GAP_REPORT.md`** when there are gaps (anything on the Product Owner's list).

This block is designed to be copied directly into an email, ticket, or Slack message and sent to the business requester.

### Template

```markdown
## Ready-to-Send Message

> Copy the block below and send it to the requester via email, ticket, or message:

---

**Subject: Additional Information Needed — Architecture Requirements ({project_name})**

Hi,

Thank you for the business context provided in `{source_file}`. We've analyzed it against our architecture requirements framework and identified areas where we need additional information before proceeding with the technical architecture design.

**Current Score: {score}/10.0** (minimum 7.5 required to proceed)

**What we need from you, in this order.** Where we could, we propose an answer: reply "agreed" or correct it.

{The Product Owner's list, at most 8, contradictions and use cases first:}
{N}. **{Topic}**: {question} We propose: {value} ({source}). Do you agree?

The architecture team supplies response times, security, integrations and support. Dates, budget and team are not needed yet: they are planned once the architecture is defined.

**Statements that are aspirational today and need to be completed**

These statements express a valid intent, but as written no one could verify that they were met. For each one, we note what is missing. Any that cannot be made concrete now will be recorded as aspirations: they are not discarded, but the architecture will not design for them until they are defined.

{For each group with at least one aspirational statement — Objectives · Use cases and capabilities · Constraints · Metrics and reports:}
*{Group}*
- A{N}. "{statement, verbatim}": {what is missing}

Please respond to this message with your answers. Once received, we'll complete the requirements assessment and proceed to architecture design.

Best regards,
Architecture Team

---
```

### Rules

- **Subject line**: Always include the project name
- **Score**: Show current score and the 7.5 threshold
- **Only the functional Product Owner's items**, in the script's order: no architecture question, no planning question
- **A proposal is marked as one**, with its source; without a source there is no proposal
- **Questions**: Use the exact gap questions written in Step 5, not summaries
- **No technical language**: The requester is a business stakeholder — keep questions business-focused
- **Max 8 items a round**, contradictions included: combine related questions; the rest wait for the next round
- **Aspirational statements are always in the message**: every statement of the source that fails the checkability rule (`PO_SPEC_SCORING_GUIDE.md` § The checkability rule — not named, not closed, not dated, not observable, not measured) is listed, quoted verbatim and numbered `A1`, `A2`…, grouped by section, each with what is missing — unless what is missing is the architect's to say or planning. A capability the source claims (agentic, AI-powered, real-time, omnichannel, self-service…) that no described use case requires is listed here too, asking for at least one use case that exercises it. Leave the section out only when there is none. It does not count toward the 8 questions
- **No question twice**: when an aspirational statement and a gap question ask for the same fact, keep it in the `A` item and drop it from the question
- **The requester's language**: write the message — subject, questions, aspirational section and sign-off — in the language of the source file; the template above is the English form
