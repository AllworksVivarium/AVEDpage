const FIVE_DAYS=5*86400000;

// A single high-water mark prevents old order IDs being reused after cleanup.
export function installBarOrderIds(db){
 db.exec('CREATE TABLE IF NOT EXISTS bar_order_ids(id INTEGER PRIMARY KEY CHECK(id=1),last_id INTEGER NOT NULL)');
 db.prepare('INSERT INTO bar_order_ids VALUES(1,?) ON CONFLICT(id) DO UPDATE SET last_id=MAX(last_id,excluded.last_id)').run(db.prepare('SELECT COALESCE(MAX(id),0) AS n FROM bar_orders').get().n);
 return ()=>Number(db.prepare('UPDATE bar_order_ids SET last_id=MAX(last_id,(SELECT COALESCE(MAX(id),0) FROM bar_orders))+1 WHERE id=1 RETURNING last_id').get().last_id);
}

export function installBarRetention({db,clock,dayFor}){
 db.exec(`CREATE INDEX IF NOT EXISTS bar_orders_retention ON bar_orders(created_at,id);
  CREATE INDEX IF NOT EXISTS bar_sips_retention ON bar_sips(created_at,id);
  CREATE INDEX IF NOT EXISTS bar_sips_order_retention ON bar_sips(order_id,created_at);
  CREATE INDEX IF NOT EXISTS bar_pours_retention ON bar_pours(created_at,id)`);
 const expired=db.prepare(`SELECT o.id,o.employee_id AS employeeId FROM bar_orders o
  WHERE o.created_at<?
  AND NOT EXISTS(SELECT 1 FROM bar_sips s WHERE s.order_id=o.id AND s.created_at>=?)
  AND NOT EXISTS(SELECT 1 FROM bar_table_state t JOIN bar_servings v ON v.order_id=o.id
   WHERE t.employee_id=o.employee_id AND t.last_seen>=? AND v.remaining_ml>0
   AND o.id>t.cleared_through AND o.id=(SELECT MAX(id) FROM bar_orders WHERE employee_id=o.employee_id))
  ORDER BY o.created_at,o.id LIMIT 500`);
 function prune(){
  const cutoff=clock()-FIVE_DAYS;
  db.exec('SAVEPOINT bar_retention');
  try{
   db.prepare('UPDATE bar_order_ids SET last_id=MAX(last_id,(SELECT COALESCE(MAX(id),0) FROM bar_orders)) WHERE id=1').run();
   // Preserve references before deleting their parents; these do not have FK constraints.
   const rows=expired.all(new Date(cutoff).toISOString(),cutoff,clock()-30*60000);
   for(const row of rows){db.prepare('UPDATE bar_gifts SET order_id=NULL WHERE order_id=?').run(row.id);db.prepare('DELETE FROM bar_orders WHERE id=?').run(row.id);}
   db.prepare('DELETE FROM bar_sips WHERE id IN (SELECT id FROM bar_sips WHERE created_at<? ORDER BY created_at,id LIMIT 500)').run(cutoff);
   db.prepare('DELETE FROM bar_pours WHERE id IN (SELECT id FROM bar_pours WHERE created_at<? ORDER BY created_at,id LIMIT 500)').run(cutoff);
   db.prepare('DELETE FROM bar_drink_daily WHERE day<?').run(dayFor(cutoff));
   for(const table of ['bar_jiang_finished','bar_waer_finished','bar_duyi_finished'])db.prepare(`DELETE FROM ${table} WHERE finished_at<?`).run(cutoff);
   db.exec('RELEASE bar_retention');return rows.map(row=>row.employeeId);
  }catch(error){db.exec('ROLLBACK TO bar_retention; RELEASE bar_retention');throw error;}
 }
 return {prune};
}
