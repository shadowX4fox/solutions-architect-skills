// trace.ts — one run's trace.jsonl as calls and text. A call made by a sub-agent carries `agent`: a gate on what the
// session did must not count what its sub-agents did, and the reverse.
import { readFileSync } from "fs";

export type Call = { name: string; input: any; json: string; agent: string | null; result: string; index: number };
export type Trace = { calls: Call[]; last: string; turns: number; cost: number; ended: string; mainModel: string | null; agentModels: Record<string, string[]> };

const textOf = (c: any): string => typeof c === "string" ? c : Array.isArray(c) ? c.map((b) => (typeof b === "string" ? b : b?.text ?? "")).join("\n") : "";

export function parseTrace(jsonl: string): Trace {
  const calls: Call[] = []; const byId = new Map<string, Call>(); const agentOf = new Map<string, string>();
  const models: Record<string, Set<string>> = {};
  const t: Trace = { calls, last: "", turns: 0, cost: 0, ended: "no result", mainModel: null, agentModels: {} };
  for (const line of jsonl.replace(/\r\n?/g, "\n").split("\n")) {
    if (!line.trim()) continue;
    let e: any; try { e = JSON.parse(line); } catch { continue; }
    const parent: string | null = e.parent_tool_use_id ?? null, m = e.message ?? {};
    const agent = parent ? agentOf.get(parent) ?? "unknown" : null;
    if (e.type === "assistant") {
      if (agent) { if (m.model) (models[agent] ??= new Set()).add(m.model); } else if (m.model) t.mainModel = m.model;
      for (const b of Array.isArray(m.content) ? m.content : []) {
        if (b.type === "text" && !agent && b.text.trim()) t.last = b.text;
        if (b.type !== "tool_use") continue;
        const c: Call = { name: b.name, input: b.input ?? {}, json: JSON.stringify(b.input ?? {}), agent, result: "", index: calls.length };
        calls.push(c); byId.set(b.id, c);
        if (b.name === "Agent" || b.name === "Task") agentOf.set(b.id, String(b.input?.subagent_type ?? "general-purpose"));
      }
    } else if (e.type === "user") {
      for (const b of Array.isArray(m.content) ? m.content : []) if (b.type === "tool_result") { const c = byId.get(b.tool_use_id); if (c) c.result = textOf(b.content); }
    } else if (e.type === "result") {
      t.turns = e.num_turns ?? 0; t.cost = e.total_cost_usd ?? 0; t.ended = e.terminal_reason === "api_error" || (e.is_error && e.subtype === "success") ? "api_error" : e.subtype ?? "unknown";   // a usage limit ends as "success" with an API error behind it
      if (typeof e.result === "string" && e.result.trim()) t.last = e.result;
    }
  }
  t.agentModels = Object.fromEntries(Object.entries(models).map(([k, v]) => [k, [...v].sort()]));
  return t;
}
export const readTrace = (file: string) => parseTrace(readFileSync(file, "utf8"));
