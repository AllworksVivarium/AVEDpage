import {request as httpRequest} from 'node:http';
import test from 'node:test';import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import {createServer} from 'node:net';import {spawn} from 'node:child_process';import {randomBytes} from 'node:crypto';

test('two authenticated bar clients receive real presence, poured amounts, drinking progress and chat over SSE',async t=>{
 const folder=mkdtempSync(join(tmpdir(),'aved-bar-')),password=randomBytes(16).toString('hex'),controllers=[];
 const port=await new Promise(resolve=>{const socket=createServer();socket.listen(0,'127.0.0.1',()=>{const p=socket.address().port;socket.close(()=>resolve(p));});});
 const base='http://127.0.0.1:'+port,child=spawn(process.execPath,['server.mjs'],{cwd:new URL('../',import.meta.url),env:{...process.env,DATA_DIR:folder,PORT:String(port),HOST:'127.0.0.1',COOKIE_SECURE:'false',SESSION_SECRET:randomBytes(32).toString('hex'),BOOTSTRAP_ADMIN_USERNAME:'bar-test-admin',BOOTSTRAP_ADMIN_PASSWORD:password},stdio:['ignore','pipe','pipe']});
 let errors='';child.stdout.resume();child.stderr.on('data',data=>errors+=data);
 t.after(async()=>{for(const controller of controllers)controller.abort();if(child.exitCode===null){const closed=new Promise(resolve=>child.once('exit',resolve));child.kill();await closed;}rmSync(folder,{recursive:true,force:true});});
 let ready=false;for(let i=0;i<150;i++){try{if((await fetch(base+'/api/health')).ok){ready=true;break;}}catch{}if(child.exitCode!==null)break;await new Promise(resolve=>setTimeout(resolve,100));}assert.ok(ready,errors);
 async function login(identifier){const response=await fetch(base+'/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({identifier,password})});assert.equal(response.status,200);return response.headers.get('set-cookie').split(';')[0];}
 async function request(cookie,path,body){const response=await fetch(base+path,{method:body?'POST':'GET',headers:{cookie,origin:base,'content-type':'application/json'},body:body?JSON.stringify(body):undefined});return {status:response.status,data:await response.json()};}
 const admin=await login('系统管理员');for(const username of ['bar-one','bar-two'])assert.equal((await request(admin,'/api/admin/employees',{username,password,displayName:username,initialBalance:10000})).status,201);
 const first=await login('Bar-one'),second=await login('Bar-two');
 assert.equal((await fetch(base+'/api/player/bar')).status,401);
 const dialogueAdmin=await request(admin,'/api/admin/bar-dialogue');assert.equal(dialogueAdmin.status,200);
 assert.equal((await request(first,'/api/admin/bar-dialogue')).status,403);
 const textPool=dialogueAdmin.data.pools.find(pool=>pool.id==='jiang-zhengyi/server/touchFirst');
 const textSaved=await fetch(base+'/api/admin/bar-dialogue',{method:'PUT',headers:{cookie:admin,origin:base,'content-type':'application/json'},body:JSON.stringify({poolId:textPool.id,revision:textPool.revision,lines:[{id:textPool.lines[0].id,text:'HTTP 保存的触碰文本。'}]})});assert.equal(textSaved.status,200);
 await request(first,'/api/player/bar/bartender',{bartenderId:'jiang-zhengyi'});
 assert.equal((await request(first,'/api/player/bar/touch',{part:'head',requestId:'12345678-1234-1234-1234-123456789012'})).data.bartenderLine,'HTTP 保存的触碰文本。');

 await request(first,'/api/player/bar/bartender',{bartenderId:'duyi'});
 for(let i=0;i<13;i++)await request(first,'/api/player/bar/touch',{part:['head','arms','body'][i%3],bartenderId:'duyi',requestId:'12345678-1234-1234-1234-'+String(i).padStart(12,'0'),compact:true});
 const chargedBalance=(await request(first,'/api/player/bar')).data.balance;
 const slowBody={part:'body',bartenderId:'duyi',requestId:'12345678-1234-1234-1234-987654321003',compact:true};
 let slowRequest;const slowResult=new Promise((resolve,reject)=>{slowRequest=httpRequest(base+'/api/player/bar/touch',{method:'POST',headers:{cookie:first,origin:base,'content-type':'application/json'}},response=>{let text='';response.on('data',chunk=>text+=chunk);response.on('end',()=>resolve(JSON.parse(text)));});slowRequest.on('error',reject);slowRequest.write('{');});
 await new Promise(resolve=>setTimeout(resolve,80));
 await request(first,'/api/player/bar/bartender',{bartenderId:'jiang-zhengyi'});
 slowRequest.end(JSON.stringify(slowBody).slice(1));const slowTouch=await slowResult;
 assert.equal(slowTouch.touchCharge,0,'role is checked after the complete touch request arrives');assert.equal(slowTouch.balance,chargedBalance);
 const staleTouch=await request(first,'/api/player/bar/touch',{part:'head',bartenderId:'duyi',requestId:'12345678-1234-1234-1234-987654321000',compact:true});
 assert.equal(staleTouch.status,200);assert.equal(staleTouch.data.touchCharge,0);assert.equal(staleTouch.data.balance,chargedBalance);assert.equal(staleTouch.data.bartenderLine,null);
 const currentTouch=await request(first,'/api/player/bar/touch',{part:'head',bartenderId:'jiang-zhengyi',requestId:'12345678-1234-1234-1234-987654321001',compact:true});
 assert.equal(currentTouch.data.touchCharge,0);assert.equal(currentTouch.data.balance,chargedBalance);
 await request(first,'/api/player/bar/bartender',{bartenderId:'afulei'});
 const localTouch=await request(first,'/api/player/bar/touch',{part:'body',bartenderId:'duyi',requestId:'12345678-1234-1234-1234-987654321002',compact:true});
 assert.equal(localTouch.data.touchCharge,0);assert.equal(localTouch.data.balance,chargedBalance);
 const musicAdmin=(await request(admin,'/api/admin/bar-music'));assert.equal(musicAdmin.status,200);assert.ok(Array.isArray(musicAdmin.data.items));
 assert.equal((await request(first,'/api/admin/bar-music')).status,403);
 const linked=await request(admin,'/api/admin/bar-music',{title:'测试曲目',url:'https://example.com/music.mp3'});assert.equal(linked.status,201);
 const wav=Buffer.alloc(48);wav.write('RIFF',0);wav.writeUInt32LE(40,4);wav.write('WAVE',8);wav.write('fmt ',12);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(8000,24);wav.writeUInt32LE(16000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(4,40);
 const uploaded=await request(admin,'/api/admin/bar-music/upload',{title:'上传测试',fileName:'test.wav',data:wav.toString('base64')});assert.equal(uploaded.status,201);
 const playlist=(await request(first,'/api/player/bar')).data.music;assert.equal(playlist.tracks.length,2);assert.ok(playlist.tracks.some(track=>track.url==='/api/player/bar-music/files/'+uploaded.data.id));
 const file=await fetch(base+'/api/player/bar-music/files/'+uploaded.data.id,{headers:{cookie:first,range:'bytes=0-15'}});assert.equal(file.status,206);assert.equal((await file.arrayBuffer()).byteLength,16);
 const menu=(await request(first,'/api/player/bar')).data.menu;assert.equal(menu.length,107);assert.equal(menu.find(x=>x.id==='mineral-water').price,0);assert.equal(menu.find(x=>x.id==='energy-jelly').price,800);assert.equal(menu.filter(x=>x.container==='pouch').length,5);assert.ok(menu.every(x=>x.price===0||x.price>=300&&x.price<=3400));assert.deepEqual(menu.map(d=>d.price),menu.map(d=>d.price).sort((a,b)=>a-b));
 async function stream(cookie){const controller=new AbortController();controllers.push(controller);const response=await fetch(base+'/api/player/bar/events',{headers:{cookie},signal:controller.signal});assert.equal(response.status,200);assert.match(response.headers.get('content-type'),/text\/event-stream/);const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='';
  return {controller,async next(predicate){const timeout=setTimeout(()=>controller.abort(),4000);try{for(;;){let end;while((end=buffer.indexOf('\n\n'))>=0){const block=buffer.slice(0,end);buffer=buffer.slice(end+2);const line=block.split('\n').find(x=>x.startsWith('data: '));if(line){const data=JSON.parse(line.slice(6));if(predicate(data))return data;}}const chunk=await reader.read();if(chunk.done)throw Error('SSE ended');buffer+=decoder.decode(chunk.value,{stream:true});}}finally{clearTimeout(timeout);}}};
 }
 const one=await stream(first);assert.equal((await one.next(x=>x.onlineCount===1)).onlineCount,1);
 const two=await stream(second);assert.equal((await one.next(x=>x.onlineCount===2)).onlineCount,2);
 const duplicate=await stream(first);assert.equal((await duplicate.next(x=>x.onlineCount===2)).onlineCount,2);
 const orderedDrink=menu.find(d=>d.id==='white-rum');const order=await request(second,'/api/player/bar/orders',{drinkId:orderedDrink.id,requestId:'http-bar-order-0001',price:0});assert.equal(order.status,200);assert.equal(order.data.balance,10000-orderedDrink.price);
 assert.ok((await one.next(x=>x.guests.some(y=>y.drink))).guests.some(x=>x.drink?.drinkId===orderedDrink.id));
 const orderId=order.data.myDrink.id,guestId=order.data.selfId;
 assert.equal((await request(second,'/api/player/bar/preferences',{glassId:'highball'})).status,200);
 const cupState=await one.next(x=>x.guests.some(g=>g.employeeId===guestId&&g.glassId==='highball'));assert.equal(cupState.guests.find(g=>g.employeeId===guestId).drink.bottleMl,500);
 assert.equal((await request(second,'/api/player/bar/pour',{orderId,requestId:'sse-bar-pour-0001'})).status,200);
 const poured=await one.next(x=>x.guests.some(g=>g.employeeId===guestId&&g.drink?.glassMl===500));assert.equal(poured.guests.find(g=>g.employeeId===guestId).drink.bottleMl,0);
 for(let step=1;step<=5;step++){
  const drank=await request(second,'/api/player/bar/sip',{orderId,requestId:'sse-bar-sip-000'+step});assert.equal(drank.status,200);assert.equal(drank.data.myDrink.remainingMl,500-step*100);
  const seen=await one.next(x=>x.guests.some(g=>g.employeeId===guestId&&g.drink?.remainingMl===500-step*100));const guest=seen.guests.find(g=>g.employeeId===guestId);assert.equal(guest.drink.glassMl,500-step*100);assert.equal(guest.drink.bottleMl,0);assert.equal(guest.glassId,'highball');assert.equal(seen.myDrink,null);
 }
 assert.equal((await request(second,'/api/player/bar/messages',{body:'另一位客人的真实消息'})).status,201);
 assert.ok((await one.next(x=>x.items.some(y=>y.body==='另一位客人的真实消息'))).items.some(x=>x.body==='另一位客人的真实消息'));
 assert.equal((await request(first,'/api/player/bar/messages',{body:'用实名发言',identityMode:'real',alias:'伪造名字'})).status,201);
 const realMessage=(await two.next(x=>x.items.some(y=>y.body==='用实名发言'))).items.find(x=>x.body==='用实名发言');assert.equal(realMessage.alias,'Bar-one');assert.equal(realMessage.identityMode,'real');
 two.controller.abort();assert.equal((await one.next(x=>x.onlineCount===1)).onlineCount,1);
 assert.equal((await request(second,'/api/player/bar/orders',{drinkId:orderedDrink.id,requestId:'http-bar-order-0001'})).data.balance,order.data.balance);
});
