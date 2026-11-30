"use client";

import { GripHorizontal, Plus } from "lucide-react";
import type { RecordTable } from "@/types/record-table";
import { GUTTER } from "./geometry";
import { RowMenu } from "./row-menu";
import type { TableActions } from "./use-table-actions";

type TableControlsProps = {
    table: RecordTable;
    size: { width: number; height: number };
    rowHeight: number;
    scrollTop: number;
    themeClass: string;
    actions: TableActions;
    onAddColumn: () => void;
};

/** A press on a control must not reach the board, which would move or deselect the table. */
const stop = (event: React.PointerEvent) => event.stopPropagation();
const ADD = "pointer-events-auto absolute flex items-center justify-center rounded-md border border-dashed border-neutral-300 bg-white/80 text-neutral-500 hover:border-blue-500 hover:bg-blue-500/10 hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Structure controls drawn around a table, outside its bounds, so the table itself never shifts. */
export function TableControls({ table, size, rowHeight, scrollTop, themeClass, actions, onAddColumn }: TableControlsProps) {
    return <div className="contents" onPointerDown={stop} onPointerUp={stop}>
        {table.rows.map((row, index) => {
            const top = rowHeight * (index + 1) - scrollTop;
            if (top < rowHeight || top + rowHeight > size.height + 1) return null;
            return <div key={row.id} className="absolute flex justify-end pr-0.5" style={{ left: 0, top: GUTTER.top + top, width: GUTTER.left, height: rowHeight }}>
                <RowMenu rowId={row.id} index={index} rowCount={table.rows.length} themeClass={themeClass} actions={actions} />
            </div>;
        })}
        <button type="button" aria-label="Add column" className={ADD} onClick={onAddColumn}
            style={{ left: GUTTER.left + size.width + 8, top: GUTTER.top, width: 22, height: size.height }}>
            <Plus className="h-4 w-4" />
        </button>
        <button type="button" aria-label="Add row" className={ADD} onClick={() => actions.insertRow()}
            style={{ left: GUTTER.left, top: GUTTER.top + size.height + 8, width: size.width, height: 22 }}>
            <Plus className="h-4 w-4" />
        </button>
    </div>;
}

/** Tab above the top-left corner; in the "direct" variant it is the only place that drags the table. */
export function DragTab({ onPointerDown }: { onPointerDown: (event: React.PointerEvent) => void }) {
    return <div role="button" aria-label="Move table" onPointerDown={onPointerDown}
        className="pointer-events-auto absolute flex h-5 cursor-grab items-center gap-1 rounded-t border border-b-0 border-neutral-300 bg-white px-1.5 text-xs text-neutral-600"
        style={{ left: GUTTER.left, top: GUTTER.top - 20 }}>
        <GripHorizontal className="h-3.5 w-3.5" aria-hidden="true" />Table
    </div>;
}
