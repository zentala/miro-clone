import type { RecordCellValue, RecordChoiceOption, RecordColumn } from "@/types/record-table";
import { CHOICE_COLORS } from "./choice-colors";

const DATE_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/**
 * One option as a chip. The leading slot holds a colour mark today; a later icon takes the same slot,
 * so adding icons does not change the chip's size or layout.
 */
export function ChoicePill({ option }: { option?: RecordChoiceOption }) {
    if (!option) return null;
    const color = CHOICE_COLORS[option.color ?? "gray"];
    return <span data-choice-color={option.color ?? "gray"} className={`inline-flex max-w-full items-center gap-1.5 rounded px-1.5 py-0.5 text-xs font-medium ${color.chip}`}>
        <span aria-hidden="true" data-choice-slot="mark" className={`h-2 w-2 shrink-0 rounded-full ${color.mark}`} />
        <span className="truncate">{option.label}</span>
    </span>;
}

/** Read-only rendering of one cell, by field type. An empty cell renders nothing. */
export function CellValue({ column, value }: { column: RecordColumn; value: RecordCellValue }) {
    if (value === null) return null;
    if (column.type === "single-choice") return <ChoicePill option={column.options.find(option => option.id === value)} />;
    if (column.type === "number") return <span className="block w-full truncate text-right tabular-nums">{value}</span>;
    if (column.type === "date") return <span className="truncate">{DATE_FORMAT.format(new Date(`${value}T00:00:00Z`))}</span>;
    return <span className="truncate">{value}</span>;
}
