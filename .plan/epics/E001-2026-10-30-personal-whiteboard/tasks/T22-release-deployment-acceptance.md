---
formatVersion: 1
id: "E001-T22"
title: "Coordinate release and independently accept intended HTTPS service"
status: "superseded"
priority: "high"
type: "docs"
dependencies: ["E001-T21"]
epic: "E001"
points: 5
importance: "High"
effort: "medium"
role: "release-coordinator"
executor: "unassigned"
write_set: ["docs/release.md", "README.md", "CHANGELOG.md", ".plan/epics/E001-2026-10-30-personal-whiteboard/JOURNAL.md"]
handoff_ref: "../HANDOFF.md"
verification: ["git diff --check"]
commit: "docs(release): [E001-T22] coordinate release and independently accept intended HTTPS service"
completion: "No"
execution: "not-dispatched"
phase: 8
completed_at: null
commits: []
verification_evidence: []
evidence: []
---
# E001-T22: Coordinate release and independently accept intended HTTPS service

## Outcome

Close the product outcome at the intended owner-approved HTTPS service, including durable replacement, through the existing infrastructure owner rather than stop at source checks.

Serves [PURPOSE](../../../PURPOSE.md): replace paid Miro through a representative personal-board migration.

## Input and source evidence

Read [HANDOFF](../HANDOFF.md), [PLAN](../PLAN.md), [architecture](../../../ARCH.md),
[feature map](../../../FEATURE-MAP.md) and the completed dependency records first.
Current-source references are baseline evidence; entries marked planned do not exist yet.

- `Dockerfile:16`
- `lib/sqlite.ts:11`
- `README.md`
- `.plan/ARCH.md`

## Bounds and proposed write scope

This task owns app release docs and receipt only, not infrastructure writes. Internal production activation is authorized by the owner's 2026-11-25 decision (PLAN, Execution route). No image publication, direct code copy, account operations or automatic subscription cancellation.

The frontmatter write_set is a repo-relative proposal for this app only, not current
authorization. Confirm actual impacted paths, dependency results and compatible filesystem
permissions when dispatched. Add no foreign-repository paths. Serialize overlapping
writes to schema/store/canvas, package lockfiles, test gate and shared documents.

## Acceptance criteria

- [ ] Provide app release instructions/receipt for the verified forge revision, schema compatibility, data/asset paths and rollback; do not claim an automatic deployment pipeline already exists.
- [ ] Hand exact app requirements to the existing infrastructure owner/session. Only that owner changes infrastructure; no compose/domain/server path is in this write_set.
- [ ] Under the owner's 2026-11-25 delivery decision, use the forge-backed accepted update route, preserve existing database/assets/unrelated services and verify a fresh backup before real-data changes.
- [ ] An independent verifier opens the intended HTTPS URL and checks delivered critical workflows plus persistence after replacement; source tests or a raw local port are not deployment acceptance.
- [ ] Record sanitized observable results in app docs; the actual URL, machine/access details and operational receipt remain with the private infrastructure owner. Without its delivery/approval, keep runtime acceptance NOT_CHECKED.

## Independent verification

An independent verifier inspects the actual diff and observable results against the
criteria above. The implementer does not certify its own source. Preserve every FAIL,
command exit and correction; unknown/unperformed behavior stays NOT_CHECKED.

Tests: independent owner-approved HTTPS workflow and replacement-persistence checks
with the infrastructure owner; no app test framework or runtime change in this record.
A documentation diff check does not certify production delivery.

## Known gating and evidence

T21 acceptance plus actual infrastructure-owner uptake, backup and reachable HTTPS evidence are required. Observed 2026-11-25: the internal HTTPS service refused connections on port 443 (curl exit 7); an earlier October receipt is not current reachability. The infrastructure owner inspects the actual route/runtime; no TLS bypass and no arbitrary destination or access expansion; ordinary canonical registration or route repair for this service goes through its current (2026-11-25) domain/infrastructure owner, not an assumed October machine. If unavailable, report the true missing input; do not invent a second queue or mark completed.

Current state: superseded by zntl-local-servers E051-T3; completion No (superseded,
not independently executed). Points estimate scope, not a numeric time/token limit.
For real data, access or production, preserve separate existing approval/backup boundaries.

## Operator route update (2026-11-30)

`po-zntl-local-servers` relayed the operator's E001-T22 answer: “zmiana; uzyj
miro.mitx.lan co mozesz wystawic z teg kompa, zmieamy url aplikacji na lokalny”.
No router entry is requested. The infrastructure owner has E051 T2 to add
`miro.mitx.lan` and redirect `miro.internal`; after T2 is live, its PO will send
E051 T3 for this repository to change the app URL to `https://miro.mitx.lan`.
That T3 replaces E001-T22. Keep this task pending and do not change DNS, app
configuration, or deployment before the T3 handoff arrives.

## Supersession disposition (2026-11-30)

The zntl-local-servers PO confirms E051-T3 and 022-T3 are done. E051-T3
supersedes this task: the app source is deployed at `https://miro.mitx.lan`,
the live browser save and persistence check passed, and
`https://miro.internal/<path>` redirects to the new host. The PO reports the
infrastructure gitlink commit `d5d9dce2` is on `origin/master`, its full gate
exited 0, and independent review passed. The miro-clone browser/runtime receipt
and screenshots are in
`miro-clone/.plan/pm/reports/e051-t3-runtime-acceptance.md`.

E001-T22 itself was not executed as a separate task; retain completion `No`
and do not dispatch it. This disposition supersedes the earlier route-update
instruction to keep T22 pending until the T3 handoff.

Delivery: actual changed paths, exact check results and failures, user-visible result,
limitations and independent review evidence. Attach accepted commits/evidence only after
verified integration. No unsupported PASS or automatic deployment claim.
