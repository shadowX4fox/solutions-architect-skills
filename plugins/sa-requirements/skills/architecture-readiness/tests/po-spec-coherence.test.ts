/**
 * po-spec-coherence.js — can the gathered requirements be built as they stand? Rules under test: the claims are found
 * outside the appendix, aspirations and out-of-scope; a label no use case exercises is a blocking mismatch, one any use
 * case exercises is supported, an unanswered one is undecided; an objective no use case serves or no metric measures
 * blocks, a use case or a metric tied to no objective warns; the acceptance tests are requested from the writer under a
 * fingerprint of the use cases, refused when stale; a missing fact the judge confirms blocks, an invented clause warns;
 * every seeded defect applies to its clean spec.
 */
import { describe, test, expect, beforeEach, afterEach } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync, mkdirSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";

const COH = require("../scripts/po-spec-coherence.js");
const EVAL = require("../scripts/coherence-eval.js");
const CLEAN_EN = readFileSync(join(__dirname, "fixtures", "coherence", "clean-en.md"), "utf-8");
let dir = "";
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), "coherence-")); });
afterEach(() => { rmSync(dir, { recursive: true, force: true }); });

/** A judge stand-in: `decide(specId, item)` returns p, or undefined for unanswered. */
const fakeJudge = (decide: (spec: string, it: any) => number | undefined) => ({
  engineInForce: () => "agent",
  judge: async (spec: any, items: any[]) => {
    const answers: any = {};
    for (const it of items) { const p = decide(spec.id, it); if (p !== undefined) answers[it.id] = { type: "noul", by: "agent", p }; }
    return { engine: "agent", answers };
  },
});
const write = (s = CLEAN_EN) => { const p = join(dir, "PRODUCT_OWNER_SPEC.md"); writeFileSync(p, s); return p; };
const allYes = fakeJudge(() => 0.95);
/** Three drafts per use case of `spec`, as the writers would leave them; `over` changes a use case's draft — in every draft, or per draft with an array. */
const writeTests = (over: any = {}, spec = CLEAN_EN) => {
  const d = join(dir, ".cache", "sa-skills", "coherence"); mkdirSync(d, { recursive: true });
  const drafts = Object.fromEntries(COH.extract(spec).useCases.map((u: any) => [COH.hash(u.text), [0, 1, 2].map((k) => ({ given: [`${u.id} given`], when: [`${u.id} when`], then: [`${u.id} then`], missing: [], ...((Array.isArray(over[u.id]) ? over[u.id][k] : over[u.id]) || {}) }))]));
  writeFileSync(join(d, "acceptance.json"), JSON.stringify({ drafts }));
};
const gap = (fact: string, words: string) => ({ missing: [{ fact, words }] });

describe("stage 1", () => {
  test("use cases, objectives, metrics and claims are read; out-of-scope text claims nothing", () => {
    const ex = COH.extract(CLEAN_EN);
    expect(ex.useCases.map((u: any) => u.id)).toEqual(["UC-01", "UC-02", "UC-03", "UC-04", "UC-05"]);
    expect(ex.objectives.length).toBe(3); expect(ex.metrics.length).toBe(3);
    expect(ex.claims.map((c: any) => c.id).sort()).toEqual(["real-time", "self-service"]);
    expect(COH.extract(CLEAN_EN.replace("- Online ordering by customers.", "- An agentic assistant.")).claims.some((c: any) => c.id === "agentic")).toBe(false);
  });
  test("an objective, a KPI and a constraint are each one entry, with the lines that describe them", () => {
    const read = (t: string) => COH.entriesOf(t.split("\n"), 0);
    const goals = read("1. **Goal 1: Cut order errors**\n   - Metric: orders with errors\n   - Target: from 8% to 1%\n   - Timeframe: December 2027\n\n2. **Goal 2: Faster capture**\n- Métrica: minutos por pedido\n- Plazo: diciembre de 2027\n");
    expect(goals.map((g: any) => [g.title, g.line, g.measured])).toEqual([["Goal 1: Cut order errors", 1, true], ["Goal 2: Faster capture", 6, false]]);
    expect(COH.goalOf(goals[0].text)).toEqual({ baseline: 8, target: 1, unit: "%" });
    const kpi = read("**KPI 1: Orders with errors**\n- **Definition**: orders corrected\n- **Current Baseline**: 8%\n- **Target**: 1%\n- **Owner**: Operations\n\n**KPI 2: [Name]**\n- **Target**: [Goal value]\n");
    expect(kpi.length).toBe(1);   // an unfilled template KPI is no KPI
    expect(COH.rowOf(kpi[0].text)).toEqual({ baseline: 8, target: 1, unit: "%" });
    expect(read("**Must Achieve (Critical):**\n- Errors under 1%\n- Capture under 4 minutes\n\n**Should Achieve:**\n- Fewer calls\n").map((x: any) => x.text)).toEqual(["Errors under 1%", "Capture under 4 minutes", "Fewer calls"]);
    expect(read("| KPI | Baseline | Target |\n|---|---|---|\n| Calls | 400 | 200 |\n| Errors | 8% | 1% |").map((x: any) => x.text)).toEqual(["Calls · 400 · 200", "Errors · 8% · 1%"]);
    expect(read("- One constraint\n  that wraps\n- Another\n  - with a detail").map((x: any) => x.text)).toEqual(["One constraint · that wraps", "Another · with a detail"]);
  });
  test("an objective that states its own metric and target is measured, whatever the KPIs say", async () => {
    const spec = CLEAN_EN.replace(/^3\. Halve the calls.*$/m, "3. **Fewer status calls**\n   - Metric: calls per week that ask for an order status\n   - Target: from 400 to 200\n   - Timeframe: Q4 2027");
    writeTests({}, spec); const r = await COH.check(write(spec), { judge: fakeJudge((s) => (s === "coherence-measures" ? 0.1 : 0.95)), saSkills: null });
    expect(r.counts.objectives).toBe(3); expect(r.findings.filter((f: any) => f.test === "objective-unmeasured").map((f: any) => f.where.split(" ")[0])).toEqual(["O1", "O2"]);
  });
  test("every seeded defect applies to its clean spec and names a finding the gate reports", () => {
    const v = EVAL.variants();
    expect(v.filter((x: any) => x.clean).length).toBe(2);
    expect(new Set(v.map((x: any) => x.id)).size).toBe(v.length);
    for (const x of v.filter((x: any) => !x.clean)) expect(["label-mismatch", "objective-unserved", "objective-unmeasured", "untestable", "use-case-unanchored", "state-unset", "trigger-unproduced", "contradiction", "numbers-disagree", "use-case-misses-target"]).toContain(x.expect);
  });
});

describe("the gate", () => {
  test("a claim no use case exercises blocks; one any use case exercises is supported", async () => {
    writeTests();
    const agentic = CLEAN_EN.replace("Order Desk gives clerks a screen", "Order Desk is an agentic assistant that gives clerks a screen");
    const j = fakeJudge((s, it) => (s === "coherence-label" ? (/planning several steps/.test(it.state.capability) ? 0.05 : 0.9) : 0.95));
    const r = await COH.check(write(agentic), { judge: j, saSkills: null });
    expect(r.findings.filter((f: any) => f.test === "label-mismatch").map((f: any) => f.text)).toEqual([expect.stringMatching(/Agentic/)]);
    expect(r.labels.find((l: any) => l.label === "Real-time").supported_by.length).toBe(5);
    expect(r.status).toBe("FAIL");
  });
  test("an objective nothing serves or measures blocks; a use case serving no objective only warns", async () => {
    writeTests();
    const j = fakeJudge((s, it) => {
      if (s === "coherence-serves") return /^3\./.test(it.state.objective) || /Halve/.test(it.state.objective) ? 0.1 : /UC-04/.test(it.state.use_case) ? 0.1 : 0.9;
      if (s === "coherence-measures") return /Reduce orders with errors/.test(it.state.objective) ? 0.1 : 0.9;
      return 0.95;
    });
    const r = await COH.check(write(), { judge: j, saSkills: null });
    const tests = r.findings.map((f: any) => `${f.test}:${f.blocking}`);
    expect(tests).toContain("objective-unserved:true"); expect(tests).toContain("objective-unmeasured:true");
    expect(tests).toContain("use-case-unanchored:false");
  });
  test("three independent drafts are requested; what a writer leaves is filed by use case, and another fingerprint is refused", async () => {
    const file = (r: any) => r.pending.filter((p: any) => p.kind === "tests").map((p: any) => p.path);
    const r = await COH.check(write(), { judge: allYes, saSkills: null });
    expect(r.status).toBe("PENDING"); expect(file(r).length).toBe(3);
    expect(r.pending.find((p: any) => p.kind === "tests").dispatch).toBe(COH.TEST_WRITER);
    expect(file(await COH.check(write(), { judge: allYes, saSkills: null })).sort()).toEqual(file(r).sort());   // still open: named again, not rewritten
    const answer = (f: string, fp?: string) => { const t = readFileSync(f, "utf-8"), out = t.match(/answer to `([^`]+)`/)![1];
      writeFileSync(out, JSON.stringify({ fingerprint: fp || t.match(/"fingerprint": "([^"]+)"/)![1], tests: Object.fromEntries([...t.matchAll(/^### (UC-\d+)$/gm)].map((m) => [m[1], { given: ["g"], when: ["w"], then: ["t"], missing: [] }])) })); };
    const [a, b, c] = file(r); answer(a); answer(b); answer(c, "stale");
    const again = await COH.check(write(), { judge: allYes, saSkills: null });
    expect(again.notes.join(" ")).toMatch(/other use cases/); expect(file(again).length).toBe(1);
    answer(file(again)[0]);
    expect((await COH.check(write(), { judge: allYes, saSkills: null })).status).toBe("PASS");
    // an edited use case is drafted again, alone
    const edited = await COH.check(write(CLEAN_EN.replace("captured in under 4 minutes", "captured in under 3 minutes")), { judge: allYes, saSkills: null });
    expect(file(edited).length).toBe(3);
    for (const f of file(edited)) expect([...readFileSync(f, "utf-8").matchAll(/^### (UC-\d+)$/gm)].map((m) => m[1])).toEqual(["UC-01"]);
  });
  test("a gap two drafts point at blocks once confirmed; one draft's doubt, or words the use case does not say, is a question", async () => {
    const at = "exists in the product catalog";
    writeTests({ "UC-02": [gap("which catalog version applies", at), gap("what version of the catalog", "product catalog"), {}] });
    const r = await COH.check(write(), { judge: fakeJudge((s, it) => (s === "coherence-clause" && /UC-03 then/.test(it.state.clause) ? 0.1 : 0.95)), saSkills: null });
    expect(r.findings.filter((f: any) => f.test === "untestable").map((f: any) => f.where)).toEqual(["UC-02"]);
    expect(r.findings.find((f: any) => f.test === "untestable").text).toContain("which catalog version applies");
    expect(r.findings.filter((f: any) => f.test === "test-assumes").map((f: any) => `${f.where}:${f.blocking}`)).toEqual(["UC-03:false"]);
    for (const over of [{ "UC-02": [gap("which catalog version applies", at), {}, {}] }, { "UC-02": gap("how refunds work", "the refund policy") }, { "UC-02": { missing: ["a bare fact"] } }]) {
      writeTests(over); const x = await COH.check(write(), { judge: allYes, saSkills: null });
      expect(x.blocking).toBe(0); expect(x.acceptance.find((a: any) => a.use_case === "UC-02").questions.length).toBeGreaterThan(0);
    }
  });
  test("a gap the judge dismissed is a question and is never asked again while its use case reads the same", async () => {
    const g = gap("which catalog version applies", "exists in the product catalog"); writeTests({ "UC-02": g });
    const open = await COH.check(write(), { judge: fakeJudge((s) => (s === "coherence-missing" ? undefined : 0.95)), saSkills: null });
    expect(open.status).toBe("PENDING");
    const r = await COH.check(write(), { judge: fakeJudge((s) => (s === "coherence-missing" ? 0.1 : 0.95)), saSkills: null });
    expect(r.blocking).toBe(0); expect(r.acceptance.find((a: any) => a.use_case === "UC-02").questions).toContain("which catalog version applies");
    const other = await COH.check(write(), { judge: allYes, saSkills: null });   // this judge would confirm it
    expect(other.blocking).toBe(0);
  });
  test("a confirmed missing fact blocks only as a business fact; a detail becomes a question; the kind is asked alone", async () => {
    writeTests({ "UC-02": { missing: [{ fact: "how often the system checks the invoices", words: "reads the customer's invoices" }, { fact: "the rule for an unknown product code", words: "every product code exists" }] } });
    const kinds: any[] = [];
    const j = fakeJudge((s, it) => { if (s === "coherence-missing-kind") { kinds.push(it.state); return /how often/.test(it.state.missing) ? 0.2 : 0.9; } return 0.95; });
    const r = await COH.check(write(), { judge: j, saSkills: null });
    expect(kinds.every((k) => Object.keys(k).join() === "missing")).toBe(true);
    const f = r.findings.find((x: any) => x.test === "untestable");
    expect(f.text).toContain("unknown product code"); expect(f.text).not.toContain("how often");
    expect(r.acceptance.find((a: any) => a.use_case === "UC-02").questions).toContain("how often the system checks the invoices");
  });
  test("closure: a state whose records come from another system is closed; one nothing sets and nothing supplies is unset", async () => {
    writeTests();
    const seen: Record<string, string> = {};
    const j = fakeJudge((s, it) => {
      if (s === "coherence-state-origin") { seen[it.state.state] = it.state.mentions; return it.state.state === "Unpaid" ? 0.95 : 0.1; }
      if (s === "coherence-state-setter") return it.state.state === "Unpaid" || it.state.state === "Delivered" ? 0.1 : 0.95;
      return 0.95;
    });
    const r = await COH.check(write(), { judge: j, saSkills: null });
    expect(seen.Unpaid).toContain("from the billing system");
    const unset = r.findings.filter((f: any) => f.test === "state-unset").map((f: any) => f.text);
    expect(unset.some((t: string) => t.includes('"Delivered"'))).toBe(true);
    expect(unset.some((t: string) => t.includes('"Unpaid"'))).toBe(false);
  });
  test("closure: the states a use case names and every trigger are found; quoted text names no state", () => {
    const ex = COH.extract(CLEAN_EN);
    expect(ex.states.map((x: any) => x.state)).toEqual(["Captured", "Unpaid", "Accepted", "Dispatched", "Delivered", "Cancelled"]);
    expect(ex.useCases.every((u: any) => u.trigger.length > 0)).toBe(true);
    expect(COH.statesOf('con su estado: Reservada o Cancelada; muestra "Order Desk status Open"')).toEqual(["Reservada", "Cancelada"]);
  });
  test("closure: a state nothing sets and a trigger nothing produces block on a confident no; an uncertain one warns", async () => {
    writeTests();
    const j = fakeJudge((s, it) => (s === "coherence-state-origin" ? 0.1 : s === "coherence-state-setter" ? (it.state.state === "Delivered" ? 0.1 : it.state.state === "Dispatched" ? 0.5 : 0.95) : s === "coherence-trigger" ? (/tracking link/.test(it.state.trigger) ? 0.1 : 0.95) : 0.95));
    const r = await COH.check(write(), { judge: j, saSkills: null });
    const t = r.findings.map((f: any) => `${f.test}:${f.blocking}`);
    expect(t).toContain("state-unset:true"); expect(t).toContain("state-unclear:false"); expect(t).toContain("trigger-unproduced:true");
    expect(r.findings.find((f: any) => f.test === "trigger-unproduced").where).toBe("UC-03");
  });
  test("conflict: every use case is paired with every other, each constraint and each out-of-scope item; a confident no blocks", async () => {
    writeTests();
    const seen: string[] = [];
    const j = fakeJudge((s, it) => { if (s === "coherence-conflict") { seen.push(it.id); return /Out of scope/.test(it.state.b) && /SMS/.test(it.state.a) ? 0.05 : /tracking page works/.test(it.state.b) ? 0.5 : 0.95; } return 0.95; });
    const spec = CLEAN_EN.replace("- Online ordering by customers.", "- Online ordering by customers.\n- SMS messages to customers.");
    const r = await COH.check(write(spec), { judge: j, saSkills: null });
    expect(seen.length).toBe(10 + 5 * 2 + 5 * 2);
    const t = r.findings.filter((f: any) => f.eval === "conflict").map((f: any) => `${f.test}:${f.where.split(" ")[0]}`);
    expect(t).toContain("contradiction:UC-01"); expect(t).toContain("contradiction:UC-03"); expect(t).toContain("possible-contradiction:UC-03");
    expect(r.status).toBe("FAIL");
  });
  test("sizing: objective numbers read by code, ratios included; a KPI or a use-case limit that disagrees warns, never blocks", () => {
    expect(COH.goalOf("Reduce capture time from 12 minutes to 4 minutes by Q2 2027.")).toEqual({ baseline: 12, target: 4, unit: "min" });
    expect(COH.goalOf("Reducir las llamadas de 300 a 120 antes de 2027.")).toEqual({ baseline: 300, target: 120, unit: "" });
    expect(COH.goalOf("Halve the calls by Q4 2027.")).toEqual({ factor: 0.5 });
    expect(COH.goalOf("Reduce returns by 30% by 2027.").factor).toBeCloseTo(0.7);
    expect(COH.rowOf("Order status calls per week · 400 · 200")).toEqual({ baseline: 400, target: 200, unit: "" });
    expect(COH.limitOf("captured in under 6 minutes")).toEqual({ v: 6, unit: "min" });
    expect(COH.limitOf("entre 24 y 23 horas antes")).toBe(null);
  });
  test("sizing: a KPI that breaks its objective's figures and a use case that accepts less than the target both warn", async () => {
    const spec = CLEAN_EN.replace("| Order status calls per week | 400 | 200 |", "| Order status calls per week | 400 | 300 |").replace("captured in under 4 minutes", "captured in under 6 minutes");
    writeTests({}, spec);
    const j = fakeJudge((s, it) => s === "coherence-measures" ? (it.id === "M-O1-M1" || it.id === "M-O2-M2" || it.id === "M-O3-M3" ? 0.95 : 0.1) : s === "coherence-serves" ? (it.id === "S-O1-UC-01" ? 0.95 : 0.5) : 0.95);
    const r = await COH.check(write(spec), { judge: j, saSkills: null });
    const t = r.findings.filter((f: any) => f.eval === "sizing").map((f: any) => `${f.test}:${f.where}:${f.blocking}`);
    expect(t).toContain("numbers-disagree:O3 × M3:false");
    expect(t).toContain("use-case-misses-target:UC-01 × O1:false");
    expect(t.some((x: string) => x.startsWith("numbers-disagree:O1"))).toBe(false);
  });
  test("an unanswered question leaves the gate PENDING, never passed", async () => {
    writeTests();
    const r = await COH.check(write(), { judge: fakeJudge((s) => (s === "coherence-label" ? undefined : 0.95)), saSkills: null });
    expect(r.status).toBe("PENDING"); expect(r.undecided.some((u: any) => u.eval === "label")).toBe(true);
  });
});
