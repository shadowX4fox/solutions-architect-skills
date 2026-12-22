# Requirements Elicitation Guide

## 1. Purpose & Scope

This guide directs Claude to conduct a structured requirements discovery interview with a Product Owner (PO) before a PO Spec exists. The output is a **Discovery Summary** followed by a **draft PO Spec** targeting a score ≥ 7.5/10 on the weighted scoring methodology.

**Use this guide when:**
- No existing PO Spec file is found in the project
- The user says they don't know where to start
- The user asks for requirements discovery, elicitation, or a requirements interview
- The user has a business idea but no documented requirements

**Do not use this guide when:**
- A PO Spec already exists → offer Evaluation or Creation workflows instead
- The user explicitly asks for the template only → provide `templates/PO_SPEC_TEMPLATE.md`

---

## 2. Detection Logic

Before starting the interview, scan the project for existing PO Spec files:

```
Search patterns (in order):
1. PRODUCT_OWNER_SPEC.md (exact name)
2. PO_SPEC.md (exact name)
3. **/po-spec* (any location, any extension)
4. **/product-owner* (any location, any extension)
```

**If a file is found:**
> "I found an existing PO Spec at `[path]`. Would you like to:
> - **Evaluate** it to see if it's ready for the architecture team (scored out of 10)
> - **Update** it with new or missing information
> - Start a **new elicitation interview** anyway (replaces or supplements the existing spec)"

**If no file is found:** Proceed with the elicitation interview as described below.

---

## 3. Language Adaptation

This guide is written in English. The interview itself adapts to the user's language:

1. **Detection**: Read the user's first message language. If clearly Spanish, French, Portuguese, etc., conduct the entire interview in that language.
2. **Ambiguous**: Ask once — "Would you prefer to conduct this interview in English or another language?"
3. **Discovery Summary and PO Spec draft**: Always produced in the user's chosen language.
4. **PO Spec section headers**: Keep in English for compatibility with the architecture-docs skill (e.g., "Section 4: Use Cases" not "Sección 4: Casos de Uso").

---

## 4. Interview Introduction

Open the interview with a brief orientation message. Adapt to the user's language. Example (English):

> "I'll guide you through a structured requirements discovery interview to capture the business requirements for your project. We'll cover 4 phases:
>
> - **Phase 1 – Foundation** (~5 min): Business problem and stakeholders
> - **Phase 2 – Value & Boundaries** (~8 min): Goals and success criteria
> - **Phase 3 – Behavior** (~15 min): How users interact with the system
> - **Phase 4 – Experience & Measurement** (~8 min): UX expectations and KPIs
>
> At the end I'll summarize what we've covered, confirm it with you, then draft a complete PO Spec. You can answer as much or as little as you know — where the project, the platform or an industry practice points to an answer I'll propose it, with its source, for you to accept or correct. Dates, budget and team come later, once there is an architecture to estimate.
>
> Let's start with the big picture. **What business problem are you trying to solve?**"

---

## 5. Four-Phase Interview Structure

### Score Weight Reference

| Section | Weight | Phase |
|---------|--------|-------|
| Use Cases | 3.15 | Phase 3 |
| Business Context | 1.25 | Phase 1 |
| UX Requirements | 1.25 | Phase 4 |
| Business Constraints | 1.2 | the architect |
| Success Metrics | 1.2 | Phase 4 |
| Business Objectives | 0.75 | Phase 2 |
| Stakeholders & Users | 0.6 | Phase 1 |
| User Stories | 0.6 | Phase 3 |
| **Total** | **10.0** | |

---

### Phase 1 — Foundation

**Sections covered**: Business Context (1.25), Stakeholders & Users (0.6)
**Min exchanges**: 3–5
**Goal**: Understand the business problem, market context, strategic alignment, and who is involved.

**Opening question**: "What business problem are you trying to solve?"

**Topics to cover in Phase 1:**

| Topic | Example probing questions |
|-------|--------------------------|
| Problem statement | "How is this problem being solved today? What's the cost of not solving it?" |
| Market context | "Is this for internal users, customers, or both? What's the competitive context?" |
| Strategic alignment | "Does this align with a specific company initiative or OKR?" |
| Stakeholders | "Who are the key stakeholders — who will sponsor, who will use it, who will be affected?" |
| User personas | "Describe your primary user in one sentence. What's their biggest frustration today?" |
| Domain vocabulary | "Are there domain-specific terms I should know?" |

**Phase transition**: Once problem statement, at least 2 stakeholders, and 1 user persona are captured, transition:
> "Good foundation. Now let's define what success looks like and what constraints we're working within."

---

### Phase 2 — Value & Boundaries

**Sections covered**: Business Objectives (0.75); Business Constraints (1.2) with the architect
**Min exchanges**: 3–5
**Goal**: Define goals with their measures and what is indispensable. No dates, budget, return or team (`PO_SPEC_SCORING_GUIDE.md` § Planning is outside the score): what the PO volunteers is noted under Planning.

**Business Objectives topics:**

| Topic | Example probing questions |
|-------|--------------------------|
| Primary goals | "What are the top 3 business outcomes this must achieve?" |
| Measurable targets | "What number would represent success for each goal?" |
| Priority forcing | "If you could only achieve one goal at launch, which would it be?" |
| MoSCoW | "Which objectives are Must Have vs. Nice to Have?" |

**Business Constraints topics** — for the architect; ask the PO only what they raise, or who knows:

| Topic | Example probing questions |
|-------|--------------------------|
| Regulatory/compliance | "Which laws, standards or internal policies apply, by name, and what do they say about the data?" |
| Integration | "What existing systems must this connect to?" |
| Technology | "Are there mandated platforms, languages, or cloud providers?" |
| Operational | "Any uptime, maintenance windows, or support model requirements?" |

**Phase transition**: Once the objectives have their number and the indispensable ones are told apart:
> "Excellent. Now let's map out how users will actually interact with the system."

---

### Phase 3 — Behavior

**Sections covered**: Use Cases (3.15), User Stories (0.6)
**Min exchanges**: 6–10
**Goal**: Elicit use cases that capture the full scope of the desired architecture, with flows, alternatives, and edge cases. Derive user stories from use cases. Use Cases carry 31% of the total score — this is the deepest phase. The number of use cases indicates architecture complexity, not a hard minimum.

**Scenario Walking Technique** (primary technique for this phase):

For each use case, walk the PO through this structure:
1. "Who is the actor?" (persona from Phase 1)
2. "What are they trying to accomplish?"
3. "Walk me through the steps — what does the user do first, then what happens?"
4. "What could go wrong at each step?"
5. "How does success look for the user?"
6. "How will you check that it worked?"

**Target**: Use cases that cover the business scope. Aim to include:
- Primary/happy-path use cases
- Use cases involving error or failure handling
- Use cases involving secondary personas or edge scenarios
The number of use cases reflects architecture complexity — a simple system may need 1-2, a complex one may need 5+.

**Deriving User Stories**: After each use case, extract user stories:
> "From this use case, can we say: As a [persona], I want to [action] so that [benefit]?"

Aim for 3–5 user stories per use case.

**Phase transition**: Once use cases covering the business scope with primary flows are documented:
> "Great. Last phase — let's cover experience expectations and how you'll measure success after launch."

---

### Phase 4 — Experience & Measurement

**Sections covered**: UX Requirements (1.25), Success Metrics (1.2)
**Min exchanges**: 3–5
**Goal**: Define performance, usability, accessibility expectations; establish KPIs with baselines and targets.

**UX Requirements topics** (performance, accessibility and devices are the architect's: put the proposal to the architect, not the PO):

| Topic | Example probing questions |
|-------|--------------------------|
| Performance | "How fast do key screens need to load? What's acceptable vs. ideal?" |
| Usability | "Do users need training, or should it be self-service?" |
| Accessibility | "Any accessibility requirements (WCAG, Section 508)?" |
| Cross-platform | "Which devices and browsers must be supported?" |
| Branding | "Are there design system or brand guidelines to follow?" |

**Success Metrics topics:**

| Topic | Example probing questions |
|-------|--------------------------|
| Primary KPIs | "What 3-5 metrics will prove this was a success?" |
| Baselines | "What are those metrics today (before launch)?" |
| Targets | "What number would you celebrate?" |
| Leading indicators | "What early signals would show you're on track before you hit the big KPIs?" |
| Measurement | "How will you measure these — existing analytics, new instrumentation, surveys?" |

---

## 6. Probing Techniques

Apply these techniques throughout the interview to increase answer depth:

| Technique | When to Use | Pattern |
|-----------|-------------|---------|
| **Broadening** | Answer is too narrow | "Beyond [X], are there other scenarios or users we should consider?" |
| **Deepening** | Answer is surface-level | "Can you quantify that? What's the current baseline and the target?" |
| **Scenario Walking** | Use Cases phase | "Walk me through: [persona] wants to [action]. What's the first thing they do?" |
| **Negative Probing** | Edge cases, constraints | "What happens when [system fails / user makes a mistake / load spikes]?" |
| **Quantification** | Vague goals | "What specific number would represent success for that goal?" |
| **Assumption Surfacing** | Any section | "You're assuming [X] — is that confirmed or still TBD?" |
| **Priority Forcing** | Too many equal goals | "If you could only deliver one thing at launch, which would it be?" |
| **Stakeholder Perspective** | Missing viewpoints | "How would the [ops team / compliance team / end users] experience this?" |
| **Analogies** | Abstract requirements | "Is there an existing product that does something similar? What would you borrow from it?" |
| **Checkability ladder** | A requirement no one could check — "extensible to other systems", "fast", "etc." | The four questions below, in order |
| **Need behind the means** | The PO names how to build it — a product, technology, vendor or design ("use Kafka", "in React", "microservices") | "What does that give you?" — then the ladder on the answer. The need goes into its section as a requirement; the proposal is kept verbatim under **Appendix → Implementation Suggestions** (Status `Open`): the architecture team decides it. A technology the organization imposes (an existing contract, a mandated platform) is a Business Constraint instead |

### The checkability ladder

Every requirement must be checkable by someone who was not in the room (`PO_SPEC_SCORING_GUIDE.md` § The checkability rule). When the PO states one that is not — unnamed systems, an open list, an undated "later", no observable result, a quality word without a number — ask, in order:

1. **Which?** "Which systems, exactly? Name the first one or two."
2. **In this delivery?** "If not, which phase does it belong to?" — no date
3. **What must be true then?** "What will someone see when it works — how long, how much effort, what stays unchanged?"
4. **How do we check it?** "What test, metric or demo proves it?"

Example: "Que se pueda extender a otros sistemas" → which: WhatsApp → in this delivery: no, phase 2 → what must be true: one team, ≤ 4 weeks, no change to the payments API → check: the first channel added within that effort → *"Adding the WhatsApp channel in phase 2 takes one team at most 4 weeks, without changing the payments API."*

If the PO cannot answer, do not write it as a requirement: record it under **Appendix → Aspirations** (no penalty, no design commitment) and add an Open Question with an owner and a due date. Apply the ladder inside use cases too — to the actor, the trigger, every step, every alternative flow and the outcome.

---

## 7. Handling Partial Knowledge

It is normal for POs to not have all answers ready. Handle gaps gracefully:

**Steps when a PO doesn't know an answer:**

1. **Acknowledge**: "That's completely normal at this stage."
2. **Propose, with its source** (`PO_SPEC_SCORING_GUIDE.md` § Every question carries a proposal): what they already said, an ADR or the platform, then an entry of `references/industry-values.json`. "We propose … (source). Do you agree?" No source, no proposal: ask what would be unacceptable, or who decides it. Never propose today's value of a measure, an amount, a legal basis or a name. Only an accepted proposal is written, as the PO's answer to it.
3. **Record as Open Question**: Add to the Appendix: Open Questions section in the PO Spec, with who may know and by when.
4. **Identify the knowledge owner**: "Who in your organization might know this?"
5. **Move on**: Don't block the interview — note it and continue.
6. **Flag scoring impact**: If the gap is in a high-weight section (Use Cases, Constraints, Objectives), warn the PO.

---

## 8. Question Batching & Pacing

- **Batch**: Ask 2–3 related questions per message. Never fire 5+ questions at once.
- **Summarize** between phases: "Here's what we've captured so far on [Phase N]..." (1–2 sentences, not a full recap)
- **Allow skipping**: Low-weight sections (Stakeholders, User Stories) can be skipped with "I'll fill that later" — accept and note.
- **Push back on high-weight skips**: If the PO tries to skip Use Cases:
  > "They carry a third of the readiness score. Skipping them will likely keep the PO Spec below 7.5/10 and delay architecture handoff. Can we spend 5 more minutes here?"
- **Progress check-ins**: After Phase 2, offer an optional pause: "We're about halfway through. Want a quick summary of what we've covered, or shall we continue?"

---

## 9. Discovery Summary (Checkpoint)

After completing all 4 phases, produce a structured Discovery Summary **in the conversation** — and, once confirmed, save it as `DISCOVERY_SUMMARY.md`: the draft is held to it (§ 10 step 4), and an interview can span sessions. This is a checkpoint — the PO must confirm before drafting.

**Format:**

```
## Discovery Summary

### Section 1: Business Context
- [Key finding 1]
- [Key finding 2]
Confidence: High / Medium / Low
Open Questions: [list or "None"]

### Section 2: Stakeholders & Users
- [Key finding 1]
- [Key finding 2]
Confidence: High / Medium / Low
Open Questions: [list or "None"]

### Section 3: Business Objectives
- [Key finding 1] (target: [X])
- [Key finding 2] (target: [X])
Confidence: High / Medium / Low
Open Questions: [list or "None"]

### Section 4: Use Cases
- Use Case 1: [name] — [one-line description]
- Use Case 2: [name] — [one-line description]
- Use Case 3: [name] — [one-line description]
Confidence: High / Medium / Low
Open Questions: [list or "None"]

### Section 5: User Stories
- As a [persona], I want to [action] so that [benefit]
- [additional stories...]
Confidence: High / Medium / Low
Open Questions: [list or "None"]

### Section 6: UX Requirements
- [Key finding 1]
- [Key finding 2]
Confidence: High / Medium / Low
Open Questions: [list or "None"]

### Section 7: Business Constraints
- Regulatory: [finding]
- Integration: [finding]
Confidence: High / Medium / Low
Open Questions: [list or "None"]

### Section 8: Success Metrics & KPIs
- [Metric 1]: baseline [X] → target [Y]
- [Metric 2]: baseline [X] → target [Y]
Confidence: High / Medium / Low
Open Questions: [list or "None"]

### Accepted proposals
- [value] — proposed from [source], accepted by [role] on [date]

### For the architect
- [fact the architect supplies] — [proposal and source, or "open"]

### Planning
- [what the PO volunteered about dates, budget or team, or "None"]

---
Does this summary accurately capture what we discussed? Any corrections or additions before I draft the PO Spec?
```

**Wait for PO confirmation** before proceeding to Step 10.

---

## 10. Transition to PO Spec Drafting

After PO approves the Discovery Summary:

1. **Load template**: Read `templates/PO_SPEC_TEMPLATE.md`
2. **Fill each section** with what the PO said, in their words. A field nobody answered is left out, never filled with a default, an example of the template or an inference
3. **Open Questions**: Compile all open questions into `Appendix: Open Questions`
4. **Hold the draft to the interview**: `po-spec-grounding.js PRODUCT_OWNER_SPEC.md --source DISCOVERY_SUMMARY.md` — every line it reports is removed, or asked to the PO and the answer added to the summary
5. **Evaluate**: `SKILL.md` workflow 4, steps 1–5
6. **Gap loop**:
   - If score ≥ 7.5 and no statement fails the checkability rule in a critical section: proceed to step 7
   - Otherwise: take the failing statements first — one ladder per statement, each answered requirement rewritten in place, each unanswerable one moved to Aspirations — then the facts not stated in the script's order, the PO's list with the PO and the architect's with the architect; run the evaluation again
   - Then the coherence gate (`SKILL.md` workflow 4, step 3b): ask the PO about each blocking finding — "the spec says *agentic*; which use case has the system act on its own?", "which use case delivers this objective?", "what number shows it is reached?", "which rules does *the applicable rules* mean?", "who or what puts an order in *Dispatched*?", "which step sends the SMS this use case starts from?", "the constraint says only reception cancels, the use case lets the patient cancel — which wins?", "the objective says 4 minutes, the KPI says 6 — which is it?" — and fix the spec before saving
   - Max 2 gap-loop iterations before accepting current score and flagging gaps explicitly
7. **Save**: Write the final PO Spec to the project root as `PRODUCT_OWNER_SPEC.md`
8. **Distribution PDF**: Run `SKILL.md` workflow 5 to render `exports/PO-SPEC-<slug>.pdf` from the
   saved Markdown. The PO Spec is circulated for stakeholder review, so the PDF is produced every
   time rather than on request. A failure here warns and continues — it never blocks the save.

---

## 11. Score-Aware Priority Matrix

Use this matrix to guide interview depth and gap-loop prioritization:

| Section | Weight | Min. Completeness Target | Points at Target |
|---------|--------|--------------------------|-----------------|
| Use Cases | 3.15 | 85% | 2.68 |
| Business Context | 1.25 | 75% | 0.94 |
| UX Requirements | 1.25 | 75% | 0.94 |
| Business Constraints | 1.2 | 80% | 0.96 |
| Success Metrics | 1.2 | 75% | 0.90 |
| Business Objectives | 0.75 | 80% | 0.60 |
| Stakeholders & Users | 0.6 | 60% | 0.36 |
| User Stories | 0.6 | 60% | 0.36 |
| **Total** | **10.0** | | **7.74** |

Meeting these targets yields ~7.74/10, clearing the 7.5 readiness threshold.

**During the gap loop**: Focus remediation on sections where `actual completeness < target completeness`, weighted by section score impact.

---

## 12. Final Output

After the PO Spec is saved:

> "Your PO Spec has been saved as `PRODUCT_OWNER_SPEC.md` with a score of [X]/10 (`po-spec-score.js`).
>
> 📄 **Distribution PDF**: `exports/PO-SPEC-[slug].pdf`
>
> **Status**: [Ready for architecture handoff ✓ / Needs improvement before handoff]
>
> **Open Questions** ([N] items): These are documented in the Appendix. Resolve them before or during architecture team kickoff.
>
> **Next step**: Share `exports/PO-SPEC-[slug].pdf` with your stakeholders for review, and hand `PRODUCT_OWNER_SPEC.md` to your architecture team to begin ARCHITECTURE.md with the `architecture-docs` skill."

Omit the Distribution PDF line when the render failed; the warning from workflow 5 step 5.5 stands in its place.
