/**
 * Upgrades stored or submitted board documents to the current schema.
 * Upgrades run in memory; the stored payload changes only on the next accepted save.
 */
import type { BoardDocument } from "../types/board";
import {
    CURRENT_SCHEMA_VERSION, DocumentError, LEGACY_SCHEMA_VERSION, isRecord, validateDocument,
} from "./document-version";

type RawDocument = Record<string, unknown>;

/** Step N turns a version-N document into version N+1 without mutating its input. */
const UPGRADES: Record<number, (document: RawDocument) => RawDocument> = {
    // v1 -> v2: explicit version. Absent parentId means root and absent locked means
    // unlocked, so every layer, ID and paint-order entry stays unchanged.
    1: document => ({ ...document, schemaVersion: 2 }),
    // v2 -> v3: adds the image layer type; existing layer records are unchanged.
    2: document => ({ ...document, schemaVersion: 3 }),
    // v3 -> v4: adds product cards; existing layer records are unchanged.
    3: document => ({ ...document, schemaVersion: 4 }),
    // v4 -> v5: parentId was never active containment; retain it as inactive legacy data.
    4: document => ({
        ...document,
        schemaVersion: 5,
        layers: isRecord(document.layers) ? Object.fromEntries(Object.entries(document.layers).map(([id, value]) => {
            if (!isRecord(value) || typeof value.parentId !== "string") return [id, value];
            const { parentId, ...layer } = value;
            return [id, { ...layer, legacyParentId: parentId }];
        })) : document.layers,
    }),
    // v5 -> v6: record tables are an ordered document-level collection, separate from canvas layers.
    5: document => ({ ...document, schemaVersion: 6, recordTables: [] }),
    // v6 tables remain unlinked; no canvas position is invented.
    6: document => ({ ...document, schemaVersion: 7 }),
};

/** Unversioned documents are version 1; any other value must be a positive integer. */
export function schemaVersionOf(document: RawDocument): number {
    const version = document.schemaVersion;
    if (version === undefined) return LEGACY_SCHEMA_VERSION;
    if (!Number.isInteger(version) || (version as number) < LEGACY_SCHEMA_VERSION) {
        throw new DocumentError("invalid-schema", "schemaVersion must be a positive integer");
    }
    return version as number;
}

/** Returns a validated current-version copy, or throws DocumentError. Never writes storage. */
export function upgradeDocument(value: unknown): BoardDocument {
    if (!isRecord(value)) throw new DocumentError("invalid-schema", "Document must be a JSON object");
    let version = schemaVersionOf(value);
    if (version > CURRENT_SCHEMA_VERSION) {
        throw new DocumentError("unsupported-version",
            `Document schema version ${version} is newer than supported version ${CURRENT_SCHEMA_VERSION}`);
    }
    let document = value;
    for (; version < CURRENT_SCHEMA_VERSION; version++) document = UPGRADES[version](document);
    return validateDocument(document);
}
