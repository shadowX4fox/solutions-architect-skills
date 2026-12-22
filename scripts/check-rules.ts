#!/usr/bin/env bun
/**
 * The path-scoped rules of this repository (`.claude/rules/*.md`) reach a session only when it touches a file their
 * `paths` name, and nothing says so when one stops matching. This check does: every rule is scoped by a header Claude Code
 * can read (without one a rule loads in every session), every glob matches a file, every skill and agent has a rule, no
 * file brings more than MAX_PER_FILE of rules, and CLAUDE.md — loaded in every session — stays under MAX_CLAUDE_MD.
 *
 * Usage: bun scripts/check-rules.ts [--for <file>]     # exits 1 on a finding; --for lists the rules a file brings
 */
import { existsSync, readdirSync, readFileSync, statSync } from "fs";
import { spawnSync } from "child_process";
import { join, resolve } from "path";

export const MAX_CLAUDE_MD = 40_000;
export const MAX_PER_FILE = 26_000;

export type Rule = { file: string; paths: string[]; bytes: number; error?: string };

/** The header, held to the one shape used here: `paths:` and a list of double-quoted globs. */
export function parseRule(file: string, raw: string): Rule {
  const text = raw.replace(/\r\n?/g, "\n");
  const rule: Rule = { file, paths: [], bytes: Buffer.byteLength(text) };
  const head = text.match(/^---\npaths:\n((?: {2}- "[^"\n]+"\n)+)---\n/);
  if (!head) return { ...rule, error: 'no `paths:` header with a list of double-quoted globs: the rule would load in every session' };
  return { ...rule, paths: [...head[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]) };
}

export const rulesFor = (rules: Rule[], file: string) => rules.filter((r) => r.paths.some((p) => new Bun.Glob(p).match(file)));

export function findings(rules: Rule[], files: string[], claudeMdBytes: number): string[] {
  const out: string[] = [];
  for (const r of rules) {
    if (r.error) out.push(`${r.file}: ${r.error}`);
    for (const p of r.paths) { const g = new Bun.Glob(p); if (!files.some((f) => g.match(f))) out.push(`${r.file}: "${p}" matches no file`); }
  }
  for (const f of files) {
    const hit = rulesFor(rules, f);
    const governed = /(^|\/)skills\/[^/]+\/SKILL\.md$/.test(f) || /^(plugins\/[^/]+\/)?agents\/.+\.md$/.test(f);
    if (governed && !hit.length) out.push(`${f}: no rule in .claude/rules/ covers it`);
    const bytes = hit.reduce((n, r) => n + r.bytes, 0);
    if (bytes > MAX_PER_FILE) out.push(`${f}: brings ${bytes} bytes of rules (max ${MAX_PER_FILE}) — narrow a glob: ${hit.map((r) => r.file).join(", ")}`);
  }
  if (claudeMdBytes > MAX_CLAUDE_MD) out.push(`CLAUDE.md: ${claudeMdBytes} bytes (max ${MAX_CLAUDE_MD}) — it loads in every session; move the detail to a rule`);
  return out;
}

if (import.meta.main) {
  const root = resolve(import.meta.dir, ".."), dir = join(root, ".claude", "rules");
  const rules = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".md")).sort().map((f) => parseRule(f, readFileSync(join(dir, f), "utf8"))) : [];
  const at = process.argv.indexOf("--for");
  if (at > 0) {
    for (const r of rulesFor(rules, (process.argv[at + 1] ?? "").replace(/\\/g, "/"))) console.log(`${String(r.bytes).padStart(6)}  .claude/rules/${r.file}`);
    process.exit(0);
  }
  const git = spawnSync("git", ["ls-files", "-co", "--exclude-standard"], { cwd: root, encoding: "utf8", maxBuffer: 1 << 28 });
  if (git.status !== 0) { console.error(`❌ rules: git ls-files failed: ${git.stderr}`); process.exit(1); }
  const files = git.stdout.split("\n").filter((f) => f && existsSync(join(root, f)));
  const found = findings(rules, files, statSync(join(root, "CLAUDE.md")).size);
  if (!rules.length) found.push(".claude/rules/: no rules");
  for (const f of found) console.error(`❌ ${f}`);
  if (found.length) process.exit(1);
  console.log(`✅ rules: ${rules.length} path-scoped rules, every glob matches, every skill and agent covered`);
}
