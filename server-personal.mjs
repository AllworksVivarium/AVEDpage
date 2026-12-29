import {installBarAchievements} from './server-bar-achievements.mjs';
import {installHourlyRewards} from './server-rewards.mjs';
import {installSocialAchievements} from './server-social-achievements.mjs';
import {achievementCatalog} from './achievement-catalog.mjs';
import {installFunAchievements} from './server-fun-achievements.mjs';
import {installGameplayAchievements} from './server-game-achievements.mjs';
import {personalActivity} from './server-personal-activity.mjs';

export function installPersonal({db,send,requireEmployee,balanceFor,recordLedger,publicProfile,today,highlights}) {
 const personalMetrics=['zero_count','relief_count','peak','debt','donated','checkin_count','hourly_count','prize_max','loss_max'];
 db.exec(`CREATE TABLE IF NOT EXISTS achievement_definitions(code TEXT PRIMARY KEY,title TEXT NOT NULL,description TEXT NOT NULL,metric TEXT NOT NULL,threshold INTEGER NOT NULL,enabled INTEGER NOT NULL DEFAULT 1,copy_revision INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS personal_metrics(employee_id INTEGER PRIMARY KEY REFERENCES employees(id) ON DELETE CASCADE,balance INTEGER NOT NULL DEFAULT 0,peak INTEGER NOT NULL DEFAULT 0,debt INTEGER NOT NULL DEFAULT 0,zero_count INTEGER NOT NULL DEFAULT 0,relief_count INTEGER NOT NULL DEFAULT 0,donated INTEGER NOT NULL DEFAULT 0,checkin_count INTEGER NOT NULL DEFAULT 0,hourly_count INTEGER NOT NULL DEFAULT 0,prize_max INTEGER NOT NULL DEFAULT 0,loss_max INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS hourly_claims(employee_id INTEGER REFERENCES employees(id) ON DELETE CASCADE,hour INTEGER NOT NULL,reward INTEGER NOT NULL,PRIMARY KEY(employee_id,hour));
 CREATE INDEX IF NOT EXISTS ledger_employee_id ON balance_ledger(employee_id,id);
 CREATE INDEX IF NOT EXISTS tickets_employee_id ON game_tickets(employee_id,id);
 DROP TRIGGER IF EXISTS award_balance;
 DROP TRIGGER IF EXISTS personal_metrics_game;`);
 if(!db.prepare('PRAGMA table_info(achievement_definitions)').all().some(column=>column.name==='copy_revision'))db.exec('ALTER TABLE achievement_definitions ADD COLUMN copy_revision INTEGER NOT NULL DEFAULT 0');
 for(const d of achievementCatalog)db.prepare('INSERT OR IGNORE INTO achievement_definitions(code,title,description,metric,threshold) VALUES(?,?,?,?,?)').run(d.code,d.title,d.description,d.metric,d.threshold);
 // Correct only unchanged built-in game names; retain custom achievement copy.
 for(const d of achievementCatalog.filter(d=>d.description.includes('智斗太姥')))db.prepare('UPDATE achievement_definitions SET description=? WHERE code=? AND description=? AND copy_revision=0').run(d.description,d.code,d.description.replaceAll('智斗太姥','斗太姥'));
 // Migrate the old derby name in unchanged default descriptions, including earned achievements.
 for(const d of achievementCatalog.filter(d=>d.description.includes('随便跑跑')))db.prepare('UPDATE achievement_definitions SET description=? WHERE code=? AND description=? AND copy_revision=0').run(d.description,d.code,d.description.replaceAll('随便跑跑','下班竞速'));
 // Update built-in wording only when it still matches the previous default.
 for(const d of achievementCatalog){
  let previous=d.description;
  if(['forum-first','forum-five','forum-twenty'].includes(d.code))previous=previous.replace('主题帖','通过审核的主题帖');
  if(['reply-first','reply-twenty','reply-hundred','forum-water'].includes(d.code))previous=previous.replace('回复','通过审核的回复');
  if(d.code==='forum-night')previous=previous.replace('在 0','在\u5317\u4eac\u65f6\u95f4 0');
  if(['fun-money-visited','fun-charity'].includes(d.code))previous='\u5317\u4eac\u65f6\u95f4'+previous;
  if(d.code==='fun-smiling')previous=previous.replace('至少刮得很熟练。','刮开的是涂层，也是嘴角。');
  if(previous!==d.description)db.prepare('UPDATE achievement_definitions SET description=? WHERE code=? AND description=? AND copy_revision=0').run(d.description,d.code,previous);
 }
 // One-time historical backfill; subsequent awards use incremental counters.
 if(!db.prepare("SELECT 1 FROM economy_migrations WHERE code='personal-metrics-v1'").get()) {
  db.exec(`BEGIN IMMEDIATE;
   INSERT OR REPLACE INTO personal_metrics(employee_id,balance,peak,debt,zero_count,relief_count,donated,checkin_count,hourly_count,prize_max,loss_max)
   WITH running AS (SELECT *,SUM(delta) OVER(PARTITION BY employee_id ORDER BY id) AS running_balance FROM balance_ledger)
   SELECT e.id,COALESCE(SUM(r.delta),0),MAX(0,COALESCE(MAX(r.running_balance),0)),MAX(0,-COALESCE(MIN(r.running_balance),0)),
    COALESCE(SUM(r.running_balance=0 AND r.delta<>0),0),COALESCE(SUM(r.reason='应急低保' AND r.delta>0),0),
    COALESCE(SUM(CASE WHEN r.reason='爱心账户捐款' THEN -r.delta ELSE 0 END),0),COALESCE(SUM(r.reason='每日签到'),0),0,
    COALESCE((SELECT MAX(prize) FROM game_tickets WHERE employee_id=e.id),0),MAX(0,COALESCE((SELECT MAX(cost+COALESCE(json_extract(result_json,'$.penalty'),0)-prize) FROM game_tickets WHERE employee_id=e.id),0))
   FROM employees e LEFT JOIN running r ON r.employee_id=e.id GROUP BY e.id;
   INSERT INTO economy_migrations VALUES('personal-metrics-v1');COMMIT;`);
 }
 const metricCase='CASE d.metric '+personalMetrics.map(m=>`WHEN '${m}' THEN m.${m}`).join(' ')+' ELSE 0 END';
 const awardSQL=(where='')=>`INSERT OR IGNORE INTO earned_achievements(employee_id,code) SELECT m.employee_id,d.code FROM personal_metrics m CROSS JOIN achievement_definitions d WHERE d.enabled=1 AND ${metricCase}>=d.threshold ${where};`;
 db.exec(`CREATE TRIGGER IF NOT EXISTS personal_metrics_ledger AFTER INSERT ON balance_ledger BEGIN
  INSERT INTO personal_metrics(employee_id,balance,peak,debt,zero_count,relief_count,donated,checkin_count,hourly_count)
   VALUES(NEW.employee_id,NEW.delta,MAX(0,NEW.delta),MAX(0,-NEW.delta),0,NEW.reason='应急低保' AND NEW.delta>0,CASE WHEN NEW.reason='爱心账户捐款' THEN -NEW.delta ELSE 0 END,NEW.reason='每日签到',NEW.reason='整点补给')
   ON CONFLICT(employee_id) DO UPDATE SET balance=balance+NEW.delta,peak=MAX(peak,balance+NEW.delta),debt=MAX(debt,-balance-NEW.delta),zero_count=zero_count+(balance<>0 AND balance+NEW.delta=0),relief_count=relief_count+(NEW.reason='应急低保' AND NEW.delta>0),donated=donated+CASE WHEN NEW.reason='爱心账户捐款' THEN -NEW.delta ELSE 0 END,checkin_count=checkin_count+(NEW.reason='每日签到'),hourly_count=hourly_count+(NEW.reason='整点补给');
  ${awardSQL('AND m.employee_id=NEW.employee_id')}
 END;
 CREATE TRIGGER IF NOT EXISTS personal_metrics_game AFTER INSERT ON game_tickets BEGIN
  INSERT INTO personal_metrics(employee_id,prize_max,loss_max) VALUES(NEW.employee_id,NEW.prize,MAX(0,NEW.cost+COALESCE(json_extract(NEW.result_json,'$.penalty'),0)-NEW.prize))
   ON CONFLICT(employee_id) DO UPDATE SET prize_max=MAX(prize_max,NEW.prize),loss_max=MAX(loss_max,NEW.cost+COALESCE(json_extract(NEW.result_json,'$.penalty'),0)-NEW.prize);
  ${awardSQL('AND m.employee_id=NEW.employee_id')}
 END;${awardSQL()}`);
 installGameplayAchievements(db);
 installSocialAchievements(db);
 installFunAchievements(db);
 installBarAchievements(db);
 const earned=id=>db.prepare(`SELECT d.code,d.title,d.description,a.created_at AS createdAt FROM earned_achievements a JOIN achievement_definitions d ON d.code=a.code WHERE a.employee_id=? AND d.enabled=1 ORDER BY a.created_at DESC,d.rowid`).all(id);
 const hourlyRewards=installHourlyRewards({db,recordLedger});
 function rewards(id) {return {...hourlyRewards.state(id),balance:balanceFor(id),dailyClaimed:!!db.prepare('SELECT 1 FROM checkins WHERE employee_id=? AND checkin_date=?').get(id,today())};}
 db.exec(`INSERT INTO personal_metrics(employee_id,balance) SELECT e.id,COALESCE(SUM(l.delta),0) FROM employees e LEFT JOIN balance_ledger l ON l.employee_id=e.id GROUP BY e.id ON CONFLICT(employee_id) DO UPDATE SET balance=excluded.balance;`);
 const balanceQuery=db.prepare('SELECT balance FROM personal_metrics WHERE employee_id=?');
 return {balance:id=>balanceQuery.get(id)?.balance||0,earned,async handle(req,res,url) {
  const path=url.pathname;if(!['/api/profile','/api/player/history','/api/player/rewards','/api/player/rewards/hourly','/api/player/activity-summary'].includes(path)||path==='/api/profile'&&req.method!=='GET')return false;
  const employee=requireEmployee(req,res);if(!employee)return true;
  try {
   if(path==='/api/player/activity-summary'&&req.method==='GET'){send(res,200,personalActivity(db,employee.id));return true;}
   if(path==='/api/profile'&&req.method==='GET'){send(res,200,{profile:publicProfile(employee.id),achievements:earned(employee.id),gameRecords:highlights.records(employee.id),balance:balanceFor(employee.id)});return true;}
   if(path==='/api/player/history'&&req.method==='GET'){const before=Number(url.searchParams.get('before'))||Number.MAX_SAFE_INTEGER;const rows=db.prepare("SELECT id,game,cost,prize,COALESCE(json_extract(result_json,'$.penalty'),0) AS penalty,COALESCE(json_extract(result_json,'$.tax'),0) AS tax,created_at AS createdAt FROM game_tickets WHERE employee_id=? AND id<? ORDER BY id DESC LIMIT 21").all(employee.id,before);send(res,200,{items:rows.slice(0,20),next:rows.length>20?rows[19].id:null});return true;}
   if(path==='/api/player/rewards'&&req.method==='GET'){send(res,200,rewards(employee.id));return true;}
   if(path==='/api/player/rewards/hourly'&&req.method==='POST') {
    const claimed=hourlyRewards.claim(employee.id);send(res,200,{...rewards(employee.id),reward:claimed.reward});return true;
   }
   send(res,405,{error:'指令无效。'});return true;
  }catch(e){send(res,400,{error:e.message});return true;}
 }};
}
