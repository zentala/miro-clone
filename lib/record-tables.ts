import { RECORD_CHOICE_COLORS } from '../types/record-table';
import type {
  RecordCellValue,
  RecordChoiceColumn,
  RecordColumn,
  RecordTable,
  RecordTableValidation,
} from '../types/record-table';

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isId = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

function isIsoCalendarDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
}

/** Optional chip style of a choice option: a palette colour name and a reserved icon name. */
function isOptionStyle(option: Record<string, unknown>): boolean {
  const colorOk = option.color === undefined || (RECORD_CHOICE_COLORS as readonly unknown[]).includes(option.color);
  return colorOk && (option.icon === undefined || isId(option.icon));
}

function validateColumn(value: unknown, path: string, errors: string[]): value is RecordColumn {
  if (!isObject(value) || !isId(value.id) || !isId(value.name)) {
    errors.push(`${path} must have a non-empty id and name`);
    return false;
  }
  if (value.type === 'text' || value.type === 'number' || value.type === 'date') return true;
  if (value.type !== 'single-choice' || !Array.isArray(value.options)) {
    errors.push(`${path}.type is unsupported`);
    return false;
  }
  const optionIds = new Set<string>();
  value.options.forEach((option, index) => {
    if (!isObject(option) || !isId(option.id) || !isId(option.label)) {
      errors.push(`${path}.options[${index}] must have a non-empty id and label`);
    } else if (!isOptionStyle(option)) {
      errors.push(`${path}.options[${index}] has an unknown color or an empty icon`);
    } else if (optionIds.has(option.id)) {
      errors.push(`${path}.options has duplicate id ${option.id}`);
    } else {
      optionIds.add(option.id);
    }
  });
  return value.options.every((option) => isObject(option) && isId(option.id) && isId(option.label) && isOptionStyle(option))
    && optionIds.size === value.options.length;
}

function isValidCell(value: unknown, column: RecordColumn): value is RecordCellValue {
  if (value === null) return true;
  if (column.type === 'text') return typeof value === 'string';
  if (column.type === 'number') return typeof value === 'number' && Number.isFinite(value);
  if (column.type === 'date') return isIsoCalendarDate(value);
  return typeof value === 'string' && (column as RecordChoiceColumn).options.some((option) => option.id === value);
}

/** Validate table identity, ordered records, field values, and explicit empty cells. */
export function validateRecordTable(input: unknown): RecordTableValidation {
  const errors: string[] = [];
  if (!isObject(input) || !isId(input.id) || !Array.isArray(input.columns) || !Array.isArray(input.rows)) {
    return { valid: false, errors: ['table must have an id and ordered columns and rows'] };
  }
  if (input.name !== undefined && !isId(input.name)) errors.push('name must be a non-empty string when present');

  const columns = input.columns.filter((column, index) => validateColumn(column, `columns[${index}]`, errors));
  const columnIds = new Set(columns.map((column) => column.id));
  if (columnIds.size !== columns.length) errors.push('columns has duplicate ids');
  const rows: RecordTable['rows'] = [];
  const rowIds = new Set<string>();

  input.rows.forEach((row, rowIndex) => {
    const path = `rows[${rowIndex}]`;
    if (!isObject(row) || !isId(row.id) || !isObject(row.cells)) {
      errors.push(`${path} must have an id and cells`);
      return;
    }
    if (rowIds.has(row.id)) errors.push(`rows has duplicate id ${row.id}`);
    rowIds.add(row.id);
    const cells: Record<string, RecordCellValue> = {};
    for (const column of columns) {
      const value = row.cells[column.id];
      if (!Object.hasOwn(row.cells, column.id) || !isValidCell(value, column)) {
        errors.push(`${path}.cells.${column.id} has an invalid or missing value`);
      } else {
        Object.defineProperty(cells, column.id, {
          value,
          enumerable: true,
          writable: true,
          configurable: true,
        });
      }
    }
    for (const key of Object.keys(row.cells)) {
      if (!columnIds.has(key)) errors.push(`${path}.cells.${key} references an unknown column`);
    }
    rows.push({ id: row.id, cells });
  });

  if (errors.length > 0) return { valid: false, errors };
  return { valid: true, value: { id: input.id, ...(input.name === undefined ? {} : { name: input.name as string }), columns, rows } };
}
