"use client";

import type { ComponentPropsWithoutRef } from "react";
import { PopoverContent } from "@/components/ui/popover";

const stop = (event: { stopPropagation: () => void }) => event.stopPropagation();

/**
 * Popover used by table menus and editors. React sends events from a portal to the
 * component that opened it, so pointer events are stopped here; otherwise a click in a
 * menu would reach the board and move or deselect the table.
 */
export function TablePopoverContent({ themeClass, className, ...props }: ComponentPropsWithoutRef<typeof PopoverContent> & { themeClass: string }) {
    return <PopoverContent {...props} className={`${themeClass} ${className ?? ""}`}
        onPointerDown={stop} onPointerUp={stop} onPointerMove={stop} onDoubleClick={stop} onClick={stop} />;
}
