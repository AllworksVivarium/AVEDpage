/* Server-backed room. Cups are personal daily orders; other guests are real SSE connections. */
window.AVEDBar=function({api,esc,getUser,onBalance,onExit}){
 const nav=document.createElement('button');nav.type='button';nav.className='nav-tab-btn w-full px-3 py-3 flex items-center gap-3 opacity-80 hover:opacity-100 text-left cursor-pointer transition';nav.dataset.nav='bar';nav.title='Sloper';nav.setAttribute('aria-label','Sloper');nav.innerHTML='<span class="sidebar-symbol" aria-hidden="true"></span><span class="sidebar-label truncate">Sloper</span>';
 document.querySelector('[data-nav=casino]').after(nav);
 const root=document.createElement('section');root.className='bar-room bar-night';root.hidden=true;root.setAttribute('aria-label','Sloper 酒吧');root.innerHTML=`<header class="bar-header"><button type="button" class="bar-exit" data-bar-exit>← 离开</button><div class="bar-brand"><b>Sloper</b><small>AFTER HOURS / AVED</small></div><span class="bar-online"><i></i><span data-bar-online>— 人在座</span></span><button type="button" data-bar-music aria-label="播放酒吧音乐" title="酒吧音乐">♫</button><section class="bar-sound-panel" data-bar-sound-panel aria-label="酒吧声音设置" hidden><label class="bar-sound-switch"><span>背景音乐</span><input type="checkbox" data-bar-music-enabled aria-label="背景音乐"></label><label class="bar-sound-level">音乐音量<input type="range" min="0" max="100" value="35" data-bar-volume aria-label="酒吧音乐音量"></label><div class="bar-sound-effects"><label class="bar-sound-switch"><span>进门铃声</span><input type="checkbox" data-bar-sfx="door" aria-label="进门铃声"></label><label class="bar-sound-switch"><span>消息提示声</span><input type="checkbox" data-bar-sfx="message" aria-label="消息提示声"></label><label class="bar-sound-switch"><span>他人的碰杯声</span><input type="checkbox" data-bar-sfx="others" aria-label="他人的碰杯声"></label><label class="bar-sound-level">提示音量<input type="range" min="0" max="100" data-bar-sfx-volume aria-label="酒吧提示音量"></label></div></section></header>
 <div class="bar-scene"><div class="bar-visuals"><div class="bar-stage"><img class="bar-background" src="/assets/bar/background.png" alt="像素酒吧的酒柜"><img class="bar-neon" src="/assets/bar/background.png" alt="" aria-hidden="true"><img class="bar-npc" hidden alt="今日值班调酒师"><img class="bar-counter" src="/assets/bar/counter.png" alt="" aria-hidden="true"></div><div class="bar-scene-caption">ON DUTY<span data-bar-npc>值班调酒师</span><button type="button" data-bar-switch hidden aria-label="切换调酒师">切换 ↻</button></div><div class="bar-bubble" data-bar-bubble hidden></div><div class="bar-glasses" data-bar-glasses></div></div><div class="bar-scene-bottom"><button type="button" data-bar-drink-button>喝一口</button><button type="button" data-bar-glassware>选杯</button><button type="button" class="bar-order-button" data-bar-menu>翻开酒单 ↗</button></div></div>
 <section class="bar-chat" aria-label="酒吧公共聊天"><header class="bar-chat-header"><b>吧台闲聊</b><div class="bar-cheers-invite" data-bar-cheers hidden aria-live="polite"></div></header><div class="bar-log" data-bar-log role="log" aria-label="酒吧聊天记录" aria-live="polite"><button type="button" data-bar-more hidden>调阅更早的闲聊</button><div data-bar-messages><p class="bar-chat-empty">吧台已经擦好了。<br>第一句话，想说什么？</p></div></div><form class="bar-chat-form"><select name="identityMode" aria-label="聊天身份"><option value="anonymous">匿名</option><option value="real">实名</option></select><textarea name="message" rows="1" maxlength="300" aria-label="酒吧消息" placeholder="说点什么吧……"></textarea><button type="submit">发送</button><p class="bar-feedback" data-bar-feedback role="status" hidden></p></form></section>
 <dialog class="bar-menu-dialog" aria-label="酒吧酒单"><header><div><h2>想喝点什么？</h2><small>THE COUNTER / DRINK MENU</small></div><button type="button" data-bar-menu-close aria-label="关闭酒单">×</button></header><p class="bar-menu-intro">余额 <strong data-bar-balance>—</strong></p><div class="bar-menu-tools"><button type="button" data-bar-coaster>杯垫留言</button><button type="button" data-bar-ranking>饮酒榜</button><button type="button" data-bar-tolerance>酒量设定</button></div><section class="bar-menu-cups" aria-label="选杯" data-bar-cups-menu hidden></section><section class="bar-menu-grid" data-bar-menu-grid></section><section class="bar-order-confirm" data-bar-confirm hidden><p data-bar-order-text></p><div><button type="button" data-bar-order-cancel>再看看</button><button type="button" class="bar-buy" data-bar-buy>确认点单</button></div></section></dialog>`;
 document.body.append(root);
 const $=selector=>root.querySelector(selector),menu=$('.bar-menu-dialog'),log=$('[data-bar-log]'),messages=$('[data-bar-messages]'),feedback=$('[data-bar-feedback]');
 let open=false,version=0,source=null,snapshot=null,drinks=[],activeGroup=null,returnHash='#/profile',welcomeTimer=0,bubbleTimer=0,chatterTimer=0,olderBusy=false,nextBefore=null,paginationStarted=false,selection=null,buying=false,pendingOrder=null,chatBusy=false,layout='';
 const familyBar=document.createElement('div');familyBar.className='bar-family-heading';familyBar.hidden=true;familyBar.innerHTML='<button type="button" data-bar-group-back>← 返回酒单</button><strong data-bar-group-name></strong>';menu.querySelector('[data-bar-cups-menu]').before(familyBar);
 familyBar.querySelector('button').onclick=()=>{if(!buying)showGroup(null);};
 const stored=(key,fallback)=>{try{return localStorage.getItem(key)??fallback;}catch{return fallback;}};let muted=stored('aved_bar_music_muted',stored('aved_sfx_v1','on')==='off'?'true':'false')==='true';const mayPlayMusic=()=>open&&!root.hidden&&location.hash==='#/bar';const music=AVEDBarAudio({canPlay:mayPlayMusic,getPreviewHost:()=>root.querySelector('[data-juke-local-preview]'),onTrack:track=>root.dispatchEvent(new CustomEvent('aved-bar-track-change',{detail:track})),onPreviewTrack:track=>root.dispatchEvent(new CustomEvent('aved-bar-preview-change',{detail:track})),onError:()=>{muted=true;paintMusic();tell('音乐暂时无法播放。');}});let volume=Math.max(0,Math.min(100,Number(stored('aved_bar_volume','35'))||0));music.volume(volume);$('[data-bar-volume]').value=volume;$('[data-bar-volume]').oninput=e=>{volume=Number(e.target.value);music.volume(volume);try{localStorage.setItem('aved_bar_volume',String(volume));}catch{}};
 const identity=$('[name=identityMode]');identity.onchange=()=>{const id=getUser()?.id;if(id)try{localStorage.setItem('aved_bar_identity_'+id,identity.value);}catch{}};
 const personal=AVEDBarPersonal({root,api,esc,onChange:data=>{if(!open||!snapshot)return;snapshot.barPreferences=data.barPreferences;if(data.myDrink!==undefined)snapshot.myDrink=data.myDrink;paintGlasses();play.receive(snapshot);hospitality.receive();if(data.bartenderLine)bubble(data.bartenderLine,5000);}});
 const notifications=AVEDBarNotifications({root,nav,api,getUser,isOpen:()=>open&&!root.hidden&&location.hash==='#/bar'});
 const play=AVEDBarPlay({root,api,esc,getSnapshot:()=>snapshot?{...snapshot,menu:drinks}:null,getIdentity:()=>identity.value,apply:data=>receive(data),onError:message=>tell(message)});
 let giftTarget=null,selectedRoundId=null;
 const payment=document.createElement('p');payment.className='bar-host-payment';payment.hidden=true;payment.innerHTML='<span></span><label><input type="checkbox" aria-label="使用全场买单" checked>由请客人买单</label>';menu.querySelector('.bar-menu-intro').after(payment);
 const hospitality=AVEDBarHospitality({root,api,esc,getSnapshot:()=>snapshot?{...snapshot,menu:drinks}:null,getIdentity:()=>identity.value,apply:data=>receive(data),openMenu:person=>openMenu(person),onCheers:person=>inviteCheers(person),onError:message=>tell(message)});
 const extras=AVEDBarExtras({root,api,esc,getSnapshot:()=>snapshot?{...snapshot,menu:drinks}:null,getIdentity:()=>identity.value,apply:data=>receive(data),onPreview:track=>music.preview(track),onPreviewStop:()=>music.stopPreview(),onPlayback:(request,serverTime)=>{if(snapshot)music.configure({...snapshot.music,request,serverTime});paintMusic();}});
 $('[data-bar-drink-button]').onclick=()=>play.sip();
 const money=n=>'¤ '+Number(n||0).toLocaleString();
 let cheersBusy=false,cheersAsking=false,cheersTimer=0,receivedAt=0;const seenCheers=new Set(),splashTimers=new Set();
 const tell=text=>{feedback.textContent=text;feedback.hidden=!text;};
 // Device-local time; greetings and chatter never enter the shared chat stream.
 const jiangGreetings=[
  {from:0,to:5,lines:['还不休息吗？……我？受人所托，忠人之事。','加班了吗？无论如何，辛苦了。看看要喝什么吧。','这个点还醒着啊。喝点什么？']},
  {from:5,to:11,lines:['早上好，这个点，最好不要喝酒，看点其它的吧。','早，吃早餐了吗？注意健康饮食！','早上好。早饭吃了什么？']},
  {from:11,to:14,lines:['中午好，找个位置坐吧，需要的话，可以小憩一会。','中午好，记得吃午饭，可以看一下今日午餐特供套餐。','中午好，今天上午怎么样？']},
  {from:14,to:18,lines:['下午好，上班摸鱼不要被上头发现哦。尤其是我们部门的。','下午好。','下午好，欢迎来Sloper。','下午好，今天的工作都完成了吗？']},
  {from:18,to:22,lines:['晚上好，欢迎来 Sloper。需要什么？','晚上好，今天如何？','记得吃晚饭，希望你不要慊我唠叨，健康的身体才能更好地生活。','晚上好，吃过晚饭了吗？','来了，今天想喝点什么？','不早了，坐一会儿早点休息吧。']},
  {from:22,to:24,lines:['工作结束了吗，辛苦了。','酒精并不适合用于助眠，希望你酌情饮用。','深夜了，早点休息。','夜深了，想喝点什么？']}
 ];
 const waerGreetings=[
  {from:0,to:5,lines:['哈喽～这么晚来喝酒是有什么心事吗？抱歉，我只是想关心你：p','晚上好！想喝什么？我帮你加双倍糖浆！','快点一杯需要手切冰的，我给你展示一下我的技术～！']},
  {from:5,to:11,lines:['*打哈欠*\n好困…你快说点什么有意思的事给我听…..我要…睡着了……..Zzz…………','呀吼～你看起来好困，昨天几点睡的？','早饭吃了什么？……嗯…该不会你没吃早饭就过来了！？？']},
  {from:11,to:14,lines:['中午好——诶，你不午睡的吗？','听说今天的食堂有炸鸡翅，可惜是我轮午班……\n*凑近**小声*你能不能帮我去拿几个鸡翅？','*打哈欠*\n…大中午的过来喝酒吗？哈哈，那很有生活了。']},
  {from:14,to:18,lines:['*嚼*    *手伸进塑料袋的哗啦声*\n啊，你来啦？下午好——','哎，你下午跑过来Sloper不会被部长发现旷工吗？','下午好，欢迎来Sloper！每次见到你就会心情变好，要多来找我聊天啊～','唉，嘴巴有点闲，你稍等下啊，别急。我先给自己来一杯卡西斯乌龙……*豪饮的声音*']},
  {from:18,to:22,lines:['哎呀，欢迎光临Sloper。今晚想喝点什么？','晚上好～今天过得开心吗？','吃晚饭了吗？没吃的话我可以帮你下单能量果冻哦。','好想吃炸鸡翅炖牛腩五花肉草莓冰糖葫芦牛肉拉面羊肉汤金枪鱼寿司紫苏蝶鱼边炸玉米烤板筋扎洋葱圈炸鸡块……呃，不好意思，你刚刚下单了？我这就去……','嗨↘️呀↗️….为什么Sloper没有冰激凌服务…我好想吃冰激凌……*叹气*晚上好。','*惆怅*你终于来见我了。\n…不闹了！你想喝点什么？']},
  {from:22,to:24,lines:['工作辛苦了——我先帮你倒杯冰水哦。','*拍掉手上的食物碎屑*\n好了，你想下单什么？','虽然是该睡觉的时间了，但我一眼看出你在此时不想睡觉！我猜的对不对？哦对，你想来点什么？','晚—上—好——能不能帮我问问小蒋啥时候来跟我换班啊？你要是收容部的就当我没说。\n唉，说吧，你想喝点什么？']}
 ];
 const dialogueProfiles={
  'jiang-zhengyi':{
   greetings:jiangGreetings,
   usualGreeting:name=>`老样子？${name}。`,
   smallTalk:['闲来无事，可以看看纸杯垫。','业绩？没有这种东西，不过不用担心我的薪酬。','（翻看值班表）','为什么经常看见我？因为上次赌约输得还挺惨的。','唉，就连我也无法忍受继续在这值班了。','有些时候，也会稍微羡慕一下在普通世界生活的“我”。','（擦杯子）','忘记补货了。','喝矿泉水也很不错。','你看过纸杯垫上面的字了吗？'],
   conditionalTalk:[{when:'crowd',line:'今天这里还挺热闹的。'},{when:'alcohol',line:'还是要少喝点酒。'}]
  },
  waer:{
   greetings:waerGreetings,
   usualGreeting:name=>`还是${name}吗？哼哼，我就知道。`,
   smallTalk:['你觉不觉得我们Sloper应该加一台卡拉OK机？到时候大家一起唱歌多开心啊。哎，绝对不是我想唱。','*骰子撞击声*\n….嗨呀——！什么手气！','*翻看值班表*\n哇…老蒋什么意思给我排这么多早班！！','你有没有点过歌？Nocturne for Dramoir那张歌单品味很好哦，调酒师倾情力荐！！','*哼歌声*\n你猜猜我刚刚哼的是什么歌！……哎，猜一下嘛，就是Sloper的点歌单里的！','你想摸摸我的脑袋吗？同事们都说摸完心情会变好哦～免费服务！\n诶，你问为什么？那当然是我看穿了你隐藏之下的脆弱和敏感！','*擦杯子*   *举杯在灯光下欣赏自己的杰作*','啊哈哈哈哈哈哈哈哈哈！！！蒋正义那个笨蛋忘记补货了！！明天必须嘲笑她！','喝矿泉水也很不错。','纸杯垫上面有时候有字哦！喝完之后可以看看，有时候会有很有意思的留言。'],
   conditionalTalk:[
    {when:'crowd',line:'今天人好多啊～哈喽哈喽every one！Welcome to Sloper!\n你们在聊什么呢？让我也听听呗；p'},
    {when:'alcohol',line:'好喝吗？这杯是专属于你的瓦尔特调哦。'}
   ]
  }
 };
 let lastGreeting='',lastChatter='';
 function pickLine(lines,last){if(!lines.length)return '';const pool=lines.filter(line=>line!==last);return pool[Math.floor(Math.random()*pool.length)]||lines[0];}
 function localGreeting(){const dialogue=dialogueProfiles[snapshot?.npc.id];if(!dialogue)return '';const hour=new Date().getHours(),special=snapshot?.npc.containmentGreetings||[],usual=snapshot?.regularDrink,base=usual?[dialogue.usualGreeting(usual.name)]:dialogue.greetings.find(slot=>hour>=slot.from&&hour<slot.to)?.lines||[];return lastGreeting=pickLine([...base,...special],lastGreeting);}
 function localChatter(){
  const dialogue=dialogueProfiles[snapshot?.npc.id];if(!dialogue)return '';
  const currentDrink=drinks.find(drink=>drink.id===snapshot?.myDrink?.drinkId);
  const conditions={crowd:(snapshot?.onlineCount||0)>=4,alcohol:Number(currentDrink?.serving?.strength)>0};
  const lines=[...dialogue.smallTalk,...dialogue.conditionalTalk.filter(item=>conditions[item.when]).map(item=>item.line),...(snapshot?.npc.containmentGreetings||[])];
  return lastChatter=pickLine(lines,lastChatter);
 }
 function greetWhenReady(visit){if(!open||version!==visit)return;if(document.querySelector('dialog[open]')){welcomeTimer=setTimeout(()=>greetWhenReady(visit),400);return;}bubble(localGreeting(),3500);}
 function positionBubble(){
  const box=$('[data-bar-bubble]'),portrait=$('.bar-npc');if(box.hidden||portrait.hidden)return;
  const scene=$('.bar-scene').getBoundingClientRect(),figure=portrait.getBoundingClientRect(),edge=10,gap=10;
  if(!scene.width||!figure.width)return;
  const leftSpace=Math.max(0,figure.left-scene.left-edge-gap),rightSpace=Math.max(0,scene.right-figure.right-edge-gap);
  const side=leftSpace>=rightSpace?'left':'right',space=Math.max(leftSpace,rightSpace);
  const longLines=snapshot?.npc.id==='waer';
  const width=Math.min(Math.max(96,Math.min(longLines?260:210,scene.width*(longLines ? 0.4 : 0.28))),Math.max(76,space));
  box.dataset.side=side;box.style.width=width+'px';
  box.style.left=Math.max(edge,Math.min(scene.width-edge-width,(side==='left'?figure.left-scene.left-width-gap:figure.right-scene.left+gap)))+'px';
  box.style.fontSize='';
  for(let size=parseFloat(getComputedStyle(box).fontSize);box.offsetHeight>scene.height-56&&size>10;){size--;box.style.fontSize=size+'px';}
  const top=figure.top-scene.top+Math.min(22,figure.height*.08);
  box.style.top=Math.max(edge,Math.min(scene.height-box.offsetHeight-46,top))+'px';
 }
 function bubble(text,duration=3500){if(!text)return;clearTimeout(bubbleTimer);const box=$('[data-bar-bubble]');box.textContent=text;box.hidden=false;positionBubble();bubbleTimer=setTimeout(()=>box.hidden=true,Math.max(duration,Math.min(12000,2500+Array.from(text).length*85)));}
 function paintMusic(){const button=$('[data-bar-music]'),available=!!snapshot?.music?.enabled&&!!snapshot.music.tracks?.length,playing=mayPlayMusic()&&!muted&&available;button.disabled=false;button.setAttribute('aria-label','酒吧声音设置');button.title='酒吧声音设置';button.textContent=playing?'♫':'♪';button.style.opacity='1';$('[data-bar-music-enabled]').checked=!muted;$('[data-bar-music-enabled]').disabled=!available;}
 function paintGlasses(){
  if(!snapshot)return;const capacity=innerWidth<600?3:innerWidth<1000?5:6,selfId=snapshot.selfId;
  const own=snapshot.myDrink||snapshot.barPreferences?.glassId?{employeeId:selfId,alias:'你的这一杯',isContainment:snapshot.selfIsContainment,glassId:snapshot.barPreferences?.glassId,drink:snapshot.myDrink}:null;
  const interaction=[...(snapshot.cheers||[])].reverse().find(item=>[item.senderId,item.recipientId].includes(selfId))||snapshot.cheersInvites?.[0],partner=interaction&&(interaction.senderId===selfId?interaction.recipientId:interaction.senderId);
  const available=snapshot.guests.filter(x=>x.employeeId!==selfId&&(x.drink||x.glassId)),others=available.slice(0,capacity-(own?1:0));
  if(partner&&!others.some(guest=>guest.employeeId===partner)){const guest=available.find(item=>item.employeeId===partner);if(guest&&others.length)others[others.length-1]=guest;}
  const sceneElement=$('.bar-scene'),stageElement=$('.bar-stage'),transform=getComputedStyle(stageElement).transform,matrix=transform==='none'?new DOMMatrix():new DOMMatrix(transform),stageLeft=stageElement.offsetLeft+matrix.m41,stageTop=stageElement.offsetTop+matrix.m42,scene={left:0,top:0,width:sceneElement.clientWidth},stage={left:stageLeft,top:stageTop,width:stageElement.offsetWidth,height:stageElement.offsetHeight,right:stageLeft+stageElement.offsetWidth},glasses=$('[data-bar-glasses]');
  const unit=innerHeight<=640?46:innerWidth>=700?80:64,baseline=stage.top-scene.top+stage.height*.795846+1;
  const metrics=drink=>{const box=drink.contentBox||[0,0,drink.width||170,drink.height||400],height=unit*(drink.displayScale??1),scale=height/box[3];return {height,width:box[2]*scale,fullWidth:(drink.width||box[2])*scale,fullHeight:(drink.height||box[3])*scale,x:-box[0]*scale,y:-box[1]*scale};};
  const shown=[...(own?[own]:[]),...others],padding=Math.max(26,...shown.map(guest=>{const drink=drinks.find(x=>x.id===guest.drink?.drinkId),w=drink?metrics(drink).width:0,cup=guest.glassId?window.AVEDBarDrinkArt.cupMetrics(guest.glassId,unit).width:0,fixed=drink&&!window.AVEDBarDrinkArt.canPour(drink);const visibleWidth=guest.employeeId!==selfId?(cup&&(!drink||!fixed&&guest.drink?.glassMl>0)?cup:w):(cup?w+(w?(fixed?12:8):0)+cup:w);return visibleWidth/2+10;}));
  const left=Math.max(padding,stage.left-scene.left+stage.width*.359866+padding),right=Math.max(left,Math.min(scene.width-padding,stage.right-scene.left-padding));
  glasses.style.setProperty('--bar-counter-y',baseline+'px');
  const key=JSON.stringify([capacity,shown,drinks,Math.round(left),Math.round(right),Math.round(baseline),unit]);if(key===layout)return;layout=key;
  const positions=capacity===3?[.5,.2,.8]:capacity===5?[.5,.3,.7,.1,.9]:[.5,.34,.66,.18,.82,.06];
  const previousFills=new Map([...glasses.querySelectorAll('.bar-drink-lift')].map(cup=>[cup.closest('[data-glass-owner]').dataset.glassOwner+':'+(cup.dataset.vessel||'native'),{order:cup.dataset.orderId,fill:Number(cup.dataset.fillRatio)}]));
  glasses.innerHTML=shown.map((guest,i)=>{
   const item=drinks.find(x=>x.id===guest.drink?.drinkId),drink=item?{...item,image:window.AVEDBarDrinkArt.imageFor(item,guest.drink)}:null;if(!drink&&!guest.glassId)return '';const mine=guest.employeeId===selfId,m=drink?metrics(drink):{width:0,height:0},shot=drink?.id.endsWith('-shot'),remaining=guest.drink?.remainingMl??0,ratio=guest.drink?.volumeMl?remaining/guest.drink.volumeMl:0;
   const style=`width:${m.fullWidth}px;height:${m.fullHeight}px;left:${m.x}px;top:${m.y}px`,alt=drink?(mine?'你的'+drink.name:guest.alias+'点的'+drink.name):(mine?'你的空杯':guest.alias+'的空杯');
   const image=window.AVEDBarDrinkArt?.render(drink,guest.drink,m,esc,guest.employeeId,alt,{glassId:guest.glassId,unit,compact:!mine})||`<span class="bar-drink-sprite" data-drink-motion data-splash-color="${window.AVEDBarDrinkArt?.color(drink)||'#ddc9a4'}" style="width:${m.width}px;height:${m.height}px"><img src="${esc(shot?'/assets/bar/onyx-shot.png':drink.image)}" style="${style}" alt="${esc(alt)}">${shot&&remaining>0?`<img src="${esc(drink.image)}" style="${style};clip-path:inset(${15+(1-ratio)*48}% 0 0 0)" alt="" aria-hidden="true">`:''}</span>`;
   const caption=mine?(!drink?'你的空杯':remaining>0?'你的这一杯':'已喝完'):guest.alias;
   return `<figure class="bar-glass ${mine?'own':''}" data-glass-owner="${guest.employeeId}" style="--glass-left:${left+(right-left)*positions[i]}px" title="${esc(alt)}">${mine?`<button type="button" class="bar-glass-action bar-own-action" data-my-drink aria-label="我的饮品">${image}</button>`:`<button type="button" class="bar-glass-action" data-cheers-target="${guest.employeeId}" aria-label="与${esc(guest.alias)}互动">${image}</button>`}<figcaption class="${guest.isContainment?'bar-containment-name':''}">${esc(caption)}</figcaption></figure>`;
  }).join('');
  window.AVEDBarDrinkArt?.settle(glasses,previousFills);
 }
 function paintCheers(){
  clearTimeout(cheersTimer);const panel=$('[data-bar-cheers]'),now=(snapshot?.serverTime||0)+Date.now()-receivedAt,invites=(snapshot?.cheersInvites||[]).filter(invite=>invite.expiresAt>now);
  if(!invites.length){panel.hidden=true;panel.dataset.key='';return;}
  const key=JSON.stringify(invites);panel.hidden=false;
  if(panel.dataset.key!==key){panel.dataset.key=key;panel.innerHTML=invites.map(invite=>{const incoming=invite.recipientId===snapshot.selfId;return `<div class="bar-cheers-row" data-cheers-id="${esc(invite.id)}">${incoming?`<span><b class="${invite.senderIsContainment?'bar-containment-name':''}">${esc(invite.senderName)}</b> 想和你碰一杯</span><button type="button" data-cheers-reply="accepted">碰杯</button><button type="button" data-cheers-reply="declined">婉拒</button>`:`<span>等 <b class="${invite.recipientIsContainment?'bar-containment-name':''}">${esc(invite.recipientName)}</b> 碰一杯</span><button type="button" data-cheers-reply="cancelled">取消</button>`}</div>`;}).join('');}
  for(const button of panel.querySelectorAll('button'))button.disabled=cheersBusy;
  cheersTimer=setTimeout(paintCheers,Math.max(1,Math.min(...invites.map(invite=>invite.expiresAt-now))));
 }
 function animateCheers(items,{initial=false}={}){
  for(const item of items||[]){
   if(seenCheers.has(item.id))continue;seenCheers.add(item.id);if(initial)continue;
   const glasses=[item.senderId,item.recipientId].map(id=>$(`[data-glass-owner="${id}"] [data-drink-motion]`)).filter(Boolean),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.classList.contains('effects-off')||document.hidden;
   if(!reduce&&glasses.length){const boxes=glasses.map(img=>img.getBoundingClientRect()),centers=boxes.map((box,i)=>box.left+box.width*Number(glasses[i].dataset.rimX||.5)),rims=boxes.map((box,i)=>box.top+box.height*Number(glasses[i].dataset.rim||.12)),middle=centers.reduce((a,b)=>a+b,0)/centers.length,contactY=Math.min(...rims)-12;glasses.forEach((img,i)=>{const side=centers[i]<middle?-1:1,angle=glasses.length===2?-side*9:9,dx=glasses.length===2?middle+side*(boxes[i].width*Number(img.dataset.rimWidth||.9)/2+2)-centers[i]:0,dy=contactY-rims[i];img.animate([{transform:'translate(0,0) rotate(0)'},{transform:`translate(${dx}px,${dy}px) rotate(${angle}deg)`,offset:.4},{transform:`translate(${dx}px,${dy+2}px) rotate(${angle*5/9}deg)`,offset:.6},{transform:'translate(0,0) rotate(0)'}],{duration:950,easing:'ease-in-out'});});const timer=setTimeout(()=>{splashTimers.delete(timer);window.AVEDBarDrinkArt?.splash(root,glasses);},380);splashTimers.add(timer);}
   if(window.AVEDBarDrinkArt?.clinkSound(glasses))window.AVEDBarClink?.({own:[item.senderId,item.recipientId].includes(snapshot.selfId)});
  }
  if(seenCheers.size>100){const recent=[...seenCheers].slice(-50);seenCheers.clear();recent.forEach(id=>seenCheers.add(id));}
 }
 const messageStore=new Map();
 function paintMessages(items,{older=false,initial=false}={}){
  const pinned=log.scrollHeight-log.scrollTop-log.clientHeight<70,oldHeight=log.scrollHeight,oldTop=log.scrollTop;
  for(const item of items)messageStore.set(item.id,item);
  const oldestTime=Date.now()-5*86400000;for(const [id,item] of messageStore)if(Date.parse(item.createdAt)<oldestTime)messageStore.delete(id);
  const sorted=[...messageStore.values()].sort((a,b)=>a.id-b.id);
  // Rebuild only when IDs/content change; heartbeat updates do not move a reader.
  const key=JSON.stringify(sorted);if(messages.dataset.key===key)return;messages.dataset.key=key;
  messages.innerHTML=sorted.map(item=>`<article class="bar-message ${item.employeeId===snapshot?.selfId?'mine':''}"><header><span class="${item.isContainment?'bar-containment-name':''}">${esc(item.alias)}</span><time>${esc(new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(item.createdAt)))}</time></header><p>${esc(item.body)}</p></article>`).join('')||'<p class="bar-chat-empty">吧台已经擦好了。<br>第一句话，想说什么？</p>';
  if(older)log.scrollTop=oldTop+log.scrollHeight-oldHeight;else if(initial||pinned)log.scrollTop=log.scrollHeight;
 }
 function receive(data,{initial=false}={}){
  if(!open||String(data.selfId)!==String(getUser()?.id))return;
  if(feedback.textContent==='连接中断，正在重试。')tell('');
  if(snapshot&&data.serverTime<snapshot.serverTime)return;
  const dayChanged=snapshot&&snapshot.day!==data.day;snapshot=data;notifications.receive(data,{initial});personal.receive(data,{initial});receivedAt=Date.now();extras.receive(data);paintMusic();root.dataset.bartender=data.npc.id;onBalance(data.balance);
  $('[data-bar-online]').textContent=data.onlineCount+' 人在座';$('[data-bar-menu]').disabled=false;$('[data-bar-npc]').textContent=data.npc.image?data.npc.name:'营业中';$('[data-bar-switch]').hidden=(data.bartenderOptions?.length||0)<2;const portrait=$('.bar-npc');portrait.hidden=!data.npc.image;if(data.npc.image){portrait.src=data.npc.image;portrait.alt=data.npc.name+'的立绘';}positionBubble();$('[data-bar-balance]').textContent=money(data.balance);
  if(initial||!paginationStarted&&nextBefore===null){nextBefore=data.nextBefore;$('[data-bar-more]').hidden=!nextBefore;}
  if(dayChanged){layout='';}
  paintGlasses();paintMessages(data.items,{initial});paintCheers();animateCheers(data.cheers,{initial});play.receive(data,{initial});hospitality.receive();paintPayment();
 }
 function renderMenu(){
  const cups=activeGroup==='cups',entries=cups?[]:window.AVEDBarMenuCatalog.entries(drinks,activeGroup);familyBar.hidden=!activeGroup;familyBar.querySelector('strong').textContent=cups?'选杯':activeGroup?entries[0]?.menuGroup?.name||'':'';
  $('[data-bar-cups-menu]').hidden=!cups;$('[data-bar-menu-grid]').hidden=cups;
  const cupEntry='<button type="button" class="bar-menu-item" data-menu-number="01" data-drink-group="cups" aria-label="选杯"><span class="bar-menu-art"><img src="/assets/bar/glass-highball.svg" style="height:40px" alt=""></span><span class="bar-menu-name">选杯</span><span class="bar-family-count">2 款 ›</span><small>'+esc(money(0))+'</small></button>';
  $('[data-bar-menu-grid]').innerHTML=(!activeGroup&&!giftTarget?cupEntry:'')+entries.map((drink,index)=>{const box=drink.contentBox||[0,0,drink.width,drink.height],scale=40*(drink.displayScale??1)/box[3],height=drink.height*scale,bottom=(drink.height-box[1]-box[3])*scale,price=drink.groupId&&drink.minPrice!==drink.maxPrice?money(drink.minPrice)+' 起':money(drink.price),usual=!drink.groupId&&snapshot?.regularDrink?.drinkId===drink.id;return `<button type="button" class="bar-menu-item${usual?' bar-usual-drink':''}" data-menu-number="${String(index+(activeGroup||giftTarget?1:2)).padStart(2,'0')}" ${drink.groupId?`data-drink-group="${esc(drink.groupId)}" aria-label="${esc(drink.name)} ${drink.choices} 款"`:`data-drink="${esc(drink.id)}" aria-pressed="false"`}><span class="bar-menu-art"><img src="${esc(drink.image)}" style="height:${height}px;translate:0 ${bottom}px" loading="lazy" alt=""></span><span class="bar-menu-name">${esc(drink.name)}</span>${drink.groupId?`<span class="bar-family-count">${drink.choices} 款 ›</span>`:''}<small>${esc(price)}</small></button>`;}).join('');
 }
 function showGroup(id){if(giftTarget&&id==='cups')return;activeGroup=id;selection=null;pendingOrder=null;$('[data-bar-confirm]').hidden=true;renderMenu();menu.scrollTop=0;}
 function paintPayment(){const r=snapshot?.hostedRound;payment.hidden=!!giftTarget||!r;payment.querySelector('span').textContent=r?r.alias+' 请全场 剩余预算 '+money(r.budget-r.spent):'';}
 function openMenu(person=null){if(!snapshot||buying)return;giftTarget=person;showGroup(null);selectedRoundId=null;payment.querySelector('input').checked=true;menu.querySelector('h2').innerHTML=person?'请 <span class="'+(person.isContainment?'bar-containment-name':'')+'">'+esc(person.alias)+'</span> 喝一杯':'想喝点什么？';paintPayment();menu.showModal();}
 function selectDrink(drink){selection=drink;pendingOrder=null;selectedRoundId=!giftTarget&&payment.querySelector('input').checked&&drink.price>0?snapshot?.hostedRound?.id??null:null;$('[data-bar-confirm]').hidden=false;for(const button of root.querySelectorAll('[data-drink]'))button.setAttribute('aria-pressed',String(button.dataset.drink===drink.id));$('[data-bar-order-text]').textContent=drink.name+' '+money(drink.price)+(giftTarget?' 对方接受后扣款，邀请保留 5 分钟':selectedRoundId?' 由 '+snapshot.hostedRound.alias+' 买单':snapshot?.myDrink?' 替换当前酒杯':'');$('[data-bar-buy]').textContent=giftTarget?'发出请客邀请':selectedRoundId?'请我喝这杯':'确认点单 '+money(drink.price);}
 payment.querySelector('input').onchange=()=>{if(selection&&!buying)selectDrink(selection);};
 async function enter({fromRoute=false}={}){
  if(open||!getUser())return;window.AVEDBarInviteSound?.(true);identity.value=stored('aved_bar_identity_'+getUser().id,'anonymous')==='real'?'real':'anonymous';open=true;const visit=++version;if(!fromRoute){returnHash=location.hash||'#/profile';history.pushState({...history.state,avedBar:true},'','#/bar');window.dispatchEvent(new Event('aved-bar-change'));}else returnHash='#/profile';
  root.hidden=false;document.body.classList.add('bar-room-open');document.documentElement.classList.add('bar-room-root-open');document.querySelector('#inner-app-view').inert=true;root.querySelector('[data-bar-exit]').focus();
  messageStore.clear();messages.dataset.key='';nextBefore=null;paginationStarted=false;layout='';snapshot=null;$('[data-bar-glasses]').replaceChildren();tell('');$('[data-bar-menu]').disabled=true;paintMusic();
  try{
   const data=await api('/api/player/bar');if(!open||version!==visit)return;drinks=data.menu;renderMenu();receive(data,{initial:true});if(!muted)music.play().catch(()=>{muted=true;paintMusic();});
   source=new EventSource('/api/player/bar/events');source.addEventListener('bar',event=>{if(!open||version!==visit)return;try{receive(JSON.parse(event.data));}catch{}});source.onerror=()=>{if(version===visit){tell('连接中断，正在重试。');$('[data-bar-online]').textContent='— 人在座';api('/api/me',{retries:0}).catch(error=>{if(error.status===401&&version===visit){leave();window.AVEDFeedback.alert('接入已失效，请重新登录。');}});}};
   if(data.npc.image)welcomeTimer=setTimeout(()=>greetWhenReady(visit),250);
   chatterTimer=setInterval(()=>{if(open&&!document.hidden&&!menu.open&&snapshot?.npc.image)bubble(localChatter(),4500);},120000);
  }catch(error){if(version!==visit)return;tell(error.message);$('[data-bar-online]').textContent='— 人在座';}
 }
 function leave({navigation=true}={}){
  closeSound();music.stop();if(!open)return;open=false;version++;personal.close();play.close();hospitality.close();extras.close();source?.close();source=null;clearTimeout(welcomeTimer);clearTimeout(bubbleTimer);clearTimeout(cheersTimer);clearInterval(chatterTimer);for(const timer of splashTimers)clearTimeout(timer);splashTimers.clear();root.querySelectorAll('.bar-pixel-splash').forEach(drop=>drop.remove());music.stop();if(menu.open)menu.close();root.hidden=true;document.body.classList.remove('bar-room-open');document.documentElement.classList.remove('bar-room-root-open');document.querySelector('#inner-app-view').inert=false;
  if(navigation&&location.hash==='#/bar')history.replaceState(history.state,'',returnHash);if(navigation)onExit?.();window.dispatchEvent(new Event('aved-bar-change'));nav.focus();
 }
 let asking=false;nav.onclick=async()=>{if(!getUser()||asking)return;asking=true;try{if(await window.AVEDFeedback.confirm('进去坐坐？',{title:'Sloper',tone:'info',confirmLabel:'进入酒吧',cancelLabel:'取消'}))enter();}finally{asking=false;}};
 $('[data-bar-exit]').onclick=()=>leave();
 let switchingBartender=false;
 $('[data-bar-switch]').onclick=async()=>{
  if(switchingBartender||!snapshot)return;
  const options=snapshot.bartenderOptions||[],index=options.findIndex(item=>item.id===snapshot.npc.id),next=options[(index+1)%options.length];if(!next||next.id===snapshot.npc.id)return;
  const visit=version,button=$('[data-bar-switch]');switchingBartender=true;button.disabled=true;
  try{const data=await api('/api/player/bar/bartender',{method:'POST',body:{bartenderId:next.id}});if(open&&visit===version){receive(data);bubble(localGreeting(),5000);}}
  catch(error){if(open&&visit===version)tell(error.message);}finally{switchingBartender=false;button.disabled=false;}
 };
 $('[data-bar-glasses]').onclick=async event=>{
  if(event.target.closest('[data-my-drink]')){play.openAction();return;}
  const button=event.target.closest('[data-cheers-target]');if(!button||!snapshot)return;
  const guest=snapshot.guests.find(item=>item.employeeId===Number(button.dataset.cheersTarget));if(!guest)return;
  hospitality.openGuest(guest);
 };
 async function inviteCheers(guest){
  if(!guest||cheersBusy||cheersAsking||!snapshot?.myDrink&&!snapshot?.barPreferences?.glassId)return;
  const visit=version;cheersAsking=true;
  try{
   if(!await AVEDFeedback.confirm('和'+guest.alias+'碰一杯？',{title:'碰杯',confirmLabel:'邀请碰杯',cancelLabel:'取消'}))return;
   if(!open||visit!==version)return;cheersBusy=true;paintCheers();
   await api('/api/player/bar/cheers',{method:'POST',body:{targetId:guest.employeeId,identityMode:identity.value,requestId:crypto.randomUUID()}});if(open&&visit===version)tell('');
  }catch(error){if(open&&visit===version)tell(error.message);}finally{cheersBusy=false;cheersAsking=false;if(open&&visit===version)paintCheers();}
 }
 $('[data-bar-cheers]').onclick=async event=>{
  const button=event.target.closest('[data-cheers-reply]'),id=button?.closest('[data-cheers-id]')?.dataset.cheersId,invite=snapshot?.cheersInvites?.find(item=>item.id===id);if(!button||!invite||cheersBusy)return;
  const visit=version;cheersBusy=true;paintCheers();
  try{await api('/api/player/bar/cheers/'+invite.id,{method:'POST',body:{decision:button.dataset.cheersReply,identityMode:identity.value}});if(open&&visit===version)tell('');}
  catch(error){if(open&&visit===version)tell(error.message);}finally{cheersBusy=false;if(open&&visit===version)paintCheers();}
 };
 function toggleMusic(){if(!mayPlayMusic())return;muted=!muted;try{localStorage.setItem('aved_bar_music_muted',String(muted));}catch{}paintMusic();if(muted)music.stop();else music.play().catch(()=>{muted=true;paintMusic();tell('音乐暂时无法播放。');});}
 $('[data-bar-menu]').onclick=()=>openMenu();$('[data-bar-menu-close]').onclick=()=>{if(!buying)menu.close();};
 $('[data-bar-order-cancel]').onclick=()=>{if(!buying){selection=null;pendingOrder=null;$('[data-bar-confirm]').hidden=true;for(const button of root.querySelectorAll('[data-drink]'))button.setAttribute('aria-pressed','false');}};
 $('[data-bar-menu-grid]').onclick=e=>{if(buying)return;const family=e.target.closest('[data-drink-group]');if(family){showGroup(family.dataset.drinkGroup);return;}const button=e.target.closest('[data-drink]');if(button)selectDrink(drinks.find(x=>x.id===button.dataset.drink));};
 $('[data-bar-buy]').onclick=async()=>{
  if(!selection||buying)return;const visit=version;buying=true;pendingOrder??={drinkId:selection.id,requestId:crypto.randomUUID(),...(giftTarget?{recipientId:giftTarget.employeeId,identityMode:identity.value}:{roundId:selectedRoundId})};$('[data-bar-buy]').disabled=true;$('[data-bar-menu-close]').disabled=true;payment.querySelector('input').disabled=true;
  try{const data=await api('/api/player/bar/'+(giftTarget?'gifts':'orders'),{method:'POST',body:pendingOrder});pendingOrder=null;if(!open||visit!==version)return;receive(data);menu.close();tell(giftTarget?'请客邀请已送出。':'');if(data.bartenderLine)bubble(data.bartenderLine,5000);}
  catch(error){if(visit!==version)return;$('[data-bar-order-text]').textContent=error.message+(['NETWORK','TIMEOUT','INVALID_RESPONSE'].includes(error.code)?' 可点击重试。':'');if(!['NETWORK','TIMEOUT','INVALID_RESPONSE'].includes(error.code))pendingOrder=null;}
  finally{buying=false;$('[data-bar-buy]').disabled=false;$('[data-bar-menu-close]').disabled=false;payment.querySelector('input').disabled=false;}
 };
 $('.bar-chat-form').onsubmit=async e=>{e.preventDefault();if(chatBusy||!snapshot)return;const field=e.currentTarget.elements.message,body=field.value.trim();if(!body)return;const identityMode=identity.value;chatBusy=true;const visit=version,button=e.currentTarget.querySelector('button');button.disabled=true;
  try{await api('/api/player/bar/messages',{method:'POST',body:{body,identityMode}});if(open&&version===visit){field.value='';tell('');log.scrollTop=log.scrollHeight;}}
  catch(error){if(version===visit)tell(error.message);}finally{chatBusy=false;button.disabled=false;}
 };

 const soundPanel=$('[data-bar-sound-panel]'),soundButton=$('[data-bar-music]');soundButton.setAttribute('aria-expanded','false');const closeSound=()=>{soundPanel.hidden=true;soundButton.setAttribute('aria-expanded','false');};
 soundButton.onclick=()=>{soundPanel.hidden=!soundPanel.hidden;soundButton.setAttribute('aria-expanded',String(!soundPanel.hidden));};$('[data-bar-music-enabled]').onchange=toggleMusic;
 for(const input of root.querySelectorAll('[data-bar-sfx]')){input.checked=window.AVEDBarSound.enabled(input.dataset.barSfx);input.onchange=()=>window.AVEDBarSound.set(input.dataset.barSfx,input.checked);}
 $('[data-bar-sfx-volume]').value=window.AVEDBarSound.volume()*100;$('[data-bar-sfx-volume]').oninput=e=>window.AVEDBarSound.setVolume(Number(e.target.value)/100);
 document.addEventListener('pointerdown',e=>{if(!soundPanel.hidden&&!soundPanel.contains(e.target)&&!soundButton.contains(e.target))closeSound();});root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!soundPanel.hidden){e.preventDefault();e.stopImmediatePropagation();closeSound();soundButton.focus();}});
 $('[data-bar-more]').onclick=async()=>{if(olderBusy||!nextBefore)return;olderBusy=true;const button=$('[data-bar-more]'),visit=version;button.disabled=true;try{const data=await api('/api/player/bar/messages?before='+nextBefore);if(open&&visit===version){paginationStarted=true;paintMessages(data.items,{older:true});nextBefore=data.nextBefore;button.hidden=!nextBefore;}}catch(error){if(visit===version)tell(error.message);}finally{olderBusy=false;button.disabled=false;}};
 root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!root.querySelector('dialog[open]')){e.preventDefault();leave();}});menu.addEventListener('cancel',e=>{if(buying)e.preventDefault();e.stopPropagation();});
 function syncMusic(){if(!mayPlayMusic()){music.stop();paintMusic();return;}if(!muted)music.play().catch(()=>{if(open){muted=true;paintMusic();}});paintMusic();}
 // Losing tab visibility does not stop or restart the current recording.
 window.addEventListener('pageshow',syncMusic);
 for(const event of ['hashchange','popstate','aved-bar-change'])window.addEventListener(event,()=>{if(!mayPlayMusic())music.stop();});
 $('.bar-npc').addEventListener('load',positionBubble);
 const sceneObserver=new ResizeObserver(()=>{if(open){paintGlasses();positionBubble();}});sceneObserver.observe($('.bar-scene'));window.addEventListener('resize',()=>{if(open){paintGlasses();positionBubble();}});window.addEventListener('pagehide',()=>leave({navigation:false}));
 return {enter,leave,isOpen:()=>open};
};
