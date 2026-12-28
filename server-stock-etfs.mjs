export const stockETFs=[
 {code:'AVED.FRONT',name:'前线行动组',components:['AVED.VIV','AVED.ANC']},
 {code:'AVED.SUPPLY',name:'后勤资源组',components:['AVED.MEM','AVED.RES','AVED.MED']}
];
// Equal-weight normalized department baskets. Shared constituent bases also
// preserve the basket value when the existing share-split migration runs.
export function syncStockETFs(db,at){
 const changed=[];
 for(const fund of stockETFs){
  const parts=fund.components.map(code=>db.prepare('SELECT s.price,b.price AS base FROM stock_prices s JOIN stock_market_bases b USING(code) WHERE s.code=?').get(code));
  if(parts.some(p=>!p||p.base<=0))continue;
  const price=Math.max(1,Math.round(320*parts.reduce((sum,p)=>sum+p.price/p.base,0)/parts.length));
  const old=db.prepare('SELECT price FROM stock_prices WHERE code=?').get(fund.code);
  db.prepare('INSERT INTO stock_prices(code,name,price,change,tick) VALUES(?,?,?,0,?) ON CONFLICT(code) DO UPDATE SET name=excluded.name,price=excluded.price,tick=excluded.tick').run(fund.code,fund.name,price,Math.floor(at/60000));
  changed.push({code:fund.code,open:old?.price??price,close:price});
 }
 return changed;
}
