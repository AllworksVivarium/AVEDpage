import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
test('red signal overlay runs only while contamination and the independent effects switch are enabled',()=>{
 let entitled=false,effects=true,jobs=0,painted=0;const events={},canvas={hidden:false,width:0,height:0,setAttribute(){},getContext:()=>ctx},ctx={clearRect(){},fillText(){painted++;},fillRect(){}},reduced={matches:false,addEventListener(n,fn){events.motion=fn;}};
 const document={hidden:false,body:{append(){},classList:{contains:()=>true}},createElement:()=>canvas,querySelectorAll:()=>[],addEventListener(n,fn){events[n]=fn;}};
 const context={document,window:{AVEDContamination:{enabled:()=>entitled},AVEDEffectsEnabled:()=>effects,addEventListener(){}},innerWidth:390,innerHeight:844,matchMedia:()=>reduced,MutationObserver:class{constructor(fn){events.body=fn;}observe(){}},setInterval(){jobs++;return 1;},clearInterval(){jobs--;}};
 vm.runInNewContext(readFileSync(new URL('../public/terminal-corruption.js',import.meta.url),'utf8'),context);
 assert.equal(canvas.hidden,true);assert.equal(jobs,0);
 entitled=true;events['aved-contamination-change']();assert.equal(canvas.hidden,false);assert.equal(jobs,1);assert.ok(painted>0);
 effects=false;events.body();assert.equal(canvas.hidden,true);assert.equal(jobs,0);
 effects=true;events.body();assert.equal(jobs,1);document.hidden=true;events.visibilitychange();assert.equal(jobs,0);
 document.hidden=false;reduced.matches=true;events.motion();assert.equal(jobs,0);
});
