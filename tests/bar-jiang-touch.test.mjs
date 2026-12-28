import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {EventEmitter} from 'node:events';
import {randomUUID} from 'node:crypto';
import {installBar} from '../server-bar.mjs';

async function fixture(t){
 const db=new DatabaseSync(':memory:');
 db.exec("CREATE TABLE employees(id INTEGER PRIMARY KEY,balance INTEGER,display_name TEXT);CREATE TABLE profiles(employee_id INTEGER,anonymous_name TEXT);INSERT INTO employees VALUES(1,1000,'甲'),(2,1000,'乙');INSERT INTO profiles VALUES(1,'甲'),(2,'乙');");
 let now=Date.parse('2026-12-25T04:00:00Z');
 const service=installBar({db,clock:()=>now,send:(res,status,data)=>Object.assign(res,{status,data}),readBody:async req=>req.body,requireEmployee:req=>({id:req.actor}),sessionEmployee:req=>({id:req.actor}),requireAdmin:()=>({id:1}),balanceFor:()=>1000,recordLedger(){}});
 t.after(()=>{service.close();db.close();});
 const request=async(path,method='GET',body,actor=1)=>{const response=new EventEmitter();response.end=()=>response.emit('close');response.writeHead=()=>{};response.write=()=>{};await service.handle({actor,method,body},response,new URL('http://localhost'+path));assert.equal(response.status??200,200,JSON.stringify(response.data));return response;};
 const catalog=(await request('/api/admin/bar-dialogue')).data;
 for(const [key,text] of [['touchFirst','前八次'],['touchRepeat','慢速后续'],['touchMany','快速后续']]){
  const pool=catalog.pools.find(pool=>pool.id==='jiang-zhengyi/server/'+key);
  await request('/api/admin/bar-dialogue','PUT',{poolId:pool.id,revision:pool.revision,lines:[{id:pool.lines[0].id,text}]});
 }
 for(const actor of [1,2])await request('/api/player/bar/bartender','POST',{bartenderId:'jiang-zhengyi'},actor);
 return {request,catalog,advance:ms=>{now+=ms;},touch:async(actor=1,key=randomUUID())=>(await request('/api/player/bar/touch','POST',{part:'head',requestId:key},actor)).data};
}

test('compact touch receipts contain authoritative settlement without rebuilding the room snapshot',async t=>{
 const f=await fixture(t),key=randomUUID();
 const data=(await f.request('/api/player/bar/touch','POST',{part:'head',requestId:key,compact:true,bartenderId:'jiang-zhengyi'})).data;
 assert.equal(data.npcId,'jiang-zhengyi');assert.equal(typeof data.balance,'number');assert.ok(data.stateVersion>0);assert.equal(data.bartenderLine,'前八次');
 for(const field of ['guests','items','music','leaderboard','dialogueOverrides'])assert.equal(field in data,false,field);
 const duplicate=(await f.request('/api/player/bar/touch','POST',{part:'head',requestId:key,compact:true,bartenderId:'jiang-zhengyi'})).data;assert.equal(duplicate.bartenderLine,data.bartenderLine);assert.equal(duplicate.balance,data.balance);
});

test('Jiang uses the first pool through eight touches; slow later touches never request a departure notice',async t=>{
 const f=await fixture(t);
 for(let i=1;i<=18;i++){
  const data=await f.touch();assert.equal(data.bartenderLine,i<=8?'前八次':'慢速后续');assert.equal(data.bartenderNotice,false);
  f.advance(10001);
 }
 assert.equal((await f.touch(2)).bartenderLine,'前八次','counts belong to each player');
 assert.match(f.catalog.pools.find(p=>p.key==='touchFirst').label,/八次以内/);
 assert.match(f.catalog.pools.find(p=>p.key==='touchRepeat').label,/超过八次/);
 assert.match(f.catalog.pools.find(p=>p.key==='touchMany').condition,/十秒内.*超过八次.*离开后/);
});

test('Jiang requires nine distinct touches inside ten seconds, prioritizes the rapid pool, and resets after leaving',async t=>{
 const f=await fixture(t),stream=await f.request('/api/player/bar/events'),first=randomUUID();
 await f.touch(1,first);
 for(let i=0;i<12;i++)assert.equal((await f.touch(1,first)).bartenderNotice,false,'retries never increment the count');
 for(let i=2;i<=8;i++){f.advance(1000);assert.equal((await f.touch()).bartenderLine,'前八次');}
 f.advance(3000);
 const ninth=await f.touch();assert.equal(ninth.bartenderLine,'快速后续');assert.equal(ninth.bartenderNotice,true,'nine clicks spanning exactly ten seconds qualify regardless of selected text');
 f.advance(10001);const slow=await f.touch();assert.equal(slow.bartenderLine,'慢速后续');assert.equal(slow.bartenderNotice,false);
 stream.end();
 const next=await f.request('/api/player/bar/events');assert.equal((await f.touch()).bartenderLine,'前八次');next.end();
});
