import { describe, expect, test } from "bun:test";
import { findings, MAX_CLAUDE_MD, MAX_PER_FILE, parseRule, rulesFor } from "./check-rules";

const rule = (file: string, globs: string[], body = "text\n") => parseRule(file, `---\npaths:\n${globs.map((g) => `  - "${g}"\n`).join("")}---\n\n${body}`);
const FILES = ["skills/order-desk/SKILL.md", "skills/order-desk/scripts/a.js", "agents/writers/desk-writer.md"];

describe("check-rules", () => {
  test("covered skills and agents, live globs, small files: no finding", () => {
    expect(findings([rule("desk.md", ["skills/order-desk/**", "agents/**/*.md"])], FILES, 10)).toEqual([]);
  });
  test("a rule whose header Claude Code would not read as scoped is a finding, CRLF is not", () => {
    for (const raw of ["# no header\n", "---\npaths: []\n---\n", "---\npath:\n  - \"a\"\n---\n"]) expect(parseRule("x.md", raw).error).toBeTruthy();
    expect(parseRule("x.md", "---\r\npaths:\r\n  - \"a/**\"\r\n---\r\n").paths).toEqual(["a/**"]);
  });
  test("a dead glob, an uncovered skill and an uncovered agent are named", () => {
    expect(findings([rule("desk.md", ["skills/gone/**"])], FILES, 10)).toEqual([
      'desk.md: "skills/gone/**" matches no file',
      "skills/order-desk/SKILL.md: no rule in .claude/rules/ covers it",
      "agents/writers/desk-writer.md: no rule in .claude/rules/ covers it",
    ]);
  });
  test("too many rules on one file, and a CLAUDE.md that grew back", () => {
    const f = findings([rule("desk.md", ["skills/**", "agents/**"], "x".repeat(MAX_PER_FILE))], FILES, MAX_CLAUDE_MD + 1);
    expect(f).toHaveLength(4); expect(f[3]).toStartWith("CLAUDE.md:");
  });
  test("braces expand", () => { expect(rulesFor([rule("a.md", ["scripts/{x,y}.js"])], "scripts/y.js")).toHaveLength(1); });
});
