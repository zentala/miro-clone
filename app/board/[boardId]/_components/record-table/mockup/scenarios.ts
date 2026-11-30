/**
 * Synthetic boards for the T19 mockup. Every value here is invented sample data;
 * nothing is read from a real board. Applying a scenario replaces the whole board.
 */
import { nanoid } from "nanoid";
import { toggleObjectLocks } from "@/lib/object-locks";
import { LocalObject, type BoardStore } from "@/store/use-board-store";
import { LayerType, type Layer } from "@/types/canvas";
import type { RecordCellValue, RecordChoiceColor, RecordColumn, RecordTable } from "@/types/record-table";
import { BAND, fittedTableSize, ROW_HEIGHT, type TableDensity } from "../geometry";
import { starterTable } from "../use-create-table";

export type ScenarioId = "new" | "plan" | "shrunk" | "locked";
export const SCENARIOS: Array<{ id: ScenarioId; label: string; hint: string }> = [
    { id: "new", label: "New table", hint: "What the toolbar button creates" },
    { id: "plan", label: "Filled table with drawings", hint: "All four field types, a note and a shape beside it" },
    { id: "shrunk", label: "Table resized smaller", hint: "The box is smaller than the data and scrolls" },
    { id: "locked", label: "Locked table", hint: "Read-only until unlocked" },
];

const ORIGIN = { x: 150, y: 170 };
const choice = (name: string, options: Array<[string, RecordChoiceColor]>): RecordColumn => ({ id: nanoid(), name, type: "single-choice", options: options.map(([label, color]) => ({ id: nanoid(), label, color })) });

function planTable(): RecordTable {
    const status = choice("Status", [["To do", "gray"], ["In progress", "blue"], ["Done", "green"]]);
    const owner = choice("Owner", [["Me", "purple"], ["Later", "yellow"], ["Someone else", "orange"]]);
    const columns: RecordColumn[] = [
        { id: nanoid(), name: "Task", type: "text" }, status, owner,
        { id: nanoid(), name: "Start", type: "date" },
        { id: nanoid(), name: "Estimate (h)", type: "number" },
        { id: nanoid(), name: "Notes", type: "text" },
    ];
    const sample: Array<[string, number | null, number | null, string | null, number | null, string | null]> = [
        ["Export the old board", 2, 0, "2026-11-02", 1.5, "Structure only, no images"],
        ["Check the loss report", 2, 0, "2026-11-04", 2, null],
        ["Import frames and notes", 1, 0, "2026-11-12", 6, "Second pass after review"],
        ["Rebuild the roadmap table", 1, 0, "2026-11-28", 3.5, null],
        ["Compare both boards side by side", 0, 1, null, 4, "Needs a free evening"],
        ["Cancel the paid plan", 0, 1, null, null, null],
    ];
    const pick = (column: RecordColumn, index: number | null): RecordCellValue =>
        column.type === "single-choice" && index !== null ? column.options[index].id : null;
    const rows = sample.map(([task, statusIndex, ownerIndex, start, estimate, notes]) => ({
        id: nanoid(),
        cells: Object.fromEntries([task, pick(status, statusIndex), pick(owner, ownerIndex), start, estimate, notes]
            .map((value, index) => [columns[index].id, value])),
    }));
    return { id: nanoid(), name: "Migration plan", columns, rows };
}

function drawings(tableBottom: number): Layer[] {
    return [
        { type: LayerType.Note, x: ORIGIN.x, y: tableBottom + 70, width: 180, height: 180, fill: { r: 255, g: 249, b: 177 }, value: "Synthetic sample data" },
        { type: LayerType.Rectangle, x: ORIGIN.x + 230, y: tableBottom + 90, width: 220, height: 120, fill: { r: 173, g: 240, b: 199 } },
        { type: LayerType.Ellipse, x: ORIGIN.x + 500, y: tableBottom + 90, width: 120, height: 120, fill: { r: 155, g: 105, b: 245 } },
    ];
}

/** Replace the board content with one scenario. One undo step brings the previous board back. */
export function applyScenario(store: BoardStore, scenario: ScenarioId, density: TableDensity) {
    const table = scenario === "new" ? starterTable() : planTable();
    const fitted = fittedTableSize(table, density);
    const size = scenario === "shrunk" ? { width: 560 + 2 * BAND, height: ROW_HEIGHT[density] * 4 + 2 * BAND } : fitted;
    const layers: Layer[] = [
        { type: LayerType.RecordTable, tableId: table.id, ...ORIGIN, ...size },
        ...(scenario === "new" ? [] : drawings(ORIGIN.y + size.height)),
    ];
    // Locked objects cannot be deleted, so a previous "locked" scenario is unlocked first.
    store.mutate(({ storage }) => {
        for (const id of storage.get("layerIds").toImmutable()) storage.get("layers").get(id)?.unset("locked");
    });
    store.mutate(({ storage, setMyPresence }) => {
        const liveLayers = storage.get("layers"), liveIds = storage.get("layerIds"), tables = storage.get("recordTables");
        for (const id of liveIds.toImmutable()) { liveLayers.delete(id); liveIds.delete(liveIds.indexOf(id)); }
        for (const existing of tables.toImmutable()) tables.delete(existing.id);
        tables.push(table);
        for (const layer of layers) { const id = nanoid(); liveLayers.set(id, new LocalObject(layer)); liveIds.push(id); }
        setMyPresence({ selection: [] }, { addToHistory: true });
    });
    // The store never creates an object already locked, so the lock is a second step.
    const tableLayerId = store.document.layerIds.find(id => store.document.layers[id].type === LayerType.RecordTable);
    if (scenario === "locked" && tableLayerId) toggleObjectLocks(store, [tableLayerId]);
}

/** Keep fitted tables fitted when the row-height variant changes. */
export function refitTables(store: BoardStore, from: TableDensity, to: TableDensity) {
    store.mutate(({ storage }) => {
        for (const id of storage.get("layerIds").toImmutable()) {
            const layer = storage.get("layers").get(id);
            if (!layer || layer.value.type !== LayerType.RecordTable) continue;
            const tableId = layer.value.tableId;
            const table = storage.get("recordTables").get(tableId);
            if (table && layer.get("height") === fittedTableSize(table, from).height) layer.set("height", fittedTableSize(table, to).height);
        }
    });
}
