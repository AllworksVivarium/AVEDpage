import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

test('dialog launcher and visible title follow real counts after additions, deletions and reopening',()=>{
 const source=readFileSync(new URL('../public/admin-interactions.js',import.meta.url),'utf8');
 const helper=source.slice(source.indexOf(' function syncDialogSummary('),source.indexOf(' function upgrade('));
 let notify;
 const context={MutationObserver:class{constructor(callback){notify=callback;}observe(target,options){assert.equal(target,summary);assert.ok(options.subtree&&options.childList&&options.characterData);}}};
 vm.runInNewContext(helper+';globalThis.bind=syncDialogSummary;',context);
 const summary={querySelector:()=>null,textContent:'定时闲聊（3 句）'},button={textContent:''},title={textContent:''},close={setAttribute(key,value){this[key]=value;}};
 context.bind(summary,button,title,close);
 for(const count of [3,5,2,0,7]){
  summary.textContent='定时闲聊（'+count+' 句）';notify();
  assert.equal(button.textContent,summary.textContent);assert.equal(title.textContent,summary.textContent);assert.equal(close['aria-label'],'关闭'+summary.textContent);
 }
 notify();assert.equal(title.textContent,'定时闲聊（7 句）');
});

function fixture(){
 const source=readFileSync(new URL('../public/admin-interactions.js',import.meta.url),'utf8');
 const helper=source.slice(source.indexOf(' function protectBackdropSelection('),source.indexOf(' function upgrade('));
 const context={};vm.runInNewContext(helper+';globalThis.bind=protectBackdropSelection;',context);
 const listeners=new Map();let closed=0;
 const dialog={getBoundingClientRect:()=>({left:100,right:980,top:100,bottom:700}),addEventListener(type,fn){if(!listeners.has(type))listeners.set(type,[]);listeners.get(type).push(fn);},close(){closed++;fire('close');}};
 const fire=(type,changes={})=>{for(const listener of listeners.get(type)||[])listener({target:dialog,clientX:1040,clientY:300,button:0,isPrimary:true,detail:1,...changes});};
 context.bind(dialog);return {dialog,fire,get closed(){return closed;}};
}

test('dragging a text selection beyond any edge of the admin editor never dismisses it',()=>{
 for(const end of [{clientX:40},{clientX:1040},{clientY:40},{clientY:760}]){
  const f=fixture();f.fire('pointerdown',{target:{tagName:'TEXTAREA'},clientX:300,clientY:300});f.fire('click',end);assert.equal(f.closed,0);
 }
 const f=fixture();f.fire('pointerdown',{clientX:300,clientY:300});f.fire('click');assert.equal(f.closed,0,'dragging from dialog padding also remains safe');
});

test('clear outside clicks close the editor while edge misses, drags and cancelled gestures do not',()=>{
 const click=(start,end=start)=>{const f=fixture();f.fire('pointerdown',start);f.fire('click',end);return f.closed;};
 assert.equal(click({clientX:1040}),1);
 assert.equal(click({clientX:40}),1);
 assert.equal(click({clientY:40}),1);
 assert.equal(click({clientY:760}),1);
 for(const edge of [{clientX:90},{clientX:990},{clientX:300,clientY:90},{clientX:300,clientY:710}])assert.equal(click(edge),0,'24px around the editor is a safe area');
 assert.equal(click({clientX:1040},{clientX:300}),0);
 assert.equal(click({clientX:1040},{clientX:1080}),0);
 assert.equal(click({button:2}),0);
 assert.equal(click({isPrimary:false}),0);
 assert.equal(click({clientX:1040},{detail:0}),0);
 const f=fixture();f.fire('pointerdown');f.fire('pointercancel');f.fire('click');assert.equal(f.closed,0);
 f.fire('pointerdown');f.fire('close');f.fire('click');assert.equal(f.closed,0);
 f.fire('click');assert.equal(f.closed,0,'a click without a matching press cannot dismiss the editor');
});
