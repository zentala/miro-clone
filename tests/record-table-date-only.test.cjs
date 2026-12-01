const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdir, readFile, writeFile } = require('node:fs/promises');
const { join } = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { createCriticalEditor } = require('./critical-editor/setup.cjs');
const { editDateCell } = require('./record-table-date.cjs');

test('native date input saves the same cell and survives reload', { timeout: 120000 }, async t => {
    const { origin, page, evaluate, click, until, saved, databasePath } = await createCriticalEditor(t);
    const evidence = join(__dirname, '../.plan/e001-t19-evidence/date-only-r13');
    await mkdir(evidence, { recursive: true });
    try {
        await page('Page.navigate', { url: origin });
        await until('dashboard', () => evaluate('document.querySelector("h1")?.textContent === "Boards" && !document.body.textContent.includes("Loading boards")'));
        const newBoard = await until('unique New board button', () => evaluate(`(() => {
            const buttons = [...document.querySelectorAll('button')].filter(button => button.textContent.trim() === 'New board' && !button.disabled);
            if (buttons.length !== 1) return false;
            const r = buttons[0].getBoundingClientRect();
            return r.width && r.height ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : false;
        })()`));
        await page('Input.dispatchMouseEvent', { type: 'mouseMoved', ...newBoard });
        await page('Input.dispatchMouseEvent', { type: 'mousePressed', ...newBoard, button: 'left', buttons: 1, clickCount: 1 });
        await page('Input.dispatchMouseEvent', { type: 'mouseReleased', ...newBoard, button: 'left', buttons: 0, clickCount: 1 });
        await until('editor', () => evaluate('location.pathname.startsWith("/board/") && !!document.querySelector("button[aria-label=Table]")'));
        const boardUrl = await evaluate('location.href');
        const boardId = boardUrl.split('/').at(-1);
        await click('button[aria-label="Table"]');
        await until('table', () => evaluate('!!document.querySelector("[data-record-cell=date]")'));
        const read = async () => (await (await fetch(boardUrl.replace('/board/', '/api/boards/'))).json()).document;
        const waitDoc = (label, predicate) => until(label, async () => { const doc = await read(); return predicate(doc) ? doc : false; });
        const hasDateRow = table => table.columns.some(item => item.type === 'date') && table.rows.length > 0;
        const initial = await waitDoc('table with date column and row persisted', doc => doc.recordTables.some(hasDateRow));
        const table = initial.recordTables.find(hasDateRow);
        const column = table.columns.find(item => item.type === 'date');
        const row = table.rows[0];
        const dateCell = { tableId: table.id, rowId: row.id, columnId: column.id, initial: row.cells[column.id] };
        await writeFile(join(evidence, 'date-cell.json'), JSON.stringify(dateCell, null, 2));
        const nativeClick = async point => {
            await page('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point });
            await page('Input.dispatchMouseEvent', { type: 'mousePressed', ...point, button: 'left', buttons: 1, clickCount: 1 });
            await page('Input.dispatchMouseEvent', { type: 'mouseReleased', ...point, button: 'left', buttons: 0, clickCount: 1 });
        };
        const key = async (name, code, number) => {
            for (const type of ['keyDown', 'keyUp']) await page('Input.dispatchKeyEvent', { type, key: name, code, windowsVirtualKeyCode: number });
        };
        await editDateCell({ page, evaluate, click, until, nativeClick, key, waitDoc, dateCell, evidence });
        await saved();
        const database = new DatabaseSync(databasePath, { readOnly: true });
        let stored;
        try { stored = JSON.parse(database.prepare('SELECT document FROM boards WHERE id = ?').get(boardId).document); }
        finally { database.close(); }
        const value = doc => doc.recordTables.find(item => item.id === dateCell.tableId)?.rows.find(item => item.id === dateCell.rowId)?.cells[dateCell.columnId];
        assert.equal(value(stored), '2026-11-29', 'Exact cell is stored in SQLite');
        await page('Page.reload');
        await until('date table reloaded', () => evaluate('!!document.querySelector("[data-record-cell=date]")'));
        assert.equal(value(await read()), '2026-11-29', 'Exact cell survives reload');
        t.diagnostic(`Date sequence and trusted events: ${await readFile(join(evidence, 'date-trace.json'), 'utf8')}`);
        t.diagnostic(`SQLite and reload: ${JSON.stringify(dateCell)} = 2026-11-29`);
    } catch (error) {
        const tree = await page('Accessibility.getFullAXTree').catch(() => null);
        if (tree) await writeFile(join(evidence, 'accessibility-on-failure.json'), JSON.stringify(tree, null, 2));
        const trace = await evaluate('window.__dateTrace || null').catch(() => null);
        await writeFile(join(evidence, 'events-on-failure.json'), JSON.stringify(trace, null, 2));
        const shot = await page('Page.captureScreenshot', { format: 'png' }).catch(() => null);
        if (shot) await writeFile(join(evidence, 'failure.png'), Buffer.from(shot.data, 'base64'));
        throw error;
    }
});
