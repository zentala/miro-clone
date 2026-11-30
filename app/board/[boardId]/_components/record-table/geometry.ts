/** Sizes of the embedded record table, in board (world) units. */
import type { RecordTable } from "@/types/record-table";

export type TableDensity = "comfortable" | "compact";

export const ROW_HEIGHT: Record<TableDensity, number> = { comfortable: 36, compact: 28 };
export const COLUMN_WIDTH = 160;
export const MIN_COLUMN_WIDTH = 120;
/**
 * Width of the frame band on every side of the grid. The band is part of the table layer and holds
 * the table handle (top), row handles (left), add column (right) and add row (bottom).
 * 24 is the WCAG 2.2 minimum target size at 100 % zoom.
 */
export const BAND = 24;
export const MIN_TABLE_SIZE = { width: MIN_COLUMN_WIDTH + 2 * BAND, height: 56 + 2 * BAND };

/** The layer size at which every column and row is visible without scrolling, band included. */
export function fittedTableSize(table: Pick<RecordTable, "columns" | "rows">, density: TableDensity) {
    return {
        width: table.columns.length * COLUMN_WIDTH + 2 * BAND,
        height: (table.rows.length + 1) * ROW_HEIGHT[density] + 2 * BAND,
    };
}
