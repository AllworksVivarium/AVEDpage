import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../public/bar-play.js',import.meta.url),'utf8');
test('pour animation starts before the response and a slow response adds no second animation wait',async()=>{
 let resolve,time=1000,animations=0,applied=0;const waits=[];
 const context={getSnapshot:()=>({myDrink:{id:1}}),generation:0,busy:false,pendingPour:null,paintAction:()=>{},error:()=>{},crypto:{randomUUID:()=> 'request-key'},action:{close(){}},pourMotion:()=>animations+=2,Date:{now:()=>time},api:()=>new Promise(r=>resolve=r),apply:()=>applied++,onError:()=>{},setTimeout:(fn,ms)=>{waits.push(ms);fn();}};
 vm.runInNewContext(source.slice(source.indexOf(' async function pourOnce('),source.indexOf(' async function drinkFrom('))+';result=pourOnce();',context);
 assert.equal(animations,2);assert.equal(applied,0);time=4000;resolve({pourReceipt:{amountMl:500}});await context.result;
 assert.equal(applied,1);assert.deepEqual(waits,[0]);assert.equal(animations,2);
});
test('confirmed drink redraws resume motion at its elapsed position instead of cutting off or restarting',()=>{
 let time=1000,node,orderId=1;const animations=[];
 const makeNode=()=>({animate(){const animation={currentTime:0};animations.push(animation);return animation;}});node=makeNode();
 const context={ownMotion:null,getSnapshot:()=>({myDrink:{id:orderId}}),root:{querySelector:()=>node},document:{hidden:false,body:{classList:{contains:()=>false}}},matchMedia:()=>({matches:false}),Date:{now:()=>time}};
 vm.runInNewContext(source.slice(source.indexOf(' function drawMotion('),source.indexOf(' function animateSips('))+';sipMotion(1,true);',context);
 assert.equal(animations.length,1);time=1300;node=makeNode();vm.runInNewContext('drawMotion(ownMotion)',context);assert.equal(animations.length,2);assert.equal(animations[1].currentTime,300);
 vm.runInNewContext('drawMotion(ownMotion)',context);assert.equal(animations.length,2,'same DOM node is not animated twice');
 orderId=2;node=makeNode();vm.runInNewContext('drawMotion(ownMotion)',context);assert.equal(animations.length,2,'a replacement order does not inherit the old sip');
});
test('sip sound and motion start before confirmation and do not mutate the confirmed drink',async()=>{
 let resolve,motions=0,sounds=0,applied=0;const drink={id:1,remainingMl:500};
 const context={getSnapshot:()=>({selfId:1,myDrink:drink}),generation:0,busy:false,pendingSip:null,predictedSips:new Set(),getIdentity:()=> 'anonymous',paintAction:()=>{},error:()=>{},crypto:{randomUUID:()=> 'request-key'},action:{open:true,close(){this.open=false;}},window:{AVEDBarSipSound:warmup=>{if(!warmup)sounds++;}},sipMotion:()=>motions++,api:()=>new Promise(r=>resolve=r),apply:()=>applied++,onError:()=>{},Date,setTimeout:fn=>fn()};
 vm.runInNewContext(source.slice(source.indexOf(' const drinkOnce='),source.indexOf(' async function pourOnce('))+';result=drinkOnce();',context);
 assert.equal(motions,1);assert.equal(sounds,1);assert.equal(applied,0);assert.equal(drink.remainingMl,500);resolve({});await context.result;assert.equal(applied,1);
});
