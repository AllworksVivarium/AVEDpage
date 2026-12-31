import test from 'node:test';
import assert from 'node:assert/strict';
import zones from '../public/bar-portrait-zones.js';

test('Bicuillute has independent implant and visible-ear polygons using the existing ears pool',()=>{
 const implant=zones.layout('bicuillute','ears-implant'),ear=zones.layout('bicuillute','ears-left');
 assert.equal(implant.part,'ears');assert.equal(ear.part,'ears');
 assert.notDeepEqual(implant.bounds,ear.bounds);assert.equal(zones.layout('bicuillute','ears-right'),null);
 assert.ok(implant.bounds[1]<ear.bounds[1]);
 for(const id of Object.keys(zones.outlines.bicuillute)){const shape=zones.layout('bicuillute',id);assert.ok(shape.bounds.every(n=>Number.isFinite(n)&&n>=0&&n<=1));assert.match(shape.clip,/^polygon\(/);}
});

test('touch polygons stop at the counter instead of covering invisible legs',()=>{
 for(const id of ['body','arms-right']){const box=zones.layout('bicuillute',id,.72).bounds;assert.ok(box[1]+box[3]<=.720001);}
 assert.equal(zones.layout('bicuillute','body',.01),null);
 assert.deepEqual(zones.layout('bicuillute','ears-implant',.72).bounds,zones.layout('bicuillute','ears-implant').bounds);
});
