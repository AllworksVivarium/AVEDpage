import test from 'node:test';
import assert from 'node:assert/strict';
import {createStateDelta} from '../server-state-delta.mjs';
test('delta preserves nested edits, explicit clears and independent connection baselines',()=>{
 const encode=createStateDelta(),data={selfId:1,settings:{enabled:true},items:[1],removed:'old'};
 assert.deepEqual(JSON.parse(encode(data)),data);
 data.settings.enabled=false;data.items.push(2);delete data.removed;
 const patch=JSON.parse(encode(data));assert.deepEqual(patch,{_delta:true,settings:{enabled:false},items:[1,2],removed:null});
 assert.deepEqual(JSON.parse(createStateDelta()(data)),data);
 assert.deepEqual(JSON.parse(encode(data)),{_delta:true});
});

test('browser reconstructs against the stream baseline rather than mutated UI or HTTP state',async()=>{
 const {readFileSync}=await import('node:fs'),vm=await import('node:vm');
 const source=readFileSync(new URL('../public/bar-ui.js',import.meta.url),'utf8');
 const start=source.indexOf('let streamState=null;source=new EventSource'),end=source.indexOf('source.onerror=',start);
 assert.ok(start>0&&end>start);
 let listener,last;const context={open:true,version:1,visit:1,source:null,EventSource:class{addEventListener(_name,fn){listener=fn;}},receive(data){last=data;}};
 vm.runInNewContext(source.slice(start,end),context);
 const event=data=>listener({data:JSON.stringify(data)});
 event({selfId:1,barPreferences:{glassId:'old'},balance:100});last.barPreferences={glassId:'optimistic'};last.balance=50;
 event({_delta:true,serverTime:2});assert.equal(last.barPreferences.glassId,'old');assert.equal(last.balance,100);
 // Reconnection replaces the complete baseline, and explicit nulls clear stale UI.
 event({selfId:1,balance:200,myDrink:{id:2}});event({_delta:true,myDrink:null});assert.equal(last.myDrink,null);assert.equal(last.barPreferences,undefined);
});
