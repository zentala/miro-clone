"use client";

import { useMemo } from "react";
import { nanoid } from "nanoid";
import { useLocalBoard } from "@/hooks/use-local-board";
import { isEffectivelyLocked } from "@/lib/object-locks";
import * as ops from "@/lib/record-table-ops";
import type { RecordCellValue, RecordChoiceOption, RecordTable } from "@/types/record-table";
import { COLUMN_WIDTH, MIN_TABLE_SIZE } from "./geometry";

export type TableActions = ReturnType<typeof useTableActions>;

/**
 * Every table edit is one undoable board change. When rows or columns are added or
 * removed, the layer grows or shrinks by the same amount so the table keeps fitting.
 */
export function useTableActions(layerId: string, tableId: string, rowHeight: number) {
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
            const width = layer.get("width") + (table.columns.length - before.columns) * COLUMN_WIDTH;
            const height = layer.get("height") + (table.rows.length - before.rows) * rowHeight;
            if (table.columns.length !== before.columns) layer.set("width", Math.max(MIN_TABLE_SIZE.width, width));
            if (table.rows.length !== before.rows) layer.set("height", Math.max(MIN_TABLE_SIZE.height, height));
        });
        return {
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
    }, [store, layerId, tableId, rowHeight]);
}
