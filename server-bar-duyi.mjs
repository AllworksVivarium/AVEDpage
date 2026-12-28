import dialogueData from './public/bar-dialogue.js';
import {randomInt} from 'node:crypto';

const pick=items=>items.length?items[randomInt(items.length)]:null;
const barHour=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',hour:'2-digit',hourCycle:'h23'});
export const {duyi:duyiLines,water:duyiWaterLines}=dialogueData.defaults;

export function duyiBottleSipLine(drink,drinkFrom,random=randomInt,lines=duyiLines,managedProbability=false){
 if(drinkFrom!=='bottle'||!['bottled','spirits'].includes(drink?.menuGroup?.id)||!managedProbability&&random(3)!==0)return null;
 return lines.bottledBeer.length?lines.bottledBeer[random(lines.bottledBeer.length)]:null;
}

export function installDuyiDialogue({db,clock,recordLedger,lines:duyiLines=dialogueData.defaults.duyi,water=duyiWaterLines,originalLine=(key,text)=>text,managedProbability=false,onTouch=()=>{},random=randomInt}){
 db.exec(`CREATE TABLE IF NOT EXISTS bar_duyi_finished(order_id INTEGER PRIMARY KEY REFERENCES bar_orders(id) ON DELETE CASCADE,employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,drink_id TEXT NOT NULL,finished_at INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS bar_duyi_finished_recent ON bar_duyi_finished(employee_id,finished_at DESC);
 CREATE TABLE IF NOT EXISTS bar_duyi_water_lines(order_id INTEGER PRIMARY KEY REFERENCES bar_orders(id) ON DELETE CASCADE,employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,line TEXT NOT NULL);`);
 const touches=new Map(),receipts=new Map(),finishedVisits=new Map();let settlement=null;
 function beginVisit(id){finishedVisits.delete(id);touches.delete(id);}
 function visitFinished(id,event){let events=finishedVisits.get(id)||[];events=events.filter(item=>clock()-item.at<=300000);events.push(event);finishedVisits.delete(id);finishedVisits.set(id,events);while(finishedVisits.size>4096)finishedVisits.delete(finishedVisits.keys().next().value);return events;}
 function order({employeeId,orderId,drink,regular,containment,realName,rapid=false}){
  const prior=db.prepare('SELECT drink_id AS drinkId FROM bar_orders WHERE employee_id=? AND id<? ORDER BY id DESC LIMIT 1').get(employeeId,orderId);
  const recent=db.prepare('SELECT 1 FROM bar_orders WHERE employee_id=? AND drink_id=? AND id<? AND created_at>=? LIMIT 1').get(employeeId,drink.id,orderId,new Date(clock()-3*86400000).toISOString());
  const firstVisit=db.prepare('SELECT MIN(created_at) AS at FROM bar_orders WHERE employee_id=? AND id<?').get(employeeId,orderId)?.at;
  const usual=regular?.drinkId===drink.id;
  if(drink.id==='mineral-water'){
   const earlier=db.prepare('SELECT drink_id AS drinkId,id FROM bar_orders WHERE employee_id=? AND id<? ORDER BY id DESC LIMIT 200').all(employeeId,orderId);
   let count=1;for(const row of earlier){if(row.drinkId!=='mineral-water')break;count++;}
   const previousLines=db.prepare('SELECT line FROM bar_duyi_water_lines WHERE employee_id=? AND order_id<? ORDER BY order_id DESC LIMIT 30').all(employeeId,orderId).map(row=>row.line);
   const pool=count===1?water.first:count<=10?[...water.first,...water.secondToTenth,...water.count(count)]:[...water.afterTenth(count),...water.count(count)];
   const unused=pool.filter(line=>!previousLines.includes(line));const line=pick(unused.length?unused:pool);
   if(line)db.prepare('INSERT OR IGNORE INTO bar_duyi_water_lines(order_id,employee_id,line) VALUES(?,?,?)').run(orderId,employeeId,line);
   return {text:line,containment:false};
  }
  if(rapid)return {text:pick(duyiLines.rapidOrder),containment:false};
  if(usual)return {text:pick((containment?duyiLines.containmentRegular:duyiLines.regular)(regular.name)),containment};
  const pool=[...duyiLines.purchase(drink.name)];
  if(Number(drink.serving?.strength)>0)pool.push(...duyiLines.purchaseAlcohol);
  if(drink.menuGroup?.id==='cocktails')pool.push(...duyiLines.purchaseCocktail(drink.name));
  if(prior?.drinkId===drink.id)pool.push(...duyiLines.same);
  if(firstVisit&&Date.parse(firstVisit)<=clock()-2*86400000&&!recent&&(managedProbability||randomInt(3)===0))pool.push(...duyiLines.newDrink);
  if(drink.menuGroup?.id==='soft'||drink.menuGroup?.id==='jelly'){
   pool.push(...duyiLines.soft);
   if(['meitei-28','meitei-29'].includes(drink.id)||drink.menuGroup?.id==='jelly')pool.push(...duyiLines.work);
   if(drink.id==='meitei-30'){
    pool.push(...duyiLines.milk);
    const hour=Number(barHour.format(clock()));if(hour>=22||hour<4)pool.push(...duyiLines.milkNight);
   }
  }
  return {text:pick(pool),containment:false};
 }
 function finished({employeeId,orderId,drinkId,drinkName,otherGuests=[],topDrinkers=[]}){
  const inserted=db.prepare('INSERT OR IGNORE INTO bar_duyi_finished(order_id,employee_id,drink_id,finished_at) VALUES(?,?,?,?)').run(orderId,employeeId,drinkId,clock());
  if(!inserted.changes)return null;
  const rows=visitFinished(employeeId,{drinkId,at:clock()});
  const count=rows.length,hasOther=rows.some(row=>row.drinkId!=='mineral-water');
  if(count===10&&hasOther){
   const pool=duyiLines.ten,isLarge=text=>!!text&&originalLine('ten',text)==='*默默把你的杯子换成了更大的*';
   let text=pool.length?pool[random(pool.length)]:null;
   // This action has an additional half-chance; a rejected action never emits its effect.
   if(isLarge(text)&&random(2)!==0){const ordinary=pool.filter(line=>!isLarge(line));text=ordinary.length?ordinary[random(ordinary.length)]:null;}
   return {text,enlargeCup:isLarge(text)};
  }
  if(count>10&&hasOther){
   const rivals=otherGuests.filter(guest=>topDrinkers.some(top=>top.employeeId===guest.employeeId));
   const pool=[...duyiLines.finished];
   if(!otherGuests.length)pool.push(...duyiLines.repeatNone);
   for(const rival of rivals)pool.push(...duyiLines.repeatRival(rival.alias));
   return {text:pick(pool)};
  }
  if(count===5&&hasOther)return {text:pick(duyiLines.five)};
  if(count===3)return {text:pick(duyiLines.three)};
  // This pool currently has one line, so completion is deliberately occasional.
  return managedProbability||randomInt(3)===0?{text:pick(duyiLines.finished)}:null;
 }
 function touch({employeeId,part,requestId,at}){
  if(!['head','arms','body'].includes(part)||typeof requestId!=='string'||!/^[a-f0-9-]{36}$/.test(requestId))throw Error('触碰操作无效。');
  const received=clock(),now=Math.max(touches.get(employeeId)?.at||0,Math.min(received,Math.max(received-30000,Number.isFinite(at)?at:received))),key=employeeId+':'+requestId,cached=receipts.get(key);
  if(cached&&cached.until>now){if(cached.part!==part)throw Error('触碰操作无效。');return cached.value;}
  const entry=touches.get(employeeId)||{at:now,events:[],charging:false,warningClicks:0,chargedClicks:0,requests:new Map()};
  if(entry.requests.has(requestId))return entry.requests.get(requestId);
  entry.at=now;entry.events=entry.events.filter(item=>now-item.at<10000);entry.events.push({part,at:now});
  const repeated=entry.events.length;
  if(entry.chargedClicks===0){entry.charging=false;entry.warningClicks=0;}
  const head=part==='head',partLines=stage=>duyiLines[part+stage]||[];let line=null,justActivated=false;
  if(!entry.charging){
   if(repeated>=11){entry.charging=true;entry.warningClicks=repeated-10;justActivated=repeated<=12;line=pick(duyiLines.armsSix);}
   else if(repeated>=5)line=pick(partLines('Four'));
   else line=pick(head?[...duyiLines.head,...(repeated>1?duyiLines.headRepeat:[])]:partLines(''));
  }
  let charge=0;
  // All zones share one rolling 10-second window: 11–12 warn, 13 starts charging.
  if(entry.charging&&!justActivated&&entry.warningClicks<2){entry.warningClicks++;line=pick(duyiLines.armsSix);}
  else if(entry.charging&&!justActivated&&entry.warningClicks>=2){charge=entry.chargedClicks<15?100:entry.chargedClicks<40?1000:10000;if(settlement)settlement.charge+=charge;else recordLedger(employeeId,-charge,'Sloper 调酒师触碰费用');line=entry.chargedClicks===0?pick(duyiLines.firstPaidTouch):pick(duyiLines.paidTouch);entry.chargedClicks++;}
  const value={text:line,charge};entry.requests.set(requestId,value);if(entry.requests.size>256)entry.requests.delete(entry.requests.keys().next().value);touches.set(employeeId,entry);
  for(const [id,receipt] of receipts){if(receipt.until<=now)receipts.delete(id);else break;}
  receipts.set(key,{part,value,until:now+120000});while(receipts.size>4096)receipts.delete(receipts.keys().next().value);
  if(settlement)settlement.count++;else onTouch(charge);return value;
 }
 function batch(employeeId,items,beforeEach=()=>{}){
  const entry=touches.get(employeeId),prior=entry?{...entry,events:[...entry.events],requests:new Map(entry.requests)}:null;
  const saved=items.map(item=>[employeeId+':'+item.requestId,receipts.get(employeeId+':'+item.requestId)]);
  db.exec('SAVEPOINT bar_duyi_touches');settlement={charge:0,count:0};
  try{
   const results=items.map(item=>{beforeEach();return touch({...item,employeeId});}),{charge,count}=settlement;
   if(charge)recordLedger(employeeId,-charge,'Sloper 调酒师触碰费用');
   db.exec('RELEASE bar_duyi_touches');settlement=null;if(count)onTouch(charge,count);return results;
  }catch(error){db.exec('ROLLBACK TO bar_duyi_touches; RELEASE bar_duyi_touches');settlement=null;if(prior)touches.set(employeeId,prior);else touches.delete(employeeId);for(const [key,value] of saved){if(value)receipts.set(key,value);else receipts.delete(key);}throw error;}
 }
 return {order,finished,touch,batch,beginVisit,touchState(id){const entry=touches.get(id);return {events:entry?.events.map(item=>item.at)||[],charging:!!entry?.charging,warningClicks:entry?.warningClicks||0,chargedClicks:entry?.chargedClicks||0,requestIds:[...(entry?.requests.keys()||[])]};},resetTouch(id){touches.delete(id);}};
}
