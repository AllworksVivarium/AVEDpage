import {gameplayAwardsSQL} from './server-game-achievements.mjs';

export const barAchievementCatalog=[
 ['bar-boundary','忍无可忍','触发蒋正一的离场批评通告，或独一每次 10,000 的最高档碰触扣费。','bar_touch_penalty',1],
 ['bar-spend-100k','酒吧消费·十万','本人实际支付的饮品费用累计达到 100,000。','bar_spent',100000],
 ['bar-spend-1m','酒吧消费·百万','本人实际支付的饮品费用累计达到 1,000,000。','bar_spent',1000000],
 ['bar-spend-10m','酒吧消费·千万','本人实际支付的饮品费用累计达到 10,000,000。','bar_spent',10000000]
].map(([code,title,description,metric,threshold])=>({code,title,description,metric,threshold}));

const spending="delta<0 AND (reason LIKE '酒吧点单：%' OR reason LIKE '酒吧请客：%' OR reason LIKE '酒吧全场买单：%')";
export function installBarAchievements(db){
 // Reuse the existing counters: one cumulative sum and one flag per employee.
 if(!db.prepare("SELECT 1 FROM economy_migrations WHERE code='bar-achievements-v1'").get()){
  db.exec('SAVEPOINT bar_achievement_backfill');
  try{db.exec(`
   INSERT INTO gameplay_achievement_metrics(employee_id,metric,value)
   SELECT employee_id,'bar_spent',SUM(-delta) FROM balance_ledger WHERE ${spending} GROUP BY employee_id
   ON CONFLICT(employee_id,metric) DO NOTHING;
   INSERT INTO economy_migrations(code) VALUES('bar-achievements-v1');
   RELEASE bar_achievement_backfill;`);}
  catch(error){db.exec('ROLLBACK TO bar_achievement_backfill; RELEASE bar_achievement_backfill');throw error;}
 }
 db.exec(`CREATE TRIGGER IF NOT EXISTS bar_achievement_spending AFTER INSERT ON balance_ledger
 WHEN NEW.delta<0 AND (NEW.reason LIKE '酒吧点单：%' OR NEW.reason LIKE '酒吧请客：%' OR NEW.reason LIKE '酒吧全场买单：%') BEGIN
 INSERT INTO gameplay_achievement_metrics(employee_id,metric,value) VALUES(NEW.employee_id,'bar_spent',-NEW.delta)
 ON CONFLICT(employee_id,metric) DO UPDATE SET value=value+excluded.value;
 ${gameplayAwardsSQL("AND g.employee_id=NEW.employee_id AND g.metric='bar_spent'")}
 END;${gameplayAwardsSQL("AND g.metric IN ('bar_spent','bar_touch_penalty')")}`);
}

export function createBarPenaltyAward(db){
 // Standalone bar tooling may not install the achievement subsystem.
 if(db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('achievement_definitions','gameplay_achievement_metrics','earned_achievements')").get().n!==3)return ()=>{};
 const flag=db.prepare("INSERT INTO gameplay_achievement_metrics(employee_id,metric,value) VALUES(?,'bar_touch_penalty',1) ON CONFLICT(employee_id,metric) DO UPDATE SET value=1 WHERE value<1");
 const award=db.prepare(gameplayAwardsSQL("AND g.employee_id=? AND g.metric='bar_touch_penalty'"));
 return id=>{
  db.exec('SAVEPOINT bar_penalty_achievement');
  try{if(flag.run(id).changes)award.run(id);db.exec('RELEASE bar_penalty_achievement');}
  catch(error){db.exec('ROLLBACK TO bar_penalty_achievement; RELEASE bar_penalty_achievement');throw error;}
 };
}
