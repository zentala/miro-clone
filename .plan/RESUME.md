# miro-clone — how to resume (OpenAgents wind-down, 2026-12-06)

## TLDR

miro-clone is a single-user, self-hosted fork of `jatin1510/miro-clone`
(Next.js + SQLite, no login, no Convex/Clerk/Liveblocks) that should replace
the paid Miro. Epic E001 has 19 of 25 tasks done (130 of 166 points). Open:
T19 record tables (UI candidate held because it breaks double-click editing of
notes), T20 (after T19), T13/T14 (wait for the zntl-chrome extension owner)
and T21 (needs one real Miro board). The private plan files (STATE, DECIDE,
BACKLOG, role memory, reports) are not in this public repository; they are in
the private Gitea repository `zentala/miro-clone-plan`, and unmerged code is
in the private Gitea repository `zentala/miro-clone-snapshots`.

## OpenAgents thread "miro customization" (channel-8c9a4b59)

What the operator asked:

- 2026-10-27: the thread began with Pixelfed on a `zentala.pl` subdomain
  through Cloudflare. That work, the Cloudflare skill and the diagrams.net
  idea (`diagram.internal`, one shared MCP) belong to `zntl-local-servers` and
  Harness, not to this repository.
- 2026-10-29: host `jatin1510/miro-clone`, then fork it, clone it to
  `~/code/miro-clone`, drop login, Convex and Liveblocks, and run it for one
  person on SQLite. Goal: move the operator's Miro boards here and stop paying
  for Miro.
- 2026-10-30: priorities are frames that carry content, tables with a table
  view, images that load progressively (gradient, small, large on zoom), link
  and product cards (Allegro/AliExpress through the zntl-chrome scrapers),
  code blocks (resize, line numbers, lock) and locking of frames and elements.
  Two Miro exports were analysed: the RTB canvas data is encrypted binary and
  the PDFs are raster, so only the images can be recovered.
- 2026-11-25: "zrealizuj cały ten epic; wdróż wszystko" — full delivery and
  internal deployment approved.
- 2026-11-30: route is `https://miro.mitx.lan` (operator choice instead of
  `miro.internal`); table mockup round 3 accepted with one fix: the same
  frame band width on every side.

Done and live:

- T01–T12, T15–T18, T23–T25 are done and on `main` (see the task files).
  T22 was replaced by the infrastructure release in `zntl-local-servers`.
- The app ran at `https://miro.mitx.lan`; board data survived a container
  recreate (2026-11-30). On 2026-12-06 the address answered HTTP 503. Nobody
  restarted or checked it further; the runtime belongs to `zntl-local-servers`.

Open:

- **T19 record tables (8p).** Data model and storage are on `main`. The UI
  candidate (branch `feat/e001-t19-round3-delivery`) has the accepted 24 px
  frame on all sides and passes the T19 matrix and the capacity test, but
  `tests/rich-text.test.cjs:307` fails: double-clicking a note no longer opens
  the editor (main passes 5/5, candidate 4/5). Root cause unknown. The work
  stopped at the operator's limit of 25 repair cycles. Log:
  `.plan/investigations/2026-11-30-e001-t19-round3-delivery.md`; evidence:
  `.plan/pm/reports/e001-t19-rich-text-diagnostic/` (private plan repo).
- **T20 expanded table view (5p)** waits for T19.
- **T13/T14 extraction contract and consumer (13p)** wait for the zntl-chrome
  owner to implement and confirm its epic E103 (T01–T03). The local v1
  contract was agreed on 2026-11-30.
- **T21 migration rehearsal (5p)** needs read access to one real Miro board.

Decisions waiting for the operator (private `DECIDE.md`):

1. `d1201t19-ceiling-25` — allow up to 5 more repair cycles (30 total) on T19,
   root cause first. Recommendation: yes.
2. Read-only access to one representative real Miro board for T15–T17/T21.
   Recommendation: grant it when T21 starts.
3. Cancel the paid Miro subscription. Recommendation: decide after T21.
4. One security review item from 2026-11-25 (details only in the private
   `DECIDE.md`). Recommendation: review and rotate as described there.

## Saved and unsaved work (2026-12-06)

- `main` = `origin/main` (35a5fe2) plus this resume commit.
- Uncommitted files in the main checkout (E001 `JOURNAL.md` +139 lines and
  `tasks/T19-record-tables.md` +134 lines with the latest T19 history, two
  regenerated test PNGs, `.playwright-mcp/` logs) are saved on
  `snapshot/mitx-2026-12-06/main` in `zentala/miro-clone-snapshots`.
- Branches that existed only on mITX are pushed under the same names to
  `zentala/miro-clone-snapshots`: `feat/e001-t19-round3-delivery` (T19
  candidate), `review/e001-t19-round3-r1`, `mockup/ux-designer` (table mockup
  round 3), `e001/t12-website-product-cards`.
- Uncommitted changes in worktrees are saved as
  `snapshot/mitx-2026-12-06/<worktree-name>` in the same repository. Most are
  regenerated test PNGs and JOURNAL notes; `e001-t13` holds an older
  extraction-contract draft, `e001-t19-chromium-startup-diagnostic` a test
  setup change.
- The private `.plan/` files (everything gitignored here, about 20 MB) are in
  `zentala/miro-clone-plan`. `.plan/worktrees/` and build output are not saved.

## How to resume

1. Clone this repository. Clone the private `zentala/miro-clone-plan` next to
   it and copy its files into `.plan/` (those paths are gitignored here).
2. Read `.plan/STATE.md`, `.plan/DECIDE.md`,
   [E001 HANDOFF](epics/E001-2026-10-30-personal-whiteboard/HANDOFF.md) and
   [T19](epics/E001-2026-10-30-personal-whiteboard/tasks/T19-record-tables.md).
   The newest T19 and JOURNAL text is on `snapshot/mitx-2026-12-06/main`.
3. Get the operator's answer on `d1201t19-ceiling-25`. If yes: fetch
   `feat/e001-t19-round3-delivery` from `miro-clone-snapshots`, find why the
   note double-click stops, fix it, get an independent review, run
   `just check`, merge to `main`, push, then ask the `zntl-local-servers`
   owner to release and check a live board.
4. Ask the `zntl-local-servers` owner why `https://miro.mitx.lan` returns 503
   before calling the app live.
5. Check zntl-chrome for the E103 receipt to unblock T13/T14.

## Links

- [Epic index](epics/INDEX.md) ·
  [E001 plan](epics/E001-2026-10-30-personal-whiteboard/PLAN.md) ·
  [HANDOFF](epics/E001-2026-10-30-personal-whiteboard/HANDOFF.md) ·
  [JOURNAL](epics/E001-2026-10-30-personal-whiteboard/JOURNAL.md)
- [ROADMAP](ROADMAP.md) · [ARCH](ARCH.md) · [VISION](VISION.md)
- Private plan repo only: `STATE.md`, `BACKLOG.md`, `DECIDE.md`, `po/`, `pm/`,
  `reports/`, `investigations/`, `design/`.
