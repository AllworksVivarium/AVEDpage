import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {personalActivity} from '../server-personal-activity.mjs';

test('five-day cash flow respects Shanghai 04:00 rollover, zero days and employee isolation',()=>{
 const db=new DatabaseSync(':memory:');
 try{
  db.exec('CREATE TABLE balance_ledger(employee_id INTEGER,delta INTEGER,created_at TEXT)');
  const insert=db.prepare('INSERT INTO balance_ledger VALUES(?,?,?)');
  for(const row of [[1,100,'2026-12-28 19:59:59'],[1,300,'2026-12-28 20:00:00'],[1,-40,'2026-12-29T01:00:00.000Z'],[1,999,'2026-12-24 19:59:59'],[1,50,'2026-12-24 20:00:00'],[2,9000,'2026-12-29 01:00:00'],[1,0,'2026-12-29 02:00:00']])insert.run(...row);
  const summary=personalActivity(db,1,new Date('2026-12-29T03:00:00Z'));
  assert.equal(summary.days.length,5);
  assert.equal(summary.days[0].date,'2026-12-25');
  assert.deepEqual(summary.today,{date:'2026-12-29',income:300,expense:40,count:2,net:260});
  assert.deepEqual(summary.totals,{income:450,expense:40});
  assert.equal(summary.days[1].income,0);
  const beforeRollover=personalActivity(db,1,new Date('2026-12-28T19:59:59Z'));
  assert.equal(beforeRollover.today.date,'2026-12-28');
  assert.equal(personalActivity(db,1,new Date('2026-12-28T20:00:00Z')).today.date,'2026-12-29');
  assert.equal(personalActivity(db,3,new Date('2026-12-29T03:00:00Z')).today.net,0);
 }finally{db.close();}
});

test('five-day window crosses years without relying on host timezone',()=>{
 const db=new DatabaseSync(':memory:');
 try{
  db.exec('CREATE TABLE balance_ledger(employee_id INTEGER,delta INTEGER,created_at TEXT)');
  const summary=personalActivity(db,1,new Date('2026-12-31T20:00:00Z'));
  assert.deepEqual(summary.days.map(day=>day.date),['2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01']);
 }finally{db.close();}
});
