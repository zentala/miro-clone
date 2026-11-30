"use client";

import { useCallback, type RefObject } from "react";
import { nanoid } from "nanoid";
import { useLocalBoard } from "@/hooks/use-local-board";
import { MAX_LAYERS } from "@/lib/document-version";
import { LocalObject } from "@/store/use-board-store";
import { LayerType, type Camera } from "@/types/canvas";
import type { RecordTable } from "@/types/record-table";
import { fittedTableSize } from "./geometry";
import { getTablePresentation } from "./presentation";

const STARTER_ROWS = 3;

/** The table a person gets from the toolbar: three typed columns and three empty rows. */
export function starterTable(): RecordTable {
    const columns: RecordTable["columns"] = [
        { id: nanoid(), name: "Name", type: "text" },
        { id: nanoid(), name: "Status", type: "single-choice", options: ([["To do", "gray"], ["In progress", "blue"], ["Done", "green"]] as const).map(([label, color]) => ({ id: nanoid(), label, color })) },
        { id: nanoid(), name: "Date", type: "date" },
    ];
    const rows = Array.from({ length: STARTER_ROWS }, () => ({ id: nanoid(), cells: Object.fromEntries(columns.map(column => [column.id, null])) }));
    return { id: nanoid(), columns, rows };
}

/** Create a starter table in the middle of the visible board and select it. */
export function useCreateTable(svgRef: RefObject<SVGSVGElement>, camera: Camera) {
    const store = useLocalBoard();
    return useCallback(() => {
        if (store.document.layerIds.length >= MAX_LAYERS) { store.refuse(`This board is full: it can hold at most ${MAX_LAYERS} objects.`); return; }
        const bounds = svgRef.current?.getBoundingClientRect();
        if (!bounds) return;
        const table = starterTable();
        const size = fittedTableSize(table, getTablePresentation().density);
        const id = nanoid();
        store.mutate(({ storage, setMyPresence }) => {
            storage.get("recordTables").push(table);
            storage.get("layers").set(id, new LocalObject({
                type: LayerType.RecordTable,
                tableId: table.id,
                x: (bounds.width / 2 - camera.x) / camera.zoom - size.width / 2,
                y: (bounds.height / 2 - camera.y) / camera.zoom - size.height / 2,
                ...size,
            }));
            storage.get("layerIds").push(id);
            setMyPresence({ selection: [id] }, { addToHistory: true });
        });
    }, [camera, store, svgRef]);
}
