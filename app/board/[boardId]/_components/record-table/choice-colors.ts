import type { RecordChoiceColor } from "@/types/record-table";

/**
 * Chip classes per option colour: Tailwind 100 background with 800 text in light (6.4:1 or more),
 * 900 background with 200 text in dark (6.9:1 or more), and a 500 mark in the leading slot.
 * `swatch` is the same 500 colour as CSS, for the board's shared colour square.
 */
export const CHOICE_COLORS: Record<RecordChoiceColor, { label: string; chip: string; mark: string; swatch: string }> = {
    gray: { label: "Gray", chip: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-100", mark: "bg-gray-500", swatch: "#6b7280" },
    red: { label: "Red", chip: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200", mark: "bg-red-500", swatch: "#ef4444" },
    orange: { label: "Orange", chip: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200", mark: "bg-orange-500", swatch: "#f97316" },
    yellow: { label: "Yellow", chip: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200", mark: "bg-yellow-500", swatch: "#eab308" },
    green: { label: "Green", chip: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200", mark: "bg-green-500", swatch: "#22c55e" },
    blue: { label: "Blue", chip: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200", mark: "bg-blue-500", swatch: "#3b82f6" },
    purple: { label: "Purple", chip: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200", mark: "bg-purple-500", swatch: "#a855f7" },
    pink: { label: "Pink", chip: "bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200", mark: "bg-pink-500", swatch: "#ec4899" },
};

/** Colour for the next new option: walk the palette after gray so neighbours differ. */
export function nextChoiceColor(count: number): RecordChoiceColor {
    const names = Object.keys(CHOICE_COLORS) as RecordChoiceColor[];
    return names[1 + (count % (names.length - 1))];
}
