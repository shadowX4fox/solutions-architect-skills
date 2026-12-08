/**
 * blast-check.js — an Isolated row is held to its own report and to the SPOF report beside it (11.10.1, issue #29):
 * a component in High-Blast, an Isolated row stating S1, or a critical SPOF is never Isolated; check-report.js applies it
 * to every Blast Radius report on disk.
 */
import { describe, test, expect } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
const BC = require("../scripts/blast-check.js");
const CLI = join(import.meta.dir, "..", "scripts", "check-report.js");

const BLAST = (isolated: string) => `# Blast Radius Analysis

### 2.1 High-Blast Components <!-- SECTION: High-Blast Components -->

| # | Component | Tier | Direct Consumers | Indirect Consumers | Total Blast Fan-out | Cascade Risk | Bulkhead Present |
|---|---|---|---|---|---|---|---|
| B1 | \`Hub API\` | S1 | \`Order Desk\` | None | 1 | Cascading | No |

### 2.2 Isolated Components <!-- SECTION: Isolated Components -->

| Component | Type | Why Isolated |
|---|---|---|
${isolated}

### 2.3 Cascade Paths <!-- SECTION: Cascade Paths -->
`;
const SPOF = `# SPOF Analysis

### 2.1 Critical SPOFs <!-- SECTION: Critical SPOFs -->

| # | Component | Failure Scenario | Current Mitigation |
|---|---|---|---|
| C1 | \`Web Portal\` | Every user flow stops | None |
`;

describe("blast-check", () => {
  test("reads both tables of a rendered report", () => {
    const r = BC.fromMarkdown(BLAST("| `Web Portal` | Web Application | Fan-out 0 |"));
    expect(r.high).toEqual(["`Hub API`"]);
    expect(r.isolated).toEqual([{ component: "`Web Portal`", why: "Fan-out 0" }]);
  });

  test("three contradictions, and a row with a documented containment passes", () => {
    const out = BC.isolatedConflicts({
      high: ["`Hub API` (SPOF D2)"],
      isolated: [{ component: "`Hub API`", why: "x" }, { component: "Report Job", why: "batch only, S1 if it fails at month end" }, { component: "`Web Portal`", why: "Fan-out 0" }, { component: "`Price Cache`", why: "Circuit breaker, fallback read (ADR-104)" }],
      spofCritical: [{ id: "C1", label: "Web Portal" }],
    });
    expect(out.map((c: any) => c.component)).toEqual(["Hub API", "Report Job", "Web Portal"]);
    expect(out[2].message).toContain("(C1)");
  });

  test("check-report.js fails a Blast Radius report whose Isolated row is a critical SPOF of the same date", () => {
    const dir = mkdtempSync(join(tmpdir(), "blast-check-"));
    try {
      writeFileSync(join(dir, "SPOF-2026-11-03.md"), SPOF);
      writeFileSync(join(dir, "BLAST-RADIUS-2026-11-03.md"), BLAST("| `Web Portal` | Web Application | Fan-out 0: no component consumes it |"));
      const bad = Bun.spawnSync([process.execPath, CLI, join(dir, "BLAST-RADIUS-2026-11-03.md")], { stdout: "pipe", stderr: "pipe" });
      expect(bad.exitCode).toBe(1);
      expect(bad.stdout.toString()).toContain("SPOF report names it a critical single point of failure (C1)");
      writeFileSync(join(dir, "BLAST-RADIUS-2026-11-03.md"), BLAST("| `Price Cache` | Cache | Circuit breaker with a fallback read (docs/08 § 10.3) |"));
      const ok = Bun.spawnSync([process.execPath, CLI, join(dir, "BLAST-RADIUS-2026-11-03.md")], { stdout: "pipe", stderr: "pipe" });
      expect(ok.stdout.toString()).not.toContain("Isolated Components:");
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});
