---
formatVersion: 1
id: "E001-T19"
title: "Add typed record tables and an embedded board view"
status: "pending"
priority: "medium"
type: "feature"
dependencies: ["E001-T03"]
epic: "E001"
points: 8
importance: "Medium"
effort: "large"
role: "implementer"
executor: "unassigned"
write_set: ["types/record-table.ts", "types/canvas.ts", "types/board.ts", "lib/record-tables.ts", "app/board/[boardId]/_components/record-table.tsx", "app/board/[boardId]/_components/layer-preview.tsx", "store/use-board-store.ts", "tests/record-tables.test.cjs", "tests/critical-editor.test.cjs", "justfile", "DESIGN.md", "package.json", "package-lock.json"]
handoff_ref: "../HANDOFF.md"
verification: ["just check"]
commit: "feat(whiteboard): [E001-T19] add typed record tables and an embedded board view"
completion: "No"
execution: "not-dispatched"
phase: 3
completed_at: null
commits: []
verification_evidence: []
evidence: []
---
# E001-T19: Add typed record tables and an embedded board view

## Outcome

Create a stable dataset model and editable embedded grid, distinct from a rich-text table.

Serves [PURPOSE](../../../PURPOSE.md): replace paid Miro through a representative personal-board migration.

## Input and source evidence

Read [HANDOFF](../HANDOFF.md), [PLAN](../PLAN.md), [architecture](../../../ARCH.md),
[feature map](../../../FEATURE-MAP.md) and the completed dependency records first.
Current-source references are baseline evidence; entries marked planned do not exist yet.

- `types/canvas.ts:12`
- `types/board.ts`
- `store/use-board-store.ts`
- `package.json`

## Bounds and proposed write scope

First field slice/library remain explicit choices. No formulas, relations, multi-user system or arbitrary screenshot columns as automatic requirements. Proposed package paths do not authorize installation.

The frontmatter write_set is a repo-relative proposal for this app only, not current
authorization. Confirm actual impacted paths, dependency results and compatible filesystem
permissions when dispatched. Add no foreign-repository paths. Serialize overlapping
writes to schema/store/canvas, package lockfiles, test gate and shared documents.

## Acceptance criteria

- [ ] Rows/columns have stable IDs, typed values and persistent order; edits round-trip through SQLite without duplicating the underlying dataset.
- [ ] Implement the reviewed first slice of text/number/date/single-choice fields and validation; keep unselected field types explicitly unsupported.
- [ ] Use a reviewed grid/table library suitable for record datasets, not a rich-text table mistaken for a record database.
- [ ] Embedded editing, undo/redo and reload preserve values/order; existing drawing remains usable and lock enforcement is integrated when available.
- [ ] Assignee, if selected, is a personal label; it does not restore accounts/collaboration.

## Independent verification

An independent verifier inspects the actual diff and observable results against the
criteria above. The implementer does not certify its own source. Preserve every FAIL,
command exit and correction; unknown/unperformed behavior stays NOT_CHECKED.

Tests: extend the existing Node 22 node:test/CDP approach at `tests/record-tables.test.cjs`, `tests/critical-editor.test.cjs`.
Use disposable databases/assets and generated fixtures; connect meaningful assertions
to the acceptance criteria, include them in the existing just check where critical,
and do not introduce a new framework or tests that merely mirror implementation.

## Known gating and evidence

T03 model/version first. T20 supplies the second view; T17 imports only actually supported table semantics.

Current state: pending; completion No; no executor dispatched and no verification
evidence collected for this task. Points estimate scope, not a numeric time/token limit.
For real data, access or production, preserve separate existing approval/backup boundaries.

## PO disposition (2026-11-30)

- Delivered on `main` (non-UI slice): typed record-table model, SQLite persistence,
  validation, history and schema v6 (commits 6d2c401..7ca0ca0, full `just check`
  exit 0 at 7ca0ca0). T19 as a whole stays pending; completion No.
- Visible UI is gated by an operator-accepted mockup in the real app (PO skill;
  DECIDE.md item 2026-11-29). DM dispatched an embedded-UI author before that gate;
  its uncommitted candidate in `.plan/worktrees/e001-t19-embedded-ui-20261130`
  is HELD: not accepted, not integrated, no further source work on it. Its full
  `just check` exit 1 (W2 active requests) and isolated W2 exit 1 (5,377 ms vs
  4,000 ms) remain recorded failures.
- W2 baseline (2026-11-30, dm-miro, verified by PO from the log): exact `main`
  00d19da, isolated `tests/progressive-images.test.cjs` exit 0, 6/6, W2 first fit
  2,931.7 ms, 800/800 loads and decodes, 0 active/failed requests
  (`/tmp/miro-t19-progressive-main-00d19da-npmci.log`). An earlier baseline attempt
  failed only because dependencies were missing (environment, no W2 evidence).
  The held UI candidate is therefore implicated in both W2 failures; no specific
  defect is established. Any UI delivery after the mockup is accepted must pass
  W2 inside the full `just check` and explain or remove the candidate's W2 effect.
- Mockup commissioned to the persistent UX designer `ux-miro` (Claude Fable,
  w5P): [brief](../../../po/BRIEF-2026-11-30-t19-mockup.md). After the operator's
  explicit acceptance, PO records the exact words, mockup link and accepted scope
  here, then hands the UI delivery to DM (the held candidate may be reused only
  where it matches the accepted mockup).

## Mockup presented (2026-11-30)

ux-miro served the mockup on branch `mockup/ux-designer` (local, not pushed, not
merged) at https://mockup.miro.mitx.lan/board/145b22e6-75ab-448c-8709-6d1a56773ea7
with synthetic data; 24 screenshots in `.plan/design/mockups/2026-11-30-t19/`;
designer memory `.plan/design/` (private). Variants: cell entry A (select then edit,
recommended) or B (edit at once, drag tab); row height 36 px (recommended) or 28 px.
OpenAgents Design thread post NOT_CHECKED (no designer identity or credential on
mITX). PO presented it on https://plans.harness.internal/miro-t19-mockup/
(source `.plan/reports/2026-11-30-t19-mockup/page/`). Operator acceptance: pending.
Known items for delivery: table delete leaves its dataset; duplicate shares one
dataset; W2 must pass in the full gate.

## Operator feedback round 1 (2026-11-30)

Relayed by dm-miro/ROOT; not mockup acceptance (DECIDE d1129t19 stays open).
Operator words: "Ogólnie super; chciałbym żebyś nad tym tylko się zastanowił nad
tym co wystaje z tabeli; chciałbym zobaczyć jak to jest w innych miejscach; kolor
na razie tylko, ikonę później ale ikona-ready." Observation: the table must be
selected before the add controls, translucent pluses and row handles work; the
operator tries to catch them and is unsure.

- Accepted functional scope (operator request): single-choice options get a
  selectable colour now; the option representation is icon-ready; no icon picker,
  icon set or framework now. Icons are future scope.
- Open (operator has not chosen): placement and attachment of pluses and row
  handles, selection/hover discoverability, outer border or background of the
  table, the white "Table" handle above blue headers. ux-miro assesses first
  ([brief](../../../po/BRIEF-2026-11-30-t19-feedback-r1.md)); no layout change
  until the operator chooses.
- Assessment delivered by ux-miro and published by PO:
  https://plans.harness.internal/miro-t19-ux-ocena/ (source
  `.plan/reports/2026-11-30-t19-ux-assessment/page/`). Key finding: a click in the
  8 px gap between the table and its add bars deselects the table. Options O1-O4
  (controls) and R1-R3 (framing); recommendation O2 + R2 with variant A and 36 px
  rows. Operator choice pending.
- Option colours served in the mockup (ux-miro commit 78cf13b on
  `mockup/ux-designer`, not pushed): option shape `{ id, label, color?: palette
  name (gray default), icon?: string reserved }`; picker in the column menu; label
  contrast 6.38-13.34:1 light. Shown on https://plans.harness.internal/miro-t19-mockup/.
  Design decisions 14-16 proposed in `.plan/design/decisions.md`.

## Operator direction round 2 (2026-11-30)

Relayed by dm-miro/ROOT; a direction for the revision, not acceptance of the
mockup and not permission to integrate the held candidate. Operator words:
"wolałbym żeby to było częścią ramki która okala tę tabelę tych uchwyty i przyciski
żeby to tworzyło spójnie jakąś wizualną całość; rozszerzone obramowanie ... ma
wbudowane te rzeczy." Preferred direction: an extended table frame (a narrow band
around the table) holds the pluses, row handles and table handle as one visual
whole; the frame is selected and grabbed directly; frame-level table operations
are separate from cell editing; cell click is not a prerequisite for frame
controls. Still in force: comparable-product analysis, consistent header/outer
boundary, option colours now and icon-ready later. Routed to ux-miro (w5P:p1Y)
with [round 2 brief](../../../po/BRIEF-2026-11-30-t19-feedback-r2.md).

## Round 2 served and operator feedback round 3 (2026-11-30)

- Round 2 served by ux-miro (commit 395a433 on `mockup/ux-designer`, not pushed):
  24 px white band with shadow holds table handle, row handles and full-strip add
  controls 0 px from the grid; band press selects and drags; grid click edits; first
  click works on an unselected table; icons 4.74:1. Open variant V3: frame controls
  on hover/selection (recommended) or always. Published on
  https://plans.harness.internal/miro-t19-ux-ocena/ (round 2 section on top).
- Operator feedback round 3 (relayed by dm-miro/ROOT), not acceptance of the mockup
  or the held candidate: (1) reuse the app's existing colour picker (text/highlight
  controls) instead of a possible bespoke one, verified from source first;
  (2) close the top/header border like the sides and bottom, strongly preferred;
  (3) consider a real bottom-right diagonal resize grip with defined resize
  semantics, no fake affordance; (4) table title rename and table-level actions
  must be discoverable; (5) content-fit default height, no large blank body.
  Integral frame direction, option colours and icon-ready shape remain. Routed to
  ux-miro with [round 3 brief](../../../po/BRIEF-2026-11-30-t19-feedback-r3.md).
- Round 3 served (commit de343f8 on `mockup/ux-designer`, not pushed), PO checked
  the picker evidence on `main`: `color-picker.tsx:12,41` (fill palette),
  `custom-color-picker.tsx:26` (hex popover), `rich-text-editor.tsx` native
  `type="color"` input. The round 1 table used its own swatch; now it reuses the
  fill palette's exported `ColorSwatch` with 8 named colours (a free colour cannot
  guarantee chip contrast). Header/top outline closed. Bottom-right grip resizes
  the table box (width shared by columns, min 120 px each; height in whole rows,
  never taller than content; one undo per drag). Table name was missing from the
  model: optional `RecordTable.name` (default "Table"), click-to-rename title and a
  "..." menu (rename, add row/column, lock, delete with dataset). Content-fit
  height: 0 px blank under four rows. Open variant V3 (controls on hover/selection
  vs always). Delivery scope notes: `RecordTable.name` is a model addition; the
  rich-text native colour input is a separate finding for DM, not T19 scope.

## Operator acceptance and delivery release (2026-11-30)

Operator (relayed by ROOT): „Trzeba zwiększyć z lewej i od góry ten rozmiar i wtedy
też napis tabeli się trochę zwiększy. Trzeba to poprawić i tyle ... Zrób tę małą
poprawkę i wdrażaj to.” Record: `.plan/backlog/2026-11-30-table-mockup-accepted.md`.
Mockup round 3 (`mockup/ux-designer` de343f8) is accepted with variant V3-1 and
36 px rows, plus one fix: top and left bands equal to right and bottom, including
corners, with the title using the space. Exploratory divider lines are out. No
further visual approval needed. DECIDE d1129t19 closed. Released to dm-miro with
[UI delivery handoff](../../../po/HANDOFF-2026-11-30-t19-ui-delivery.md); the held
candidate in `e001-t19-embedded-ui-20261130` is superseded.

## Repair ceiling reached (2026-12-01)

The round-3 delivery incident reached 20/20 failed cycles (ledger
`.plan/investigations/2026-11-30-e001-t19-round3-delivery.md`). Last attempt exit 1:
product checks passed (last-pixel wheel handoff, Ctrl/Meta zoom, locked minimum
width on classic 15 px and overlay tracks, 24 px bands, no writes on reload), then
the test timed out waiting for "Table actions" after reload without a hover or
selection step (the control shows on hover/selection by design); no product
verdict. Candidate parked with evidence in `.plan/pm/reports/e001-t19-cycle20-retained/`.
Nothing integrated, pushed or deployed. Operator decision d1201t19-ceiling presented
on https://plans.harness.internal/miro-t19-limit/ (source
`.plan/reports/2026-12-01-t19-limit/page/`); PO recommends A: at most 5 more cycles
in the same incident, then R4 and the full gate before release.

## Operator ceiling amendment (2026-12-01)

Operator answered exactly „tak” to option A of d1201t19-ceiling (relayed by ROOT):
at most 5 more failed cycles in the same incident; total ceiling 25, 20 used; all
20 failures stay on record; no reset or split. Resume from the parked candidate
with a hover/selection step before "Table actions", then independent Codex review
R4, full `just check` including W2, integration, backup, Miro-only deployment and a
live synthetic board check. All other limits remain.

## Second ceiling reached (25/25, 2026-12-01)

R4-R6 reviews passed and the full gate on 74bc8c1 passed the T19 matrix and W2,
but `tests/rich-text.test.cjs:307` failed. Isolated in the same shell: main 35a5fe2
5/5, candidate 4/5. A reviewed passive observer shows trusted pointer pairs reach
the note in both, but the candidate emits no click/dblclick and opens no editor: a
reproducible T19 regression in note/text editing; root cause not established.
Evidence `.plan/pm/reports/e001-t19-rich-text-diagnostic/`. Nothing integrated,
pushed or deployed; main and origin/main at 35a5fe2. Operator decision
d1201t19-ceiling-25 presented on https://plans.harness.internal/miro-t19-limit/;
PO recommends A: at most 5 more cycles (total 30), root cause first.

Delivery: actual changed paths, exact check results and failures, user-visible result,
limitations and independent review evidence. Attach accepted commits/evidence only after
verified integration. No unsupported PASS or automatic deployment claim.
