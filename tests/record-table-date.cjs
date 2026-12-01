const assert = require('node:assert/strict');
const { writeFile } = require('node:fs/promises');
const { join } = require('node:path');
const { dateSegments } = require('./record-table-ax.cjs');

async function editDateCell({ page, evaluate, click, until, nativeClick, key, waitDoc, dateCell, evidence }) {
    await evaluate(`(() => {
        window.__dateTrace = [];
        for (const type of ['keydown','keyup','input','change','blur']) document.addEventListener(type,event => {
            if (!(event.target instanceof HTMLInputElement) || event.target.getAttribute('aria-label') !== 'Date value') return;
            window.__dateTrace.push({type, trusted:event.isTrusted, key:event.key ?? null, code:event.code ?? null, value:event.target.value, target:event.target.getAttribute('aria-label'), time:performance.now()});
        },true);
    })()`);
    await click('[data-record-cell="date"]');
    await until('date editor focused', () => evaluate(`document.activeElement?.matches('input[aria-label="Date value"]')`));
    await page('Accessibility.enable');
    const dateEvidence = {cell:dateCell,segments:[]};
    const segmentTree = async (allowMissing = false) => {
        const { root } = await page('DOM.getDocument');
        const { nodeId } = await page('DOM.querySelector', { nodeId: root.nodeId, selector: 'input[type="date"][aria-label="Date value"]' });
        if (!nodeId) {
            if (allowMissing) return {};
            throw new Error('Active date input is missing');
        }
        const { node } = await page('DOM.describeNode', { nodeId });
        return dateSegments(await page('Accessibility.getFullAXTree'), node.backendNodeId);
    };
    const saveDate = async () => {
        dateEvidence.events = await evaluate('window.__dateTrace');
        dateEvidence.input = await evaluate(`(() => {const e=document.querySelector('input[aria-label="Date value"]');return e ? {value:e.value,valid:e.validity.valid,focused:document.activeElement===e} : null;})()`);
        dateEvidence.tree = await segmentTree(!dateEvidence.input);
        await writeFile(join(evidence,'date-trace.json'),JSON.stringify(dateEvidence,null,2));
    };
    for (const [label, digits, expected] of [['month','11',11],['day','29',29],['year','2026',2026]]) {
        let segments = await segmentTree();
        const segment = segments[label];
        const box = await page('DOM.getBoxModel',{backendNodeId:segment.backendDOMNodeId});
        const quad = box.model.content;
        const point = {x:(quad[0]+quad[2]+quad[4]+quad[6])/4,y:(quad[1]+quad[3]+quad[5]+quad[7])/4};
        await nativeClick(point);
        segments = await segmentTree();
        const focused = segments[label];
        assert.equal(focused.backendDOMNodeId, segment.backendDOMNodeId);
        assert.equal(focused?.focused,true, `Native ${label} segment focus not confirmed: ${JSON.stringify(segments)}`);
        const start = (await evaluate('window.__dateTrace')).length;
        for (const digit of digits) {
            const code = `Digit${digit}`, number = 48 + Number(digit);
            await page('Input.dispatchKeyEvent',{type:'keyDown',key:digit,code,text:digit,windowsVirtualKeyCode:number,nativeVirtualKeyCode:number});
            await page('Input.dispatchKeyEvent',{type:'keyUp',key:digit,code,windowsVirtualKeyCode:number,nativeVirtualKeyCode:number});
        }
        const events = (await evaluate('window.__dateTrace')).slice(start).filter(event => event.type === 'keydown' || event.type === 'keyup');
        assert.deepEqual(events.map(event => [event.type,event.key,event.code,event.trusted]), [...digits].flatMap(digit => [['keydown',digit,`Digit${digit}`,true],['keyup',digit,`Digit${digit}`,true]]));
        segments = await segmentTree();
        const after = segments[label];
        dateEvidence.segments.push({label,digits,point,focusBefore:focused,after,events,input:await evaluate(`document.querySelector('input[aria-label="Date value"]').value`)});
        await saveDate();
        assert.equal(Number(after?.value),expected,`${label} segment value: ${JSON.stringify(after)}`);
    }
    await saveDate();
    assert.deepEqual(dateEvidence.input,{value:'2026-11-29',valid:true,focused:true});
    await key('Enter','Enter',13);
    const enter = (await evaluate('window.__dateTrace')).filter(event => event.type === 'keydown' && event.key === 'Enter').at(-1);
    assert.deepEqual({trusted:enter?.trusted,target:enter?.target,value:enter?.value},{trusted:true,target:'Date value',value:'2026-11-29'});
    await until('date editor closed', () => evaluate(`!document.querySelector('input[aria-label="Date value"]')`));
    await waitDoc('exact date saved', doc => doc.recordTables.find(table=>table.id===dateCell.tableId)?.rows.find(row=>row.id===dateCell.rowId)?.cells[dateCell.columnId] === '2026-11-29');
    await saveDate();
}
module.exports = { editDateCell };
