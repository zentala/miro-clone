const test = require("node:test");
const assert = require("node:assert/strict");

const {
    E103_BUDGET_MS,
    E103_MAX_IMAGE_BYTES,
    E103_MAX_URL_LENGTH,
    isE103Request,
    isHttpSourceUrl,
    mapE103OutcomeToAppStatus,
} = require("../types/extraction.ts");

test("E103 v1 request validation preserves the exact HTTPS source URL", () => {
    const request = {
        protocol: "zntl.product-extract",
        version: 1,
        requestId: "board-request-1",
        url: "https://shop.example/item?variant=blue%2Fsmall",
        image: { maxBytes: E103_MAX_IMAGE_BYTES },
    };

    assert.equal(isE103Request(request), true);
    assert.equal(request.url, "https://shop.example/item?variant=blue%2Fsmall");
    assert.equal(isE103Request(Object.assign([], request)), false);
    assert.equal(isE103Request({ ...request, url: "http://shop.example/item" }), false);
    assert.equal(isE103Request({ ...request, url: "https://user:secret@shop.example/item" }), false);
    assert.equal(isE103Request({ ...request, url: "https://" }), false);
    assert.equal(isE103Request({ ...request, url: `https://shop.example/${"x".repeat(E103_MAX_URL_LENGTH)}` }), false);
    assert.equal(isE103Request({ ...request, requestId: "" }), false);
    assert.equal(isE103Request({ ...request, version: 2 }), false);
    assert.equal(isE103Request({ ...request, image: { maxBytes: E103_MAX_IMAGE_BYTES + 1 } }), false);
    assert.equal(isE103Request({ ...request, image: null }), false);
});

test("app URL validation remains broader than the external HTTPS-only request", () => {
    assert.equal(isHttpSourceUrl("http://shop.example/item"), true);
    assert.equal(isE103Request({
        protocol: "zntl.product-extract",
        version: 1,
        requestId: "board-request-2",
        url: "http://shop.example/item",
    }), false);
});

test("external outcomes convert only through the provisional app mapping", () => {
    assert.equal(mapE103OutcomeToAppStatus("found"), "ready");
    assert.equal(mapE103OutcomeToAppStatus("not_found"), "unsupported");
    assert.equal(mapE103OutcomeToAppStatus("unsupported"), "unsupported");
    assert.equal(mapE103OutcomeToAppStatus("busy"), "error");
    assert.equal(mapE103OutcomeToAppStatus("failed"), "error");
    assert.equal(mapE103OutcomeToAppStatus("pending"), "pending");
    assert.equal(mapE103OutcomeToAppStatus("browser_offline"), "offline");
    assert.equal(E103_BUDGET_MS, 45_000);
});
