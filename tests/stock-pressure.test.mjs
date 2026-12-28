import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {installStockPressure} from '../server-stock-pressure.mjs';
import {installMarket} from '../server-market.mjs';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-12,`${a} != ${b}`);
test('actual capital sets signed pressure; opposite fills offset; impact caps and fades by elapsed time',()=>{
 const db=new DatabaseSync(':memory:');
 try{
  const p=installStockPressure(db),at=100000;
  p.record('A',100,50000,at);near(p.snapshot(at).get('A'),.000008);
  p.record('A',-100,50000,at);near(p.snapshot(at).get('A'),0);
  p.record('A',-1,5000000,at);near(p.snapshot(at).get('A'),-.00008);
  near(p.snapshot(at+1200000).get('A'),-.00004);
  near(p.snapshot(at+2400000).get('A'),-.00002);
  near(p.snapshot(at-5000).get('A'),-.00008);
  p.record('B',1000,50000,at);near(p.snapshot(at).get('B'),.000008,'same capital, no leverage multiplier');
  p.record('B',0,50000,at);p.record('B',1,NaN,at);p.record('B',1,-1,at);
  near(p.snapshot(at).get('B'),.000008);
 }finally{db.close();}
});

test('basket fills distribute pressure without independent ETF or index impulses',()=>{
 const db=new DatabaseSync(':memory:');
 try{
  const p=installStockPressure(db);
  p.record('AVED.FRONT',1,100000,1000);
  near(p.snapshot(1000).get('AVED.VIV'),.000008);near(p.snapshot(1000).get('AVED.ANC'),.000008);
  assert.equal(p.snapshot(1000).has('AVED.FRONT'),false);
  p.record('AVED.SUPPLY',-1,150000,1000);
  for(const code of ['AVED.MEM','AVED.RES','AVED.MED'])near(p.snapshot(1000).get(code),-.000008);
  p.record('KARMA',1,250000,1000);
  near(p.snapshot(1000).get('AVED.VIV'),.000016);
  near(p.snapshot(1000).get('AVED.MEM'),0);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM stock_trade_pressure').get().n,5);
 }finally{db.close();}
});

test('pressure persists across reinstall, rolls back with trades, and quote reads do not write',()=>{
 const db=new DatabaseSync(':memory:');
 try{
  const p=installStockPressure(db);p.record('A',1,100000,1000);
  db.exec('BEGIN');p.record('A',-1,500000,1000);p.record('B',1,100000,1000);db.exec('ROLLBACK');
  const restored=installStockPressure(db);near(restored.snapshot(1000).get('A'),.000016);assert.equal(restored.snapshot(1000).has('B'),false);
  const changes=db.prepare('SELECT total_changes() n').get().n;
  for(let i=0;i<100;i++)restored.snapshot(1000+i*5000);
  assert.equal(db.prepare('SELECT total_changes() n').get().n,changes);
  for(let i=0;i<100;i++)p.record('A',1,10,1000+i);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM stock_trade_pressure').get().n,1);
 }finally{db.close();}
});

test('market records impact transactionally and applies it only on the existing quote clock',()=>{
 const db=new DatabaseSync(':memory:');let market;
 try{
  db.exec(`CREATE TABLE stock_prices(code TEXT PRIMARY KEY,name TEXT,price INTEGER,change REAL,tick INTEGER);
   CREATE TABLE stock_holdings(employee_id INTEGER,code TEXT,quantity INTEGER);
   INSERT INTO stock_prices VALUES('A','测试',10000,0,0);`);
  let at=Date.parse('2026-12-28T00:00:00Z');market=installMarket(db,{clock:()=>at,automatic:false});
  const price=db.prepare("SELECT price FROM stock_prices WHERE code='A'").get().price;
  db.exec('BEGIN');market.trade('A',100,price,50000);db.exec('ROLLBACK');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM stock_trade_pressure').get().n,0);
  market.trade('A',100,price,50000);
  assert.equal(db.prepare("SELECT price FROM stock_prices WHERE code='A'").get().price,price);
  const tick=db.prepare('SELECT quoted_at FROM stock_quote_clock').get().quoted_at;
  at+=4999;market.advance();assert.equal(db.prepare('SELECT quoted_at FROM stock_quote_clock').get().quoted_at,tick);
  at++;market.advance();assert.equal(db.prepare('SELECT quoted_at FROM stock_quote_clock').get().quoted_at,at);
  assert.ok(installStockPressure(db).snapshot(at).get('A')>0);
 }finally{market?.close();db.close();}
});
