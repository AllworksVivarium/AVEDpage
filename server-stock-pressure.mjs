import {stockETFs} from './server-stock-etfs.mjs';

const DEPARTMENTS=['AVED.VIV','AVED.ANC','AVED.MEM','AVED.RES','AVED.MED'];
const HALF_LIFE=20*60*1000;
const CAPITAL_SCALE=500000;
const MAX_DRIFT=.00008;
const clamp=n=>Math.max(-1,Math.min(1,n));
const decay=(value,from,at)=>value*Math.exp(-Math.LN2*Math.max(0,at-from)/HALF_LIFE);

// One aggregate row per underlying security. No player scans, fill-history
// scans, extra timers or per-quote writes; this state shares trade rollbacks.
export function installStockPressure(db){
 db.exec(`CREATE TABLE IF NOT EXISTS stock_trade_pressure(
  code TEXT PRIMARY KEY,pressure REAL NOT NULL,updated_at INTEGER NOT NULL);`);
 const get=db.prepare('SELECT pressure,updated_at FROM stock_trade_pressure WHERE code=?');
 const put=db.prepare('INSERT INTO stock_trade_pressure VALUES(?,?,?) ON CONFLICT(code) DO UPDATE SET pressure=excluded.pressure,updated_at=excluded.updated_at');
 const all=db.prepare('SELECT code,pressure,updated_at FROM stock_trade_pressure');
 function record(code,quantity,capital,at){
  if(!Number.isFinite(capital)||capital<=0||!Number.isFinite(quantity)||!quantity)return;
  const components=code==='KARMA'?DEPARTMENTS:stockETFs.find(f=>f.code===code)?.components||[code];
  const impulse=Math.sign(quantity)*capital/CAPITAL_SCALE/components.length;
  for(const target of components){
   const old=get.get(target);
   const pressure=clamp((old?decay(old.pressure,old.updated_at,at):0)+impulse);
   put.run(target,pressure,at);
  }
 }
 function snapshot(at){
  return new Map(all.all().map(row=>[row.code,decay(row.pressure,row.updated_at,at)*MAX_DRIFT]));
 }
 return {record,snapshot};
}
