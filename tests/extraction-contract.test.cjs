const test = require("node:test");
const assert = require("node:assert/strict");

const {
    E103_BUDGET_MS,
    E103_MAX_IMAGE_BYTES,
    E103_MAX_URL_LENGTH,
    isE103Request,
    isE103Response,
    isHttpSourceUrl,
    mapE103OutcomeToAppStatus,
} = require("../types/extraction.ts");

test("E103 v1 request validation preserves exact HTTPS URL and bounds image request", () => {
    const url = "https://shop.example/item?variant=blue%2Fsmall";
    const request = {
        protocol: "zntl.product-extract",
        version: 1,
        requestId: "board-request-1",
        url,
        image: { maxBytes: E103_MAX_IMAGE_BYTES },
    };

    assert.equal(isE103Request(request), true);
    assert.equal(request.url, url);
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

test("found response requires image and accepts source-shaped optional string price fields", () => {
    const response = {
        protocol: "zntl.product-extract",
        version: 1,
        requestId: "board-request-1",
        url: "https://shop.example/item?variant=blue%2Fsmall",
        status: "found",
        product: { shopId: "shop", title: "Item", url: "https://shop.example/product", price: "12.50", currency: "PLN" },
        image: { status: "absent" },
    };

    assert.equal(isE103Response(response), true);
    assert.equal(isE103Response({ ...response, error: { code: "internal", message: "Error", retryable: false } }), false);
    assert.equal(isE103Response({ ...response, error: undefined }), false);
    assert.equal(isE103Response({ ...response, image: undefined }), false);
    assert.equal(isE103Response({ ...response, product: { ...response.product, price: 12.5 } }), false);
    assert.equal(isE103Response({ ...response, product: { ...response.product, currency: 1 } }), false);
    assert.equal(isE103Response({ ...response, product: { ...response.product, price: undefined, currency: undefined } }), true);
});

test("error response accepts only the current closed code union", () => {
    const response = {
        protocol: "zntl.product-extract",
        version: 1,
        requestId: "board-request-1",
        url: "https://shop.example/item",
        status: "failed",
        error: { code: "challenge", message: "Challenge page", retryable: false },
    };

    assert.equal(isE103Response(response), true);
    assert.equal(isE103Response({ ...response, product: { shopId: "shop", title: "Item", url: response.url } }), false);
    assert.equal(isE103Response({ ...response, image: { status: "absent" } }), false);
    assert.equal(isE103Response({ ...response, product: undefined }), false);
    assert.equal(isE103Response({ ...response, image: undefined }), false);
    assert.equal(isE103Response({ ...response, error: { ...response.error, code: "new_code" } }), false);
});

test("app URLs and provisional status mapping remain local app API", () => {
    assert.equal(isHttpSourceUrl("http://shop.example/item"), true);
    assert.equal(isHttpSourceUrl("https://shop.example/item"), true);
    assert.equal(isE103Request({
        protocol: "zntl.product-extract",
        version: 1,
        requestId: "board-request-2",
        url: "http://shop.example/item",
    }), false);
    assert.equal(mapE103OutcomeToAppStatus("found"), "ready");
    assert.equal(mapE103OutcomeToAppStatus("not_found"), "unsupported");
    assert.equal(mapE103OutcomeToAppStatus("unsupported"), "unsupported");
    assert.equal(mapE103OutcomeToAppStatus("busy"), "error");
    assert.equal(mapE103OutcomeToAppStatus("failed"), "error");
    assert.equal(mapE103OutcomeToAppStatus("pending"), "pending");
    assert.equal(mapE103OutcomeToAppStatus("browser_offline"), "offline");
    assert.equal(E103_BUDGET_MS, 45_000);
});
