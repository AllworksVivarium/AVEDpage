import dialogue from './public/bar-dialogue.js';
import {randomUUID} from 'node:crypto';

function mergeDialoguePool(db,migration,source,target,legacyExtra){
 db.exec('CREATE TABLE IF NOT EXISTS bar_dialogue_migrations(id TEXT PRIMARY KEY)');
 db.exec('SAVEPOINT merge_dialogue_pool');
 try{
  if(!db.prepare('SELECT 1 FROM bar_dialogue_migrations WHERE id=?').get(migration)){
   const read=id=>db.prepare('SELECT lines_json,revision FROM bar_dialogue_pools WHERE pool_id=?').get(id);
   const from=read(source),to=read(target),defaults=dialogue.catalog.find(pool=>pool.id===target).lines;
   if(from||to){
    const base=to?JSON.parse(to.lines_json):defaults.slice(0,-legacyExtra.length);
    const extra=from?JSON.parse(from.lines_json):legacyExtra.map((text,index)=>({id:'default-'+index,text}));
    const ids=new Set(base.map(line=>line.id));
    const merged=[...base,...extra.map(line=>{
     let id=line.id.startsWith('default-')?'default-'+(defaults.length-legacyExtra.length+Number(line.id.slice(8))):line.id;
     if(ids.has(id))id='custom-'+randomUUID();ids.add(id);return {id,text:line.text};
    })];
    db.prepare('INSERT INTO bar_dialogue_pools VALUES(?,?,?) ON CONFLICT(pool_id) DO UPDATE SET lines_json=excluded.lines_json,revision=excluded.revision').run(target,JSON.stringify(merged),(to?.revision??0)+1);
   }
   // Preserve an explicitly chosen target mode; otherwise inherit the old extra pool's mode.
   const mode=db.prepare('SELECT probability,revision,enabled FROM bar_dialogue_triggers WHERE pool_id=?').get(source);
   if(mode&&!db.prepare('SELECT 1 FROM bar_dialogue_triggers WHERE pool_id=?').get(target))db.prepare('INSERT INTO bar_dialogue_triggers(pool_id,probability,revision,enabled) VALUES(?,?,?,?)').run(target,mode.probability,mode.revision+1,mode.enabled??1);
   db.prepare('DELETE FROM bar_dialogue_pools WHERE pool_id=?').run(source);
   db.prepare('DELETE FROM bar_dialogue_triggers WHERE pool_id=?').run(source);
   db.prepare('INSERT INTO bar_dialogue_migrations VALUES(?)').run(migration);
  }
  db.exec('RELEASE merge_dialogue_pool');
 }catch(error){db.exec('ROLLBACK TO merge_dialogue_pool; RELEASE merge_dialogue_pool');throw error;}
}

const labels={
 musicPreference:'追加：偏好乐曲互动（顾客有偏好单曲时加入闲聊候选）',
 firstAppearance:'本次停留首次看到OnE',ears:'触碰耳朵',body:'触碰身体',bodyFour:'十秒内第五至十次触碰身体',bodySix:'十秒内第十一至十二次触碰身体',
 pollutionGreetings:'员工开启污染模式时进门（红字）',smallTalk:'定时闲聊',activeTalk:'玩家主动搭话',usualGreetings:'有常喝饮品时进门',nightContainmentGreetings:'收容身份在夜班进门（红字）',albumTalk:'播放 Analog Ambience 时闲聊',containmentUsualGreetings:'收容身份且有常喝饮品时进门（红字）',
 water:'购买矿泉水',repeatWater:'连续再次购买矿泉水',same:'连续购买同一饮品',rapidOrder:'上一杯一口未喝，五分钟内再次点单',rapidOrder20:'上次点单后二十秒内再次点单',threeFinished:'五分钟内喝完第三杯',soft:'购买对应软饮料',energy:'购买能量饮料',milk:'购买原味牛奶',coffee:'购买咖啡',cup:'没有饮品时选择杯子',containmentCup:'收容身份，没有饮品时选择杯子（红字）',finished:'喝完自己购买的当前饮品',containmentFinished:'收容身份喝完饮品（红字）',song:'点歌成功',containmentSong:'收容身份点歌（红字）',touchFirst:'进入酒吧后累计八次以内触碰',touchRepeat:'进入酒吧后累计超过八次触碰',touchMany:'进入酒吧后累计触碰超过八次，且十秒内触碰超过八次（离开后收到通报）',regular:'购买常喝饮品',containmentRegular:'收容身份购买常喝饮品（红字）',containmentGreetings:'收容身份进门（红字）',head:'触碰头部',arms:'触碰胳膊',rankFirst:'饮酒后超过原榜首，成为酒量榜第一',songNocturne:'点播 Nocturne for Dramoir',songAnalog:'点播 Analog Ambience',finishedAlcohol:'喝完自己购买的酒精饮品',containmentPurchase:'收容身份购买饮品（红字）',containmentRegularNamed:'收容身份购买常喝饮品，填入真名（红字）',containmentTalk:'场上有收容身份时闲聊（红字）',rapidOrderOverEight:'五分钟内成功点单超过八杯',purchase:'购买一般饮品',purchaseAlcohol:'购买酒精饮品',purchaseCocktail:'购买鸡尾酒',newDrink:'首次点单至少两天后，且近三天未点该饮品',work:'购买咖啡或能量果冻',milkNight:'22:00–03:59 购买原味牛奶',three:'五分钟内喝完第三杯',five:'五分钟内喝完第五杯，且不全是矿泉水',bottledBeer:'直接对瓶喝瓶装啤酒或烈酒，概率触发',ten:'五分钟内喝完第十杯，且不全是矿泉水',repeatNone:'五分钟内喝完第十一杯起，且场上没有其她客人',repeatRival:'五分钟内喝完第十一杯起，且场上有酒量榜前三客人',headRepeat:'十秒内第二至四次触碰头部的额外候选',headFour:'十秒内第五至十次触碰头部',headSix:'十秒内第十一至十二次触碰头部',armsFour:'十秒内第五至十次触碰胳膊',armsSix:'十秒内第十一至十二次触碰胳膊',paidTouch:'首次收费之后的成功收费触碰',firstPaidTouch:'第十三次触碰，首次成功收费'
};
function label(item){
 if(item.npc==='duyi'&&item.scope==='server'){
  const part={head:'头部',arms:'胳膊',body:'身体'},match=/^(head|arms|body)(Repeat|Four|Six)?$/.exec(item.key);
  if(match){const stage={base:'基础池：十秒内合计第1～4次',Repeat:'追加：十秒内合计第2～4次',Four:'十秒内合计第5～10次',Six:'收费前提醒：共用第11～12次'};return part[match[1]]+'｜'+stage[match[2]||'base'];}
  if(item.key==='firstPaidTouch')return '所有部位共用｜首次成功收费（第13次）';
  if(item.key==='paidTouch')return '所有部位共用｜后续成功收费';
 }
 if(item.key.startsWith('greetings.')){const slot=dialogue.defaults.client[item.npc].greetings.find(slot=>slot.from===Number(item.key.split('.')[1]));return `基础池：进门问候 ${String(slot.from).padStart(2,'0')}:00–${String(slot.to-1).padStart(2,'0')}:59`;}
 if(item.key.startsWith('conditional.'))return '追加：定时闲聊，'+dialogue.conditions[item.key.split('.')[1]]+(item.key.endsWith('.red')?'（红字）':'');
 if(item.scope==='kept')return {direct:'进门：收到指定留酒',real:'进门：收到实名指定留酒',anonymous:'进门：收到匿名指定留酒',public:'进门：收到给下一位客人的留酒'}[item.key];
 if(item.scope==='water')return {first:'基础池：连续购买矿泉水第1～10瓶',secondToTenth:'追加：连续购买矿泉水第2～10瓶',afterTenth:'替换基础池：连续购买矿泉水第11瓶起',count:'追加：连续购买矿泉水第2瓶起的报数'}[item.key];
 const base=labels[item.key];
 if(item.key==='smallTalk')return '基础池：定时闲聊';
 if(item.key==='activeTalk')return '基础池：主动搭话（保留原有加权）';
 if(item.key==='containmentFinished'&&item.npc==='waer')return '追加：'+base;
 if(item.key==='repeatWater')return '追加：'+base;
 if(item.key==='containmentSong')return (item.npc==='afulei'?'追加：':'替换基础池：')+base;
 if(item.key==='regular'&&item.npc!=='duyi')return '基础池：'+base;
 if(item.key==='containmentRegular'&&item.npc!=='duyi')return '替换员工池：'+base;
 if(item.key==='bottledBeer')return '替换本次饮用反馈（概率）：'+base;
 if(['songNocturne','songAnalog'].includes(item.key))return '追加：'+base;
 if(item.key==='rapidOrder'&&item.npc!=='duyi')return '追加：'+base;
 if(item.key==='headRepeat')return '追加：'+base;
 if(item.key==='albumTalk'||item.key==='containmentTalk'||item.key==='repeatNone'||item.key==='repeatRival')return '追加：'+base;
 if(item.key==='nightContainmentGreetings'||item.key==='usualGreetings'||item.key==='containmentUsualGreetings')return '追加：'+base;
 if(item.scope==='server'&&['same','rapidOrder20','energy','containmentRegularNamed','containmentPurchase'].includes(item.key))return '追加：'+base;
 if(item.npc==='duyi'&&item.scope==='server'&&['purchaseAlcohol','purchaseCocktail','newDrink','work','milkNight','soft','milk'].includes(item.key))return '追加：'+base;
 if(item.npc==='duyi'&&item.scope==='server'&&['three','five','ten','rapidOrder','regular','containmentRegular'].includes(item.key))return '替换基础池：'+base;
 if(item.key==='pollutionGreetings'||item.key==='threeFinished'||item.key==='rapidOrderOverEight'||item.key==='rankFirst')return '替换基础池：'+base;
 if(item.key==='containmentGreetings')return (item.npc==='jiang-zhengyi'?'替换基础池：':'追加（保留加权）：')+base;
 if(item.key==='finishedAlcohol'||item.key==='containmentFinished')return (item.npc==='afulei'?'追加：':'替换基础池：')+base;
 if(['purchase','finished','song','water','head','arms','body'].includes(item.key))return '基础池：'+base;
 return base;
}
export function installBarDialogue({db,send,readBody,requireAdmin,onChange=()=>{}}){
 db.exec('CREATE TABLE IF NOT EXISTS bar_dialogue_pools(pool_id TEXT PRIMARY KEY,lines_json TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 1)');
 db.exec('CREATE TABLE IF NOT EXISTS bar_dialogue_triggers(pool_id TEXT PRIMARY KEY,probability REAL NOT NULL,revision INTEGER NOT NULL)');
 if(!db.prepare('PRAGMA table_info(bar_dialogue_triggers)').all().some(column=>column.name==='enabled'))db.exec('ALTER TABLE bar_dialogue_triggers ADD COLUMN enabled INTEGER NOT NULL DEFAULT 1');
 mergeDialoguePool(db,'merge-duyi-water-extra-v1','duyi/server/waterExtra','duyi/water/first',dialogue.legacyWaterExtra);
 mergeDialoguePool(db,'merge-duyi-coaster-talk-v1','duyi/client/coasterTalk','duyi/client/smallTalk',dialogue.legacyCoasterTalk);
 let saved=Object.fromEntries(db.prepare('SELECT pool_id,lines_json,revision FROM bar_dialogue_pools').all().map(row=>[row.pool_id,{lines:JSON.parse(row.lines_json),revision:row.revision}]));
 let triggers=Object.fromEntries(db.prepare('SELECT pool_id,probability,revision FROM bar_dialogue_triggers').all().map(row=>[row.pool_id,row]));
 const allowed=new Map(dialogue.catalog.map(item=>[item.id,item]));
 const overrides=()=>Object.fromEntries(Object.entries(saved).filter(([id])=>allowed.has(id)).map(([id,row])=>[id,row.lines]));
 const settings=()=>Object.fromEntries(Object.entries(triggers).map(([id,row])=>[id,{probability:row.probability,enabled:row.enabled!==0}]));
 const trigger=id=>({probability:triggers[id]?.probability??dialogue.triggerDefault(id),revision:triggers[id]?.revision??0,enabled:triggers[id]?.enabled!==0});
 const catalog=()=>({placeholders:dialogue.placeholders,bartenders:Object.entries(dialogue.names).map(([id,name])=>({id,name})),pools:dialogue.catalog.map(item=>{
  const composition=dialogue.poolRelation({...item,label:label(item)});
  let condition=(labels[item.key]||label(item)).replace(/^(基础池|追加|替换基础池|替换员工池)[：:]\s*/,'');
  if(item.npc==='duyi'&&item.scope==='server'){
   const part=/^(head|arms|body)(Repeat|Four|Six)?$/.exec(item.key);
   if(part){const name={head:'头部',arms:'胳膊',body:'身体'}[part[1]],stage={base:'未进入收费提醒，十秒内所有部位合计第1～4次',Repeat:'未进入收费提醒，十秒内所有部位合计第2～4次',Four:'未进入收费提醒，十秒内所有部位合计第5～10次',Six:'所有部位共用的收费前提醒，第11～12次'};condition=stage[part[2]||'base']+'；本次触碰'+name+'。';}
  }
  if(item.npc==='one'){const specific={purchase:'点任意饮料（黑咖啡、能量饮料、酒类除外）',purchaseAlcohol:'点酒精度大于0的饮品',coffee:'点冰黑咖啡，不包含拿铁',energy:'点莓果或青柠能量饮料',firstAppearance:'本次停留首次看到OnE',activeTalk:'玩家主动搭话，默认10%概率回应，冷却30秒，不重置自然闲聊计时'};condition=specific[item.key]||condition;}
  if(item.npc==='duyi'&&item.scope==='server'&&item.key==='armsSix')condition='头部、胳膊、身体合并计数；最近10秒内第11～12次提醒，第13次起收费。首次收费前，超出10秒的触碰不再计数。';
  return {...item,label:composition.chineseName,condition,composition,lines:saved[item.id]?.lines??item.lines,revision:saved[item.id]?.revision??0,trigger:{...trigger(item.id),defaultChance:dialogue.triggerDefault(item.id)<1?dialogue.triggerDefault(item.id):0.5}};
 })});
 return {overrides,settings,catalog,async handle(req,res,url){
  if(url.pathname!=='/api/admin/bar-dialogue')return false;
  if(!requireAdmin(req,res))return true;
  try{
   if(req.method==='GET'){send(res,200,catalog());return true;}
   if(req.method==='PATCH'){
    const body=await readBody(req),pool=allowed.get(body.poolId);
    if(!pool)throw Error('触发条件不存在。');
    if(body.confirmed!==true)throw Error('请再次确认触发方式的修改。');
    const previous=trigger(pool.id);
    if(body.revision!==previous.revision){send(res,409,{error:'此触发方式已在别处修改，请刷新后重试。'});return true;}
    const appended=dialogue.poolRelation(pool).type==='append';
    if(body.enabled!==undefined&&typeof body.enabled!=='boolean')throw Error('开关设置无效。');
    if(appended&&body.mode!==undefined)throw Error('追加池只设置开关，不设置发言概率。');
    if(body.enabled===undefined&&body.mode===undefined)throw Error('请选择开关或抽取方式。');
    const probability=body.mode===undefined?previous.probability:body.mode==='always'?1:body.mode==='chance'?(previous.probability>0&&previous.probability<1?previous.probability:dialogue.triggerDefault(pool.id)<1?dialogue.triggerDefault(pool.id):0.5):null;
    if(probability===null)throw Error('抽取方式无效。');
    const enabled=body.enabled??previous.enabled,revision=previous.revision+1;
    db.prepare('INSERT INTO bar_dialogue_triggers(pool_id,probability,revision,enabled) VALUES(?,?,?,?) ON CONFLICT(pool_id) DO UPDATE SET probability=excluded.probability,revision=excluded.revision,enabled=excluded.enabled').run(pool.id,probability,revision,enabled?1:0);
    triggers={...triggers,[pool.id]:{probability,revision,enabled:enabled?1:0}};onChange();send(res,200,{ok:true,poolId:pool.id,trigger:trigger(pool.id)});return true;
   }
   if(req.method!=='PUT'){send(res,405,{error:'指令无效。'});return true;}
   const body=await readBody(req),pool=allowed.get(body.poolId);
   if(!pool)throw Error('触发条件不存在。');
   if(!Number.isSafeInteger(body.revision)||body.revision<0)throw Error('文本版本无效。');
   if(body.revision!==(saved[pool.id]?.revision??0)){send(res,409,{error:'此分类已在别处修改，请刷新后重新编辑。'});return true;}
   const maxLines=['duyi/water/first','duyi/client/smallTalk'].includes(pool.id)?400:200;
   if(!Array.isArray(body.lines)||body.lines.length>maxLines)throw Error('每个分类最多保存 '+maxLines+' 句。');
   const ids=new Set(),defaultIds=new Set(pool.lines.map(line=>line.id));
   for(const line of body.lines){
    if(!line||typeof line.text!=='string'||!line.text.trim()||line.text.length>4000||typeof line.id!=='string'||(!defaultIds.has(line.id)&&!/^custom-[a-f0-9-]{36}$/.test(line.id))||ids.has(line.id))throw Error('句子无效：请填写文本，每句最多 4000 字。');
    ids.add(line.id);
   }
   const lines=body.lines.map(({id,text})=>({id,text})),revision=body.revision+1;
   db.prepare('INSERT INTO bar_dialogue_pools(pool_id,lines_json,revision) VALUES(?,?,?) ON CONFLICT(pool_id) DO UPDATE SET lines_json=excluded.lines_json,revision=excluded.revision').run(pool.id,JSON.stringify(lines),revision);
   saved={...saved,[pool.id]:{lines,revision}};onChange();send(res,200,{ok:true,poolId:pool.id,lines,revision});return true;
  }catch(error){send(res,400,{error:error.message});return true;}
 }};
}
