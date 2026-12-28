import {gameplayAwardsSQL} from './server-game-achievements.mjs';

export const hospitalityAchievementCatalog=[
 ['bar-round-first','今晚算我的','发起全场买单，且实际替其他玩家支付过饮品费用。','bar_round_paid',1],
 ['life-first','第一份作品','发布第一份审核通过的作品。','life_published',1],
 ['life-liked','被人喜欢','作品第一次收到其他玩家的点赞。','life_liked',1]
].map(([code,title,description,metric,threshold])=>({code,title,description,metric,threshold}));

// Boolean progress only; no added request, timer, order history or like history.
export function installHospitalityAchievements(db){
 if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='gameplay_achievement_metrics'").get())return;
 const exists=table=>!!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(table);
 const backfill=(code,sql)=>{if(db.prepare('SELECT 1 FROM economy_migrations WHERE code=?').get(code))return;db.exec('SAVEPOINT hospitality_backfill');try{db.exec(sql);db.prepare('INSERT INTO economy_migrations(code) VALUES(?)').run(code);db.exec('RELEASE hospitality_backfill');}catch(error){db.exec('ROLLBACK TO hospitality_backfill; RELEASE hospitality_backfill');throw error;}};
 const flag=(metric,id,where='1')=>`INSERT INTO gameplay_achievement_metrics(employee_id,metric,value) SELECT ${id},'${metric}',1 WHERE ${where} ON CONFLICT(employee_id,metric) DO NOTHING;`;
 const award=(metric,id)=>gameplayAwardsSQL(`AND g.metric='${metric}' AND g.employee_id=${id}`);
 if(exists('bar_orders')){
  const valid="NEW.round_id IS NOT NULL AND NEW.price>0 AND NEW.payer_id<>NEW.employee_id";
  db.exec(`CREATE TRIGGER IF NOT EXISTS achievement_round_paid AFTER INSERT ON bar_orders WHEN ${valid} BEGIN
   ${flag('bar_round_paid','NEW.payer_id')}${award('bar_round_paid','NEW.payer_id')} END;`);
  backfill('achievement-round-v1',`INSERT INTO gameplay_achievement_metrics(employee_id,metric,value) SELECT DISTINCT payer_id,'bar_round_paid',1 FROM bar_orders WHERE round_id IS NOT NULL AND price>0 AND payer_id<>employee_id ON CONFLICT(employee_id,metric) DO NOTHING;`);
 }
 if(exists('life_records')){
  const visible="NEW.moderation='approved' AND NEW.deleted_at=''";
  for(const [suffix,event] of [['insert','INSERT'],['publish','UPDATE OF moderation,deleted_at']])db.exec(`CREATE TRIGGER IF NOT EXISTS achievement_life_${suffix} AFTER ${event} ON life_records WHEN ${visible} BEGIN
   ${flag('life_published','NEW.employee_id')}${award('life_published','NEW.employee_id')} END;`);
  backfill('achievement-life-published-v1',"INSERT INTO gameplay_achievement_metrics(employee_id,metric,value) SELECT DISTINCT employee_id,'life_published',1 FROM life_records WHERE moderation='approved' AND deleted_at='' ON CONFLICT(employee_id,metric) DO NOTHING;");
 }
 if(exists('life_daily_likes')){
  const author="(SELECT employee_id FROM life_records WHERE id=NEW.life_id AND moderation='approved' AND deleted_at='' AND employee_id<>NEW.employee_id)";
  db.exec(`CREATE TRIGGER IF NOT EXISTS achievement_life_like AFTER INSERT ON life_daily_likes WHEN ${author} IS NOT NULL BEGIN
   ${flag('life_liked',author)}${award('life_liked',author)} END;`);
  backfill('achievement-life-liked-v1',`INSERT INTO gameplay_achievement_metrics(employee_id,metric,value) SELECT DISTINCT l.employee_id,'life_liked',1 FROM life_records l JOIN life_daily_likes k ON k.life_id=l.id WHERE l.moderation='approved' AND l.deleted_at='' AND k.employee_id<>l.employee_id ON CONFLICT(employee_id,metric) DO NOTHING;`);
 }
 db.exec(gameplayAwardsSQL("AND g.metric IN ('bar_round_paid','life_published','life_liked')"));
}
