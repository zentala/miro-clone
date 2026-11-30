import type { Board, BoardDocument } from "../types/board";
import { LayerType, type Color, type Layer } from "../types/canvas";
import type { RecordTable } from "../types/record-table";
import { assertRelations, getDescendantLayerIds } from "../lib/document-version";

export const LOCKED_GEOMETRY_NOTICE = "This object is locked. Unlock it before changing its geometry, parent, order, fill, text, or deleting it.";
export const LOCKED_FRAME_NOTICE = "This frame is locked. Unlock it before moving objects into it.";
export const MIXED_LOCK_NOTICE = "This selection contains locked objects. Unlock them before changing the selection's geometry.";

export class LockViolation extends Error {
    constructor(message: string) {
        super(message);
        this.name = "LockViolation";
    }
}

export function isEffectivelyLocked(document: BoardDocument, id: string): boolean {
    for (let current: string | undefined = id; current !== undefined; current = document.layers[current]?.parentId) {
        if (document.layers[current]?.locked) return true;
    }
    return false;
}

function withoutOwnLock(layer: Layer): Record<string, unknown> {
    const content = { ...layer } as Record<string, unknown>;
    delete content.locked;
    return content;
}

function hasContentChanged(before: Layer, after: Layer): boolean {
    return JSON.stringify(withoutOwnLock(before)) !== JSON.stringify(withoutOwnLock(after));
}

function changedOrderTouchesLockedLayer(before: BoardDocument, after: BoardDocument): boolean {
    const afterIndexes = new Map(after.layerIds.map((id, index) => [id, index]));
    const tree = new Array(after.layerIds.length + 1).fill(0);
    const countLockedBefore = (position: number) => {
        let count = 0;
        for (let index = position; index > 0; index -= index & -index) count += tree[index];
        return count;
    };
    const addLockedPosition = (position: number) => {
        for (let index = position + 1; index < tree.length; index += index & -index) tree[index]++;
    };
    let furthestPriorPosition = -1;
    let priorLockedCount = 0;
    for (const id of before.layerIds) {
        const position = afterIndexes.get(id);
        if (position === undefined) continue;
        const hasEarlierInversion = furthestPriorPosition > position;
        const hasLockedLaterInversion = priorLockedCount - countLockedBefore(position + 1) > 0;
        if ((hasEarlierInversion && isEffectivelyLocked(before, id)) || hasLockedLaterInversion) return true;
        furthestPriorPosition = Math.max(furthestPriorPosition, position);
        if (isEffectivelyLocked(before, id)) {
            priorLockedCount++;
            addLockedPosition(position);
        }
    }
    return false;
}

export function assertUnlockedChanges(before: BoardDocument, after: BoardDocument): void {
    if (changedOrderTouchesLockedLayer(before, after)) {
        throw new LockViolation(LOCKED_GEOMETRY_NOTICE);
    }
    const changedIds: string[] = [];
    const lockedChanges: string[] = [];
    for (const id of before.layerIds) {
        const previous = before.layers[id];
        const current = after.layers[id];
        if (!current) {
            changedIds.push(id);
            if (isEffectivelyLocked(before, id)) lockedChanges.push(id);
            continue;
        }
        if (!hasContentChanged(previous, current)) continue;
        changedIds.push(id);
        if (isEffectivelyLocked(before, id)) lockedChanges.push(id);
        if (previous.parentId !== current.parentId && current.parentId !== undefined &&
            isEffectivelyLocked(after, current.parentId)) {
            throw new LockViolation(LOCKED_FRAME_NOTICE);
        }
    }
    if (lockedChanges.length && changedIds.length > lockedChanges.length) {
        throw new LockViolation(MIXED_LOCK_NOTICE);
    }
    if (lockedChanges.length) {
        throw new LockViolation(LOCKED_GEOMETRY_NOTICE);
    }
}

/**
 * Copy-on-write edit of one board document during a single mutation.
 * The first write takes a shallow snapshot (paint order, layer record); each layer is
 * copied before its first change. Snapshots therefore share every untouched layer, so
 * history entries and change checks cost the touched layers, not the whole board.
 * Invariant: a layer object reachable from a snapshot is never mutated afterwards.
 */
export class DocumentEdit {
    before: BoardDocument | null = null;
    private copied = new Set<string>();
    private copiedLayerIds = false;
    private copiedRecordTables = false;
    constructor(public document: BoardDocument) {}
    /** Must run before any write to the document. */
    begin() {
        if (this.before) return;
        const { document } = this;
        this.before = {
            ...document,
            layerIds: [...document.layerIds],
            layers: { ...document.layers },
            recordTables: [...document.recordTables],
        };
    }
    /** The layer object this edit may change in place, copied on first use. */
    writableLayer(id: string): Layer | undefined {
        this.begin();
        const layer = this.document.layers[id];
        if (!layer || this.copied.has(id)) return layer;
        const copy = structuredClone(layer);
        this.document.layers[id] = copy;
        this.copied.add(id);
        return copy;
    }
    /** A layer object new to this edit; it is not shared with any snapshot. */
    adopt(id: string, layer: Layer) {
        this.begin();
        this.document.layers[id] = layer;
        this.copied.add(id);
    }
    /** Preserve prior order snapshots while keeping the live order stable until it changes. */
    writableLayerIds(): string[] {
        this.begin();
        if (!this.copiedLayerIds) {
            this.document.layerIds = [...this.document.layerIds];
            this.copiedLayerIds = true;
        }
        return this.document.layerIds;
    }
    writableRecordTables(): RecordTable[] {
        this.begin();
        if (!this.copiedRecordTables) {
            this.document.recordTables = [...this.document.recordTables];
            this.copiedRecordTables = true;
        }
        return this.document.recordTables;
    }
    /** True when the content differs from the snapshot; compares only layers that were written. */
    changed(): boolean {
        const { before, document } = this;
        if (!before) return false;
        if (before.layerIds.length !== document.layerIds.length ||
            before.layerIds.some((id, index) => id !== document.layerIds[index])) return true;
        if (before.recordTables !== document.recordTables &&
            JSON.stringify(before.recordTables) !== JSON.stringify(document.recordTables)) return true;
        const ids = Object.keys(before.layers);
        if (ids.length !== Object.keys(document.layers).length) return true;
        return ids.some(id => before.layers[id] !== document.layers[id] &&
            (!Object.hasOwn(document.layers, id) || JSON.stringify(before.layers[id]) !== JSON.stringify(document.layers[id])));
    }
}

/** One layer seen through an edit; reads the current value, writes through copy-on-write. */
export class LocalObject<T extends Layer = Layer> {
    constructor(private detached: T, private edit?: DocumentEdit, private id?: string) {}
    get value(): T {
        return this.edit && this.id !== undefined ? (this.edit.document.layers[this.id] as T) : this.detached;
    }
    get<K extends keyof T>(key: K): T[K] { return this.value[key]; }
    set<K extends keyof T>(key: K, value: T[K]) { this.writable()[key] = value; }
    unset<K extends keyof T>(key: K) { delete (this.writable() as Partial<T>)[key]; }
    update(values: Partial<T>) { Object.assign(this.writable(), values); }
    clone() { return new LocalObject(structuredClone(this.value)); }
    private writable(): T {
        return this.edit && this.id !== undefined ? (this.edit.writableLayer(this.id) as T) : this.detached;
    }
}

export class LayerMap {
    constructor(private edit: DocumentEdit) {}
    get size() { return this.edit.document.layerIds.length; }
    get(id: string) {
        const layer = this.edit.document.layers[id];
        return layer ? new LocalObject(layer, this.edit, id) : undefined;
    }
    set(id: string, layer: LocalObject) { this.edit.adopt(id, layer.value); }
    delete(id: string) {
        this.edit.begin();
        const layers = this.edit.document.layers;
        const removed = layers[id];
        const parentId = removed?.parentId;
        delete layers[id];
        if (removed?.type === LayerType.RecordTable && !Object.values(layers).some(layer =>
            layer.type === LayerType.RecordTable && layer.tableId === removed.tableId)) {
            new RecordTableList(this.edit).delete(removed.tableId);
        }
        // Children keep their absolute geometry and move up one level instead of referencing a missing parent.
        for (const [childId, layer] of Object.entries(layers)) {
            if (layer.parentId !== id) continue;
            const child = this.edit.writableLayer(childId)!;
            if (parentId === undefined) delete child.parentId;
            else child.parentId = parentId;
        }
    }
    toImmutable(): ReadonlyMap<string, Layer> { return new Map(Object.entries(this.edit.document.layers)); }
}

export class LayerList {
    constructor(private edit: DocumentEdit) {}
    private get ids() { return this.edit.document.layerIds; }
    get length() { return this.ids.length; }
    push(id: string) { this.edit.writableLayerIds().push(id); }
    indexOf(id: string) { return this.ids.indexOf(id); }
    delete(index: number) { this.edit.writableLayerIds().splice(index, 1); }
    move(from: number, to: number) { const ids = this.edit.writableLayerIds(); const [id] = ids.splice(from, 1); ids.splice(to, 0, id); }
    toImmutable(): readonly string[] { return [...this.ids]; }
}

/** Copy-on-write access to ordered document-level record tables. */
export class RecordTableList {
    constructor(private edit: DocumentEdit) {}
    private get tables() { return this.edit.document.recordTables; }
    get length() { return this.tables.length; }
    get(id: string): RecordTable | undefined {
        const table = this.tables.find(entry => entry.id === id);
        return table ? structuredClone(table) : undefined;
    }
    push(table: RecordTable) { this.edit.writableRecordTables().push(structuredClone(table)); }
    set(table: RecordTable) {
        const tables = this.edit.writableRecordTables();
        const index = tables.findIndex(entry => entry.id === table.id);
        if (index < 0) tables.push(structuredClone(table));
        else tables[index] = structuredClone(table);
    }
    delete(id: string) {
        const index = this.tables.findIndex(table => table.id === id);
        if (index >= 0) this.edit.writableRecordTables().splice(index, 1);
    }
    move(from: number, to: number) {
        if (from === to || from < 0 || from >= this.tables.length || to < 0 || to >= this.tables.length) return;
        const tables = this.edit.writableRecordTables();
        const [table] = tables.splice(from, 1);
        tables.splice(to, 0, table);
    }
    toImmutable(): readonly RecordTable[] { return structuredClone(this.tables); }
}

/** Moves selected objects and every descendant once, keeping all relative geometry. */
export function moveLayerSubtrees(layers: LayerMap, layerIds: readonly string[], selectedIds: readonly string[], offset: { x: number; y: number }) {
    const snapshot = layers.toImmutable();
    const movedIds = new Set(selectedIds.flatMap(id => getDescendantLayerIds(id, layerIds, snapshot)));
    for (const id of Array.from(movedIds)) {
        const layer = layers.get(id);
        if (layer) layer.update({ x: layer.get("x") + offset.x, y: layer.get("y") + offset.y });
    }
}

export type Presence = {
    selection: string[]; cursor: { x: number; y: number } | null;
    pencilDraft: [number, number, number][] | null; penColor: Color | null;
};
const MAX_HISTORY = 100;
/**
 * Local board state, session history and serialized saves. History entries are
 * copy-on-write snapshots (see DocumentEdit) that share untouched layers.
 */
export class BoardStore {
    document: BoardDocument;
    presence: Presence = { selection: [], cursor: null, pencilDraft: null, penColor: null };
    past: BoardDocument[] = [];
    future: BoardDocument[] = [];
    paused = false;
    group: BoardDocument | null = null;
    status: "Saved" | "Saving…" | "Save failed" = "Saved";
    pending = 0;
    /** A readable reason for the last refused edit, such as the board size limit; cleared by the next change. */
    notice: string | null = null;
    revision = 0;
    private listeners = new Set<() => void>();
    /** Changes made during a paused gesture (drag, resize) are saved once, when the gesture ends. */
    private deferred = false;
    private edit: DocumentEdit | null = null;
    private queue: Promise<void> = Promise.resolve();
    changed: () => void = () => {};
    constructor(public board: Board) { this.document = structuredClone(board.document); }
    subscribe = (listener: () => void) => {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    };
    refresh() { this.notify(); }
    private notify() {
        this.revision++;
        this.changed();
        this.listeners.forEach(listener => listener());
    }
    storage = {
        get: <K extends "layers" | "layerIds" | "recordTables">(key: K): K extends "layers" ? LayerMap : K extends "layerIds" ? LayerList : RecordTableList => {
            const edit = this.edit ?? new DocumentEdit(this.document);
            const collection = key === "layers" ? new LayerMap(edit) : key === "layerIds" ? new LayerList(edit) : new RecordTableList(edit);
            return collection as K extends "layers" ? LayerMap : K extends "layerIds" ? LayerList : RecordTableList;
        },
    };
    history = {
        pause: () => { if (!this.paused) { this.paused = true; this.group = null; } },
        resume: () => {
            this.paused = false; this.group = null;
            if (this.deferred) { this.deferred = false; this.pending--; this.save(); }
        },
        undo: () => {
            const previous = this.past.pop();
            if (!previous) return;
            this.future.push(this.document);
            this.restore(previous);
        },
        redo: () => {
            const next = this.future.pop();
            if (!next) return;
            this.past.push(this.document);
            this.restore(next);
        },
    };
    /** Adopts a snapshot as the live document; later edits copy layers before changing them. */
    private restore(document: BoardDocument) {
        this.document = document;
        this.presence.selection = this.presence.selection.filter(id => Object.hasOwn(document.layers, id));
        if (this.deferred) { this.deferred = false; this.pending--; }
        this.paused = false; this.group = null; this.notice = null;
        this.save(); this.notify();
    }
    mutate<T>(callback: (context: MutationContext) => T): T {
        const context: MutationContext = { storage: this.storage, self: { presence: this.presence }, setMyPresence: values => Object.assign(this.presence, values) };
        if (this.edit) return callback(context);
        const edit = new DocumentEdit(this.document);
        const presenceBefore = { ...this.presence };
        let result: T, changed: boolean, refusal: LockViolation | null = null;
        this.edit = edit;
        try {
            result = callback(context);
            changed = edit.changed();
            // One relation boundary for every mutation route: never save a missing parent or a cycle.
            if (changed) {
                assertRelations(this.document);
                assertUnlockedChanges(edit.before!, this.document);
                // A duplicate copies content, not its source object's own editing lock.
                for (const id of this.document.layerIds) {
                    if (!Object.hasOwn(edit.before!.layers, id) && this.document.layers[id].locked) {
                        const layer = edit.writableLayer(id)!;
                        delete layer.locked;
                    }
                }
                changed = edit.changed();
            }
        }
        catch (error) {
            if (edit.before) this.document = edit.before;
            if (error instanceof LockViolation) {
                refusal = error;
                result = undefined as T;
                changed = false;
            } else throw error;
        }
        finally { this.edit = null; }
        if (refusal) {
            this.notice = refusal.message;
            this.notify();
            return result!;
        }
        if (changed) this.record(edit.before!);
        if (changed || this.presenceChanged(presenceBefore)) this.notify();
        return result;
    }
    /** Shows a refused edit's reason in the board status area. */
    refuse(message: string) { this.notice = message; this.notify(); }
    private record(before: BoardDocument) {
        if (!this.paused || !this.group) {
            this.past.push(before);
            if (this.past.length > MAX_HISTORY) this.past.shift();
            if (this.paused) this.group = before;
        }
        this.future = [];
        this.notice = null;
        if (!this.paused) this.save();
        // Count the deferred save as pending, so leaving the page mid-gesture still warns.
        else if (!this.deferred) { this.deferred = true; this.pending++; this.status = "Saving…"; }
    }
    /** The pointer cursor is not drawn locally, so cursor-only updates do not re-render the board. */
    private presenceChanged(before: Presence) {
        return before.selection !== this.presence.selection || before.pencilDraft !== this.presence.pencilDraft ||
            before.penColor !== this.presence.penColor;
    }
    save = () => {
        // The serialized text is the snapshot; later edits cannot change a queued save.
        const body = JSON.stringify({ document: this.document });
        this.pending++; this.status = "Saving…"; this.notify();
        this.queue = this.queue.then(async () => {
            try {
                const response = await fetch(`/api/boards/${encodeURIComponent(this.board.id)}`, {
                    method: "PATCH", headers: { "Content-Type": "application/json" }, body,
                });
                if (!response.ok) throw new Error("Save failed");
                this.status = "Saved";
            } catch { this.status = "Save failed"; }
            finally { this.pending--; if (this.pending) this.status = "Saving…"; this.notify(); }
        });
    };
}
export type MutationContext = {
    storage: BoardStore["storage"];
    self: { presence: Presence };
    setMyPresence: (values: Partial<Presence>, options?: { addToHistory: boolean }) => void;
};
