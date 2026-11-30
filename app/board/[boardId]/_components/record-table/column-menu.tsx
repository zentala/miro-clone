"use client";

import { useEffect, useState } from "react";
import { nanoid } from "nanoid";
import { ArrowLeft, ArrowRight, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { RecordChoiceColumn, RecordColumn } from "@/types/record-table";
import { ChoiceColorPicker } from "./choice-color-picker";
import { nextChoiceColor } from "./choice-colors";
import { FIELD_TYPES } from "./field-types";
import type { TableActions } from "./use-table-actions";

type ColumnMenuProps = {
    column: RecordColumn;
    index: number;
    columnCount: number;
    actions: TableActions;
    themeClass: string;
    onClose: () => void;
};

function ChoiceOptions({ column, actions, themeClass }: { column: RecordChoiceColumn; actions: TableActions; themeClass: string }) {
    const save = (options: RecordChoiceColumn["options"]) => actions.setChoiceOptions(column.id, options);
    return <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-xs font-medium text-muted-foreground">Options</legend>
        {column.options.map((option, index) => <div key={option.id} className="flex gap-1">
            <ChoiceColorPicker option={option} themeClass={themeClass}
                onChange={color => save(column.options.map(item => item.id === option.id ? { ...item, color } : item))} />
            <Input aria-label={`Option ${index + 1}`} defaultValue={option.label} className="h-10"
                onBlur={event => {
                    const label = event.target.value.trim();
                    if (label && label !== option.label) save(column.options.map(item => item.id === option.id ? { ...item, label } : item));
                    else event.target.value = option.label;
                }}
                onKeyDown={event => { if (event.key === "Enter") event.currentTarget.blur(); }} />
            <Button type="button" variant="board" size="icon" className="shrink-0" aria-label={`Remove option ${option.label}`}
                disabled={column.options.length <= 1} onClick={() => save(column.options.filter(item => item.id !== option.id))}><X className="h-4 w-4" /></Button>
        </div>)}
        <Button type="button" variant="board" className="justify-start gap-2 px-2"
            onClick={() => save([...column.options, { id: nanoid(), label: `Option ${column.options.length + 1}`, color: nextChoiceColor(column.options.length) }])}>
            <Plus className="h-4 w-4" />Add option
        </Button>
    </fieldset>;
}

/** Settings of one column: name, field type, choice options, position and removal. */
export function ColumnMenu({ column, index, columnCount, actions, themeClass, onClose }: ColumnMenuProps) {
    const [name, setName] = useState(column.name);
    useEffect(() => setName(column.name), [column.name]);
    return <div className="flex flex-col gap-3 text-sm">
        <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-muted-foreground">Column name</span>
            <Input aria-label="Column name" value={name} className="h-10" onChange={event => setName(event.target.value)}
                onBlur={() => { if (name.trim()) actions.renameColumn(column.id, name); else setName(column.name); }}
                onKeyDown={event => { if (event.key === "Enter") { event.currentTarget.blur(); onClose(); } }} />
        </label>
        <fieldset>
            <legend className="mb-1 text-xs font-medium text-muted-foreground">Field type</legend>
            <div role="radiogroup" aria-label="Field type" className="grid grid-cols-2 gap-1">
                {FIELD_TYPES.map(({ type, label, icon: Icon }) => <Button key={type} type="button" role="radio" aria-checked={column.type === type}
                    variant={column.type === type ? "boardActive" : "board"} className="justify-start gap-2 px-2"
                    onClick={() => actions.setColumnType(column.id, type)}><Icon className="h-4 w-4" />{label}</Button>)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Values that do not fit a new type are cleared. Undo brings them back.</p>
        </fieldset>
        {column.type === "single-choice" && <ChoiceOptions column={column} actions={actions} themeClass={themeClass} />}
        <div className="flex items-center gap-1 border-t pt-2">
            <Button type="button" variant="board" size="icon" aria-label="Move column left" disabled={index === 0}
                onClick={() => actions.moveColumn(column.id, -1)}><ArrowLeft className="h-4 w-4" /></Button>
            <Button type="button" variant="board" size="icon" aria-label="Move column right" disabled={index === columnCount - 1}
                onClick={() => actions.moveColumn(column.id, 1)}><ArrowRight className="h-4 w-4" /></Button>
            <Button type="button" variant="boardDestructive" className="ml-auto gap-2 px-2" disabled={columnCount <= 1}
                onClick={() => { actions.deleteColumn(column.id); onClose(); }}><Trash2 className="h-4 w-4" />Delete column</Button>
        </div>
    </div>;
}
