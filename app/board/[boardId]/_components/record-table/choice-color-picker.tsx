"use client";

import { useState } from "react";
import { Popover, PopoverAnchor } from "@/components/ui/popover";
import { RECORD_CHOICE_COLORS, type RecordChoiceColor, type RecordChoiceOption } from "@/types/record-table";
import { ColorSwatch } from "../color-picker";
import { CHOICE_COLORS } from "./choice-colors";
import { TablePopoverContent } from "./table-popover";

type ChoiceColorPickerProps = {
    option: RecordChoiceOption;
    themeClass: string;
    onChange: (color: RecordChoiceColor) => void;
};

/**
 * Option colour: the board's own colour square (`ColorSwatch` from the fill picker) with a fixed
 * named palette. No free colour here, because each name maps to a chip pair with checked text contrast.
 */
export function ChoiceColorPicker({ option, themeClass, onChange }: ChoiceColorPickerProps) {
    const current = option.color ?? "gray";
    const [open, setOpen] = useState(false);
    return <Popover open={open} onOpenChange={setOpen}>
        <PopoverAnchor asChild>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center">
                <ColorSwatch css={CHOICE_COLORS[current].swatch} label={`Colour of ${option.label}: ${CHOICE_COLORS[current].label}`} onClick={() => setOpen(!open)} />
            </span>
        </PopoverAnchor>
        <TablePopoverContent themeClass={themeClass} side="bottom" align="start" className="w-auto p-2">
            <div aria-label={`Colour of ${option.label}`} className="flex max-w-[164px] flex-wrap gap-2">
                {RECORD_CHOICE_COLORS.map(color => <ColorSwatch key={color} css={CHOICE_COLORS[color].swatch} label={CHOICE_COLORS[color].label}
                    selected={color === current} onClick={() => { onChange(color); setOpen(false); }} />)}
            </div>
        </TablePopoverContent>
    </Popover>;
}
