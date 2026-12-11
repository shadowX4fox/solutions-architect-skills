import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";
const S = require("../scripts/po-spec-score.js"), G = require("../scripts/po-spec-grounding.js"), P = require("../scripts/po-spec-proposals.js");

const CLEAN = readFileSync(join(import.meta.dir, "fixtures", "coherence", "clean-en.md"), "utf-8");
let dir: string;
beforeAll(() => { dir = mkdtempSync(join(tmpdir(), "po-score-")); }); afterAll(() => rmSync(dir, { recursive: true, force: true }));
const write = (t: string, name = "PRODUCT_OWNER_SPEC.md") => { const f = join(dir, name); writeFileSync(f, t); return f; };
const judge = (answer: (state: any, spec: string) => any) => ({ engineInForce: () => "fake", judge: async (spec: any, items: any[]) => { const got = items.map((it) => [it.id, answer(it.state, spec.id)]); return { engine: "fake", answers: Object.fromEntries(got.filter(([, a]) => a)), ...(got.some(([, a]) => a === null) ? { pending: "sheet.md" } : {}) }; } });
const checkability = async () => ({ status: "PASS", sections: [], suggestions: [], undecided: [], ready_cap: null });
const firstWords = (t: string) => t.split("\n").find((l) => l.trim().split(/\s+/).length > 5)!.trim();
const run = (t: string, answer: any, o: any = {}) => S.score(write(t), { judge: judge(answer), saSkills: null, checkability, ...o });

describe("the score", () => {
  test("the rubric: weights add up to 10, a section's points to 100, and the guide prints the same", () => {
    expect(S.RUBRIC.reduce((n: number, s: any) => n + s.weight, 0)).toBe(10);
    const guide = readFileSync(join(import.meta.dir, "..", "PO_SPEC_SCORING_GUIDE.md"), "utf-8");
    for (const s of S.RUBRIC) {
      expect(s.criteria.flatMap((c: any) => c.facts).reduce((n: number, x: any) => n + x.points, 0)).toBe(100);
      for (const c of s.criteria) expect(guide).toContain(`| ${c.name} | ${c.facts.reduce((n: number, x: any) => n + x.points, 0)} |`);
    }
  });
  test("a yes counts only with words that are in the text; asked again once, then worth nothing", async () => {
    const all = await run(CLEAN, (s: any) => ({ p: 0.9, quote: firstWords(s.text), by: "agent" }));
    expect(all.mode).toBe("spec"); expect(all.sections[0].completeness).toBe(100); expect(all.status).toBe("SCORED");
    const notes: any[] = [];
    const lies = await run(CLEAN, (s: any) => { if (s.note) notes.push(s); return { p: 0.9, quote: "words nobody ever wrote there", by: "agent" }; });
    expect(notes.length).toBeGreaterThan(0); expect(lies.sections[0].completeness).toBe(0); expect(lies.unverified.length).toBe(notes.length);
    const fixed = await run(CLEAN, (s: any) => ({ p: 0.9, quote: s.note ? firstWords(s.text) : "words nobody ever wrote there", by: "agent" }));
    expect(fixed.total).toBe(all.total);
  });
  test("what is not stated is worth 0 and is listed with its worth and its question; the total is arithmetic", async () => {
    const r = await run(CLEAN, () => ({ p: 0.1, by: "agent" }));
    const four = r.sections.find((s: any) => s.n === 4); expect(four.completeness).toBe(90);   // counted by code: two of five use cases state no alternative flow
    expect(r.total).toBe(+r.sections.reduce((n: number, s: any) => n + s.score, 0).toFixed(2));
    expect(r.gaps.find((g: any) => g.criterion === "ROI Expectations")).toMatchObject({ worth: 0.15 }); expect(r.gaps[0].worth).toBeGreaterThanOrEqual(r.gaps[1].worth);
    expect(S.render(r)).toContain("Not stated — worth 0");
  });
  test("no answer, no score; an absent section is 0 without a question", async () => {
    const r = await run(CLEAN, (s: any) => (/budget/.test(s.fact) ? null : { p: 0.1 })); expect(r.status).toBe("PENDING"); expect(r.total).toBeNull();
    const left = await run(CLEAN, (s: any) => (/budget/.test(s.fact) ? undefined : { p: 0.1 })); expect(left.status).toBe("SCORED"); expect(left.unread).toEqual(["Business Constraints › Budget Constraints"]);
    const seen: string[] = []; const t = CLEAN.replace(/## 7\. [\s\S]*?(?=\n## 8\.)/, ""); const x = await run(t, (s: any) => { seen.push(s.fact); return { p: 0.1 }; });
    expect(x.sections.find((s: any) => s.n === 7)).toMatchObject({ completeness: 0, present: false }); expect(seen.some((f) => /budget/.test(f))).toBe(false);
  });
  test("the checkability multiplier and the Ready cap apply to a spec; a ticket is read whole, with neither", async () => {
    const full = (s: any) => ({ p: 1, quote: firstWords(s.text), by: "agent" });
    const r = await run(CLEAN, full, { checkability: async () => ({ sections: [{ section: "Use Cases", multiplier: 0.5 }], suggestions: [{ use_case: "UC-01" }], undecided: [], ready_cap: 7.4, capped_by: ["Use Cases"] }) });
    expect(r.sections.find((s: any) => s.n === 4)).toMatchObject({ multiplier: 0.5, completeness: 85 }); expect(r.total).toBeLessThanOrEqual(7.4);
    const src = await S.score(write("Hi,\nclerks lose an hour a day typing orders twice and customers complain.\nThanks", "ticket.md"), { judge: judge((s: any) => ({ p: /goes wrong/.test(s.fact) ? 0.9 : 0.1, quote: "lose an hour a day typing orders twice" })), saSkills: null });
    expect(src.mode).toBe("source"); expect(src.total).toBe(0.2);
  });
  test("unfilled template brackets and comments are not the document's words", () => {
    expect(S.clean("**Total Budget**: $[Amount]\n- [ ] done when [X]\n<!-- SECTION: x -->\nSee [the plan](p.md)")).toBe("**Total Budget**: $\n-  done when \n\nSee [the plan](p.md)");
    expect(S.quoted("“Halve the calls”", "3. **Halve** the calls customers make")).toBe(true); expect(S.quoted("halve calls", "Halve the calls")).toBe(false);
  });
});

describe("grounding: nothing enters that nobody said", () => {
  const spec = (line: string) => `# Order Desk\n\n## 7. Business Constraints <!-- SECTION: Business Constraints -->\n\n- ${line}\n\n## Appendix\n\n- Default: PCI\n`;
  const go = (line: string, src: string, answer: any = () => ({ p: 0.1 })) => G.check(write(spec(line)), [write(src, "src.md")], { judge: judge(answer), saSkills: null });
  test("a figure or a name no source carries is found by code, whatever the judge would say; verbatim text passes", async () => {
    const src = "The budget is 80,000 dollars and launch is in three months.";
    expect((await go("The budget is 80,000 dollars", src)).status).toBe("PASS");
    const r = await go("Budget of 80.000 dollars, 99.9% uptime under GDPR", src, () => ({ p: 1, quote: "The budget is 80,000 dollars" }));
    expect(r.findings[0]).toMatchObject({ test: "not-in-source", what: "99.9, GDPR", by: "code", line: 5 });
    expect((await go("Launch within 3 months of approval", src, () => ({ p: 0.9, quote: "launch is in three months" }))).status).toBe("PASS");
  });
  test("the rest is the judge's: said with a quote of the source, not said, or to confirm", async () => {
    const src = "Clerks type every order twice.";
    expect((await go("Orders are typed twice by clerks", src, () => ({ p: 0.9, quote: "type every order twice" }))).status).toBe("PASS");
    expect((await go("Managers approve large orders", src)).findings[0]).toMatchObject({ test: "not-said" });
    expect((await go("Managers approve large orders", src, () => ({ p: 0.9, quote: "managers approve" }))).unsure.length).toBe(1);
    expect((await go("Managers approve large orders", src, () => null)).status).toBe("PENDING");
  });
});

describe("proposals: what was seen is what is written", () => {
  const setup = (list: any[], spec = "# Spec\n\n- Visible in 30 s\n- Kept 1 year\n") => { mkdirSync(join(dir, ".cache/sa-skills"), { recursive: true }); write(spec); writeFileSync(join(dir, ".cache/sa-skills/po-spec-proposals.json"), JSON.stringify(list)); };
  const now = () => readFileSync(join(dir, "PRODUCT_OWNER_SPEC.md"), "utf-8");
  test("both texts are printed in full; the approved one is written literally, the rest of the file untouched", () => {
    setup([{ id: 1, current: "Visible in 30 s", proposed: "Visible in 15 min" }, { id: 2, after: "- Kept 1 year", proposed: "- Purged on request" }, { id: 3, current: "Kept 1 year", proposed: "Kept 2 years" }]);
    const out = P.render(P.show(dir)); expect(out).toContain("Visible in 30 s"); expect(out).toContain("Visible in 15 min"); expect(out).toContain("- Purged on request");
    expect(P.apply(dir, "1,2")).toEqual({ applied: ["1", "2"], refused: [] }); expect(now()).toBe("# Spec\n\n- Visible in 15 min\n- Kept 1 year\n- Purged on request\n");
    expect(() => P.apply(dir, "3")).toThrow(/nothing was shown/);
  });
  test("a paraphrased or repeated current text is refused; so is a proposal changed after it was shown, or a spec that moved", () => {
    setup([{ id: 1, current: "Seen in 30 seconds", proposed: "x" }, { id: 2, current: "- ", proposed: "x" }]);
    expect(P.show(dir).rows.map((r: any) => r.problem)).toEqual([expect.stringContaining("not in the spec"), expect.stringContaining("appears 2 times")]);
    setup([{ id: 1, current: "Visible in 30 s", proposed: "Visible in 15 min" }]); P.show(dir);
    writeFileSync(join(dir, ".cache/sa-skills/po-spec-proposals.json"), JSON.stringify([{ id: 1, current: "Visible in 30 s", proposed: "Visible in 2 h" }]));
    expect(P.apply(dir, "all")).toEqual({ applied: [], refused: ["1: its text changed since it was shown"] }); expect(now()).toContain("30 s");
    P.show(dir); write(now() + "\nmore\n"); expect(() => P.apply(dir, "all")).toThrow(/changed since/);
  });
  test("a CRLF spec stays CRLF", () => { setup([{ id: 1, current: "- Visible in 30 s\n- Kept 1 year", proposed: "- Kept 1 year" }], "# Spec\r\n\r\n- Visible in 30 s\r\n- Kept 1 year\r\n"); P.show(dir); P.apply(dir, "all"); expect(now()).toBe("# Spec\r\n\r\n- Kept 1 year\r\n"); });
});
