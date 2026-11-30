"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useBoardSelector, useLocalBoard, useSelf } from "@/hooks/use-local-board";
import { isEffectivelyLocked, toggleObjectLocks } from "@/lib/object-locks";
import { CanvasMode, type RecordTableLayer } from "@/types/canvas";
import type { RecordCellValue } from "@/types/record-table";
import { BAND, clampTableSize, ROW_HEIGHT } from "./geometry";
import { TableFrame } from "./table-frame";
import { TableGrid, type CellRef } from "./table-grid";
import { useTableActions } from "./use-table-actions";

type RecordTableViewProps = {
    id: string;
    layer: RecordTableLayer;
    canvasMode: CanvasMode;
    onPointerDown: (event: React.PointerEvent, id: string) => void;
};

/** Content level: a press in the grid never reaches the board, so it neither drags nor deselects the table. */
const stop = (event: React.PointerEvent) => event.stopPropagation();

/**
 * A record table on the board. Two levels: the frame band is the object (grab, move, add, reorder),
 * the grid is the content (one click edits a cell, a header click opens the column menu).
 */
export function RecordTableView({ id, layer, onPointerDown, canvasMode }: RecordTableViewProps) {
    const store = useLocalBoard();
    const table = useBoardSelector(current => current.document.recordTables.find(item => item.id === layer.tableId));
    const locked = useBoardSelector(current => isEffectivelyLocked(current.document, id));
    const selected = useSelf(me => me.presence.selection.length === 1 && me.presence.selection[0] === id);
    const gridRef = useRef<HTMLDivElement>(null);
    const [scrollbarWidth, setScrollbarWidth] = useState(0);
    useLayoutEffect(() => {
        const grid = gridRef.current;
        if (!grid) return;
        const measure = () => setScrollbarWidth(grid.offsetWidth - grid.clientWidth);
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(grid);
        return () => observer.disconnect();
    }, [table?.id]);
    const ancestorLocked = useBoardSelector(current => !!layer.parentId && isEffectivelyLocked(current.document, layer.parentId));
    const rowHeight = ROW_HEIGHT;
    const actions = useTableActions(id, layer.tableId, scrollbarWidth);
    const [editing, setEditing] = useState<CellRef | null>(null);
    const [menuColumnId, setMenuColumnId] = useState<string | null>(null);
    const [hovered, setHovered] = useState(false);
    const [scrollTop, setScrollTop] = useState(0);
    // Content-fit keeps the box within the rows and reserves the scrollbar gutter.
    const fit = table && clampTableSize(table, layer, scrollbarWidth);
    const needsFit = !!fit && !locked && (fit.width !== layer.width || fit.height !== layer.height);
    useEffect(() => { if (needsFit && fit) actions.resize(fit); }, [needsFit, fit, actions]);
    if (!table) return null;

    const showControls = selected || hovered;
    const grid = { width: Math.max(0, layer.width - 2 * BAND), height: Math.max(0, layer.height - 2 * BAND) };
    const select = () => {
        if (!selected) store.mutate(({ setMyPresence }) => setMyPresence({ selection: [id] }, { addToHistory: true }));
    };
    const onCommit = (cell: CellRef, value: RecordCellValue, move?: -1 | 1) => {
        const row = table.rows.find(item => item.id === cell.rowId);
        if (row && row.cells[cell.columnId] !== value) actions.setCell(cell.rowId, cell.columnId, value);
        if (!move) { setEditing(null); return; }
        const cells = table.rows.flatMap(item => table.columns.map(column => ({ rowId: item.id, columnId: column.id })));
        const index = cells.findIndex(item => item.rowId === cell.rowId && item.columnId === cell.columnId);
        setEditing(cells[index + move] ?? null);
    };

    return <foreignObject data-record-table={layer.tableId} x={layer.x} y={layer.y} width={layer.width} height={layer.height} style={{ pointerEvents: "none" }}>
        <div className={`relative h-full w-full ${canvasMode !== CanvasMode.None ? "[&_*]:!pointer-events-none" : ""}`} onPointerEnter={() => setHovered(true)} onPointerLeave={() => setHovered(false)}>
            <TableFrame table={table} frame={{ width: layer.width, height: layer.height }} grid={grid} rowHeight={rowHeight} scrollTop={scrollTop}
                themeClass="" locked={locked} ownLocked={!!layer.locked} ancestorLocked={ancestorLocked} showControls={showControls} actions={actions} select={select}
                onAddColumn={() => setMenuColumnId(actions.addColumn())} onToggleLock={() => toggleObjectLocks(store, [id])}
                onGrab={event => onPointerDown(event, id)} />
            <div ref={gridRef} data-record-table-grid tabIndex={0} aria-label="Table grid" className="pointer-events-auto absolute overflow-x-hidden overflow-y-auto bg-card text-card-foreground"
                style={{ left: BAND, top: BAND, width: grid.width, height: grid.height, scrollbarGutter: "stable" }}
                onKeyDown={event => { if (event.target === event.currentTarget && ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].includes(event.key)) event.stopPropagation(); }}
                onPointerDown={event => { stop(event); select(); }} onPointerUp={stop} onScroll={event => setScrollTop(event.currentTarget.scrollTop)}>
                <TableGrid table={table} rowHeight={rowHeight} interactive={!locked} showHints={showControls && !locked} themeClass=""
                    editing={locked ? null : editing} menuColumnId={menuColumnId} actions={actions}
                    onMenuColumnChange={columnId => { if (columnId) select(); setMenuColumnId(columnId); }}
                    onCellClick={cell => { if (!locked) setEditing(cell); }}
                    onCommit={onCommit} onCancel={() => setEditing(null)} />
            </div>
            {/* Drawn above the sticky header, so the grid's outline is closed on all four sides. */}
            <div data-table-grid-outline aria-hidden="true" className="pointer-events-none absolute z-20 outline outline-1 -outline-offset-1 outline-neutral-300 dark:outline-neutral-600"
                style={{ left: BAND, top: BAND, width: grid.width, height: grid.height }} />
        </div>
    </foreignObject>;
}
