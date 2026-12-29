import test from 'node:test';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';
import {installPersonnelSocial} from '../server-personnel-social.mjs';
function fixture(t){const db=new DatabaseSync(':memory:');t.after(()=>db.close());db.exec("PRAGMA foreign_keys=ON;CREATE TABLE employees(id INTEGER PRIMARY KEY,display_name TEXT);INSERT INTO employees VALUES(1,'档案主人'),(2,'实名同事'),(3,'隐藏真名'),(4,'第三位同事');");let duringRead=()=>{},visible=true;
 const service=installPersonnelSocial({db,send:(res,status,data)=>Object.assign(res,{status,data}),readBody:async req=>{duringRead();return req.body;},allowed:()=>{if(!visible)throw Object.assign(Error('您的权限不足'),{status:403});}});
 const request=async(actor,action,method='GET',body,id=1,admin=false)=>{const res={};try{await service.handle({method,body},res,new URL('http://localhost/api/personnel-spaces/'+id+'/'+action),{id,actor:{id:actor},admin,action:action.split('?')[0]});}catch(e){res.status=e.status||500;res.data={error:e.message};}return res;};
 return {db,request,blockDuringRead:()=>duringRead=()=>visible=false};}
test('impressions validate short labels, count each colleague once and hide anonymous identities',async t=>{
 const {db,request}=fixture(t);assert.equal((await request(1,'impressions','POST',{text:'认真',anonymous:false})).status,403);
 for(const text of ['','一二三四五六七八九十','甲\n乙'])assert.equal((await request(2,'impressions','POST',{text,anonymous:false})).status,400);
 let added=await request(2,'impressions','POST',{text:'认真',anonymous:false}),id=added.data.impressions[0].id;
 added=await request(3,'impressions','POST',{text:'认真',anonymous:true});assert.equal(added.data.impressions[0].weight,2);assert.deepEqual(added.data.impressions[0].authors,['实名同事','匿名']);assert.ok(!JSON.stringify(added.data).includes('隐藏真名'));assert.ok(!JSON.stringify(added.data).includes('author_id'));
 await request(3,'impressions/'+id+'/vote','POST');await Promise.all([request(4,'impressions/'+id+'/vote','POST'),request(4,'impressions/'+id+'/vote','POST')]);assert.equal((await request(2,'social')).data.impressions[0].weight,3);
 assert.equal((await request(1,'impressions/'+id+'/vote','POST')).status,403);assert.equal((await request(4,'impressions/'+id+'/vote','POST',undefined,2)).status,404);
 assert.equal((await request(3,'impressions/'+id,'DELETE')).status,403);assert.equal((await request(1,'impressions/'+id,'DELETE')).status,403);assert.equal((await request(2,'social')).data.impressions[0].weight,3);const audited=(await request(4,'social','GET',undefined,1,true)).data.impressions[0];assert.ok(audited.sources.some(a=>a.id===3&&a.name==='隐藏真名'&&a.anonymous===1));assert.ok(!('sources' in (await request(1,'social')).data.impressions[0]));
 await request(4,'impressions/'+id,'DELETE',undefined,1,true);assert.equal(db.prepare('SELECT COUNT(*) n FROM personnel_impression_marks').get().n,0);assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);
});
test('message threads keep replies in their profile, protect deletion and paginate replies without leaking identity',async t=>{
 const {db,request}=fixture(t);const root=await request(2,'messages','POST',{body:'完整留言 <img src=x>',anonymous:true});assert.equal(root.status,201);
 assert.equal((await request(2,'messages','POST',{body:'重复过快',anonymous:false})).status,429);
 const reply=await request(3,'messages','POST',{body:'实名回复',anonymous:false,parentId:root.data.id});assert.equal(reply.status,201);
 const second=await request(4,'messages','POST',{body:'回复上一条',anonymous:false,parentId:reply.data.id});assert.equal(second.status,201);
 const thread=(await request(1,'social')).data.messages.items[0];assert.equal(thread.author,'匿名');assert.equal(thread.replies.length,2);assert.equal(thread.replies[0].replyTo,'匿名');assert.equal(thread.replies[0].directReply,true);assert.equal(thread.replies[1].directReply,false);assert.equal(thread.replies[1].replyTo,'隐藏真名');assert.ok(!JSON.stringify(thread).includes('author_id'));
 assert.equal((await request(4,'messages','POST',{body:'跨档案回复',anonymous:false,parentId:root.data.id},2)).status,400);
 assert.equal((await request(3,'messages/'+root.data.id,'DELETE')).status,403);
 for(let i=0;i<51;i++)db.prepare('INSERT INTO personnel_messages(employee_id,author_id,parent_id,body,anonymous) VALUES(1,3,?,?,1)').run(root.data.id,'回复 '+i);
 const page=(await request(1,'social')).data.messages.items[0];assert.equal(page.replies.length,50);assert.ok(page.repliesNext);const more=await request(1,'messages?parent='+root.data.id+'&after='+page.repliesNext);assert.equal(more.data.items.length,3);assert.equal(more.data.next,null);
 assert.equal((await request(1,'messages/'+root.data.id,'DELETE')).status,403);assert.equal((await request(2,'messages/'+root.data.id,'DELETE')).status,403);const audited=(await request(4,'social','GET',undefined,1,true)).data.messages.items[0];assert.deepEqual(audited.source,{id:2,name:'实名同事',anonymous:true});assert.ok(!('source' in thread));assert.equal(thread.canDelete,false);await request(4,'messages/'+root.data.id,'DELETE',undefined,1,true);assert.equal(db.prepare('SELECT COUNT(*) n FROM personnel_messages').get().n,0);assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);
});
test('social writes recheck profile visibility after awaiting the body and account deletion cascades',async t=>{
 const first=fixture(t);first.blockDuringRead();assert.equal((await first.request(2,'impressions','POST',{text:'耐心',anonymous:true})).status,403);assert.equal((await first.request(2,'messages','POST',{body:'留言',anonymous:false})).status,403);
 const {db,request}=fixture(t);await request(2,'impressions','POST',{text:'细致',anonymous:false});await request(2,'messages','POST',{body:'原留言',anonymous:false});db.prepare('DELETE FROM employees WHERE id=2').run();assert.equal((await request(1,'social')).data.impressions.length,0);assert.equal(db.prepare('SELECT COUNT(*) n FROM personnel_messages').get().n,0);assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);
});
