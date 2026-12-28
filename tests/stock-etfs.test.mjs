import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {syncStockETFs} from '../server-stock-etfs.mjs';
import {tradingStyle} from '../stock-trading-style.mjs';
import {installStockLots} from '../server-stock-lots.mjs';

test('ETF baskets track department returns equally and survive restart and share splits',()=>{
 const db=new DatabaseSync(':memory:');
 try{
  db.exec('CREATE TABLE stock_prices(code TEXT PRIMARY KEY,name TEXT,price INTEGER,change REAL,tick INTEGER);CREATE TABLE stock_market_bases(code TEXT PRIMARY KEY,price REAL)');
  for(const [code,price] of [['AVED.VIV',100],['AVED.ANC',200],['AVED.MEM',300],['AVED.RES',400],['AVED.MED',500]]){
   db.prepare('INSERT INTO stock_prices VALUES(?,?,?,0,0)').run(code,code,price);db.prepare('INSERT INTO stock_market_bases VALUES(?,?)').run(code,price);
  }
  const price=code=>db.prepare('SELECT price FROM stock_prices WHERE code=?').get(code).price;
  syncStockETFs(db,10000);assert.equal(price('AVED.FRONT'),320);assert.equal(price('AVED.SUPPLY'),320);
  db.exec("UPDATE stock_prices SET price=120 WHERE code='AVED.VIV';UPDATE stock_prices SET price=180 WHERE code='AVED.ANC';UPDATE stock_prices SET price=330 WHERE code='AVED.MEM'");
  syncStockETFs(db,15000);assert.equal(price('AVED.FRONT'),336);assert.equal(price('AVED.SUPPLY'),331);
  syncStockETFs(db,20000);assert.equal(price('AVED.FRONT'),336);
  db.exec("UPDATE stock_prices SET price=price/10 WHERE code NOT IN ('AVED.FRONT','AVED.SUPPLY');UPDATE stock_market_bases SET price=price/10");
  syncStockETFs(db,25000);assert.equal(price('AVED.FRONT'),336);assert.equal(price('AVED.SUPPLY'),331);
 }finally{db.close();}
});

test('style counts closes toward five fills and distinguishes opening, winding down and diversification',()=>{
 const row=(code='A',opening=1)=>({code,opening,action:'buy',leverage:1});
 assert.equal(tradingStyle(Array.from({length:4},()=>row())).label,'样本积累中');
 assert.equal(tradingStyle([row(),row(),row('A',0),row('A',0),row('A',0)]).label,'多头轮转派');
 assert.equal(tradingStyle(Array.from({length:5},()=>row('A',0))).label,'持仓收官派');
 assert.equal(tradingStyle(Array.from({length:5},(_,i)=>row(String(i)))).label,'分散看多派');
});

test('style uses all last-seven-day fills, excluding old, future and other-owner rows',()=>{
 const db=new DatabaseSync(':memory:');
 try{
  db.exec(`CREATE TABLE stock_prices(code TEXT PRIMARY KEY,name TEXT,price INTEGER);
   CREATE TABLE stock_holdings(employee_id INTEGER,code TEXT,quantity INTEGER,cost_basis INTEGER,position_notional INTEGER,margin_used INTEGER,realized_pnl INTEGER,leverage INTEGER,stop_loss INTEGER,take_profit INTEGER);
   CREATE TABLE stock_trades(id INTEGER PRIMARY KEY,employee_id INTEGER,code TEXT,action TEXT,quantity INTEGER,price INTEGER,leverage INTEGER,holding_before INTEGER,holding_after INTEGER,realized_pnl_change INTEGER,created_at TEXT DEFAULT CURRENT_TIMESTAMP);`);
  const lots=installStockLots(db);
  const insert=db.prepare("INSERT INTO stock_trades(employee_id,code,action,quantity,price,leverage,holding_before,holding_after,realized_pnl_change,created_at) VALUES(?,'A','buy',1,100,1,0,1,0,datetime('now',?))");
  for(let i=0;i<60;i++)insert.run(1,'-1 day');
  insert.run(1,'-8 days');insert.run(1,'+1 day');insert.run(2,'-1 day');
  assert.equal(lots.history(1).style.totalTrades,60);
  db.exec("UPDATE stock_trades SET created_at=datetime('now','-8 days') WHERE employee_id=1 AND id>4");
  assert.equal(lots.history(1).style.label,'样本积累中');
 }finally{db.close();}
});
