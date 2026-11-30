"use client";

import { useMemo } from "react";
import { nanoid } from "nanoid";
import { useLocalBoard } from "@/hooks/use-local-board";
import { isEffectivelyLocked } from "@/lib/object-locks";
import * as ops from "@/lib/record-table-ops";
import type { RecordCellValue, RecordChoiceOption, RecordTable } from "@/types/record-table";
import { clampTableSize, COLUMN_WIDTH, ROW_HEIGHT, type TableDensity } from "./geometry";

export type TableActions = ReturnType<typeof useTableActions>;

/**
 * Every table edit is one undoable board change. When rows or columns are added or
 * removed, the layer grows or shrinks by the same amount so the table keeps fitting.
 */
export function useTableActions(layerId: string, tableId: string, density: TableDensity) {
    const store = useLocalBoard();
    return useMemo(() => {
        const edit = (change: (table: RecordTable) => void) => store.mutate(({ storage }) => {
            if (isEffectivelyLocked(store.document, layerId)) return;
            const tables = storage.get("recordTables");
            const table = tables.get(tableId);
            const layer = storage.get("layers").get(layerId);
            if (!table || !layer) return;
            const before = { columns: table.columns.length, rows: table.rows.length };
            change(table);
            tables.set(table);
            const size = clampTableSize(table, density, {
                width: layer.get("width") + (table.columns.length - before.columns) * COLUMN_WIDTH,
                height: layer.get("height") + (table.rows.length - before.rows) * ROW_HEIGHT[density],
            });
            if (size.width !== layer.get("width")) layer.set("width", size.width);
            if (size.height !== layer.get("height")) layer.set("height", size.height);
        });
        return {
            renameTable: (name: string) => edit(table => ops.renameTable(table, name)),
            /** Remove the table object and its dataset together. */
            deleteTable: () => store.mutate(({ storage, setMyPresence }) => {
                if (isEffectivelyLocked(store.document, layerId)) return;
                storage.get("layers").delete(layerId);
                const ids = storage.get("layerIds");
                const index = ids.indexOf(layerId);
                if (index >= 0) ids.delete(index);
                storage.get("recordTables").delete(tableId);
                setMyPresence({ selection: [] }, { addToHistory: true });
            }),
            /** Resize from the frame grip; the size is snapped by `clampTableSize`. */
            resize: (size: { width: number; height: number }) => store.mutate(({ storage }) => {
                if (isEffectivelyLocked(store.document, layerId)) return;
                const table = storage.get("recordTables").get(tableId);
                const layer = storage.get("layers").get(layerId);
                if (!table || !layer) return;
                const next = clampTableSize(table, density, size);
                if (next.width !== layer.get("width")) layer.set("width", next.width);
                if (next.height !== layer.get("height")) layer.set("height", next.height);
            }),
            setCell: (rowId: string, columnId: string, value: RecordCellValue) => edit(table => ops.setCell(table, rowId, columnId, value)),
            insertRow: (index?: number) => edit(table => ops.insertRow(table, nanoid, index)),
            deleteRow: (rowId: string) => edit(table => ops.deleteRow(table, rowId)),
            moveRow: (rowId: string, offset: -1 | 1) => edit(table => ops.moveRow(table, rowId, offset)),
            addColumn: () => {
                let id = "";
                edit(table => { id = ops.addColumn(table, nanoid); });
                return id;
            },
            deleteColumn: (columnId: string) => edit(table => ops.deleteColumn(table, columnId)),
            moveColumn: (columnId: string, offset: -1 | 1) => edit(table => ops.moveColumn(table, columnId, offset)),
            renameColumn: (columnId: string, name: string) => edit(table => ops.renameColumn(table, columnId, name)),
            setColumnType: (columnId: string, type: ops.RecordColumnType) => edit(table => ops.setColumnType(table, columnId, type, nanoid)),
            setChoiceOptions: (columnId: string, options: RecordChoiceOption[]) => edit(table => ops.setChoiceOptions(table, columnId, options)),
        };
    }, [store, layerId, tableId, density]);
}
