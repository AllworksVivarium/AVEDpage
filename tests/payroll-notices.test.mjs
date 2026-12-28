import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
function fixture(){
 let user={id:1},now=100000,consumed=false,blocked=false,appHidden=false,failReceipt=false;
 const cards=[],calls=[];
 const document={hidden:false,getElementById:()=>({classList:{contains:()=>appHidden}}),querySelector:selector=>selector==='dialog[open]'?(blocked||cards.some(c=>c.open)?{}:null):null,addEventListener(){},body:{append:node=>cards.push(node)},createElement:tag=>{
  const listeners=new Map();return {tag,children:[],setAttribute(){},removeAttribute(){},append(...nodes){this.children.push(...nodes);},addEventListener(type,fn){listeners.set(type,fn);},showModal(){this.open=true;},close(){this.open=false;listeners.get('close')?.();},remove(){const i=cards.indexOf(this);if(i>=0)cards.splice(i,1);}};
 }};
 const context={window:{},document,Date:{now:()=>now}};
 vm.runInNewContext(readFileSync(new URL('../public/payroll-notices.js',import.meta.url),'utf8'),context);
 let responseGate=null;
 const notices=context.window.AVEDPayrollNotices.create({getUser:()=>user,api:async(path,options)=>{
  calls.push({path,options});if(responseGate)await responseGate;
  if(path.endsWith('/read')){if(failReceipt)throw Error('offline');const claimed=!consumed;consumed=true;return {ok:true,claimed};}
  return {items:consumed?[]:[{id:12,amount:200000,day:'2026-11-20'}]};
 }});
 return {notices,cards,calls,document,user:value=>user=value,block:value=>blocked=value,hideApp:value=>appHidden=value,advance:()=>now+=30000,consume:()=>consumed=true,gate:value=>responseGate=value,failReceipt:value=>failReceipt=value,button:()=>cards[0].children[2].children[0]};
}
test('salary receipt waits for a visible signed-in page and acknowledges only on explicit receipt',async()=>{
 const f=fixture();f.user(null);await f.notices.ensure();assert.equal(f.calls.length,0);
 f.user({id:1});f.hideApp(true);await f.notices.ensure();assert.equal(f.calls.length,0);
 f.hideApp(false);f.document.hidden=true;await f.notices.ensure();assert.equal(f.calls.length,0);
 f.document.hidden=false;f.block(true);await f.notices.ensure();assert.equal(f.calls.length,0);
 f.block(false);await f.notices.ensure();assert.equal(f.cards.length,1);
 assert.equal(f.cards[0].children[0].children[0].textContent,'工资已到账');assert.equal(f.cards[0].children[1].children[0].children[1].textContent,'200,000');
 assert.equal(f.calls.filter(c=>c.path.endsWith('/read')).length,0);assert.equal(f.button().textContent,'确认收到');await f.button().onclick();assert.equal(f.cards.length,0);
 await f.notices.ensure();assert.equal(f.cards.length,0);assert.equal(f.calls.filter(c=>c.path.endsWith('/read')).length,1);
});
test('closing without receipt leaves it unread and a new login displays it again',async()=>{
 const f=fixture();await f.notices.ensure();f.notices.close();f.advance();await f.notices.ensure();assert.equal(f.cards.length,0);
 assert.equal(f.calls.filter(c=>c.path.endsWith('/read')).length,0);f.user(null);await f.notices.ensure();f.user({id:1});await f.notices.ensure();assert.equal(f.cards.length,1);
});
test('an account switch during fetch cannot acknowledge or display another employee salary',async()=>{
 const f=fixture();let release;f.gate(new Promise(resolve=>release=resolve));const pending=f.notices.ensure();f.user({id:2});release();await pending;assert.equal(f.calls.length,1);assert.equal(f.cards.length,0);
});
test('failed acknowledgement keeps the card and permits a retry without duplicate requests',async()=>{
 const f=fixture();await f.notices.ensure();f.failReceipt(true);await f.button().onclick();assert.equal(f.cards.length,1);assert.equal(f.button().disabled,false);
 f.failReceipt(false);let release;f.gate(new Promise(resolve=>release=resolve));const button=f.button(),pending=button.onclick();await button.onclick();assert.equal(f.calls.filter(c=>c.path.endsWith('/read')).length,2);release();await pending;assert.equal(f.cards.length,0);
});
test('a receipt confirmed on another device accepts an idempotent acknowledgement',async()=>{
 const f=fixture();await f.notices.ensure();f.consume();await f.button().onclick();assert.equal(f.cards.length,0);await f.notices.ensure();assert.equal(f.cards.length,0);
});
