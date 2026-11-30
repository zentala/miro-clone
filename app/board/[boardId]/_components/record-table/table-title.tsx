"use client";

import { useState } from "react";
import { Columns3, Lock, MoreHorizontal, Pencil, Rows3, Trash2, Unlock } from "lucide-react";
import { Popover, PopoverTrigger } from "@/components/ui/popover";
import { TablePopoverContent } from "./table-popover";
import type { TableActions } from "./use-table-actions";

type TableTitleProps = {
    name: string;
    locked: boolean;
    ownLocked: boolean;
    ancestorLocked: boolean;
    showMenu: boolean;
    themeClass: string;
    actions: TableActions;
    select: () => void;
    onToggleLock: () => void;
    onAddColumn: () => void;
};

const stop = (event: React.PointerEvent) => event.stopPropagation();
const ITEM = "flex h-9 w-full items-center gap-2 rounded px-2 text-left text-sm hover:bg-accent focus-visible:bg-accent focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50";

/**
 * Table title in the top band: a click renames it in place. The "⋯" button right after the title opens the
 * table actions, so both stay on screen when a wide table runs past the viewport.
 */
export function TableTitle({ name, locked, ownLocked, ancestorLocked, showMenu, themeClass, actions, select, onToggleLock, onAddColumn }: TableTitleProps) {
    const [renaming, setRenaming] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const startRename = () => { select(); setRenaming(true); setMenuOpen(false); };
    const commit = (value: string) => { if (value.trim() && value.trim() !== name) actions.renameTable(value); setRenaming(false); };

    return <>
        {renaming
            ? <input autoFocus aria-label="Table name" defaultValue={name} onPointerDown={stop} onPointerUp={stop}
                className="pointer-events-auto h-6 min-w-0 max-w-[16rem] flex-1 rounded-sm bg-background px-1 text-sm font-medium text-foreground outline-none ring-2 ring-blue-500"
                onBlur={event => commit(event.currentTarget.value)}
                onKeyDown={event => {
                    event.stopPropagation();
                    if (event.key === "Enter") commit(event.currentTarget.value);
                    if (event.key === "Escape") setRenaming(false);
                }} />
            : <button type="button" aria-label={`Table name: ${name}. Click to rename`} title="Rename table" disabled={locked}
                onPointerDown={stop} onPointerUp={stop} onClick={startRename}
                className="pointer-events-auto h-6 min-w-0 max-w-[16rem] truncate rounded-sm px-1 text-left text-sm font-medium text-neutral-700 hover:bg-blue-500/15 hover:text-blue-800 disabled:hover:bg-transparent disabled:hover:text-neutral-700 dark:text-neutral-200 cursor-text disabled:cursor-default">
                {name}
            </button>}
        {showMenu && <Popover open={menuOpen} onOpenChange={setMenuOpen}>
            <PopoverTrigger asChild>
                <button type="button" aria-label="Table actions" onPointerDown={stop} onPointerUp={stop} onClick={select}
                    className="pointer-events-auto flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-neutral-500 hover:bg-blue-500/15 hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <MoreHorizontal className="h-4 w-4" />
                </button>
            </PopoverTrigger>
            <TablePopoverContent themeClass={themeClass} align="end" className="w-52 p-1">
                <div role="menu" aria-label="Table actions">
                    <button type="button" role="menuitem" className={ITEM} disabled={locked} onClick={startRename}><Pencil className="h-4 w-4" />Rename table</button>
                    <button type="button" role="menuitem" className={ITEM} disabled={locked} onClick={() => { actions.insertRow(); setMenuOpen(false); }}><Rows3 className="h-4 w-4" />Add row</button>
                    <button type="button" role="menuitem" className={ITEM} disabled={locked} onClick={() => { setMenuOpen(false); onAddColumn(); }}><Columns3 className="h-4 w-4" />Add column</button>
                    <button type="button" role="menuitem" className={ITEM} disabled={ancestorLocked} title={ancestorLocked ? "Unlock the parent frame first" : undefined} onClick={() => { onToggleLock(); setMenuOpen(false); }}>
                        {ownLocked ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}{ownLocked ? "Unlock table" : "Lock table"}
                    </button>
                    <button type="button" role="menuitem" className={`${ITEM} text-destructive`} disabled={locked} onClick={actions.deleteTable}><Trash2 className="h-4 w-4" />Delete table</button>
                </div>
            </TablePopoverContent>
        </Popover>}
    </>;
}
