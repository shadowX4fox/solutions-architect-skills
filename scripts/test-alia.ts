#!/usr/bin/env bun
/**
 * sa-alia's tests (`plugins/sa-alia`), part of `bun run check`: Claude Code mods, whose tests import `claude-code/testing`
 * and run only under `claude plugin test`, so `bun test` leaves them out (bunfig.toml). Without Claude Code on this machine
 * they are skipped, and the line says so; `SA_REQUIRE_ALIA_TESTS=1` (CI) makes that a failure.
 */
import { spawnSync } from "child_process";
import { resolve } from "path";

const claude = Bun.which("claude");
if (!claude) {
  const required = process.env.SA_REQUIRE_ALIA_TESTS === "1";
  console[required ? "error" : "log"](`${required ? "✗" : "–"} sa-alia tests: ${required ? "" : "skipped — "}no Claude Code on PATH (claude)`);
  process.exit(required ? 1 : 0);
}
const r = spawnSync(claude, ["plugin", "test", "plugins/sa-alia"], { cwd: resolve(import.meta.dir, ".."), stdio: "inherit" });
if (r.error) console.error(`✗ sa-alia tests: ${r.error.message}`);
process.exit(r.status ?? 1);
