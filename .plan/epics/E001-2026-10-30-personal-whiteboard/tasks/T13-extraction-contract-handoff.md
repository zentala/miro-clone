---
formatVersion: 1
id: "E001-T13"
title: "Define extraction contract and hand off external-owner work"
status: "pending"
priority: "high"
type: "improvement"
dependencies: ["E001-T01", "E001-T12"]
epic: "E001"
points: 5
importance: "High"
effort: "medium"
role: "implementer"
executor: "unassigned"
write_set: ["types/extraction.ts", "docs/extraction-contract.md", ".plan/ARCH.md", ".plan/epics/E001-2026-10-30-personal-whiteboard/HANDOFF.md", "tests/extraction-contract.test.cjs", "justfile"]
handoff_ref: "../HANDOFF.md"
verification: ["just check"]
commit: "docs(extraction): [E001-T13] define extraction contract and hand off external-owner work"
completion: "No"
execution: "local-draft-verified-awaiting-po-agreement-and-owner-receipt"
phase: 6
completed_at: null
commits: []
verification_evidence: ["Independent stable-source review 3667: LOCAL DRAFT SOURCE PASS", "In e001-t13 based on accepted main 3c87c8b: node --test --test-concurrency=1 tests/extraction-contract.test.cjs exit 0, 3/3; just check exit 0, 124 Node PASS, 0 FAIL, 1 existing SKIP across 15 summaries, selector-regression PASS; matching artifact .next/standalone/server.js (4,607 bytes, 2026-11-26 18:53:36 +0100). Native full-check output: /tmp/miro-resume-20261125/T13-full-check-native-20261126.txt"]
evidence: []
---
# E001-T13: Define extraction contract and hand off external-owner work

## Outcome

Specify the app's extraction consumer schema and portable external-owner handoff without editing the extension repository.

Serves [PURPOSE](../../../PURPOSE.md): replace paid Miro through a representative personal-board migration.

## Input and source evidence

Read [HANDOFF](../HANDOFF.md), [PLAN](../PLAN.md), [architecture](../../../ARCH.md),
[feature map](../../../FEATURE-MAP.md) and the completed dependency records first.
Current-source references are baseline evidence; entries marked planned do not exist yet.

- `.plan/ARCH.md`
- `.plan/FEATURE-MAP.md`
- `types/extraction.ts (planned in T12)`
- `app/board/[boardId]/_components/product-card.tsx (planned in T12)`

## Bounds and proposed write scope

No external clone/edit/provider invocation, new browser daemon, user-profile copying or account access is authorized here. Do not create a duplicate queue in this app for the external implementation.

The frontmatter write_set is a repo-relative proposal for this app only, not current
authorization. Confirm actual impacted paths, dependency results and compatible filesystem
permissions when dispatched. Add no foreign-repository paths. Serialize overlapping
writes to schema/store/canvas, package lockfiles, test gate and shared documents.

## Acceptance criteria

- [ ] Define versioned request/result/error states, exact URL/product variant preservation and local-asset handoff for a URL with no previously saved record.
- [ ] Distinguish reusable extraction functions/schema from DOM-dependent execution; compare ordinary fetch, extension capture and only-if-justified bounded shared headless jobs.
- [ ] Give the existing zntl-chrome owner a bounded handoff with inputs, acceptance and expected delivery receipt; no path in its repository is in this task's write_set.
- [ ] Document access/network/session boundaries and fallback behavior; any challenge or unavailable source remains an explicit unsupported/offline result.
- [ ] Local contract work can finish while external implementation waits; T14 integrated PASS requires the owning external executor's actual capability/receipt.

## Independent verification

An independent verifier inspects the actual diff and observable results against the
criteria above. The implementer does not certify its own source. Preserve every FAIL,
command exit and correction; unknown/unperformed behavior stays NOT_CHECKED.

Tests: extend the existing Node 22 node:test/CDP approach at `tests/extraction-contract.test.cjs`.
Use disposable databases/assets and generated fixtures; connect meaningful assertions
to the acceptance criteria, include them in the existing just check where critical,
and do not introduce a new framework or tests that merely mirror implementation.

## Extension owner receipt (2026-11-25)

The zntl-chrome owner accepted the capability as its epic E103 (draft contract
v1 in that repository, `.plan/epics/E103-2026-11-25-board-product-extraction/CONTRACT.md`).
Inputs for this task: the board calls the extension through
`externally_connectable` from `https://miro.internal` only; the board reads the
extension ID from its own configuration (no fixed manifest key); extension
results are `found`, `not_found`, `unsupported`, `busy`, `failed`, while
`pending` and `browser_offline` are board-side states; one extraction at a time
with a 45 s budget; image as a data URL up to 2 MiB. The final contract version
is agreed between both POs when this task starts; a change is an E103
amendment. T14 needs a product URL on a host an adapter supports.

## Known gating and evidence

External owner/capability is NOT_CHECKED during planning. Lack of external delivery holds actual integration, not this bounded consumer contract.

Current state: pending; completion No. A local app-only draft has source and existing-check PASS evidence, but final-version agreement by the miro-clone PO remains pending, including review of the documented owner-source/CONTRACT price discrepancy. The actual external handoff and consumer receipt remain NOT_CHECKED. No external repository work, integration, push or deployment is claimed. The T13 check also left two tracked `tests/capacity/t05-visual-review-{wide,narrow}.png` files modified in its worktree; preserve them separately from the six draft paths, with no UI/image acceptance claim. Points estimate scope, not a numeric time/token limit.
For real data, access or production, preserve separate existing approval/backup boundaries.

## PO agreement on the local contract (2026-11-30)

Disposition by po-miro (in-scope local PO agreement; the owner CONTRACT names
po-miro as the party agreeing final wording). Checked against sources, not reports:

- Local consumer on `main` (00d19da; contract commits 9ab4f01, 79e92bf):
  `types/extraction.ts:27-37` (`price?`/`currency?` strings), `:47-58` (ten error
  codes), `:60-62` (`found` requires `product` and `image`; failures carry only
  `error`), `:89-117` (validator rejects conflicting fields), `:120-129` (app status
  mapping). Evidence: source review rounds 1-6 PASS
  (`.plan/pm/reports/e001-t13-review-rounds.md`), focused contract test 4/4, full
  `just check` exit 0 on 79e92bf/9ab4f01; one combined-source full check exit 1 in
  `tests/rich-text.test.cjs:513` stays recorded.
- Owner source, zntl-chrome cdee77b6:
  `src/modules/shopping-favorites/scrapers/types.ts:8-12` has `price?: string`,
  `currency?: string`. Owner `CONTRACT.md:42` example shows `"price": 0` (number);
  last changed edab93df (2026-11-25). The ten error codes in `CONTRACT.md:66-70`
  match the local union.

Decision (DECIDE option A): the local v1 consumer follows the owner source; price
and currency are optional strings. The numeric example is an owner documentation
defect, not a contract change. The status mapping `found->ready`,
`not_found/unsupported->unsupported`, `busy/failed->error`,
`pending->pending`, `browser_offline->offline` is accepted, and the app-internal
ExtractionStatus/event API stays separate from E103 outcomes. The source comment
"pending agreement by the local app PO" at `types/extraction.ts:119` is now stale;
update it with the next T13/T14 source change, not as a separate task.

True remaining prerequisites (not resolved here, owned by zntl-chrome):
1. Origin: `CONTRACT.md:5,12-13` allows only `https://miro.internal`. Since
   E051-T3 the app runs at `https://miro.mitx.lan`, so a real request from the
   board would get `origin_not_allowed`. The owner must amend the allowed origin
   (and any `externally_connectable` match) before T14 can pass.
2. Fix the `price` example in `CONTRACT.md:42`.
3. The owner's implementation and receipt (E103 T01-T03); NOT_CHECKED.
Both notes are filed in zntl-chrome `.plan/BACKLOG.md` (allowed cross-repo backlog
write); no handoff to an owner session, no external source write, no contract
amendment by po-miro. T13 stays pending, completion No.

Delivery: actual changed paths, exact check results and failures, user-visible result,
limitations and independent review evidence. Attach accepted commits/evidence only after
verified integration. No unsupported PASS or automatic deployment claim.
