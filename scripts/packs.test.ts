// Institution packs (scripts/shared/packs.js): a pack is found from SA_PACKS or the install registry, skipped when its base range
// excludes this base, provides the design language / BIAN landscape / skins / defaults, and wins over the base's own copies.
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync, cpSync } from 'fs';
import { tmpdir } from 'os';
import { join, resolve } from 'path';

const P = require('./shared/packs.js');
const BASE_VERSION = JSON.parse(readFileSync(join(import.meta.dir, '..', '.claude-plugin', 'plugin.json'), 'utf8')).version;
const major = Number(BASE_VERSION.split('.')[0]);

function makePack(name: string, manifest: any, files: Record<string, string> = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'sa-pack-'));
  writeFileSync(join(dir, 'sa-pack.json'), JSON.stringify(Object.assign({ name, version: '1.0.0', base: `>=${major}.0.0 <${major + 1}.0.0`, provides: {} }, manifest)));
  Object.entries(files).forEach(([f, c]) => { mkdirSync(join(dir, f, '..'), { recursive: true }); writeFileSync(join(dir, f), c); });
  return dir;
}
const opts = (dirs: string[]) => ({ env: dirs.join(':'), noRegistry: true });

describe('discovery', () => {
  test('no pack: the base\'s own copies, when it carries them', () => {
    const { packs, warnings } = P.findPacks(opts([]));
    expect(packs).toEqual([]); expect(warnings).toEqual([]);
    const dl = P.assetPath('design-language', opts([]));
    expect(dl.from === 'base' || dl.from === null).toBe(true);
  });
  test('a pack in SA_PACKS is found, with what it provides', () => {
    const d = makePack('sa-pack-acme', { provides: { designLanguage: 'dl' } }, { 'dl/llms-rules.txt': 'x' });
    const { packs } = P.findPacks(opts([d]));
    expect(packs.map((p: any) => p.name)).toEqual(['sa-pack-acme']);
    expect(P.assetPath('design-language', opts([d]))).toMatchObject({ path: resolve(d, 'dl'), from: 'sa-pack-acme' });
    rmSync(d, { recursive: true });
  });
  test('a pack whose base range excludes this base is skipped, and says why', () => {
    const d = makePack('sa-pack-old', { base: `<${major}.0.0`, provides: { designLanguage: 'dl' } }, { 'dl/llms-rules.txt': 'x' });
    const r = P.findPacks(opts([d]));
    expect(r.packs).toEqual([]); expect(r.warnings.join()).toMatch(/wants base .* skipped/);
    rmSync(d, { recursive: true });
  });
  test('a folder that does not prove its kind is not used (a design language with no llms-rules.txt)', () => {
    const d = makePack('sa-pack-half', { provides: { designLanguage: 'dl' } }, { 'dl/README.md': 'x' });
    expect(P.assetPath('design-language', opts([d])).from).not.toBe('sa-pack-half');
    rmSync(d, { recursive: true });
  });
  test('two packs providing one kind: the first wins, with a warning', () => {
    const a = makePack('sa-pack-a', { provides: { designLanguage: 'dl' } }, { 'dl/llms-rules.txt': 'x' }), b = makePack('sa-pack-b', { provides: { designLanguage: 'dl' } }, { 'dl/llms-rules.txt': 'x' });
    const r = P.assetPath('design-language', opts([a, b]));
    expect(r.from).toBe('sa-pack-a'); expect(r.warnings.join()).toMatch(/provided by sa-pack-a and sa-pack-b/);
    [a, b].forEach((d) => rmSync(d, { recursive: true }));
  });
  test('the install registry: a project-scope pack applies inside its project; a user-scope one only where a project declares it', () => {
    const user = makePack('sa-pack-user', { provides: {} }), proj = makePack('sa-pack-proj', { provides: {} });
    const cfg = mkdtempSync(join(tmpdir(), 'sa-cfg-')), project = mkdtempSync(join(tmpdir(), 'sa-proj-'));
    const reg = join(cfg, 'installed_plugins.json');
    writeFileSync(reg, JSON.stringify({ version: 2, plugins: { 'sa-pack-user@m': [{ scope: 'user', installPath: user }], 'sa-pack-proj@m': [{ scope: 'project', projectPath: project, installPath: proj }] } }));
    expect(P.findPacks({ env: '', registry: reg, project }).packs.map((p: any) => p.name)).toEqual(['sa-pack-proj']);
    expect(P.findPacks({ env: '', registry: reg, project: tmpdir() })).toMatchObject({ packs: [], undeclared: ['sa-pack-user'], warnings: [] });
    const o = { env: '', registry: reg, project }, names = () => P.findPacks(o).packs.map((p: any) => p.name).sort();
    P.declarePacks(project, 'sa-pack-user'); expect(names()).toEqual(['sa-pack-user']);
    P.declarePacks(project, 'all'); expect(names()).toEqual(['sa-pack-proj', 'sa-pack-user']); expect(P.findPacks(o).undeclared).toEqual([]);
    P.declarePacks(project, 'none'); expect(names()).toEqual([]);
    [user, proj, cfg, project].forEach((d) => rmSync(d, { recursive: true }));
  });
});

describe('the project chooses its packs (.sa-skills/project.json "packs")', () => {
  const project = (packs: any) => { const d = mkdtempSync(join(tmpdir(), 'sa-proj-')); mkdirSync(join(d, '.sa-skills')); writeFileSync(join(d, '.sa-skills', 'project.json'), JSON.stringify(packs === undefined ? { support: 'run' } : { support: 'run', packs })); return d; };
  test('"packs": [] — no pack applies, and every reader sees none', () => {
    const d = makePack('sa-pack-acme', { provides: { designLanguage: 'dl', skins: 'skins' }, defaults: { theme: 'acme' } }, { 'dl/llms-rules.txt': 'x', 'skins/.keep': '' });
    const p = project([]), o = { env: d, noRegistry: true, project: p };
    const r = P.findPacks(o);
    expect(r.packs).toEqual([]); expect(r.excluded).toEqual(['sa-pack-acme']); expect(r.declared).toEqual([]);
    expect(P.assetPath('design-language', o).from).not.toBe('sa-pack-acme');
    expect(P.skinDirs(o)).toEqual([]); expect(P.defaults(o)).toEqual({});
    [d, p].forEach((x) => rmSync(x, { recursive: true }));
  });
  test('"packs": [names] — only those; a name not installed warns', () => {
    const a = makePack('sa-pack-a', {}), b = makePack('sa-pack-b', {}), p = project(['sa-pack-b', 'sa-pack-gone']);
    const r = P.findPacks({ env: [a, b].join(':'), noRegistry: true, project: p });
    expect(r.packs.map((x: any) => x.name)).toEqual(['sa-pack-b']); expect(r.excluded).toEqual(['sa-pack-a']);
    expect(r.warnings.join()).toMatch(/sa-pack-gone: named in .* not installed/);
    [a, b, p].forEach((x) => rmSync(x, { recursive: true }));
  });
  test('the key absent — a pack in SA_PACKS, set on purpose, still applies; a subfolder of the project reads the same file', () => {
    const a = makePack('sa-pack-a', {}), p = project(undefined), q = project([]);
    expect(P.findPacks({ env: a, noRegistry: true, project: p }).packs.map((x: any) => x.name)).toEqual(['sa-pack-a']);
    mkdirSync(join(q, 'docs'));
    expect(P.findPacks({ env: a, noRegistry: true, project: join(q, 'docs') }).packs).toEqual([]);
    [a, p, q].forEach((x) => rmSync(x, { recursive: true }));
  });
  test('declarePacks writes the choice and keeps the file\'s other keys', () => {
    const p = project(undefined);
    expect(P.declarePacks(p, 'none').packs).toEqual([]);
    expect(JSON.parse(readFileSync(join(p, '.sa-skills', 'project.json'), 'utf8'))).toEqual({ support: 'run', packs: [] });
    expect(P.declarePacks(p, 'sa-pack-a, sa-pack-b').packs).toEqual(['sa-pack-a', 'sa-pack-b']);
    expect(P.declarePacks(p, 'all').packs).toBe('all');
    expect(JSON.parse(readFileSync(join(p, '.sa-skills', 'project.json'), 'utf8'))).toEqual({ support: 'run', packs: 'all' });
    rmSync(p, { recursive: true });
  });
  test('a user-scope pack gives an undeclared project nothing: no default, skin, type or design language', () => {
    const d = makePack('sa-pack-acme', { provides: { designLanguage: 'dl', skins: 'skins', architectureTypes: 'types', frameworks: 'fw' }, defaults: { theme: 'acme', docLanguage: 'es' } }, { 'dl/llms-rules.txt': 'x', 'skins/.keep': '', 'types/.keep': '', 'fw/.keep': '' });
    const p = project(undefined), reg = join(p, 'installed_plugins.json'), o = { env: '', registry: reg, project: p };
    writeFileSync(reg, JSON.stringify({ plugins: { 'sa-pack-acme@m': [{ scope: 'user', installPath: d }] } }));
    expect([P.defaults(o), P.skinDirs(o), P.typeDirs(o), P.frameworkDirs(o), P.assetPath('design-language', o).from === 'sa-pack-acme']).toEqual([{}, [], [], [], false]);
    P.declarePacks(p, 'sa-pack-acme');
    expect([P.defaults(o).theme, P.skinDirs(o).length, P.typeDirs(o).length, P.frameworkDirs(o).length, P.assetPath('design-language', o).from]).toEqual(['acme', 1, 1, 1, 'sa-pack-acme']);
    [d, p].forEach((x) => rmSync(x, { recursive: true }));
  });
  test('the command center of a project with "packs": [] carries no pack skin', () => {
    const skin = join(import.meta.dir, '..', 'plugins', 'sa-visualization', 'skills', 'architecture-command-center', 'skins', 'atlas');
    const pack = makePack('sa-pack-acme', { provides: { skins: 'skins' }, defaults: { theme: 'acme' } });
    cpSync(skin, join(pack, 'skins', 'acme'), { recursive: true });
    const j = JSON.parse(readFileSync(join(pack, 'skins', 'acme', 'skin.json'), 'utf8')); j.id = 'acme'; j.order = 9; writeFileSync(join(pack, 'skins', 'acme', 'skin.json'), JSON.stringify(j));
    const p = project([]), cfg = mkdtempSync(join(tmpdir(), 'sa-cfg-'));
    mkdirSync(join(p, 'visualizations'));
    cpSync(join(import.meta.dir, '..', 'plugins', 'sa-visualization', 'skills', 'architecture-command-center', 'examples', 'order-desk.scene.json'), join(p, 'visualizations', 's.json'));
    const render = join(import.meta.dir, '..', 'plugins', 'sa-visualization', 'skills', 'architecture-command-center', 'scripts', 'render.js');
    const r = Bun.spawnSync(['bun', render, join(p, 'visualizations', 's.json'), join(p, 'visualizations', 'o.html')], { cwd: p, stdout: 'pipe', stderr: 'pipe', env: Object.assign({}, process.env, { SA_PACKS: pack, CLAUDE_CONFIG_DIR: cfg }) });
    expect(r.exitCode).toBe(0);
    expect(r.stdout.toString()).not.toMatch(/theme=acme|pack skins/);
    [pack, p, cfg].forEach((x) => rmSync(x, { recursive: true }));
  });
});

describe('what a pack provides', () => {
  test('skins folders, in the order found, and defaults (the first pack stating a key)', () => {
    const a = makePack('sa-pack-a', { provides: { skins: 'skins' }, defaults: { theme: 'acme', docLanguage: 'es' } }, { 'skins/.keep': '' });
    const b = makePack('sa-pack-b', { provides: {}, defaults: { theme: 'other', adrCatalog: { url: 'https://example.invalid/adr.git' } } });
    expect(P.skinDirs(opts([a, b])).map((s: any) => s.name)).toEqual(['sa-pack-a']);
    expect(P.defaults(opts([a, b]))).toEqual({ theme: 'acme', docLanguage: 'es', adrCatalog: { url: 'https://example.invalid/adr.git' } });
    [a, b].forEach((d) => rmSync(d, { recursive: true }));
  });
  test('version ranges', () => {
    expect(P.satisfies('9.1.0', '>=9.1.0 <10.0.0')).toBe(true);
    expect(P.satisfies('10.0.0', '>=9.1.0 <10.0.0')).toBe(false);
    expect(P.satisfies('9.4.2', '^9.1')).toBe(true);
    expect(P.satisfies('9.4.2', '9.x')).toBe(true);
    expect(P.satisfies('8.9.0', '9.x')).toBe(false);
    expect(P.satisfies('9.0.0', '*')).toBe(true);
  });
  test('the command center renders with a pack\'s skin and opens in the pack\'s default theme', () => {
    const skin = join(import.meta.dir, '..', 'plugins', 'sa-visualization', 'skills', 'architecture-command-center', 'skins', 'atlas');
    const pack = makePack('sa-pack-acme', { provides: { skins: 'skins' }, defaults: { theme: 'acme' } });
    cpSync(skin, join(pack, 'skins', 'acme'), { recursive: true });
    const j = JSON.parse(readFileSync(join(pack, 'skins', 'acme', 'skin.json'), 'utf8')); j.id = 'acme'; j.order = 9; writeFileSync(join(pack, 'skins', 'acme', 'skin.json'), JSON.stringify(j));
    const out = mkdtempSync(join(tmpdir(), 'sa-out-')), cfg = mkdtempSync(join(tmpdir(), 'sa-cfg-'));
    const render = join(import.meta.dir, '..', 'plugins', 'sa-visualization', 'skills', 'architecture-command-center', 'scripts', 'render.js');
    const scene = join(import.meta.dir, '..', 'plugins', 'sa-visualization', 'skills', 'architecture-command-center', 'examples', 'order-desk.scene.json');
    const r = Bun.spawnSync(['bun', render, scene, join(out, 'o.html')], { stdout: 'pipe', stderr: 'pipe', env: Object.assign({}, process.env, { SA_PACKS: pack, CLAUDE_CONFIG_DIR: cfg }) });
    expect(r.exitCode).toBe(0);
    expect(r.stdout.toString()).toMatch(/theme=acme/); expect(r.stdout.toString()).toMatch(/pack skins: acme/);
    [pack, out, cfg].forEach((d) => rmSync(d, { recursive: true }));
  });
});
