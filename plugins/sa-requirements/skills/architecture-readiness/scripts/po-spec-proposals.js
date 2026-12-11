#!/usr/bin/env bun
// po-spec-proposals.js — a change to an existing PO Spec is seen before it is approved, and what was seen is what is written (11.11.0).
//
//   bun po-spec-proposals.js show  <project-root> [--po-spec <file>] [--proposals <file>]
//   bun po-spec-proposals.js apply <project-root> <all | 1,3> [--po-spec <file>] [--proposals <file>]
//
// The session writes its proposals to .cache/sa-skills/po-spec-proposals.json:
//   [{ "id": 1, "section": "§ 8 KPI …", "current": "<verbatim from the spec>", "proposed": "<the new text>", "source": "…" }]
// A text to add carries `after` (a verbatim line of the spec it goes below) instead of `current`; `proposed: ""` deletes.
// `show` finds every `current` / `after` in the spec — exactly once, or it refuses — and prints both texts in full, as they
// are and as they would be. `apply` writes only what `show` printed: a proposal edited since, or never shown, is refused, and
// so is every one of them when the spec changed in between. Literal replacement, nothing else moves.
// Exit: 0 done · 1 a proposal cannot be shown or applied (nothing written) · 2 usage.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const sha = (x) => crypto.createHash('sha256').update(x).digest('hex').slice(0, 16);
const read = (f) => fs.readFileSync(f, 'utf8');
const lf = (x) => String(x).replace(/\r\n?/g, '\n');
const times = (hay, needle) => hay.split(needle).length - 1;
const keyOf = (p) => sha(JSON.stringify([p.current ?? null, p.after ?? null, p.proposed]));

function files(root, opts = {}) {
  const dir = path.join(path.resolve(root), '.cache', 'sa-skills');
  return { spec: opts.poSpec || path.join(path.resolve(root), 'PRODUCT_OWNER_SPEC.md'), list: opts.proposals || path.join(dir, 'po-spec-proposals.json'), shown: path.join(dir, 'po-spec-proposals.shown.json') };
}
function load(f) {
  if (!fs.existsSync(f.spec)) throw new Error(`PO Spec not found: ${f.spec}`);
  if (!fs.existsSync(f.list)) throw new Error(`no proposals: write them to ${f.list}`);
  const raw = JSON.parse(read(f.list)), list = (Array.isArray(raw) ? raw : raw.proposals || []).map((p, i) => ({ ...p, id: String(p.id ?? i + 1), proposed: p.proposed == null ? null : lf(p.proposed), current: p.current == null || p.current === '' ? null : lf(p.current), after: p.after ? lf(p.after) : null }));
  return { spec: lf(read(f.spec)), crlf: /\r\n/.test(read(f.spec)), list };
}
function problem(p, spec) {
  if (p.proposed === null) return 'no `proposed` text';
  if (!p.current && !p.after) return 'neither `current` (the text it replaces) nor `after` (the line it goes below)';
  const what = p.current || p.after, n = times(spec, what);
  if (!n) return `its ${p.current ? '`current`' : '`after`'} text is not in the spec word for word — copy it from the file`;
  if (n > 1) return `its ${p.current ? '`current`' : '`after`'} text appears ${n} times — take more of the surrounding text`;
  if (p.current === p.proposed) return 'it changes nothing';
  return null;
}
function show(root, opts = {}) {
  const f = files(root, opts), { spec, list } = load(f), rows = list.map((p) => ({ ...p, problem: problem(p, spec) })), ok = rows.filter((p) => !p.problem);
  fs.mkdirSync(path.dirname(f.shown), { recursive: true });
  fs.writeFileSync(f.shown, JSON.stringify({ spec: sha(spec), proposals: Object.fromEntries(ok.map((p) => [p.id, keyOf(p)])) }));
  return { rows, refused: rows.length - ok.length };
}
function apply(root, which, opts = {}) {
  const f = files(root, opts), { spec, crlf, list } = load(f), seen = fs.existsSync(f.shown) ? JSON.parse(read(f.shown)) : null;
  if (!seen) throw new Error('nothing was shown yet — run `show` and let the Product Owner read it');
  if (seen.spec !== sha(spec)) throw new Error('the spec changed since the proposals were shown — run `show` again');
  const ids = which === 'all' ? list.map((p) => p.id) : String(which).split(',').map((x) => x.trim()).filter(Boolean), refused = [], pick = [];
  for (const id of ids) { const p = list.find((x) => x.id === id);
    if (!p) refused.push(`${id}: no such proposal`); else if (!(id in seen.proposals)) refused.push(`${id}: never shown`); else if (seen.proposals[id] !== keyOf(p)) refused.push(`${id}: its text changed since it was shown`); else pick.push(p); }
  if (refused.length) return { applied: [], refused };
  let out = spec;
  for (const p of pick) {
    const bad = problem(p, out); if (bad) return { applied: [], refused: [`${p.id}: after the ones before it, ${bad}`] };
    if (p.current) { const at = out.indexOf(p.current); out = out.slice(0, at) + p.proposed + out.slice(at + p.current.length); }
    else { const at = out.indexOf(p.after) + p.after.length, eol = out.indexOf('\n', at), cut = eol < 0 ? out.length : eol; out = `${out.slice(0, cut)}\n${p.proposed}${out.slice(cut)}`; }
  }
  fs.writeFileSync(f.spec, crlf ? out.replace(/\n/g, '\r\n') : out); fs.rmSync(f.shown, { force: true });
  return { applied: pick.map((p) => p.id), refused };
}
const quote = (t) => t.split('\n').map((l) => `    ${l}`).join('\n');
function render(r) {
  const out = [];
  for (const p of r.rows) {
    out.push(`PROPOSAL ${p.id}${p.section ? ` · ${p.section}` : ''}${p.source ? ` · from: ${p.source}` : ''}`);
    if (p.problem) { out.push(`  ✗ cannot be shown: ${p.problem}`, ''); continue; }
    if (p.current) out.push('  now:', quote(p.current)); else out.push('  below:', quote(p.after));
    out.push(p.proposed ? `  ${p.current ? 'would be' : 'would be added'}:` : '  would be deleted', ...(p.proposed ? [quote(p.proposed)] : []), '');
  }
  out.push(r.refused ? `${r.refused} proposal(s) to correct before asking` : `${r.rows.length} proposal(s) — put these texts in front of the Product Owner as they are, then ask`);
  return out.join('\n');
}
module.exports = { show, apply, render };

if (require.main === module) {
  const args = process.argv.slice(2), opt = (x) => { const i = args.indexOf(x); return i >= 0 ? args[i + 1] : undefined; }, [cmd, root, which] = args.filter((a, i) => !a.startsWith('--') && !['--po-spec', '--proposals'].includes(args[i - 1]));
  const o = { poSpec: opt('--po-spec'), proposals: opt('--proposals') };
  if (!root || !['show', 'apply'].includes(cmd) || (cmd === 'apply' && !which)) { console.error('usage: po-spec-proposals.js show <project-root> | apply <project-root> <all | 1,3> [--po-spec <file>] [--proposals <file>]'); process.exit(2); }
  try {
    if (cmd === 'show') { const r = show(root, o); console.log(render(r)); process.exit(r.refused ? 1 : 0); }
    const r = apply(root, which, o); for (const x of r.refused) console.log(`  ✗ ${x}`);
    console.log(r.refused.length ? 'nothing written' : `applied ${r.applied.join(', ')}`); process.exit(r.refused.length ? 1 : 0);
  } catch (e) { console.error(`po-spec-proposals: ${e.message}`); process.exit(2); }
}
