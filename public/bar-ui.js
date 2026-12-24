/* Server-backed room. Cups are personal daily orders; other guests are real SSE connections. */
window.AVEDBar=function({api,esc,getUser,onBalance,onExit}){
 const nav=document.createElement('button');nav.type='button';nav.className='nav-tab-btn w-full px-3 py-3 flex items-center gap-3 opacity-80 hover:opacity-100 text-left cursor-pointer transition';nav.dataset.nav='bar';nav.title='Sloper';nav.setAttribute('aria-label','Sloper');nav.innerHTML='<span class="sidebar-symbol" aria-hidden="true"></span><span class="sidebar-label truncate">Sloper</span>';
 document.querySelector('[data-nav=casino]').after(nav);
 const root=document.createElement('section');root.className='bar-room bar-night';root.hidden=true;root.setAttribute('aria-label','Sloper 酒吧');root.innerHTML=`<header class="bar-header"><button type="button" class="bar-exit" data-bar-exit>← 离开</button><div class="bar-brand"><b>Sloper</b><small>AFTER HOURS / AVED</small></div><span class="bar-online"><i></i><span data-bar-online>— 人在座</span></span><button type="button" data-bar-music aria-label="播放酒吧音乐" title="酒吧音乐">♫</button><section class="bar-sound-panel" data-bar-sound-panel aria-label="酒吧声音设置" hidden><label class="bar-sound-switch"><span>背景音乐</span><input type="checkbox" data-bar-music-enabled aria-label="背景音乐"></label><label class="bar-sound-level">音乐音量<input type="range" min="0" max="100" value="35" data-bar-volume aria-label="酒吧音乐音量"></label><div class="bar-sound-effects"><label class="bar-sound-switch"><span>进门铃声</span><input type="checkbox" data-bar-sfx="door" aria-label="进门铃声"></label><label class="bar-sound-switch"><span>消息提示声</span><input type="checkbox" data-bar-sfx="message" aria-label="消息提示声"></label><label class="bar-sound-switch"><span>他人的碰杯声</span><input type="checkbox" data-bar-sfx="others" aria-label="他人的碰杯声"></label><label class="bar-sound-level">提示音量<input type="range" min="0" max="100" data-bar-sfx-volume aria-label="酒吧提示音量"></label></div></section></header>
 <div class="bar-scene"><div class="bar-visuals"><div class="bar-stage"><img class="bar-background" src="/assets/bar/background.png" alt="像素酒吧的酒柜"><img class="bar-neon" src="/assets/bar/background.png" alt="" aria-hidden="true"><div class="bar-lighting" aria-hidden="true"></div><img class="bar-npc" hidden alt="今日值班调酒师"><img class="bar-counter" src="/assets/bar/counter.png" alt="" aria-hidden="true"></div><div class="bar-scene-caption">ON DUTY<span data-bar-npc>值班调酒师</span><button type="button" data-bar-switch hidden aria-label="切换调酒师">切换 ↻</button></div><div class="bar-bubble" data-bar-bubble hidden></div><div class="bar-glasses" data-bar-glasses></div></div><div class="bar-scene-bottom"><button type="button" data-bar-drink-button>喝一口</button><button type="button" data-bar-glassware>选杯</button><button type="button" class="bar-order-button" data-bar-menu>翻开酒单 ↗</button></div></div>
 <section class="bar-chat" aria-label="酒吧公共聊天"><header class="bar-chat-header"><b>吧台闲聊</b><div class="bar-cheers-invite" data-bar-cheers hidden aria-live="polite"></div></header><div class="bar-log" data-bar-log role="log" aria-label="酒吧聊天记录" aria-live="polite"><button type="button" data-bar-more hidden>调阅更早的闲聊</button><div data-bar-messages></div></div><form class="bar-chat-form"><select name="identityMode" aria-label="聊天身份"><option value="anonymous">匿名</option><option value="real">实名</option></select><textarea name="message" rows="1" maxlength="300" aria-label="酒吧消息" placeholder="说点什么吧……"></textarea><button type="submit">发送</button><p class="bar-feedback" data-bar-feedback role="status" hidden></p></form></section>
 <dialog class="bar-menu-dialog" aria-label="酒吧酒单"><header><div><h2>想喝点什么？</h2><small>THE COUNTER / DRINK MENU</small></div><button type="button" data-bar-menu-close aria-label="关闭酒单">×</button></header><p class="bar-menu-intro">余额 <strong data-bar-balance>—</strong></p><div class="bar-menu-tools"><button type="button" data-bar-coaster>杯垫留言</button><button type="button" data-bar-ranking>饮酒榜</button><button type="button" data-bar-tolerance>酒量设定</button></div><section class="bar-menu-cups" aria-label="选杯" data-bar-cups-menu hidden></section><section class="bar-menu-grid" data-bar-menu-grid></section><section class="bar-order-confirm" data-bar-confirm hidden><p data-bar-order-text></p><div><button type="button" data-bar-order-cancel>再看看</button><button type="button" class="bar-buy" data-bar-buy>确认点单</button></div></section></dialog>`;
 document.body.append(root);
 const portraitZones=['body','head','arms'].map(part=>{const button=document.createElement('button');button.type='button';button.className='bar-portrait-zone';button.dataset.portraitPart=part;button.setAttribute('aria-label',part==='head'?'摸摸德兰·瓦尔的头':part==='arms'?'碰一下德兰·瓦尔的胳膊':'碰一下德兰·瓦尔');root.querySelector('.bar-scene').append(button);button.hidden=true;return button;});
 const $=selector=>root.querySelector(selector),menu=$('.bar-menu-dialog'),log=$('[data-bar-log]'),messages=$('[data-bar-messages]'),feedback=$('[data-bar-feedback]');
 let open=false,version=0,source=null,snapshot=null,drinks=[],activeGroup=null,returnHash='#/profile',welcomeTimer=0,giftTimer=0,bubbleTimer=0,chatterTimer=0,pendingChatter=false,jiangNoticeAt=null,olderBusy=false,nextBefore=null,paginationStarted=false,selection=null,buying=false,pendingOrder=null,chatBusy=false,layout='',duyiBigCup=false,welcomeShown=false,welcomeFinished=false,lastAlbumTrack=null,currentMusicTrack=null;
 const announcedKeptIds=new Set(),pendingKeptLines=[];
 const jiangNoticeLines=[
  time=>`你于 ${time} 在 Sloper 反复触摸值班调酒师。\n\n请与工作人员保持适当距离。`,
  time=>`关于你于 ${time} 在 Sloper 多次触碰蒋正一一事，\n\n现予以批评通告。`,
  time=>`你于 ${time} 在 Sloper 的行为已被记录。\n\n调酒师不是点单按钮，请停止反复触碰。`,
  time=>`蒋正一报告你于 ${time} 在值班期间反复触碰她。\n\n请尊重工作人员的个人空间。`,
  time=>`你于 ${time} 在 Sloper 收到口头提醒后仍继续触碰调酒师。\n\n现正式提醒：请勿再犯。`,
  time=>`Sloper 于 ${time} 收到一份关于你的值班记录：\n\n反复触碰调酒师，且无视其劝阻。`,
  time=>`你于 ${time} 在 Sloper 表现出对调酒师的过度关注。\n\n有关行为已记录在案。`,
  time=>`蒋正一请我们转告你：${time} 的那次互动已经足够了。\n\n下次请用语言点单。`
 ];
 function showJiangNotice(at){
  const dialog=document.createElement('dialog');dialog.className='bar-discipline-notice';dialog.setAttribute('aria-label','收容部批评通告');
  const name=document.createElement('p'),body=document.createElement('p'),footer=document.createElement('p'),button=document.createElement('button');
  name.className='bar-discipline-name';name.textContent=getUser()?.name||'员工';
  body.className='bar-discipline-body';body.textContent=jiangNoticeLines[Math.floor(Math.random()*jiangNoticeLines.length)](at.toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false}));
  footer.className='bar-discipline-signature';footer.textContent='收容部';button.type='button';button.textContent='知悉';
  dialog.innerHTML='<section class="bar-discipline-heading"><span>AVED / INTERNAL NOTICE</span><strong>批评通告</strong><small>PERSONNEL CONDUCT</small></section>';
  dialog.append(name,body,footer,button);document.body.append(dialog);button.onclick=()=>dialog.close();dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();button.focus();
 }
 const familyBar=document.createElement('div');familyBar.className='bar-family-heading';familyBar.hidden=true;familyBar.innerHTML='<button type="button" data-bar-group-back>← 返回酒单</button><strong data-bar-group-name></strong>';menu.querySelector('[data-bar-cups-menu]').before(familyBar);
 familyBar.querySelector('button').onclick=()=>{if(!buying)showGroup(null);};
 const stored=(key,fallback)=>{try{return localStorage.getItem(key)??fallback;}catch{return fallback;}};let muted=stored('aved_bar_music_muted',stored('aved_sfx_v1','on')==='off'?'true':'false')==='true';const mayPlayMusic=()=>open&&!root.hidden&&location.hash==='#/bar';const music=AVEDBarAudio({canPlay:mayPlayMusic,getPreviewHost:()=>root.querySelector('[data-juke-local-preview]'),onTrack:track=>root.dispatchEvent(new CustomEvent('aved-bar-track-change',{detail:track})),onPreviewTrack:track=>root.dispatchEvent(new CustomEvent('aved-bar-preview-change',{detail:track})),onError:()=>{muted=true;paintMusic();tell('音乐暂时无法播放。');}});let volume=Math.max(0,Math.min(100,Number(stored('aved_bar_volume','35'))||0));music.volume(volume);$('[data-bar-volume]').value=volume;$('[data-bar-volume]').oninput=e=>{volume=Number(e.target.value);music.volume(volume);try{localStorage.setItem('aved_bar_volume',String(volume));}catch{}};
 const identity=$('[name=identityMode]');identity.onchange=()=>{const id=getUser()?.id;if(id)try{localStorage.setItem('aved_bar_identity_'+id,identity.value);}catch{}};
 const personal=AVEDBarPersonal({root,api,esc,onChange:data=>{if(!open||!snapshot)return;snapshot.barPreferences=data.barPreferences;if(data.myDrink!==undefined)snapshot.myDrink=data.myDrink;paintGlasses();play.receive(snapshot);hospitality.receive();if(data.bartenderLine)bubble({text:data.bartenderLine,containment:!!data.bartenderLineContainment},5000);}});
 const notifications=AVEDBarNotifications({root,nav,api,getUser,isOpen:()=>open&&!root.hidden&&location.hash==='#/bar'});
 const play=AVEDBarPlay({root,api,esc,getSnapshot:()=>snapshot?{...snapshot,menu:drinks}:null,getIdentity:()=>identity.value,apply:data=>{receive(data);if(data.bartenderEnlargeCup){duyiBigCup=true;layout='';paintGlasses();}if(data.bartenderLine)bubble({text:data.bartenderLine,containment:!!data.bartenderLineContainment},5000);},onError:message=>tell(message)});
 let giftTarget=null,selectedRoundId=null;
 const payment=document.createElement('p');payment.className='bar-host-payment';payment.hidden=true;payment.innerHTML='<span></span><label><input type="checkbox" aria-label="使用全场买单" checked>由请客人买单</label>';menu.querySelector('.bar-menu-intro').after(payment);
 const hospitality=AVEDBarHospitality({root,api,esc,getSnapshot:()=>snapshot?{...snapshot,menu:drinks}:null,getIdentity:()=>identity.value,apply:data=>receive(data),openMenu:person=>openMenu(person),onCheers:person=>inviteCheers(person),onError:message=>tell(message)});
 const extras=AVEDBarExtras({root,api,esc,getSnapshot:()=>snapshot?{...snapshot,menu:drinks}:null,getIdentity:()=>identity.value,apply:data=>{receive(data);if(data.bartenderLine)bubble({text:data.bartenderLine,containment:!!data.bartenderLineContainment},5000);},onPreview:track=>music.preview(track),onPreviewStop:()=>music.stopPreview(),onPlayback:(request,serverTime)=>{if(snapshot)music.configure({...snapshot.music,request,serverTime});paintMusic();}});
 $('[data-bar-drink-button]').onclick=()=>play.sip();
 const money=n=>'¤ '+Number(n||0).toLocaleString();
 let cheersBusy=false,cheersAsking=false,cheersTimer=0,receivedAt=0;const seenCheers=new Set(),splashTimers=new Set();
 const tell=text=>{feedback.textContent=text;feedback.hidden=!text;};
 // Device-local time; greetings and chatter never enter the shared chat stream.
 const jiangGreetings=[
  {from:0,to:5,lines:['还不休息吗？……我？受人所托，忠人之事。','加班了吗？无论如何，辛苦了。看看要喝什么吧。','这个点还醒着啊。喝点什么？','值班表上写的是我，想换班也没人接。喝点温水吧。','熬夜对身体不可逆。不过，来都来了，坐下放松一会吧。','这么晚还来 Sloper？是在加班吗，还是不想回宿舍？','欢迎。不过这个点我只推荐矿泉水。','又是熬夜的。坐下吧，我给你倒杯温水。']},
  {from:5,to:11,lines:['早上好，这个点，最好不要喝酒，看点其它的吧。','早，吃早餐了吗？注意健康饮食！','早上好。早饭吃了什么？','早安。今天的早饭吃了没？','早上好，今天状态不错，记得按时喝水。']},
  {from:11,to:14,lines:['中午好，找个位置坐吧，需要的话，可以小憩一会。','中午好，记得吃午饭，可以看一下今日午餐特供套餐。','中午好，今天上午怎么样？','中午好。午休时间宝贵。','午安。食堂的饭不合胃口？坐吧，这里至少比那边安静。','午间不建议饮酒，下午还要出任务的话，保持清醒和机敏更加重要。']},
  {from:14,to:18,lines:['下午好，上班摸鱼不要被上头发现哦。尤其是我们部门的。','下午好。','下午好，欢迎来Sloper。','下午好，今天的工作都完成了吗？','午后好。Sloper 暂时没什么人，你可以清净一会儿。','下午好，今天的工作进度还顺利吗？']},
  {from:18,to:22,lines:['晚上好，欢迎来 Sloper。需要什么？','晚上好，今天如何？','记得吃晚饭，希望你不要慊我唠叨，健康的身体才能更好地生活。','晚上好，吃过晚饭了吗？','来了，今天想喝点什么？','不早了，坐一会儿早点休息吧。']},
  {from:22,to:24,lines:['工作结束了吗，辛苦了。','酒精并不适合用于助眠，希望你酌情饮用。','深夜了，早点休息。','夜深了，想喝点什么？','晚上好，或者说……快早上了。少喝点，明天还要上班。','马上就到我不建议任何人碰酒精的时间了。','辛苦一天了，喝完就早点休息吧。']}
 ];
 const waerGreetings=[
  {from:0,to:5,lines:['哈喽～这么晚来喝酒是有什么心事吗？抱歉，我只是想关心你:P','晚上好！想喝什么？我帮你加双倍糖浆～','快点一杯需要手切冰的，我给你展示一下我的技术～！','*无所事事地哼歌*','尊贵的客人，请问我有什么可以帮到您的吗？  *欠身* *深情*','你不饿吗？我们一起去食堂偷点东西吃怎么样！']},
  {from:5,to:11,lines:['*打哈欠*\n好困…你快说点什么有意思的事给我听…..我要…睡着了……..Zzz…………','呀吼～你看起来好困，昨天几点睡的？','早饭吃了什么？……嗯…该不会你没吃早饭就过来了！？？','*打哈欠*  *打哈欠*  *睡眼惺忪*\n想喝什么你自己倒吧…我先..睡…一…Zzz…\n*均匀的呼吸声*','这么早就来 Sloper 啦？是睡不着，还是单纯想来摸摸我的脑袋？^ ^','早！顺便问一句，你出门的时候有没有看见值班表上的名字？我不敢看。']},
  {from:11,to:14,lines:['中午好——诶，你不午睡的吗？','听说今天的食堂有炸鸡翅，可惜是我轮午班……\n*凑近**小声*你能不能帮我去拿几个鸡翅？','*打哈欠*\n…大中午的过来喝酒吗？哈哈，那很有生活了。','中午好，今天食堂有没有什么特别的味道飘过来？*吸鼻子*','来了呀～午间来一杯清爽的，下午干活才不会犯困嘛。']},
  {from:14,to:18,lines:['*嚼*    *手伸进塑料袋的哗啦声*\n啊，你来啦？下午好——','哎，你下午跑过来Sloper不会被部长发现旷工吗？','下午好，欢迎来Sloper！每次见到你就会心情变好，要多来找我聊天啊～','唉，嘴巴有点闲，你稍等下啊，别急。我先给自己来一杯卡西斯乌龙……*豪饮的声音*']},
  {from:18,to:22,lines:['哎呀，欢迎光临Sloper。今晚想喝点什么？','晚上好～今天过得开心吗？','吃晚饭了吗？没吃的话我可以帮你下单能量果冻哦。','好想吃炸鸡翅炖牛腩五花肉草莓冰糖葫芦牛肉拉面羊肉汤金枪鱼寿司紫苏蝶鱼边炸玉米烤板筋扎洋葱圈炸鸡块……呃，不好意思，你刚刚下单了？我这就去……','嗨↘️呀↗️….为什么Sloper没有冰激凌服务…我好想吃冰激凌……*叹气*晚上好。','*惆怅*你终于来见我了。\n…不闹了！你想喝点什么？','晚上好！夜幕降临，Sloper 的真正营业时间才算开始～','晚安……啊不对，现在还早，晚上好！今天过得怎么样？']},
  {from:22,to:24,lines:['工作辛苦了——我先帮你倒杯冰水哦。','*拍掉手上的食物碎屑*\n好了，你想下单什么？','虽然是该睡觉的时间了，但我一眼看出你在此时不想睡觉！我猜的对不对？哦对，你想来点什么？','晚—上—好——能不能帮我问问小蒋啥时候来跟我换班啊？你要是收容部的就当我没说。\n唉，说吧，你想喝点什么？','晚上好！夜幕降临，Sloper 的真正营业时间才算开始～','晚安……啊不对，现在还早，晚上好！今天过得怎么样？']}
 ];
 const afuleiGreetings=[
  {from:0,to:5,lines:['凌晨喝酒第二天尿尿会很痛苦的。','晚上好，要不要试试看我新研发的啤酒兑啤酒？','我想逃班。','*磨牙*','发呆也是一门技术。','我是部长我早退了，你怎么还不睡？']},
  {from:5,to:11,lines:['欢迎光临，我通宵了。','猜猜看今天公司有什么活动？','猜你想搜：“空腹喝酒的危害有哪些”？','肠胃不好的人这时候要开始肠鸣了。']},
  {from:11,to:14,lines:['中午好，渴了你就喝酒，饿了你就喝酒，累了你就喝酒，困了你就喝酒。','午休跑过来工作怎么办？','我想上厕所。']},
  {from:14,to:18,lines:['我在等下班了。','没有吃午饭的人这时候要开始肠鸣了。','没有想喝的吗，我推荐一大杯生啤酒，加上浓浓的生啤酒，这得花不少钱，女士。']},
  {from:18,to:22,lines:['部长很高兴为您服务。','在你看不见的地方我在拼命工作，只不过这里没有你看不到的地方。','选择我为你服务真是太有眼光了！','这里没有冷链配送三文鱼真是一大败笔。我会暴风吸入的。','偶尔和部长聊聊天不会让武器审批变得容易。','我的员工们有没有在好好工作？没关系你不用告诉我，怀疑一旦产生就没有挽回的余地了。']},
  {from:22,to:24,lines:['你要通宵吗？','这个时间摄入大量酒精第二天眼睛会睁不开的。','夜生活才刚刚开始。','你看见法棍了吗？','我穿的和其她人不一样？这就对了，你注意到了。','保持好作息第二天才能努力工作——别这样看着我。']}
 ];
 const duyiGreetings=[
  {from:0,to:5,lines:['欢迎来到Sloper。现在是一天中最好的时间，我认为。','晚上好。或者早上坏，取决于你接下来打算做什么。','还醒着。嗯，看出来了。','如果你是来庆祝今天结束的，已经结束了。']},
  {from:5,to:8,lines:['早上坏。','*呵欠*……','为什么早上要来酒吧？','起得真早。希望不是一直没睡。','早餐业务尚未开展。主要是没有开展的打算。','我们总得有一个人睡过觉吧。','Sloper的门确实开着。我只是没想到真有人这个点进来。','看来今天上午的工作也没有放过你。','天亮了。真遗憾。']},
  {from:8,to:11,lines:['请坐。','欢迎。*叹气*……总之欢迎。','*勉强*欢迎来到Sloper。','今天是休假，还是计划休假，还是决定休假？']},
  {from:11,to:14,lines:['走错门了？这里不是食堂。','我的建议是慎重考虑液体午餐。','如果你在找午饭，这里的配菜主要是冰。']},
  {from:14,to:18,lines:['看来今天下午的工作也没有放过你。','下午坏。','总之，下午好。','欢迎来到Sloper。','如果你是来逃班的，请往里坐，监控死角在最右边。','欢迎。下午茶时间，我谨代表Sloper提供不含茶叶也不含点心的服务。']},
  {from:18,to:22,lines:['欢迎。','欢迎来到Sloper。','欢迎来到Sloper。我在等待下班。','晚上坏。']},
  {from:22,to:24,lines:['晚上好。刚才这句话要收服务费。','请进。','有些人下班，有些人开始上班。比如我。','*自言自语*晚高峰快到了吗？最好不是。']}
 ];
 for(const slot of duyiGreetings){
  slot.lines.push('很不高兴为您服务。');
  const bad=slot.from<5?'晚上坏。':slot.from<11?'早上坏。':slot.from<14?'中午坏。':slot.from<18?'下午坏。':'晚上坏。';
  if(!slot.lines.includes(bad))slot.lines.push(bad);
 }
 const dialogueProfiles={
  'jiang-zhengyi':{
   greetings:jiangGreetings,
   usualGreeting:name=>`老样子？${name}。`,
   pollutionGreetings:['……你的状态看起来很不对劲。先坐下，别乱走动。','是我眼花了吗？你的轮廓好像在晃。去医疗部报备了吗？','你今天是不是接触了什么异常？','（皱眉盯着你）……身上带着这种东西进酒吧，你就不怕连累我写事故报告？'],
   smallTalk:['闲来无事，可以看看纸杯垫。','业绩？没有这种东西，不过不用担心我的薪酬。','（翻看值班表）','为什么经常看见我？因为上次赌约输得还挺惨的。','唉，就连我也无法忍受继续在这值班了。','有些时候，也会稍微羡慕一下在普通世界生活的“我”。','（擦杯子）','忘记补货了。','你看过纸杯垫上面的字了吗？','有时候我觉得吧台底下应该藏一本《员工健康作息指南》。','听说隔壁部门最近又在加班？唉，真让人头疼。','有些人点完酒就趴在吧台上睡觉，真不知道该不该把她们叫醒。','下班之后去吃点清淡的东西吧……比如水煮菜。','……（小声嘀咕）下个月的排班表还没出来吗。','我对其她调酒师的意见吗？除了瓦尔和阿芙蕾，我都没有意见。','我个人不太欣赏某些人的处事风格。比如瓦尔和阿芙蕾。','有些人看起来没什么问题，但实际上只会给后勤和值班的人添麻烦。……我没指名道姓。'],
   conditionalTalk:[{when:'crowd',line:'今天这里还挺热闹的。'},{when:'crowd',line:'人一多，我就得打起十二分精神了。'},{when:'alcohol',line:'还是要少喝点酒。'},{when:'holding',line:'不合胃口？'},{when:'holding',line:'放久了口感会变差，趁现在喝吧。'},{when:'holding',line:'……再不喝的话，冰块就要全化光了。'},{when:'holding',line:'在想工作的事？先喝一口歇歇吧。'},{when:'employeeWithContainmentPresent',red:true,line:'只要它们安分守己，我懒得管。但要是敢在这里闹事……'},{when:'containmentPresent',red:true,line:'别觉得奇怪，我在盯着该盯的东西。'},{when:'containmentPresent',red:true,line:'真是搞不懂，为什么这种东西也能进酒吧。'},{when:'containmentPresent',red:true,line:'（擦杯子的力道明显变重了）'}]
  },
  waer:{
   greetings:waerGreetings,
   usualGreeting:name=>`还是${name}吗？哼哼，我就知道。`,
   containmentUsualGreetings:name=>[`哎呀，今天还是来喝${name}的吗？人类位面的这个配方，真的有这么合你胃口呀？^ ^`],
   pollutionGreetings:['哇啊啊——？！你的脸怎么在晃？','*揉揉眼睛* 诶，等下，不是我的眼睛花了……是你带了什么奇怪的东西进来吧？？','哇，好酷的特效……不是，我是说，你看起来状态不太对哦，要我帮你叫医疗部吗？'],
   nightContainmentGreetings:['哎呀，又见面啦～今天晚上也这么精神？*笑眯眯*','晚安哦，不过你应该不用睡觉吧？真好啊，我也想像你一样不用熬夜值早班……','别一直盯着酒柜看啦，你想喝什么直接跟我说，只要别自己翻进来拿就行。^ ^','*撑着下巴* 人类位面的食物和饮料，是不是还挺有意思的？要是下次你乖乖的，我偷偷请你吃颗糖怎么样？','嘘——小声点哦，只要你不闹事，我就睁一只眼闭一只眼～'],
   smallTalk:['你觉不觉得我们Sloper应该加一台卡拉OK机？到时候大家一起唱歌多开心啊。哎，绝对不是我想唱。','*骰子撞击声*\n….嗨呀——！什么手气！','*翻看值班表*\n哇…小蒋什么意思给我排这么多早班！！','你有没有点过歌？Nocturne for Dramoir那张歌单品味很好哦，调酒师倾情力荐！！','*哼歌声*\n你猜猜我刚刚哼的是什么歌！……哎，猜一下嘛，就是Sloper的点歌单里的！','你想摸摸我的脑袋吗？同事们都说摸完心情会变好哦～免费服务！\n…诶，你问为什么？那当然是因为我看穿了你隐藏在坚强外表之下的柔软与脆弱！','*擦杯子*   *举杯在灯光下欣赏自己的杰作*','——啊哈哈哈哈哈哈哈哈哈！！！蒋正义那个笨蛋忘记补货了！！明天必须嘲笑她！','～🎵～～☝️～‼️～🎶⤴️——🎙️🤌🤌！！😎🎧🎶🎵🔂','纸杯垫上面有时候有字哦！喝完之后可以看看，有时候会有很有意思的留言。','跟你说哦，和碧翠鲁特一起吃饭真的超——级舒心！哪怕我把食堂的新菜全部评价一遍，她也会笑眯眯地听我说完。','*趴在吧台上叹气* 唉，昨天我想找独一聊天，结果我说了十分钟，她就回了一个“嗯”……','我跟你说，每次碧翠鲁特留给我的交接班便签都写得超清楚！比如哪瓶糖浆快见底了需要补货啦、什么饮品口味需要调整啦……不像某个人，交接单上只有冷冰冰的四个字：“无事。”','*小声* 我好像看到阿芙蕾了……我先溜了。','*翻零食袋哗啦响* 你吃不吃？这是刚从后勤部……咳，我是说从正规渠道弄来的脆片！超香的！'],
   albumTalk:['悄悄告诉你，Sloper 歌单里的大多数歌曲，都是独一加进去的……包括现在这首。'],
   head:['*把头低下来*  摸吧。','摸一次请支付一包芝士玉米片——','; )心情有变好一些吗？'],
   arms:['喂！酒水要撒出来了！真是的……','胳膊痒痒的…','别在我工作时捣乱…！💢'],
   conditionalTalk:[
    {when:'crowd',line:'今天人好多啊～哈喽哈喽every one！Welcome to Sloper!\n你们在聊什么呢？让我也听听呗；p'},
    {when:'alcohol',line:'好喝吗？这杯是专属于你的瓦尔特调哦。'},
    {when:'employeeWithContainmentPresent',red:true,line:'别一直盯着那边看啦，越看越容易对上视线……先喝你的饮料吧。'},
    {when:'employeeWithContainmentPresent',red:true,line:'你说，它们喝完东西之后，会不会也觉得 Sloper 挺舒服的？'}
   ]
  },
  duyi:{
   greetings:duyiGreetings,
   usualGreeting:name=>`${name}？`,
   usualGreetings:name=>[`${name}？`,`${name}？我先问一下，显得流程完整。`,'需要酒单吗？'],
   pollutionGreetings:['嗯，你的眼睛看起来有点花。','你的屏幕似乎有点脏。','真是别致的出场特效。'],
   nightContainmentGreetings:['看起来只是个不肯睡觉的客人呢。','晚上好。今晚能平静结束，对你我都有好处。'],
   smallTalk:['我在工作。看起来不像，是这份工作的优点。','*擦杯子*万业携生欠我工资。','万业携生说员工福利很好。比如，我可以免费站在这里发呆。','很多人好奇像我这样不喝酒的人怎么当调酒师。很简单，靠记住配方，和一点点演技。','调酒师不喝酒是个很大的优点。您不觉得吗？','不喝酒的好处是，无论今晚发生什么，明天早上我都记得一清二楚。没有威胁的意思，我是不会干出记录客人的醉态和胡话那种事情来的。','反正我不喝酒。所以我能很清醒地看着你们喝醉。','*擦杯子* 请别误会，很多时候我并不是在讽刺谁。我只是由衷地佩服万业携生的员工在根本无力改变任何现状的情况下，依然能保持如此饱满的责任感和焦虑感。','我总是在德兰·瓦尔那段毫无信息密度的长篇大论里礼貌地保持沉默。您难道不觉得这算一种难得的体贴吗？','万业携生的复活技术十分成熟，在医疗舱里重新醒来后，您除了记得自己曾经死亡过一次以外，对“死亡”几乎不会有任何具体的实感。只是我不需要依赖这种技术。重生与死亡正如潮汐，定时而稳定地在我的身上降临，且从不征求我的意见。','啤酒兑啤酒这种配方，大概也只有阿芙蕾能面不改色地端给客人了。','如果你想找一个会笑眯眯听你把工作日抱怨倒完的人，请找碧翠鲁特吧。我这里只提供毫无感情的附和。','万业携生把我们从各自的位面聚在一起，关进同一个笼子里，到底是出于某种伟大、崇高而遥远的理想，还是单纯因为她们自己也没别的事可干？'],
   conditionalTalk:[{when:'selfContainment',red:true,line:'每次看蔣正一对着收容物露出一副恨不得当场换班的表情，我都觉得 Sloper 的排班制度还是挺有人情味的。这是我为数不多喜欢的地方。'},{when:'selfContainment',red:true,line:'每天被关在收容室里，感觉怎么样？  至少没人会隔三岔五跑进去让你不得不充满礼貌地反复询问“今天想喝点什么”。'},{when:'selfContainment',red:true,line:'有没有想过毁了收容部？如果有的话，记得提前告诉我一下具体日期，我好提前请个假，顺便找个视野好一点的观景台搬把椅子坐着看。'},{when:'selfContainment',red:true,line:'你们收容物之间私底下会有联系吗？比如在一起讨论“先拆后勤部还是先拆武器部”之类的建设性话题。'},{when:'selfContainment',red:true,line:'人类发明酒精，我猜是为了逃避清醒时不得不面对的现实。你来这儿点饮料，又是为了什么？'},{when:'rank5000',line:'哇哦。在我面前的真是难得一遇的行走的酒桶啊。'},{when:'rank10000',line:'你知道自己喝了多少酒精吗？顺带一提，我这里帮呼叫医疗部需要加收2%的服务费。'}],
   coasterTalk:['可以看看杯垫，上面偶尔会有一些“小惊喜”。','你看过杯垫了吗？','本店的杯垫留言完全免费。'],
   albumTalk:['很多人认为这首专辑的很多歌都像鬼叫，但我认为它自有一番风味，您觉得呢？','您听不下去可以点播别的歌曲的。这张专辑就是为此而生的。']
  },
  afulei:{
   greetings:afuleiGreetings,
   usualGreeting:name=>`老样子，还是${name}吗？`,
   pollutionGreetings:['你的眼睛可能有点花。还是说，是屏幕有点脏？','欢迎光临。虽然你现在看起来随时要掉帧了。'],
   smallTalk:['*打牌音效* 对了你知道吗，在公司内网稳定之前我靠打牌赚了两亿哦！','还没想好喝什么吗？','我很喜欢爵士乐，赶ddl的时候听有一种缓慢的焦虑感——部长当然也是有ddl要赶的。','喝点气泡水挠挠嗓子好了。','法棍偶尔会来这里找我，运气好的话，你也可以摸摸她。','我不在这里展示我做的甜品……但如果你实在想吃可以直接来部长办公室。','偶尔也会想喝点其她种类的酒吧？比如苦瓜鸡尾酒什么的？','入职测试真是辛苦啊，对吧？后面还有更辛苦的！','纸杯垫上面有时候会看见留言哦。','如果我把法棍的照片印在纸杯垫上，会不会有很多人来收藏？','唉，昨天刚加完班，今天就又要开会……我想把会议室炸了，开玩笑的，大概。','其实吧，我不太擅长拒绝别人……除非你是来找我批重型武器的，那没得商量。','哎呀，又到了想吃三文鱼的时间。冷链什么时候才能通到酒吧来啊！','刚刚在想要不要给酒吧换个新名字，比如“法棍和她的冤大头主人们”，算了，太长了。','你们有没有觉得，蒋正一那家伙每次看我都像在看什么麻烦制造机？我明明超乖的！','德兰·瓦尔天天就知道盯着那些值班表，哪有我这么体恤下属（虽然经常想逃班）。','要不要在酒吧搞个“摸法棍收费”的项目？一回五百，收入全用来买三文鱼。'],
   albumTalk:['酒吧歌单里有好多鬼叫，不知道谁加进去的。'],
   containmentTalk:['法棍也很喜欢来酒吧，但她老想趴在吧台上。你们平时有见过面吗？','怎么，看我干嘛？部长就不能在这里发呆吗。'],
   head:['翘毛是天生的，压不下去。','头发遮住的地方封印了冥界的魔鬼——开玩笑的。'],
   arms:['……？','？','我昨天练臂了，怎么样，很结实是不是？','我的拳头想喝血了。','别捏了，再捏我就要用这只拳头去打沙袋了——或者打你。','你要是羡慕的话，下次可以跟我一起去健身房啊，部长收费教你。'],
   conditionalTalk:[
    {when:'crowd',line:'喔，今天很热闹嘛，工作都完成了吗？'},
    {when:'crowd',line:'人太多忙不过来的话，我会叫法棍来帮忙的。'},
    {when:'alcohol',line:'喜欢吗？要不要再来一杯？'},
    {when:'alcohol',line:'再来一杯？'},
    {when:'alcohol',line:'喜欢吗？'},
    {when:'alcohol',line:'还要吗？'},
    {when:'holding',line:'快点喝呀，你不喝我都要渴死了。'}
   ]
  }
 };
 const keptDrinkLines={
  'jiang-zhengyi':{
   direct:['*看了一眼留酒单* {留酒人}给你留了杯酒。','吧台上还寄着一杯写着你名字的酒，是{留酒人}留的。'],
   public:['有人给你留了杯东西。','这里有杯留给你的酒。','吧台上正好有一杯别人留给“下一位客人”的酒。既然你先推门进来，按规矩就归你了。','前一位客人多买了一杯，说留给下一个进门的人。碰巧是你，拿好吧。']
  },
  afulei:{
   direct:['哦，{留酒人}指名给你留了杯酒。看来你在公司里混得还不错。','{留酒人}专门给你寄了杯东西在吧台上。为什么不顺便请我喝一杯？'],
   public:['运气不错嘛，前脚刚有人留了杯“给下一位”，后脚你就进来了。这杯归你了。','吧台上有杯无主之酒，留给下一个进门的倒楣蛋——我是说幸运儿。喝不喝随你。']
  },
  waer:{
   direct:['哇哦！{留酒人}专门指定留给你的哦～*推过去* 有人挂念的感觉是不是超——级棒！:D'],
   anonymous:['嘘——有位神秘人专门指名给你留了杯酒！*眨眨眼* 猜猜是谁？','你的名字下面挂着一杯匿名留酒哦～*探头*'],
   public:['恭喜中奖！前面有人留了杯酒给“下一位进门的人”，刚好撞到你进门啦～请慢用！','哇，你好幸运！吧台上有杯免费的“下一位盲盒”，归你啦！别客气，快喝快喝～']
  },
  duyi:{
   direct:['你有一杯指定留酒。'],
   real:['{留酒人}专门指定留给你的。'],
   public:['吧台上正好有一杯留给“下一位”的酒。','前一位客人钱多得没处花，留了杯酒给下一个推门进来的人。恭喜，你是这个随机事件的唯一受益者。']
  }
 };
 let lastGreeting='',lastChatter='';
 function pickLine(lines,last){if(!lines.length)return '';const pool=lines.filter(line=>line!==last);return pool[Math.floor(Math.random()*pool.length)]||lines[0];}
 function pickSpeech(ordinary,special,last,{exclusive=false}={}){const containment=!!special.length&&(exclusive||!ordinary.length||Math.random()<2/3),text=pickLine(containment?special:ordinary,last);return {text,containment};}
 function keptDrinkSpeech(item){
  const lines=keptDrinkLines[snapshot?.npc.id];if(!lines)return '';
  const pool=item.recipientMode==='public'?lines.public:[...lines.direct,...(item.recipientMode==='real'?lines.real||[]:[]),...(item.senderMode==='anonymous'?lines.anonymous||[]:[])];
  return pickLine(pool,'').replaceAll('{留酒人}',item.senderName||'有人');
 }
 function showPendingKeptDrink(){
  if(!welcomeFinished||!open||document.hidden||document.querySelector('dialog[open]')||!snapshot?.npc||!$('[data-bar-bubble]').hidden)return false;
  while(pendingKeptLines.length){const next=pendingKeptLines.shift();if(!snapshot.storedDrinks?.items?.some(item=>item.id===next.id&&item.direction==='incoming'&&item.status==='pending'))continue;bubble(next.line,4500);return true;}
  return false;
 }
 function checkKeptDrinks(includePublic=false){
  if(!welcomeFinished||!snapshot)return;
  const unseen=(snapshot.storedDrinks?.items||[]).filter(item=>item.direction==='incoming'&&item.status==='pending'&&!announcedKeptIds.has(item.id));
  for(const item of unseen)announcedKeptIds.add(item.id);
  const chosen=unseen.find(item=>item.recipientMode!=='public')||(includePublic?unseen.find(item=>item.recipientMode==='public'):null);
  if(!chosen)return;const line=keptDrinkSpeech(chosen);if(!line)return;
  pendingKeptLines.push({id:chosen.id,line});showPendingKeptDrink();
 }
 function localGreeting(){const dialogue=dialogueProfiles[snapshot?.npc.id];if(!dialogue)return '';const hour=new Date().getHours(),usual=snapshot?.regularDrink,timeLines=dialogue.greetings.find(slot=>hour>=slot.from&&hour<slot.to)?.lines||[];if(!snapshot.selfIsContainment&&window.AVEDContamination?.enabled?.()&&dialogue.pollutionGreetings?.length){const text=pickLine(dialogue.pollutionGreetings,lastGreeting);lastGreeting=text;return {text,containment:true};}let special=snapshot?.npc.containmentGreetings||[];if(special.length&&snapshot.npc.shiftId==='night'&&dialogue.nightContainmentGreetings)special=[...special,...dialogue.nightContainmentGreetings];if(special.length&&usual&&dialogue.containmentUsualGreetings)special=[...special,...dialogue.containmentUsualGreetings(usual.name)];const ordinary=[...timeLines,...(usual?dialogue.usualGreetings?.(usual.name)||[dialogue.usualGreeting(usual.name)]:[])],speech=pickSpeech(ordinary,special,lastGreeting,{exclusive:snapshot.npc.id==='jiang-zhengyi'});lastGreeting=speech.text;return speech;}
 function localChatter(){
  const dialogue=dialogueProfiles[snapshot?.npc.id];if(!dialogue)return '';
  const currentDrink=drinks.find(drink=>drink.id===snapshot?.myDrink?.drinkId);
  const rankedMl=Number(snapshot?.leaderboard?.items?.find(item=>item.employeeId===snapshot?.selfId)?.totalMl)||0;
  const conditions={crowd:(snapshot?.onlineCount||0)>=4,alcohol:(snapshot?.myDrink?.remainingMl||0)>0&&Number(currentDrink?.serving?.strength)>0,holding:!!snapshot?.myDrink&&snapshot.myDrink.remainingMl>0&&snapshot.myDrink.sipsTaken===0&&Date.now()-Date.parse(snapshot.myDrink.createdAt)>=120000,containmentPresent:!!snapshot?.guests?.some(guest=>guest.isContainment),employeeWithContainmentPresent:!snapshot?.selfIsContainment&&!!snapshot?.guests?.some(guest=>guest.isContainment),selfContainment:!!snapshot?.selfIsContainment,rank5000:rankedMl>5000,rank10000:rankedMl>10000};
  const conditional=dialogue.conditionalTalk.filter(item=>conditions[item.when]),ordinary=[...dialogue.smallTalk,...conditional.filter(item=>!item.red).map(item=>item.line),...(snapshot?.npc.id==='duyi'&&snapshot.hasCoasterMessages?dialogue.coasterTalk:[]),...(dialogue.albumTalk&&currentMusicTrack?.album==='Analog Ambience'?dialogue.albumTalk:[])],baseSpecial=snapshot?.npc.id==='afulei'&&conditions.containmentPresent?dialogue.containmentTalk:[],special=[...baseSpecial,...conditional.filter(item=>item.red).map(item=>item.line)],speech=pickSpeech(ordinary,special,lastChatter);
  lastChatter=speech.text;return speech;
 }
 function greetWhenReady(visit){if(!open||version!==visit)return;if(document.querySelector('dialog[open]')||(snapshot?.npc.image&&!$('.bar-npc').complete)){welcomeTimer=setTimeout(()=>greetWhenReady(visit),400);return;}const greetingDuration=bubble(localGreeting(),3500);welcomeShown=true;giftTimer=setTimeout(()=>{if(!open||version!==visit)return;welcomeFinished=true;checkKeptDrinks(true);},greetingDuration||0);}
 function positionPortraitZones(){const portrait=$('.bar-npc'),scene=$('.bar-scene').getBoundingClientRect(),figure=portrait.getBoundingClientRect(),active=open&&!portrait.hidden&&figure.width>0;for(const zone of portraitZones){zone.hidden=!active;if(!active)continue;const part=zone.dataset.portraitPart;zone.setAttribute('aria-label',part==='head'?`摸摸${snapshot.npc.name}的头`:part==='arms'?`碰一下${snapshot.npc.name}的胳膊`:`碰一下${snapshot.npc.name}`);const bounds=part==='head'?[.26,.02,.5,.36]:part==='arms'?[.06,.5,.86,.32]:[0,0,1,.78];zone.style.left=figure.left-scene.left+figure.width*bounds[0]+'px';zone.style.top=figure.top-scene.top+figure.height*bounds[1]+'px';zone.style.width=figure.width*bounds[2]+'px';zone.style.height=figure.height*bounds[3]+'px';}}
 function positionBubble(){
  const box=$('[data-bar-bubble]'),portrait=$('.bar-npc');if(box.hidden)return;if(portrait.hidden){const scene=$('.bar-scene').getBoundingClientRect();box.dataset.side='left';box.style.width=Math.min(260,Math.max(140,scene.width*.52))+'px';box.style.left=Math.max(10,scene.width*.5-box.offsetWidth*.5)+'px';box.style.top='16px';box.style.fontSize='';for(let size=parseFloat(getComputedStyle(box).fontSize);box.offsetHeight>scene.height-62&&size>10;){size--;box.style.fontSize=size+'px';}return;}
  const scene=$('.bar-scene').getBoundingClientRect(),figure=portrait.getBoundingClientRect(),edge=10,gap=10;
  if(!scene.width||!figure.width)return;
  const leftSpace=Math.max(0,figure.left-scene.left-edge-gap),rightSpace=Math.max(0,scene.right-figure.right-edge-gap);
  const side=leftSpace>=rightSpace?'left':'right',space=Math.max(leftSpace,rightSpace);
  const longLines=['waer','afulei','duyi'].includes(snapshot?.npc.id);
  const width=Math.min(Math.max(96,Math.min(longLines?260:210,scene.width*(longLines ? 0.4 : 0.28))),Math.max(76,space));
  box.dataset.side=side;box.style.width=width+'px';
  box.style.left=Math.max(edge,Math.min(scene.width-edge-width,(side==='left'?figure.left-scene.left-width-gap:figure.right-scene.left+gap)))+'px';
  box.style.fontSize='';
  for(let size=parseFloat(getComputedStyle(box).fontSize);box.offsetHeight>scene.height-56&&size>10;){size--;box.style.fontSize=size+'px';}
  const top=figure.top-scene.top+Math.min(22,figure.height*.08);
  box.style.top=Math.max(edge,Math.min(scene.height-box.offsetHeight-46,top))+'px';
 }
 function bubble(line,duration=3500){const {text,containment}=typeof line==='string'?{text:line,containment:false}:line||{};if(!text)return 0;clearTimeout(bubbleTimer);const box=$('[data-bar-bubble]'),displayText=text.replace(/\*([^*]+)\*(?=\S)/g,'*$1* ');box.dataset.containment=containment?'true':'false';box.replaceChildren(...displayText.split(/(\*[^*]+\*)/g).filter(Boolean).map(part=>{if(part.startsWith('*')&&part.endsWith('*')){const em=document.createElement('em');em.textContent=part.slice(1,-1);return em;}return document.createTextNode(part);}));box.hidden=false;positionBubble();const visibleFor=Math.max(duration*2,Math.min(24000,5000+Array.from(text).length*170));bubbleTimer=setTimeout(()=>{box.hidden=true;showPendingChatter();},visibleFor);return visibleFor;}
 function showPendingChatter(){if(showPendingKeptDrink())return;if(!pendingChatter||!open||document.hidden||menu.open||!snapshot?.npc||!$('[data-bar-bubble]').hidden)return;pendingChatter=false;bubble(localChatter(),4500);}
 menu.addEventListener('close',()=>{if(open)showPendingChatter();});
 document.addEventListener('close',()=>{if(open)setTimeout(showPendingChatter,0);},true);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)showPendingChatter();});
 function clearBubble(){clearTimeout(bubbleTimer);const box=$('[data-bar-bubble]');box.hidden=true;box.dataset.containment='false';box.replaceChildren();}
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
  const key=JSON.stringify([capacity,shown,drinks,Math.round(left),Math.round(right),Math.round(baseline),unit,duyiBigCup]);if(key===layout)return;layout=key;
  const positions=capacity===3?[.5,.2,.8]:capacity===5?[.5,.3,.7,.1,.9]:[.5,.34,.66,.18,.82,.06];
  const previousFills=new Map([...glasses.querySelectorAll('.bar-drink-lift')].map(cup=>[cup.closest('[data-glass-owner]').dataset.glassOwner+':'+(cup.dataset.vessel||'native'),{order:cup.dataset.orderId,fill:Number(cup.dataset.fillRatio)}]));
  glasses.innerHTML=shown.map((guest,i)=>{
   const item=drinks.find(x=>x.id===guest.drink?.drinkId),drink=item?{...item,image:window.AVEDBarDrinkArt.imageFor(item,guest.drink)}:null;if(!drink&&!guest.glassId)return '';const mine=guest.employeeId===selfId,m=drink?metrics(drink):{width:0,height:0},shot=drink?.id.endsWith('-shot'),remaining=guest.drink?.remainingMl??0,ratio=guest.drink?.volumeMl?remaining/guest.drink.volumeMl:0;
   const style=`width:${m.fullWidth}px;height:${m.fullHeight}px;left:${m.x}px;top:${m.y}px`,alt=drink?(mine?'你的'+drink.name:guest.alias+'点的'+drink.name):(mine?'你的空杯':guest.alias+'的空杯');
   const image=window.AVEDBarDrinkArt?.render(drink,guest.drink,m,esc,guest.employeeId,alt,{glassId:guest.glassId,unit,compact:!mine})||`<span class="bar-drink-sprite" data-drink-motion data-splash-color="${window.AVEDBarDrinkArt?.color(drink)||'#ddc9a4'}" style="width:${m.width}px;height:${m.height}px"><img src="${esc(shot?'/assets/bar/onyx-shot.png':drink.image)}" style="${style}" alt="${esc(alt)}">${shot&&remaining>0?`<img src="${esc(drink.image)}" style="${style};clip-path:inset(${15+(1-ratio)*48}% 0 0 0)" alt="" aria-hidden="true">`:''}</span>`;
   const caption=mine?(!drink?'你的空杯':remaining>0?'你的这一杯':'已喝完'):guest.alias;
   return `<figure class="bar-glass ${mine?'own':''}${mine&&duyiBigCup?' is-enlarged':''}" data-glass-owner="${guest.employeeId}" style="--glass-left:${left+(right-left)*positions[i]}px" title="${esc(alt)}">${mine?`<button type="button" class="bar-glass-action bar-own-action" data-my-drink aria-label="我的饮品">${image}</button>`:`<button type="button" class="bar-glass-action" data-cheers-target="${guest.employeeId}" aria-label="与${esc(guest.alias)}互动">${image}</button>`}<figcaption class="${guest.isContainment?'bar-containment-name':''}">${esc(caption)}</figcaption></figure>`;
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
  messages.innerHTML=sorted.map(item=>`<article class="bar-message ${item.employeeId===snapshot?.selfId?'mine':''}"><header><span class="${item.isContainment?'bar-containment-name':''}">${esc(item.alias)}</span><time>${esc(new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(item.createdAt)))}</time></header><p>${esc(item.body)}</p></article>`).join('');
  if(older)log.scrollTop=oldTop+log.scrollHeight-oldHeight;else if(initial||pinned)log.scrollTop=log.scrollHeight;
 }
 function receive(data,{initial=false}={}){
  if(!open||String(data.selfId)!==String(getUser()?.id))return;
  if(feedback.textContent==='连接中断，正在重试。')tell('');
  if(snapshot&&data.serverTime<snapshot.serverTime)return;
  const dayChanged=snapshot&&snapshot.day!==data.day;if(snapshot&&snapshot.npc.id!==data.npc.id)clearBubble();snapshot=data;notifications.receive(data,{initial});personal.receive(data,{initial});receivedAt=Date.now();extras.receive(data);paintMusic();root.dataset.bartender=data.npc.id;onBalance(data.balance);
  $('[data-bar-online]').textContent=data.onlineCount+' 人在座';$('[data-bar-menu]').disabled=false;$('[data-bar-npc]').textContent=data.npc.name;$('[data-bar-switch]').hidden=(data.bartenderOptions?.length||0)<2;const portrait=$('.bar-npc');portrait.hidden=!data.npc.image;if(data.npc.image){if(portrait.getAttribute('src')!==data.npc.image)portrait.src=data.npc.image;portrait.alt=data.npc.name+'的立绘';}positionBubble();positionPortraitZones();$('[data-bar-balance]').textContent=money(data.balance);
  if(initial||!paginationStarted&&nextBefore===null){nextBefore=data.nextBefore;$('[data-bar-more]').hidden=!nextBefore;}
  if(dayChanged){layout='';}
  paintGlasses();paintMessages(data.items,{initial});paintCheers();animateCheers(data.cheers,{initial});play.receive(data,{initial});hospitality.receive();paintPayment();
  if(welcomeFinished){const visit=version;setTimeout(()=>{if(open&&version===visit)checkKeptDrinks();},0);}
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
  messageStore.clear();messages.dataset.key='';nextBefore=null;paginationStarted=false;layout='';duyiBigCup=false;welcomeShown=false;welcomeFinished=false;pendingChatter=false;announcedKeptIds.clear();pendingKeptLines.length=0;jiangNoticeAt=null;lastAlbumTrack=null;currentMusicTrack=null;snapshot=null;$('[data-bar-glasses]').replaceChildren();tell('');$('[data-bar-menu]').disabled=true;paintMusic();
  try{
   const data=await api('/api/player/bar');if(!open||version!==visit)return;drinks=data.menu;renderMenu();receive(data,{initial:true});if(!muted)music.play().catch(()=>{muted=true;paintMusic();});
   source=new EventSource('/api/player/bar/events');source.addEventListener('bar',event=>{if(!open||version!==visit)return;try{receive(JSON.parse(event.data));}catch{}});source.onerror=()=>{if(version===visit){tell('连接中断，正在重试。');$('[data-bar-online]').textContent='— 人在座';api('/api/me',{retries:0}).catch(error=>{if(error.status===401&&version===visit){leave();window.AVEDFeedback.alert('接入已失效，请重新登录。');}});}};
   welcomeTimer=setTimeout(()=>greetWhenReady(visit),250);
   chatterTimer=setInterval(()=>{if(open&&!document.hidden&&!menu.open&&snapshot?.npc){pendingChatter=true;showPendingChatter();}},120000);
  }catch(error){if(version!==visit)return;tell(error.message);$('[data-bar-online]').textContent='— 人在座';}
 }
 function leave({navigation=true}={}){
  closeSound();music.stop();if(!open)return;open=false;version++;welcomeShown=false;welcomeFinished=false;pendingChatter=false;pendingKeptLines.length=0;duyiBigCup=false;lastAlbumTrack=null;currentMusicTrack=null;portraitZones.forEach(zone=>zone.hidden=true);personal.close();play.close();hospitality.close();extras.close();source?.close();source=null;clearTimeout(welcomeTimer);clearTimeout(giftTimer);clearTimeout(bubbleTimer);clearTimeout(cheersTimer);clearInterval(chatterTimer);for(const timer of splashTimers)clearTimeout(timer);splashTimers.clear();root.querySelectorAll('.bar-pixel-splash').forEach(drop=>drop.remove());music.stop();if(menu.open)menu.close();root.hidden=true;document.body.classList.remove('bar-room-open');document.documentElement.classList.remove('bar-room-root-open');document.querySelector('#inner-app-view').inert=false;
  const noticeAt=navigation?jiangNoticeAt:null;jiangNoticeAt=null;
  if(navigation&&location.hash==='#/bar')history.replaceState(history.state,'',returnHash);if(navigation)onExit?.();window.dispatchEvent(new Event('aved-bar-change'));nav.focus();
  if(noticeAt)setTimeout(()=>showJiangNotice(noticeAt),0);
 }
 let asking=false;nav.onclick=async()=>{if(!getUser()||asking)return;asking=true;try{if(await window.AVEDFeedback.confirm('进去坐坐？',{title:'Sloper',tone:'info',confirmLabel:'进入酒吧',cancelLabel:'取消'}))enter();}finally{asking=false;}};
 $('[data-bar-exit]').onclick=()=>leave();
 let switchingBartender=false;
 $('[data-bar-switch]').onclick=async()=>{
  if(switchingBartender||!snapshot)return;
  const options=snapshot.bartenderOptions||[],index=options.findIndex(item=>item.id===snapshot.npc.id),next=options[(index+1)%options.length];if(!next||next.id===snapshot.npc.id)return;
  const visit=version,button=$('[data-bar-switch]');switchingBartender=true;button.disabled=true;clearTimeout(welcomeTimer);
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
  try{const data=await api('/api/player/bar/'+(giftTarget?'gifts':'orders'),{method:'POST',body:pendingOrder});pendingOrder=null;if(!open||visit!==version)return;receive(data);menu.close();tell(giftTarget?'请客邀请已送出。':'');if(data.bartenderLine)bubble({text:data.bartenderLine,containment:!!data.bartenderLineContainment},5000);}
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
 let chargeAudioContext=null,chargeChime=null;
 function prepareChargeSound(){
  if(window.AVEDWebSound?.enabled()===false)return;
  const AudioContextClass=window.AudioContext||window.webkitAudioContext;if(!AudioContextClass)return;
  chargeAudioContext ||= new AudioContextClass();
  if(chargeAudioContext.state==='suspended')chargeAudioContext.resume().catch(()=>{});
  chargeChime ||= fetch('/assets/income-voice/receipt-v2/chime-large.mp3').then(response=>{if(!response.ok)throw Error('铃声音频不可用');return response.arrayBuffer();}).then(data=>chargeAudioContext.decodeAudioData(data)).catch(()=>{chargeChime=null;return null;});
 }
 async function playChargeSound(){
  if(window.AVEDWebSound?.enabled()===false)return;
  prepareChargeSound();const buffer=await chargeChime;if(!buffer||chargeAudioContext.state!=='running')return;
  const source=chargeAudioContext.createBufferSource(),gain=chargeAudioContext.createGain();source.buffer=buffer;gain.gain.value=Math.min(1,Math.max(0,window.AVEDWebSound?.volume()??.75));source.connect(gain);gain.connect(chargeAudioContext.destination);
  source.onended=()=>{source.disconnect();gain.disconnect();};source.start();
 }
 function showChargeEffect(scene,point,x,y,amount){
  const cost=document.createElement('span');cost.className='bar-touch-charge';
  cost.textContent=`-${Number(amount).toLocaleString()} ¤`;cost.style.left=Math.max(0,Math.min(point.width,x-point.left))+'px';cost.style.top=Math.max(0,Math.min(point.height,y-point.top))+'px';scene.append(cost);
  cost.addEventListener('animationend',()=>cost.remove(),{once:true});setTimeout(()=>cost.remove(),1300);
  playChargeSound().catch(()=>{});
 }
 for(const event of ['hashchange','popstate','aved-bar-change'])window.addEventListener(event,()=>{if(!mayPlayMusic())music.stop();});
 portraitZones.forEach(zone=>zone.onclick=async event=>{const portrait=$('.bar-npc'),scene=$('.bar-scene');portrait.classList.remove('bar-npc-touched');void portrait.offsetWidth;portrait.classList.add('bar-npc-touched');const point=scene.getBoundingClientRect(),target=zone.getBoundingClientRect(),x=event.detail?event.clientX:target.left+target.width/2,y=event.detail?event.clientY:target.top+target.height/2,spark=document.createElement('span');spark.className='bar-portrait-spark';spark.setAttribute('aria-hidden','true');spark.style.left=Math.max(0,Math.min(point.width,x-point.left))+'px';spark.style.top=Math.max(0,Math.min(point.height,y-point.top))+'px';scene.append(spark);spark.addEventListener('animationend',()=>spark.remove(),{once:true});setTimeout(()=>spark.remove(),800);const part=zone.dataset.portraitPart,npcId=snapshot?.npc.id;if(['duyi','jiang-zhengyi'].includes(npcId)){const visit=version;if(npcId==='duyi')prepareChargeSound();try{const data=await api('/api/player/bar/touch',{method:'POST',body:{part,requestId:crypto.randomUUID()}});if(!open||version!==visit)return;receive(data);if(data.bartenderLine)bubble(data.bartenderLine,5000);if(npcId==='jiang-zhengyi'&&['你是哪个部门的？员工编号给我。','……..？……我会联系你的部长。'].includes(data.bartenderLine))jiangNoticeAt??=new Date();if(data.touchCharge&&npcId==='duyi')showChargeEffect(scene,point,x,y,data.touchCharge);}catch(error){if(open&&version===visit)tell(error.message);}return;}const lines=dialogueProfiles[npcId]?.[part];if(lines)bubble(pickLine(lines,''));});
 $('.bar-npc').addEventListener('animationend',()=>$('.bar-npc').classList.remove('bar-npc-touched'));
 $('.bar-npc').addEventListener('load',()=>{positionBubble();positionPortraitZones();});
 root.addEventListener('aved-bar-track-change',event=>{const track=event.detail;currentMusicTrack=track;if(!open||!welcomeShown||snapshot?.npc.id!=='duyi'||!track||track.album!=='Analog Ambience'||track.id===lastAlbumTrack)return;lastAlbumTrack=track.id;if(document.hidden||menu.open)return;setTimeout(()=>{if(open&&snapshot?.npc.id==='duyi'&&!document.hidden&&!menu.open&&$('[data-bar-bubble]').hidden)bubble(pickLine(dialogueProfiles.duyi.albumTalk,''),4500);},1000);});
 const sceneObserver=new ResizeObserver(()=>{if(open){paintGlasses();positionBubble();positionPortraitZones();}});sceneObserver.observe($('.bar-scene'));window.addEventListener('resize',()=>{if(open){paintGlasses();positionBubble();positionPortraitZones();}});window.addEventListener('pagehide',()=>leave({navigation:false}));
 return {enter,leave,isOpen:()=>open};
};
