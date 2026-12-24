import {randomInt} from 'node:crypto';

const pick=items=>items.length?items[randomInt(items.length)]:null;
const barHour=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',hour:'2-digit',hourCycle:'h23'});
const waterFirst=['很好。我也是在酒吧从不喝酒的类型。','多喝热水。','多喝冷水。','多喝开水。','多喝冰水。','多喝水。','这杯免费。','喝水也算来过酒吧了。','请允许我为您隆重介绍今晚专属于您的特调——风味纯粹、后劲为零的：水。','隆重登场。成分：水。产地：Sloper。','大师之作。请勿摇晃，直接咽下。','已为您郑重取出。祝您今晚成功解渴。','本店销量最稳定、投诉率最低的传奇单品。','不需要摇晃，不需要装饰，甚至不需要我调酒。'];
const waterCount=count=>[`第${count}瓶。`,`好的，第${count}瓶。`,`嗯。第${count}瓶。`];
const waterSecondToTenth=['水。','看来今天是补水日。','很高兴您热爱喝水。','同样的配方，同样的分寸。很高兴本店的招牌水准始终如一。','请吧，酒吧里最健康的人。','水。喝。','还想喝吗？'];
const waterAfterTenth=count=>['您的水，一如既往。','您可以站到我这里来。这里有水龙头。','请允许我再次……算了，这是水。','我已经放弃思考了。','祝您身体健康。真的。','塑料瓶回收箱在门口。不能卖钱。','您自己数着点。','蒋正一会为您鼓掌的。','恭喜，您马上就能和自来水厂签合同了。','顺便一提，厕所出门右转。','谢谢您照顾我这种懒得调酒的员工。',`第${count}瓶。需要我给您鼓个掌吗？`,'继续，我看您什么时候能喝饱。','您知道饮用水过多也会导致水中蠧吗？','Sloper 改行做水厂了。','很高兴您依然保持着对 H₂O 如此纯粹且毫无动摇的忠诚。','要不要我直接搬一箱过来？','本店最忠实的饮水机用户。'];
export const duyiWaterLines={first:waterFirst,secondToTenth:waterSecondToTenth,afterTenth:waterAfterTenth,count:waterCount};

export const duyiLines={
 containmentGreetings:['哦，是你。一位一如既往“普通”的客人。','是你啊。','我已经收到你要来访的信息了。','想破坏的话请便，请选择我不在值班的班次。这样大家都会轻松一点。','Sloper原则上只欢迎普通员工，遗憾的是我没有原则。','*叹气*为什么不是蔣正一值班……','等我下班了，你想把万业携生掀了都行。','你想知道Sloper的监控死角吗？在那里做什么都没人能追责，有一位匿名顾客很乐意告诉你哦。当然，不是我。','欢迎光临。热烈祝贺您在万业携生最尊重收容物之人的当班时刻进入Sloper。'],
 cup:['想喝什么？','喝点什么？','请点单吧。','点吧。'],
 regular:name=>[`不出所料。${name}。`,`${name}。嗯，很好。`,`我猜到了，你会点${name}。`],
 containmentRegular:name=>[`不出所料。${name}。`,`${name}。嗯，很好。`,`我猜到了，你会点${name}。`],
 purchase:name=>[`您的${name}，殿下。`,`${name}。`,`${name}已送达。`,'这杯是你的。','久等。虽然说也没有很久。'],
 purchaseAlcohol:['这杯应该不错。虽然我自己一次也没尝过。'],
 purchaseCocktail:name=>[`您的${name}按配方调好了。至于好不好喝，就看您自己的口味了。`],
 same:['又是它。看来相处得不错。','你的选择很稳定。'],
 newDrink:['今天换口味了？','哦。全新选择。'],
 soft:['我全力支持在酒吧只喝无酒精饮料的行为。','终于有人和我站在一边了。请慢用。','明智的选择。'],
 work:['今天要加班？','请。看起来像工作日的味道。','啊，工作日的味道。祝您摄取的咖啡因能成功战胜生理极限，也祝您的部长能看到这份感天动地的付出。'],
 milk:['要加热吗？','要放糖吗？','真的要在酒吧喝牛奶吗？好吧。'],
 milkNight:['您的晚安牛奶。晚安的部分需要您的配合。'],
 finished:['感觉如何？','看来这杯还算合你胃口。'],
 three:['多喝点。','已经第三杯了。告诉你一声。'],
 five:['你很渴吗？','Sloper什么时候开的竞速喝酒项目？','这个速度，我的冰有点白放了。','……你是在刷某种我没有见过的指标吗？','喝慢点。万一您真在吧台上喝出点什么需要写进事故报告的状况，我可还要花五分钟假装很震惊呢。'],
 rapidOrder:['如果您只是想通过清空余额来证明自己对万业携生货币体系的信任，其实直接转到我账上会更高效一点。','行吧。上一杯还没动呢。','收藏家？','上一杯的冰块算是白死了。','这也算一种消费方式。','嘴唇是忘记怎么用了吗？','看来您只是喜欢听我接单的声音。','既然上一杯被您冷落得如此彻底，那这杯新来的大概也已经预见了自己的命运。请吧，祝您的新欢和旧爱在吧台上和平共处。'],
 bottledBeer:['哦。对瓶吹。','狂放的喝法。','豪迈的喝法。','省了一个需要洗的杯子。谢谢您体谅我的工作量。','您如此果断地摒弃了所有毫无必要、纯属自我感动的人类社交礼仪，直接以最原始的方式完成液体摄入行为，这种返璞归真的效率确实令人肃然起敬。'],
 rankFirst:['榜首换人了。恭喜。我原本以为这种毫无意义的战斗还会再持续一阵子。','恭喜登顶。用这么多酒精堆出来的第一名，含金量虽然约等于零，但胜在足够直观，非常符合人类对“毫无意义的成就感”的朴素追求。','哦，榜单第一。您真是 Sloper 不可多得的忠实客户，如果Sloper能够评选VIC客户，我一定第一个投您一票。'],
 waterExtra:['真是了不起的克制力。在琳琅满目的酒单面前，您毫不犹豫地选择了最不需要我动用任何职业技能的那一项，谢谢您体谅我的工作量。真心的。'],
 ten:['*看了看空杯，又看了看你*','*沉默着把所有鸡尾酒都调了一遍*','你赢了。无论你在和什么比赛，你都赢了。','*默默把你的杯子换成了更大的*'],
 repeatNone:['你在和某个不存在的人拼酒吗？'],
 repeatRival:name=>[`你在和${name}拼酒吗？`,`${name}知道这场比赛已经开始了吗？`],
 head:['我脸上有酒单？','别碰。'],
 headRepeat:['我头上没有按钮。','……唉。'],
 headFour:['我要上报工伤。'],
 headSix:['我说了，别碰。'],
 arms:['……','袖子弄皱了。','……请和调酒师保持适当的社交距离。'],
 armsFour:['有什么事直接说。'],
 armsSix:['再碰下去，我就要开始收费了。'],
 paidTouch:['啊，真荣幸，我的存在居然能让您如此爱不释手。','感谢您为 Sloper 的营业额做出的微薄贡献，您每一次充满好奇心的点击，都在让Sloper离发得出工资又近了一小步。','您的手指看起来很有主见，完全不受理智约束；既然这么喜欢按，不如顺便把本月的服务费也一并结清吧。','看来您今天心情很不错，连“挨骂并付钱”这种小众癖好都愿意大方买单了。','真是难得，在万业携生这种地方，居然还有人愿意为毫无实质回报的触碰持续投资，建议申报年度最佳慈善家。','如果您觉得这笔钱花得冤枉，欢迎去投诉我——顺便一提，Sloper乃至整个万业携生的投诉中心也是我在受理。','很遗憾，这笔钱不会进我的口袋。Sloper连发薪水都靠画饼，您这算是替公司做公益了。','您这是在给我的下一次复活提前攒香火钱吗？那我可就心安理得地收下了。','您可以继续，还有很多账户上都有负债。等您把余额点空，我大概会勉强给您一个“非常感动”的眼神。','金钱的声音。'],
 song:['真是豪掷千金啊。','有品。'],
 album:['很多人认为这首专辑的很多歌都像鬼叫，但我认为它自有一番风味，您觉得呢？','您听不下去可以点播别的歌曲的。这张专辑就是为此而生的。']
};

export function duyiBottleSipLine(drink,drinkFrom,random=randomInt){
 if(drinkFrom!=='bottle'||!['bottled','spirits'].includes(drink?.menuGroup?.id)||random(3)!==0)return null;
 return duyiLines.bottledBeer[random(duyiLines.bottledBeer.length)];
}

export function installDuyiDialogue({db,clock,recordLedger}){
 db.exec(`CREATE TABLE IF NOT EXISTS bar_duyi_finished(order_id INTEGER PRIMARY KEY REFERENCES bar_orders(id) ON DELETE CASCADE,employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,drink_id TEXT NOT NULL,finished_at INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS bar_duyi_finished_recent ON bar_duyi_finished(employee_id,finished_at DESC);
 CREATE TABLE IF NOT EXISTS bar_duyi_water_lines(order_id INTEGER PRIMARY KEY REFERENCES bar_orders(id) ON DELETE CASCADE,employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,line TEXT NOT NULL);`);
 const touches=new Map();
 function order({employeeId,orderId,drink,regular,containment,realName,rapid=false}){
  const prior=db.prepare('SELECT drink_id AS drinkId FROM bar_orders WHERE employee_id=? AND id<? ORDER BY id DESC LIMIT 1').get(employeeId,orderId);
  const recent=db.prepare('SELECT 1 FROM bar_orders WHERE employee_id=? AND drink_id=? AND id<? AND created_at>=? LIMIT 1').get(employeeId,drink.id,orderId,new Date(clock()-3*86400000).toISOString());
  const firstVisit=db.prepare('SELECT MIN(created_at) AS at FROM bar_orders WHERE employee_id=? AND id<?').get(employeeId,orderId)?.at;
  const usual=regular?.drinkId===drink.id;
  if(drink.id==='mineral-water'){
   const earlier=db.prepare('SELECT drink_id AS drinkId,id FROM bar_orders WHERE employee_id=? AND id<? ORDER BY id DESC LIMIT 200').all(employeeId,orderId);
   let count=1;for(const row of earlier){if(row.drinkId!=='mineral-water')break;count++;}
   const previousLines=db.prepare('SELECT line FROM bar_duyi_water_lines WHERE employee_id=? AND order_id<? ORDER BY order_id DESC LIMIT 30').all(employeeId,orderId).map(row=>row.line);
   const pool=count===1?[...waterFirst,...duyiLines.waterExtra]:count<=10?[...waterFirst,...duyiLines.waterExtra,...waterSecondToTenth,...waterCount(count)]:[...waterAfterTenth(count),...waterCount(count)];
   const unused=pool.filter(line=>!previousLines.includes(line));const line=pick(unused.length?unused:pool);
   db.prepare('INSERT OR IGNORE INTO bar_duyi_water_lines(order_id,employee_id,line) VALUES(?,?,?)').run(orderId,employeeId,line);
   return {text:line,containment:false};
  }
  if(rapid)return {text:pick(duyiLines.rapidOrder),containment:false};
  if(usual)return {text:pick((containment?duyiLines.containmentRegular:duyiLines.regular)(regular.name)),containment};
  const pool=[...duyiLines.purchase(drink.name)];
  if(Number(drink.serving?.strength)>0)pool.push(...duyiLines.purchaseAlcohol);
  if(drink.menuGroup?.id==='cocktails')pool.push(...duyiLines.purchaseCocktail(drink.name));
  if(prior?.drinkId===drink.id)pool.push(...duyiLines.same);
  if(firstVisit&&Date.parse(firstVisit)<=clock()-2*86400000&&!recent&&randomInt(3)===0)pool.push(...duyiLines.newDrink);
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
  const rows=db.prepare('SELECT drink_id AS drinkId FROM bar_duyi_finished WHERE employee_id=? AND finished_at>=? ORDER BY finished_at DESC,order_id DESC LIMIT 50').all(employeeId,clock()-300000);
  const count=rows.length,hasOther=rows.some(row=>row.drinkId!=='mineral-water');
  if(count===10&&hasOther){const text=pick(duyiLines.ten);return {text,enlargeCup:text==='*默默把你的杯子换成了更大的*'};}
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
  return randomInt(3)===0?{text:pick(duyiLines.finished)}:null;
 }
 function touch({employeeId,part,requestId}){
  if(!['head','arms','body'].includes(part)||typeof requestId!=='string'||!/^[a-f0-9-]{36}$/.test(requestId))throw Error('触碰操作无效。');
  const now=clock(),entry=touches.get(employeeId)||{at:now,events:[],charging:false,warningClicks:0,chargedClicks:0,requests:new Map()};
  if(entry.requests.has(requestId))return entry.requests.get(requestId);
  entry.at=now;entry.events=entry.events.filter(item=>now-item.at<10000);entry.events.push({part,at:now});
  const repeated=entry.events.length;
  const head=part==='head';let line=null,justActivated=false;
  if(!entry.charging){
   if(repeated>=9){entry.charging=true;justActivated=true;line=pick(head?duyiLines.headSix:duyiLines.armsSix);}
   else if(repeated>=5)line=pick(head?duyiLines.headFour:duyiLines.armsFour);
   else if(part!=='body')line=pick(head?[...duyiLines.head,...(repeated>1?duyiLines.headRepeat:[])]:duyiLines.arms);
  }
  let charge=0;
  // The ninth click enters the final warning tier. Clicks 10–12 repeat one warning across all portrait zones.
  if(entry.charging&&!justActivated&&entry.warningClicks<3){entry.warningClicks++;line='再摸下去，我要开始扣费了。';}
  else if(entry.charging&&entry.warningClicks>=3){charge=entry.chargedClicks<15?100:entry.chargedClicks<40?1000:10000;recordLedger(employeeId,-charge,'Sloper 调酒师触碰费用');entry.chargedClicks++;line=pick(duyiLines.paidTouch);}
  const value={text:line,charge};entry.requests.set(requestId,value);if(entry.requests.size>100)entry.requests.delete(entry.requests.keys().next().value);touches.set(employeeId,entry);return value;
 }
 return {order,finished,touch,resetTouch(id){touches.delete(id);}};
}
