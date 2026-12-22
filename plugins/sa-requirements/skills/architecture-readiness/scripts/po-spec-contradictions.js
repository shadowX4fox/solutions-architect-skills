#!/usr/bin/env bun
// po-spec-contradictions.js — two statements of one request that cannot both hold, before a spec is drafted from it (11.12.0).
//
// A spec's contradictions are the coherence gate's (po-spec-coherence.js). A source — a ticket, an email, the answers added
// to it — has no sections to compare, so code finds the pairs that speak of the same thing (the rarer the words they share,
// the closer; different figures first) and the judge says whether both can hold. A pair that cannot blocks Ready until
// the text itself settles it: the Product Owner's answer added to the source picks one or replaces both, and the words that do so
// are quoted and looked for. Run by po-spec-score.js on a source; required by it, no command of its own.
'use strict';
const CK = require('./po-spec-checkability.js');
const COLLIDE = 0.2, HI = 0.6, FIRM = 0.75, PAIRS = 40;
const CONFLICT = {
  id: 'po-source-conflict', type: 'noul', hi: HI, question: 'Can `item.a` and `item.b`, two statements of the same request, both hold as written?',
  criteria: { true: 'One product can meet both exactly as written: they speak of different things, one details the other, or they agree.', false: 'Meeting one breaks the other as written: they give different values, results or rules for the same thing.' },
};
const SETTLED = {
  id: 'po-source-settled', type: 'noul', hi: FIRM, lo: 0.4, evidence: true, question: 'Does `item.text` say which of `item.a` and `item.b` holds, or what replaces both?',
  criteria: { true: 'An answer, a correction or a decision written there, made about this very difference, picks one of them or replaces both; or a written rule says when each applies.', false: 'Both simply stand. A third statement that repeats, details or agrees with one of them does not settle it: the other still says otherwise. Nor does a text that only asks the question, proposes an answer or leaves it open.' },
};
const flat = (x) => String(x).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const stems = (t) => new Set((flat(t).match(/\p{L}{5,}/gu) || []).map((w) => w.slice(0, 6)));
const figures = (t) => [...new Set(String(t).match(/\d+(?:[.,]\d+)*/g) || [])].sort().join(' ');
/** The pairs of statements about the same thing, closest first. */
function pairsOf(text, max = PAIRS) {
  const seen = new Set(), st = [];
  for (const s of CK.statementsOf(text.split('\n'), 0, null)) for (const t of s.text.split(/(?<=[.!?])\s+(?=[\p{Lu}¿¡])/u)) {
    const k = flat(t).replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); if (k.split(' ').length < 4 || seen.has(k) || /\?$/.test(t.trim())) continue;
    seen.add(k); st.push({ text: t.trim(), line: s.line, stems: stems(t), figures: figures(t) });
  }
  const df = new Map(); for (const s of st) for (const w of s.stems) df.set(w, (df.get(w) || 0) + 1);
  const idf = (w) => Math.log((st.length + 1) / df.get(w)), weight = (set) => [...set].reduce((n, w) => n + idf(w), 0), out = [];
  st.forEach((a, i) => st.slice(i + 1).forEach((b) => {
    const shared = [...a.stems].filter((w) => b.stems.has(w)); if (shared.length < 2) return;
    const near = weight(shared) / Math.max(0.001, Math.min(weight(a.stems), weight(b.stems))), clash = !!(a.figures && b.figures && a.figures !== b.figures);
    if (near >= (clash ? 0.2 : 0.4)) out.push({ a, b, rank: near + (clash ? 0.5 : 0) });
  }));
  return out.sort((x, y) => y.rank - x.rank).slice(0, max).map(({ a, b }) => ({ a: { text: a.text, line: a.line }, b: { text: b.text, line: b.line } }));
}
module.exports = { pairsOf, CONFLICT, SETTLED, COLLIDE, HI, FIRM };
