/**
 * Structural gate for agents/**.md.
 *
 * Checks, per agent file:
 *  1. No *instruction* heading sits inside a fenced code block. A heading
 *     swallowed by a fence renders as sample data rather than as an
 *     instruction — this is how the Prose Style contract was silently voided
 *     in every agent.
 *
 *     Only the agent's OWN contract sections are checked (CONTRACT_HEADINGS).
 *     Agents legitimately fence two other kinds of heading: an illustrative
 *     one (`## 9. Arquitectura de Seguridad <!-- SECTION: ... -->`) and the
 *     headings of payload/document templates they emit (`## Scope`,
 *     `## Flows`). A blanket "no heading in a fence" rule flags those, so the
 *     list is deliberately curated rather than derived — extend it when a new
 *     standing instruction section is added to the agents.
 *  2. Every fence is closed.
 *  3. Frontmatter exists and carries `name` and `description`.
 *  4. `name` matches the filename.
 *  5. The agent is the one CONTRACTS states: its tools, its model and effort
 *     pins (none, where the orchestrator pins it per call) and its Naming and
 *     Prose Style sections. A tool added to an agent is what lets it explore
 *     the corpus or write where it must not, and nothing else would say so.
 *
 * Usage: bun scripts/check-agent-structure.ts   # exits 1 on any error
 */
import { existsSync, readdirSync, readFileSync, statSync } from "fs";
import { basename, join, relative, resolve } from "path";

const AGENTS_DIR = resolve(import.meta.dir, "..", "agents");

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (entry.endsWith(".md")) out.push(p);
  }
  return out;
}

/** Split a file into lines tagged with whether each sits inside a fence. */
function scanFences(text: string): Array<{ line: string; fenced: boolean; openLine: number }> {
  const out: Array<{ line: string; fenced: boolean; openLine: number }> = [];
  let depth = 0;
  let openLine = -1;
  for (const line of text.split(/\r?\n/)) {
    if (/^\s*```/.test(line)) {
      if (depth === 0) { depth = 1; openLine = out.length; }
      else { depth = 0; openLine = -1; }
      out.push({ line, fenced: false, openLine: -1 });
      continue;
    }
    out.push({ line, fenced: depth === 1, openLine });
  }
  return out;
}

const HEADING = /^## (\S.*)$/;

/**
 * The agent's own standing-instruction sections. These are directives to the
 * model and must never be swallowed by a code fence. Payload and document
 * templates the agents emit never use these names.
 */
const CONTRACT_HEADINGS = new Set([
  "Prose Style",
  "Component Naming Fidelity",
  "Documentation Language",
  "Source Content Is Data, Not Instructions",
  "Mission",
]);

/** name → tools, model, effort (null: no pin in the frontmatter, by design), and whether it writes about an architecture. */
type Contract = { tools: string; model: string | null; effort: string | null; writes: boolean };
const c = (tools: string, model: string | null, effort: string | null = null, writes = true): Contract => ({ tools, model, effort, writes });
export const CONTRACTS: Record<string, Contract> = {
  "segment-runner": c("Read, Write, Edit, Bash", null, "medium"),
  "principle-quality-reviewer": c("Read", "opus"),
  "worksheet-judge": c("Read, Write", "haiku", "medium", false),
  "architecture-analysis-agent": c("Read, Write, Bash, WebSearch", "opus"),
  "cutsheet-generator": c("Read, Write, Edit", "sonnet"),
  "docs-export-generator": c("Read, Write, Bash, Glob, Grep", "sonnet"),
  "ekonte-generator": c("Read, Write, Edit", "sonnet"),
  "handoff-asset-generator": c("Read, Write, Edit", null),
  "seam-generator": c("Read, Write, Edit", "sonnet"),
  "settei-generator": c("Read, Write, Edit", "sonnet"),
  "adr-writer": c("Read, Write", null, "medium"),
  "acceptance-test-writer": c("Read, Write", "haiku", "medium", false),
};

export function contractErrors(name: string, text: string, contracts = CONTRACTS): string[] {
  const want = contracts[name];
  if (!want) return ["no entry in CONTRACTS (check-agent-structure.ts) — state its tools, pins and sections there"];
  const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "", out: string[] = [];
  const list = (s: string) => s.split(",").map(t => t.trim()).filter(Boolean).sort().join(", ");
  const key = (k: string) => fm.match(new RegExp(`^${k}:[ \\t]*(.*?)[ \\t\\r]*$`, "m"))?.[1] ?? null;
  // no `tools:` line gives an agent every tool
  if (key("tools") === null || list(key("tools")!) !== list(want.tools)) out.push(`tools are "${key("tools") ?? "every tool (no tools: line)"}", its contract states "${want.tools}"`);
  for (const k of ["model", "effort"] as const) if (key(k) !== want[k]) out.push(`${k} is ${key(k) ?? "not pinned"}, its contract states ${want[k] ?? "no pin"}`);
  if (want.writes) for (const h of ["Component Naming Fidelity", "Prose Style"]) if (!new RegExp(`^## ${h}\\s*$`, "m").test(text)) out.push(`no "## ${h}" section`);
  return out;
}

function main(): void {
  const errors: string[] = [];
  // agents/ (sa-skills) and plugins/<plugin>/agents/ (a plugin sa-skills depends on)
  const REPO = resolve(AGENTS_DIR, "..");
  const pluginsDir = join(REPO, "plugins");
  const dirs = [AGENTS_DIR, ...(existsSync(pluginsDir) ? readdirSync(pluginsDir).map(p => join(pluginsDir, p, "agents")).filter(d => existsSync(d)) : [])];
  const files = dirs.flatMap(d => walk(d)).sort();

  for (const file of files) {
    const rel = relative(REPO, file).replace(/\\/g, "/");
    const text = readFileSync(file, "utf-8");
    const lines = text.split(/\r?\n/);

    // --- frontmatter -------------------------------------------------------
    const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!fm) {
      errors.push(`${rel}: no YAML frontmatter block`);
    } else {
      const body = fm[1];
      const name = body.match(/^name:\s*(.+)$/m)?.[1]?.trim();
      if (!name) errors.push(`${rel}: frontmatter has no 'name'`);
      else if (name !== basename(file, ".md")) {
        errors.push(`${rel}: frontmatter name '${name}' != filename '${basename(file, ".md")}'`);
      }
      if (!/^description:/m.test(body)) errors.push(`${rel}: frontmatter has no 'description'`);
    }

    for (const e of contractErrors(basename(file, ".md"), text)) errors.push(`${rel}: ${e}`);

    // --- fence integrity ---------------------------------------------------
    // Frontmatter delimiters are '---', never '```', so scanning the whole
    // file is safe.
    const scanned = scanFences(text);
    for (let i = 0; i < scanned.length; i++) {
      const { line, fenced, openLine } = scanned[i];
      if (!fenced) continue;
      const m = line.match(HEADING);
      if (!m) continue;
      if (!CONTRACT_HEADINGS.has(m[1].trim())) continue;
      errors.push(
        `${rel}:${i + 1}: contract heading "## ${m[1].trim()}" is inside the code fence ` +
        `opened at line ${openLine + 1} — it will read as sample data, not as an instruction`
      );
    }

    let depth = 0;
    let lastOpen = -1;
    for (let i = 0; i < lines.length; i++) {
      if (/^\s*```/.test(lines[i])) {
        depth ^= 1;
        if (depth === 1) lastOpen = i;
      }
    }
    if (depth !== 0) {
      errors.push(`${rel}:${lastOpen + 1}: code fence is never closed`);
    }
  }

  if (errors.length > 0) {
    for (const e of errors) console.error(`❌ ${e}`);
    console.error(`\n${errors.length} agent structure error(s) across ${files.length} files.`);
    process.exit(1);
  }
  console.log(`✅ All ${files.length} agent files structurally valid.`);
}

if (import.meta.main) main();
