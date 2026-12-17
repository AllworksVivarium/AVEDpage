import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

test('player entry keeps one forward-only bar and reaches 100 only when ready',()=>{
 const html=readFileSync(new URL('../public/player-terminal.html',import.meta.url),'utf8');
 const script=html.match(/<script>\s*([\s\S]*?)<\/script>/)?.[1];
 assert.ok(script);
 const updates=[];let tick;
 const context={
  document:{getElementById:id=>id==='signal-progress'?{}:null,addEventListener(){}},
  setTimeout:()=>1,clearTimeout(){},setInterval:callback=>{tick=callback;return 2;},clearInterval(){},
 };
 context.window={AVEDProgress:{mount:()=>({update:value=>updates.push(value)})}};
 runInNewContext(script,context);
 const bar=context.window.AVEDEntryProgress;
 bar.start(true);
 assert.equal(updates.at(-1).value,0);
 tick();
 assert.ok(updates.at(-1).value>0&&updates.at(-1).value<100);
 bar.advance(45);
 bar.advance(12);
 assert.equal(updates.at(-1).value,45);
 for(let i=0;i<1000;i++)tick();
 assert.equal(updates.at(-1).value,92);
 assert.equal(updates.at(-1).state,'loading');
 bar.complete();
 assert.equal(updates.at(-1).value,100);
 assert.equal(updates.at(-1).state,'success');
 bar.start(true);
 assert.equal(updates.at(-1).value,0);
 bar.fail();
 assert.equal(updates.at(-1).state,'error');
});
