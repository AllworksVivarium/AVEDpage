import {identityAvatar} from './server-identity-avatar.mjs';
import {installForumCategories} from './server-forum-categories.mjs';
import {installLife} from './server-life.mjs';
import {normalizeDossierContent,normalizeDossierCode} from './server-dossier-content.mjs';
import {normalizeDossierImage} from './server-dossier-images.mjs';
import {forumPersonaNameSQL,forumNameSQL} from './server-forum-social.mjs';
import {installForumMentions} from './server-forum-mentions.mjs';
import {storedAvatar} from './server-default-avatar.mjs';
import {recordImageReview,checkImageVersion} from './server-image-archive.mjs';
import {installAudit,auditRange} from './server-audit.mjs';
import {mediaReference} from './server-media.mjs';
// Persistent community records and moderation. Raw timestamps remain server-side.
export function installCommunity({db,send,readBody,requireEmployee,requireAdmin,publicProfile,balanceFor,log}) {
  const forumMentions=installForumMentions(db,{nameSQL:forumNameSQL});
  const add=(table,name,definition)=>{if(!db.prepare(`PRAGMA table_info(${table})`).all().some(c=>c.name===name))db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${definition}`);};
  for(const table of ['forum_threads','forum_replies','posts','dossier_comments','chat_messages']) {
    add(table,'edited_at',"TEXT NOT NULL DEFAULT ''");add(table,'deleted_at',"TEXT NOT NULL DEFAULT ''");add(table,'deleted_by','INTEGER');
  }
  db.exec(`CREATE TABLE IF NOT EXISTS alias_history(id INTEGER PRIMARY KEY,employee_id INTEGER NOT NULL,alias TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE(employee_id,alias));
    CREATE TABLE IF NOT EXISTS speech_revisions(id INTEGER PRIMARY KEY,source_type TEXT NOT NULL,source_id INTEGER NOT NULL,employee_id INTEGER NOT NULL,before_json TEXT NOT NULL,after_json TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS life_records(id INTEGER PRIMARY KEY,employee_id INTEGER NOT NULL REFERENCES employees(id),title TEXT NOT NULL,body TEXT NOT NULL DEFAULT '',kind TEXT NOT NULL CHECK(kind IN ('article','art')),tags TEXT NOT NULL DEFAULT '[]',image_data TEXT NOT NULL DEFAULT '',moderation TEXT NOT NULL DEFAULT 'approved',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,deleted_at TEXT NOT NULL DEFAULT '',deleted_by INTEGER);
    CREATE TABLE IF NOT EXISTS terminology_rules(id INTEGER PRIMARY KEY,pattern TEXT NOT NULL,replacement TEXT NOT NULL,is_regex INTEGER NOT NULL DEFAULT 0,enabled INTEGER NOT NULL DEFAULT 1);
    CREATE TABLE IF NOT EXISTS community_migrations(name TEXT PRIMARY KEY);
    CREATE INDEX IF NOT EXISTS life_records_public ON life_records(moderation,deleted_at,id);
    CREATE INDEX IF NOT EXISTS revisions_source ON speech_revisions(source_type,source_id,id);
    CREATE INDEX IF NOT EXISTS activity_created ON activity_logs(created_at,id);
    INSERT OR IGNORE INTO alias_history(employee_id,alias) SELECT employee_id,anonymous_name FROM profiles WHERE anonymous_name<>'';
    INSERT OR IGNORE INTO alias_history(employee_id,alias) SELECT employee_id,anonymous_name FROM forum_threads WHERE anonymous_name<>'';
    INSERT OR IGNORE INTO alias_history(employee_id,alias) SELECT employee_id,anonymous_name FROM forum_replies WHERE anonymous_name<>'';
    DROP TRIGGER IF EXISTS audit_profiles_INSERT;DROP TRIGGER IF EXISTS audit_profiles_UPDATE;DROP TRIGGER IF EXISTS audit_profiles_DELETE;
    INSERT INTO terminology_rules(pattern,replacement) SELECT '娱乐','愉乐' WHERE NOT EXISTS(SELECT 1 FROM community_migrations WHERE name='terminology-seed');
    INSERT OR IGNORE INTO community_migrations VALUES('terminology-seed');`);
  // Profile snapshots deliberately omit avatars. Only alias changes create history.
  db.exec(`CREATE TRIGGER IF NOT EXISTS community_alias_update AFTER UPDATE OF anonymous_name ON profiles WHEN OLD.anonymous_name<>NEW.anonymous_name BEGIN
    INSERT INTO alias_history(employee_id,alias) SELECT OLD.employee_id,OLD.anonymous_name WHERE NOT EXISTS(SELECT 1 FROM alias_history WHERE employee_id=OLD.employee_id AND alias=OLD.anonymous_name);
    INSERT INTO alias_history(employee_id,alias) SELECT NEW.employee_id,NEW.anonymous_name WHERE NOT EXISTS(SELECT 1 FROM alias_history WHERE employee_id=NEW.employee_id AND alias=NEW.anonymous_name);END;
    CREATE TRIGGER IF NOT EXISTS community_alias_insert AFTER INSERT ON profiles BEGIN INSERT INTO alias_history(employee_id,alias) SELECT NEW.employee_id,NEW.anonymous_name WHERE NOT EXISTS(SELECT 1 FROM alias_history WHERE employee_id=NEW.employee_id AND alias=NEW.anonymous_name);END;`);
  if(!db.prepare("SELECT 1 FROM community_migrations WHERE name='bulletins-v2'").get()) {
    const insert=db.prepare('INSERT INTO announcements(title,body,pinned,created_at) VALUES(?,?,0,?)');
    insert.run('关于员工生活档案归集的通知','各部门可将工作间隙的见闻、手稿与影像送交生活记录。涉及收容信息的材料，请先核验所属权限。',new Date().toISOString());
    insert.run('公共区域广播与设备巡检通告','公共广播线路已完成例行巡检。发现异常回声、重复呼号或无人值守设备自行启动时，请立即联系设施值班人员。',new Date(Date.now()-86400000).toISOString());
    db.prepare("INSERT INTO community_migrations VALUES('bulletins-v2')").run();
  }
  const forumCategories=installForumCategories(db);
  const life=installLife({db,send,readBody,log});
  const audit=installAudit(db);
  const valid=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.trim().length<=n;
  const image=s=>{if(!s)return '';if(typeof s!=='string'||s.length>2200000||!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(s))throw new Error('图片须为不超过 1.5 MB 的 PNG、JPG 或 WEBP。');return s;};
  const tx=fn=>{db.exec('BEGIN IMMEDIATE');try{const r=fn();db.exec('COMMIT');return r;}catch(e){db.exec('ROLLBACK');throw e;}};
  const aliases=id=>db.prepare('SELECT alias FROM alias_history WHERE employee_id=? ORDER BY id').all(id).map(x=>x.alias);
  const revisions=(type,id)=>db.prepare('SELECT id,before_json AS before,after_json AS after,created_at AS createdAt FROM speech_revisions WHERE source_type=? AND source_id=? ORDER BY id').all(type,id).map(x=>({...x,before:JSON.parse(x.before),after:JSON.parse(x.after)}));
  const tables={thread:'forum_threads',reply:'forum_replies',comment:'posts',dossier:'dossier_comments',chat:'chat_messages',life:'life_records'};
  function speechRecords(url) {
    const sources=[['thread','forum_threads','title'],['reply','forum_replies',"''"],['comment','posts',"''"],['dossier','dossier_comments',"''"],['chat','chat_messages',"''"],['life','life_records','title']];
    const sql=sources.map(([type,table,title])=>`SELECT '${type}' AS sourceType,s.id AS sourceId,s.employee_id AS employeeId,s.body,${title==='title'?'s.title':title} AS title,s.created_at AS createdAt,s.deleted_at AS deletedAt,s.deleted_by AS deletedBy,${type==='life'?"''":'s.edited_at'} AS editedAt,e.username,e.display_name AS displayName,e.qq_number AS qqNumber,e.department,p.anonymous_name AS anonymousName,${['thread','reply'].includes(type)?forumPersonaNameSQL('s.persona_id'):"''"} AS personaName FROM ${table} s LEFT JOIN employees e ON e.id=s.employee_id LEFT JOIN profiles p ON p.employee_id=s.employee_id`).join(' UNION ALL ');
    const {from,to}=auditRange(url.searchParams),keyword=(url.searchParams.get('keyword')||'').slice(0,120),source=url.searchParams.get('sourceType')||'',employee=url.searchParams.get('employeeId')||'',before=Number(url.searchParams.get('before'))||Number.MAX_SAFE_INTEGER;
    if((from&&!/^\d{4}-\d{2}-\d{2}$/.test(from))||(to&&!/^\d{4}-\d{2}-\d{2}$/.test(to)))throw new Error('检索区间无效。');
    const rows=db.prepare(`SELECT * FROM (${sql}) WHERE (?='' OR sourceType=?) AND (?='' OR employeeId=?) AND (?='' OR date(createdAt,'+8 hours')>=?) AND (?='' OR date(createdAt,'+8 hours')<=?) AND (?='' OR body LIKE ? OR title LIKE ? OR username LIKE ? OR displayName LIKE ? OR qqNumber LIKE ? OR anonymousName LIKE ? OR personaName LIKE ?) AND sourceId<? ORDER BY createdAt DESC,sourceType,sourceId DESC LIMIT 50 OFFSET ?`).all(source,source,employee,employee,from,from,to,to,keyword,...Array(7).fill('%'+keyword+'%'),before,Math.min(1000000,Math.max(0,Math.floor(Number(url.searchParams.get('offset'))||0))));
    return rows.map(r=>({...r,aliases:aliases(r.employeeId),revisions:revisions(r.sourceType,r.sourceId)}));
  }
  function safeRule(data) {
    if(!valid(data.pattern,80)||typeof data.replacement!=='string'||data.replacement.length>160)throw new Error('请填写替换词，原词最多 80 字，替换内容最多 160 字。');
    if(data.isRegex) {
      // Restrict patterns to a finite sequence of literals/classes; no repetition or groups.
      // This prevents a display rule from creating catastrophic backtracking in every browser.
      if(/[()*+?{}|\\]/.test(data.pattern))throw new Error('正则仅支持文字、字符类、点号及首尾锚点。');
      try{new RegExp(data.pattern,'gu');}catch{throw new Error('正则表达式无效。');}
    }
    return [data.pattern,data.replacement,data.isRegex?1:0,data.enabled===false?0:1];
  }
  return {tickLife:life.sweep,async handle(req,res,url) {
    const path=url.pathname,method=req.method;
    const edit=path.match(/^\/api\/player\/forum\/(thread|reply)\/(\d+)$/);
    const adminDelete=path.match(/^\/api\/admin\/(?:forum\/(threads|replies)|(?:speech\/)?(posts|dossier_comments|chat_messages|life_records))\/(\d+)$/);
    const dossierEdit=path.match(/^\/api\/admin\/dossiers\/(\d+)$/);
    const review=path.match(/^\/api\/admin\/moderation\/life\/(\d+)$/);
    const categoryRoute=path.match(/^\/api\/admin\/forum\/categories(?:\/(\d+))?$/),threadCategory=path.match(/^\/api\/admin\/forum\/threads\/(\d+)\/category$/);
    const forumAdmin=path.match(/^\/api\/admin\/forum(?:\/(\d+))?$/);
    const handles=categoryRoute||threadCategory||(forumAdmin&&method==='GET')||/^\/api\/admin\/image-archive\/\d+$/.test(path)||path==='/api/terminology'||path.startsWith('/api/admin/terminology')||path==='/api/admin/speech-records'||path==='/api/admin/activity'||path==='/api/posts'||/^\/api\/player\/life(?:\/(?:\d+(?:\/like)?|catalog|notifications))?$/.test(path)||/^\/api\/admin\/life(?:\/(?:settings|tags(?:\/\d+)?))?$/.test(path)||(path==='/api/admin/moderation'&&method==='GET')||(edit&&method==='PUT')||(adminDelete&&method==='DELETE')||(dossierEdit&&method==='PUT')||review;
    if(!handles)return false;
    const user=path.startsWith('/api/admin/')?requireAdmin(req,res):requireEmployee(req,res);if(!user)return true;
    try {
      if(/^\/api\/admin\/image-archive\/\d+$/.test(path)){if(method!=='GET'){send(res,405,{error:'指令无效。'});return true;}audit.image(Number(path.split('/').at(-1)),res);return true;}
      if(categoryRoute){
        if(method==='GET'&&!categoryRoute[1])send(res,200,{items:forumCategories.list()});
        else if((method==='POST'&&!categoryRoute[1])||(method==='PUT'&&categoryRoute[1])){const d=await readBody(req,8192),result=forumCategories.save(Number(categoryRoute[1])||null,d);log(user.id,'forum.category',String(result.id),{name:d.name});send(res,method==='POST'?201:200,result);}
        else send(res,405,{error:'指令无效。'});
        return true;
      }
      if(threadCategory){
        if(method!=='PUT'){send(res,405,{error:'指令无效。'});return true;}
        const d=await readBody(req,8192),categoryId=forumCategories.resolve(d.categoryId);
        if(!db.prepare("UPDATE forum_threads SET category_id=? WHERE id=? AND deleted_at=''").run(categoryId,threadCategory[1]).changes)throw Error('主题不存在。');
        log(user.id,'forum.thread.category',threadCategory[1],{categoryId});send(res,200,{ok:true,categoryId});return true;
      }
      if(forumAdmin&&method==='GET'){
        const tid=Number(forumAdmin[1]),before=Number(url.searchParams.get('before'))||Number.MAX_SAFE_INTEGER;
        if(tid){
          const thread=db.prepare("SELECT id,title FROM forum_threads WHERE id=? AND deleted_at=''").get(tid);if(!thread)throw Error('主题不存在。');
          const rows=db.prepare(`SELECT r.id,r.body,r.status,r.moderation,r.created_at AS createdAt,e.display_name AS operatorName,COALESCE(${forumPersonaNameSQL('r.persona_id')},r.anonymous_name) AS authorName FROM forum_replies r LEFT JOIN employees e ON e.id=r.employee_id WHERE r.thread_id=? AND r.deleted_at='' AND r.id>? ORDER BY r.id LIMIT 21`).all(tid,Math.max(0,Number(url.searchParams.get('after'))||0));
          send(res,200,{thread,items:rows.slice(0,20),next:rows.length>20?rows[19].id:null});
        }else{
          const keyword=(url.searchParams.get('keyword')||'').slice(0,120);
          const rows=db.prepare(`SELECT f.id,f.title,f.category_id AS categoryId,(SELECT name FROM forum_categories WHERE id=f.category_id) AS categoryName,substr(f.body,1,180) AS excerpt,f.status,f.moderation,f.created_at AS createdAt,e.display_name AS operatorName,COALESCE(${forumPersonaNameSQL('f.persona_id')},f.anonymous_name) AS authorName,(SELECT COUNT(*) FROM forum_replies WHERE thread_id=f.id AND deleted_at='') AS replyCount FROM forum_threads f LEFT JOIN employees e ON e.id=f.employee_id WHERE f.deleted_at='' AND f.id<? AND (?='' OR f.title LIKE ? OR f.body LIKE ?) ORDER BY f.id DESC LIMIT 21`).all(before,keyword,'%'+keyword+'%','%'+keyword+'%');
          send(res,200,{items:rows.slice(0,20),next:rows.length>20?rows[19].id:null});
        }return true;
      }
      if(path==='/api/terminology'&&method==='GET'){send(res,200,{items:db.prepare('SELECT id,pattern,replacement,is_regex AS isRegex FROM terminology_rules WHERE enabled=1 ORDER BY id').all()});return true;}
      if(path.startsWith('/api/admin/terminology')) {
        const rid=Number(path.split('/')[4]);
        if(method==='GET')send(res,200,{items:db.prepare('SELECT id,pattern,replacement,is_regex AS isRegex,enabled FROM terminology_rules ORDER BY id').all()});
        else if(method==='POST'||method==='PUT') {const d=await readBody(req),values=safeRule(d);if(method==='PUT'){if(!db.prepare('UPDATE terminology_rules SET pattern=?,replacement=?,is_regex=?,enabled=? WHERE id=?').run(...values,rid).changes)throw new Error('词条不存在。');}else db.prepare('INSERT INTO terminology_rules(pattern,replacement,is_regex,enabled) VALUES(?,?,?,?)').run(...values);log(user.id,'terminology',String(rid||''),{pattern:d.pattern});send(res,200,{ok:true});}
        else if(method==='DELETE'){db.prepare('DELETE FROM terminology_rules WHERE id=?').run(rid);log(user.id,'terminology.delete',String(rid));send(res,200,{ok:true});}else send(res,405,{error:'指令无效。'});return true;
      }
      if(path==='/api/admin/speech-records'&&method==='GET'){send(res,200,{items:speechRecords(url)});return true;}
      if(path==='/api/admin/activity'&&method==='GET'){send(res,200,audit.query(url));return true;}
      if(path==='/api/posts') {
        if(method==='GET'){send(res,200,{items:db.prepare("SELECT s.id,s.body,s.created_at AS createdAt,e.display_name AS displayName,e.department,e.position_title AS positionTitle,e.id AS avatarId,p.avatar_url AS avatarData,p.avatar_preset AS avatarPreset FROM posts s JOIN employees e ON e.id=s.employee_id LEFT JOIN profiles p ON p.employee_id=e.id WHERE announcement_id=? AND status='published' AND deleted_at='' ORDER BY julianday(s.created_at) ASC,s.id ASC").all(Number(url.searchParams.get('announcementId'))).map(({avatarId,avatarData,avatarPreset,...item})=>({...item,avatarUrl:identityAvatar(db,avatarId,'real',64)}))});return true;}
        if(method==='POST'){const d=await readBody(req);if(!db.prepare('SELECT id FROM announcements WHERE id=?').get(Number(d.announcementId))||!valid(d.body,2000))throw new Error('请选择有效通告并填写留言。');const r=db.prepare('INSERT INTO posts(announcement_id,employee_id,anonymous_name,body) VALUES(?,?,?,?)').run(Number(d.announcementId),user.id,user.displayName,d.body.trim());send(res,201,{id:Number(r.lastInsertRowid)});return true;}
      }
      if(edit&&method==='PUT') {
        const table=tables[edit[1]],row=db.prepare(`SELECT * FROM ${table} WHERE id=? AND employee_id=? AND deleted_at=''`).get(edit[2],user.id);
        if(!row){send(res,404,{error:'发言不存在或不属于当前员工。'});return true;}
        const d=await readBody(req,2500000);if(!valid(d.body,3000)||(edit[1]==='thread'&&!valid(d.title,120)))throw new Error('请填写有效标题和正文。');
        const categoryId=edit[1]==='thread'?forumCategories.resolve(d.categoryId,row.category_id):null;
        const retained=d.mentions===undefined&&d.body.trim()===row.body?db.prepare('SELECT start_pos AS start,end_pos AS end,target_key AS key FROM forum_mention_spans WHERE source_kind=? AND source_id=? ORDER BY start_pos').all(edit[1],row.id):d.mentions;
        const mentions=forumMentions.prepare(d.body.trim(),retained);
        const img=d.imageData===undefined?row.image_data:image(d.imageData),needsReview=!!img,identityMode=d.identityMode??row.identity_mode??'anonymous';if(!['anonymous','real'].includes(identityMode))throw new Error('请选择发言身份。');
        tx(()=>{db.prepare('INSERT INTO speech_revisions(source_type,source_id,employee_id,before_json,after_json) VALUES(?,?,?,?,?)').run(edit[1],row.id,user.id,JSON.stringify({title:row.title,body:row.body,imageData:row.image_data,identityMode:row.identity_mode,...(edit[1]==='thread'?{categoryId:row.category_id}:{})}),JSON.stringify({title:d.title,body:d.body.trim(),imageData:img,identityMode,...(edit[1]==='thread'?{categoryId}:{})}));
          if(edit[1]==='thread')db.prepare("UPDATE forum_threads SET title=?,body=?,image_data=?,status=?,moderation=?,category_id=?,edited_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").run(d.title.trim(),d.body.trim(),img,needsReview?'hidden':'published',needsReview?'pending':'approved',categoryId,row.id);
          else db.prepare("UPDATE forum_replies SET body=?,image_data=?,status=?,moderation=?,edited_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").run(d.body.trim(),img,needsReview?'hidden':'published',needsReview?'pending':'approved',row.id);
          db.prepare('UPDATE '+table+' SET identity_mode=? WHERE id=?').run(identityMode,row.id);forumMentions.save(edit[1],row.id,edit[1]==='thread'?row.id:row.thread_id,mentions);log(user.id,'speech.edit',edit[1]+'/'+row.id);});send(res,200,{ok:true,pending:needsReview});return true;
      }
      if(adminDelete&&method==='DELETE') {
        const table=({threads:'forum_threads',replies:'forum_replies'})[adminDelete[1]]||adminDelete[2],rid=Number(adminDelete[3]);
        tx(()=>{const old=db.prepare(`SELECT * FROM ${table} WHERE id=? AND deleted_at=''`).get(rid);if(!old)throw new Error('记录不存在或已移除。');
          db.prepare(`UPDATE ${table} SET deleted_at=strftime('%Y-%m-%dT%H:%M:%fZ','now'),deleted_by=?${['forum_threads','forum_replies','posts'].includes(table)?",status='hidden'":''} WHERE id=?`).run(user.id,rid);
          log(user.id,'moderator.delete',table+'/'+rid,{record:old,moderatorName:user.displayName});});send(res,200,{ok:true});return true;
      }
      if(dossierEdit&&method==='PUT') {
        const d=await readBody(req,2500000),previous=db.prepare('SELECT * FROM dossiers WHERE id=?').get(dossierEdit[1]);if(!previous)throw Error('档案不存在。');const content=normalizeDossierContent(d,previous);d.code=normalizeDossierCode(d,previous);const image=d.imageData===undefined?undefined:await normalizeDossierImage(d.imageData);if(!valid(d.code,80)||!valid(d.title,150)||!valid(d.summary,12000))throw new Error('请填写编号、名称和档案正文。');
        if(d.playerVisible!==undefined&&typeof d.playerVisible!=='boolean')throw Error('展示设置无效。');
        if(d.playerVisible!==undefined&&!(previous.player_visible===0&&d.playerVisible===true)&&db.prepare('SELECT identity_kind FROM employees WHERE id=?').get(previous.employee_id)?.identity_kind!=='player_containment')throw Error('此设置仅适用于玩家收容物。');
        if(previous.employee_id&&d.title.trim().length>80)throw Error('关联账号的收容物名称最多 80 字。');
        if(!db.prepare('UPDATE dossiers SET code=?,title=?,department=?,status=?,summary=?,image_data=COALESCE(?,image_data),classification=?,procedures=?,sections_json=?,abstract=?,player_visible=? WHERE id=?').run(d.code.trim(),d.title.trim(),String(d.department||'').slice(0,80),String(d.status||'观察中').slice(0,80),d.summary.trim(),image??null,content.classification,content.procedures,content.sectionsJSON,content.abstract,d.playerVisible===undefined?previous.player_visible:Number(d.playerVisible),dossierEdit[1]).changes)throw new Error('档案不存在。');send(res,200,{ok:true});return true;
      }
      if(await life.handle(req,res,url,user))return true;
      if(path==='/api/admin/moderation'&&method==='GET') {
        const items=db.prepare(`SELECT 'thread' AS kind,f.id,f.title,f.body,f.image_data AS imageData,f.employee_id AS employeeId,e.username,e.display_name AS displayName,f.created_at AS createdAt FROM forum_threads f JOIN employees e ON e.id=f.employee_id WHERE f.moderation='pending' AND f.deleted_at=''
          UNION ALL SELECT 'reply',r.id,t.title,r.body,r.image_data,r.employee_id,e.username,e.display_name,r.created_at FROM forum_replies r JOIN forum_threads t ON t.id=r.thread_id JOIN employees e ON e.id=r.employee_id WHERE r.moderation='pending' AND r.deleted_at='' AND t.deleted_at=''
          UNION ALL SELECT 'life',l.id,l.title,l.body,l.image_data,l.employee_id,e.username,e.display_name,l.created_at FROM life_records l JOIN employees e ON e.id=l.employee_id WHERE l.moderation='pending' AND l.deleted_at='' ORDER BY createdAt`).all().map(row=>({...row,archiveId:db.prepare('SELECT id FROM image_upload_archive WHERE source_type=? AND source_id=? ORDER BY id DESC LIMIT 1').get(row.kind,row.id)?.id,sourceBoard:row.kind==='life'?'生活记录':'匿名聊天论坛',imageData:mediaReference(row.kind,row.id,row.imageData)}));send(res,200,{items});return true;
      }
      if(review&&method==='POST') {
        const d=await readBody(req);if(!['approve','reject'].includes(d.action))throw new Error('审核指令无效。');
        tx(()=>{checkImageVersion(db,'life',Number(review[1]),d.archiveId);if(!db.prepare("UPDATE life_records SET moderation=? WHERE id=? AND moderation='pending' AND deleted_at=''").run(d.action==='approve'?'approved':'rejected',review[1]).changes)throw new Error('材料已核验或已移除。');recordImageReview(db,'life',Number(review[1]),user,d.action);});log(user.id,'moderation','life/'+review[1],{decision:d.action});send(res,200,{ok:true});return true;
      }
      send(res,405,{error:'指令无效。'});return true;
    }catch(e){send(res,400,{error:e.message});return true;}
  }};
}
