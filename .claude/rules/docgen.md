---
paths:
  - "tools/docgen/**"
  - "scripts/setup-docgen.ts"
  - "scripts/setup-contracts.ts"
  - "scripts/shared/pinned.js"
  - "package.json"
---

# Document export and npm packages

**Document export**: `tools/docgen/generate-doc.js` renders Markdown to **Word (.docx) or PDF**. The
CLI is flag-based:

```bash
bun run tools/docgen/generate-doc.js --type <type> --input <file.md> --output <file> [--format docx|pdf] [--lang en|es] [--mermaid auto|on|off]
```

`--type` is one of `solution-architecture`, `adr`, `handoff`, `po-spec`. `--format` defaults to `docx`. Optional metadata flags: `--title`, `--author`,
`--version`, `--status`, `--score`, `--approval-authority`.

**The document theme** (10.26.0): `tools/docgen/theme.js` is the one resolver — `--theme <id|folder>` → an institution pack's
`provides.docTheme` (`packs.js --path doc-theme`) → the base's `themes/alia` (Alia Guide: her palette, her figure on the cover —
night in PDF, on white in Word —, Nunito headings in PDF — body text stays Roboto, which the glyph sanitizer is verified against; Word stays Arial, docx 8
embeds no fonts). `themes/classic` is the corporate blue before it. A `theme.json` states `colors`, `docTypes`, `cover`
(`style` `night` | `light`, `image`, the night colours), `blazon` (a square PNG on the cover and at the start of every page
header — Alia's is her escudo, `brand/alia/blazon/escudo.svg`) and `fonts.heading`; a missing key comes from `alia`, but a theme that
states no cover, blazon or font gets a light cover, no blazon and the body font — an organization's brand never borrows Alia. Status and priority
fills are not theme colours. Tests: `tools/docgen/theme.test.js`.

Both formats share the Markdown parse layer (`extractDirectives` → `parseMarkdown` → blocks); only
the block→document stage differs. The PDF renderer is `tools/docgen/render-pdf.js` (pdfmake), and
it is `require`d lazily so an install carrying only `docx` keeps a fully working Word path.
Unit tests: `tools/docgen/render-pdf.test.js`.

**PDF fonts**: Roboto is embedded from pdfmake's own base64 `vfs_fonts` — no vendored `.ttf` and no
system-font dependency. Roboto covers Latin-1 and General Punctuation in full (Spanish accents,
`¿¡`, em/en dashes, `·`, `…`, `•`, curly quotes, `€`) but **not** arrows, dingbats, box drawing or
emoji, and pdfkit silently drops what a font cannot map. `render-pdf.js` therefore transliterates
those to ASCII (`→` → `->`, `✓` → `[x]`, `⛔` → `[STOP]`) before rendering. Extend `GLYPH_MAP` there
rather than letting a character vanish.

**Mermaid diagrams render as pictures.** `render-mermaid.js` runs between `parseMarkdown` and either
renderer, replacing each ````mermaid``` `code` block with an `image` block that both renderers place —
centred, fitted to the text column, at the size Mermaid laid the diagram out for. It shells out to
**mermaid-cli (`mmdc`), an `optionalDependency` of `tools/docgen`** (a stakeholder reading
`flowchart TB` source in Courier New reads nothing). `bun install` at the repo root puts
the shim in `node_modules/.bin`, where the binary is auto-detected — as it also is from `MMDC_PATH`,
from any `node_modules/.bin` at or above `tools/docgen/`, or from `PATH`. Optional, not plain: a
machine that cannot build Puppeteer must still get a working Word path. **Bun does not run Puppeteer's
post-install browser download**, so the browser is the remaining piece —
`bunx puppeteer browsers install chrome`, or `PUPPETEER_EXECUTABLE_PATH` / `--mermaid-puppeteer-config`
pointing at one already present. `bun scripts/setup-docgen.ts` reports the whole chain (`docx`,
`pdfmake`, `mmdc`, browser) and, for each piece missing, what breaks and the command that fixes it; the
browser line is a **real render of a throwaway diagram**, because an `mmdc` that resolves and cannot
reach a browser passes a presence check and fails on the first export. `/setup` runs it at Step 7,
as a report and never a gate (`--strict` makes it one for CI; `--no-smoke` skips the render).

Every degraded path keeps the diagram: no mermaid-cli, `--mermaid off`, a diagram that will not parse,
or a cache file that vanished mid-run all fall back to the diagram's source in Courier New,
and the run still succeeds. `--mermaid on` is the opt-in that turns a missing
mermaid-cli into an error. `--mermaid-scale` changes resolution only, never layout: the pass divides
the device pixels back out, so the picture lands at its CSS size at *scale* × the dots per inch.
PNGs are cached by a hash of the source plus every option that changes the pixels, under
`${TMPDIR}/sa-docgen/mermaid` (override with `SA_DOCGEN_MERMAID_CACHE`), so re-exporting an unchanged
architecture launches no browser at all. Unit tests: `tools/docgen/render-mermaid.test.js`.

## npm packages

**npm packages load pinned** (8.129.1): every `require` of an npm package goes through `scripts/shared/pinned.js` (`pinnedRequire(root, spec)`) — the package must be on disk under `<root>/node_modules`, inside the range `<root>/package.json` pins, or it is refused with the `bun install` command. An install can end without its packages, and with no `node_modules` Bun auto-installs on first use at the latest version whatever the pin (an installed 8.129.0 got graphql 17.0.2 against `^16.14.2`); a shipped `bunfig.toml` cannot stop it, since Bun reads that file from the working directory, the user's project. docgen (`docx`, `pdfmake`), the contract checks (through sa-delivery's `requireFromSaSkills`) and both `/setup` checks (`setup-docgen.ts`, `setup-contracts.ts`, which print `<version> installed, pinned <range>` for an off-pin package) use it. Tests: `scripts/pinned.test.ts`.

**One `package.json`, no `workspaces`** (11.13.2): Claude Code installs a plugin's npm packages itself, but only when its
`bun.lock` lists the plugin as its only workspace, and only when `package.json` and the lockfile name the same dependencies.
While `tools/docgen` was a workspace member nobody got them. docgen's packages are the root's; run `bun install` from the
repo root after changing one and commit `bun.lock`. Held by `scripts/base-invariants.test.ts`. `pdfmake` is an
`optionalDependency`: `generate-doc.js` requires `render-pdf.js` lazily inside the
`format === 'pdf'` branch, so an install carrying only `docx` keeps a fully working Word path and
fails with an actionable message only when `--format pdf` is requested. Runtime is **Bun only**;
`node` is not an authorized runtime.
