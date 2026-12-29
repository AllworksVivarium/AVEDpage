import {installEmployeeIdentityCodes} from './server-employee-identity-code.mjs';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import lifeContent from './public/life-content.js';
import {mediaReference} from './server-media.mjs';
import {installPersonnelSocial} from './server-personnel-social.mjs';

const fail=(message,status=400)=>Object.assign(new Error(message),{status});
const text=(value,max)=>{if(typeof value!=='string'||value.length>max)throw fail('资料内容无效。');return value;};
const choice=(value,values)=>{if(!values.includes(value))throw fail('资料内容无效。');return value;};
const key=value=>typeof value==='string'&&/^[a-z][a-z0-9_-]{0,63}$/.test(value);
export function normalizeSpace(data){
 if(!data||typeof data!=='object'||Array.isArray(data))throw fail('资料内容无效。');
 if(!Array.isArray(data.modules)||data.modules.length>24)throw fail('资料内容无效。');
 const ids=new Set();
 const modules=data.modules.map(m=>{
  if(!m||!key(m.id)||ids.has(m.id))throw fail('资料内容无效。');ids.add(m.id);
  if(m.image&&!key(m.image))throw fail('资料内容无效。');
  if(typeof m.indent!=='boolean')throw fail('资料内容无效。');
  return {id:m.id,title:text(m.title,80),body:text(m.body,12000),image:m.image||'',columns:choice(m.columns,[1,2]),indent:m.indent,font:choice(m.font,['ui','heading','code']),size:choice(m.size,[13,14,16,18])};
 });
 const works=data.works??{mode:'all',ids:[]};
 if(!works||typeof works!=='object'||Array.isArray(works)||!Array.isArray(works.ids)||works.ids.length>120||works.ids.some(id=>!Number.isSafeInteger(id)||id<1)||new Set(works.ids).size!==works.ids.length)throw fail('资料内容无效。');
 if(data.decoration!==undefined&&typeof data.decoration!=='boolean')throw fail('资料内容无效。');
 const result={...(data.decoration===undefined?{}:{decoration:data.decoration}),message:text(data.message,500),texture:choice(data.texture,['plain','grid','paper']),modules,works:{mode:choice(works.mode,['all','selected','none']),ids:[...works.ids]}};
 if(JSON.stringify(result).length>160000)throw fail('资料内容无效。');
 return result;
}
export const emptySpace=()=>({message:'',texture:'plain',modules:[],works:{mode:'all',ids:[]}});
export function spaceImageKeys(doc){return new Set(['portrait','card','standing',...doc.modules.map(m=>m.image).filter(Boolean)]);}
async function imageBytes(value,slot){
 const match=typeof value==='string'&&value.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/);
 if(!match||value.length>2200000)throw fail('请选择 1.5 MB 以内的 PNG、JPG 或 WEBP 图片。');
 try{
  const input=Buffer.from(match[2],'base64');if(input.length>1500000)throw Error();
  const pipeline=sharp(input,{limitInputPixels:32000000}).rotate(),meta=await pipeline.metadata();if(meta.pages>1)throw Error();
  const bytes=await pipeline.resize(slot==='portrait'?{width:512,height:512,fit:'cover'}:slot==='card'?{width:1600,height:900,fit:'contain',background:'#e9e6da'}:{width:1600,height:24000,fit:'inside',withoutEnlargement:true}).webp({quality:88}).toBuffer();
  if(bytes.length>1500000)throw Error();return bytes;
 }catch{throw fail('无法读取图片，请选择有效的 PNG、JPG 或 WEBP 文件。');}
}

export function installPersonnelSpaces({db,send,readBody,requireEmployee,requireAdmin}){
 if(!db.prepare('PRAGMA table_info(employees)').all().some(c=>c.name==='profile_visible'))db.exec('ALTER TABLE employees ADD COLUMN profile_visible INTEGER NOT NULL DEFAULT 1');
 db.exec(`CREATE TABLE IF NOT EXISTS personnel_spaces(employee_id INTEGER PRIMARY KEY REFERENCES employees(id) ON DELETE CASCADE,document_json TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 1,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
 CREATE TABLE IF NOT EXISTS personnel_space_images(employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,slot TEXT NOT NULL,image BLOB NOT NULL,version TEXT NOT NULL,PRIMARY KEY(employee_id,slot));
 CREATE INDEX IF NOT EXISTS life_records_employee_public ON life_records(employee_id,moderation,deleted_at,id);`);
 const identityCode=installEmployeeIdentityCodes(db);
 const employee=db.prepare('SELECT e.id,e.display_name AS name,e.department,e.position_title AS positionTitle,e.profile_visible AS visible,p.bio FROM employees e LEFT JOIN profiles p ON p.employee_id=e.id WHERE e.id=?');
 const read=db.prepare('SELECT document_json,revision FROM personnel_spaces WHERE employee_id=?');
 const social=installPersonnelSocial({db,send,readBody,allowed});
 function allowed(id,admin=false){const person=employee.get(id);if(!person)throw fail('员工档案不存在。',404);if(!person.visible&&!admin)throw fail('您的权限不足',403);return person;}
 function view(id,actor,admin=false,compact=false){
  const person=allowed(id,admin),row=read.get(id),document=row?{...emptySpace(),...JSON.parse(row.document_json)}:emptySpace();
  const images={};for(const image of db.prepare('SELECT slot,version FROM personnel_space_images WHERE employee_id=?').all(id))images[image.slot]=`/api/${admin?'admin/':''}personnel-spaces/${id}/images/${image.slot}?v=${image.version}`;
  return {employee:{id:person.id,passCode:identityCode(person.id),name:person.name,department:person.department,positionTitle:person.positionTitle,bio:person.bio||''},document:compact?{message:document.message}:document,images:compact?{portrait:images.portrait||''}:images,revision:row?.revision||0,visible:!!person.visible,canEdit:admin||actor.id===id};
 }
 return {async handle(req,res,url){
  if(url.pathname==='/api/personnel-spaces/status'&&req.method==='GET'){const actor=requireEmployee(req,res);if(!actor)return true;const person=employee.get(actor.id),slots=new Set(db.prepare("SELECT slot FROM personnel_space_images WHERE employee_id=? AND slot IN ('portrait','card')").all(actor.id).map(r=>r.slot));send(res,200,{required:!!person?.visible,complete:slots.has('portrait')&&slots.has('card'),portrait:slots.has('portrait'),card:slots.has('card')});return true;}

  const match=url.pathname.match(/^\/api\/(admin\/)?personnel-spaces\/(\d+)(?:\/(summary|works|social|impressions(?:\/\d+)?(?:\/vote)?|messages(?:\/\d+)?|images\/([a-z][a-z0-9_-]{0,63})))?$/);
  if(!match)return false;
  const admin=!!match[1],actor=(admin?requireAdmin:requireEmployee)(req,res);if(!actor)return true;
  const id=Number(match[2]),action=match[3]||'';
  try{
   allowed(id,admin);
   if(await social.handle(req,res,url,{id,actor,admin,action}))return true;
   if(action.startsWith('images/')&&['GET','HEAD'].includes(req.method)){
    const row=db.prepare('SELECT image,version FROM personnel_space_images WHERE employee_id=? AND slot=?').get(id,match[4]);if(!row)throw fail('影像不存在。',404);
    const headers={'Content-Type':'image/webp','Cache-Control':'private, no-cache','Vary':'Cookie','X-Content-Type-Options':'nosniff','ETag':'"'+row.version+'"'};
    if(req.headers['if-none-match']===headers.ETag){res.writeHead(304,headers);res.end();return true;}
    res.writeHead(200,{...headers,'Content-Length':row.image.length});res.end(req.method==='HEAD'?undefined:row.image);return true;
   }
   if(action==='works'&&req.method==='GET'){
    const catalog=url.searchParams.get('catalog')==='1';
    if(catalog&&!admin&&actor.id!==id)throw fail('您的权限不足',403);
    const preferences=view(id,actor,admin).document.works;
    if(!catalog&&(preferences.mode==='none'||preferences.mode==='selected'&&!preferences.ids.length)){send(res,200,{items:[],next:null});return true;}
    const before=Math.max(0,Number(url.searchParams.get('before'))||Number.MAX_SAFE_INTEGER);
    const ids=!catalog&&preferences.mode==='selected'?preferences.ids:[],filter=ids.length?' AND id IN ('+ids.map(()=>'?').join(',')+')':'';
    const columns=catalog?'id,title':"id,title,body,kind,content_json,template,paper_tone AS paperTone,presentation,image_data,created_at AS createdAt";
    const rows=db.prepare("SELECT "+columns+" FROM life_records WHERE employee_id=? AND moderation='approved' AND deleted_at='' AND id<?"+filter+" ORDER BY id DESC LIMIT 13").all(id,before,...ids),page=rows.slice(0,12);
    const items=catalog?page:page.map(({content_json,image_data,...r})=>({...r,content:lifeContent.normalize(content_json?JSON.parse(content_json):undefined,r.body),imageData:mediaReference('life',r.id,image_data)}));
    send(res,200,{items,next:rows.length>12?page.at(-1).id:null});return true;
   }
   if(req.method==='GET'&&(!action||action==='summary')){send(res,200,view(id,actor,admin,action==='summary'));return true;}
   if(req.method!=='PUT'||action){send(res,405,{error:'指令无效。'});return true;}
   if(!admin&&actor.id!==id)throw fail('您的权限不足',403);
   const data=await readBody(req,12500000);
   const document=normalizeSpace(data.document),keys=spaceImageKeys(document),changes=data.images||{};
   if(!changes||typeof changes!=='object'||Array.isArray(changes)||Object.keys(changes).length>16||keys.size>16)throw fail('资料内容无效。');
   if(!Number.isSafeInteger(data.revision)||data.revision<0)throw fail('资料内容无效。');
   const prepared=new Map();for(const [slot,value] of Object.entries(changes)){
    if(!key(slot)||!keys.has(slot))throw fail('资料内容无效。');prepared.set(slot,value===''?null:await imageBytes(value,slot));
   }
   // Recheck after asynchronous image conversion; a concurrent save or visibility change wins.
   db.exec('BEGIN IMMEDIATE');
   try{
    allowed(id,admin);const previous=read.get(id);
    if((previous?.revision||0)!==data.revision)throw fail('资料已在其他页面修改，请重新打开后编辑。',409);
    if(document.works.ids.some(workId=>!db.prepare('SELECT 1 FROM life_records WHERE id=? AND employee_id=?').get(workId,id)))throw fail('资料内容无效。');
    const existing=new Map(db.prepare('SELECT slot,length(image) AS bytes FROM personnel_space_images WHERE employee_id=?').all(id).filter(r=>keys.has(r.slot)).map(r=>[r.slot,r.bytes]));
    for(const [slot,bytes] of prepared){if(bytes)existing.set(slot,bytes.length);else existing.delete(slot);}
    if([...existing.values()].reduce((a,b)=>a+b,0)>8000000)throw fail('图片不能超过 8 MB。');
    for(const slot of keys)if(!existing.has(slot)&&!['portrait','card','standing'].includes(slot))throw fail('影像不存在。');
    for(const row of db.prepare('SELECT slot FROM personnel_space_images WHERE employee_id=?').all(id))if(!keys.has(row.slot))db.prepare('DELETE FROM personnel_space_images WHERE employee_id=? AND slot=?').run(id,row.slot);
    for(const [slot,bytes] of prepared){
     if(bytes)db.prepare('INSERT INTO personnel_space_images VALUES(?,?,?,?) ON CONFLICT(employee_id,slot) DO UPDATE SET image=excluded.image,version=excluded.version').run(id,slot,bytes,createHash('sha256').update(bytes).digest('hex').slice(0,20));
     else db.prepare('DELETE FROM personnel_space_images WHERE employee_id=? AND slot=?').run(id,slot);
    }
    db.prepare("INSERT INTO personnel_spaces(employee_id,document_json,revision) VALUES(?,?,1) ON CONFLICT(employee_id) DO UPDATE SET document_json=excluded.document_json,revision=revision+1,updated_at=CURRENT_TIMESTAMP").run(id,JSON.stringify(document));
    db.exec('COMMIT');
   }catch(error){db.exec('ROLLBACK');throw error;}
   send(res,200,view(id,actor,admin));
  }catch(error){if(error.status)send(res,error.status,{error:error.message});else throw error;}
  return true;
 }};
}
