import assert from 'node:assert/strict';
import {findTool,toolList} from '../tools/registry.js';
import '../tools/room.js';
const room=findTool('room');
assert.ok(room);
assert.equal(findTool('غرفة'),room);
/* الأسماء القديمة أوضاعٌ في الأداة الواحدة */
const qr=findTool('quickroom');
assert.ok(qr&&qr.id==='room'&&qr.preset==='rect');
assert.equal(findTool('qroom'),qr);
assert.equal(findTool('غرفة_سريعة'),qr);
assert.equal(qr.steps.length,2);
assert.ok(qr.steps[1].box);
assert.ok(qr.opts.some(x=>x.k==='name'));
const ar=findTool('area');
assert.ok(ar&&ar.id==='room'&&ar.preset==='inside');
assert.equal(findTool('a'),ar);
const gr=findTool('guidedroom');
assert.ok(gr&&gr.id==='room'&&gr.preset==='wizard'&&gr.own===1&&gr.noplan===1);
/* ولا تكرار في قائمة الأدوات */
assert.equal(toolList().filter(d=>d.id==='room').length,1);
console.log('room registration: ok');
