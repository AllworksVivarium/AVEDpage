import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

test('continuous forum feed deduplicates, pauses after failure, and ignores stale account responses',async()=>{
 class Element{
  constructor(){this.parentElement={append(){}};this.dataset={};this.fields=new Map();this.children=[];this.value='';this.hidden=false;}
  querySelector(selector){if(!this.fields.has(selector))this.fields.set(selector,new Element());return this.fields.get(selector);}
  querySelectorAll(){return [];}
  append(...children){this.children.push(...children);}before(){}after(){}setAttribute(key,value){this[key]=value;}replaceChildren(...children){this.children=children;}focus(){}scrollIntoView(){}
 }
 const elements=new Map(),requests=[],delivered=[],errors=[];let owner={id:1},allowed=true,observe;
 const context={window:{},URLSearchParams,document:{createElement:()=>new Element(),getElementById:id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);}},IntersectionObserver:class{constructor(fn){observe=fn;}observe(){}}};
 runInNewContext(readFileSync(new URL('../public/forum-browser.js',import.meta.url),'utf8'),context);
 const ui=context.window.AVEDForumBrowser({getUser:()=>owner,enabled:()=>allowed,api:path=>new Promise((resolve,reject)=>requests.push({path,resolve,reject})),onData:d=>delivered.push(d),onError:e=>errors.push(e)});
 const page=(ids,nextCursor)=>({items:ids.map(id=>({id})),nextCursor,total:30,page:1,pages:2,sort:'activity',scope:'all',q:'',categoryId:0,categories:[]});
 const first=ui.load();requests[0].resolve(page([1,2],'cursor-two'));await first;
 allowed=false;observe([{isIntersecting:true}]);assert.equal(requests.length,1,'detail views do not append to the hidden list');
 allowed=true;observe([{isIntersecting:true}]);assert.match(requests[1].path,/cursor=cursor-two/);
 observe([{isIntersecting:true}]);assert.equal(requests.length,2,'one append request at a time');
 requests[1].resolve(page([2,3],null));await new Promise(r=>setImmediate(r));
 assert.equal(delivered.at(-1).append,true);assert.deepEqual(Array.from(delivered.at(-1).items,x=>x.id),[1,2,3]);
 observe([{isIntersecting:true}]);assert.equal(requests.length,2,'end of feed stops requesting');
 const refresh=ui.load();requests[2].resolve(page([1,2],'cursor-three'));await refresh;
 observe([{isIntersecting:true}]);requests[3].reject(Error('offline'));await new Promise(r=>setImmediate(r));
 observe([{isIntersecting:true}]);assert.equal(requests.length,4,'failed append does not loop automatically');assert.deepEqual(errors,['offline']);
 const stale=ui.load({q:'old'}),latest=ui.load({q:'new'});
 requests[5].resolve({...page([9],null),q:'new'});await latest;
 requests[4].resolve({...page([8],null),q:'old'});await stale;
 assert.deepEqual(Array.from(delivered.at(-1).items,x=>x.id),[9],'an older filter response cannot overwrite a newer feed');
 const pending=ui.load();owner={id:2};ui.reset();requests[6].resolve(page([99],null));await pending;
 assert.deepEqual(Array.from(delivered.at(-1).items,x=>x.id),[9],'an old account response is discarded after reset');
});
