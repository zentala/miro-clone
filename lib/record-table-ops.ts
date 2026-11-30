/**
 * Pure edits of one record table. Every function changes the given draft in place;
 * the caller owns the copy (see `RecordTableList.get`) and writes it back once.
 */
import type {
  RecordCellValue,
  RecordChoiceOption,
  RecordColumn,
  RecordRow,
  RecordTable,
} from '@/types/record-table';

export type RecordColumnType = RecordColumn['type'];
export type IdSource = () => string;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Parse what a person typed into a number cell; `undefined` means "not a number". */
export function parseNumberInput(text: string): number | null | undefined {
  const trimmed = text.trim().replace(',', '.');
  if (trimmed === '') return null;
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(trimmed)) return undefined;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : undefined;
}

/** Parse a typed calendar date (YYYY-MM-DD); `undefined` means "not a real date". */
export function parseDateInput(text: string): string | null | undefined {
  const trimmed = text.trim();
  if (trimmed === '') return null;
  if (!ISO_DATE.test(trimmed)) return undefined;
  const [year, month, day] = trimmed.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const real = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return real ? trimmed : undefined;
}

function emptyCells(columns: RecordColumn[]): RecordRow['cells'] {
  return Object.fromEntries(columns.map((column) => [column.id, null]));
}

export function setCell(table: RecordTable, rowId: string, columnId: string, value: RecordCellValue) {
  const row = table.rows.find((item) => item.id === rowId);
  if (row && table.columns.some((column) => column.id === columnId)) row.cells[columnId] = value;
}

/** Insert an empty row at `index` (end of the table when omitted). */
export function insertRow(table: RecordTable, newId: IdSource, index = table.rows.length) {
  table.rows.splice(index, 0, { id: newId(), cells: emptyCells(table.columns) });
}

export function deleteRow(table: RecordTable, rowId: string) {
  table.rows = table.rows.filter((row) => row.id !== rowId);
}

function moveItem<T>(items: T[], from: number, offset: number) {
  const to = from + offset;
  if (from < 0 || to < 0 || to >= items.length) return;
  const [item] = items.splice(from, 1);
  items.splice(to, 0, item);
}

export function moveRow(table: RecordTable, rowId: string, offset: -1 | 1) {
  moveItem(table.rows, table.rows.findIndex((row) => row.id === rowId), offset);
}

export function moveColumn(table: RecordTable, columnId: string, offset: -1 | 1) {
  moveItem(table.columns, table.columns.findIndex((column) => column.id === columnId), offset);
}

/** Append a text column with a name that is not used yet. */
export function addColumn(table: RecordTable, newId: IdSource): string {
  const names = new Set(table.columns.map((column) => column.name));
  let number = table.columns.length + 1;
  while (names.has(`Column ${number}`)) number += 1;
  const id = newId();
  table.columns.push({ id, name: `Column ${number}`, type: 'text' });
  table.rows.forEach((row) => { row.cells[id] = null; });
  return id;
}

export function deleteColumn(table: RecordTable, columnId: string) {
  if (table.columns.length <= 1) return;
  table.columns = table.columns.filter((column) => column.id !== columnId);
  table.rows.forEach((row) => { delete row.cells[columnId]; });
}

export function renameTable(table: RecordTable, name: string) {
  if (name.trim()) table.name = name.trim();
}

export function renameColumn(table: RecordTable, columnId: string, name: string) {
  const column = table.columns.find((item) => item.id === columnId);
  if (column && name.trim()) column.name = name.trim();
}

function convertCell(value: RecordCellValue, from: RecordColumn, to: RecordColumnType): RecordCellValue {
  if (value === null) return null;
  const text = from.type === 'single-choice'
    ? from.options.find((option) => option.id === value)?.label ?? ''
    : String(value);
  if (to === 'text') return text === '' ? null : text;
  if (to === 'number') return parseNumberInput(text) ?? null;
  if (to === 'date') return parseDateInput(text) ?? null;
  return null;
}

/** Count the filled cells that a change to `type` would clear, so the menu can say it first. */
export function countLostValues(table: RecordTable, columnId: string, type: RecordColumnType): number {
  const column = table.columns.find((item) => item.id === columnId);
  if (!column || column.type === type) return 0;
  return table.rows.filter((row) => row.cells[columnId] !== null
    && convertCell(row.cells[columnId], column, type) === null).length;
}

/** Change a column's field type; values that fit the new type are kept, the rest are cleared. */
export function setColumnType(table: RecordTable, columnId: string, type: RecordColumnType, newId: IdSource) {
  const index = table.columns.findIndex((item) => item.id === columnId);
  const column = table.columns[index];
  if (!column || column.type === type) return;
  table.rows.forEach((row) => { row.cells[columnId] = convertCell(row.cells[columnId], column, type); });
  const base = { id: column.id, name: column.name };
  table.columns[index] = type === 'single-choice'
    ? { ...base, type, options: [{ id: newId(), label: 'Option 1', color: 'gray' }] }
    : { ...base, type };
}

/** Replace a choice column's options; cells that pointed at a removed option are cleared. */
export function setChoiceOptions(table: RecordTable, columnId: string, options: RecordChoiceOption[]) {
  const column = table.columns.find((item) => item.id === columnId);
  if (!column || column.type !== 'single-choice') return;
  column.options = options.filter((option) => option.label.trim()).map((option) => ({ ...option, label: option.label.trim() }));
  const ids = new Set(column.options.map((option) => option.id));
  table.rows.forEach((row) => {
    const value = row.cells[columnId];
    if (typeof value === 'string' && !ids.has(value)) row.cells[columnId] = null;
  });
}
