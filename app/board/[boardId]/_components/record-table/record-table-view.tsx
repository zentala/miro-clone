"use client";

import { useRef, useState } from "react";
import { useBoardSelector, useLocalBoard, useSelf } from "@/hooks/use-local-board";
import { isEffectivelyLocked } from "@/lib/object-locks";
import type { RecordTableLayer } from "@/types/canvas";
import type { RecordCellValue } from "@/types/record-table";
import { GUTTER, ROW_HEIGHT } from "./geometry";
import { useTablePresentation } from "./presentation";
import { DragTab, TableControls } from "./table-controls";
import { TableGrid, type CellRef } from "./table-grid";
import { useTableActions } from "./use-table-actions";

type RecordTableViewProps = {
    id: string;
    layer: RecordTableLayer;
    onPointerDown: (event: React.PointerEvent, id: string) => void;
};

const CLICK_SLOP = 4;

/** A record table on the board: one dataset shown as an editable grid inside a movable layer. */
export function RecordTableView({ id, layer, onPointerDown }: RecordTableViewProps) {
    const store = useLocalBoard();
    const table = useBoardSelector(current => current.document.recordTables.find(item => item.id === layer.tableId));
    const locked = useBoardSelector(current => isEffectivelyLocked(current.document, id));
    const selected = useSelf(me => me.presence.selection.length === 1 && me.presence.selection[0] === id);
    const { cellEntry, density, theme } = useTablePresentation();
    const rowHeight = ROW_HEIGHT[density];
    const actions = useTableActions(id, layer.tableId, rowHeight);
    const [editing, setEditing] = useState<CellRef | null>(null);
    const [menuColumnId, setMenuColumnId] = useState<string | null>(null);
    const [hovered, setHovered] = useState(false);
    const [scrollTop, setScrollTop] = useState(0);
    const press = useRef({ x: 0, y: 0, wasSelected: false, moved: false });
    if (!table) return null;

    const direct = cellEntry === "direct";
    const themeClass = theme === "dark" ? "dark" : "";
    const controlsVisible = !locked && (selected || (direct && hovered));

    const onGridPointerDown = (event: React.PointerEvent) => {
        press.current = { x: event.clientX, y: event.clientY, wasSelected: selected, moved: false };
        if (!direct) { onPointerDown(event, id); return; }
        event.stopPropagation();
        if (!selected) store.mutate(({ setMyPresence }) => setMyPresence({ selection: [id] }, { addToHistory: true }));
    };
    const onGridPointerUp = (event: React.PointerEvent) => {
        // The board deselects on a pointer-up it did not start; in the direct variant the press never reached it.
        if (direct) event.stopPropagation();
        press.current.moved = Math.abs(event.clientX - press.current.x) + Math.abs(event.clientY - press.current.y) > CLICK_SLOP;
    };
    const onCellClick = (cell: CellRef) => {
        if (locked || press.current.moved) return;
        if (direct || press.current.wasSelected) setEditing(cell);
    };
    const onCommit = (cell: CellRef, value: RecordCellValue, move?: -1 | 1) => {
        const row = table.rows.find(item => item.id === cell.rowId);
        if (row && row.cells[cell.columnId] !== value) actions.setCell(cell.rowId, cell.columnId, value);
        if (!move) { setEditing(null); return; }
        const cells = table.rows.flatMap(item => table.columns.map(column => ({ rowId: item.id, columnId: column.id })));
        const index = cells.findIndex(item => item.rowId === cell.rowId && item.columnId === cell.columnId);
        setEditing(cells[index + move] ?? null);
    };

    return <foreignObject data-record-table={layer.tableId} x={layer.x - GUTTER.left} y={layer.y - GUTTER.top}
        width={layer.width + GUTTER.left + GUTTER.right} height={layer.height + GUTTER.top + GUTTER.bottom} style={{ pointerEvents: "none" }}>
        <div className={`${themeClass} relative h-full w-full`} onPointerEnter={() => setHovered(true)} onPointerLeave={() => setHovered(false)}>
            {direct && <DragTab onPointerDown={event => onPointerDown(event, id)} />}
            <div data-record-table-grid className="pointer-events-auto absolute overflow-auto rounded-sm bg-card text-card-foreground outline outline-1 -outline-offset-1 outline-neutral-300 dark:outline-neutral-700"
                style={{ left: GUTTER.left, top: GUTTER.top, width: layer.width, height: layer.height }}
                onPointerDown={onGridPointerDown} onPointerUp={onGridPointerUp} onScroll={event => setScrollTop(event.currentTarget.scrollTop)}>
                <TableGrid table={table} rowHeight={rowHeight} interactive={controlsVisible} themeClass={themeClass}
                    editing={locked ? null : editing} menuColumnId={menuColumnId} actions={actions}
                    onMenuColumnChange={setMenuColumnId} onCellClick={onCellClick}
                    onCellDoubleClick={cell => { if (!locked) setEditing(cell); }}
                    onCommit={onCommit} onCancel={() => setEditing(null)} />
            </div>
            {controlsVisible && <TableControls table={table} size={{ width: layer.width, height: layer.height }} rowHeight={rowHeight}
                scrollTop={scrollTop} themeClass={themeClass} actions={actions} onAddColumn={() => setMenuColumnId(actions.addColumn())} />}
        </div>
    </foreignObject>;
}
