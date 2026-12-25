import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
function fixture(){
 const dialogs=[],children=[],calls=[];
 const control=()=>({disabled:false,value:'0401',textContent:'',innerHTML:'',focus(){},replaceChildren(){this.innerHTML='';}});
 const makeDialog=()=>{const events={},nodes=new Map(),form={elements:{code:control()},querySelector(selector){if(!nodes.has(selector))nodes.set(selector,control());return nodes.get(selector);}};return {open:false,innerHTML:'',setAttribute(name,value){this[name]=value;},addEventListener(name,fn){events[name]=fn;},querySelector(selector){if(selector==='form')return form;if(!nodes.has(selector))nodes.set(selector,control());return nodes.get(selector);},showModal(){this.open=true;},close(){this.open=false;events.close?.();},remove(){}};};
 const context={window:{},document:{body:{append:dialog=>dialogs.push(dialog)},createElement:tag=>tag==='button'?{style:{},dataset:{},textContent:'',hidden:false}:makeDialog()}};
 vm.runInNewContext(readFileSync(new URL('../public/admin-bar-stats.js',import.meta.url),'utf8'),context);
 const ui=context.window.AVEDAdminBarStats({container:{append:entry=>children.push(entry)},api:async(path,options)=>{calls.push({path,options});if(JSON.parse(options.body).code!=='0401')throw Error('口令错误');return {items:[{name:'独一',visibleMs:0,talkCount:1,touchCount:2,touchCharge:100}]};},esc:String});
 return {ui,entry:children[0],dialogs,calls};
}
test('blank entry appears only for Duyi and no longer binds the module heading',()=>{
 const f=fixture();assert.equal(f.entry.textContent,'');
 for(const npc of ['jiang-zhengyi','waer','afulei','bicuillute','guanjue']){f.ui.select(npc);assert.equal(f.entry.hidden,true);f.entry.onclick();assert.equal(f.dialogs.length,0);}
 f.ui.select('duyi');assert.equal(f.entry.hidden,false);f.entry.onclick();assert.equal(f.dialogs.length,1);assert.equal(f.dialogs[0].open,true);f.ui.select('waer');assert.equal(f.dialogs[0].open,false);
});
test('password prompt conceals statistics until successful server verification',async()=>{
 const f=fixture();f.ui.select('duyi');f.entry.onclick();const dialog=f.dialogs[0],form=dialog.querySelector('form'),results=dialog.querySelector('[data-stats-results]');
 assert.equal(dialog['aria-label'],'请输入密码');assert.ok(dialog.innerHTML.includes('<h3>请输入密码</h3>'));assert.ok(!dialog.innerHTML.includes('互动统计'));assert.equal(f.calls.length,0);assert.equal(results.innerHTML,'');
 form.elements.code.value='wrong';await form.onsubmit({preventDefault(){}});assert.equal(results.innerHTML,'');
 form.elements.code.value='0401';await form.onsubmit({preventDefault(){}});assert.ok(results.innerHTML.includes('搭话次数'));assert.ok(results.innerHTML.includes('独一'));assert.equal(f.calls.length,2);
});
