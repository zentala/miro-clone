"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Popover, PopoverTrigger } from "@/components/ui/popover";
import { RECORD_CHOICE_COLORS, type RecordChoiceColor, type RecordChoiceOption } from "@/types/record-table";
import { CHOICE_COLORS } from "./choice-colors";
import { TablePopoverContent } from "./table-popover";

type ChoiceColorPickerProps = {
    option: RecordChoiceOption;
    themeClass: string;
    onChange: (color: RecordChoiceColor) => void;
};

/** Swatch button before an option name; opens the fixed eight-colour palette. */
export function ChoiceColorPicker({ option, themeClass, onChange }: ChoiceColorPickerProps) {
    const current = option.color ?? "gray";
    const [open, setOpen] = useState(false);
    return <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
            <button type="button" aria-label={`Colour of ${option.label}: ${CHOICE_COLORS[current].label}`}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-input ${CHOICE_COLORS[current].chip} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}>
                <span aria-hidden="true" className={`h-3 w-3 rounded-full ${CHOICE_COLORS[current].mark}`} />
            </button>
        </PopoverTrigger>
        <TablePopoverContent themeClass={themeClass} side="bottom" align="start" className="w-auto p-2">
            <div role="radiogroup" aria-label={`Colour of ${option.label}`} className="grid grid-cols-4 gap-1">
                {RECORD_CHOICE_COLORS.map(color => <button key={color} type="button" role="radio" aria-checked={color === current}
                    aria-label={CHOICE_COLORS[color].label} title={CHOICE_COLORS[color].label} onClick={() => { onChange(color); setOpen(false); }}
                    className={`flex h-10 w-10 items-center justify-center rounded-md ${CHOICE_COLORS[color].chip} ${color === current ? "ring-2 ring-blue-500" : ""} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}>
                    {color === current ? <Check className="h-4 w-4" aria-hidden="true" /> : <span aria-hidden="true" className={`h-3 w-3 rounded-full ${CHOICE_COLORS[color].mark}`} />}
                </button>)}
            </div>
        </TablePopoverContent>
    </Popover>;
}
