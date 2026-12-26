import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {groupMusicAlbums,musicMetadata} from '../bar-music-albums.mjs';
import {installBarExtras,JUKEBOX_PRICE} from '../server-bar-extras.mjs';
import {installBarMusic} from '../server-bar-music.mjs';

function fixture(t){
 const db=new DatabaseSync(':memory:');t.after(()=>db.close());
 db.exec(`CREATE TABLE employees(id INTEGER PRIMARY KEY,display_name TEXT);INSERT INTO employees VALUES(1,'One'),(2,'Two');CREATE TABLE profiles(employee_id INTEGER,anonymous_name TEXT);CREATE TABLE balance_ledger(employee_id INTEGER,delta INTEGER,reason TEXT);INSERT INTO balance_ledger VALUES(1,5000000,'fixture'),(2,5000000,'fixture');`);
 let now=100000;const music={enabled:true,tracks:[{id:3,title:'Third',artist:'Artist',album:'Album',trackNumber:3,durationSeconds:60},{id:1,title:'First',artist:'Artist',album:'Album',trackNumber:1,durationSeconds:30},{id:2,title:'Second',artist:'Artist',album:'Album',trackNumber:2,durationSeconds:45}]};
 const balanceFor=id=>db.prepare('SELECT SUM(delta) n FROM balance_ledger WHERE employee_id=?').get(id).n;
 const options={db,clock:()=>now,balanceFor,recordLedger:(id,delta,reason)=>db.prepare('INSERT INTO balance_ledger VALUES(?,?,?)').run(id,delta,reason),name:id=>'Alias '+id,isContainment:()=>false,getMusic:()=>music,drinking:{},dayFor:()=>''};
 let service=installBarExtras(options);return {db,music,balanceFor,get service(){return service;},advance:ms=>now+=ms,restart:()=>service=installBarExtras(options),album:groupMusicAlbums(music.tracks)[0].id};
}

test('albums group by artist, keep stable IDs and use server track order',()=>{
 const tracks=[{id:4,album:'Shared',artist:'B',trackNumber:1},{id:2,album:'Shared',artist:'A',trackNumber:2},{id:1,album:'Shared',artist:'A',trackNumber:1},{id:9,title:'Loose'}],albums=groupMusicAlbums(tracks);
 assert.equal(albums.length,2);assert.deepEqual(albums[1].tracks.map(t=>t.id),[1,2]);assert.equal(groupMusicAlbums([...tracks].reverse()).find(a=>a.artist==='A').id,albums[1].id);assert.notEqual(albums[0].id,albums[1].id);
});

test('song chart counts started requests once, excludes waiting songs and survives restart',t=>{
 const f=fixture(t);assert.deepEqual(f.service.queue().ranking,[]);
 const first={trackId:1,requestId:'chart-request-first-01'};f.service.requestSong({id:1},first);
 f.service.requestSong({id:2},{trackId:2,requestId:'chart-request-next-001'});
 assert.deepEqual(f.service.queue().ranking.map(r=>[r.trackId,r.plays]),[[1,1]]);
 f.service.queue();f.restart();f.service.requestSong({id:1},first);
 assert.deepEqual(f.service.queue().ranking.map(r=>[r.trackId,r.plays]),[[1,1]]);
 f.advance(31000);assert.deepEqual(f.service.queue().ranking.map(r=>[r.trackId,r.plays]),[[1,1],[2,1]]);
 f.advance(45000);f.service.requestSong({id:1},{trackId:2,requestId:'chart-request-again-01'});
 assert.deepEqual(f.service.queue().ranking.map(r=>[r.trackId,r.plays]),[[2,2],[1,1]]);
 assert.deepEqual(Object.keys(f.service.queue().ranking[0]).sort(),['artist','plays','title','trackId']);
});

test('album chart advances per recording and never counts refunded waiting tracks',t=>{
 const f=fixture(t);f.service.requestSong({id:1},{albumId:f.album,requestId:'chart-album-request-01'});
 assert.deepEqual(f.service.queue().ranking.map(r=>r.trackId),[1]);
 f.music.tracks=f.music.tracks.filter(t=>t.id!==2);f.service.queue();
 f.advance(31000);assert.deepEqual(f.service.queue().ranking.map(r=>r.trackId),[1,3]);
 f.advance(60000);f.restart();assert.equal(f.service.queue().ranking.reduce((sum,r)=>sum+r.plays,0),2);
 assert.equal(f.db.prepare('SELECT COUNT(*) n FROM bar_jukebox_plays').get().n,2);
});

test('song chart retains historical totals independently of request cleanup',t=>{
 const f=fixture(t);f.service.requestSong({id:1},{trackId:1,requestId:'chart-cleanup-request1'});f.service.queue();
 f.db.exec('DELETE FROM bar_jukebox_requests');f.restart();assert.equal(f.service.queue().ranking[0].plays,1);
});
test('music metadata rejects executable links, control characters and invalid ordering',()=>{
 assert.throws(()=>musicMetadata({sourceUrl:'javascript:alert(1)'}));assert.throws(()=>musicMetadata({artist:'a\nb'}));assert.throws(()=>musicMetadata({trackNumber:1.5}));
 assert.equal(musicMetadata({album:' New '},{artist:'Artist',license:'CC BY 4.0'}).artist,'Artist');
});
test('album request is atomic, ordered, charged per track once and idempotent after restart',t=>{
 const f=fixture(t),request={albumId:f.album,requestId:'album-request-00001',message:'A quiet night',price:1,trackIds:[3,2,1]};
 f.service.requestSong({id:1},request);f.restart();f.service.requestSong({id:1},request);
 const queue=f.service.queue().queue;assert.deepEqual(queue.map(t=>t.trackId),[1,2,3]);assert.equal(new Set(queue.map(t=>t.batchId)).size,1);assert.ok(queue.every(t=>t.albumRequest&&t.artist==='Artist'));
 assert.equal(queue[1].startsAt,queue[0].endsAt);assert.equal(queue[2].startsAt,queue[1].endsAt);assert.equal(f.balanceFor(1),5000000-3*JUKEBOX_PRICE);assert.doesNotMatch(JSON.stringify(queue),/employeeId|employee_id/);
 assert.throws(()=>f.service.requestSong({id:1},{...request,trackId:1}));assert.throws(()=>f.service.requestSong({id:1},{...request,message:'Changed'}),/凭据/);
});
test('single requests and albums share a two-request cap and never interleave albums',t=>{
 const f=fixture(t);f.service.requestSong({id:1},{albumId:f.album,requestId:'album-request-00001'});f.service.requestSong({id:2},{trackId:2,requestId:'single-request-0001'});f.service.requestSong({id:1},{trackId:1,requestId:'single-request-0002'});
 const queue=f.service.queue().queue;assert.deepEqual(queue.map(t=>t.trackId),[1,2,3,2,1]);assert.throws(()=>f.service.requestSong({id:1},{trackId:1,requestId:'single-request-0003'}),/队列/);
});
test('removed album tracks refund only their own charge once and close the queue gap',t=>{
 const f=fixture(t);f.service.requestSong({id:1},{albumId:f.album,requestId:'album-request-00001'});f.music.tracks=f.music.tracks.filter(t=>t.id!==2);
 const queue=f.service.queue().queue;assert.deepEqual(queue.map(t=>t.trackId),[1,3]);assert.equal(queue[1].startsAt,queue[0].endsAt);assert.equal(f.balanceFor(1),5000000-2*JUKEBOX_PRICE);f.service.queue();assert.equal(f.balanceFor(1),5000000-2*JUKEBOX_PRICE);
});
test('expired album tracks do not keep an entire completed request in the queue',t=>{
 const f=fixture(t);f.service.requestSong({id:1},{albumId:f.album,requestId:'album-request-00001'});f.advance(31000);assert.deepEqual(f.service.queue().queue.map(t=>t.trackId),[2,3]);f.advance(120000);assert.equal(f.service.queue().queue.length,0);
});
test('insufficient balance and failure midway through an album cannot leave partial paid requests',t=>{
 const f=fixture(t);f.db.exec("UPDATE balance_ledger SET delta=10000 WHERE employee_id=1");assert.throws(()=>f.service.requestSong({id:1},{albumId:f.album,requestId:'album-request-00001'}),/余额不足/);assert.equal(f.service.queue().queue.length,0);
 f.db.exec("CREATE TRIGGER fail_album BEFORE INSERT ON bar_jukebox_requests WHEN NEW.track_id=2 BEGIN SELECT RAISE(ABORT,'fixture'); END");assert.throws(()=>f.service.requestSong({id:2},{albumId:f.album,requestId:'album-request-00002'}),/fixture/);assert.equal(f.balanceFor(2),5000000);assert.equal(f.service.queue().queue.length,0);assert.equal(f.db.prepare('PRAGMA quick_check').get().quick_check,'ok');
});
test('legacy music schema migrates, metadata roundtrips and album order reaches the playlist',async t=>{
 const db=new DatabaseSync(':memory:');t.after(()=>db.close());db.exec("CREATE TABLE bar_music(id INTEGER PRIMARY KEY,title TEXT NOT NULL,url TEXT NOT NULL DEFAULT '',file_name TEXT NOT NULL DEFAULT '',mime TEXT NOT NULL DEFAULT '',byte_size INTEGER NOT NULL DEFAULT 0,enabled INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,deleted_at TEXT NOT NULL DEFAULT '');INSERT INTO bar_music(title,url) VALUES('Legacy','https://example.com/legacy.mp3');");
 let body,result;const service=installBarMusic({db,send:(res,status,data)=>result={status,data},readBody:async()=>body,requireEmployee:()=>true,requireAdmin:()=>true,dataDir:'.'});
 async function call(path,value,method='POST'){body=value;await service.handle({method},{headersSent:false},new URL(path,'http://localhost'));return result;}
 assert.equal(service.playlist().tracks[0].artist,'');
 const added=await call('/api/admin/bar-music',{title:'One',url:'https://example.com/one.mp3',album:'Album',artist:'Artist',trackNumber:1,license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',sourceUrl:'https://example.com/album'});assert.equal(added.status,201);
 const id=added.data.id;assert.equal((await call('/api/admin/bar-music/'+id,{enabled:false},'PUT')).status,200);assert.equal(service.playlist().albums.length,0);
 await call('/api/admin/bar-music/'+id,{enabled:true},'PUT');assert.equal(service.playlist().tracks.find(t=>t.id===id).artist,'Artist');assert.deepEqual(service.playlist().albums[0].trackIds,[id]);
 assert.equal((await call('/api/admin/bar-music/'+id,{sourceUrl:'javascript:bad'},'PUT')).status,400);assert.equal(service.playlist().tracks.find(t=>t.id===id).sourceUrl,'https://example.com/album');
});

test('a compilation stays one album while each recording retains its own performer',async t=>{
 const tracks=[{id:1,artist:'Bill Charlap',albumArtist:'Various Artists',album:'Nocturne for Dramoir',trackNumber:1},{id:2,artist:'Billy Taylor',albumArtist:'Various Artists',album:'Nocturne for Dramoir',trackNumber:2}];
 const groups=groupMusicAlbums(tracks);assert.equal(groups.length,1);assert.equal(groups[0].artist,'Various Artists');assert.equal(groups[0].tracks[1].artist,'Billy Taylor');
 const db=new DatabaseSync(':memory:');t.after(()=>db.close());let body;
 const service=installBarMusic({db,send:(res,status,data)=>Object.assign(res,{status,data}),readBody:async()=>body,requireEmployee:()=>true,requireAdmin:()=>true,dataDir:'.'});
 const call=async(path,data,method='POST')=>{body=data;const res={};await service.handle({method},res,new URL(path,'http://localhost'));return res;};
 const result=await call('/api/admin/bar-music',{title:'One',url:'https://example.com/one.mp3',...tracks[0]});assert.equal(result.status,201);
 await call('/api/admin/bar-music/'+result.data.id,{enabled:false},'PUT');await call('/api/admin/bar-music/'+result.data.id,{enabled:true},'PUT');assert.equal(service.playlist().tracks[0].albumArtist,'Various Artists');
});

test('administrators can create durable empty albums and attach different performers without splitting an unnamed compilation',async t=>{
 const db=new DatabaseSync(':memory:');t.after(()=>db.close());let body,authorized=true;
 const options={db,send:(res,status,data)=>Object.assign(res,{status,data}),readBody:async()=>body,requireEmployee:()=>true,requireAdmin:(req,res)=>{if(authorized)return true;Object.assign(res,{status:403});return false;},dataDir:'.'};
 let service=installBarMusic(options);
 const call=async(path,data,method='POST')=>{body=data;const res={};await service.handle({method},res,new URL(path,'http://localhost'));return res;};
 authorized=false;assert.equal((await call('/api/admin/bar-music/albums',{title:'Album'})).status,403);authorized=true;
 assert.equal((await call('/api/admin/bar-music/albums',{title:''})).status,400);
 assert.equal((await call('/api/admin/bar-music/albums',{title:'Bad\nTitle'})).status,400);
 const album=(await call('/api/admin/bar-music/albums',{title:'Empty Album',artist:''}));assert.equal(album.status,201);
 assert.equal((await call('/api/admin/bar-music/albums',{title:'Empty Album',artist:''})).status,200);
 assert.equal((await call('/api/admin/bar-music',undefined,'GET')).data.albums.length,1);
 assert.equal(service.playlist().albums.length,0);
 const first=await call('/api/admin/bar-music',{title:'Track A',artist:'Artist A',album:'Empty Album',albumArtist:'',url:'https://example.com/a.mp3'});
 const second=await call('/api/admin/bar-music',{title:'Track B',artist:'Artist B',album:'Empty Album',albumArtist:'',url:'https://example.com/b.mp3'});
 assert.equal(first.status,201);assert.equal(second.status,201);assert.equal(service.playlist().albums.length,1);assert.equal(service.playlist().albums[0].trackIds.length,2);
 assert.ok(service.playlist().tracks.every(x=>x.albumId===album.data.album.id&&x.albumArtist===''));
 const previous=service.playlist().albums[0].id;service=installBarMusic(options);assert.equal(service.playlist().albums[0].id,previous);
 await call('/api/admin/bar-music/'+first.data.id,{enabled:false},'PUT');await call('/api/admin/bar-music/'+first.data.id,{enabled:true},'PUT');assert.equal(service.playlist().albums.length,1);
 await call('/api/admin/bar-music/'+first.data.id,undefined,'DELETE');await call('/api/admin/bar-music/'+second.data.id,undefined,'DELETE');
 assert.equal(service.playlist().tracks.length,0);assert.equal((await call('/api/admin/bar-music',undefined,'GET')).data.albums.length,1);
});

test('five-day compaction removes personal song history but preserves chart totals across restarts',t=>{
 const f=fixture(t);f.service.requestSong({id:1},{trackId:1,requestId:'compact-song-request-01'});f.service.queue();
 f.service.requestSong({id:2},{trackId:2,requestId:'compact-song-request-02'});
 f.advance(30001);f.service.queue();
 const before=f.service.queue().ranking;assert.equal(before.length,2);
 f.advance(6*86400000);f.service.prune();
 assert.equal(f.db.prepare('SELECT COUNT(*) n FROM bar_jukebox_requests').get().n,0);
 assert.equal(f.db.prepare('SELECT COUNT(*) n FROM bar_jukebox_plays').get().n,0);
 assert.deepEqual(f.service.queue().ranking,before);f.service.prune();f.restart();assert.deepEqual(f.service.queue().ranking,before);
 f.service.requestSong({id:1},{trackId:1,requestId:'compact-song-request-03'});assert.equal(f.service.queue().ranking.find(item=>item.trackId===1).plays,2);
 assert.deepEqual(f.db.prepare('PRAGMA foreign_key_check').all(),[]);
});
test('cleanup preserves waiting songs, refunds removed tracks once, and never counts a waiting cancellation',t=>{
 const f=fixture(t);f.service.requestSong({id:1},{trackId:1,requestId:'keep-song-request-001'});
 f.service.requestSong({id:2},{trackId:2,requestId:'keep-song-request-002'});f.service.prune();
 assert.equal(f.service.queue().queue.length,2);assert.equal(f.service.queue().ranking.length,1);
 f.music.tracks=f.music.tracks.filter(track=>track.id!==2);f.service.prune();assert.equal(f.balanceFor(2),5000000);
 f.advance(6*86400000);f.service.prune();f.service.prune();assert.equal(f.balanceFor(2),5000000);assert.equal(f.service.queue().ranking.some(item=>item.trackId===2),false);
});

test('failed song compaction rolls its aggregate back and retry counts the play once',t=>{
 const f=fixture(t);f.service.requestSong({id:1},{trackId:1,requestId:'rollback-song-request-01'});f.service.queue();f.advance(6*86400000);
 f.db.exec("CREATE TRIGGER fail_compact BEFORE DELETE ON bar_jukebox_plays BEGIN SELECT RAISE(ABORT,'fixture'); END");
 assert.throws(()=>f.service.prune(),/fixture/);assert.equal(f.db.prepare('SELECT COUNT(*) n FROM bar_jukebox_totals').get().n,0);
 f.db.exec('DROP TRIGGER fail_compact');f.service.prune();f.service.prune();assert.equal(f.service.queue().ranking[0].plays,1);
});
