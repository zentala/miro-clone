"use client";

import { Check } from "lucide-react";
import { Popover, PopoverAnchor } from "@/components/ui/popover";
import { TablePopoverContent } from "./table-popover";
import type { RecordCellValue, RecordChoiceColumn } from "@/types/record-table";
import { ChoicePill } from "./cell-value";

type ChoiceEditorProps = {
    column: RecordChoiceColumn;
    value: RecordCellValue;
    themeClass: string;
    onCommit: (value: RecordCellValue) => void;
    onCancel: () => void;
};

/** Option list for a single-choice cell, opened under the cell. */
export function ChoiceEditor({ column, value, themeClass, onCommit, onCancel }: ChoiceEditorProps) {
    return <Popover open onOpenChange={open => { if (!open) onCancel(); }}>
        <PopoverAnchor asChild>
            <div className="flex h-full w-full items-center px-2 ring-2 ring-inset ring-blue-500">
                <ChoicePill label={column.options.find(option => option.id === value)?.label} />
            </div>
        </PopoverAnchor>
        <TablePopoverContent themeClass={themeClass} align="start" className="w-52 p-1">
            <div role="listbox" aria-label={`${column.name} options`} className="flex flex-col">
                {column.options.map(option => <button key={option.id} type="button" role="option" aria-selected={option.id === value}
                    className="flex h-9 items-center justify-between gap-2 rounded px-2 text-left text-sm hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
                    onClick={() => onCommit(option.id)}>
                    <ChoicePill label={option.label} />
                    {option.id === value && <Check className="h-4 w-4" aria-hidden="true" />}
                </button>)}
                <button type="button" className="mt-1 flex h-9 items-center rounded border-t px-2 text-left text-sm text-muted-foreground hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
                    onClick={() => onCommit(null)}>Clear</button>
            </div>
        </TablePopoverContent>
    </Popover>;
}
