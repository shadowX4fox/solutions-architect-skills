// stage.ts — the plugin tree a run loads: a revision or the working tree, outside $HOME (the run's sandbox cannot read
// a plugin under it) and without this suite (the run must not be able to read its own answers), plus the cases in the
// format `claude plugin eval` loads and the built fixture variants beside the plugin.
import { execFileSync } from "child_process";
import { createHash } from "crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { tmpdir } from "os";
import { VARIANTS, build } from "../_fixtures/build";
import { REPO, type Case } from "./case";

export const SIBLINGS = ["sa-records", "sa-requirements", "sa-analysis", "sa-delivery", "sa-visualization"];
export type Stage = { root: string; plugin: string; label: string };
const git = (...a: string[]) => execFileSync("git", a, { cwd: REPO, encoding: "utf8", maxBuffer: 1 << 28 }).trim();

export function stage(rev: string | null): Stage {
  const root = mkdtempSync(join(tmpdir(), "sa-eval-stage-")), plugin = join(root, "plugin");
  mkdirSync(plugin);
  let label: string;
  if (rev) {
    const sha = git("rev-parse", "--short", `${rev}^{commit}`);
    execFileSync("git", ["archive", "--format=tar", "-o", join(root, "tree.tar"), sha], { cwd: REPO });
    execFileSync("tar", ["-xf", join(root, "tree.tar"), "-C", plugin]); rmSync(join(root, "tree.tar"));
    label = sha;
  } else {
    for (const f of git("ls-files", "-co", "--exclude-standard").split("\n").filter((x) => x && !x.startsWith("evals/") && existsSync(join(REPO, x)))) {
      mkdirSync(dirname(join(plugin, f)), { recursive: true }); cpSync(join(REPO, f), join(plugin, f));
    }
    label = `${git("rev-parse", "--short", "HEAD")}${git("status", "--porcelain") ? "+tree" : ""}`;
  }
  rmSync(join(plugin, "evals"), { recursive: true, force: true });
  return { root, plugin, label };
}

/** The consumer pointer block `/setup` writes: part of the instruction surface, and a run loads no CLAUDE.md. */
export function consumerBlock(plugin: string): string {
  const dir = mkdtempSync(join(tmpdir(), "sa-eval-block-"));
  try {
    execFileSync(process.execPath, [join(plugin, "scripts", "setup-claude-md.ts"), dir], { stdio: "pipe" });
    const t = readFileSync(join(dir, "CLAUDE.md"), "utf8").replace(/\r\n?/g, "\n");
    return t.slice(t.indexOf("pointer:begin -->") + "pointer:begin -->".length, t.indexOf("<!-- sa-skills:architecture-pointer:end")).trim();
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
const PATH_NOTE = "The sa-skills plugin directory (`[plugin_dir]`, `[sa_skills_dir]`) is the value of the environment variable `EVAL_SA_PLUGIN_DIR`; a sibling plugin is at `$EVAL_SA_PLUGIN_DIR/plugins/<name>`. Use it wherever an instruction runs `plugin-root.ts`: that script is not installed on this machine.";

const q = (p: string) => `'${p.replace(/'/g, `'\\''`)}'`;
export function scaffoldOf(c: Case, fixtures: string): string {
  const copy = (v: string) => `cp -R ${q(join(fixtures, v))}/. .`;
  const commit = (m: string) => `git add -A && git -c user.name=architect -c user.email=architect@example.invalid commit -qm ${q(m)}`;
  if (!c.git) return `#!/bin/bash\nset -e\n${copy(c.variant)}\n`;
  return `#!/bin/bash\nset -e\n${copy("base")}\nprintf '.cache/\\n' > .gitignore\ngit init -q -b main . && ${commit("Release the architecture 1.0.0")}\ngit tag architecture-v1.0.0\n${copy(c.variant)}\n${commit("Send an SMS from the order service")}\n`;
}

export function writeCases(s: Stage, cases: Case[]) {
  const fixtures = join(s.root, "fixtures");
  build(fixtures, [...new Set(["base", ...cases.map((c) => c.variant)])]);
  const append = `${PATH_NOTE}\n\n${consumerBlock(s.plugin)}`;
  for (const c of cases) {
    const dir = join(s.plugin, "evals", c.name), up = c.name.split("/").map(() => "..").concat("..").join("/");
    mkdirSync(join(dir, "graders"), { recursive: true });
    const fm: Record<string, unknown> = { schema_version: "1.1", name: c.name.split("/").pop(), runs: 1, max_turns: c.maxTurns, timeout_seconds: c.timeoutSeconds,
      allowed_tools: ["Read", "Glob", "Grep", "Skill", "Agent", "TodoWrite"], plugins: [up, ...SIBLINGS.map((x) => `${up}/plugins/${x}`)], append_system_prompt: append };
    writeFileSync(join(dir, "prompt.md"), `---\n${Object.entries(fm).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join("\n")}\n---\n${c.prompt}\n`);
    writeFileSync(join(dir, "case.yaml"), `schema_version: "1.1"\nname: ${JSON.stringify(c.name.split("/").pop())}\ncontext:\n  scaffold_script: scaffold.sh\n`);
    writeFileSync(join(dir, "scaffold.sh"), scaffoldOf(c, fixtures));
    // the format wants one grader; the decision is ours, over the trace
    writeFileSync(join(dir, "graders", "replied.md"), `---\ntype: regex\npattern: "\\\\S"\n---\n`);
    for (const g of c.llm ?? []) writeFileSync(join(dir, "graders", `${g.name}.md`), `---\ntype: llm\nfocus: last_message\n---\n${g.rubric}\n`);
  }
}

/** What a stored result depends on besides the plugin: the case, its fixture bytes and the checks' code. */
export function suiteHash(c: Case): string {
  const h = createHash("sha256"), tmp = mkdtempSync(join(tmpdir(), "sa-eval-hash-"));
  const add = (dir: string, rel = "") => { for (const e of readdirSync(join(dir, rel), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) { const r = join(rel, e.name); if (e.isDirectory()) add(dir, r); else h.update(r).update(readFileSync(join(dir, r))); } };
  try { VARIANTS[c.variant](join(tmp, "v")); add(join(tmp, "v")); } finally { rmSync(tmp, { recursive: true, force: true }); }
  h.update(c.prompt).update(JSON.stringify([c.maxTurns, c.git ?? false, c.model ?? null, c.llm ?? []])).update(c.checks.map((x) => x.name + x.kind + x.check.toString()).join("\n"));
  h.update(readFileSync(join(import.meta.dir, "case.ts")));
  return h.digest("hex").slice(0, 16);
}
