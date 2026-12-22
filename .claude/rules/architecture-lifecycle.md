---
paths:
  - "skills/architecture-lifecycle/**"
  - "scripts/shared/increments.js"
---

# architecture-lifecycle

**The lifecycle as code** (8.139.0, `skills/architecture-lifecycle/scripts/lifecycle.js`): `status` — the state derived, never stored (`draft` · `changed` · `released` · `untagged` · `deprecated` · `no-git`), the change list since the tag, the downstream artifacts stale by their own version stamps (compliance never read); `check` — every existing gate once, with the Layer 2 stamp `<!-- PRINCIPLE_REVIEW: … sha256:… -->` that `principle-check.js --stamp-review` writes after the Section 3 gate, voided by any edit of the principles; `plan` — the facts ledger of the tag's tree (`git archive`) against the working tree, each change with its bump (MAJOR removed / structure, MINOR added / decision moved, PATCH text), `entry.md` with the hand-written `[Unreleased]` lines first; `apply` — one question (the bump), metadata, component versions, changelog, command-center refresh, commits only `ARCHITECTURE.md` `docs/` `adr/` `tdr/`; PR by default (`release/architecture-v{version}`, **no tag** — 10.5.0: a tag on the branch would publish an unmerged release and a squash would leave it off main), `--direct` tags at once on the current branch, `--waive <gate>:<reason>` written into the entry; `tag` — after the merge (CI, `ci/architecture-release.yml`), the tag on the first-parent commit where the version became Released, never a later HEAD, idempotent; `check --undecided warn` — CI: a finding that stands only because no judge answered (a principle finding not re-read, a `phase-absent` on undecided names) warns, a finding code decides still blocks; `recover`, `deprecate`. **Git only** — no archive snapshot; a project outside git cannot be released. **Delivered in pieces** (8.139.0): one target design, `docs/01` § Delivery Increments assigns use cases to increments, `scripts/shared/increments.js` derives each slice (use cases → flows → phases → Hops components → docs/05 integrations, cumulative, what is new; `--slugs` is the handoff's `--components`), `plan --increment <id>` gates the piece and writes `**Delivery scope**` + `<!-- DELIVERY_INCREMENT: id -->` into the entry and tag, `status` names the release that carried each; with `--increment` the gates that locate their findings (prose, headers, components, flows, integrations, budgets) block only on findings inside the slice (8.142.0, `scopeOf`: component file, docs/05 row, docs/04 Flow / Phase heading; section files, principles, ADRs and TDRs always in scope); a **temporary** element (8.140.0) declares its window and TDR (`**Delivery Increments:** 1–2 · TDR-NNN` in a descriptor, an `Increments` column in docs/05) — in the slice inside it, retired after it, and the next increment's release blocked (`retire-pending`) until it is struck / removed. `/release-architecture` invokes it.

## Architecture versioning

Every architecture carries a **semantic version** (MAJOR.MINOR.PATCH) — the canonical reference for all downstream artifacts.

**Whole-architecture version** (in `ARCHITECTURE.md` header):
```markdown
<!-- ARCHITECTURE_VERSION: 1.2.0 -->
<!-- ARCHITECTURE_STATUS: Released -->
<!-- ARCHITECTURE_RELEASED: 2026-04-08 -->

**Version**: 1.2.0
**Status**: Draft | Released | Deprecated
**Released**: YYYY-MM-DD
**Architect**: [Name or Team]
**Supersedes**: v1.1.0
```

**Per-component version** (in each `docs/components/**/*.md`, after the C4 metadata block):
```markdown
**Component Version:** 1.3.0
**Architecture Version:** 1.2.0
**Last Updated:** 2026-04-08
```

**Semver rules** (recommended by code, `lifecycle.js` BUMP_RULES; the user confirms):
- **MAJOR**: something a consumer relied on is gone or the structure changed — a system added or removed, a container, integration, flow or section removed, the architecture type changed
- **MINOR**: something added or a decision moved — a container, ADR, TDR, integration, flow, phase, layer or section added; a container's name, type or technology; an integration's route; a flow's phases; an ADR's status
- **PATCH**: the text changed and the structure did not

**Lifecycle**: `v1.0.0` Draft → first release (Status: Released + git tag `architecture-v1.0.0`) → bump per semver on each change. All released versions recorded in `docs/CHANGELOG.md` (Keep a Changelog format).

**Git tag**: `architecture-v{version}` — namespaced to distinguish from plugin/app tags. MUST reflect the doc version under git.

**No archive snapshots** (8.139.0): the tag is the only baseline — a release needs git, and a correction is a new PATCH release.

**Downstream reference**: Compliance contracts, handoffs, and traceability reports include `Architecture Version: v{version}` in metadata for baseline traceability.
