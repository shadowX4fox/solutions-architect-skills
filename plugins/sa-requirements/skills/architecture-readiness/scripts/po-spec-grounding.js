#!/usr/bin/env bun
// po-spec-grounding.js — nothing enters a PO Spec that nobody said (11.11.0).
//
//   bun po-spec-grounding.js <PRODUCT_OWNER_SPEC.md> --source <file> [--source <file> …] [--judge …] [--sa-skills <dir>] [--json]
//
// The draft is held to what it was written from: the ticket or email of an intake, the confirmed Discovery Summary and the
// Product Owner's answers, or the spec before a change. Every statement of the draft's eight sections and its Planning is read:
//   by code   a statement whose words are in a source passes. A figure, a date or a name (an acronym, a product, a
//             standard) that no source carries is a finding — whatever else the statement says.
//   judged    the rest, one question each: does a source say this, adding nothing? A yes quotes the source, and code
//             looks for the words there.
// A finding is removed from the spec or asked to the Product Owner and recorded in Open Questions; it is never kept with a
// "default" mark. The Appendix (open questions, aspirations, suggestions) is not read.
// Exit: 0 everything comes from a source · 1 findings · 10 a judge worksheet waits · 2 usage.
'use strict';
const fs = require('fs');
const path = require('path');
const CK = require('./po-spec-checkability.js');
const { RUBRIC, quoted, norm, clean, chunks } = require('./po-spec-score.js');

const HI = 0.6, LO = 0.4;
const SPEC = {
  id: 'po-spec-grounded', type: 'noul', hi: HI, lo: LO, evidence: true,
  question: 'Does `item.text` (what the Product Owner said or wrote) say what `item.statement` (a line of the specification drafted from it) says?',
  criteria: {
    true: 'The source says the same: the line rewords, orders, translates or summarizes it, or follows from it with nothing added.',
    false: 'The line adds something the source does not say: a rule, a step, a benefit, a reason, a scope, a person, a preference, an example — however reasonable it is.',
  },
};
const FIGURE = /\d+(?:[.,:]\d+)*/g, NAME = /\b(?:[A-Z][A-Z0-9]{1,}(?:[-/][A-Z0-9]+)*|[A-Z]+[a-z]+[A-Z]\w*)\b/g;
// the document's own ids and the words every spec uses are nobody's facts
const OURS = /^(?:UC|CU|US|HU|OBJ|KPI|KPIS|ROI|PO|NPS|CSAT|ID|IDS|URL|PDF|SMS|FAQ|MVP|SLA|SLAS|P\d+|Q[1-4]|H[12]|AND|OR|NOT|IF)$/;
const num = (x) => x.replace(/^0+(?=\d)/, '').replace(/[.,](?=\d{3}(?!\d))/g, '').replace(',', '.');
function figuresOf(text) {
  const t = String(text).replace(/\b(?:UC|CU|US|HU|OBJ|KPI|IS|AC|M|O)-?\d+\b/gi, ' ').replace(/^\s*(?:goal|kpi|metric|story|journey|phase|use case|objetivo|m[ée]trica|historia|fase|caso de uso)\s+\d+\b/gim, ' ');
  return [...new Set((t.match(FIGURE) || []).map(num))];
}
const NUMBER_WORD = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, uno: 1, una: 1, un: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, doce: 12 };
const namesOf = (text) => [...new Set((String(text).match(NAME) || []).filter((n) => !OURS.test(n)))];

function statements(text) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n'), out = [];
  for (const s of [...RUBRIC, CK.PLANNING_SECTION]) { const r = CK.sectionLines(lines, s); if (!r) continue;
    for (const x of CK.statementsOf(lines.slice(r.start + 1, r.end), r.start + 1, [CK.NOT_REQUIREMENTS])) { const t = clean(x.text).replace(/\s+/g, ' ').trim(); if (norm(t).split(' ').length >= 2 && !/^[^:]{2,40}:\s*$/.test(t)) out.push({ section: s.anchor, line: x.line, text: t }); } }
  return out.map((x, i) => ({ id: `g${i + 1}`, ...x }));
}
async function check(specPath, sources, opts = {}) {
  const src = sources.map((f) => ({ file: f, text: clean(fs.readFileSync(f, 'utf8').replace(/\r\n?/g, '\n')) })), all = src.map((s) => s.text).join('\n\n');
  const st = statements(fs.readFileSync(specPath, 'utf8')), findings = [], ask = [];
  const said = new Set([...figuresOf(all), ...(all.match(FIGURE) || []).map(num), ...norm(all).split(' ').filter((w) => w in NUMBER_WORD).map((w) => String(NUMBER_WORD[w]))]), lower = ` ${norm(all)} `;
  for (const s of st) {
    if (quoted(s.text, all)) continue;
    const alien = [...figuresOf(s.text).filter((x) => !said.has(x)), ...namesOf(s.text).filter((x) => !lower.includes(` ${norm(x)} `))];
    if (alien.length) findings.push({ ...s, test: 'not-in-source', what: alien.join(', '), by: 'code' }); else ask.push(s);
  }
  const SA = opts.saSkills !== undefined ? opts.saSkills : CK.saSkillsDir(), J = opts.judge || (SA ? require(path.join(SA, 'scripts', 'judge.js')) : null);
  const judge = { engine: J ? opts.engine || J.engineInForce() : 'none', pending: [], dispatch: null, note: J ? null : 'no judge — it ships in sa-skills; pass --sa-skills <dir>' };
  const parts = chunks(all), items = ask.flatMap((s) => parts.map((t, q) => ({ id: q ? `${s.id}.${q + 1}` : s.id, state: { statement: s.text, text: t } })));
  let answers = {};
  if (J && items.length) { try { const r = await J.judge(SPEC, items, { engine: judge.engine, root: opts.root || path.dirname(path.resolve(specPath)), cache: opts.cache, fetch: opts.fetch, apiKey: opts.apiKey }); answers = r.answers || {}; judge.engine = r.engine || judge.engine; judge.pending = r.pendingFiles || (r.pending ? [r.pending] : []); judge.dispatch = r.dispatch; } catch (e) { if (e.name !== 'JudgeError') throw e; judge.note = e.message; } }
  const undecided = [], unsure = [];
  for (const s of ask) {
    const got = parts.map((t, q) => { const a = answers[q ? `${s.id}.${q + 1}` : s.id]; return a && { ...a, ok: a.p >= HI && (a.quote === undefined || quoted(a.quote, t)) }; });
    if (got.some((a) => a && a.ok)) continue;
    if (got.some((a) => !a)) { undecided.push(s); continue; }
    if (got.some((a) => a.p >= HI)) { unsure.push({ ...s, why: `said to come from "${got.find((a) => a.p >= HI).quote}", which is not in a source` }); continue; }
    if (got.some((a) => a.p > LO)) { unsure.push({ ...s, why: 'the judge is not sure a source says it' }); continue; }
    findings.push({ ...s, test: 'not-said', what: null, by: got[0].by });
  }
  findings.sort((a, b) => a.line - b.line);
  return { spec: specPath, sources, statements: st.length, findings, unsure, undecided, judge, status: findings.length ? 'FAIL' : undecided.length ? 'PENDING' : 'PASS' };
}
function render(r) {
  const out = [`GROUNDING: ${r.status} · ${r.statements} statement(s) against ${r.sources.length} source(s) · ${r.findings.length} nobody said · ${r.unsure.length} to confirm · ${r.undecided.length} undecided · judge ${r.judge.engine}`];
  for (const f of r.findings) out.push(`  ✗ line ${f.line} (${f.section}) · ${f.what ? `${f.what} is in no source` : 'no source says it'} — "${f.text.slice(0, 160)}" → remove it, or ask the Product Owner and record the answer`);
  for (const u of r.unsure) out.push(`  ? line ${u.line} (${u.section}) · ${u.why} — "${u.text.slice(0, 160)}" → show it to the Product Owner`);
  for (const p of r.judge.pending) out.push(`  pending: dispatch ${r.judge.dispatch || 'the worksheet-judge subagent'} with ${p}, then run again`);
  if (r.undecided.length && !r.judge.pending.length) out.push(`  undecided: ${r.undecided.length} statement(s)${r.judge.note ? ` — ${r.judge.note}` : ''}`);
  return out.join('\n');
}
module.exports = { check, render, statements, figuresOf, namesOf, SPEC };

if (require.main === module) {
  const args = process.argv.slice(2), opt = (x) => { const i = args.indexOf(x); return i >= 0 ? args[i + 1] : undefined; }, sources = args.flatMap((a, i) => (args[i - 1] === '--source' ? [a] : []));
  const spec = args.find((a, i) => !a.startsWith('--') && !['--source', '--judge', '--sa-skills'].includes(args[i - 1]));
  const gone = [spec, ...sources].filter((x) => x && !fs.existsSync(x));
  if (!spec || !sources.length || gone.length) { console.error(`usage: po-spec-grounding.js <PRODUCT_OWNER_SPEC.md> --source <file> [--source <file> …] [--judge …] [--sa-skills <dir>] [--json]${gone.length ? ` — not found: ${gone.join(', ')}` : ''}`); process.exit(2); }
  check(spec, sources, { engine: opt('--judge') }).then((r) => { console.log(args.includes('--json') ? JSON.stringify(r, null, 1) : render(r)); process.exit(r.status === 'FAIL' ? (r.judge.pending.length ? 10 : 1) : r.status === 'PENDING' ? 10 : 0); }).catch((e) => { console.error(e.message); process.exit(2); });
}
