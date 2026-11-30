"use client";

import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2 } from "lucide-react";
import { Popover, PopoverTrigger } from "@/components/ui/popover";
import { TablePopoverContent } from "./table-popover";
import type { TableActions } from "./use-table-actions";

type RowMenuProps = {
    rowId: string;
    index: number;
    rowCount: number;
    themeClass: string;
    actions: TableActions;
};

const ITEM = "flex h-9 w-full items-center gap-2 rounded px-2 text-left text-sm hover:bg-accent focus-visible:bg-accent focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50";

/** Handle beside a row; opens the row actions (insert, move, delete). */
export function RowMenu({ rowId, index, rowCount, themeClass, actions }: RowMenuProps) {
    return <Popover>
        <PopoverTrigger asChild>
            <button type="button" aria-label={`Row ${index + 1} actions`}
                className="pointer-events-auto flex h-full w-full items-center justify-center text-neutral-500 hover:bg-blue-500/15 hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
                <GripVertical className="h-4 w-4" />
            </button>
        </PopoverTrigger>
        <TablePopoverContent themeClass={themeClass} side="left" align="start" className="w-48 p-1">
            <div role="menu" aria-label={`Row ${index + 1}`}>
                <button type="button" role="menuitem" className={ITEM} onClick={() => actions.insertRow(index)}><Plus className="h-4 w-4" />Insert row above</button>
                <button type="button" role="menuitem" className={ITEM} onClick={() => actions.insertRow(index + 1)}><Plus className="h-4 w-4" />Insert row below</button>
                <button type="button" role="menuitem" className={ITEM} disabled={index === 0} onClick={() => actions.moveRow(rowId, -1)}><ArrowUp className="h-4 w-4" />Move up</button>
                <button type="button" role="menuitem" className={ITEM} disabled={index === rowCount - 1} onClick={() => actions.moveRow(rowId, 1)}><ArrowDown className="h-4 w-4" />Move down</button>
                <button type="button" role="menuitem" className={`${ITEM} text-destructive`} onClick={() => actions.deleteRow(rowId)}><Trash2 className="h-4 w-4" />Delete row</button>
            </div>
        </TablePopoverContent>
    </Popover>;
}
