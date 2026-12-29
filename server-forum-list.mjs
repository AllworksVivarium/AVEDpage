import {forumCategoryList,resolveForumCategory} from './server-forum-categories.mjs';
import {forumAuthorSQL,mapForumAuthor} from './server-forum-social.mjs';

export function installForumList(db){
 db.exec("CREATE INDEX IF NOT EXISTS forum_threads_browse ON forum_threads(status,id); CREATE INDEX IF NOT EXISTS forum_replies_activity ON forum_replies(thread_id,status,created_at)");
 if(!db.prepare('PRAGMA table_info(forum_threads)').all().some(c=>c.name==='view_count'))db.exec('ALTER TABLE forum_threads ADD COLUMN view_count INTEGER NOT NULL DEFAULT 0');
 db.exec(`CREATE TABLE IF NOT EXISTS forum_view_visitors(thread_id INTEGER NOT NULL REFERENCES forum_threads(id) ON DELETE CASCADE,employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,last_seen INTEGER NOT NULL,PRIMARY KEY(thread_id,employee_id))`);
 db.exec(`CREATE TABLE IF NOT EXISTS forum_thread_preferences(
  employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  thread_id INTEGER NOT NULL REFERENCES forum_threads(id) ON DELETE CASCADE,
  saved INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(employee_id,thread_id));
  CREATE INDEX IF NOT EXISTS forum_preferences_saved ON forum_thread_preferences(employee_id,saved,thread_id);
`);
 const preferences=(viewer,thread)=>db.prepare('SELECT saved FROM forum_thread_preferences WHERE employee_id=? AND thread_id=?').get(viewer,thread)||{saved:0};
 const browse=(viewer,q=new URLSearchParams())=>{
  const requested=Number(q.get('page')||1),sort=q.get('sort')||'activity',search=(q.get('q')||'').trim(),scope=q.get('scope')||'all';
  if(!Number.isSafeInteger(requested)||requested<1||!['newest','activity','hot'].includes(sort)||!['all','saved'].includes(scope)||search.length>100)throw Error('无效的论坛检索条件。');
  const categoryId=q.get('category')?resolveForumCategory(db,q.get('category')):0;
  const before=Number(q.get('before')||Number.MAX_SAFE_INTEGER);
  if(!Number.isSafeInteger(before)||before<1)throw Error('无效的帖子位置。');
  const where="f.status='published' AND f.moderation='approved' AND f.deleted_at='' AND f.id<? AND (?=0 OR f.category_id=?) AND (?='' OR instr(lower(f.title),lower(?))>0 OR instr(lower(f.body),lower(?))>0)"+(scope==='all'?'':` AND EXISTS(SELECT 1 FROM forum_thread_preferences pref WHERE pref.thread_id=f.id AND pref.employee_id=? AND pref.saved=1)`);
  const args=[before,categoryId,categoryId,search,search,search,...(scope==='all'?[]:[viewer])];
  const total=db.prepare('SELECT COUNT(*) AS n FROM forum_threads f WHERE '+where).get(...args).n,pageSize=15,pages=Math.max(1,Math.ceil(total/pageSize)),page=Math.min(requested,pages);
  const replyCount="(SELECT COUNT(*) FROM forum_replies r WHERE r.thread_id=f.id AND r.status='published' AND r.moderation='approved' AND r.deleted_at='')";
  const score=sort==='activity'?"MAX(julianday(f.created_at),COALESCE((SELECT MAX(julianday(r.created_at)) FROM forum_replies r WHERE r.thread_id=f.id AND r.status='published' AND r.moderation='approved' AND r.deleted_at=''),julianday(f.created_at)))":sort==='hot'?`(${replyCount}*5+MIN(f.view_count,200))`:'f.id';
  const pinRank=categoryId?'CASE WHEN f.pinned_category_id=f.category_id THEN 1 ELSE 0 END':'0';
  let cursor=null;
  if(q.has('cursor')){
   try{if(q.get('cursor').length>2048)throw Error();cursor=JSON.parse(Buffer.from(q.get('cursor'),'base64url').toString());}catch{throw Error('无效的帖子加载位置。');}
   if(cursor.sort!==sort||cursor.q!==search||cursor.categoryId!==categoryId||cursor.scope!==scope||![0,1].includes(cursor.pin??0)||!Number.isFinite(cursor.score)||!Number.isSafeInteger(cursor.id)||cursor.id<1)throw Error('无效的帖子加载位置。');
  }
  const rows=db.prepare(`WITH feed AS (SELECT f.id,f.title,(f.pinned_category_id=f.category_id) AS categoryPinned,${pinRank} AS pinRank,f.category_id AS categoryId,(SELECT name FROM forum_categories WHERE id=f.category_id) AS categoryName,f.view_count AS viewCount,substr(f.body,1,240) AS body,length(f.body)>240 AS truncated,${forumAuthorSQL('f')},f.created_at AS createdAt,f.edited_at AS editedAt,(f.employee_id=?) AS canEdit,
   ${replyCount} AS replyCount,${score} AS orderScore
   FROM forum_threads f JOIN profiles p ON p.employee_id=f.employee_id WHERE ${where}) SELECT * FROM feed ${cursor?'WHERE (pinRank,orderScore,id)<(?,?,?)':''} ORDER BY pinRank DESC,orderScore DESC,id DESC LIMIT ? OFFSET ?`).all(viewer,...args,...(cursor?[cursor.pin??0,cursor.score,cursor.id]:[]),pageSize+1,cursor?0:(page-1)*pageSize);
  const hasMore=rows.length>pageSize,items=rows.slice(0,pageSize),last=items.at(-1);
  const nextCursor=hasMore?Buffer.from(JSON.stringify({sort,q:search,categoryId,scope,pin:last.pinRank,score:last.orderScore,id:last.id})).toString('base64url'):null;
  return {items:items.map(({orderScore,pinRank,...row})=>({...mapForumAuthor(row,db),preview:true,...preferences(viewer,row.id)})),page,pages,pageSize,total,sort,scope,q:search,categoryId,categories:forumCategoryList(db),next:hasMore?last.id:null,nextCursor};
 };
 browse.preferences=preferences;
 browse.savePreferences=(viewer,thread,data)=>{
  if(!db.prepare("SELECT 1 FROM forum_threads WHERE id=? AND status='published' AND moderation='approved' AND deleted_at=''").get(thread))throw Error('帖子不存在或未通过审核。');
  const fields=['saved'].filter(key=>Object.hasOwn(data,key));
  if(!fields.length||fields.some(key=>typeof data[key]!=='boolean'))throw Error('无效的帖子设置。');
  db.exec('SAVEPOINT forum_preferences');
  try{
   db.prepare('INSERT OR IGNORE INTO forum_thread_preferences(employee_id,thread_id) VALUES(?,?)').run(viewer,thread);
   for(const key of fields)db.prepare('UPDATE forum_thread_preferences SET '+key+'=? WHERE employee_id=? AND thread_id=?').run(Number(data[key]),viewer,thread);
   db.exec('RELEASE forum_preferences');
  }catch(error){db.exec('ROLLBACK TO forum_preferences; RELEASE forum_preferences');throw error;}
  return preferences(viewer,thread);
 };
 browse.recordView=(viewer,thread,now=Date.now())=>{
  const topic=db.prepare("SELECT view_count AS viewCount FROM forum_threads WHERE id=? AND status='published' AND moderation='approved' AND deleted_at=''").get(thread);
  if(!topic)throw Error('帖子不存在或未通过审核。');
  const previous=db.prepare('SELECT last_seen FROM forum_view_visitors WHERE thread_id=? AND employee_id=?').get(thread,viewer);
  if(previous&&now-previous.last_seen<30*60*1000)return topic;
  db.exec('SAVEPOINT forum_view');
  try{
   db.prepare('INSERT INTO forum_view_visitors VALUES(?,?,?) ON CONFLICT(thread_id,employee_id) DO UPDATE SET last_seen=excluded.last_seen').run(thread,viewer,now);
   db.prepare('UPDATE forum_threads SET view_count=view_count+1 WHERE id=?').run(thread);
   db.exec('RELEASE forum_view');
  }catch(error){db.exec('ROLLBACK TO forum_view; RELEASE forum_view');throw error;}
  return {viewCount:topic.viewCount+1};
 };
 return browse;
}
