import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import vm from 'node:vm';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {randomBytes} from 'node:crypto';
import sharp from 'sharp';
import {normalizeSpace,emptySpace} from '../server-personnel-spaces.mjs';

const module=()=>({id:'m_one',title:'背景故事',body:'**记录**\n[遮盖]未公开的经历[/遮盖]',image:'',columns:2,indent:true,font:'ui',size:14});
test('space documents bound custom layout, content and module identifiers',()=>{
 const doc={...emptySpace(),modules:[module()]};assert.deepEqual(normalizeSpace(doc),doc);assert.equal(normalizeSpace({...doc,decoration:false}).decoration,false);assert.throws(()=>normalizeSpace({...doc,decoration:'false'}));assert.equal(normalizeSpace({...doc,modules:[{...module(),size:13}]}).modules[0].size,13);
 for(const change of [{columns:3},{font:'url(evil)'},{size:100},{id:'../x'},{image:'https://evil'},{body:'x'.repeat(12001)},{indent:'yes'}])assert.throws(()=>normalizeSpace({...doc,modules:[{...module(),...change}]}));
 assert.throws(()=>normalizeSpace({...doc,modules:[module(),module()]}));
 assert.throws(()=>normalizeSpace({...doc,modules:Array.from({length:25},(_,i)=>({...module(),id:'m_'+i}))}));
 for(const works of [{mode:'unknown',ids:[]},{mode:'selected',ids:[-1]},{mode:'selected',ids:[1,1]},{mode:'all',ids:'1'},{mode:'all',ids:Array.from({length:121},(_,i)=>i+1)}])assert.throws(()=>normalizeSpace({...doc,works}));
 assert.deepEqual(normalizeSpace({...doc,works:{mode:'selected',ids:[1,3]}}).works,{mode:'selected',ids:[1,3]});
});

test('staff layouts put the pass and horizontal record first, with an optional full-length photo',()=>{
 const context={window:{}};for(const file of ['life-content.js','dossier-content.js','personnel-space.js'])vm.runInNewContext(readFileSync(new URL('../public/'+file,import.meta.url),'utf8'),context);
 const render=context.window.AVEDPersonnelSpace.render,employee={id:2,name:'员工',department:'科研部',positionTitle:'成员'},document={...emptySpace(),modules:[{...module(),id:'m_notes',title:'工作习惯'},{...module(),id:'m_basic',title:'基础信息'}]},images={card:'/api/personnel-spaces/2/images/card?v=abcdef',standing:'/api/personnel-spaces/2/images/standing?v=abcdef'};
 const html=render({employee,document,images});
 assert.match(html,/data-department="research"/);assert.ok(html.indexOf('personnel-pass-stage')<html.indexOf('STAFF RECORD'));assert.ok(html.indexOf('STAFF RECORD')<html.indexOf('FULL-LENGTH PHOTO'));assert.ok(html.indexOf('FULL-LENGTH PHOTO')<html.indexOf('<h2>基础信息'));
 assert.ok(!/人物|角色|立绘|CHARACTER SHEET/.test(html));
 const without=render({employee,document,images:{card:images.card}});assert.ok(!without.includes('FULL-LENGTH PHOTO'));assert.ok(without.indexOf('<h2>基础信息')<without.indexOf('<h2>工作习惯'));
 const work=context.window.AVEDPersonnelSpace.renderWork({id:1,title:'<script>bad</script>',body:'正文',content:{ops:[{insert:'完整正文\n'}]},createdAt:'2026-12-29'});assert.match(work,/<article class="personnel-work">/);assert.ok(work.includes('完整正文'));assert.ok(!work.includes('<button'));assert.ok(!work.includes('<script>'));
});

test('space renderer reuses safe dossier formatting while preserving typography and redactions',()=>{
 const context={window:{}};
 for(const file of ['dossier-content.js','personnel-space.js'])vm.runInNewContext(readFileSync(new URL('../public/'+file,import.meta.url),'utf8'),context);
 const html=context.window.AVEDPersonnelSpace.render({employee:{id:1,name:'<script>bad</script>',department:'科研部',positionTitle:'成员'},document:{...emptySpace(),modules:[{...module(),body:module().body+'\n<img src=x onerror=bad()>'}]},images:{}});
 assert.match(html,/personnel-columns-2/);assert.match(html,/personnel-size-14/);assert.match(html,/personnel-indent/);assert.match(html,/<strong>记录<\/strong>/);assert.match(html,/dossier-redaction/);assert.ok(!html.includes('<script>'));assert.ok(!html.includes('<img src=x'));assert.match(html,/&lt;img/);
});

test('spaces enforce ownership, admin visibility, image access, revisions and shared life works',async t=>{
 const folder=mkdtempSync(join(tmpdir(),'aved-spaces-')),password=randomBytes(20).toString('hex');
 const port=await new Promise(done=>{const server=createServer();server.listen(0,'127.0.0.1',()=>{const n=server.address().port;server.close(()=>done(n));});});
 const base='http://127.0.0.1:'+port;let child,errors='',admin,alice,bob;
 const env={...process.env,DATA_DIR:folder,HOST:'127.0.0.1',PORT:String(port),COOKIE_SECURE:'false',SESSION_SECRET:randomBytes(32).toString('hex'),BOOTSTRAP_ADMIN_NAME:'space-admin',BOOTSTRAP_ADMIN_USERNAME:'space-admin',BOOTSTRAP_ADMIN_PASSWORD:password};
 async function start(){child=spawn(process.execPath,['server.mjs'],{cwd:new URL('../',import.meta.url),env,stdio:['ignore','pipe','pipe']});child.stdout.resume();child.stderr.on('data',d=>errors+=d);for(let i=0;i<150;i++){if(child.exitCode!==null)throw Error(errors);try{if((await fetch(base+'/api/health')).ok)return;}catch{}await new Promise(r=>setTimeout(r,50));}throw Error(errors||'Server not ready');}
 async function stop(){if(child?.exitCode===null){const ended=new Promise(r=>child.once('exit',r));child.kill();await ended;}}
 t.after(async()=>{await stop();assert.equal(dirname(resolve(folder)),resolve(tmpdir()));rmSync(folder,{recursive:true,force:true});});
 async function req(cookie,path,method='GET',body){const response=await fetch(base+path,{method,headers:{cookie:cookie||'',origin:base,'content-type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});return {status:response.status,data:await response.json()};}
 async function login(identifier){const response=await fetch(base+'/api/login',{method:'POST',headers:{origin:base,'content-type':'application/json'},body:JSON.stringify({identifier,password})});assert.equal(response.status,200);return response.headers.get('set-cookie').split(';')[0];}
 const a=(...args)=>req(admin,...args),p=(...args)=>req(alice,...args),b=(...args)=>req(bob,...args);
 await start();admin=await login('space-admin');
 const create=async(name,extra={})=>{const response=await a('/api/admin/employees','POST',{username:name,password,displayName:name,department:'科研部',...extra});assert.equal(response.status,201,JSON.stringify(response));return response.data.id;};
 const id=await create('space-alice'),bobId=await create('space-bob'),npcId=await create('space-npc',{identityKind:'planning_member',isNpc:true,positionTitle:'档案管理员'});
 alice=await login('space-alice');bob=await login('space-bob');
 const path='/api/personnel-spaces/'+id,adminPath='/api/admin/personnel-spaces/'+id;
 assert.equal((await req(null,path)).status,401);assert.equal((await req(null,'/api/personnel-spaces/status')).status,401);assert.equal((await p('/api/personnel-spaces/status')).data.complete,false);
 assert.equal((await p(path)).data.revision,0);assert.equal((await b(path)).data.canEdit,false);assert.equal((await a('/api/admin/personnel-spaces/'+npcId)).data.canEdit,true);
 const png='data:image/png;base64,'+(await sharp({create:{width:16,height:24,channels:4,background:'#6a7f7f'}}).png().toBuffer()).toString('base64');
 const document={message:'个人留言',texture:'grid',modules:[{...module(),image:'image_m_one'}]};
 const localDb=new DatabaseSync(join(folder,'wanyehui.db'));localDb.prepare('UPDATE profiles SET avatar_url=? WHERE employee_id=?').run(png,id);localDb.close();
 assert.equal((await p(path)).data.images.portrait,undefined,'intranet avatars must never become personnel portraits');
 const partialId=await create('space-partial'),partialCookie=await login('space-partial'),partial=(suffix='',method='GET',body)=>req(partialCookie,'/api/personnel-spaces/'+partialId+suffix,method,body);
 let partialSaved=await partial('','PUT',{revision:0,document:emptySpace()});assert.equal(partialSaved.status,200,'empty drafts can be saved');
 partialSaved=await partial('','PUT',{revision:1,document:{...emptySpace(),message:'先保存证件照'},images:{portrait:png}});assert.equal(partialSaved.status,200,'a portrait can be saved without a staff card');assert.equal(partialSaved.data.images.card,undefined);assert.equal((await req(partialCookie,'/api/personnel-spaces/status')).data.complete,false);
 const firstCode=partialSaved.data.employee.passCode;assert.match(firstCode,/^[A-F0-9]{4}$/);assert.equal((await partial()).data.employee.passCode,firstCode);
 partialSaved=await partial('','PUT',{revision:2,document:{...emptySpace(),message:'照片稍后补上'},images:{portrait:''}});assert.equal(partialSaved.status,200);assert.equal(partialSaved.data.images.portrait,undefined);assert.equal(partialSaved.data.document.message,'照片稍后补上');


 const npcSaved=await a('/api/admin/personnel-spaces/'+npcId,'PUT',{revision:0,document:emptySpace(),images:{portrait:png,card:png}});assert.equal(npcSaved.status,200,'admins maintain spaces for characters without logins');
 assert.equal((await b(path,'PUT',{revision:0,document,images:{portrait:png,card:png}})).status,403);
 assert.equal((await p(path,'PUT',{revision:0,document,images:{portrait:png}})).status,400);
 let saved=await p(path,'PUT',{revision:0,document,images:{portrait:png,card:png,image_m_one:png}});assert.equal(saved.status,200,JSON.stringify(saved));assert.equal(saved.data.revision,1);assert.equal((await p('/api/personnel-spaces/status')).data.complete,true);assert.ok(!JSON.stringify(saved).includes('data:image'));
 assert.equal((await p(path,'PUT',{revision:0,document})).status,409);
 assert.equal((await p(path,'PUT',{revision:1,document,images:{portrait:'data:image/svg+xml;base64,PHN2Zy8+'}})).status,400);
 assert.equal((await p(path,'PUT',{revision:1,document:{...document,modules:[{...module(),image:'missing'}]}})).status,400);
 let img=await fetch(base+saved.data.images.card,{headers:{cookie:bob}});assert.equal(img.status,200);assert.equal(img.headers.get('content-type'),'image/webp');const etag=img.headers.get('etag');
 const cardMeta=await sharp(Buffer.from(await img.arrayBuffer())).metadata();assert.equal(cardMeta.width,1600);assert.equal(cardMeta.height,900);
 img=await fetch(base+saved.data.images.card,{headers:{cookie:bob,'if-none-match':etag}});assert.equal(img.status,304);
 const work=await p('/api/player/life','POST',{title:'共用作品',body:'同一份作品',kind:'article',tags:[]});assert.equal(work.status,201,JSON.stringify(work));
 assert.equal((await b(path+'/works')).data.items[0].id,work.data.id);

 const note=await b(path+'/messages','POST',{body:'匿名留言',anonymous:true});assert.equal(note.status,201);
 const publicNote=(await p(path+'/social')).data.messages.items[0];assert.equal(publicNote.author,'匿名');assert.equal(publicNote.canDelete,false);assert.ok(!('source' in publicNote));assert.ok(!JSON.stringify(publicNote).toLowerCase().includes('space-bob'));
 assert.equal((await b(adminPath+'/social')).status,403);const auditNote=(await a(adminPath+'/social')).data.messages.items[0];assert.equal(auditNote.source.id,bobId);assert.equal(auditNote.source.name.toLowerCase(),'space-bob');assert.equal(auditNote.source.anonymous,true);
 assert.equal((await p(path+'/messages/'+note.data.id,'DELETE')).status,403);assert.equal((await b(path+'/messages/'+note.data.id,'DELETE')).status,403);assert.equal((await req(admin,path+'/messages/'+note.data.id,'DELETE')).status,403,'an admin identity on the public route must not gain admin deletion rights');
 assert.equal((await a(adminPath+'/messages/'+note.data.id,'DELETE')).status,200);
 const aliceRecord=(await a('/api/admin/employees')).data.items.find(e=>e.id===id);
 assert.equal(aliceRecord.profileVisible,1);
 assert.equal((await a('/api/admin/employees/'+id,'PUT',{...aliceRecord,isNpc:false,profileVisible:false})).status,200);
 for(const endpoint of [path,path+'/summary',path+'/works',path+'/social']){const blocked=await b(endpoint);assert.equal(blocked.status,403);assert.equal(blocked.data.error,'您的权限不足');}
 assert.equal((await b(path+'/impressions','POST',{text:'细致',anonymous:true})).status,403);assert.equal((await b(path+'/messages','POST',{body:'不应保存',anonymous:false})).status,403);
 assert.equal((await p(path)).status,403,'owners cannot bypass admin visibility');assert.equal((await p('/api/personnel-spaces/status')).data.required,false);
 assert.equal((await p(path,'PUT',{revision:1,document})).status,403);
 img=await fetch(base+saved.data.images.card,{headers:{cookie:bob,'if-none-match':etag}});assert.equal(img.status,403,'cached images still recheck permissions');
 assert.equal((await a(adminPath)).status,200);const dir=(await b('/api/player/directory')).data.items.find(e=>e.id===id);assert.equal(dir.avatarUrl,'');assert.equal(dir.bio,'');assert.equal(dir.attributes,null);
 assert.equal((await a('/api/admin/employees/'+id,'PUT',{...aliceRecord,isNpc:false,profileVisible:true})).status,200);
 saved=await p(path,'PUT',{revision:1,document:{...document,modules:[]}});assert.equal(saved.status,200);assert.equal(saved.data.revision,2);assert.equal(saved.data.images.image_m_one,undefined);
 assert.equal((await fetch(base+path+'/images/image_m_one',{headers:{cookie:alice}})).status,404);
 assert.equal((await p('/api/player/life/'+work.data.id,'DELETE')).status,200);assert.equal((await b(path+'/works')).data.items.length,0);
 assert.equal((await a('/api/admin/employees/'+npcId,'DELETE')).status,200);assert.equal((await a('/api/admin/personnel-spaces/'+npcId)).status,404);
 await stop();await start();admin=await login('space-admin');alice=await login('space-alice');assert.equal((await p(path)).data.revision,2,'current space persists through restart');
 bob=await login('space-bob');
 const first=await p('/api/player/life','POST',{title:'手记甲',body:'应在页面内完整展示的正文。',kind:'article',tags:[]});
 const second=await p('/api/player/life','POST',{title:'手记乙',body:'第二篇完整正文。',kind:'article',tags:[]});
 const foreign=await b('/api/player/life','POST',{title:'其他人的作品',body:'其他人的正文。',kind:'article',tags:[]});
 assert.equal((await b(path+'/works?catalog=1')).status,403,'only the owner or admin can browse the selection catalog');
 const current=(await p(path)).data;
 assert.equal((await p(path,'PUT',{revision:2,document:{...current.document,works:{mode:'selected',ids:[foreign.data.id]}}})).status,400,'cannot select another employee work');
 const selected=await p(path,'PUT',{revision:2,document:{...current.document,works:{mode:'selected',ids:[first.data.id]}}});assert.equal(selected.status,200);
 const inline=(await b(path+'/works')).data;assert.deepEqual(inline.items.map(w=>w.id),[first.data.id]);assert.equal(inline.items[0].body,'应在页面内完整展示的正文。');assert.ok(inline.items[0].content.ops.length);
 assert.ok((await p(path+'/works?catalog=1')).data.items.some(w=>w.id===second.data.id),'catalog includes unselected works');
 assert.equal((await p(path,'PUT',{revision:3,document:{...current.document,works:{mode:'none',ids:[first.data.id]}}})).status,200);assert.equal((await b(path+'/works')).data.items.length,0);
 assert.equal((await p(path,'PUT',{revision:4,document:{...current.document,works:{mode:'all',ids:[]}}})).status,200);assert.equal((await b(path+'/works')).data.items.length,2);
});
