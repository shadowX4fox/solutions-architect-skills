import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { dirname, join } from "path";
const { plan, check, quiet } = require("../scripts/edit-check.js");

let root = "";
const w = (f: string, t: string) => { mkdirSync(dirname(join(root, f)), { recursive: true }); writeFileSync(join(root, f), t); };
const doc = (header: string, line: string) => `# Scalability & Performance\n\n<!-- EXPLORER_HEADER\nkey_concepts: demand, limits, replicas, scaling, peak\ntechnologies: Kong 3.7\n${header}scope: Demand and limits\n-->\n\n> Peak demand is 240 rps.\n\n## 10. Scalability & Performance <!-- SECTION: Scalability & Performance -->\n\n${line}\n`;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "edit-check-"));
  w("ARCHITECTURE.md", "<!-- ARCHITECTURE_VERSION: 1.0.0 -->\n<!-- DOC_LANGUAGE: en -->\n<!-- PROSE_STYLE: v1 -->\n\n# Order Desk\n");
  w("docs/08-scalability-and-performance.md", doc("", "The gateway accepts 300 rps."));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

test("the checks a file takes: identifiers where the assets copy them, no header on the index or the navigation page", () => {
  const of = (f: string) => plan("/p", f).map((x: any) => x.check[0]).join("");
  expect([of("docs/08-scalability-and-performance.md"), of("docs/07-security-architecture.md"), of("docs/components/desk/01-web.md"), of("docs/components/README.md"), of("ARCHITECTURE.md")]).toEqual(["FGHI", "FGH", "FGHI", "FGI", "FG"]);
});
test("a clean file passes and the facts ledger is rebuilt", () => {
  const r = check(root, ["docs/08-scalability-and-performance.md"]);
  expect(r.failed).toEqual([]); expect(r.results.map((x: any) => [x.check, quiet(x)])).toEqual([["F prose", true], ["G budgets", true], ["H header", true], ["I identifiers", true], ["facts ledger", true]]);
}, 30_000);
test("a blocking finding of one check fails the command and names the check; a missing file too", () => {
  w("docs/08-scalability-and-performance.md", doc("team: desk\n", "This section provides a visual representation of the limits."));
  expect(check(root, ["docs/08-scalability-and-performance.md"]).failed.map((x: any) => x.check)).toEqual(["F prose", "H header"]);
  expect(check(root, ["docs/99-none.md"]).failed[0].out).toContain("no such file");
  const cli = Bun.spawnSync([process.execPath, join(import.meta.dir, "../scripts/edit-check.js"), root, "--file", "docs/08-scalability-and-performance.md"]);
  expect([cli.exitCode, cli.stdout.toString().includes("EDIT_CHECK: FAIL — F prose, H header")]).toEqual([1, true]);
}, 30_000);
