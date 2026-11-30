// Document schema, relations and migration checks on synthetic SQLite copies.
// Compiles the real TypeScript sources with the installed compiler; no extra framework.
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, mkdirSync, readFileSync, writeFileSync, copyFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { dirname, join, resolve } = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const ts = require('typescript');

const root = resolve(__dirname, '..');
const owned = mkdtempSync(join(tmpdir(), 'miro-document-model-'));
after(() => rmSync(owned, { recursive: true, force: true }));
const SOURCES = ['types/extraction.ts', 'types/canvas.ts', 'types/record-table.ts', 'types/board.ts', 'lib/record-tables.ts', 'lib/sqlite.ts', 'lib/document-version.ts',
    'lib/document-migrations.ts', 'lib/boards.ts', 'store/use-board-store.ts'];

function compile(outDir, file, source) {
    const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
    const target = join(outDir, file.replace(/\.ts$/, '.js'));
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, outputText);
    return target;
}
let builds = 0;
/** Fresh module instances bound to one disposable database file. */
function loadApp(databasePath) {
    const outDir = join(owned, `build-${++builds}`);
    for (const file of SOURCES) compile(outDir, file, readFileSync(join(root, file), 'utf8'));
    process.env.MIRO_SQLITE_PATH = databasePath;
    const load = file => require(join(outDir, file));
    return { boards: load('lib/boards.js'), version: load('lib/document-version.js'), migrations: load('lib/document-migrations.js'), store: load('store/use-board-store.js') };
}
const fill = { r: 10, g: 20, b: 30 };
/** Unversioned document with all five current layer types; record order differs from paint order. */
function legacyDocument() {
    return { layerIds: ['note-5', 'rect-1', 'path-3', 'ellipse-2', 'text-4'], layers: {
        'rect-1': { type: 0, x: 400, y: 260, width: 120, height: 80, fill },
        'ellipse-2': { type: 1, x: 640.5, y: 300.25, width: 90, height: 60, fill: { r: 255, g: 0, b: 0 }, value: '' },
        'path-3': { type: 2, x: 700, y: 420, width: 50, height: 25, fill, points: [[0, 0, 0.5], [25, 10, 0.5], [50, 25, 0.5]] },
        'text-4': { type: 3, x: 420, y: 420, width: 160, height: 50, fill, value: 'Synthetic text' },
        'note-5': { type: 4, x: 820, y: 240, width: 140, height: 140, fill: { r: 255, g: 249, b: 177 }, value: 'Synthetic note' },
    } };
}
function seed(databasePath, rows) {
    const db = new DatabaseSync(databasePath);
    db.exec('CREATE TABLE IF NOT EXISTS boards (id TEXT PRIMARY KEY, title TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, document TEXT NOT NULL)');
    for (const [id, title, text] of rows) db.prepare('INSERT INTO boards VALUES (?, ?, 1000, 1000, ?)').run(id, title, text);
    db.close();
}
function row(databasePath, id) {
    const db = new DatabaseSync(databasePath, { readOnly: true });
    try { return { ...db.prepare('SELECT * FROM boards WHERE id = ?').get(id) }; } finally { db.close(); }
}
const node = (type, extra = {}) => ({ type, x: 0, y: 0, width: 10, height: 10, fill, ...extra });
const current = (layers, layerIds = Object.keys(layers)) => ({ schemaVersion: 7, layerIds, layers, recordTables: [] });

test('pre-version documents open unchanged and save as v7 without losing IDs, order, title, geometry or content', () => {
    const databasePath = join(owned, 'upgrade.sqlite');
    const storedText = JSON.stringify(legacyDocument());
    seed(databasePath, [['legacy', 'Legacy board', storedText]]);
    const { boards } = loadApp(databasePath);
    const opened = boards.getBoard('legacy');
    assert.equal(opened.title, 'Legacy board');
    assert.deepEqual(opened.document, { schemaVersion: 7, ...legacyDocument(), recordTables: [] });
    assert.equal(row(databasePath, 'legacy').document, storedText, 'Opening must not rewrite the stored payload');
    boards.updateBoard('legacy', { document: opened.document });
    const saved = row(databasePath, 'legacy');
    assert.equal(saved.title, 'Legacy board');
    assert.deepEqual(JSON.parse(saved.document), { schemaVersion: 7, ...legacyDocument(), recordTables: [] });
    // An unversioned submission (for example from a client loaded before the upgrade) is upgraded, not refused.
    assert.equal(boards.updateBoard('legacy', { document: legacyDocument() }).document.schemaVersion, 7);
    assert.deepEqual(boards.createBoard('Fresh').document, { schemaVersion: 7, layerIds: [], layers: {}, recordTables: [] });
});

test('future schema versions are refused without rewriting the stored payload', () => {
    const databasePath = join(owned, 'future.sqlite');
    const futureText = '{"schemaVersion": 8, "layerIds": ["a"], "layers": {"a": {"type": 42, "shape": "unknown"}}}';
    seed(databasePath, [['future', 'Future board', futureText], ['ok', 'Readable', JSON.stringify(legacyDocument())]]);
    const { boards } = loadApp(databasePath);
    const before = row(databasePath, 'future');
    const refused = error => error instanceof boards.UnreadableBoardError && error.reason.code === 'unsupported-version' &&
        /version 8 is newer than supported version 7/.test(error.message);
    assert.throws(() => boards.getBoard('future'), refused);
    assert.throws(() => boards.updateBoard('future', { document: current({}) }), refused);
    assert.throws(() => boards.updateBoard('future', { title: 'Renamed' }), refused);
    assert.throws(() => boards.updateBoard('ok', { document: { schemaVersion: 8, layerIds: [], layers: {}, recordTables: [] } }),
        error => error.code === 'unsupported-version');
    assert.deepEqual(row(databasePath, 'future'), before, 'Title, payload text and timestamp stay byte-identical');
    const listed = Object.fromEntries(boards.listBoards().map(entry => [entry.id, entry]));
    assert.equal(listed.future.document, null);
    assert.equal(listed.future.documentError.code, 'unsupported-version');
    assert.equal(listed.ok.document.schemaVersion, 7);
});

test('validation separates duplicate IDs, missing references, cycles and unsupported records from accepted schema', () => {
    const databasePath = join(owned, 'validation.sqlite');
    const accepted = current({ frame: { type: 7, x: 0, y: 0, width: 10, height: 10, name: 'Frame', locked: true },
        inner: { type: 7, x: 0, y: 0, width: 10, height: 10, name: 'Inner', parentId: 'frame' },
        leaf: node(3, { parentId: 'inner', locked: false, value: 'x' }) });
    seed(databasePath, [['board', 'Validation', JSON.stringify(accepted)]]);
    const { boards, migrations } = loadApp(databasePath);
    assert.deepEqual(migrations.upgradeDocument(accepted), accepted);
    const cases = [
        ['duplicate-id', current({ a: node(0) }, ['a', 'a'])],
        ['missing-reference', current({ a: node(0) }, ['a', 'ghost'])],
        ['missing-reference', current({ a: node(0), b: node(0) }, ['a'])],
        ['missing-reference', current({ a: node(0, { parentId: 'ghost' }) })],
        ['cycle', current({ a: node(0, { parentId: 'a' }) })],
        ['cycle', current({ a: { type: 7, x: 0, y: 0, width: 10, height: 10, name: 'A', parentId: 'c' },
            b: { type: 7, x: 0, y: 0, width: 10, height: 10, name: 'B', parentId: 'a' },
            c: { type: 7, x: 0, y: 0, width: 10, height: 10, name: 'C', parentId: 'b' },
            d: { type: 7, x: 0, y: 0, width: 10, height: 10, name: 'D', parentId: 'b' } })],
        ['unsupported-record', current({ a: node(9) })],
        ['invalid-schema', current({ a: node(0, { locked: 'yes' }) })],
        ['invalid-schema', current({ a: node(0, { parentId: '' }) })],
        ['invalid-schema', current({ a: node(0, { legacyParentId: '' }) })],
        ['invalid-schema', current({ a: node(0, { legacyParentId: 42 }) })],
        ['invalid-schema', current({ a: node(2, { points: [[0, 0, 0]] }) })],
        ['invalid-schema', { schemaVersion: 0, layerIds: [], layers: {} }],
    ];
    const before = row(databasePath, 'board');
    for (const [code, document] of cases) {
        assert.throws(() => migrations.upgradeDocument(document), error => error.code === code, `${code}: ${JSON.stringify(document)}`);
        assert.throws(() => boards.updateBoard('board', { document }), error => error.code === code);
    }
    assert.deepEqual(row(databasePath, 'board'), before, 'Refused saves leave the last accepted document in place');
    assert.equal(boards.getBoard('board').document.layers.leaf.parentId, 'inner');
});

test('ordered record tables validate and round-trip through board JSON persistence', () => {
    const databasePath = join(owned, 'record-tables.sqlite');
    const { boards, migrations } = loadApp(databasePath);
    const table = {
        id: 'tasks',
        columns: [
            { id: 'title', name: 'Title', type: 'text' },
            { id: 'effort', name: 'Effort', type: 'number' },
            { id: 'due', name: 'Due', type: 'date' },
            { id: 'status', name: 'Status', type: 'single-choice', options: [
                { id: 'todo', label: 'To do' }, { id: 'done', label: 'Done' },
            ] },
        ],
        rows: [
            { id: 'row-b', cells: { title: 'Second', effort: null, due: null, status: 'done' } },
            { id: 'row-a', cells: { title: 'First', effort: 1.5, due: '2024-02-29', status: null } },
        ],
    };
    const document = { schemaVersion: 7, layerIds: [], layers: {}, recordTables: [table] };
    const board = boards.createBoard('Tables');
    const saved = boards.updateBoard(board.id, { document });
    assert.deepEqual(saved.document.recordTables, [table]);
    assert.deepEqual(JSON.parse(row(databasePath, board.id).document).recordTables, [table]);
    assert.deepEqual(boards.getBoard(board.id).document.recordTables, [table]);

    const invalid = structuredClone(document);
    invalid.recordTables[0].rows[0].cells.effort = Infinity;
    assert.throws(() => migrations.upgradeDocument(invalid), error => error.code === 'invalid-schema');
    const duplicate = structuredClone(document);
    duplicate.recordTables.push(structuredClone(table));
    assert.throws(() => migrations.upgradeDocument(duplicate), error => error.code === 'duplicate-id');
    assert.deepEqual(boards.getBoard(board.id).document.recordTables, [table], 'Invalid saves leave stored tables untouched');
});

test('v1 through v5 documents upgrade to v7; image, product card, frame and record tables validate', () => {
    const { migrations, version } = loadApp(join(owned, 'images.sqlite'));
    const legacy = { schemaVersion: 2, layerIds: ['old'], layers: { old: node(0) } };
    assert.deepEqual(migrations.upgradeDocument(legacy), { ...legacy, schemaVersion: 7, recordTables: [] });
    const v3 = { schemaVersion: 3, layerIds: ['old'], layers: { old: node(0) } };
    assert.deepEqual(migrations.upgradeDocument(v3), { ...v3, schemaVersion: 7, recordTables: [] });
    const v4 = { schemaVersion: 4, layerIds: ['old'], layers: { old: node(0) } };
    assert.deepEqual(migrations.upgradeDocument(v4), { ...v4, schemaVersion: 7, recordTables: [] });
    const v5 = { schemaVersion: 5, layerIds: [], layers: {} };
    assert.deepEqual(migrations.upgradeDocument(v5), { ...v5, schemaVersion: 7, recordTables: [] });
    const unversioned = { layerIds: ['child', 'parent'], layers: {
        child: node(3, { parentId: 'parent', locked: true, x: 18, y: 29, value: 'legacy' }),
        parent: node(0, { x: 40, y: 50 }),
    } };
    const unversionedBefore = structuredClone(unversioned);
    const upgradedUnversioned = migrations.upgradeDocument(unversioned);
    assert.deepEqual(unversioned, unversionedBefore, 'Unversioned migration does not mutate its input');
    assert.deepEqual(upgradedUnversioned.layerIds, unversioned.layerIds);
    const { parentId: unversionedParentId, ...unversionedChildExpected } = unversioned.layers.child;
    assert.deepEqual(upgradedUnversioned.layers.child, { ...unversionedChildExpected, legacyParentId: unversionedParentId });
    assert.equal(Object.hasOwn(upgradedUnversioned.layers.child, 'parentId'), false);
    assert.deepEqual(upgradedUnversioned.layers.parent, unversioned.layers.parent);
    const dangling = { schemaVersion: 2, layerIds: ['child'], layers: { child: node(4, { parentId: 'deleted', locked: true, x: 73 }) } };
    const upgradedDangling = migrations.upgradeDocument(dangling);
    const { parentId: danglingParentId, ...danglingChildExpected } = dangling.layers.child;
    assert.deepEqual(upgradedDangling.layers.child, { ...danglingChildExpected, legacyParentId: danglingParentId });
    assert.equal(Object.hasOwn(upgradedDangling.layers.child, 'parentId'), false);
    const cyclic = { schemaVersion: 4, layerIds: ['a', 'b'], layers: {
        a: node(0, { parentId: 'b', locked: true, x: 12 }), b: node(3, { parentId: 'a', value: 'cycle' }),
    } };
    const upgradedCycle = migrations.upgradeDocument(cyclic);
    const { parentId: cycleAParentId, ...cycleAExpected } = cyclic.layers.a;
    const { parentId: cycleBParentId, ...cycleBExpected } = cyclic.layers.b;
    assert.deepEqual(upgradedCycle.layers.a, { ...cycleAExpected, legacyParentId: cycleAParentId });
    assert.deepEqual(upgradedCycle.layers.b, { ...cycleBExpected, legacyParentId: cycleBParentId });
    assert.deepEqual(upgradedCycle.layerIds, cyclic.layerIds);
    const image = { type: 5, x: 12, y: 24, width: 160, height: 90, assetId: 'a'.repeat(64) };
    const document = { schemaVersion: 7, layerIds: ['image'], layers: { image }, recordTables: [] };
    assert.deepEqual(migrations.upgradeDocument(document), document);
    for (const assetId of ['', '../unsafe', 'A'.repeat(64)]) {
        assert.throws(() => version.validateDocument({ ...document, layers: { image: { ...image, assetId } } }),
            error => error.code === 'invalid-schema');
    }
    assert.throws(() => version.validateDocument({ ...document, layers: { image: { ...image, fill } } }),
        error => error.code === 'invalid-schema', 'image data belongs in the asset store, not an inline fill');
    for (const geometry of [{ width: 0 }, { height: 0 }]) {
        assert.throws(() => version.validateDocument({ ...document, layers: { image: { ...image, ...geometry } } }),
            error => error.code === 'invalid-schema', 'image dimensions must be positive');
    }
    const card = { type: 6, x: 20, y: 30, width: 280, height: 240, sourceUrl: 'https://shop.example/products/coat?variant=blue',
        variantUrl: 'https://shop.example/products/coat?variant=blue', title: 'Blue coat', assetId: 'b'.repeat(64),
        titleSource: 'manual', imageSource: 'manual', extractionStatus: 'unsupported' };
    const cardDocument = current({ card });
    assert.deepEqual(migrations.upgradeDocument(cardDocument), cardDocument);
    const frame = { type: 7, x: -20, y: 10, width: 240, height: 180, name: 'Outer' };
    const framed = current({ frame, child: node(0, { parentId: 'frame', x: 500, y: 600 }) });
    assert.deepEqual(migrations.upgradeDocument(framed), framed);
    for (const name of ['', '   ', 4]) {
        assert.throws(() => version.validateDocument({ ...framed, layers: { ...framed.layers, frame: { ...frame, name } } }),
            error => error.code === 'invalid-schema');
    }
    for (const sourceUrl of ['javascript:alert(1)', 'data:text/html,unsafe']) {
        assert.throws(() => version.validateDocument({ ...cardDocument, layers: { card: { ...card, sourceUrl } } }),
            error => error.code === 'invalid-schema');
    }
    assert.throws(() => version.validateDocument({ ...cardDocument, layers: { card: { ...card, assetId: '../unsafe' } } }),
        error => error.code === 'invalid-schema');
    const zeroSizeVector = current({ vector: node(0, { width: 0, height: 0 }) });
    assert.deepEqual(version.validateDocument(zeroSizeVector), zeroSizeVector,
        'zero-size vector geometry remains compatible');
});

test('effective lock inherits from every ancestor without copying own lock bits', () => {
    const { version, boards } = loadApp(join(owned, 'locks.sqlite'));
    const doc = current({ outer: { type: 7, x: 0, y: 0, width: 10, height: 10, name: 'Outer', locked: true },
        inner: { type: 7, x: 0, y: 0, width: 10, height: 10, name: 'Inner', parentId: 'outer' },
        ownLocked: node(3, { parentId: 'inner', locked: true }), free: node(3, { parentId: 'inner' }), root: node(1) });
    const effective = () => Object.fromEntries(doc.layerIds.map(id => [id, version.isEffectivelyLocked(doc, id)]));
    assert.deepEqual(effective(), { outer: true, inner: true, ownLocked: true, free: true, root: false });
    doc.layers.outer.locked = false;
    assert.deepEqual(effective(), { outer: false, inner: false, ownLocked: true, free: false, root: false });
    doc.layers.inner.locked = true;
    assert.deepEqual(effective(), { outer: false, inner: true, ownLocked: true, free: true, root: false });
    const board = boards.createBoard('Locks');
    const saved = boards.updateBoard(board.id, { document: doc }).document;
    assert.deepEqual(Object.fromEntries(doc.layerIds.map(id => [id, saved.layers[id].locked])),
        { outer: false, inner: true, ownLocked: true, free: undefined, root: undefined }, 'Only own lock bits persist');
});

test('product card source, variant and local asset mapping survive store undo and redo', async () => {
    const { store, migrations } = loadApp(join(owned, 'product-card-history.sqlite'));
    const previousFetch = globalThis.fetch;
    globalThis.fetch = async () => ({ ok: true });
    try {
        const card = {
            type: 6,
            x: 20,
            y: 30,
            width: 320,
            height: 272,
            sourceUrl: 'https://shop.example/products/coat?variant=blue',
            variantUrl: 'https://shop.example/products/coat?variant=blue',
            title: 'Blue coat',
            assetId: 'a'.repeat(64),
            extractionStatus: 'ready',
        };
        const document = current({ card });
        const board = new store.BoardStore({
            id: 'product-history',
            title: 'Synthetic board',
            createdAt: 1,
            updatedAt: 1,
            document,
        });
        board.mutate(({ storage }) => {
            const layer = storage.get('layers').get('card');
            layer.set('variantUrl', 'https://shop.example/products/coat?variant=green');
            layer.set('assetId', 'b'.repeat(64));
            layer.set('imageSource', 'manual');
        });
        const edited = structuredClone(board.document);
        assert.equal(edited.layers.card.sourceUrl, card.sourceUrl);
        assert.equal(edited.layers.card.variantUrl, 'https://shop.example/products/coat?variant=green');
        assert.equal(edited.layers.card.assetId, 'b'.repeat(64));
        assert.deepEqual(migrations.upgradeDocument(JSON.parse(JSON.stringify(edited))), edited,
            'The complete card mapping remains serializable as board document data');

        board.history.undo();
        assert.deepEqual(board.document.layers.card, card);
        board.history.redo();
        assert.deepEqual(board.document, edited);
        await board.queue;
    } finally {
        globalThis.fetch = previousFetch;
    }
});

test('store deletes a parent without dangling references and rolls back relation violations', async () => {
    const { store, version } = loadApp(join(owned, 'store.sqlite'));
    const saves = [];
    const realFetch = globalThis.fetch;
    globalThis.fetch = async (url, init) => { saves.push(JSON.parse(init.body).document); return { ok: true }; };
    try {
        const document = current({ outer: { type: 7, x: 0, y: 0, width: 10, height: 10, name: 'Outer' },
            inner: { type: 7, x: 50, y: 0, width: 10, height: 10, name: 'Inner', parentId: 'outer' },
            leaf: node(4, { parentId: 'inner', y: 70 }) });
        const board = new store.BoardStore({ id: 'b', title: 'Store', createdAt: 1, updatedAt: 1, document });
        board.mutate(({ storage }) => { storage.get('layers').delete('inner'); const ids = storage.get('layerIds'); ids.delete(ids.indexOf('inner')); });
        assert.deepEqual(board.document.layers.leaf, node(4, { parentId: 'outer', y: 70 }), 'Child moves up a level with unchanged geometry');
        assert.equal(version.isEffectivelyLocked(board.document, 'leaf'), false,
            'Deleting the unlocked inner frame leaves its child under an unlocked parent');
        const snapshot = structuredClone(board.document);
        assert.throws(() => board.mutate(({ storage }) => { storage.get('layers').get('outer').set('parentId', 'leaf'); }),
            error => error instanceof version.DocumentError && error.code === 'cycle');
        assert.deepEqual(board.document, snapshot, 'Rejected mutation is rolled back');
        assert.equal(board.past.length, 1, 'Rejected mutation adds no history entry');
        await board.queue;
        assert.equal(saves.length, 1, 'Rejected mutation enqueues no save');
        assert.deepEqual(saves[0], snapshot);
    } finally { globalThis.fetch = realFetch; }
});

test('upgrade, app rollback and backup recovery on synthetic database copies', () => {
    const original = join(owned, 'rollback-original.sqlite');
    const v2Document = { schemaVersion: 2, ...legacyDocument(), layers: {
        ...legacyDocument().layers,
        'text-4': { ...legacyDocument().layers['text-4'], parentId: 'rect-1' },
    } };
    const v2Text = JSON.stringify(v2Document);
    seed(original, [['one', 'First', v2Text], ['two', 'Second', JSON.stringify({ layerIds: [], layers: {} })]]);
    const backup = join(owned, 'rollback-backup.sqlite');
    copyFileSync(original, backup);
    const working = join(owned, 'rollback-working.sqlite');
    copyFileSync(original, working);
    // Opening upgrades in memory; only the later accepted save changes stored bytes.
    const upgraded = loadApp(working).boards;
    const opened = upgraded.getBoard('one').document;
    assert.equal(row(working, 'one').document, v2Text, 'Opening must not rewrite the stored payload');
    assert.equal(opened.layers['text-4'].legacyParentId, 'rect-1');
    assert.equal(Object.hasOwn(opened.layers['text-4'], 'parentId'), false);
    upgraded.updateBoard('one', { document: opened });
    upgraded.updateBoard('two', { document: upgraded.getBoard('two').document });
    const savedLegacy = loadApp(working).boards.getBoard('one').document;
    assert.equal(savedLegacy.layers['text-4'].legacyParentId, 'rect-1');
    assert.equal(Object.hasOwn(savedLegacy.layers['text-4'], 'parentId'), false, 'Accepted save and reload keep the legacy parent inactive');
    const withRelations = upgraded.getBoard('one').document;
    withRelations.layers['rect-1'].locked = true;
    upgraded.updateBoard('one', { document: withRelations });
    // Rollback: the pre-version validator still accepts v2 payloads and keeps the unknown fields it saves back.
    const legacySource = readFileSync(join(root, 'tests/fixtures/pre-version-board.txt'), 'utf8');
    const legacy = require(compile(join(owned, 'pre-version'), 'types/board.ts', legacySource));
    const resaved = JSON.stringify(legacy.validateDocument(JSON.parse(row(working, 'one').document)));
    assert.deepEqual(JSON.parse(resaved), withRelations);
    assert.deepEqual(loadApp(working).boards.getBoard('one').document, withRelations, 'Upgraded app reopens the rolled-back save');
    // Recovery: the pre-upgrade copy is untouched and opens with the same content.
    assert.equal(row(backup, 'one').document, v2Text);
    const restored = loadApp(backup).boards;
    const expectedRestored = structuredClone(v2Document);
    expectedRestored.schemaVersion = 7;
    expectedRestored.recordTables = [];
    delete expectedRestored.layers['text-4'].parentId;
    expectedRestored.layers['text-4'].legacyParentId = 'rect-1';
    assert.deepEqual(restored.getBoard('one').document, expectedRestored);
    assert.equal(restored.getBoard('two').title, 'Second');
});

test('v6 table data migrates intact and v7 table layers require their dataset', () => {
    const { migrations, version } = loadApp(join(owned, 'table-v7.sqlite'));
    const table = { id: 'table', columns: [{ id: 'name', name: 'Name', type: 'text' }], rows: [{ id: 'row', cells: { name: 'Synthetic' } }] };
    const old = { schemaVersion: 6, layerIds: [], layers: {}, recordTables: [table] };
    assert.deepEqual(migrations.upgradeDocument(old), { ...old, schemaVersion: 7 });
    const layer = { type: 8, x: 10, y: 20, width: 200, height: 100, tableId: 'table' };
    const linked = { schemaVersion: 7, layerIds: ['layer'], layers: { layer }, recordTables: [table] };
    assert.deepEqual(version.validateDocument(linked), linked);
    assert.throws(() => version.validateDocument({ ...linked, recordTables: [] }), error => error.code === 'missing-reference');
    const alias = { ...linked, layerIds: ['layer', 'copy'], layers: { layer, copy: { ...layer, x: 30 } } };
    assert.throws(() => version.validateDocument(alias), error => error.code === 'duplicate-id');
    const separate = { ...alias, layers: { ...alias.layers, copy: { ...layer, tableId: 'copy-data' } }, recordTables: [table, { ...table, id: 'copy-data' }] };
    assert.deepEqual(version.validateDocument(separate), separate);
});
