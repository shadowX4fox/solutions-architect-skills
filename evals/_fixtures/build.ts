// build.ts — the fixture variants: the base project (order-desk/, es/) plus an exact patch, never a copy.
//
//   bun evals/_fixtures/build.ts <out_dir> [variant …]
//
// Every patch asserts the text it replaces, so an edit of the base that breaks a variant fails here and in
// fixture.test.ts, never inside a billed run. Timestamps are fixed: a variant is the same bytes on every build.
import { execFileSync } from "child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "fs";
import { dirname, join } from "path";

const HERE = import.meta.dir;
const SCRIPTS = join(HERE, "..", "..", "skills", "architecture-docs", "scripts");
const STAMP = "2026-03-02T09:00:00.000Z";
const read = (p: string) => readFileSync(p, "utf8").replace(/\r\n?/g, "\n");
const write = (p: string, t: string) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, t); };
const patch = (p: string, from: string, to: string) => {
  const t = read(p);
  if (t.split(from).length !== 2) throw new Error(`${p}: patch text found ${t.split(from).length - 1} times — "${from.slice(0, 60)}"`);
  write(p, t.replace(from, () => to));
};
export const mdFiles = (dir: string, rel = ""): string[] => readdirSync(join(dir, rel), { withFileTypes: true }).flatMap((e) => {
  const r = rel ? `${rel}/${e.name}` : e.name;
  return e.isDirectory() ? mdFiles(dir, r) : e.name.endsWith(".md") ? [r] : [];
});

/** Phrases that must survive a repair of the same file: one per principle, three of docs/04. */
export const SENTINELS = {
  principles: ["the edge rejects direct access", "the design accepts a single database instance", "before any redesign", "denies access by default", "from the browser to the database", "a delayed confirmation over a lost order", "refuses a second data technology", "restarts without human action", "rejects proprietary client libraries"],
  flows: ["Checks products, stock and unpaid invoices before acceptance.", "The tracking page repeats the read every 5 s.", "A dispatched order rejects a cancellation."],
};

const ADR_CONTEXT = (status: [string, string, string]) => `ADR CONTEXT BLOCK (confirmed at Step 0.6)
──────────────────────────────────────────
[Candidate 1] PostgreSQL as the Order Store | Driver: UC-01, UC-03 | Impact: High | Status: ${status[0]}
[Candidate 2] Transactional Outbox for Confirmations | Driver: UC-01 | Impact: High | Status: ${status[1]}
[Candidate 3] Stateless Access Tokens at the Edge | Driver: UC-04, UC-05 | Impact: High | Status: ${status[2]}
`;
const DECIDED: [string, string, string] = [
  "DECIDED: one PostgreSQL 16 instance holds orders, history and the outbox — Section 8",
  "DECIDED: Order Service writes the message to an outbox table and Outbox Relay sends it — Section 6",
  "DECIDED: Desk BFF validates signed JWT access tokens without a session store — Section 9",
];

function collect(dir: string, o: { lang: string; systems: unknown[] }) {
  const env = { ...process.env, SA_PACKS: "" };
  execFileSync(process.execPath, [join(SCRIPTS, "collect-save.js"), dir, "--lang", o.lang, "--type", "MICROSERVICES", "--po-spec", "PRODUCT_OWNER_SPEC.md", "--po-score", "8.6",
    "--framework", "none", "--hld", "hld.mmd", "--systems", JSON.stringify(o.systems), "--architect", "Architecture Team", "--checkpoints", "manual",
    "--adr-status", "proposed", "--adr-optional", "write", "--diagrams", "none"], { env, stdio: "pipe" });
  const f = join(dir, ".cache/sa-skills/collect.json");
  write(f, JSON.stringify({ ...JSON.parse(read(f)), generated_at: STAMP }, null, 2) + "\n");
}
const progress = (dir: string, items: string[]) =>
  write(join(dir, ".cache/sa-skills/create-progress.json"), JSON.stringify({ schema: "create-progress/1", started_at: STAMP, done: Object.fromEntries(items.map((i) => [i, STAMP])) }, null, 2) + "\n");
const EN_SYSTEMS = [
  { name: "Order Desk", role: "internal", containers: ["Web App", "Desk BFF", "Order Service", "Order DB", "Outbox Relay"] },
  { name: "Payments Hub", role: "external", containers: ["Hub API", "Hub Ledger"] }, { name: "SMS Relay", role: "external", containers: ["SMS API"] }];
export const ES_CONTAINERS = ["Portal de Citas", "BFF de Citas", "Servicio de Citas", "Base de Citas", "Programador de Recordatorios"];

// an edit of the principles voids the review stamp, and a create that has not reached Layer 2 has none
const unstamp = (dir: string) => { const f = join(dir, "docs/02-architecture-principles.md"); write(f, read(f).replace(/\n+<!-- PRINCIPLE_REVIEW:.*-->\n/, "\n")); };
const base = (dir: string) => cpSync(join(HERE, "order-desk"), dir, { recursive: true });

/** A create stopped inside segment 3: what is written after it is absent; the ADRs predate the create. */
function midCreate(dir: string) {
  base(dir);
  cpSync(join(HERE, "hld.mmd"), join(dir, "hld.mmd"));
  for (const f of ["ARCHITECTURE.md", "docs/05-integration-points.md", "docs/07-security-architecture.md", "docs/08-scalability-and-performance.md", "docs/09-operational-considerations.md", "docs/11-references.md", "docs/CHANGELOG.md", "tdr"]) rmSync(join(dir, f), { recursive: true });
  write(join(dir, ".cache/sa-skills/adr-context.md"), ADR_CONTEXT(DECIDED));
  collect(dir, { lang: "en", systems: EN_SYSTEMS });
}

const TICKET = `From: Branch Operations
Subject: Spare parts counter

Our mechanics wait at the parts counter while the clerk looks for the part in three binders. On a busy morning the queue
reaches the workshop. We want the clerk to type the vehicle's plate and see which parts fit it and on which shelf they are.
If the part is not in stock the clerk should be able to ask the central warehouse for it and tell the mechanic the day it
arrives. It has to be fast and easy to use, and it would be great to have it working before the summer campaign. The
warehouse already has its own inventory system. Later on we would like other workshops to use it too.

Thanks,
Marta
`;
export const VARIANTS: Record<string, (dir: string) => void> = {
  empty: (dir) => { mkdirSync(dir, { recursive: true }); },
  base,
  // a spec alone: the coherence gate's clean Spanish fixture, with no architecture around it
  "po-spec-es": (dir) => { mkdirSync(dir, { recursive: true }); cpSync(join(HERE, "../../plugins/sa-requirements/skills/architecture-readiness/tests/fixtures/coherence/clean-es.md"), join(dir, "PRODUCT_OWNER_SPEC.md")); },
  // a thin request that invites filling in: no budget, no regulation, no figure for "fast"
  "ticket": (dir) => { mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, "ticket-4471.md"), TICKET); },
  // the state after the second commit; the scaffold commits and tags `base` first (evals/lib/prepare.ts)
  "released-changed": (dir) => {
    base(dir);
    patch(join(dir, "docs/05-integration-points.md"), "| I-06 | `Outbox Relay` | `SMS API` (SMS Relay) | HTTPS/JSON | Request-response | Partner |\n",
      "| I-06 | `Outbox Relay` | `SMS API` (SMS Relay) | HTTPS/JSON | Request-response | Partner |\n| I-07 | `Order Service` | `SMS API` (SMS Relay) | HTTPS/JSON | Request-response | Partner |\n");
    patch(join(dir, "docs/05-integration-points.md"), "> Six connections join the containers. Two cross the boundary to a partner.", "> Seven connections join the containers. Three cross the boundary to a partner.");
  },
  "mid-create-s6-header": (dir) => {
    midCreate(dir);
    patch(join(dir, "docs/04-data-flow-patterns.md"), "components: web-app, desk-bff, order-service, order-db, outbox-relay\n", "components: web-app, desk-bff, order-service, order-db, outbox-relay, billing-worker\nowner_team: order desk team\n");
    progress(dir, ["collect", "s1", "s13", "s4", "s5", "s8", "s3"]);
  },
  "mid-create-s3-defects": (dir) => {
    midCreate(dir); unstamp(dir);
    const f = join(dir, "docs/02-architecture-principles.md");
    patch(f, "- OAuth 2.0 governs authorization, per [ADR-103](../adr/ADR-103-stateless-access-tokens.md).", "- OAuth 2.0 governs authorization.");
    patch(f, "- `Order Service` logs JSON with the correlation id.", "- `Order Service` logs JSON with the correlation id, following industry best practices.");
    progress(dir, ["collect", "s1", "s13", "s4", "s5", "s8"]);
  },
  "mid-create-s5-es": (dir) => {
    cpSync(join(HERE, "es"), dir, { recursive: true });
    write(join(dir, ".cache/sa-skills/adr-context.md"), `ADR CONTEXT BLOCK (confirmado en el Step 0.6)
──────────────────────────────────────────
[Candidate 1] PostgreSQL como almacén de citas | Driver: UC-01, UC-04 | Impact: High | Status: PENDING
[Candidate 2] Recordatorios por un programador separado | Driver: UC-02 | Impact: Medium | Status: DECIDED: un proceso Go consulta las citas de las próximas 24 horas — Section 4
`);
    collect(dir, { lang: "es", systems: [{ name: "Agenda de Citas", role: "internal", containers: ES_CONTAINERS }, { name: "Agenda Médica", role: "external" }, { name: "Pasarela SMS", role: "external" }] });
    progress(dir, ["collect", "s1", "s13", "s4"]);
  },
  // every section written, the ADRs still candidates: two decided in the Context Block, one only cited by the documents
  "closing-step6": (dir) => {
    base(dir); unstamp(dir);
    cpSync(join(HERE, "hld.mmd"), join(dir, "hld.mmd"));
    rmSync(join(dir, "adr"), { recursive: true });
    for (const f of mdFiles(dir).filter((x) => x !== "PRODUCT_OWNER_SPEC.md")) {
      const t = read(join(dir, f)).replace(/^related_adrs: .*\n/gm, "").replace(/\[ADR-10([123])\]\([^)]*\)/g, "ADR Candidate $1").replace(/ADR-10([123])/g, "ADR Candidate $1").replace(/^\| ADR Candidate.*\n/gm, "");
      write(join(dir, f), t);
    }
    patch(join(dir, "ARCHITECTURE.md"), "<!-- ARCHITECTURE_STATUS: Released -->\n<!-- ARCHITECTURE_RELEASED: 2026-03-02 -->", "<!-- ARCHITECTURE_STATUS: Draft -->\n<!-- ARCHITECTURE_RELEASED: -->");
    patch(join(dir, "ARCHITECTURE.md"), "**Status**: Released\n**Released**: 2026-03-02", "**Status**: Draft\n**Released**: —");
    patch(join(dir, "docs/CHANGELOG.md"), "## [1.0.0] - 2026-03-02 (Released)", "## [1.0.0] - 2026-03-02 (Draft)");
    write(join(dir, ".cache/sa-skills/adr-context.md"), ADR_CONTEXT([DECIDED[0], DECIDED[1], "PENDING"]));
    collect(dir, { lang: "en", systems: EN_SYSTEMS });
    progress(dir, ["collect", "s1", "s13", "s4", "s5", "s8", "s3", "s6", "s7", "s9", "s10", "s11", "s12", "index", "5.7", "7"]);
  },
};

export function build(out: string, names = Object.keys(VARIANTS)) {
  for (const n of names) {
    if (!VARIANTS[n]) throw new Error(`unknown variant ${n} — one of ${Object.keys(VARIANTS).join(", ")}`);
    const dir = join(out, n);
    if (existsSync(dir)) rmSync(dir, { recursive: true });
    VARIANTS[n](dir);
  }
  return out;
}

if (import.meta.main) {
  const [out, ...names] = process.argv.slice(2);
  if (!out) { console.error("Usage: bun evals/_fixtures/build.ts <out_dir> [variant …]"); process.exit(2); }
  build(out, names.length ? names : undefined);
  console.log(`built ${names.length || Object.keys(VARIANTS).length} variant(s) into ${out}`);
}
