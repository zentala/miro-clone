export type RecordColumnBase = {
  id: string;
  name: string;
};

export type RecordTextColumn = RecordColumnBase & { type: 'text' };
export type RecordNumberColumn = RecordColumnBase & { type: 'number' };
export type RecordDateColumn = RecordColumnBase & { type: 'date' };
export type RecordChoiceColumn = RecordColumnBase & {
  type: 'single-choice';
  options: Array<{ id: string; label: string }>;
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
  columns: RecordColumn[];
  rows: RecordRow[];
};

export type RecordTableValidation =
  | { valid: true; value: RecordTable }
  | { valid: false; errors: string[] };
