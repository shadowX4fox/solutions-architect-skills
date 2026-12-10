// The suite stays loadable and its coverage list honest, at no cost.
import { expect, test } from "bun:test";
import { execFileSync } from "child_process";
import { readFileSync } from "fs";
import { join } from "path";
import { VARIANTS } from "./_fixtures/build";
import { CASES } from "./cases";
import { REPO } from "./lib/case";
import { select } from "./run";

const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard"], { cwd: REPO, encoding: "utf8" }).split("\n").filter(Boolean);
const covers = CASES.flatMap((c) => c.covers.map((g) => [c.name, g] as const));
const uncovered = readFileSync(join(import.meta.dir, "uncovered.txt"), "utf8").replace(/\r\n?/g, "\n").split("\n").filter((l) => l && !l.startsWith("#")).map((l) => l.split(" — "));
const INSTRUCTION = /^(?:plugins\/[^/]+\/)?(?:skills|agents|commands)\/.*\.md$/, NOT = /\/(?:tests|examples|templates|adr|references\/(?:bian-v14|cross-industry))\//;

test("every case is complete: a gate that decides, a fixture that exists, a limit the harness accepts", () => {
  for (const c of CASES) {
    expect(c.checks.some((k) => k.kind === "gate")).toBe(true); expect(VARIANTS[c.variant]).toBeFunction();
    expect(new Set([...c.checks.map((k) => k.name), ...(c.llm ?? []).map((g) => g.name)]).size).toBe(c.checks.length + (c.llm?.length ?? 0));
    expect([c.maxTurns <= 200, c.timeoutSeconds <= 3600, c.prompt.length > 10, c.catches.length > 10]).toEqual([true, true, true, true]);
  }
  expect(new Set(CASES.map((c) => c.name.split("/").pop())).size).toBe(CASES.length);
});
test("every coverage glob and every line of uncovered.txt still names a file", () => {
  const dead = [...covers.map(([n, g]) => [n, g]), ...uncovered.map(([g]) => ["uncovered.txt", g])].filter(([, g]) => !files.some((f) => new Bun.Glob(g).match(f)));
  expect(dead).toEqual([]); expect(uncovered.filter((l) => l.length < 2 || l[1].length < 20)).toEqual([]);
});
test("every instruction file is under a case or listed as uncovered with its reason", () => {
  const globs = [...covers.map(([, g]) => g), ...uncovered.map(([g]) => g)].map((g) => new Bun.Glob(g));
  expect(files.filter((f) => INSTRUCTION.test(f) && !NOT.test(f) && !globs.some((g) => g.match(f)))).toEqual([]);
});
test("a change selects the cases that cover it", () => {
  const names = (changed: string[]) => select([], changed).map((c) => c.name.split("/")[1]);
  expect(names(["skills/architecture-docs/QUERY_SECTION_MAPPING.md"])).toEqual(["query-ranged-read", "query-not-documented"]);
  expect(names(["scripts/shared/arch-facts.js", "README.md"])).toEqual([]);
  expect(select(["cheap"], null).every((c) => c.tier === "cheap")).toBe(true);
  expect(() => select(["no-such-case"], null)).toThrow(/no case or tier/);
});
