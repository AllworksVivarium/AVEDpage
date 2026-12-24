import dialogue from './public/bar-dialogue.js';

const labels={
 pollutionGreetings:'员工开启污染模式时进门（红字）',smallTalk:'定时闲聊',usualGreetings:'有常喝饮品时进门',nightContainmentGreetings:'收容身份在夜班进门（红字）',albumTalk:'播放 Analog Ambience 时闲聊',containmentUsualGreetings:'收容身份且有常喝饮品时进门（红字）',
 water:'购买矿泉水',repeatWater:'连续再次购买矿泉水',same:'连续购买同一饮品',rapidOrder:'上一杯一口未喝，五分钟内再次点单',rapidOrder20:'上次点单后二十秒内再次点单',threeFinished:'五分钟内喝完第三杯',soft:'购买对应软饮料',energy:'购买能量饮料',milk:'购买原味牛奶',coffee:'购买咖啡',cup:'没有饮品时保存非空杯型',containmentCup:'收容身份，没有饮品时保存非空杯型（红字）',finished:'喝完自己购买的当前饮品',containmentFinished:'收容身份喝完饮品（红字）',song:'点歌成功',containmentSong:'收容身份点歌（红字）',touchFirst:'进入酒吧后第一次触碰',touchRepeat:'进入酒吧后第二至八次触碰',touchMany:'进入酒吧后第九次起触碰',regular:'购买常喝饮品',containmentRegular:'收容身份购买常喝饮品（红字）',containmentGreetings:'收容身份进门（红字）',head:'触碰头部',arms:'触碰胳膊',rankFirst:'饮酒后超过原榜首，成为酒量榜第一',songNocturne:'点播 Nocturne for Dramoir',songAnalog:'点播 Analog Ambience',finishedAlcohol:'喝完自己购买的酒精饮品',containmentPurchase:'收容身份购买饮品（红字）',containmentRegularNamed:'收容身份购买常喝饮品，填入真名（红字）',containmentTalk:'场上有收容身份时闲聊（红字）',rapidOrderOverEight:'五分钟内成功点单超过八杯',coasterTalk:'杯垫上有留言时闲聊',purchase:'购买一般饮品',purchaseAlcohol:'购买酒精饮品',purchaseCocktail:'购买鸡尾酒',newDrink:'三天内首次购买该饮品，概率加入候选',work:'购买咖啡或能量果冻',milkNight:'22:00–03:59 购买原味牛奶',three:'五分钟内喝完第三杯',five:'五分钟内喝完第五杯，且不全是矿泉水',bottledBeer:'直接对瓶喝瓶装啤酒或烈酒，概率触发',waterExtra:'购买第一瓶矿泉水的额外候选',ten:'五分钟内喝完第十杯，且不全是矿泉水',repeatNone:'五分钟内喝完第十一杯起，且场上没有其她客人',repeatRival:'五分钟内喝完第十一杯起，且场上有酒量榜前三客人',headRepeat:'十秒内第二至四次触碰头部的额外候选',headFour:'十秒内第五至九次触碰头部',headSix:'十秒内第十至十二次触碰头部',armsFour:'十秒内第五至九次触碰胳膊或身体',armsSix:'十秒内第十至十二次触碰胳膊或身体',paidTouch:'首次收费之后的成功收费触碰',firstPaidTouch:'第十三次触碰，首次成功收费'
};
function label(item){
 if(item.key.startsWith('greetings.')){const slot=dialogue.defaults.client[item.npc].greetings.find(slot=>slot.from===Number(item.key.split('.')[1]));return `进门问候 ${String(slot.from).padStart(2,'0')}:00–${String(slot.to-1).padStart(2,'0')}:59`;}
 if(item.key.startsWith('conditional.'))return '定时闲聊：'+dialogue.conditions[item.key.split('.')[1]]+(item.key.endsWith('.red')?'（红字）':'');
 if(item.scope==='kept')return {direct:'进门：收到指定留酒',real:'进门：收到实名指定留酒',anonymous:'进门：收到匿名指定留酒',public:'进门：收到给下一位客人的留酒'}[item.key];
 if(item.scope==='water')return {first:'连续矿泉水：第一瓶',secondToTenth:'连续矿泉水：第二至十瓶的额外候选',afterTenth:'连续矿泉水：第十一瓶起',count:'连续矿泉水：第二瓶起的计数句'}[item.key];
 return labels[item.key];
}
export function installBarDialogue({db,send,readBody,requireAdmin,onChange=()=>{}}){
 db.exec('CREATE TABLE IF NOT EXISTS bar_dialogue_pools(pool_id TEXT PRIMARY KEY,lines_json TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 1)');
 let saved=Object.fromEntries(db.prepare('SELECT pool_id,lines_json,revision FROM bar_dialogue_pools').all().map(row=>[row.pool_id,{lines:JSON.parse(row.lines_json),revision:row.revision}]));
 const allowed=new Map(dialogue.catalog.map(item=>[item.id,item]));
 const overrides=()=>Object.fromEntries(Object.entries(saved).filter(([id])=>allowed.has(id)).map(([id,row])=>[id,row.lines]));
 const catalog=()=>({bartenders:Object.entries(dialogue.names).map(([id,name])=>({id,name})),pools:dialogue.catalog.map(item=>({...item,label:label(item),lines:saved[item.id]?.lines??item.lines,revision:saved[item.id]?.revision??0}))});
 return {overrides,catalog,async handle(req,res,url){
  if(url.pathname!=='/api/admin/bar-dialogue')return false;
  if(!requireAdmin(req,res))return true;
  try{
   if(req.method==='GET'){send(res,200,catalog());return true;}
   if(req.method!=='PUT'){send(res,405,{error:'指令无效。'});return true;}
   const body=await readBody(req),pool=allowed.get(body.poolId);
   if(!pool)throw Error('触发条件不存在。');
   if(!Number.isSafeInteger(body.revision)||body.revision<0)throw Error('文本版本无效。');
   if(body.revision!==(saved[pool.id]?.revision??0)){send(res,409,{error:'此分类已在别处修改，请刷新后重新编辑。'});return true;}
   if(!Array.isArray(body.lines)||body.lines.length>200)throw Error('每个分类最多保存 200 句。');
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
