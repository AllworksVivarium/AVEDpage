import {achievementCatalog} from './achievement-catalog.mjs';
import {gameplayRules} from './server-game-achievements.mjs';
import {socialMetrics} from './server-social-achievements.mjs';

const originals=new Map(achievementCatalog.map(item=>[item.code,item]));
const labels=new Map([
 ['containment_login','以收容物身份首次接入公司内网'],
 ['zero_count','非零余额归零次数'],['relief_count','领取低保次数'],
 ['peak','历史最高余额'],['debt','历史最高负债金额'],['donated','累计捐款金额'],
 ['checkin_count','每日签到次数'],['hourly_count','领取整点补给次数'],
 ['prize_max','单局最高返还金额'],['loss_max','单局最高净亏损金额'],
 ['bar_spent','本人实际支付的饮品费用累计金额（含请客，不含碰触扣费）'],
 ...gameplayRules.map(item=>[item.metric,item.label]),...socialMetrics.map(item=>[item.metric,item.label])
]);
function condition(item){
 const original=originals.get(item.code);
 if(item.metric==='containment_login'||item.metric==='bar_touch_penalty')return original?.description||item.metric;
 const label=labels.get(item.metric);
 if(label)return label+' ≥ '+Number(item.threshold).toLocaleString('zh-CN');
 return original?original.description.split('。')[0]+'。':item.metric+' ≥ '+Number(item.threshold).toLocaleString('zh-CN');
}
export function installAchievementCopy({db,send,readBody,requireAdmin,log=()=>{}}){
 const select="SELECT code,title,description,metric,threshold,copy_revision AS revision FROM achievement_definitions";
 const expose=item=>({...item,condition:condition(item)});
 return {async handle(req,res,url){
  if(url.pathname!=='/api/admin/achievements')return false;
  const actor=requireAdmin(req,res);if(!actor)return true;
  try{
   if(req.method==='GET'){send(res,200,{items:db.prepare(select+' ORDER BY rowid').all().map(expose)});return true;}
   if(req.method!=='PUT'){send(res,405,{error:'指令无效。'});return true;}
   const data=await readBody(req),keys=['code','title','description','revision'];
   if(!data||Object.keys(data).some(key=>!keys.includes(key))||typeof data.code!=='string'||typeof data.title!=='string'||!data.title.trim()||data.title.trim().length>120||typeof data.description!=='string'||data.description.length>2000||!Number.isSafeInteger(data.revision)||data.revision<0){send(res,400,{error:'指令无效。'});return true;}
   const result=db.prepare('UPDATE achievement_definitions SET title=?,description=?,copy_revision=copy_revision+1 WHERE code=? AND copy_revision=?').run(data.title.trim(),data.description.trim(),data.code,data.revision);
   if(!result.changes){send(res,409,{error:'资料已变化，请刷新后再保存。'});return true;}
   log(actor.id,'achievement.copy',data.code);
   send(res,200,{item:expose(db.prepare(select+' WHERE code=?').get(data.code))});
  }catch(error){send(res,400,{error:error.message});}
  return true;
 }};
}
