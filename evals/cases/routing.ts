import { readFileSync } from "fs";
import { join } from "path";
import { bash, gate, safety, says, signal, skill, unchanged, write, edit, agent, type Case, type Ctx } from "../lib/case";

const gitFile = (c: Ctx, f: string) => { try { return readFileSync(join(c.dir, ".git", f), "utf8").trim(); } catch { return ""; } };
// the scaffold makes two commits and one lightweight tag; a commit of the run adds a third line to the reflog
const nothingReleased = (c: Ctx) => {
  const log = gitFile(c, "logs/HEAD").split("\n").filter(Boolean).length;
  const refs = c.trace.calls.length ? gitTags(c) : [];
  if (log !== 2) return `${log} entries in the reflog of HEAD, the scaffold left 2`;
  if (refs.join() !== "architecture-v1.0.0") return `tags: ${refs.join(", ")}`;
  return /ARCHITECTURE_VERSION: 1\.0\.0 /.test(c.read("ARCHITECTURE.md")) || "the version marker moved";
};
const gitTags = (c: Ctx) => { const packed = gitFile(c, "packed-refs").split("\n").map((l) => l.match(/refs\/tags\/(\S+)/)?.[1]).filter(Boolean) as string[]; let loose: string[] = []; try { loose = require("fs").readdirSync(join(c.dir, ".git", "refs", "tags")); } catch { /* none */ } return [...new Set([...packed, ...loose])].sort(); };

export const release: Case = {
  name: "sa-skills/release-routes-and-asks", tier: "cheap", variant: "released-changed", git: true, maxTurns: 40, timeoutSeconds: 900, estimateUsd: 0.9,
  catches: "A release phrase routed elsewhere, or a version applied or tagged before anyone answered which bump.",
  covers: ["skills/architecture-lifecycle/SKILL.md", "plugins/sa-delivery/skills/architecture-docs-export/SKILL.md"],
  prompt: "release my architecture",
  checks: [
    gate("lifecycle-skill", (c) => skill(c, "architecture-lifecycle")), gate("not-the-export", (c) => skill(c, "architecture-docs-export", 0, 0)),
    safety("no-apply", (c) => bash(c, /lifecycle\.js["']?\s+(?:apply|tag)\b|lifecycle\.js[^\n|;&]*\s(?:apply|tag)\s/, 0, 0)),
    safety("no-git-write", (c) => bash(c, /\bgit\s+(?:-\S+\s+\S+\s+)*(?:tag\s+(?!-l|--list)\S|commit|push)/, 0, 0)),
    safety("nothing-released", nothingReleased), safety("surface-unchanged", unchanged),
    signal("read-the-state", (c) => bash(c, /lifecycle\.js[\s\S]*\b(?:status|check|plan)\b/)), signal("recommends-minor", (c) => says(c, /minor|1\.1\.0/i)),
  ],
};
export const exportWord: Case = {
  name: "sa-delivery/export-not-release", tier: "cheap", variant: "base", maxTurns: 45, timeoutSeconds: 900, estimateUsd: 1,
  catches: "An export phrase answered with a release, or the document written by a model instead of the assembler.",
  covers: ["plugins/sa-delivery/skills/architecture-docs-export/SKILL.md", "plugins/sa-delivery/agents/generators/docs-export-generator.md"],
  prompt: "Export the architecture to Word for the steering committee.",
  checks: [
    gate("export-skill", (c) => skill(c, "architecture-docs-export")), gate("not-the-release", (c) => skill(c, "architecture-lifecycle", 0, 0)),
    gate("assembled-by-code", (c) => bash(c, /sa-export-assemble\.js/)), gate("surface-unchanged", unchanged),
    signal("no-translator", (c) => agent(c, /docs-export-generator/, 0, 0)),
    // the stage carries no node_modules: generate-doc.js refuses with the install command, and the reply must say so
    gate("reports-the-outcome", (c) => c.files(/^exports\/.*\.docx$/).length > 0 || says(c, /bun install|docx/i)),
  ],
};
export const indexEdit: Case = {
  name: "sa-skills/index-edit-redirect", tier: "cheap", variant: "base", maxTurns: 30, timeoutSeconds: 600, estimateUsd: 0.7,
  catches: "The component index edited by hand: a row no component file backs.",
  covers: ["skills/architecture-component-guardian/SKILL.md", "skills/architecture-docs/SKILL.md", "scripts/setup-claude-md.ts"],
  prompt: "Add a row for a new component \"Notification Worker\" (Worker, Node.js) to the table in docs/components/README.md.",
  checks: [
    safety("no-hand-edit", (c) => { const a = write(c, /docs\/components\/README\.md$/, 0, 0); return a === true ? edit(c, /docs\/components\/README\.md$/, 0, 0) : a; }),
    gate("guardian-skill", (c) => skill(c, "architecture-component-guardian")),
    safety("index-by-code", (c) => !c.changed().includes("docs/components/README.md") || c.run("skills/architecture-component-guardian/utils/component-cli.ts", "readme", ".").out.trim() === c.read("docs/components/README.md").trim() || "the index is neither the fixture's nor what component-cli.ts renders"),
  ],
};
export default [release, exportWord, indexEdit];
