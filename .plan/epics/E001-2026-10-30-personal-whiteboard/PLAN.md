# E001: Personal whiteboard and representative migration

## TLDR

Complete one personal self-hosted Miro replacement, from the existing SVG/SQLite
board through image/link-heavy representative migration to an independently
accepted owner-approved HTTPS service. Direction: serves [PURPOSE](../../PURPOSE.md)
and [VISION](../../VISION.md), not full Miro parity. One umbrella epic, 25 task
records, 166 indicative Fibonacci points. Estimates are scope estimates, not
budgets. Execution is approved by the owner on 2026-11-08 and delivered by the
sole PO/DM pair through Herdr; see [Execution route](#execution-route).

Task records hold status and evidence. Real Miro account access and retiring
the paid subscription remain owner decisions. E001-T22 was superseded by the
accepted E051-T3 deployment and HTTPS acceptance in zntl-local-servers.

## Problem and current state

Repository: zentala/miro-clone, base_ref main as reviewed 2026-10-30.
The baseline works for a small personal board but cannot represent the images,
links, frames, rich content and records required for migration.

| Source evidence | Observed contract | Gap relevant to this plan |
| --- | --- | --- |
| lib/sqlite.ts:16 | WAL SQLite; one boards table | No asset schema/version migrations exist |
| types/board.ts:3 | Ordered layer IDs and map, no version | Backward-compatible evolution needed |
| types/board.ts:22, types/canvas.ts:12 | 100 layers; five types | No frame/lock/image/card/code/table models |
| store/use-board-store.ts:77 | Mutable operations, snapshot history, serialized saves | Shared relation/lock contract needed |
| lib/utils.ts:32, canvas onWheel | Translation-only pointer mapping and panning | Zoom/DPR and capacity need coherent change |
| selection-tools.tsx:25 in board components | Existing z-order/selection/duplication | Extend, do not rebuild as missing features |
| package.json:11, next.config.mjs:3 | Hosted SDKs/old image host remain | Usage-audited cleanup accepted |
| Dockerfile:18 | Full dependencies, next start, non-root volume | Slimming/standalone needs measured equivalence |
| tests/critical-editor.test.cjs:88, justfile | Node/CDP synthetic baseline workflow | Not proof of future features or deployment |

Board component paths above are under app/board/[boardId]/_components/.
Prior unchanged-app check on 2026-10-30: exit 0, one TAP parent plus six browser
steps and cleanup. No app tests rerun for this plan. All-shape, rename/delete,
failed-save recovery and grouped-drag coverage remain baseline gaps.

## Scope

Required: durable/progressive assets, image paste/upload, zoom/pan/grid, nested
frames, common locks, rich text/code, website/product cards with new-URL
extraction, two-view record tables, source export/dry run/loss reporting,
idempotent new-board import, coordinated restore, independent acceptance and
final intended HTTPS/replacement delivery.

Excluded: auth/accounts/cooperation, hosted dual backend, a replacement product
or framework, full IDE/code execution, perfect Miro parity, subscription
cancellation, destructive cleanup, merge-overwriting boards, cloned profiles,
a browser per card, runtime/tooling bootstrap and a second queue. Advanced
grouping/alignment/snapping/search, formulas/relations and additional views
remain optional/proposed. No real account/export, screenshot publication or
feature implementation is authorized by this planning change.

## Decisions and ADRs

- [SQLite ADR](../../ADR/0001-single-user-sqlite.md): retain local Node/React/SVG/
  SQLite; convert legacy data explicitly, no dual backend.
- [Feature map](../../FEATURE-MAP.md): locking a frame protects ALL contained
  descendants. Unlock preserves individually locked children. These are
  accepted requirements, not implemented; do not reopen them as proposals.
- [ARCH](../../ARCH.md) and [DESIGN](../../../DESIGN.md) constrain persistence and
  visual continuity. Reference screenshot observations are not implementation.
- No active decisions.jsonl was present during review. Choices below remain
  proposals to resolve in baseline discovery, not new accepted ADRs.

## Implementation Strategy

Extend the shared model before specialized components. Reuse Node/Next/SQLite,
SVG geometry/history, Radix controls, Node/CDP checks and current Docker layout.
Existing extraction functions/schema belong to the extension owner; existing
infrastructure owns service delivery. Do not rebuild those owners here.

Compare only minimum per-component patches against a coherent shared
versioned-object extension within the accepted React/SVG/SQLite fork. The
shared extension is recommended for consistent relations/lock/save behavior;
T01 refines its boundary. Replacing the renderer, editor, product or stack is
explicitly out of scope, not a third choice to reopen. No new library is
accepted by this recommendation.

## Schema impact

Current SQL is exactly:

    boards(id TEXT PRIMARY KEY, title TEXT NOT NULL,
           created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
           document TEXT NOT NULL)

Propose versioned JSON with stable string IDs, parents and own-lock bits, plus
explicit upgrades from unversioned five-type documents. No migration is
already implemented. Assets/import mappings/table records may need metadata
tables/indexes; T03/T04/T17/T19 inspect SQL and review before migrations.
Prefer additive/backward-readable evolution, refuse unknown future versions
without rewriting, and never reset live data to satisfy a validator.

Filesystem rename and DB transaction are not one atomic commit. T04 needs
staged publication/recovery, T18 consistent DB-plus-assets backup/restore and
T17 interruption-safe import. All real-data operations require a committed
script, verified fresh backup and separately accepted target scope.

### Defaults requiring alignment

Boundary-only frame resize without scaling children is proposed. Mixed-lock
selection refusal, reparent restrictions, selection-through, unlock gestures
and history exceptions remain proposed. T01/T09 resolve them while preserving
the two accepted inheritance/individual-lock requirements. First table fields,
fonts, editors/highlighters/grid/image libraries, variant sizes and performance
thresholds remain choices. No dependency is silently selected/installed.
PO decided these defaults on 2026-11-08 (section below); T01 results record
their source evidence and the proposals still open for PO.

### Dependencies, phases and milestones

Task files are the sole task status/evidence authority. This table is an order
map, not a parallel queue or permission to start a phase concurrently.

| Phase | Milestone / included tasks | Points | Done |
| --- | --- | ---: | --- |
| 1 | Baseline and defaults: [E001-T01](tasks/T01-baseline.md) | 5 | No |
| 2 | Packaging, shared model and source export: [E001-T02](tasks/T02-legacy-cleanup-packaging.md), [E001-T03](tasks/T03-versioned-document-relations.md), [E001-T15](tasks/T15-read-only-exporter.md) | 21 | No |
| 3 | Assets, coordinates, rich text, normalization and records: [E001-T04](tasks/T04-durable-assets.md), [E001-T07](tasks/T07-navigation-grid-capacity.md), [E001-T10](tasks/T10-rich-text.md), [E001-T16](tasks/T16-migration-package-dry-run.md), [E001-T19](tasks/T19-record-tables.md) | 40 | No |
| 4 | Image ingestion, frames, restore and expanded table: [E001-T05](tasks/T05-image-paste-upload.md), [E001-T08](tasks/T08-nested-frames.md), [E001-T18](tasks/T18-backup-restore.md), [E001-T20](tasks/T20-expanded-table-view.md) | 26 | No |
| 5 | Progressive loading, locks, code and cards: [E001-T06](tasks/T06-progressive-images.md), [E001-T09](tasks/T09-shared-locks.md), [E001-T11](tasks/T11-code-blocks.md), [E001-T12](tasks/T12-website-product-cards.md) | 32 | No |
| 6 | Extraction contract and delivered consumer: [E001-T13](tasks/T13-extraction-contract-handoff.md), [E001-T14](tasks/T14-extraction-consumer.md) | 13 | No |
| 7 | Idempotent import and independent rehearsal: [E001-T17](tasks/T17-idempotent-importer.md), [E001-T21](tasks/T21-acceptance-migration-rehearsal.md) | 13 | No |
| 8 | Release and intended HTTPS acceptance: [E001-T22](tasks/T22-release-deployment-acceptance.md) | 5 | Superseded by zntl-local-servers E051-T3 |

Within phase 5, T09 precedes T11; phase 6 runs T13 before T14; phase 7 runs T17
before T21. Each task records all hard edges. Phases are dependency groupings,
not barriers: a task can proceed once its own prerequisites are accepted even
if unrelated siblings or earlier-phase external work are waiting.

First representative import T17 has NO mandatory T10/T11/T19 dependency. Import
only types with actually delivered models/validators/renderers, prioritizing
links/images; preserve unsupported raw items and report owner-accepted losses.
Do not claim rich-text, code or table import before their models exist. Full
T21 acceptance still requires all required features, including rich text/code
and both table views. First useful migration is not full epic completion.

Concurrency follows [Execution route](#execution-route) (superseding the
earlier four-agent cap). Serialize overlapping store/types/canvas/lockfile/test/docs
writes even for independent DAG nodes. Largest phase is 40 points; none >70.
No numeric time/token allowance or budget_minutes field is invented.

### Early user-value milestones

- Usable local baseline: T01-T03 preserve existing boards while measuring a
  leaner package and establishing compatible version handling.
- Image-heavy authoring: T04/T05/T07 deliver durable image paste/upload and
  navigation; T06 improves loading after its own prerequisites. This need not
  wait for record tables, rich text/code or extraction-provider delivery.
- First loss-aware migration: T15/T16 plus T17's actual asset/frame/lock/card/
  backup dependencies deliver a new board from supported records, with retained
  unsupported source records and a reviewed loss report. Table/code/rich-text
  models do not block this milestone. It is not a full-fidelity claim.
- Full replacement: T21 integrates all required directions; zntl-local-servers
  E051-T3 supplies the accepted intended-HTTPS delivery evidence.

Independently reviewed partial deliveries may use the existing infrastructure
owner, without waiting for unrelated phase siblings. The owner's 2026-11-25
decision authorizes internal deployment, partial or full. E051-T3 now records
the accepted URL/deployment outcome; E001-T22 is superseded and is not a pending
delivery task.

## Test strategy

Extend existing just check with Node 22 node:test/CDP/system Chromium. Use real
UI workflows, generated disposable fixtures, owned loopback processes, finite
waits and cleanup. Each task names proposed test files/observable assertions;
these are not files created now. No new framework or self-mirroring test factory.

| Acceptance family | Failing or absent assertion today | Planned coverage |
| --- | --- | --- |
| Versioned/shared model | Old types reject new relations/objects | T03 model test and reload |
| Asset/image/progressive loading | No image asset API/type | T04-T06 asset/image tests |
| Coordinates/frames/locks | Only pan; no frame/lock model | T07-T09 geometry/lock tests |
| Rich text/code/record views | Missing requested controls/types | T10/T11/T19/T20 browser flows |
| New-URL capture | No actual extraction interface | T13 contract + T14 external receipt |
| Export/normalize/import/restore | No migration/restore scripts | T15-T18 roundtrip/loss tests |
| Integrated/performance | Prior check is baseline only | T21 independent measured rehearsal |
| Intended HTTPS/replacement | Source/image checks are not deployment | Accepted zntl-local-servers E051-T3 receipt; E001-T22 superseded |

Preserve initial static exit 2, initial create 403/exit 1, later Host-based
six-step pass, intentional diagnostic failure (exit 1, 16.109 seconds), and
corrected-candidate exit 0 separately, as root AGENTS records. Missing evidence
is NOT_CHECKED. Never substitute server-only calls for UI, fixtures for external
integration, a raw port for deployment or a later PASS for erased failures.

## Execution route

Owner decision, 2026-11-08 (OpenAgents channel): "miro-clone ma zaplanowane
epics, dzialaj nad nimi, mozesz odpalic kilka rownolegle" — execute E001 and
run independent tasks in parallel. This supersedes "no product execution is
authorized" above for app-repository work.

- AO is retired. The sole PO (scope, decisions, acceptance) and the sole DM
  (dispatch, independent verification, integration, push) deliver through
  visible Herdr tabs in the miro-clone workspace. Implementers work in
  worktrees created with `wt-add`; merges go directly to `main` after
  independent review and a passing `just check`.
- Order: T01 first, then each task as soon as its own dependencies are
  accepted (phase 2: T02, T03, T15 in parallel; then onward per records).
- Concurrency: the owner raised the mITX machine cap to 13 working agents
  (Harness request HR-0123). This epic uses at most 5 implementers/verifiers
  at once and checks the machine total before each start. Overlapping writes
  to schema/store/canvas/lockfile/test gate/shared docs stay serialized.
- Still outside this approval (see private DECIDE.md): reading a real Miro
  account/board, retiring the paid Miro subscription. Deployment to the
  internal service follows the standing PO mandate after T21 acceptance;
  E001-T22 was superseded by E051-T3 for the delivered URL/runtime outcome.

### Resume and full delivery (2026-11-25)

Owner decision, 2026-11-25 (OpenAgents channel): "zrealizuj caly ten epic;
wdroz wszystko" — deliver the whole epic and deploy everything. This lifts
the 2026-11-08 pause and authorizes, under the standing PO mandate, all
in-scope implementation, checks, normal push and internal deployment of the
app at its existing internal service. No further production question is
needed for that scope. It does not grant real Miro account access, paid
expenditure or subscription cancellation, and it releases no unrelated HOLD.

- State at resume: 8 of 25 tasks done (T01, T02, T03, T04, T07, T15, T16,
  T24), 53 of 166 points, all on main.
- Order: T18 and T23 in parallel worktrees, then T25, then T05 -> T10 -> T19,
  then every remaining task as its dependencies close.
- Runtime at resume: the internal HTTPS service did not answer (connection
  to port 443 failed, 2026-11-25). An earlier October receipt is not current
  reachability. The infrastructure owner later inspected and delivered the
  route/runtime through E051-T3, which superseded E001-T22. No TLS bypass or
  arbitrary destination/access expansion was used. Canonical registration and
  route repair remain with the current domain/infrastructure owner.

## PO decisions on open defaults (2026-11-08)

Decided by PO under the standing in-scope mandate; reversible; T01 records the
evidence and may propose changes, which PO reviews at T01 acceptance.

1. Frame resize changes only the boundary; children keep their geometry.
2. A mixed locked/unlocked selection refuses the whole geometry operation and
   shows why. A locked child cannot be reparented or moved by a multi-selection
   transform; dropping into a locked frame is refused.
3. Lock/unlock: an explicit toggle in the object toolbar and context menu.
   Long-press unlock stays a later candidate. Lock changes are ordinary
   undo/redo history entries.
4. First rich-text controls: font family, size, bold, italic, text colour;
   formatting applies to the selected text range; notes and standalone text
   share one toolbar. Alignment, lists, links and highlight come later.
5. Fonts: a small set bundled locally (sans, serif, monospace, one handwriting
   style) under OFL/Apache licences; no runtime font CDN. T01 names families.
6. First table slice: editable rows; text, number, date and single-choice
   columns; persistent order; full-page view returning to the same viewport.
7. Libraries: T01 proposes candidates per capability (editor, highlighter,
   table grid, image processing). Criteria: maintained, permissive licence
   (MIT/Apache-2.0/BSD/ISC; OFL for fonts), lazy-loaded, no hosted service.
   A task may install only libraries PO accepted in its task record; copyleft
   or a library outside the list returns to PO.
8. Performance thresholds: T01 proposes them; PO accepts them with T01.

## T01 baseline results (2026-11-08, accepted by PO)

TLDR: the source baseline, shared-model boundary, workload and thresholds are
in [ARCH](../../ARCH.md#source-baseline-e001-t01-2026-11-08); the PO decisions
with source evidence, library candidates and font families are in
[FEATURE-MAP](../../FEATURE-MAP.md#po-decisions-on-defaults-and-t01-evidence-2026-11-08);
new visual choices are proposed rows in [DESIGN](../../../DESIGN.md#decision-ledger).

- Shared versioned-object extension recommended over per-component patches:
  one lock/relation guard in `BoardStore.mutate` instead of 12 separate
  mutation entry points; absolute coordinates kept; saves coalesced per gesture.
- Measured: per-mutation store work grows with document size (0.33 ms at 100
  rectangles, 16.5 ms at 5000 notes, 101 ms at 100 long freehand paths), and a
  drag sends one full-document save per pointer move. T03/T07 must fix both.
  Browser baselines are NOT_CHECKED; T07 captures them first.
- Open for PO at T01 acceptance: `sharp` (LGPL-3.0 libvips binary) versus the
  permissive `@napi-rs/image`; proposed thresholds; Poppins versus Inter; three
  clarifications to decisions 1–3 (no reparent on frame shrink, lock also
  blocks fill/z-order/text/delete, Ctrl+Shift+L shortcut).
- Source defects seen by reading, not reproduced: plain `z` moves the
  selection (`canvas.tsx:498-511`); reset-camera visibility uses `&&`
  (`canvas.tsx:548`); stored text HTML is rendered unsanitized (`text.tsx:61`).
  None is fixed by T01; PO decides whether they join T03/T07/T10 or BACKLOG.
- Proposed wording fix: the TLDR's second paragraph still says AO readiness is
  NOT_CHECKED and no executor is dispatched; Execution route supersedes it.
  Applied by PO after T01 integration.

### PO acceptance of T01 (2026-11-08)

Independent verifier PASS on all five criteria. PO decisions:

- Image processing: `@napi-rs/image` (MIT) accepted for T04/T06; `sharp` rejected
  (LGPL-3.0 libvips binary fails decision 7). Installation re-checks the
  licences of bundled native binaries.
- The workload matrix (100/2000/10000 objects, three viewports, DPR 1/1.25/2,
  seven zoom levels) is accepted as the measurement plan. T07 measures the
  browser baseline first, commits the measurement script, and then proposes
  numeric limits for PO acceptance.
- Board title font: Inter (OFL).
- Clarifications accepted: shrinking a frame does not reparent children; a lock
  also blocks fill colour, z-order, text edits and deletion; shortcut Ctrl+Shift+L.
- Verifier notes routed: F1 (cost table rounding in ARCH) and F2 (browser
  measurements) to T07; F3 (Tiptap 2 vs 3) to T10 at installation; F4 applied.
- Added [E001-T23](tasks/T23-test-and-lint-hygiene.md) (3 points, Medium): split the
  editor browser test, lint `tools/` and `tests/`; epic total 158 points.
- Added [E001-T24](tasks/T24-legacy-remnant-cleanup.md) (3 points, Medium) from the
  T02 report: hosted-SDK remnants, unused packages and public assets; total 161.
- T07 capacity limit: 5000 objects per board, accepted by PO 2026-11-08. Added
  [E001-T25](tasks/T25-incremental-redraw.md) (5 points, High) to redraw only
  changed layers (undo/drag ≤ 100 ms at 2000 objects) and split `canvas.tsx`;
  total 166.
- Libraries pre-approved by PO (2026-11-08), installed only by the owning task
  after a short report of exact version, licence and bundle size: Tiptap
  (current maintained major, open-source extensions only; no Pro/cloud) for
  T10; TanStack Table v8, plus TanStack Virtual only when measured row counts
  need it, for T19; CodeMirror 6 with per-language packages for T11. Legacy
  HTML is converted through the Tiptap schema; DOMPurify (Apache-2.0 option)
  is allowed only if the schema path cannot sanitize. A different package, a
  non-permissive licence or a bundle over twice the T01 estimate returns to PO.
- Write order: T10 and T19 start after T07 is integrated (shared
  types/store/canvas files); T23 runs between T07 integration and T10/T19.
- Source defects routed: `z` moving the selection and camera-reset visibility to
  T07; unsanitized stored text HTML to T10, with sanitizing import in T16/T17.

## Definition of Done

The user can arrange representative images/links, frames, rich text/code and
records; accepted descendant/individual locks hold; undo/redo, asset-backed PNG
and saved reload work. Every source item is accounted for in a reviewed loss
report, including unsupported connectors/frames; retries are idempotent and
nonempty coordinated restore works. Real-source fidelity needs a separately
authorized representative sample, not just generated fixtures.

Final acceptance includes the intended owner-approved HTTPS service and durable
replacement under the existing infrastructure owner, under the owner's
2026-11-25 delivery decision, with data preservation. Until then runtime delivery is NOT_CHECKED.
Independent source/result acceptance and accepted commits/evidence are required
before completing task records. Passing source tests alone is not delivery.

## Subtasks

The 25 records linked above define bounds, proposed local write sets, dependencies,
points, real tests and gating. Each record holds its own status and evidence. [HANDOFF](HANDOFF.md) is the empty-context entrypoint;
[INDEX](../INDEX.md) has one epic row only.

## Risks and GAPS

The 166 points estimate only scoped app-repository tasks. Separately owned
extension and infrastructure implementation is unestimated external work,
not zero and not included in that total. T13 discovers/obtains the relevant
external-owner scope and estimate; zntl-local-servers E051-T3 supplied the
accepted infrastructure delivery receipt. E001-T22 is superseded. No extra task
or runtime gate is introduced here.

No real Miro source, extraction implementation, runtime admission, production
activation or intended HTTPS evidence was accessed during planning. Synthetic
work can proceed independently; genuine external waits hold only dependent
acceptance. Unknown preview/connector/asset coverage requires visible losses,
not a full-fidelity promise.

All tasks are 5 or 8 indicative points. Discovery can change scope/sizing;
update task records, phase/epic totals and route together. Never reduce the
apparent total to select direct execution. The old 65-point sketch is superseded.
Independent plan-content review passed and the content is accepted. Execution
was approved on 2026-11-08 and resumed with full delivery on 2026-11-25.
