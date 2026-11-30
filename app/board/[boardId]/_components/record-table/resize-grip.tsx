"use client";

import { useCallback, useContext, useEffect, useRef } from "react";
import { useHistory } from "@/hooks/use-local-board";
import { CameraZoomContext } from "../image";
import { BAND } from "./geometry";

type ResizeGripProps = {
    size: { width: number; height: number };
    onResize: (size: { width: number; height: number }) => void;
    select: () => void;
};

/**
 * Diagonal grip in the bottom-right corner of the frame band. Dragging it resizes the table box;
 * the size snaps to whole rows and never exceeds the content (see `clampTableSize`). One drag is one undo step.
 */
export function ResizeGrip({ size, onResize, select }: ResizeGripProps) {
    const zoom = useContext(CameraZoomContext);
    const history = useHistory();
    const start = useRef<{ pointerId: number; x: number; y: number; width: number; height: number } | null>(null);
    const finish = useCallback((pointerId?: number) => {
        if (!start.current || (pointerId !== undefined && start.current.pointerId !== pointerId)) return;
        start.current = null;
        history.resume();
    }, [history]);
    useEffect(() => () => finish(), [finish]);
    return <div role="button" tabIndex={-1} aria-label={`Resize table, now ${Math.round(size.width)} by ${Math.round(size.height)}`} data-table-resize
        className="pointer-events-auto absolute flex cursor-nwse-resize items-end justify-end rounded-br-md p-1 text-neutral-500 hover:bg-blue-500/15 hover:text-blue-800"
        style={{ left: size.width - BAND, top: size.height - BAND, width: BAND, height: BAND }}
        onPointerDown={event => {
            event.stopPropagation();
            if (start.current) return;
            select();
            event.currentTarget.setPointerCapture(event.pointerId);
            start.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, ...size };
            history.pause();
        }}
        onPointerMove={event => {
            if (!start.current || start.current.pointerId !== event.pointerId) return;
            onResize({ width: start.current.width + (event.clientX - start.current.x) / zoom, height: start.current.height + (event.clientY - start.current.y) / zoom });
        }}
        onPointerUp={event => {
            event.stopPropagation();
            finish(event.pointerId);
        }}
        onPointerCancel={event => { event.stopPropagation(); finish(event.pointerId); }}
        onLostPointerCapture={event => finish(event.pointerId)} >
        <svg viewBox="0 0 10 10" className="h-2.5 w-2.5" aria-hidden="true">
            <path d="M9 1 1 9M9 5 5 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
    </div>;
}
