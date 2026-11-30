"use client";

import { useState } from "react";
import { parseDateInput, parseNumberInput } from "@/lib/record-table-ops";
import type { RecordCellValue, RecordColumn } from "@/types/record-table";

type EditorProps = {
    column: RecordColumn;
    value: RecordCellValue;
    /** Save and close; `move` asks for the next (1) or previous (-1) cell to open. */
    onCommit: (value: RecordCellValue, move?: -1 | 1) => void;
    onCancel: () => void;
};

const INVALID_MESSAGE = {
    number: "Not a number, so not saved. Use digits, for example 12.5.",
    date: "Not a full date, so not saved. Pick a day or type year, month and day.",
};

function parse(column: RecordColumn, text: string): RecordCellValue | undefined {
    if (column.type === "number") return parseNumberInput(text);
    if (column.type === "date") return parseDateInput(text);
    return text === "" ? null : text;
}

/** In-cell editor for text, number and date fields. Invalid input stays open with a reason. */
export function CellInput({ column, value, onCommit, onCancel }: EditorProps) {
    const [draft, setDraft] = useState(value === null ? "" : String(value));
    const [invalid, setInvalid] = useState(false);
    const kind = column.type === "date" ? "date" : "number";

    const commit = (input: HTMLInputElement, move?: -1 | 1) => {
        const parsed = input.validity.badInput ? undefined : parse(column, input.value);
        if (parsed === undefined) { setInvalid(true); return; }
        onCommit(parsed, move);
    };

    return <>
        <input autoFocus aria-label={`${column.name} value`} aria-invalid={invalid} value={draft}
            type={column.type === "date" ? "date" : "text"} inputMode={column.type === "number" ? "decimal" : undefined}
            className={`h-full w-full bg-background px-2 text-sm text-foreground outline-none ring-2 ring-inset ${invalid ? "ring-destructive" : "ring-blue-500"} ${column.type === "number" ? "text-right tabular-nums" : ""}`}
            onChange={event => { setDraft(event.target.value); setInvalid(false); }}
            onBlur={event => commit(event.currentTarget)}
            onPointerDown={event => event.stopPropagation()} onPointerUp={event => event.stopPropagation()}
            onKeyDown={event => {
                event.stopPropagation();
                if (event.key === "Escape") onCancel();
                if (event.key === "Enter") commit(event.currentTarget);
                if (event.key === "Tab") { event.preventDefault(); commit(event.currentTarget, event.shiftKey ? -1 : 1); }
            }} />
        {invalid && <p role="alert" className="absolute left-0 top-full z-20 mt-1 w-56 rounded-md border border-destructive bg-popover px-2 py-1 text-xs font-normal text-destructive shadow-md">
            {INVALID_MESSAGE[kind]} <span className="text-muted-foreground">Esc restores the old value.</span>
        </p>}
    </>;
}
