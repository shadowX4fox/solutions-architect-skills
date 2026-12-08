// Blast Radius consistency (11.10.1, issue #29): a row of the Isolated Components table says the component's failure is
// contained. It contradicts the report itself when the same component is in the High-Blast table or the row states an S1
// impact, and it contradicts the run when the SPOF report names the component a critical (C) single point of failure.
// An entry component — a portal the actors use, component fan-out 0 — was reported Isolated while its own row said every
// user flow was lost. Names are compared exactly after normalization: the check is code's, the join a judge reads is not.
//
// isolatedConflicts({ isolated, high, spofCritical }) → [{ component, message }]
//   isolated      [{ component, why }]   rows of the Isolated Components table
//   high          [component]            components of the High-Blast Components table
//   spofCritical  [{ id, label }]        critical findings of the SPOF report, or [] without one
// fromMarkdown(md) → { isolated, high } read from a rendered Markdown report
'use strict';
const F = require(require('../../../scripts/sa-skills.js').fromSaSkills('scripts', 'shared', 'findings.js'));

const bare = (s) => F.norm(String(s || '').replace(/`/g, '').replace(/\(SPOF[^)]*\)/gi, ''));

function isolatedConflicts({ isolated = [], high = [], spofCritical = [] }) {
  const out = [];
  const highSet = new Set(high.map(bare));
  isolated.forEach((r) => {
    const k = bare(r.component); if (!k) return;
    const name = String(r.component).replace(/`/g, '').trim();
    if (highSet.has(k)) out.push({ component: name, message: `"${name}" is in both High-Blast Components and Isolated Components — a component is one or the other` });
    if (/\bS1\b/.test(String(r.why || ''))) out.push({ component: name, message: `"${name}" is listed as Isolated while its own row states an S1 impact — score it S1 in High-Blast Components (an entry component's blast radius is the user flows it carries)` });
    const spof = spofCritical.find((s) => bare(s.label) === k);
    if (spof) out.push({ component: name, message: `"${name}" is listed as Isolated while the SPOF report names it a critical single point of failure (${spof.id}) — Isolated needs a documented containment mechanism, and a critical SPOF has none` });
  });
  return out;
}

/** The lines of a `<!-- SECTION: key -->` section, up to the next heading of its level or above. */
function sectionLines(md, key) {
  const lines = md.split('\n'), at = lines.findIndex((l) => new RegExp(`<!--\\s*SECTION:\\s*${key}\\s*-->`).test(l));
  if (at < 0) return [];
  const lvl = (lines[at].match(/^(#+)/) || ['', '###'])[1].length, out = [];
  for (let k = at + 1; k < lines.length; k++) { const m = lines[k].match(/^(#+)\s/); if (m && m[1].length <= lvl) break; out.push(lines[k]); }
  return out;
}
/** The first table of the lines as objects keyed by header. */
function rowsOf(lines) {
  const t = lines.filter((l) => /^\s*\|/.test(l));
  if (t.length < 2) return [];
  const split = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
  const head = split(t[0]);
  return t.slice(2).map((l) => { const c = split(l); return Object.fromEntries(head.map((h, i) => [h, c[i] || ''])); });
}
function fromMarkdown(md) {
  const pick = (row, re) => { const k = Object.keys(row).find((h) => re.test(h)); return k ? row[k] : ''; };
  return {
    high: rowsOf(sectionLines(md, 'High-Blast Components')).map((r) => pick(r, /^(Component|Componente)$/i)).filter(Boolean),
    isolated: rowsOf(sectionLines(md, 'Isolated Components')).map((r) => ({ component: pick(r, /^(Component|Componente)$/i), why: pick(r, /Isolated|Aislad/i) })).filter((r) => r.component),
  };
}
/** The critical findings of a SPOF report's Markdown. */
function spofCriticalOf(md) {
  try { return F.extractMarkdown(md, 'SPOF').items.filter((i) => i.severity === 'critical').map((i) => ({ id: i.id, label: i.label })); } catch { return []; }
}

module.exports = { isolatedConflicts, fromMarkdown, spofCriticalOf };
