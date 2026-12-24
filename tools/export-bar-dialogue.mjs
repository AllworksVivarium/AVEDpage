import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {duyiLines,duyiWaterLines} from '../server-bar-duyi.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const client=fs.readFileSync(path.join(root,'public/bar-ui.js'),'utf8');
const server=fs.readFileSync(path.join(root,'server-bar.mjs'),'utf8');
const clientCode=client.slice(client.indexOf(' const jiangGreetings='),client.indexOf(' let lastGreeting='));
const {dialogueProfiles}=new Function(`${clientCode}\nreturn {dialogueProfiles};`)();
const serverCode=server.slice(server.indexOf('const bartenderProfiles='),server.indexOf('const bartenderIds='));
const {bartenderProfiles}=new Function('duyiLines',`${serverCode}\nreturn {bartenderProfiles};`)(duyiLines);
const trigger={
 usualGreeting:'进门：已有常喝饮品时，加入时间问候候选',usualGreetings:'进门：已有常喝饮品时，加入时间问候候选',containmentUsualGreetings:'进门：收容身份且有常喝饮品；红字',pollutionGreetings:'进门：员工开启污染模式；红字',nightContainmentGreetings:'进门：收容身份且当班时间块为夜班；红字',
 smallTalk:'定时闲聊：页面可见、酒单关闭，约每两分钟',conditionalTalk:'定时闲聊：满足各句 when 条件后加入候选',coasterTalk:'定时闲聊：杯垫上有留言',albumTalk:'定时闲聊：正在播放 Analog Ambience',containmentTalk:'定时闲聊：场上有收容身份；红字',
 head:'点击立绘头部',arms:'点击立绘胳膊',water:'购买矿泉水',repeatWater:'连续再次购买矿泉水',soft:'购买对应软饮料',milk:'购买原味牛奶',coffee:'购买咖啡',energy:'购买能量饮料',rapidOrder:'上一杯仍在且一口未喝，五分钟内再次点单',rapidOrderOverEight:'五分钟内成功点单超过八杯；从第九杯起每次点单从此池抽取，覆盖普通点单台词',same:'连续购买同一饮品',
 cup:'保存非空杯型且当前无饮品',containmentCup:'收容身份保存非空杯型且当前无饮品；红字',finished:'喝完自己购买的当前饮品',finishedAlcohol:'喝完自己购买的酒精饮品',containmentFinished:'收容身份喝完饮品；红字',threeFinished:'五分钟内喝完第三杯',three:'五分钟内喝完第三杯',five:'五分钟内喝完第五杯且不全是矿泉水',ten:'五分钟内喝完第十杯且不全是矿泉水',repeatDrink:'五分钟内第十杯后继续喝完',repeatNone:'五分钟内第十杯后继续喝完，场上无其她客人',repeatRival:'五分钟内第十杯后继续喝完，场上有酒量榜前三客人',rankFirst:'饮酒后成为酒量榜第一，原榜已有其她人',
 song:'点歌成功，不限身份',songAnalog:'点播 Analog Ambience 专辑歌曲',songNocturne:'点播 Nocturne for Dramoir 专辑歌曲',containmentSong:'收容身份点歌；红字',regular:'购买自己的常喝饮品',containmentRegular:'收容身份购买自己的常喝饮品；红字',containmentRegularNamed:'收容身份购买自己的常喝饮品，填入真名；红字',containmentPurchase:'收容身份购买饮品；红字',purchase:'购买一般饮品',purchaseAlcohol:'购买酒精饮品',purchaseCocktail:'购买鸡尾酒',newDrink:'三天内首次购买该饮品，概率加入候选',work:'购买咖啡或能量果冻',milkNight:'22:00–03:59 购买原味牛奶',waterExtra:'购买第一瓶矿泉水',
 headRepeat:'重复点击头部',headFour:'十秒内第四次以上点击头部',headSix:'十秒内第六次以上点击头部的免费警告',armsFour:'十秒内第四次以上点击胳膊',armsSix:'十秒内第六次以上点击胳膊的免费警告',paidTouch:'警告之后每次成功扣费的点击',
 containmentGreetings:'收容身份进门；红字',album:'Analog Ambience 专辑相关台词（当前服务端未直接调用）',
 '矿泉水 first':'连续矿泉水计数为第一瓶；不重复近期已说台词','矿泉水 second':'连续矿泉水计数为第二瓶；与第一瓶候选合并','矿泉水 third':'连续矿泉水计数为第三瓶；与前两瓶候选合并','矿泉水 later':'连续矿泉水计数为第四瓶及以后；只从以下候选抽取'
};
const examples={regular:['{饮品名}'],containmentRegular:['{饮品名}'],containmentRegularNamed:['{饮品名}','{真名}'],purchase:['{饮品名}'],purchaseCocktail:['{饮品名}'],soft:['{饮品名}'],same:['{饮品名}'],repeatDrink:['{饮品名}'],repeatRival:['{其她客人}']};
const lines=[];
const add=(value)=>lines.push(value);
function bullets(values){for(const value of values||[])add(`- ${String(value).replaceAll('\n','<br>')}`);}
function field(key,value){
 let items=typeof value==='function'?value(...(examples[key]||['{饮品名}'])):value;
 if(!Array.isArray(items)||!items.length)return;
 add(`### ${key}｜${trigger[key]||'见代码触发条件'}`);add('');bullets(items);add('');
}
add('# Sloper 当前本地调酒师台词清单');add('');
add('由当前 `public/bar-ui.js`、`server-bar.mjs`、`server-bar-duyi.mjs` 提取。斜体动作的星号保留原始文本；运行时气泡会将成对星号之间的内容渲染为斜体。`{饮品名}`、`{真名}`、`{其她客人}`是动态值示例。各候选池内随机抽取，服务端事件台词可能按代码优先级覆盖同一操作的普通候选。');add('');
add('说明：定时闲聊须酒吧可见、酒单关闭；基础约每两分钟一次。普通进门问候按玩家设备时间选择；收容专属进门候选标红，污染模式进门也标红。酒量榜只统计酒精饮品的饮用量。');add('');
add('独一点击：十秒内同一部位第六次触发免费警告。之后开始收费，实际成功扣费的前 10 次各 100 ¤、接着 10 次各 1,000 ¤、之后每次 10,000 ¤，直至离开酒吧。成功扣费后改从 paidTouch 候选中抽一句。独一的「上一杯一口未喝就再次点单」台词优先于普通点单候选。');add('');
add('当前酒单没有名称为汽水、果汁或苏打水的商品；瓦尔的 soft 台词已接入对应名称条件，暂时不会出现。独一当前没有立绘，点击台词与扣费要等立绘可点击后才能实际触发。');add('');
const names=[['jiang-zhengyi','蔣正一'],['waer','德兰·瓦尔'],['afulei','阿芙蕾'],['duyi','独一']];
for(const [id,name] of names){
 const local=dialogueProfiles[id],remote=id==='duyi'?duyiLines:bartenderProfiles[id].lines;
 add(`## ${name}`);add('');
 add('### 分时进门问候｜进入酒吧且立绘加载后，按玩家设备时间抽一次');add('');
 for(const slot of local.greetings){add(`#### ${String(slot.from).padStart(2,'0')}:00–${String(slot.to-1).padStart(2,'0')}:59`);add('');bullets(slot.lines);add('');}
 add('### 本地气泡候选');add('');
 for(const [key,value] of Object.entries(local))if(key!=='greetings'&&key!=='conditionalTalk')field(key,value);
 if(local.conditionalTalk?.length){add(`### conditionalTalk｜${trigger.conditionalTalk}`);add('');for(const item of local.conditionalTalk)add(`- [${item.when}${item.red?'／红字':''}] ${item.line.replaceAll('\n','<br>')}`);add('');}
 add('### 服务端操作候选');add('');
 for(const [key,value] of Object.entries(remote))field(key,value);
 if(id==='duyi'){for(const [key,value] of Object.entries(duyiWaterLines))field(`矿泉水 ${key}`,typeof value==='function'?value(4):value);}
}
add('## 暂无台词的角色');add('');add('- 碧翠鲁特：暂无立绘和台词。');add('- 观觉：暂无立绘和台词。');add('');
const output=path.join(root,'docs','bar-dialogue-current-20261224.md');fs.writeFileSync(output,lines.join('\n'),'utf8');
console.log(output);
