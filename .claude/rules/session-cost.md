---
paths:
  - "scripts/session-cost.ts"
  - "scripts/session-cost.test.ts"
---

# Measuring a run

**Measuring a run**: `scripts/session-cost.ts` reads the transcript Claude Code writes under `~/.claude/projects/<cwd-slug>/*.jsonl` and reports what the run paid (input + cache write + output), what the model attended to (context re-sent every turn — `avg context/turn` against a 40K target), the main-session / sidechain split (the delegation ratio), per-model turns, tool counts, every path `Read` more than once (the payload should have carried it) and the most expensive turns. **One API call is one turn**: Claude Code writes a response as several records sharing a `requestId` with the same `usage`, so summing records double-counts. The orchestrator cannot measure its own context, so a run to be measured goes in a fresh session and is read afterwards. **A run that is meant to measure delegation must ask for it**: a session policy that suppresses sub-agents unless the user requests them makes the skill take its in-session route: Workflow 1 Step 5 asks before falling back, the final report carries `route: delegated | in-session`, and the measurement prompt says "usa sub-agentes" explicitly.
