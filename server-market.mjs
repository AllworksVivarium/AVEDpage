import {businessDayStart} from './server-business-day.mjs';
import { randomBytes, createHmac } from 'node:crypto';
import {installMarketBulletins} from './server-market-bulletins.mjs';
import {syncStockETFs} from './server-stock-etfs.mjs';
import {installStockPressure} from './server-stock-pressure.mjs';

// Every candle is built from recorded server quotes; the browser never invents OHLC data.
export function installMarket(db, {clock=()=>Date.now(), automatic=true}={}) {
  db.exec(`CREATE TABLE IF NOT EXISTS stock_candles(
    code TEXT NOT NULL,bucket INTEGER NOT NULL,open INTEGER NOT NULL,high INTEGER NOT NULL,
    low INTEGER NOT NULL,close INTEGER NOT NULL,volume INTEGER NOT NULL DEFAULT 0,
    turnover INTEGER NOT NULL DEFAULT 0,quote_seed TEXT NOT NULL DEFAULT '',PRIMARY KEY(code,bucket));
    CREATE TABLE IF NOT EXISTS stock_market_bases(code TEXT PRIMARY KEY,price INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS stock_quote_clock(id INTEGER PRIMARY KEY CHECK(id=1),quoted_at INTEGER NOT NULL);
    INSERT OR IGNORE INTO stock_quote_clock VALUES(1,0);
    INSERT OR IGNORE INTO stock_market_bases SELECT code,price FROM stock_prices WHERE code NOT IN ('KARMA','AVED.FRONT','AVED.SUPPLY');`);
  const bulletins=installMarketBulletins(db);
  const pressure=installStockPressure(db);
  let quoteListener=null;
  // Version checks use SQLite counters, not scans of quotes/candles. External writers
  // and rollbacks invalidate the view; uncommitted reads never populate the cache.
  const changes=db.prepare('SELECT total_changes() AS n'),dataVersion=db.prepare('PRAGMA data_version');
  const version=()=>changes.get().n+':'+dataVersion.get().data_version;
  let observedVersion='',lastQuoteAt=db.prepare('SELECT quoted_at FROM stock_quote_clock WHERE id=1').get().quoted_at;
  let publicKey='',publicQuotes;const historyCache=new Map();
  function quotes(){
    const start=businessDayStart(clock()),key=version()+':'+start;
    if(!db.isTransaction&&key===publicKey)return {key,values:publicQuotes};
    const openings=new Map(db.prepare('SELECT c.code,c.open FROM stock_candles c JOIN (SELECT code,MIN(bucket) AS bucket FROM stock_candles WHERE bucket>=? GROUP BY code) first ON first.code=c.code AND first.bucket=c.bucket').all(start).map(r=>[r.code,r.open]));
    const index=indexValue(),values=new Map(db.prepare('SELECT code,price FROM stock_prices').all().map(row=>{const price=row.code==='KARMA'?index:row.price,opening=openings.get(row.code)||price;return [row.code,{code:row.code,price,change:opening?Math.round((price/opening-1)*10000)/100:0}];}));
    if(!db.isTransaction){publicKey=key;publicQuotes=values;historyCache.clear();}
    return {key,values};
  }
  const upsert=db.prepare(`INSERT INTO stock_candles(code,bucket,open,high,low,close,quote_seed) VALUES(?,?,?,?,?,?,?)
    ON CONFLICT(code,bucket) DO UPDATE SET high=MAX(high,excluded.high),low=MIN(low,excluded.low),close=excluded.close,quote_seed=excluded.quote_seed`);
  const bucketFor=t=>Math.floor(t/60000)*60000;
  function candle(code,open,close,seed,at) {
    upsert.run(code,bucketFor(at),open,Math.max(open,close),Math.min(open,close),close,seed);
  }
  function indexValue() {
    const list=db.prepare("SELECT s.price,b.price AS base FROM stock_prices s JOIN stock_market_bases b ON b.code=s.code WHERE s.code NOT IN ('KARMA','AVED.FRONT','AVED.SUPPLY')").all();
    return list.length?Math.round(list.reduce((sum,s)=>sum+s.price/s.base,0)/list.length*1000000):1000000;
  }
  function syncIndex(at){
    db.prepare("INSERT INTO stock_prices(code,name,price,change,tick) VALUES('KARMA','KARMA 大盘',?,0,?) ON CONFLICT(code) DO UPDATE SET price=excluded.price,tick=excluded.tick WHERE stock_prices.price<>excluded.price").run(Math.max(1,Math.round(indexValue()/100)),Math.floor(at/60000));
  }
  // New listings acquire a baseline automatically; the index itself is not a constituent.
  syncIndex(clock());
  syncStockETFs(db,clock());
  function advance(at=clock()) {
    const currentVersion=version();
    if(currentVersion!==observedVersion)lastQuoteAt=db.prepare('SELECT quoted_at FROM stock_quote_clock WHERE id=1').get().quoted_at;
    if(at-lastQuoteAt<5000){if(currentVersion!==observedVersion){syncStockETFs(db,at);syncIndex(at);}observedVersion=db.isTransaction?'':version();return;}
    const owned=!db.isTransaction;
    if(owned)db.exec('BEGIN IMMEDIATE');
    try {
      db.exec("INSERT OR IGNORE INTO stock_market_bases SELECT code,price FROM stock_prices WHERE code NOT IN ('KARMA','AVED.FRONT','AVED.SUPPLY')");
      bulletins.advance(at);
      const before=indexValue(),seed=randomBytes(32).toString('hex');
      const tradeDrift=pressure.snapshot(at);
      for(const s of db.prepare("SELECT code,price FROM stock_prices WHERE code NOT IN ('KARMA','AVED.FRONT','AVED.SUPPLY')").all()) {
        const entropy=createHmac('sha256',Buffer.from(seed,'hex')).update(s.code).digest();
        const roll=entropy.readUInt32BE(0)/4294967296;
        const raw=s.price*(1+(roll-.5)*.012+bulletins.drift(s.code,at)+(tradeDrift.get(s.code)||0)),whole=Math.floor(raw);
        // Unbiased integer rounding keeps low-priced securities from freezing below 84.
        const price=Math.max(30,whole+Number(entropy.readUInt32BE(4)/4294967296<raw-whole));
        candle(s.code,s.price,price,seed,at);
        db.prepare('UPDATE stock_prices SET price=?,tick=? WHERE code=?').run(price,Math.floor(at/60000),s.code);
      }
      for(const fund of syncStockETFs(db,at))candle(fund.code,fund.open,fund.close,seed,at);
      syncIndex(at);
      candle('KARMA',before,indexValue(),seed,at);
      db.prepare('UPDATE stock_quote_clock SET quoted_at=? WHERE id=1').run(at);
      quoteListener?.();
      if(owned)db.exec('COMMIT');
      lastQuoteAt=at;observedVersion=owned?version():'';
    } catch(error) {if(owned)db.exec('ROLLBACK');throw error;}
  }
    const holdingColumns=new Set(db.prepare('PRAGMA table_info(stock_holdings)').all().map(c=>c.name));
    const tradeColumns=new Set(db.prepare('PRAGMA table_info(stock_trades)').all().map(c=>c.name));
    const hasHolding=name=>holdingColumns.has(name);
    const hasTrade=name=>tradeColumns.has(name);
  function items(id) {
    advance();
    const publicView=quotes().values;
    const lastOpenLeverageByCode=new Map();
    const needsLegacyLeverage=!hasHolding('leverage')||!!db.prepare('SELECT 1 FROM stock_holdings WHERE employee_id=? AND quantity<>0 AND COALESCE(leverage,0)<=0 LIMIT 1').get(id);
    try {
      if(needsLegacyLeverage&&hasTrade('code')&&hasTrade('leverage')) {
        const sql=hasTrade('holding_after')
          ? 'SELECT code,leverage FROM stock_trades WHERE employee_id=? AND holding_after<>0 ORDER BY id DESC'
          : 'SELECT code,leverage FROM stock_trades WHERE employee_id=? ORDER BY id DESC';
        for(const row of db.prepare(sql).all(id)) {
          if(!lastOpenLeverageByCode.has(row.code))lastOpenLeverageByCode.set(row.code,Number(row.leverage)||0);
        }
      }
    } catch {}

    if(needsLegacyLeverage&&lastOpenLeverageByCode.size===0) {
      try {
        for(const row of db.prepare("SELECT target,details FROM activity_logs WHERE employee_id=? AND action IN ('stock.buy','stock.sell') ORDER BY id DESC LIMIT 300").all(id)) {
          if(lastOpenLeverageByCode.has(row.target))continue;
          const parsed=JSON.parse(row.details||'{}');
          const leverage=Number(parsed?.leverage)||0;
          if(leverage>0)lastOpenLeverageByCode.set(row.target,leverage);
        }
      } catch {}
    }

    const holdingsSql=`SELECT s.code,s.name,s.price,
      COALESCE(h.quantity,0) AS holding,
      COALESCE(h.cost_basis,0) AS costBasis,
      ${hasHolding('position_notional')?'COALESCE(h.position_notional,0)':'0'} AS positionNotional,
      ${hasHolding('margin_used')?'COALESCE(h.margin_used,0)':'0'} AS marginUsed,
      COALESCE(h.realized_pnl,0) AS realizedPnl,
      ${hasHolding('leverage')?'COALESCE(h.leverage,0)':'0'} AS holdingLeverage,
      ${hasHolding('stop_loss')?'h.stop_loss':'NULL'} AS stopLoss,
      ${hasHolding('take_profit')?'h.take_profit':'NULL'} AS takeProfit
      FROM stock_prices s LEFT JOIN stock_holdings h ON h.code=s.code AND h.employee_id=?`;
    return db.prepare(holdingsSql).all(id)
      .map(s=>{
        const fallbackLeverage=s.holding!==0?((Number(s.holdingLeverage)||0)||(lastOpenLeverageByCode.get(s.code)||0)):0;
        const positionNotional=s.positionNotional||((s.holding!==0&&s.costBasis>0)?Math.round(s.costBasis*Math.max(fallbackLeverage,1)):0);
        const marginUsed=s.marginUsed||((s.holding!==0&&s.costBasis>0)?s.costBasis:0);
        const hasMissingLeverageMeta=s.holding!==0&&(!(s.positionNotional>0)||!(s.marginUsed>0));
        const absHolding=Math.abs(s.holding);
        const side=s.holding===0?'flat':(s.holding>0?'long':'short');
        const marketValue=s.price*s.holding;
        const unrealizedPnl=s.holding>0
          ? marketValue-positionNotional
          : s.holding<0
            ? positionNotional+marketValue
            : 0;
        const avgCost=absHolding>0?positionNotional/absHolding:0;
        const calculatedLeverage=marginUsed>0?Math.round((positionNotional/marginUsed)*100)/100:0;
        const effectiveLeverage=(hasMissingLeverageMeta&&fallbackLeverage>0)
          ? fallbackLeverage
          : (calculatedLeverage>0?calculatedLeverage:fallbackLeverage);
        return {...s,positionNotional,marginUsed,side,avgCost,marketValue,unrealizedPnl,effectiveLeverage,totalPnl:unrealizedPnl+s.realizedPnl,change:publicView.get(s.code)?.change||0};
      });
  }
  function history(code='KARMA',period=1,employeeId=null) {
    if(![1,5,15,'24h','72h'].includes(period))throw new Error('行情周期无效。');
    const hours=period==='24h'?24:period==='72h'?72:0,candleMinutes=hours?hours*60/48:period,width=candleMinutes*60000;
    advance();const view=quotes(),q=view.values.get(code);if(!q)throw Error('证券代码不存在。');
    // A range contains 48 real quote buckets, including the current unfinished bucket.
    const to=hours?(Math.floor(clock()/width)+1)*width:0,from=hours?to-hours*3600000:0;
    const cacheKey=view.key+':'+code+':'+period+':'+to;let common=!db.isTransaction?historyCache.get(cacheKey):null;
    if(!common){
    const rows=hours
      ?db.prepare('SELECT bucket,open,high,low,close,volume,turnover FROM stock_candles WHERE code=? AND bucket>=? AND bucket<? ORDER BY bucket').all(code,from,to)
      :db.prepare('SELECT bucket,open,high,low,close,volume,turnover FROM stock_candles WHERE code=? ORDER BY bucket DESC LIMIT ?').all(code,period*120).reverse();
    const grouped=[];
    for(const row of rows) {
      const bucket=Math.floor(row.bucket/width)*width,last=grouped.at(-1);
      if(last&&last.bucket===bucket){last.high=Math.max(last.high,row.high);last.low=Math.min(last.low,row.low);last.close=row.close;last.volume+=row.volume;last.turnover+=row.turnover;}
      else grouped.push({...row,bucket});
    }
    const candles=grouped.slice(-60);
    common={code,period,candleMinutes,...(hours?{from,to}:{}),index:view.values.get('KARMA'),quote:q,candles,bulletins:bulletins.recent()};
    if(!db.isTransaction){if(historyCache.size>=24)historyCache.clear();historyCache.set(cacheKey,common);}
    }
    const {candles}=common;
    const trades=employeeId==null||!candles.length?[]:db.prepare(`SELECT id,action,quantity,price,holding_before AS holdingBefore,holding_after AS holdingAfter,CAST(strftime('%s',created_at) AS INTEGER)*1000 AS tradedAt FROM stock_trades WHERE employee_id=? AND code=? AND created_at>=datetime(?/1000,'unixepoch') ORDER BY created_at DESC,id DESC LIMIT 300`).all(employeeId,code,candles[0].bucket);
    return {...structuredClone(common),trades};
  }
  function trade(code,quantity,price,capital=Math.abs(quantity)*price) {
    pressure.record(code,quantity,capital,clock());
    const volume=Math.abs(quantity),bucket=bucketFor(clock());
    if(code!=='KARMA')candle(code,price,price,'',clock());
    candle('KARMA',indexValue(),indexValue(),'',clock());
    db.prepare('UPDATE stock_candles SET volume=volume+?,turnover=turnover+? WHERE code IN (?,?) AND bucket=?').run(volume,volume*price,code,'KARMA',bucket);
  }
  advance();
  const timer=automatic?setInterval(()=>{try{advance();}catch(error){console.error('Market quote failed:',error.message);}},5000):null;
  timer?.unref();
  return {advance,items,history,trade,onQuote(listener){quoteListener=listener;},close(){if(timer)clearInterval(timer);}};
}
