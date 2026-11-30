"use client";

import { useMemo } from "react";
import { ChevronDown } from "lucide-react";
import { getCoreRowModel, useReactTable, type ColumnDef } from "@tanstack/react-table";
import { Popover, PopoverTrigger } from "@/components/ui/popover";
import { TablePopoverContent } from "./table-popover";
import type { RecordCellValue, RecordColumn, RecordRow, RecordTable } from "@/types/record-table";
import { CellInput } from "./cell-editors";
import { CellValue } from "./cell-value";
import { ChoiceEditor } from "./choice-editor";
import { ColumnMenu } from "./column-menu";
import { fieldType } from "./field-types";
import { MIN_COLUMN_WIDTH } from "./geometry";
import type { TableActions } from "./use-table-actions";

export type CellRef = { rowId: string; columnId: string };

type TableGridProps = {
    table: RecordTable;
    rowHeight: number;
    /** Cells edit and headers open their menu (false while the table is locked). */
    interactive: boolean;
    /** Show the header menu chevrons (frame controls are visible). */
    showHints: boolean;
    themeClass: string;
    editing: CellRef | null;
    menuColumnId: string | null;
    actions: TableActions;
    onMenuColumnChange: (columnId: string | null) => void;
    onCellClick: (cell: CellRef) => void;
        onCommit: (cell: CellRef, value: RecordCellValue, move?: -1 | 1) => void;
    onCancel: () => void;
};

function HeaderLabel({ column, interactive }: { column: RecordColumn; interactive: boolean }) {
    const { icon: Icon, label } = fieldType(column.type);
    return <>
        <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-label={`${label} field`} />
        <span className="truncate">{column.name}</span>
        {interactive && <ChevronDown className="ml-auto h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />}
    </>;
}

function HeaderCell({ column, index, props }: { column: RecordColumn; index: number; props: TableGridProps }) {
    const base = "flex h-full w-full items-center gap-1.5 px-2 text-left text-sm font-medium";
    if (!props.interactive) return <div className={base}><HeaderLabel column={column} interactive={false} /></div>;
    const open = props.menuColumnId === column.id;
    return <Popover open={open} onOpenChange={next => props.onMenuColumnChange(next ? column.id : null)}>
        <PopoverTrigger asChild>
            <button type="button" aria-label={`${column.name} column settings`} onPointerDown={event => event.stopPropagation()} onPointerUp={event => event.stopPropagation()}
                className={`${base} hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${open ? "bg-accent" : ""}`}>
                <HeaderLabel column={column} interactive={props.showHints} />
            </button>
        </PopoverTrigger>
        <TablePopoverContent themeClass={props.themeClass} align="start" className="w-72 p-3">
            <ColumnMenu column={column} index={index} columnCount={props.table.columns.length} actions={props.actions} themeClass={props.themeClass}
                onClose={() => props.onMenuColumnChange(null)} />
        </TablePopoverContent>
    </Popover>;
}

function BodyCell({ column, row, props }: { column: RecordColumn; row: RecordRow; props: TableGridProps }) {
    const cell = { rowId: row.id, columnId: column.id };
    const value = row.cells[column.id] ?? null;
    const isEditing = props.editing?.rowId === row.id && props.editing.columnId === column.id;
    if (isEditing && column.type === "single-choice") {
        return <ChoiceEditor column={column} value={value} themeClass={props.themeClass}
            onCommit={next => props.onCommit(cell, next)} onCancel={props.onCancel} />;
    }
    if (isEditing) {
        return <CellInput column={column} value={value} onCommit={(next, move) => props.onCommit(cell, next, move)} onCancel={props.onCancel} />;
    }
    return <div data-record-cell={column.type} className={`flex h-full w-full items-center overflow-hidden px-2 ${props.interactive ? "cursor-text hover:bg-accent/60" : ""}`}
        onClick={() => props.onCellClick(cell)}>
        <CellValue column={column} value={value} />
    </div>;
}

/** Call a column renderer as a plain function, so its result keeps one component identity. */
function renderDef<Context>(definition: unknown, context: Context) {
    return typeof definition === "function" ? (definition as (context: Context) => React.ReactNode)(context) : null;
}

/** The grid itself: one header row with field-type markers and one row per record. */
export function TableGrid(props: TableGridProps) {
    const { table, rowHeight } = props;
    // Column definitions stay the same between renders so cells are never remounted mid-click;
    // everything that changes reaches the cells through the table's `meta`.
    const columns = useMemo<ColumnDef<RecordRow>[]>(() => table.columns.map((column, index) => ({
        id: column.id,
        header: context => <HeaderCell column={column} index={index} props={context.table.options.meta as TableGridProps} />,
        cell: context => <BodyCell column={column} row={context.row.original} props={context.table.options.meta as TableGridProps} />,
    })), [table.columns]);
    const grid = useReactTable({ data: table.rows, columns, meta: props, getRowId: row => row.id, getCoreRowModel: getCoreRowModel() });

    return <table className="w-full table-fixed border-separate border-spacing-0 text-sm" style={{ minWidth: table.columns.length * MIN_COLUMN_WIDTH }}>
        <thead>{grid.getHeaderGroups().map(group => <tr key={group.id}>
            {group.headers.map(header => <th key={header.id} scope="col" style={{ height: rowHeight }}
                className="sticky top-0 z-10 border-b border-r border-neutral-200 border-b-neutral-300 bg-neutral-100 p-0 last:border-r-0 dark:border-neutral-700 dark:border-b-neutral-600 dark:bg-neutral-900">
                {renderDef(header.column.columnDef.header, header.getContext())}
            </th>)}
        </tr>)}</thead>
        <tbody>{grid.getRowModel().rows.map(row => <tr key={row.id}>
            {row.getVisibleCells().map(cell => <td key={cell.id} style={{ height: rowHeight }}
                className="relative border-b border-r border-neutral-200 p-0 last:border-r-0 [tr:last-child>&]:border-b-0 dark:border-neutral-700">
                {renderDef(cell.column.columnDef.cell, cell.getContext())}
            </td>)}
        </tr>)}</tbody>
    </table>;
}
