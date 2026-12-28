import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {installBarAchievements,barAchievementCatalog,createBarPenaltyAward} from '../server-bar-achievements.mjs';
import {installAchievementCopy} from '../server-achievement-copy.mjs';

function fixture(t){
 const db=new DatabaseSync(':memory:');t.after(()=>db.close());
 db.exec(`CREATE TABLE employees(id INTEGER PRIMARY KEY);INSERT INTO employees VALUES(1),(2);
 CREATE TABLE balance_ledger(id INTEGER PRIMARY KEY,employee_id INTEGER,delta INTEGER,reason TEXT);
 CREATE TABLE economy_migrations(code TEXT PRIMARY KEY);
 CREATE TABLE achievement_definitions(code TEXT PRIMARY KEY,title TEXT,description TEXT,metric TEXT,threshold INTEGER,enabled INTEGER DEFAULT 1,copy_revision INTEGER DEFAULT 0);
 CREATE TABLE earned_achievements(employee_id INTEGER,code TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(employee_id,code));
 CREATE TABLE gameplay_achievement_metrics(employee_id INTEGER,metric TEXT,value INTEGER,PRIMARY KEY(employee_id,metric));`);
 for(const d of barAchievementCatalog)db.prepare('INSERT INTO achievement_definitions(code,title,description,metric,threshold) VALUES(?,?,?,?,?)').run(d.code,d.title,d.description,d.metric,d.threshold);
 return db;
}

test('only copy can be changed, with admin authorization, immutable conditions and revision checks',async t=>{
 const db=fixture(t),service=installAchievementCopy({db,send:(r,status,data)=>Object.assign(r,{status,data}),readBody:async req=>req.body,requireAdmin:(req,res)=>{if(!req.admin){res.status=403;return null;}return {id:1};}});
 const call=async(method,body,admin=true)=>{const res={};await service.handle({method,body,admin},res,new URL('http://test/api/admin/achievements'));return res;};
 assert.equal((await call('GET',undefined,false)).status,403);
 const initial=(await call('GET')).data.items.find(item=>item.code==='bar-spend-100k');
 const edit={code:initial.code,title:'手动改名',description:'手动说明',revision:initial.revision};
 assert.equal((await call('PUT',{...edit,threshold:1})).status,400);
 const saved=await call('PUT',edit);assert.equal(saved.status,200);assert.equal(saved.data.item.title,edit.title);assert.equal(saved.data.item.description,edit.description);
 assert.equal(saved.data.item.condition,initial.condition);assert.equal(saved.data.item.threshold,100000);assert.equal(saved.data.item.metric,'bar_spent');
 assert.equal((await call('PUT',edit)).status,409);
 assert.equal(db.prepare('SELECT copy_revision AS revision FROM achievement_definitions WHERE code=?').get(initial.code).revision,1);
});

test('bar spending retains only aggregate progress, survives history cleanup, and rolls back with payment',t=>{
 const db=fixture(t),add=db.prepare('INSERT INTO balance_ledger(employee_id,delta,reason) VALUES(?,?,?)');
 add.run(1,-60000,'酒吧点单：饮品');installBarAchievements(db);
 const spent=()=>db.prepare("SELECT value FROM gameplay_achievement_metrics WHERE employee_id=1 AND metric='bar_spent'").get()?.value||0;
 assert.equal(spent(),60000);
 add.run(1,-100000,'Sloper 调酒师触碰费用');add.run(1,20000,'酒吧点单：饮品');assert.equal(spent(),60000);
 db.exec('BEGIN');add.run(1,-50000,'酒吧请客：饮品');db.exec('ROLLBACK');assert.equal(spent(),60000);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM earned_achievements').get().n,0);
 add.run(1,-40000,'酒吧全场买单：饮品');assert.equal(spent(),100000);
 assert.equal(db.prepare("SELECT COUNT(*) AS n FROM earned_achievements WHERE code='bar-spend-100k'").get().n,1);
 db.exec('DELETE FROM balance_ledger');installBarAchievements(db);assert.equal(spent(),100000);
 add.run(1,-1000,'酒吧点单：饮品');assert.equal(spent(),101000);
 const penalty=createBarPenaltyAward(db);penalty(1);penalty(1);
 assert.equal(db.prepare("SELECT value FROM gameplay_achievement_metrics WHERE employee_id=1 AND metric='bar_touch_penalty'").get().value,1);
 assert.equal(db.prepare("SELECT COUNT(*) AS n FROM earned_achievements WHERE code='bar-boundary'").get().n,1);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM gameplay_achievement_metrics WHERE employee_id=2').get().n,0);
});
