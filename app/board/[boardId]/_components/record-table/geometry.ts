/** Sizes of the embedded record table, in board (world) units. */
import type { RecordTable } from "@/types/record-table";

export type TableDensity = "comfortable" | "compact";

export const ROW_HEIGHT: Record<TableDensity, number> = { comfortable: 36, compact: 28 };
export const COLUMN_WIDTH = 160;
export const MIN_COLUMN_WIDTH = 120;
/** Space around the table that holds the row handles, the add buttons and the drag tab. */
export const GUTTER = { left: 28, top: 26, right: 32, bottom: 32 };
export const MIN_TABLE_SIZE = { width: MIN_COLUMN_WIDTH, height: 56 };

/** The size at which every column and row is visible without scrolling. */
export function fittedTableSize(table: Pick<RecordTable, "columns" | "rows">, density: TableDensity) {
    return {
        width: table.columns.length * COLUMN_WIDTH,
        height: (table.rows.length + 1) * ROW_HEIGHT[density],
    };
}
