# Product extraction contract candidate

**Status: local draft; app-PO agreement is pending.** This document records a
consumer candidate for the extension owner's accepted E103 v1 contract. It is
not a final receipt, implementation handoff, or claim that a channel works.

## Boundary

The app already exposes `ExtractionStatus` (`pending`, `offline`,
`unsupported`, `ready`, `error`) and the cancelable
`miro:product-extraction-request` event with its
`ProductExtractionRequest` callbacks. That API remains the app-side callback
contract. E103 response outcomes (`found`, `not_found`, `unsupported`,
`busy`, `failed`) and board-side states (`pending`, `browser_offline`) are
separate wire values; equal spellings do not make them the same state.

The E103 v1 candidate request uses protocol `zntl.product-extract`, version 1,
a board-chosen request ID of 1–64 characters, and an absolute HTTPS URL no
longer than 2048 characters. The URL is sent exactly as supplied. An optional
image request has a maximum of 2 MiB. The extension contract permits one
extraction at a time and sets a 45-second budget. A response echoes the
request ID and exact URL. Found product data retains its canonical product
URL, optional variant ID/label, and the image source URL; image bytes may be a
data URL within the accepted limit. E103 v1 does not define a variant URL
field: preserve any exact variant URL already supplied by the app/source, and
do not construct one from a variant ID or label. The extension outcomes and
error codes are owned by E103 v1; this candidate does not add protocol states
or codes.

The current owner `ProductData` source declares `price` and `currency` as
optional strings, and its found response requires an image object. The
readable E103 CONTRACT example instead shows numeric `price`. This source vs.
readable-contract discrepancy is recorded for app-PO review; the local wire
type follows the current owner source and does not amend E103.

`types/extraction.ts` keeps these external wire types and validation beside,
but distinct from, the existing app event API. Its status conversion is a
local candidate only, pending app-PO agreement: `found` → `ready`,
`not_found`/`unsupported` → `unsupported`, and `busy`/`failed` → `error`;
board-side `pending` → app `pending`, and `browser_offline` → app `offline`.
The caller must retain the external result and explanatory message when
applying a conversion. This mapping does not change `ProductExtractionRequest`
or establish runtime behavior.

## Execution boundary and options

Reusable request/result schemas, URL checks, and metadata conversion can run
without a browser DOM. A shop scraper that reads a rendered page DOM cannot
be treated as a Node-only reusable function. Ordinary fetch can be considered
for public structured metadata where the site permits it; an extension is the
accepted E103 option when extraction needs the user's browser-rendered page.
A bounded shared headless job remains an option only if discovery justifies
its operational cost. No fetch adapter, extension transport, headless worker,
daemon, or service is implemented or verified by this candidate.

The source URL is preserved exactly; variant and canonical product URLs remain
separate values. For a found result with an included image data URL, the
candidate T14 consumer decodes the bounded data URL to bytes, posts those bytes
to the existing same-origin `/api/assets` endpoint, and gives the returned
asset ID to the existing app completion callback. Keep the returned image
source URL as metadata; do not replace the exact source or variant URL with
the scraper's canonical URL. This handoff is not implemented here. The
extension's accepted boundary is `https://miro.internal`, configuration
supplies the extension ID, and no extension store write is part of extraction.
Missing/unavailable extension responses map only through the pending local
conversion. Unsupported hosts and detected challenges remain explicit
unsupported/failure outcomes; do not bypass login, CAPTCHA, origin, or access
controls. This candidate makes no claim about transport, access, session
behavior, or real-site capability.

## Deferred owner handoff

The extension owner has accepted E103 v1. A future local handoff should ask
for the existing owner to provide the delivered commit and receipt, the exact
contract version, supported product URL host(s), and observed PASS/FAIL/
NOT_CHECKED evidence for extension loading and response behavior. The board
consumer must verify exact URL/variant preservation and local asset handoff
before T14 integration. This paragraph is a draft for local review only; it
has not been sent and does not dispatch work.
