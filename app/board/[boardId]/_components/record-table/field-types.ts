import { Calendar, ChevronDownCircle, Hash, Type, type LucideIcon } from "lucide-react";
import type { RecordColumnType } from "@/lib/record-table-ops";

/** The field types of the first slice, in the order the column menu lists them. */
export const FIELD_TYPES: Array<{ type: RecordColumnType; label: string; icon: LucideIcon }> = [
    { type: "text", label: "Text", icon: Type },
    { type: "number", label: "Number", icon: Hash },
    { type: "date", label: "Date", icon: Calendar },
    { type: "single-choice", label: "Single choice", icon: ChevronDownCircle },
];

export function fieldType(type: RecordColumnType) {
    return FIELD_TYPES.find(item => item.type === type) ?? FIELD_TYPES[0];
}
