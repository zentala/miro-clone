"use client";

import { GripHorizontal, Plus } from "lucide-react";
import type { RecordTable } from "@/types/record-table";
import { BAND } from "./geometry";
import { ResizeGrip } from "./resize-grip";
import { RowMenu } from "./row-menu";
import { TableTitle } from "./table-title";
import type { TableActions } from "./use-table-actions";

type TableFrameProps = {
    table: RecordTable;
    frame: { width: number; height: number };
    grid: { width: number; height: number };
    rowHeight: number;
    scrollTop: number;
    themeClass: string;
    locked: boolean;
    ownLocked: boolean;
    ancestorLocked: boolean;
    showControls: boolean;
    actions: TableActions;
    /** Select this table without touching the board's drag state; band controls call it first. */
    select: () => void;
    onAddColumn: () => void;
    onToggleLock: () => void;
    onGrab: (event: React.PointerEvent) => void;
};

/** A press on a band control must not reach the board, which would start a drag or deselect the table. */
const stop = (event: React.PointerEvent) => event.stopPropagation();
const ADD = "pointer-events-auto absolute flex items-center justify-center text-neutral-500 hover:bg-blue-500/15 hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";

/**
 * The frame band around the grid: title and table actions on top, row handles on the left, add column on
 * the right, add row at the bottom and the resize grip in the corner. The bare band surface moves the table.
 */
export function TableFrame(props: TableFrameProps) {
    const { table, frame, grid, rowHeight, scrollTop, themeClass, locked, showControls, actions, select, onAddColumn, onGrab } = props;
    const edit = showControls && !locked;
    return <>
        <div data-table-band aria-hidden="true" onPointerDown={onGrab}
            className="pointer-events-auto absolute inset-0 cursor-move rounded-md bg-white shadow-md outline outline-1 -outline-offset-1 outline-neutral-300 dark:bg-neutral-900 dark:outline-neutral-700" />
        <div data-table-top className="pointer-events-none absolute flex items-center gap-0.5 pr-1" style={{ left: 0, top: 0, width: frame.width, height: BAND }}>
            <div role="button" tabIndex={-1} aria-label="Move table" onPointerDown={onGrab}
                className="pointer-events-auto flex h-full w-6 shrink-0 cursor-move items-center justify-center text-neutral-500">
                <GripHorizontal className="h-4 w-4" aria-hidden="true" />
            </div>
            <TableTitle name={table.name ?? "Table"} locked={locked} ownLocked={props.ownLocked} ancestorLocked={props.ancestorLocked} showMenu={showControls} themeClass={themeClass} actions={actions}
                select={select} onToggleLock={props.onToggleLock} onAddColumn={onAddColumn} />
        </div>
        {edit && <div className="contents" onPointerDown={stop} onPointerUp={stop}>
            {table.rows.map((row, index) => {
                const top = rowHeight * (index + 1) - scrollTop;
                if (top < rowHeight || top + rowHeight > grid.height + 1) return null;
                return <div key={row.id} className="absolute flex" style={{ left: 0, top: BAND + top, width: BAND, height: rowHeight }} onPointerDownCapture={select}>
                    <RowMenu rowId={row.id} index={index} rowCount={table.rows.length} themeClass={themeClass} actions={actions} />
                </div>;
            })}
            <button type="button" aria-label="Add column" className={ADD}
                onClick={() => { select(); onAddColumn(); }} style={{ left: BAND + grid.width, top: BAND, width: BAND, height: grid.height }}>
                <Plus className="h-4 w-4" />
            </button>
            <button type="button" aria-label="Add row" className={ADD}
                onClick={() => { select(); actions.insertRow(); }} style={{ left: BAND, top: BAND + grid.height, width: grid.width, height: BAND }}>
                <Plus className="h-4 w-4" />
            </button>
        </div>}
        {edit && <ResizeGrip size={frame} onResize={actions.resize} select={select} />}
    </>;
}
