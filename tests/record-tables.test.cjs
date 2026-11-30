// Focused model checks compile and exercise the production TypeScript module.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join, resolve } = require('node:path');
const ts = require('typescript');

const root = resolve(__dirname, '..');
const source = readFileSync(join(root, 'lib/record-tables.ts'), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText.replace("require(\"../types/record-table\")", '{ RECORD_CHOICE_COLORS: ["gray", "red", "orange", "yellow", "green", "blue", "purple", "pink"] }');
const loadedModule = { exports: {} };
new Function('require', 'module', 'exports', compiled)(require, loadedModule, loadedModule.exports);
const { validateRecordTable } = loadedModule.exports;

const validTable = () => ({
  id: 'table-a',
  columns: [
    { id: 'title', name: 'Title', type: 'text' },
    { id: 'score', name: 'Score', type: 'number' },
    { id: 'due', name: 'Due', type: 'date' },
    { id: 'status', name: 'Status', type: 'single-choice', options: [
      { id: 'todo', label: 'To do' }, { id: 'done', label: 'Done' },
    ] },
  ],
  rows: [
    { id: 'row-a', cells: { title: 'Draft', score: 0, due: '2024-02-29', status: 'todo' } },
    { id: 'row-b', cells: { title: null, score: null, due: null, status: null } },
  ],
});

test('accepts stable IDs, ordered rows and columns, all supported types, and null empty cells', () => {
  const input = validTable();
  const result = validateRecordTable(input);
  assert.equal(result.valid, true);
  assert.deepEqual(result.value.columns.map(({ id }) => id), ['title', 'score', 'due', 'status']);
  assert.deepEqual(result.value.rows.map(({ id }) => id), ['row-a', 'row-b']);
  assert.equal(result.value.rows[1].cells.score, null);
});

test('preserves __proto__ as an own cell key without changing the cells prototype', () => {
  const table = {
    id: 'table-proto',
    columns: [{ id: '__proto__', name: 'Prototype key', type: 'text' }],
    rows: [{ id: 'row-proto', cells: Object.defineProperty({}, '__proto__', {
      value: 'kept', enumerable: true, writable: true, configurable: true,
    }) }],
  };

  const result = validateRecordTable(table);
  assert.equal(result.valid, true);
  const cells = result.value.rows[0].cells;
  assert.equal(Object.hasOwn(cells, '__proto__'), true);
  assert.equal(cells.__proto__, 'kept');
  assert.equal(Object.getPrototypeOf(cells), Object.prototype);
});

test('rejects missing, empty, or malformed table structures', () => {
  for (const input of [null, {}, { id: 'x', columns: [], rows: {} }, { id: '', columns: [], rows: [] }]) {
    assert.equal(validateRecordTable(input).valid, false);
  }
});

test('rejects duplicate row, column, and option IDs and unknown field types', () => {
  const duplicateRow = validTable();
  duplicateRow.rows[1].id = 'row-a';
  assert.equal(validateRecordTable(duplicateRow).valid, false);
  const duplicateColumn = validTable();
  duplicateColumn.columns[1].id = 'title';
  assert.equal(validateRecordTable(duplicateColumn).valid, false);
  const duplicateOption = validTable();
  duplicateOption.columns[3].options[1].id = 'todo';
  assert.equal(validateRecordTable(duplicateOption).valid, false);
  const unsupported = validTable();
  unsupported.columns[0].type = 'multi-choice';
  assert.equal(validateRecordTable(unsupported).valid, false);
});

test('rejects non-finite numbers, invalid calendar dates, invalid choices, and missing cell values', () => {
  for (const value of [NaN, Infinity, '1']) {
    const table = validTable();
    table.rows[0].cells.score = value;
    assert.equal(validateRecordTable(table).valid, false);
  }
  for (const value of ['2023-02-29', '2024-13-01', '2024-2-01', '2024-01-01T00:00:00Z']) {
    const table = validTable();
    table.rows[0].cells.due = value;
    assert.equal(validateRecordTable(table).valid, false);
  }
  const wrongChoice = validTable();
  wrongChoice.rows[0].cells.status = 'To do';
  assert.equal(validateRecordTable(wrongChoice).valid, false);
  const missingCell = validTable();
  delete missingCell.rows[0].cells.title;
  assert.equal(validateRecordTable(missingCell).valid, false);
});

test('choice colours and icon-ready metadata validate and survive normalization', () => {
  const table = validTable();
  table.name = 'Roadmap';
  table.columns[3].options[0].color = 'blue';
  table.columns[3].options[0].icon = 'flag';
  const result = validateRecordTable(table);
  assert.equal(result.valid, true);
  assert.equal(result.value.name, 'Roadmap');
  assert.deepEqual(result.value.columns[3].options[0], { id: 'todo', label: 'To do', color: 'blue', icon: 'flag' });
  table.columns[3].options[0].color = 'neon';
  assert.equal(validateRecordTable(table).valid, false);
});
