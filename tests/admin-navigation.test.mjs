import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

test('successful admin session keeps every declared menu visible and opens the bartender editor from its link',async()=>{
 const source=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const html=readFileSync(new URL('../public/admin-terminal.html',import.meta.url),'utf8');
 const tabs=[...html.matchAll(/<button class="tab[^\"]*" data-tab="([^\"]+)"/g)].map(match=>({dataset:{tab:match[1]},hidden:false,classList:{toggle(name,value){if(name==='hidden')this.owner.hidden=value;}}}));
 tabs.forEach(tab=>tab.classList.owner=tab);
 let shown,rendered,requests=0;
 const context={document:{querySelector:()=>({textContent:''}),querySelectorAll:()=>tabs},dashboard:{classList:{add(){}}},loginCard:{},currentUser:null,AVEDTime:{sync(){}},location:{hash:'#barDialogue'},show:view=>shown=view,renderTab:async tab=>rendered=tab,api:async()=>{requests++;return {employee:{role:'admin'},serverTime:1};}};
 context.$=()=>({textContent:''});
 vm.runInNewContext(source.slice(source.indexOf('let portalGeneration=0;'),source.indexOf('// ===== 管理端：')),context);
 await context.loadPortal();
 assert.equal(requests,1);assert.equal(shown,context.dashboard);assert.equal(rendered,'barDialogue');
 assert.ok(tabs.some(tab=>tab.dataset.tab==='barDialogue'));
 assert.deepEqual(tabs.filter(tab=>tab.hidden).map(tab=>tab.dataset.tab),[],'every menu declared by the admin page must remain visible after login');
 context.location.hash='';await context.loadPortal();assert.equal(rendered,'admin');
 context.location.hash='#barMusic';await context.loadPortal();assert.equal(rendered,'barMusic');
});
