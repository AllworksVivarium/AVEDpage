const fail=(message='资料内容无效。',status=400)=>Object.assign(new Error(message),{status});
const validText=(value,max)=>{if(typeof value!=='string')throw fail();const result=value.normalize('NFKC').trim();if(!result||[...result].length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(result))throw fail();return result;};
export function installPersonnelSocial({db,send,readBody,allowed=()=>{}}){
 db.exec(`CREATE TABLE IF NOT EXISTS personnel_impressions(id INTEGER PRIMARY KEY AUTOINCREMENT,employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,label TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE(employee_id,label));
 CREATE TABLE IF NOT EXISTS personnel_impression_marks(tag_id INTEGER NOT NULL REFERENCES personnel_impressions(id) ON DELETE CASCADE,author_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,anonymous INTEGER NOT NULL CHECK(anonymous IN (0,1)),is_label INTEGER NOT NULL CHECK(is_label IN (0,1)),PRIMARY KEY(tag_id,author_id));
 CREATE TABLE IF NOT EXISTS personnel_messages(id INTEGER PRIMARY KEY AUTOINCREMENT,employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,author_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,parent_id INTEGER REFERENCES personnel_messages(id) ON DELETE CASCADE,reply_to_id INTEGER REFERENCES personnel_messages(id) ON DELETE SET NULL,body TEXT NOT NULL,anonymous INTEGER NOT NULL CHECK(anonymous IN (0,1)),created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
 CREATE INDEX IF NOT EXISTS personnel_messages_profile ON personnel_messages(employee_id,parent_id,id);
 CREATE INDEX IF NOT EXISTS personnel_messages_author ON personnel_messages(author_id,created_at);`);
 function impressions(id,actor,admin){
  return db.prepare(`SELECT t.id,t.label,COUNT(m.author_id) AS weight,MAX(CASE WHEN m.author_id=? THEN 1 ELSE 0 END) AS voted FROM personnel_impressions t JOIN personnel_impression_marks m ON m.tag_id=t.id WHERE t.employee_id=? GROUP BY t.id ORDER BY weight DESC,t.id LIMIT 120`).all(actor.id,id).map(row=>{
   const authors=db.prepare('SELECT m.anonymous,e.display_name AS name FROM personnel_impression_marks m JOIN employees e ON e.id=m.author_id WHERE m.tag_id=? AND m.is_label=1 ORDER BY e.id LIMIT 12').all(row.id).map(a=>a.anonymous?'匿名':a.name);
   return {...row,voted:!!row.voted,authors:[...new Set(authors)],canRemove:admin,...(admin?{sources:db.prepare('SELECT e.id,e.display_name AS name,m.anonymous,m.is_label AS submitted FROM personnel_impression_marks m JOIN employees e ON e.id=m.author_id WHERE m.tag_id=? ORDER BY e.id').all(row.id)}:{})};
  });
 }
 function message(row,actor,id,admin){return {id:row.id,parentId:row.parent_id,directReply:!!row.parent_id&&row.reply_to_id===row.parent_id,body:row.body,author:row.anonymous?'匿名':row.name,replyTo:row.reply_to_id?(row.replyAnonymous?'匿名':row.replyName):'',createdAt:row.created_at,canDelete:admin,...(admin?{source:{id:row.author_id,name:row.name,anonymous:!!row.anonymous}}:{})};}
 const messageSelect='SELECT m.*,e.display_name AS name,r.anonymous AS replyAnonymous,re.display_name AS replyName FROM personnel_messages m JOIN employees e ON e.id=m.author_id LEFT JOIN personnel_messages r ON r.id=m.reply_to_id LEFT JOIN employees re ON re.id=r.author_id';
 function replies(id,actor,admin,parent,after=0){const rows=db.prepare(messageSelect+' WHERE m.employee_id=? AND m.parent_id=? AND m.id>? ORDER BY m.id LIMIT 51').all(id,parent,after),page=rows.slice(0,50);return {items:page.map(r=>message(r,actor,id,admin)),next:rows.length>50?page.at(-1).id:null};}
 function messages(id,actor,admin,before){
  const roots=db.prepare(messageSelect+' WHERE m.employee_id=? AND m.parent_id IS NULL AND m.id<? ORDER BY m.id DESC LIMIT 13').all(id,before),page=roots.slice(0,12);
  return {items:page.map(row=>{const page=replies(id,actor,admin,row.id);return {...message(row,actor,id,admin),replies:page.items,repliesNext:page.next};}),next:roots.length>12?page.at(-1).id:null};
 }
 const transaction=fn=>{db.exec('BEGIN IMMEDIATE');try{const value=fn();db.exec('COMMIT');return value;}catch(e){db.exec('ROLLBACK');throw e;}};
 return {async handle(req,res,url,{id,actor,admin,action}){
  if(action==='social'&&req.method==='GET'){send(res,200,{impressions:impressions(id,actor,admin),messages:messages(id,actor,admin,Math.max(0,Number(url.searchParams.get('before')))||Number.MAX_SAFE_INTEGER)});return true;}
  if(action==='messages'&&req.method==='GET'){const parent=Number(url.searchParams.get('parent')),after=Math.max(0,Number(url.searchParams.get('after')))||0;if(!Number.isSafeInteger(parent)||!db.prepare('SELECT 1 FROM personnel_messages WHERE id=? AND employee_id=? AND parent_id IS NULL').get(parent,id))throw fail();send(res,200,replies(id,actor,admin,parent,after));return true;}
  if(action==='impressions'&&req.method==='POST'){
   if(actor.id===id)throw fail('您的权限不足',403);
   const data=await readBody(req),label=validText(data.text,9);allowed(id,admin);if(/[\r\n\t]/.test(label)||typeof data.anonymous!=='boolean')throw fail();
   transaction(()=>{db.prepare('DELETE FROM personnel_impressions WHERE employee_id=? AND NOT EXISTS(SELECT 1 FROM personnel_impression_marks WHERE tag_id=personnel_impressions.id)').run(id);let tag=db.prepare('SELECT id FROM personnel_impressions WHERE employee_id=? AND label=?').get(id,label);if(!tag){if(db.prepare('SELECT COUNT(*) AS n FROM personnel_impressions WHERE employee_id=?').get(id).n>=120)throw fail();tag={id:Number(db.prepare('INSERT INTO personnel_impressions(employee_id,label) VALUES(?,?)').run(id,label).lastInsertRowid)};}
    db.prepare('INSERT INTO personnel_impression_marks(tag_id,author_id,anonymous,is_label) VALUES(?,?,?,1) ON CONFLICT(tag_id,author_id) DO UPDATE SET anonymous=excluded.anonymous,is_label=1').run(tag.id,actor.id,data.anonymous?1:0);
   });send(res,200,{impressions:impressions(id,actor,admin)});return true;
  }
  const tag=action.match(/^impressions\/(\d+)(\/vote)?$/);
  if(tag){
   const row=db.prepare('SELECT id FROM personnel_impressions WHERE id=? AND employee_id=?').get(Number(tag[1]),id);if(!row)throw fail('资料内容无效。',404);
   if(tag[2]&&req.method==='POST'){
    if(actor.id===id)throw fail('您的权限不足',403);
    db.prepare('INSERT OR IGNORE INTO personnel_impression_marks(tag_id,author_id,anonymous,is_label) VALUES(?,?,1,0)').run(row.id,actor.id);send(res,200,{impressions:impressions(id,actor,admin)});return true;
   }
   if(!tag[2]&&req.method==='DELETE'){
    if(!admin)throw fail('您的权限不足',403);db.prepare('DELETE FROM personnel_impressions WHERE id=?').run(row.id);
    send(res,200,{impressions:impressions(id,actor,admin)});return true;
   }
  }
  if(action==='messages'&&req.method==='POST'){
   const data=await readBody(req),body=validText(data.body,2000);allowed(id,admin);if(typeof data.anonymous!=='boolean'||data.parentId!==undefined&&data.parentId!==null&&(!Number.isSafeInteger(data.parentId)||data.parentId<1))throw fail();
   const parent=data.parentId?db.prepare('SELECT id,parent_id FROM personnel_messages WHERE id=? AND employee_id=?').get(data.parentId,id):null;if(data.parentId&&!parent)throw fail();
   if(db.prepare("SELECT 1 FROM personnel_messages WHERE author_id=? AND created_at>datetime('now','-3 seconds')").get(actor.id))throw fail('请稍后重试。',429);
   const inserted=db.prepare('INSERT INTO personnel_messages(employee_id,author_id,parent_id,reply_to_id,body,anonymous) VALUES(?,?,?,?,?,?)').run(id,actor.id,parent?(parent.parent_id||parent.id):null,parent?.id||null,body,data.anonymous?1:0);
   send(res,201,{id:Number(inserted.lastInsertRowid)});return true;
  }
  const entry=action.match(/^messages\/(\d+)$/);
  if(entry&&req.method==='DELETE'){
   const row=db.prepare('SELECT id,author_id FROM personnel_messages WHERE id=? AND employee_id=?').get(Number(entry[1]),id);if(!row)throw fail('资料内容无效。',404);if(!admin)throw fail('您的权限不足',403);
   db.prepare('DELETE FROM personnel_messages WHERE id=?').run(row.id);send(res,200,{ok:true});return true;
  }
  return false;
 }};
}
