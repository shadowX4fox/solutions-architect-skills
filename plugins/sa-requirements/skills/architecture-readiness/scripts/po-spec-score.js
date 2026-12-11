#!/usr/bin/env bun
// po-spec-score.js — the readiness score of a Product Owner Specification, by code: the same text, the same score.
//
//   bun po-spec-score.js <PRODUCT_OWNER_SPEC.md | source file> [--source] [--judge agent|typesafe|clef] [--sa-skills <dir>] [--json]
//
// The rubric is PO_SPEC_SCORING_GUIDE.md's: eight weighted sections, each criterion worth a share of its section. A
// criterion is a short list of facts with their points, and a fact is either there or not (11.11.0):
//   by code    what can be counted — use cases and their parts, user stories and theirs
//   judged     one question per fact over the section's own text. A yes comes with the words that show it, and code looks
//              for those words in the text: a quote that is not there is asked once more, and then it is worth nothing
// What the text does not state is worth 0 and is listed with its points and the question that gets it. There is no
// "partially": scored by a model over the whole rubric, one frozen spec moved 3.3–3.5 in six runs and another 3.5–3.7.
//
// A file without the template's sections (an email, a ticket) is a source: every fact is asked of the whole file, and
// nothing is multiplied. A spec's sections are then multiplied by the checkability rule, and its Ready cap applied
// (po-spec-checkability.js, run here on the same answers). Ready also needs the coherence gate, which this does not run.
// Judge answers are kept per item: an edited section is asked again, the others keep their answer.
// Exit: 0 scored · 10 a judge worksheet waits (nothing is scored until it is answered) · 2 usage.
'use strict';
const fs = require('fs');
const path = require('path');
const CK = require('./po-spec-checkability.js');
const { parseSpec } = require('../../../scripts/shared/po-spec.js');

const HI = 0.6, READY = 7.5, CHUNK = 24000;
const f = (points, fact, ask) => ({ points, fact, ask });
// anchor · weight · criteria { name, facts }. The points of a section add up to 100.
const RUBRIC = [
  { n: 1, anchor: 'Business Context', en: 'Business Context', es: 'Contexto de Negocio', weight: 1.0, criteria: [
    { name: 'Problem Statement', facts: [f(20, 'the business problem: what goes wrong or is missing today', 'What goes wrong today, in one or two sentences?'), f(20, 'what the problem costs or whom it affects, with a figure or a named group', 'What does the problem cost today, and who pays for it?')] },
    { name: 'Market Context', facts: [f(15, 'the trend, demand, regulation or event outside the project that makes it matter now', 'Why now: what changed in the market, the customers or the rules?'), f(15, 'what competitors, alternatives or comparable organizations offer', 'What do competitors offer, or what do users do instead today?')] },
    { name: 'Strategic Alignment', facts: [f(30, 'the goal, plan or strategy of the organization this initiative serves', 'Which goal or plan of the company does this serve?')] }] },
  { n: 2, anchor: 'Stakeholders and Users', en: 'Stakeholders & Users', es: 'Interesados y Usuarios', weight: 0.5, criteria: [
    { name: 'Stakeholder Identification', facts: [f(15, 'at least two stakeholders, each by role, area or name', 'Who has a say in this, by role?'), f(15, 'what a stakeholder decides, approves, owns or is interested in', 'What does each of them decide or approve?')] },
    { name: 'User Personas', facts: [f(20, 'at least two different kinds of user who will use the product', 'Which kinds of user will use it?'), f(15, 'what a kind of user wants to achieve', 'What does each kind of user want to get done?'), f(15, 'what is hard or frustrating for a kind of user today', 'What frustrates each kind of user today?')] },
    { name: 'Impact Analysis', facts: [f(20, 'how the change will affect a group of people: what they gain, lose or must do differently', 'What changes for each group, for better and for worse?')] }] },
  { n: 3, anchor: 'Business Objectives', en: 'Business Objectives', es: 'Objetivos de Negocio', weight: 1.5, criteria: [
    { name: 'Measurable Goals', facts: [f(15, 'a business goal with the number, level or state that means it is reached', 'What number says the goal is reached?'), f(15, 'the date, quarter or period by which a business goal must be reached', 'By when must each goal be reached?')] },
    { name: 'Success Criteria', facts: [f(15, 'what must be achieved for the initiative to count as a success', 'What has to be true to call this a success?'), f(10, 'which of the things to achieve are indispensable and which are only desirable', 'Which of those are indispensable, and which can wait?')] },
    { name: 'ROI Expectations', facts: [f(10, 'the amount to be invested in the initiative', 'How much will be invested?'), f(10, 'the saving, income or benefit expected, with its amount', 'What saving or income is expected, with its amount?'), f(5, 'when the investment is recovered, or its return', 'When is the investment recovered?')] },
    { name: 'Timeline & Milestones', facts: [f(10, 'when the product is to be launched: a date, a month, a quarter or an event it must precede', 'When is the launch?'), f(10, 'an intermediate phase or milestone with its date or period', 'Which milestones come before and after, and when?')] }] },
  { n: 4, anchor: 'Use Cases', en: 'Use Cases', es: 'Casos de Uso', weight: 2.5, byCode: 'useCases', criteria: [
    { name: 'Use Cases Defined', facts: [f(20, 'something a person or system does with the product, from start to result', 'What does a user do with it, from the event that starts it to the result?')] },
    { name: 'Use Case Structure', facts: [f(10, 'who does it, by role', 'Who does it, by role?'), f(10, 'the steps, in order', 'What are the steps, in order?'), f(10, 'how it is verified that it worked: an acceptance condition or a measure', 'How do you check that it worked?')] },
    { name: 'Alternative Flows & Edge Cases', facts: [f(25, 'what happens when something does not go as planned: a refusal, an error, an exception', 'What happens when a step fails or is refused?')] },
    { name: 'Business Perspective', facts: [f(25, 'what the product must do for the business in terms a business person uses, without choosing how it is built', 'What does the business need from it, leaving the technology aside?')] }] },
  { n: 5, anchor: 'User Stories', en: 'User Stories', es: 'Historias de Usuario', weight: 0.5, byCode: 'stories', criteria: [
    { name: 'Stories Defined', facts: [f(30, 'what a kind of user wants to be able to do', 'What does each kind of user want to be able to do?')] },
    { name: 'Story Format', facts: [f(30, 'a need written with who has it, what they want and what for', 'For each need: who, what and what for?')] },
    { name: 'Acceptance Criteria', facts: [f(30, 'the conditions under which a need is accepted as met', 'When is each story accepted as done?')] },
    { name: 'Prioritization', facts: [f(10, 'which needs come first', 'Which stories come first?')] }] },
  { n: 6, anchor: 'User Experience Requirements', en: 'User Experience Requirements', es: 'Requisitos de Experiencia de Usuario', weight: 1.0, criteria: [
    { name: 'Performance Expectations', facts: [f(30, 'how fast something must be for the user, with a number', 'How long may a user wait, in seconds?')] },
    { name: 'Usability Requirements', facts: [f(15, 'what makes the product easy to use or learn, as something that can be checked', 'What must a first-time user be able to do without help?'), f(10, 'what the user sees when there is an error', 'What does the user see when something fails?')] },
    { name: 'Accessibility Requirements', facts: [f(25, 'an accessibility standard or need the product must meet, or that none applies', 'Which accessibility standard or needs apply, if any?')] },
    { name: 'Cross-Platform Consistency', facts: [f(20, 'the devices, systems, browsers or channels the product must work on', 'On which devices, browsers or channels must it work?')] }] },
  { n: 7, anchor: 'Business Constraints', en: 'Business Constraints', es: 'Restricciones de Negocio', weight: 2.0, criteria: [
    { name: 'Budget Constraints', facts: [f(15, 'the total budget, or its limit, as an amount', 'What is the budget?'), f(10, 'how the budget is divided, or the running cost, as an amount', 'How is it divided, and what may it cost to run per month?')] },
    { name: 'Timeline Constraints', facts: [f(10, 'a date that cannot move, or that there is none', 'Which date cannot move, and why?'), f(10, 'what can be left for later and what cannot, or a period in which nothing may change', 'What can slip to a later phase, and what cannot?')] },
    { name: 'Regulatory & Compliance', facts: [f(15, 'a law, regulation, standard or internal policy that applies, by name, or that none applies', 'Which laws, standards or internal policies apply, by name?'), f(10, 'a rule on how data or records are kept, protected, shared or audited', 'What rules apply to the data: how long it is kept, who sees it, what is audited?')] },
    { name: 'Integration Constraints', facts: [f(10, 'an existing system or provider the product must work with, told apart by its name or by whose it is, or that there is none', 'Which existing systems must it work with, by name?'), f(5, 'a limit or dependency of an existing system or provider', 'What limits do those systems have, or what must be ready before launch?')] },
    { name: 'Operational Constraints', facts: [f(8, 'the hours or level of support or availability the product needs', 'In which hours must it work and be supported?'), f(7, 'the people, team or training available or needed to run it', 'Who will run it, and what do they need?')] }] },
  { n: 8, anchor: 'Success Metrics and KPIs', en: 'Success Metrics & KPIs', es: 'Métricas de Éxito y KPIs', weight: 1.0, criteria: [
    { name: 'Business KPIs', facts: [f(12, 'a business measure with the value to reach', 'Which measure shows the business result, and what value must it reach?'), f(10, 'the value of a measure today', 'What is the value of each measure today?'), f(8, 'when a measure must reach its value', 'When must each measure reach its value?')] },
    { name: 'User Experience Metrics', facts: [f(25, 'a measure of the users\' experience with the value to reach: completion, errors, time, satisfaction', 'How will you measure the users\' experience, and what value is good?')] },
    { name: 'Adoption Metrics', facts: [f(20, 'how many people or what share must use the product, as a number', 'How many users, or what share of them, must be using it, and by when?')] },
    { name: 'Measurement Approach', facts: [f(13, 'where the data of a measure comes from or how it is obtained', 'Where does the data of each measure come from?'), f(12, 'how often a measure is reported or reviewed, or who reviews it', 'How often are the measures reviewed, and by whom?')] }] },
];
const SPEC = {
  id: 'po-spec-stated', type: 'noul', hi: HI, lo: 0.4, evidence: true,
  question: 'Does `item.text` state `item.fact`, about this product or initiative?',
  criteria: {
    true: 'A reader finds it written there, in the document\'s own words, whatever heading it is under. Once is enough; it need not be complete, elegant or well placed.',
    false: 'It is not written there: only a heading or a label announces it, the text says it is still to be defined, it speaks of something else, or it would have to be inferred or supplied from general knowledge.',
  },
};
const norm = (x) => String(x).replace(/[*_`]+/g, '').toLowerCase().replace(/[^\p{L}\p{N}%]+/gu, ' ').trim();
/** Are the words of `quote` in `text`, in order and unbroken? Case, punctuation and emphasis marks do not count. */
const quoted = (quote, text) => { const q = norm(quote); return q.length > 0 && ` ${norm(text)} `.includes(` ${q} `); };
// comments, rules, checkbox marks and the template's unfilled brackets are not the document's words
const clean = (t) => String(t).replace(/<!--[\s\S]*?-->/g, '').split('\n').filter((l) => !/^\s*-{3,}\s*$/.test(l)).join('\n').replace(/\[[ xX]\]/g, '').replace(/\[[^\][\n]*\](?!\()/g, '').replace(/\n{3,}/g, '\n\n').trim();
/** Text in pieces a judge reads whole, cut between paragraphs. */
function chunks(text, max = CHUNK) {
  if (Buffer.byteLength(text) <= max) return [text];
  const out = []; let cur = '';
  for (const p of text.split(/\n(?=\n|#)/)) { if (cur && Buffer.byteLength(cur) + Buffer.byteLength(p) > max) { out.push(cur); cur = ''; } cur += (cur ? '\n' : '') + p; }
  if (cur) out.push(cur); return out;
}
const filled = (x) => (x || []).some((l) => clean(l).replace(/^(?:[-*+]|\d+[.)])\s*/, '').replace(/[\s:*-]+/g, ''));
const share = (n, of) => (of ? n / of : 0);

/** Section 4 by code: how many use cases carry each part. Only whether one prescribes how to build it is the judge's (checkability's question). */
function useCasePoints(body, suggestions) {
  const ucs = parseSpec(body).useCases, n = ucs.length, has = (...k) => ucs.filter((u) => k.some((x) => filled(u.fields[x])));
  const lack = (list) => ucs.filter((u) => !list.includes(u)).map((u) => u.id), part = (points, list, what) => ({ points, got: points * share(list.length, n), evidence: `${list.length} of ${n} use case(s)`, missing: lack(list).length ? `${what} — ${lack(list).join(', ')}` : null });
  const how = new Set((suggestions || []).map((s) => s.use_case).filter(Boolean)), clean4 = ucs.filter((u) => !how.has(u.id));
  return [[{ points: 20, got: n ? 20 : 0, evidence: `${n} use case(s)`, missing: n ? null : 'no use case (heading `### UC-01: …`)' }],
    [part(10, has('actor'), 'the actor'), part(10, has('primaryFlow'), 'the steps'), part(10, has('acceptanceCriteria', 'successMetrics'), 'acceptance criteria or a success metric')],
    [part(25, has('alternativeFlows', 'edgeCases'), 'an alternative flow or edge case')],
    [part(25, clean4, 'the need, instead of how it is built')]];
}
/** Section 5 by code: the stories (a heading or an "As a …" line each) and how many have the format, the criteria and the priority. */
function storyPoints(body) {
  const lines = clean(body).split('\n'), starts = [];
  const asA = /^\W*(?:as an? |como (?!se\b))/i, head = /^#{3,6}\s+.*\b(?:story|historia|US)\b[- ]*\d+/i;
  lines.forEach((l, i) => { if (head.test(l)) starts.push(i); });
  if (!starts.length) lines.forEach((l, i) => { if (asA.test(l)) starts.push(i); });
  const st = starts.map((s, i) => ({ id: `story ${i + 1}`, t: lines.slice(s, starts[i + 1] ?? lines.length).join('\n') })), n = st.length;
  const part = (points, re, what) => { const ok = st.filter((x) => re.every((r) => r.test(x.t))), no = st.filter((x) => !ok.includes(x)); return { points, got: points * share(ok.length, n), evidence: `${ok.length} of ${n} stories`, missing: no.length ? `${what} — ${no.map((x) => x.id).join(', ')}` : n ? null : what }; };
  return [[{ points: 30, got: n ? 30 : 0, evidence: `${n} stories`, missing: n ? null : 'no user story ("As a …, I want …, so that …")' }],
    [part(30, [/(?:^|\W)(?:as an? |como )/im, /\bI (?:want|need)\b|\b(?:quiero|necesito)\b/i, /\bso that\b|\bin order to\b|\b(?:para(?: que)?|de modo que)\b/i], 'who, what and what for')],
    [part(30, [/acceptance criteria|criterios? de aceptaci[óo]n|\bgiven\b[\s\S]*\bthen\b|\bdado\b[\s\S]*\bentonces\b/i], 'acceptance criteria')],
    [part(10, [/\b(?:must|should|could|won['’]?t)(?: have)?\b|\b(?:priority|prioridad)\b/i], 'a priority')]];
}

async function score(file, opts = {}) {
  const raw = fs.readFileSync(file, 'utf8').replace(/\r\n?/g, '\n'), lines = raw.split('\n');
  const found = RUBRIC.map((s) => { const r = CK.sectionLines(lines, s); return r ? lines.slice(r.start, r.end).join('\n') : null; });
  const mode = opts.source || found.filter(Boolean).length < 3 ? 'source' : 'spec';
  const SA = opts.saSkills !== undefined ? opts.saSkills : CK.saSkillsDir();
  const J = opts.judge || (SA ? require(path.join(SA, 'scripts', 'judge.js')) : null);
  const judge = { engine: J ? opts.engine || J.engineInForce() : 'none', pending: [], dispatch: null, note: J ? null : 'no judge — it ships in sa-skills; pass --sa-skills <dir> or set SA_SKILLS_DIR' };
  const base = { root: opts.root || path.dirname(path.resolve(file)), cache: opts.cache, fetch: opts.fetch, apiKey: opts.apiKey };
  const check = mode === 'spec' ? await (opts.checkability || CK.check)(file, opts) : null;
  if (check && check.judge && check.judge.pending) { judge.pending.push(...String(check.judge.pending).split(' and ')); judge.dispatch = check.judge.dispatch; }
  const ask = async (items) => {
    if (!items.length || !J) return {};
    try { const r = await J.judge(SPEC, items, { ...base, engine: judge.engine }); judge.engine = r.engine || judge.engine;
      const p = r.pendingFiles || (r.pending ? [r.pending] : []); if (p.length) { judge.pending.push(...p); judge.dispatch = r.dispatch || judge.dispatch; } return r.answers || {}; }
    catch (e) { if (e.name !== 'JudgeError') throw e; judge.note = e.message; return {}; }
  };
  const whole = clean(raw), items = [];
  const sections = RUBRIC.map((s, i) => {
    const text = mode === 'source' ? whole : found[i] == null ? '' : clean(found[i].split('\n').slice(1).join('\n'));
    const coded = mode === 'spec' && s.byCode ? (s.byCode === 'useCases' ? useCasePoints(found[i] || '', check && check.suggestions) : storyPoints(found[i] || '')) : null;
    const criteria = s.criteria.map((c, k) => ({ name: c.name, facts: c.facts.map((x, j) => {
      if (coded) { const v = coded[k][j] || coded[k][0]; return { ...x, got: v.got, by: 'code', evidence: v.evidence, missing: v.missing }; }
      const fact = { ...x, got: 0, by: 'code', evidence: null, missing: x.fact }; if (!text) return fact;
      fact.ids = chunks(text).map((t, q) => { const id = `F${s.n}.${k + 1}.${j + 1}${q ? `.${q + 1}` : ''}`; items.push({ id, state: { fact: x.fact, text: t } }); return { id, text: t }; });
      return fact;
    }) }));
    return { ...s, present: mode === 'source' || found[i] != null, criteria };
  });
  const first = await ask(items), bad = (id, text, set) => { const a = set[id]; return a && a.p >= HI && a.quote !== undefined && !quoted(a.quote, text); };
  const again = items.filter((it) => bad(it.id, it.state.text, first)).map((it) => ({ id: it.id, state: { ...it.state, note: `Read before as yes with the words "${first[it.id].quote}", which are not in the text. Answer again: copy the words exactly, or answer no.` } }));
  const second = await ask(again), open = [], unverified = [];
  for (const s of sections) for (const c of s.criteria) for (const x of c.facts) {
    if (!x.ids) continue;
    const reads = x.ids.map(({ id, text }) => { const redo = again.some((a) => a.id === id), a = redo ? second[id] : first[id]; return { id, text, a, set: redo ? second : first }; });
    const yes = reads.find((r) => r.a && r.a.p >= HI && !bad(r.id, r.text, r.set));
    if (yes) { x.got = x.points; x.by = yes.a.by; x.evidence = yes.a.quote || null; x.missing = null; }
    else if (reads.some((r) => !r.a)) open.push(`${s.anchor} › ${c.name}`);
    else { x.by = reads[0].a.by; const b = reads.find((r) => bad(r.id, r.text, r.set)); if (b) { unverified.push({ section: s.anchor, fact: x.fact, quote: b.a.quote }); } }
    delete x.ids;
  }
  const mult = (a) => { const m = check && (check.sections || []).find((y) => y.section === a); return m ? m.multiplier : 1; };
  for (const s of sections) {
    for (const c of s.criteria) { c.points = c.facts.reduce((n, x) => n + x.points, 0); c.got = +c.facts.reduce((n, x) => n + x.got, 0).toFixed(1); }
    s.completeness = Math.round(s.criteria.reduce((n, c) => n + c.got, 0)); s.multiplier = mult(s.anchor); s.score = +(s.weight * (s.completeness / 100) * s.multiplier).toFixed(3); delete s.byCode;
  }
  const raw10 = sections.reduce((n, s) => n + s.score, 0), cap = check && check.ready_cap ? check.ready_cap : null;
  // a fact the judge left out of two worksheets has nothing waiting: it is worth 0 and named, so the score is never stuck
  const unread = J && !judge.note && !judge.pending.length ? open.splice(0) : [];
  const undecided = open.length || (check && check.undecided && check.undecided.length) ? true : false;
  const total = +(cap ? Math.min(raw10, cap) : raw10).toFixed(2);
  return { spec: file, mode, status: undecided ? 'PENDING' : 'SCORED', total: undecided ? null : total, before_cap: +raw10.toFixed(2), cap, capped_by: check ? check.capped_by || [] : [], ready: !undecided && total >= READY, sections, open: [...new Set(open)], unread: [...new Set(unread)], unverified, judge: { ...judge, pending: [...new Set(judge.pending)] },
    gaps: sections.flatMap((s) => s.criteria.flatMap((c) => c.facts.filter((x) => x.got < x.points - 0.05).map((x) => ({ section: s.anchor, criterion: c.name, worth: +(s.weight * (x.points - x.got) / 100).toFixed(2), missing: x.missing || x.fact, ask: x.ask })))).sort((a, b) => b.worth - a.worth) };
}

const rating = (t) => (t >= 9 ? 'Excellent' : t >= 7.5 ? 'Good' : t >= 6 ? 'Adequate' : t >= 4 ? 'Needs Work' : 'Incomplete');
function render(r) {
  const out = [];
  if (r.status === 'PENDING') {
    out.push(`SCORE: PENDING — no score until every fact is read${r.judge.note ? ` · ${r.judge.note}` : ''}`);
    for (const p of r.judge.pending) out.push(`  pending: dispatch ${r.judge.dispatch || 'the worksheet-judge subagent'} with ${p}, then run again`);
    return out.join('\n');
  }
  out.push(`SCORE: ${r.total}/10 · ${rating(r.total)}${r.cap && r.before_cap > r.cap ? ` · ${r.before_cap} before the Ready cap ${r.cap} (${r.capped_by.join(', ')})` : ''} · ${r.mode === 'source' ? 'read as a source, not a spec' : r.ready ? 'at or over 7.5 — Ready also needs the coherence gate' : 'under 7.5 — not ready'} · judge ${r.judge.engine}`, '',
    '| Section | Weight | Completeness | × | Score |', '|---|---|---|---|---|');
  for (const s of r.sections) out.push(`| ${s.n}. ${s.en} | ${s.weight} | ${s.completeness}%${s.present ? '' : ' (no section)'} | ${s.multiplier} | ${s.score.toFixed(2)} |`);
  out.push('', 'Stated, with the words that say it:');
  for (const s of r.sections) for (const c of s.criteria) { const ok = c.facts.filter((x) => x.got > 0); if (ok.length) out.push(`  ✓ ${s.n} ${c.name} ${c.got}/${c.points} — ${ok.map((x) => (x.by === 'code' ? x.evidence : x.evidence ? `"${x.evidence}"` : `${x.fact} (${x.by}, no quote)`)).join(' · ')}`); }
  if (r.gaps.length) { out.push('', 'Not stated — worth 0 — by what each would add:'); for (const g of r.gaps) out.push(`  ✗ +${g.worth.toFixed(2)} ${g.section} › ${g.criterion}: ${g.missing} → ${g.ask}`); }
  if (r.unread.length) out.push(`  ! the judge left these without an answer, counted 0: ${r.unread.join('; ')}`);
  for (const u of r.unverified) out.push(`  ! ${u.section}: the judge quoted "${u.quote}", which is not in the text — not counted (${u.fact})`);
  return out.join('\n');
}

module.exports = { score, render, RUBRIC, SPEC, READY, quoted, norm, clean, chunks, rating };

if (require.main === module) {
  const args = process.argv.slice(2), opt = (x) => { const i = args.indexOf(x); return i >= 0 ? args[i + 1] : undefined; };
  const file = args.find((a, i) => !a.startsWith('--') && !['--judge', '--sa-skills'].includes(args[i - 1]));
  if (!file || !fs.existsSync(file)) { console.error(`usage: po-spec-score.js <PRODUCT_OWNER_SPEC.md | source file> [--source] [--judge agent|typesafe|clef] [--sa-skills <dir>] [--json]${file ? ` — not found: ${file}` : ''}`); process.exit(2); }
  score(file, { engine: opt('--judge'), source: args.includes('--source') }).then((r) => { console.log(args.includes('--json') ? JSON.stringify(r, null, 1) : render(r)); process.exit(r.status === 'PENDING' ? 10 : 0); }).catch((e) => { console.error(e.message); process.exit(2); });
}
