// architecture-analysis.yml's first step — which pull request is automatic. Only one the workflows' own identity opened merges
// here: neither the label nor the dispatch input makes a person's pull request automatic. The step's script is cut from the
// template and run against a `gh` that answers with the pull request; the merge step is held to that step's output.
import { afterAll, describe, expect, test } from "bun:test";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";
import { spawnSync } from "child_process";

const TMP = join(tmpdir(), `sa-analysis-wf-${process.pid}`);
afterAll(() => rmSync(TMP, { recursive: true, force: true }));

const yml = readFileSync(join(__dirname, "..", "ci", "architecture-analysis.yml"), "utf8").replace(/\r\n?/g, "\n");
const lines = yml.split("\n");
const at = lines.findIndex((l) => l.includes("- name: The pull request"));
const from = lines.findIndex((l, i) => i > at && /^\s+run: \|$/.test(l)) + 1;
const indent = lines[from].match(/^\s*/)![0].length;
const endAt = lines.findIndex((l, i) => i >= from && l.trim() !== "" && l.match(/^\s*/)![0].length < indent);
const script = lines.slice(from, endAt).map((l) => l.slice(indent)).join("\n");

const BOT = { is_bot: true, login: "app/github-actions" }, PERSON = { id: "U1", is_bot: false, login: "ana", name: "Ana" };
let k = 0;
const run = (author: object, o: { label?: boolean; input?: boolean; fork?: boolean } = {}) => {
  const dir = join(TMP, `r-${++k}`), out = join(dir, "output"); mkdirSync(dir, { recursive: true }); writeFileSync(out, "");
  writeFileSync(join(dir, "pr.json"), JSON.stringify({ headRefName: "tier0/issue-4", baseRefName: "main", headRefOid: "abc", isCrossRepository: !!o.fork, state: "OPEN", body: "Closes #4",
    labels: o.label ? [{ name: "analysis-automerge" }] : [], author }));
  writeFileSync(join(dir, "gh"), `#!/bin/bash\ncase "$*" in *author*) cat "${dir}/pr.json";; *) exit 9;; esac\n`, { mode: 0o755 });
  const r = spawnSync("bash", ["-e", "-c", script.replace("${{ inputs.automerge }}", String(!!o.input))], { encoding: "utf8",
    env: { ...process.env, PATH: `${dir}:${process.env.PATH}`, N: "7", GITHUB_REPOSITORY: "acme/order-desk", GITHUB_OUTPUT: out, RUNNER_TEMP: dir } });
  expect([r.status, r.stderr]).toEqual([0, ""]);
  return { log: r.stdout, auto: readFileSync(out, "utf8").match(/^auto=(.*)$/m)?.[1], skip: /^skip=true$/m.test(readFileSync(out, "utf8")) };
};

describe("architecture-analysis.yml — which pull request merges itself", () => {
  test("the workflows' own pull request, by the label or by the dispatch input; without either it does not", () => {
    expect(run(BOT, { label: true }).auto).toBe("true"); expect(run(BOT, { input: true }).auto).toBe("true"); expect(run(BOT).auto).toBe("false");
  });
  test("a person's never does, whatever its label and input, and the log says who opened it", () => {
    for (const o of [{ label: true }, { input: true }, { label: true, input: true }]) {
      const r = run(PERSON, o); expect(r.auto).toBe("false"); expect(r.log).toContain("::warning::#7 was opened by ana");
    }
    expect(run(PERSON).log).not.toContain("::warning::");
  });
  test("a person who took the bot's login, and another bot, are not the workflows' identity", () => {
    expect(run({ is_bot: false, login: "github-actions" }, { label: true }).auto).toBe("false");
    expect(run({ is_bot: true, login: "app/some-agent" }, { label: true }).auto).toBe("false");
  });
  test("a fork is not analysed", () => { expect(run(BOT, { label: true, fork: true }).skip).toBe(true); });
  test("every merge output comes from that step, and the merge step runs on nothing else", () => {
    const merges = lines.filter((l) => /echo "merge=/.test(l)).map((l) => l.match(/merge=([^"]+)"/)![1]);
    expect(merges.length).toBeGreaterThan(0);
    for (const m of merges) expect(["${{ steps.pr.outputs.auto }}", "$AUTO"]).toContain(m);
    for (const l of lines.filter((l) => /^\s+AUTO: /.test(l))) expect(l.trim()).toBe("AUTO: ${{ steps.pr.outputs.auto }}");
    expect(yml).toContain("if: steps.verdict.outputs.merge == 'true' || steps.accept.outputs.merge == 'true'");
    expect(yml.match(/gh pr merge/g)).toHaveLength(1);
  });
});
