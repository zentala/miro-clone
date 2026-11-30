---
formatVersion: 1
id: "E001-T12"
title: "Add local website and product cards independent of extraction"
status: "done"
priority: "high"
type: "feature"
dependencies: ["E001-T05"]
epic: "E001"
points: 8
importance: "High"
effort: "large"
role: "implementer"
executor: "t12-impl (Herdr w5F:p6)"
write_set: ["types/canvas.ts", "types/board.ts", "types/extraction.ts", "app/board/[boardId]/_components/product-card.tsx", "app/board/[boardId]/_components/layer-preview.tsx", "app/board/[boardId]/_components/canvas.tsx", "store/use-board-store.ts", "lib/assets.ts", "lib/document-version.ts", "lib/document-migrations.ts", "tests/product-cards.test.cjs", "tests/document-model.test.cjs", "tests/critical-editor.test.cjs", "justfile", "DESIGN.md"]
handoff_ref: "../HANDOFF.md"
verification: ["just check"]
commit: "feat(whiteboard): [E001-T12] add local website and product cards independent of extraction"
completion: "Yes"
execution: "Implemented and independently reviewed on the accepted T10 base. The integrated source passed focused tests, the final just check, and independent wide/narrow visual inspection. Commits 7b442c5 and a8293c9 were fast-forwarded to main and pushed; private plan records and foreign PNGs stayed local."
phase: 5
completed_at: "2026-11-26"
commits: ["a8293c9", "7b442c5"]
verification_evidence:
  - "Focused: node --test --test-concurrency=1 tests/assets.test.cjs tests/backup-restore.test.cjs tests/board-store.test.cjs tests/product-cards.test.cjs; exit 0, 21 PASS, 0 FAIL; /tmp/miro-e001-t12-four-focused-20261126-attempt1.log"
  - "Full gate: just check; exit 0, 121 PASS, 0 FAIL, 1 existing container skip; /tmp/miro-e001-t12-final-just-check-20261126-attempt5.log"
  - "Build artifact: .plan/worktrees/e001-t12-integrated/.next/standalone/server.js (4,618 bytes)"
  - "Independent visual review: /tmp/miro-t12-visual-20261126-attempt1/T12-current-card-wide.png and T12-current-card-narrow.png; PASS at 1280x900 and 390x844"
  - "Delivery: main and origin/main both 7b442c51b5d351d8a5b8884ab4425afeb0c385bd"
evidence: []
---
# E001-T12: Add local website and product cards independent of extraction

## Outcome

Render durable URL/product cards with local images and manual fallback so unavailable extraction does not block board editing.

Serves [PURPOSE](../../../PURPOSE.md): replace paid Miro through a representative personal-board migration.

## Input and source evidence

Read [HANDOFF](../HANDOFF.md), [PLAN](../PLAN.md), [architecture](../../../ARCH.md),
[feature map](../../../FEATURE-MAP.md) and the completed dependency records first.
Current-source references are baseline evidence; entries marked planned do not exist yet.

- `types/canvas.ts:12`
- `types/board.ts`
- `app/board/[boardId]/_components/image.tsx (planned in T05)`
- `lib/assets.ts (planned in T04)`

## Bounds and proposed write scope

UI can use explicit synthetic metadata fixtures, but must not claim real extraction integration. Full scraper/browser runtime and arbitrary account-session capture are excluded.

The frontmatter write_set is a repo-relative proposal for this app only, not current
authorization. Confirm actual impacted paths, dependency results and compatible filesystem
permissions when dispatched. Add no foreign-repository paths. Serialize overlapping
writes to schema/store/canvas, package lockfiles, test gate and shared documents.

DM scope release, 2026-11-26: T12 may minimally update the versioned document
type and migration layer in `lib/document-version.ts` and
`lib/document-migrations.ts`, plus `tests/document-model.test.cjs`, so durable
product-card asset references survive reload/undo/redo. T12 may update existing
asset reference counting in `lib/assets.ts` if needed for card references.
Preserve v1/v2 loading and unknown-future-version rejection; use synthetic
fixtures only and never migrate or mutate real user data. T08 shares version,
type and store paths and remains serialized behind this task.

## Acceptance criteria

- [x] Pasting a previously unknown URL can create a usable card with exact source URL and a readable raw-URL fallback, without any saved extension item.
- [x] Store thumbnail/screenshot assets locally where permitted; retain product variant/source mapping through reload/undo/redo.
- [x] Retry/refresh and manual title/image editing follow an explicit merge policy that does not overwrite user edits silently; asynchronous refresh of a previously ready card visibly enters pending before dispatch, then completion/failure/fallback sets the final status while merging the latest stored manual fields.
- [x] Pending/offline/unsupported extraction is visible; synchronous dispatch failure is not overwritten by pending; moving, editing and exporting the rest of the board still works.
- [x] Integrate shared lock checks present after T09 without creating a second card-specific protection rule.

## Independent verification

An independent verifier inspects the actual diff and observable results against the
criteria above. The implementer does not certify its own source. Preserve every FAIL,
command exit and correction; unknown/unperformed behavior stays NOT_CHECKED.

Tests: extend the existing Node 22 node:test/CDP approach at `tests/product-cards.test.cjs`, `tests/critical-editor.test.cjs`.
Use disposable databases/assets and generated fixtures; connect meaningful assertions
to the acceptance criteria, include them in the existing just check where critical,
and do not introduce a new framework or tests that merely mirror implementation.

## Known gating and evidence

T05 image ingestion first. T13 formalizes the consumer contract and T14 proves actual external integration.

Current state: done; completion Yes. Preserve earlier failed integrated gates as
campaign history; the final integrated gate and visual acceptance passed.
Points estimate scope, not a numeric time/token limit.
For real data, access or production, preserve separate existing approval/backup boundaries.

Delivery: actual changed paths, exact check results and failures, user-visible result,
limitations and independent review evidence. Attach accepted commits/evidence only after
verified integration. No unsupported PASS or automatic deployment claim.
