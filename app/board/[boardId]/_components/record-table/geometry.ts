/** Sizes of the embedded record table, in board (world) units. */
import type { RecordTable } from "@/types/record-table";

export type TableDensity = "comfortable" | "compact";

export const ROW_HEIGHT: Record<TableDensity, number> = { comfortable: 36, compact: 28 };
export const COLUMN_WIDTH = 160;
export const MIN_COLUMN_WIDTH = 120;
/**
 * Width of the frame band on every side of the grid. The band is part of the table layer and holds
 * the title and table menu (top), row handles (left), add column (right), add row (bottom) and the
 * resize grip (bottom-right corner). 24 is the WCAG 2.2 minimum target size at 100 % zoom.
 */
export const BAND = 24;

type Shape = Pick<RecordTable, "columns" | "rows">;

/** The layer size at which every column and row is visible without scrolling, band included. */
export function fittedTableSize(table: Shape, density: TableDensity) {
    return {
        width: table.columns.length * COLUMN_WIDTH + 2 * BAND,
        height: (table.rows.length + 1) * ROW_HEIGHT[density] + 2 * BAND,
    };
}

/**
 * Resize rules. Width: any value from every column at its minimum upwards; columns share the width.
 * Height: whole rows only, from the header plus one row up to all rows. Never taller than the
 * content, so the body has no blank area; a shorter table scrolls its rows.
 */
export function clampTableSize(table: Shape, density: TableDensity, size: { width: number; height: number }) {
    const row = ROW_HEIGHT[density];
    const minWidth = Math.max(1, table.columns.length) * MIN_COLUMN_WIDTH + 2 * BAND;
    const visibleRows = Math.round((size.height - 2 * BAND - row) / row);
    const rows = Math.max(Math.min(1, table.rows.length), Math.min(table.rows.length, visibleRows));
    return { width: Math.max(minWidth, Math.round(size.width)), height: (rows + 1) * row + 2 * BAND };
}
