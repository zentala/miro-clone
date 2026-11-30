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

Delivery: actual changed paths, exact check results and failures, user-visible result,
limitations and independent review evidence. Attach accepted commits/evidence only after
verified integration. No unsupported PASS or automatic deployment claim.
