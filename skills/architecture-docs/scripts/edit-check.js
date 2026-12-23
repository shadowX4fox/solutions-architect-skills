#!/usr/bin/env node
// edit-check.js — the Post-Write Audit's code checks over the files an edit touched, in one command.
//
//   bun edit-check.js <project-root> --file <docs/NN-….md> [--file …] [--json]
//
// Check F prose (`prose-check.js --scope edit`), G size budgets (`docs-stats.js`), H the EXPLORER_HEADER contract
// (`explorer-cli.ts check`), I code identifiers in English (`identifier-check.js`, only docs/04, 05, 08 and the component
// files, where the handoff assets copy them from), then the facts ledger again, so the next read is of what was just written.
// Four commands at the end of a long guide were run as one or two of the four; one command is run or it is not.
//
// Each check prints its own output, whole when it has something to say and as one line when it has not. Exit 1 when a
// blocking check failed (F, G, H — I never blocks), 2 on a usage error.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..', '..', '..');
const SHARED = path.join(ROOT, 'scripts', 'shared');
const posix = (p) => p.split(path.sep).join('/');
const IDENTIFIERS = /^docs\/(?:0[458]-[^/]*|components\/.*)\.md$/;
const HEADED = /^docs\/(?:\d\d-[^/]*|components\/.*)\.md$/;

/**
 * The checks these files take, in order. F and I ask a judge, so each runs once over every file: one worksheet per rule for
 * the whole edit. Run file by file, each file's worksheet replaced the one before it and its items were never judged.
 */
function plan(root, files) {
  const rels = [].concat(files), named = (l) => l.flatMap((f) => ['--file', f]), ids = rels.filter((f) => IDENTIFIERS.test(f));
  const out = [{ check: 'F prose', files: rels, blocks: true, argv: [path.join(__dirname, 'prose-check.js'), root, '--scope', 'edit', ...named(rels)] }];
  for (const rel of rels) {
    out.push({ check: 'G budgets', files: [rel], blocks: true, argv: [path.join(__dirname, 'docs-stats.js'), root, '--file', rel] });
    if (HEADED.test(rel) && rel !== 'docs/components/README.md') out.push({ check: 'H header', files: [rel], blocks: true, argv: [path.join(SHARED, 'explorer-cli.ts'), 'check', root, '--file', rel] });
  }
  if (ids.length) out.push({ check: 'I identifiers', files: ids, blocks: false, argv: [path.join(SHARED, 'identifier-check.js'), root, ...named(ids)] });
  return out;
}
const bun = (argv) => { const r = spawnSync(process.execPath, argv, { encoding: 'utf8', maxBuffer: 1 << 26 }); return { code: r.status == null ? 2 : r.status, out: `${r.stdout || ''}${r.stderr || ''}`.trim() }; };
// nothing to act on: exit 0, no finding line, nothing waiting for a judge; docs-stats says it in words
const quiet = (r) => r.code === 0 && !/[✗⚠△]|undecided|: (?:PENDING|WARN)\b/.test(r.out) && (r.check !== 'G budgets' || /No budget findings/.test(r.out));

function check(root, files) {
  root = path.resolve(root);
  const results = [], found = [];
  for (const f of files) {
    const rel = posix(path.relative(root, path.resolve(root, f)));
    if (rel.startsWith('..') || !fs.existsSync(path.join(root, rel))) { results.push({ file: rel, check: 'file', blocks: true, code: 1, out: `${rel}: no such file in the project` }); continue; }
    if (!found.includes(rel)) found.push(rel);
  }
  for (const p of found.length ? plan(root, found) : []) results.push(Object.assign({ file: p.files.length === 1 ? p.files[0] : `${p.files.length} files`, check: p.check, blocks: p.blocks }, bun(p.argv)));
  const facts = bun([path.join(SHARED, 'arch-facts.js'), root]);
  results.push({ file: null, check: 'facts ledger', blocks: true, code: facts.code, out: facts.out });
  return { results, failed: results.filter((r) => r.blocks && r.code !== 0) };
}

module.exports = { plan, check, quiet };

if (require.main === module) {
  const args = process.argv.slice(2);
  const files = args.flatMap((a, i) => (a === '--file' && args[i + 1] ? [args[i + 1]] : []));
  const root = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--file');
  if (!root || !files.length) { console.error('Usage: bun edit-check.js <project-root> --file <edited file> [--file …] [--json]'); process.exit(2); }
  const r = check(root, files);
  if (args.includes('--json')) console.log(JSON.stringify(r, null, 2));
  else {
    for (const x of r.results) {
      const at = x.file ? `${x.check} — ${x.file}` : x.check;
      if (quiet(x)) console.log(`✓ ${at}: clean`);
      else console.log(`${x.code === 0 ? '△' : x.blocks ? '✗' : '△'} ${at}\n${x.out.split('\n').map((l) => '    ' + l).join('\n')}`);
    }
    console.log(`EDIT_CHECK: ${r.failed.length ? `FAIL — ${[...new Set(r.failed.map((x) => x.check))].join(', ')}: fix at the line each names and run this again` : 'PASS'}`);
  }
  process.exit(r.failed.length ? 1 : 0);
}
