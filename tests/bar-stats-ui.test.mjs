import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';

function fixture(){
 let now=100000,user={id:1},serial=0,fail=false;const calls=[],events={},timers=new Map();
 const context={window:{addEventListener:(name,fn)=>events[name]=fn},document:{hidden:false,addEventListener:(name,fn)=>events[name]=fn},Date:{now:()=>now},crypto:{randomUUID},Map,Set,Math,JSON,
  setInterval:(fn,delay)=>{timers.set(++serial,{fn,delay});return serial;},clearInterval:id=>timers.delete(id),setTimeout:(fn,delay)=>{timers.set(++serial,{fn,delay});return serial;},clearTimeout:id=>timers.delete(id),
  fetch:async(path,options)=>{calls.push(JSON.parse(options.body));return {ok:true};}};
 vm.runInNewContext(readFileSync(new URL('../public/bar-stats.js',import.meta.url),'utf8'),context);
 const ui=context.window.AVEDBarStats({getUser:()=>user,api:async(path,options)=>{calls.push(JSON.parse(JSON.stringify(options.body)));if(fail)throw Error('offline');}});
 return {ui,calls,events,context,timers,advance:ms=>now+=ms,setUser:value=>user=value,setFail:value=>fail=value};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));

test('visible time follows each bartender, pauses in the background, excludes no bartender, and batches talk and client touches',async()=>{
 const f=fixture();f.ui.start();f.ui.select('waer');f.advance(5000);f.ui.talk();f.ui.touch();f.context.document.hidden=true;f.events.visibilitychange();await tick();
 assert.equal(f.calls.length,1);assert.deepEqual(f.calls[0].items,[{bartenderId:'waer',visibleMs:5000,talkCount:1,touchCount:1}]);
 f.advance(100000);f.context.document.hidden=false;f.events.visibilitychange();f.advance(2000);f.ui.select('duyi');await tick();
 assert.equal(f.calls[1].items[0].visibleMs,2000);f.ui.touch();f.ui.talk();f.advance(3000);f.ui.select('none');await tick();
 assert.deepEqual(f.calls[2].items,[{bartenderId:'duyi',visibleMs:3000,talkCount:1,touchCount:0}]);
 f.advance(60000);await f.ui.flush();assert.equal(f.calls.length,3);f.ui.stop();assert.equal(f.timers.size,0);
});

test('retries reuse one request id, and a changed account never submits another account pending batch',async()=>{
 const f=fixture();f.ui.start();f.ui.select('waer');f.advance(60000);f.setFail(true);await f.ui.flush();const first=f.calls[0];
 f.setFail(false);await f.ui.flush();assert.deepEqual(f.calls[1],first);
 f.advance(1000);f.ui.talk();f.setUser({id:2});await f.ui.flush();assert.equal(f.calls.length,2);f.ui.stop();
});

test('aggregate telemetry preserves cached reference data and does not create extra reference requests',()=>{
 const context={setTimeout,clearTimeout,AbortController};vm.runInNewContext(readFileSync(new URL('../public/http-client.js',import.meta.url),'utf8'),context);
 const requests=[];const http=context.AVEDHttp.create({fetchImpl:async path=>{requests.push(path);return {ok:true,status:200,json:async()=>({ok:true})};}});
 return (async()=>{await http.request('/api/player/directory');await http.request('/api/player/bar/interactions',{method:'POST',body:'{}'});await http.request('/api/player/directory');assert.deepEqual(requests,['/api/player/directory','/api/player/bar/interactions']);})();
});
