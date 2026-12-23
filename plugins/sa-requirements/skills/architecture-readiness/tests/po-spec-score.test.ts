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
const run = (t: string, answer: any, o: any = {}) => S.score(write(t), { judge: judge(answer), saSkills: null, checkability, cache: false, ...o });

describe("the score", () => {
  test("the rubric: weights add up to 10, a section's points to 100, and the guide prints the same", () => {
    expect(S.RUBRIC.reduce((n: number, s: any) => n + s.weight, 0)).toBeCloseTo(10, 6);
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
  test("a story counts whatever its id prefix, its language and its emphasis", async () => {
    const story = async (body: string) => { const r = await run(`${CLEAN.split(/^## 5\./m)[0]}## 5. User Stories <!-- SECTION: User Stories -->\n\n${body}\n`, () => ({ p: 0.1, by: "agent" })); return r.sections.find((s: any) => s.n === 5).completeness; };
    const es = (a: string, b: string, c: string) => `${a} agente ${b} ver los pedidos ${c} atender al cliente.\n\n**Criterios de aceptación**:\n\n- **Dado** un pedido, **entonces** se muestra.\n\n**Prioridad**: Alta`;
    const en = (a: string, b: string, c: string) => `${a} clerk ${b} to see the orders ${c} I can help.\n\n**Acceptance Criteria:**\n- Shown in 2 seconds.\n\n**Priority**: Must Have`;
    for (const body of [`#### HU-01: Ver pedidos\n\n${es("**Como**", "**quiero**", "**para**")}`, `#### HU-01: Ver pedidos\n\n${es("Como", "quiero", "para")}`, `#### Ver pedidos\n\n${es("**Como**", "**quiero**", "**para**")}`,
      `#### US-01: See orders\n\n${en("**As a**", "**I want**", "**so that**")}`, `#### Story 1: See orders\n\n${en("As a", "I want", "so that")}`]) expect(await story(body)).toBe(100);
    expect(await story("#### Pedidos\n\nComo se indica arriba, hay pedidos.")).toBe(0);
  });
  test("what is not stated is worth 0 and is listed with its worth and its question; the total is arithmetic", async () => {
    const r = await run(CLEAN, () => ({ p: 0.1, by: "agent" }));
    const four = r.sections.find((s: any) => s.n === 4); expect(four.completeness).toBe(90);   // counted by code: two of five use cases state no alternative flow
    expect(r.total).toBe(+r.sections.reduce((n: number, s: any) => n + s.score, 0).toFixed(2));
    expect(r.gaps.find((g: any) => g.criterion === "Measurable Goals")).toMatchObject({ worth: 0.3, owner: "po" });
    expect(S.render(r)).toContain("For the functional Product Owner, in this order");
  });
  test("no answer, no score; an absent section is 0 without a question", async () => {
    const r = await run(CLEAN, (s: any) => (/regulation, standard/.test(s.fact) ? null : { p: 0.1 })); expect(r.status).toBe("PENDING"); expect(r.total).toBeNull();
    const left = await run(CLEAN, (s: any) => (/regulation, standard/.test(s.fact) ? undefined : { p: 0.1 })); expect(left.status).toBe("SCORED"); expect(left.unread).toEqual(["Business Constraints › Regulatory & Compliance"]);
    const seen: string[] = []; const t = CLEAN.replace(/## 7\. [\s\S]*?(?=\n## 8\.)/, ""); const x = await run(t, (s: any) => { seen.push(s.fact); return { p: 0.1 }; });
    expect(x.sections.find((s: any) => s.n === 7)).toMatchObject({ completeness: 0, present: false }); expect(seen.some((f) => /regulation, standard/.test(f))).toBe(false);
  });
  test("the checkability multiplier and the Ready cap apply to a spec; a ticket is read whole, with neither", async () => {
    const full = (s: any) => ({ p: 1, quote: firstWords(s.text), by: "agent" });
    const r = await run(CLEAN, full, { checkability: async () => ({ sections: [{ section: "Use Cases", multiplier: 0.5 }], suggestions: [{ use_case: "UC-01" }], undecided: [], ready_cap: 7.4, capped_by: ["Use Cases"] }) });
    expect(r.sections.find((s: any) => s.n === 4)).toMatchObject({ multiplier: 0.5, completeness: 85 }); expect(r.total).toBeLessThanOrEqual(7.4);
    const src = await S.score(write("Hi,\nclerks lose an hour a day typing orders twice and customers complain.\nThanks", "ticket.md"), { judge: judge((s: any) => ({ p: /goes wrong/.test(s.fact) ? 0.9 : 0.1, quote: "lose an hour a day typing orders twice" })), saSkills: null, cache: false });
    expect(src.mode).toBe("source"); expect(src.total).toBe(0.25);
  });
  test("unfilled template brackets and comments are not the document's words", () => {
    expect(S.clean("**Total Budget**: $[Amount]\n- [ ] done when [X]\n<!-- SECTION: x -->\nSee [the plan](p.md)")).toBe("**Total Budget**: $\n-  done when \n\nSee [the plan](p.md)");
    expect(S.quoted("“Halve the calls”", "3. **Halve** the calls customers make")).toBe(true); expect(S.quoted("halve calls", "Halve the calls")).toBe(false);
  });
});

describe("gathering: who answers, in which order, with what proposed", () => {
  const TICKET = readFileSync(join(import.meta.dir, "fixtures", "thin-ticket-es.md"), "utf-8");
  const src = async (t: string, answer: any, o: any = {}) => { const root = mkdtempSync(join(tmpdir(), "po-src-")); const f = join(root, "ticket.md"); writeFileSync(f, t); try { return await S.score(f, { judge: judge(answer), saSkills: null, root, ...o }); } finally { if (!o.root) rmSync(root, { recursive: true, force: true }); } };
  test("planning is neither asked nor scored, in the rubric or in the rule", async () => {
    const facts = S.RUBRIC.flatMap((s: any) => s.criteria.flatMap((c: any) => c.facts));
    for (const x of facts) { expect(["po", "architect"]).toContain(x.owner); expect(["project", "never", ...Object.keys(S.INDUSTRY)]).toContain(x.propose); expect(`${x.fact} ${x.ask}`).not.toMatch(/budget|invest|\bdate\b|launched|milestone|quarter/i); }
    for (const v of Object.values<any>(S.INDUSTRY)) { expect(v.en && v.es && v.source && v.checked).toBeTruthy(); for (const u of v.url) expect(u).toStartWith("https://"); }
    const CK = require("../scripts/po-spec-checkability.js"), said = (t: string) => CK.extract(t).statements.map((x: any) => x.text);
    const legacy = "## 7. Business Constraints\n\n### Budget Constraints\n\n#### Detail\n\n- A flexible amount, etc.\n\n### Timeline Constraints\n\n- Eventually, before winter\n\n### Operational Constraints\n\n- Open from 8:00 to 17:00\n\n## Planning\n\n- Launch in the future\n";
    expect(said(legacy)).toEqual(["Open from 8:00 to 17:00"]);
    expect(said("## 7. Restricciones de Negocio\n\n### Restricciones de Cronograma\n\n- Rápido\n")).toEqual([]);
  });
  test("a volunteered plan is still held to what was said", async () => {
    const f = write("# Spec\n\n## 7. Business Constraints\n\n- Open on weekdays only\n\n## Planning\n\n### Budget Constraints\n\n- The budget is 90,000 dollars\n");
    const r = await G.check(f, [write("Open on weekdays only", "src.md")], { judge: judge(() => ({ p: 0.1 })), saSkills: null });
    expect(r.findings.map((x: any) => x.what)).toEqual(["90000"]);
  });
  test("the Product Owner's list comes first — contradictions, use cases, goals — and the architect's apart, each with its proposal", async () => {
    const r = await src(TICKET, (s: any, id: string) => (id === "po-source-conflict" ? { p: /24 horas/.test(s.a + s.b) && /72 horas/.test(s.a + s.b) ? 0.05 : 0.9 } : { p: 0.1 }));
    expect(r.conflicts).toHaveLength(1); expect(r.conflicts[0].blocking).toBe(true);
    const owners = r.gaps.map((g: any) => g.owner); expect(owners.lastIndexOf("po")).toBeLessThan(owners.indexOf("architect")); expect(r.gaps[0].n).toBe(4); expect(r.gaps.find((g: any) => g.n !== 4).n).toBe(3);
    const out = S.render(r), po = out.slice(out.indexOf("For the functional"), out.indexOf("For the architect")), arch = out.slice(out.indexOf("For the architect"));
    expect(po).toMatch(/1\. cannot both hold, blocks Ready: "[^"]*(24|72) horas/); expect(po).toContain("— round 2"); expect(po).not.toMatch(/accessibility standard|law, regulation/);
    expect(arch).toContain("WCAG 2.2, level AA — W3C"); expect(po).toContain("ask openly, propose nothing");
  });
  test("a source's use cases are read one by one; the missing ones are named", async () => {
    expect(S.sourceUseCases(TICKET).map((u: any) => u.id)).toEqual(["UC-01", "UC-02", "UC-03"]);
    const r = await src(TICKET, (s: any, id: string) => (id !== "po-spec-stated" ? { p: 0.9 } : /UC-03/.test(s.fact) && /refusal/.test(s.fact) ? { p: 0.9, quote: "si faltan menos de 2 horas, la web le pide llamar" } : { p: 0.1 }));
    const g = r.gaps.find((x: any) => /Alternative/.test(x.criterion)); expect(g.missing).toEndWith("— UC-01, UC-02"); expect(r.sections[3].completeness).toBe(28);   // 20 for having them + 25 × 1/3
  });
  test("a contradiction keeps a full source from Ready until the text settles it", async () => {
    const yes = (settled: boolean) => (s: any, id: string) => (id === "po-source-conflict" ? { p: /24 horas/.test(s.a + s.b) && /72 horas/.test(s.a + s.b) ? 0.05 : 0.9 } : id === "po-source-settled" ? (settled ? { p: 0.9, quote: "vale 24 horas, decidido por operaciones" } : { p: 0.1, quote: "" }) : { p: 0.9, quote: "Los clientes del taller piden turno por teléfono" });
    const no = await src(TICKET, yes(false)); expect(no.total).toBe(10); expect(no.ready).toBe(false); expect(S.render(no)).toContain("it contradicts itself");
    const unsure = (s: any, id: string) => (id === "po-source-settled" ? { p: 0.6, quote: "La agenda del cliente conserva el turno sin confirmar" } : yes(false)(s, id)); expect((await src(TICKET, unsure)).ready).toBe(false);   // a repetition half-read as a decision
    const ok = await src(`${TICKET}\n## Respuestas\n\nEl turno sin confirmar: vale 24 horas, decidido por operaciones.\n`, yes(true)); expect(ok.ready).toBe(true); expect(ok.conflicts).toEqual([]);
  });
  test("what was found stays found while its words are in the text, whatever is added; removed words are asked again", async () => {
    const root = mkdtempSync(join(tmpdir(), "po-kept-")); try {
      const first = await src(TICKET, (s: any, id: string) => (id !== "po-spec-stated" ? { p: 0.9 } : /goes wrong/.test(s.fact) ? { p: 0.9, quote: "el 30% cuelga antes de ser atendido" } : { p: 0.1 }), { root });
      const flips = (_: any, id: string) => (id !== "po-spec-stated" ? { p: 0.9 } : { p: 0.1 });
      const more = await src(`${TICKET}\nOtra respuesta: por definir.\n`, flips, { root }); expect(more.sections[0].completeness).toBe(first.sections[0].completeness); expect(more.total).toBe(first.total);
      expect((await src(TICKET.replace("el 30% cuelga antes de ser atendido", "esperan"), flips, { root })).sections[0].completeness).toBe(0);
    } finally { rmSync(root, { recursive: true, force: true }); }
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
