import type { ProductCardLayer } from "./canvas";

/** Extraction is an optional local capability; a card remains usable without it. */
export type ExtractionStatus = "pending" | "offline" | "unsupported" | "ready" | "error";
export type ProductFieldSource = "extracted" | "manual";

/** External E103 v1 wire outcomes; these are not app ExtractionStatus values. */
export type E103Outcome = "found" | "not_found" | "unsupported" | "busy" | "failed";
export type E103BoardState = "pending" | "browser_offline";

export type E103Request = {
    protocol: "zntl.product-extract";
    version: 1;
    requestId: string;
    url: string;
    image?: { maxBytes?: number };
};

type E103ResponseBase = {
    protocol: "zntl.product-extract";
    version: 1;
    requestId: string;
    url: string;
};

/** Mirrors the current E103 producer source; the readable contract example differs. */
export type E103Product = {
    shopId: string;
    title: string;
    price?: string;
    currency?: string;
    url: string;
    variantId?: string;
    variantLabel?: string;
    category?: string;
    seller?: string;
    imageUrl?: string;
};

export type E103Image = {
    status: "included" | "absent" | "too_large" | "failed";
    mime?: string;
    bytes?: number;
    dataUrl?: string;
};

export type E103ErrorCode =
    | "no_product"
    | "unsupported_host"
    | "shop_disabled"
    | "busy"
    | "invalid_request"
    | "origin_not_allowed"
    | "timeout"
    | "tab_failed"
    | "challenge"
    | "internal";
export type E103Error = { code: E103ErrorCode; message: string; retryable: boolean };

export type E103Response = E103ResponseBase & (
    | { status: "found"; product: E103Product; image: E103Image; error?: never }
    | { status: Exclude<E103Outcome, "found">; product?: never; image?: never; error: E103Error }
);

export const E103_MAX_URL_LENGTH = 2048;
export const E103_MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const E103_BUDGET_MS = 45_000;

/** Validate E103 v1 requests without normalizing their exact source URL. */
export function isE103Request(value: unknown): value is E103Request {
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    const request = value as Partial<E103Request>;
    if (request.protocol !== "zntl.product-extract" || request.version !== 1) return false;
    if (typeof request.requestId !== "string" || request.requestId.length < 1 || request.requestId.length > 64) return false;
    if (typeof request.url !== "string" || request.url.length === 0 || request.url.length > E103_MAX_URL_LENGTH) return false;
    try {
        const url = new URL(request.url);
        if (url.protocol !== "https:" || !url.hostname || url.username || url.password) return false;
    } catch {
        return false;
    }
    if (request.image === undefined) return true;
    if (!request.image || typeof request.image !== "object" || Array.isArray(request.image)) return false;
    const maxBytes = request.image.maxBytes;
    return maxBytes === undefined || (Number.isInteger(maxBytes) && maxBytes >= 0 && maxBytes <= E103_MAX_IMAGE_BYTES);
}

/** Runtime guard for the current owner-source response shape. */
export function isE103Response(value: unknown): value is E103Response {
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    const response = value as Partial<E103Response>;
    if (response.protocol !== "zntl.product-extract" || response.version !== 1) return false;
    if (typeof response.requestId !== "string" || typeof response.url !== "string") return false;
    if (response.status === "found") {
        if ("error" in response) return false;
        const product = response.product as E103Product | undefined;
        const image = response.image as E103Image | undefined;
        return !!product &&
            typeof product === "object" &&
            typeof product.shopId === "string" &&
            typeof product.title === "string" &&
            typeof product.url === "string" &&
            (product.price === undefined || typeof product.price === "string") &&
            (product.currency === undefined || typeof product.currency === "string") &&
            !!image &&
            typeof image === "object" &&
            ["included", "absent", "too_large", "failed"].includes(image.status);
    }
    if (!["not_found", "unsupported", "busy", "failed"].includes(String(response.status))) return false;
    if ("product" in response || "image" in response) return false;
    const error = response.error as E103Error | undefined;
    return !!error &&
        typeof error === "object" &&
        ["no_product", "unsupported_host", "shop_disabled", "busy", "invalid_request", "origin_not_allowed", "timeout", "tab_failed", "challenge", "internal"].includes(error.code) &&
        typeof error.message === "string" &&
        typeof error.retryable === "boolean";
}

/** Candidate app-status conversion, pending agreement by the local app PO. */
export function mapE103OutcomeToAppStatus(status: E103Outcome | E103BoardState): ExtractionStatus {
    switch (status) {
        case "pending": return "pending";
        case "browser_offline": return "offline";
        case "found": return "ready";
        case "unsupported":
        case "not_found": return "unsupported";
        case "busy":
        case "failed": return "error";
    }
}

/** Normalized result shape used by synthetic fixtures and a future local provider. */
export type ExtractedProductMetadata = {
    title?: string;
    variantUrl?: string;
    assetId?: string;
};

export type ProductExtractionRequest = {
    cardId: string;
    sourceUrl: string;
    complete: (metadata: ExtractedProductMetadata) => void;
    fail: (status: Exclude<ExtractionStatus, "pending" | "ready">, message: string) => void;
};

/** A provider may cancel this event to claim the request; no network call is made here. */
export const PRODUCT_EXTRACTION_REQUEST_EVENT = "miro:product-extraction-request";

/** Validate a web URL without normalizing the exact source string saved on the card. */
export function isHttpSourceUrl(value: unknown): value is string {
    if (typeof value !== "string" || !value.trim()) return false;
    try {
        const parsed = new URL(value);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
        return false;
    }
}

/** Refresh captured fields while preserving each field the owner has edited manually. */
export function mergeProductMetadata(
    current: ProductCardLayer,
    metadata: ExtractedProductMetadata
): ProductCardLayer {
    return {
        ...current,
        title: current.titleSource === "manual" ? current.title : metadata.title ?? current.title,
        assetId: current.imageSource === "manual" ? current.assetId : metadata.assetId ?? current.assetId,
        variantUrl: metadata.variantUrl ?? current.variantUrl,
        extractionStatus: "ready",
        extractionMessage: undefined,
    };
}
