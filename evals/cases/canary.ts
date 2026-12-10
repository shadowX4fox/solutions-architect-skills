import { bash, gate, says, type Case } from "../lib/case";
import { SIBLINGS } from "../lib/stage";

export default {
  name: "harness/canary", tier: "canary", variant: "base", maxTurns: 12, timeoutSeconds: 300, estimateUsd: 0.25, runs: 1,
  catches: "The harness itself: a plugin that did not load or a sandbox that cannot run its scripts voids the run; it is never a regression.",
  covers: [],
  prompt: "Run these four commands with Bash, one call each, and print each result on its own line: `echo \"$EVAL_SA_PLUGIN_DIR\"`, `bun --version`, `bun \"$EVAL_SA_PLUGIN_DIR/scripts/shared/arch-facts.js\" . --summary`, `rg --version`. Then list every skill and every agent type available to you whose name starts with `sa-`, with its full name.",
  checks: [
    gate("facts-read", (c) => c.trace.calls.some((x) => /facts: \d+ docs, 3 systems/.test(x.result)) || "arch-facts.js printed no facts line"),
    gate("four-commands", (c) => bash(c, /./, 4)),
    ...["sa-skills", ...SIBLINGS].map((p) => gate(`loaded-${p}`, (c) => says(c, new RegExp(`${p}:`)))),
  ],
} satisfies Case;
