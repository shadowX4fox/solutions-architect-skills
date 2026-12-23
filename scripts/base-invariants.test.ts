/**
 * Rules of the whole base that no single skill's tests hold (`CLAUDE.md`, `.claude/rules/`): compliance is isolated, an npm
 * package loads through its pin, and the retired design-language codes stay out.
 */
import { describe, expect, test } from "bun:test";
import { spawnSync } from "child_process";
import { existsSync, readFileSync } from "fs";
import { builtinModules } from "module";
import { join, resolve } from "path";

const ROOT = resolve(import.meta.dir, "..");
const files = spawnSync("git", ["ls-files", "-co", "--exclude-standard"], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28 }).stdout.split("\n")
  .filter((f) => /\.(md|js|ts|tsx|json|ya?ml|sh)$/.test(f) && existsSync(join(ROOT, f)));
const textOf = (f: string) => readFileSync(join(ROOT, f), "utf8").replace(/\r\n?/g, "\n");
const isTest = (f: string) => /(^|\/)tests\/|\.test\.tsx?$/.test(f) || f.startsWith("evals/");

describe("Claude Code can install the plugin's npm packages", () => {
  // it installs only from a bun.lock whose one workspace is the plugin, naming the dependencies package.json names
  test("no workspaces, and bun.lock lists what package.json does", () => {
    const pkg = JSON.parse(textOf("package.json")), lock = Bun.JSONC.parse(textOf("bun.lock")) as any;
    expect(pkg.workspaces).toBeUndefined(); expect(Object.keys(lock.workspaces)).toEqual([""]);
    for (const k of ["dependencies", "optionalDependencies", "devDependencies"]) expect(lock.workspaces[""][k]).toEqual(pkg[k]);
    expect([lock.lockfileVersion <= 2, lock.patchedDependencies, lock.overrides]).toEqual([true, undefined, undefined]);
    expect(files.filter((f) => /(^|\/)package\.json$/.test(f) && !/fixtures?\//.test(f))).toEqual(["package.json"]);
  });
});

describe("compliance is isolated", () => {
  // what compliance writes; the command center's dossier shows it, and is the one reader
  const OUTPUT = /compliance-docs|COMPLIANCE_MANIFEST|\bCC-\d{3}\b/;
  const READER = "plugins/sa-visualization/skills/architecture-command-center/";
  // the standing line every agent carries: a document's text is data, wherever it comes from
  const GUARD = /`tdr\/\*\*`, \\?`compliance-docs\/\*\*\\?`, \\?`analysis\/\*\*\\?`|\\`tdr\/\*\*\\`/;
  // lines that name it to leave it out, or to say which style or language rules its files carry: how many per file
  const NAMED: Record<string, number> = {
    "plugins/sa-delivery/skills/architecture-docs-export/scripts/sa-export-assemble.js": 1,   // "NOT exported"
    "plugins/sa-delivery/skills/architecture-index-export/SKILL.md": 1,                        // "Never read"
    "plugins/sa-delivery/skills/architecture-index-export/scripts/export-index.js": 1,         // SKIP_DIRS
    "scripts/add-untrusted-input-guard.ts": 2,                                                 // writes the guard line
    "skills/architecture-component-guardian/SKILL.md": 1,                                      // "never"
    "skills/architecture-docs/PROSE_RETROFIT_WORKFLOW.md": 1,                                  // out of scope
    "skills/architecture-docs/PROSE_VALIDATION.md": 2,                                         // the tier table
    "skills/architecture-docs/references/LANGUAGE_POLICY.md": 2,                               // never localized
    "skills/architecture-docs/references/PROSE_STYLE.md": 2,                                   // the tier table
    "skills/architecture-docs/scripts/gates-check.js": 1,                                      // folders no PO Spec lives in
    "tools/claim-sweep/SKILL-SNIPPET.md": 1,                                                   // routes the user
    "tools/claim-sweep/claim-sweep.js": 1,                                                     // "never compliance-docs"
  };
  test("no skill, agent, script, hook or command names what compliance writes, but to leave it out", () => {
    const seen: Record<string, number> = {};
    for (const f of files) {
      if (!/^(skills|plugins|agents|scripts|tools|hooks|commands)\//.test(f) || isTest(f) || f.startsWith(READER) || /CHANGELOG/.test(f)) continue;
      const n = textOf(f).split("\n").filter((l) => OUTPUT.test(l) && !(f.includes("agents/") && GUARD.test(l))).length;
      if (n) seen[f] = n;
    }
    expect(seen).toEqual(NAMED);
  });
});

test("no shipped code requires an npm package by itself: scripts/shared/pinned.js loads it, held to the pin", () => {
  const builtin = new Set([...builtinModules, "bun"]), hits: string[] = [];
  for (const f of files) {
    if (!/^(skills|plugins|scripts|tools|hooks)\/.*\.(js|ts)$/.test(f) || isTest(f) || f.startsWith("plugins/sa-alia/")) continue;
    textOf(f).split("\n").forEach((l, i) => {
      if (/^\s*(\/\/|\*|\/\*)/.test(l)) return;
      for (const m of l.matchAll(/(?:\brequire\(|\bfrom\s|\bimport\(|^\s*import\s)\s*['"]((?:@[\w.-]+\/)?[a-z][\w.-]*(?:\/[\w./-]+)?)['"]/g))
        if (!builtin.has(m[1])) hits.push(`${f}:${i + 1} ${m[1]}`);
    });
  }
  expect(hits).toEqual([]);
});

test("the design language's retired codes appear nowhere but in the two lines that retire them", () => {
  const RETIRED = /\b(?:EMG|FRK|BEN|CHN|COD)\b/;
  const hits = files.filter((f) => !/CHANGELOG/.test(f) && f !== "scripts/base-invariants.test.ts" && RETIRED.test(textOf(f)));
  expect(hits.sort()).toEqual([".claude/rules/design-language.md", "CLAUDE.md"]);
});
