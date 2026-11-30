# Product extraction consumer contract

**Status: local draft; app-PO agreement is pending.** This records the local
consumer candidate against the current E103 v1 producer source. It is not a
final receipt, dispatched handoff, or claim that transport works.

## Local app contract

The app keeps its existing `ExtractionStatus` values
(`pending`, `offline`, `unsupported`, `ready`, `error`) and the
cancelable `miro:product-extraction-request` event with its
`ProductExtractionRequest` callbacks. The app status API remains separate
from E103 response outcomes (`found`, `not_found`, `unsupported`,
`busy`, `failed`) and board-side states (`pending`,
`browser_offline`). Matching labels do not make these the same values.

The candidate request uses protocol `zntl.product-extract`, version 1, a
board-chosen request ID of 1–64 characters, and an absolute HTTPS URL up to
2048 characters. The URL is preserved exactly as supplied. The optional image
request has a maximum of 2 MiB. E103 allows one extraction at a time with a
45-second budget. A response echoes the request ID and exact URL.

The current producer source declares `price` and `currency` as optional
strings. Its `found` response requires an image object, whose status is
`included`, `absent`, `too_large`, or `failed`. Error codes use the
existing closed E103 union. The readable E103 `CONTRACT.md` example shows
`price: 0`, which differs from the current producer type's optional string
price. This factual discrepancy is recorded for local review; it does not
change the E103 contract or establish agreement by either owner.

Found data retains the producer's canonical product URL, optional variant
ID/label, and image source URL. E103 v1 has no variant URL field: preserve any
exact variant URL already supplied by the app or source; never construct one
from a variant ID or label. The local candidate mapping is `found` →
`ready`, `not_found`/`unsupported` → `unsupported`, and
`busy`/`failed` → `error`; board `pending` → app `pending`, and
`browser_offline` → app `offline`. Keep the external result and explanatory
message when applying the mapping. This mapping is pending app-PO agreement.

## Execution and asset boundaries

Reusable request/result schemas, URL checks, and metadata conversion can run
without a browser DOM. A scraper that reads rendered page DOM cannot be
treated as a Node-only reusable function. Ordinary fetch can be considered
for public structured metadata where the site permits it. The accepted E103
option is extension capture when extraction needs the user's browser-rendered
page. A bounded shared headless job remains an option only if discovery
justifies its operational cost. This draft implements and verifies no fetch
adapter, extension transport, headless worker, daemon, or service.

For a future `found` result with an included image data URL, the T14 consumer
would decode the bounded data URL to bytes, post them to the existing
same-origin `/api/assets` endpoint, and pass the returned asset ID to the
existing app completion callback. Keep the image source URL as metadata and
keep source, variant, and canonical product URLs distinct. Do not replace the
exact source or variant URL with the scraper's canonical URL. This handoff is
not implemented here.

E103 v1's accepted extension origin is `https://miro.internal`, separate from
the app's canonical URL `https://miro.mitx.lan`. Acceptance of the canonical
URL by the extension is not established. The board configuration provides the
extension ID. No extension-store write is part of extraction.
Unsupported hosts and detected challenges remain explicit unsupported or
failure outcomes. Do not bypass login, CAPTCHA, origin, or access controls.
This draft makes no claim about transport, access, session behavior, or
real-site capability.

## Deferred owner handoff

The extension owner accepted E103 v1. A future local handoff should request
the delivered commit and receipt, exact contract version, supported product
URL host(s), and observed PASS/FAIL/NOT_CHECKED evidence for extension loading
and response behavior. The board consumer must verify exact URL/variant
preservation and local asset handoff before T14 integration. This is a local
draft only; it has not been sent and does not dispatch work.
