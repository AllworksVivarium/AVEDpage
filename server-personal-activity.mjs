// Ledger totals are cash flows, including refunds and game returns, not profit.
export function personalActivity(db,employeeId,now=new Date()) {
 const dayMs=86400000,shifted=new Date(now.getTime()+4*3600000);
 const date=shifted.toISOString().slice(0,10),end=Date.parse(date+'T00:00:00Z');
 const days=Array.from({length:5},(_,i)=>({date:new Date(end-(4-i)*dayMs).toISOString().slice(0,10),income:0,expense:0,count:0}));
 const rows=db.prepare(`SELECT date(created_at,'+4 hours') AS date,
  SUM(CASE WHEN delta>0 THEN delta ELSE 0 END) AS income,
  SUM(CASE WHEN delta<0 THEN -delta ELSE 0 END) AS expense,COUNT(*) AS count
  FROM balance_ledger WHERE employee_id=? AND delta<>0
  AND date(created_at,'+4 hours') BETWEEN ? AND ? GROUP BY date(created_at,'+4 hours')`).all(employeeId,days[0].date,date);
 const byDate=new Map(rows.map(row=>[row.date,row]));
 for(const day of days)Object.assign(day,byDate.get(day.date));
 const totals=days.reduce((sum,day)=>({income:sum.income+day.income,expense:sum.expense+day.expense}),{income:0,expense:0});
 const current=days.at(-1);
 return {timezone:'Asia/Shanghai',updatedAt:now.toISOString(),today:{...current,net:current.income-current.expense},totals,days};
}
