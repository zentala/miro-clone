"use client";

import { GripHorizontal, Plus } from "lucide-react";
import type { RecordTable } from "@/types/record-table";
import { BAND } from "./geometry";
import { RowMenu } from "./row-menu";
import type { TableActions } from "./use-table-actions";

type TableFrameProps = {
    table: RecordTable;
    grid: { width: number; height: number };
    rowHeight: number;
    scrollTop: number;
    themeClass: string;
    showControls: boolean;
    actions: TableActions;
    /** Select this table without touching the board's drag state; band controls call it first. */
    select: () => void;
    onAddColumn: () => void;
    onGrab: (event: React.PointerEvent) => void;
};

/** A press on a band control must not reach the board, which would start a drag or deselect the table. */
const stop = (event: React.PointerEvent) => event.stopPropagation();
const ADD = "pointer-events-auto absolute flex items-center justify-center text-neutral-500 hover:bg-blue-500/15 hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";

/**
 * The frame band around the grid: one surface with the table handle on top, row handles on the left,
 * add column on the right and add row at the bottom. The band surface itself grabs and moves the table.
 */
export function TableFrame({ table, grid, rowHeight, scrollTop, themeClass, showControls, actions, select, onAddColumn, onGrab }: TableFrameProps) {
    return <>
        <div data-table-band aria-hidden="true" onPointerDown={onGrab}
            className="pointer-events-auto absolute inset-0 cursor-move rounded-md bg-white shadow-md outline outline-1 -outline-offset-1 outline-neutral-200 dark:bg-neutral-900 dark:outline-neutral-700" />
        <div role="button" tabIndex={-1} aria-label="Move table" onPointerDown={onGrab} data-table-handle
            className="pointer-events-auto absolute flex cursor-move items-center gap-1 px-1.5 text-xs text-neutral-500"
            style={{ left: 0, top: 0, height: BAND }}>
            <GripHorizontal className="h-4 w-4" aria-hidden="true" />
            {showControls && <span>Table</span>}
        </div>
        {showControls && <div className="contents" onPointerDown={stop} onPointerUp={stop}>
            {table.rows.map((row, index) => {
                const top = rowHeight * (index + 1) - scrollTop;
                if (top < rowHeight || top + rowHeight > grid.height + 1) return null;
                return <div key={row.id} className="absolute flex" style={{ left: 0, top: BAND + top, width: BAND, height: rowHeight }} onPointerDownCapture={select}>
                    <RowMenu rowId={row.id} index={index} rowCount={table.rows.length} themeClass={themeClass} actions={actions} />
                </div>;
            })}
            <button type="button" aria-label="Add column" className={`${ADD} rounded-r-md`}
                onClick={() => { select(); onAddColumn(); }} style={{ left: BAND + grid.width, top: BAND, width: BAND, height: grid.height }}>
                <Plus className="h-4 w-4" />
            </button>
            <button type="button" aria-label="Add row" className={`${ADD} rounded-b-md`}
                onClick={() => { select(); actions.insertRow(); }} style={{ left: BAND, top: BAND + grid.height, width: grid.width, height: BAND }}>
                <Plus className="h-4 w-4" />
            </button>
        </div>}
    </>;
}
