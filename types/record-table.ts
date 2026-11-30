export type RecordColumnBase = {
  id: string;
  name: string;
};

export type RecordTextColumn = RecordColumnBase & { type: 'text' };
export type RecordNumberColumn = RecordColumnBase & { type: 'number' };
export type RecordDateColumn = RecordColumnBase & { type: 'date' };
/** Named chip colours of a single-choice option; the UI maps each name to light and dark tokens. */
export const RECORD_CHOICE_COLORS = ['gray', 'red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink'] as const;
export type RecordChoiceColor = (typeof RECORD_CHOICE_COLORS)[number];

export type RecordChoiceOption = {
  id: string;
  label: string;
  /** Chip colour; absent means the neutral chip. */
  color?: RecordChoiceColor;
  /** Reserved for a later icon name shown in the chip's leading slot; nothing sets it yet. */
  icon?: string;
};

export type RecordChoiceColumn = RecordColumnBase & {
  type: 'single-choice';
  options: RecordChoiceOption[];
};

export type RecordColumn =
  | RecordTextColumn
  | RecordNumberColumn
  | RecordDateColumn
  | RecordChoiceColumn;

export type RecordCellValue = string | number | null;
export type RecordRow = {
  id: string;
  cells: Record<string, RecordCellValue>;
};

export type RecordTable = {
  id: string;
  /** Title shown in the table's frame; absent means "Table". */
  name?: string;
  columns: RecordColumn[];
  rows: RecordRow[];
};

export type RecordTableValidation =
  | { valid: true; value: RecordTable }
  | { valid: false; errors: string[] };
