import type { RecordCellValue, RecordColumn } from "@/types/record-table";

const DATE_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function ChoicePill({ label }: { label?: string }) {
    if (!label) return null;
    return <span className="max-w-full truncate rounded bg-muted px-1.5 py-0.5 text-xs font-medium text-foreground">{label}</span>;
}

/** Read-only rendering of one cell, by field type. An empty cell renders nothing. */
export function CellValue({ column, value }: { column: RecordColumn; value: RecordCellValue }) {
    if (value === null) return null;
    if (column.type === "single-choice") return <ChoicePill label={column.options.find(option => option.id === value)?.label} />;
    if (column.type === "number") return <span className="block w-full truncate text-right tabular-nums">{value}</span>;
    if (column.type === "date") return <span className="truncate">{DATE_FORMAT.format(new Date(`${value}T00:00:00Z`))}</span>;
    return <span className="truncate">{value}</span>;
}
