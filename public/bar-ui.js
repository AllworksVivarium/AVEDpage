/* Server-backed room. Cups are personal daily orders; other guests are real SSE connections. */
window.AVEDBar=function({api:request,esc,getUser,onBalance,onExit}){
 let switchWork=null,desiredBartender=null,confirmedNpc=null,departingTouches=Promise.resolve();
 const api=async(path,options)=>{
  if(switchWork&&options?.method&&options.method!=='GET'&&path.startsWith('/api/player/bar/')&&!['/api/player/bar/bartender','/api/player/bar/enter'].includes(path))await switchWork;
  return request(path,options);
 };
 const nav=document.createElement('button');nav.type='button';nav.className='nav-tab-btn w-full px-3 py-3 flex items-center gap-3 opacity-80 hover:opacity-100 text-left cursor-pointer transition';nav.dataset.nav='bar';nav.title='Sloper';nav.setAttribute('aria-label','Sloper');nav.innerHTML='<span class="sidebar-symbol" aria-hidden="true"></span><span class="sidebar-label truncate">Sloper</span>';
 document.querySelector('[data-nav=casino]').after(nav);
 const root=document.createElement('section');root.className='bar-room bar-night';root.hidden=true;root.setAttribute('aria-label','Sloper 酒吧');root.innerHTML=`<header class="bar-header"><button type="button" class="bar-exit" data-bar-exit>← 离开</button><div class="bar-brand"><b>Sloper</b><small>AFTER HOURS / AVED</small></div><span class="bar-online"><i></i><span data-bar-online>— 人在座</span></span><button type="button" data-bar-music aria-label="播放酒吧音乐" title="酒吧音乐">♫</button><section class="bar-sound-panel" data-bar-sound-panel aria-label="酒吧声音设置" hidden><label class="bar-sound-switch"><span>背景音乐</span><input type="checkbox" data-bar-music-enabled aria-label="背景音乐"></label><label class="bar-sound-level">音乐音量<input type="range" min="0" max="100" value="35" data-bar-volume aria-label="酒吧音乐音量"></label><div class="bar-sound-effects"><label class="bar-sound-switch"><span>进门铃声</span><input type="checkbox" data-bar-sfx="door" aria-label="进门铃声"></label><label class="bar-sound-switch"><span>消息提示声</span><input type="checkbox" data-bar-sfx="message" aria-label="消息提示声"></label><label class="bar-sound-switch"><span>她人的碰杯声</span><input type="checkbox" data-bar-sfx="others" aria-label="她人的碰杯声"></label><label class="bar-sound-level">提示音量<input type="range" min="0" max="100" data-bar-sfx-volume aria-label="酒吧提示音量"></label></div></section></header>
 <div class="bar-scene"><div class="bar-visuals"><div class="bar-stage"><img class="bar-background" src="/assets/bar/background.png" alt="像素酒吧的酒柜"><img class="bar-neon" src="/assets/bar/background.png" alt="" aria-hidden="true"><div class="bar-lighting" aria-hidden="true"></div><img class="bar-npc" hidden alt="今日值班调酒师"><img class="bar-counter" src="/assets/bar/counter.png" alt="" aria-hidden="true"></div><div class="bar-scene-caption">ON DUTY<span data-bar-npc>值班调酒师</span><button type="button" data-bar-switch hidden aria-label="切换调酒师">切换 ↻</button></div><div class="bar-bubble" data-bar-bubble hidden></div><div class="bar-glasses" data-bar-glasses></div></div><div class="bar-scene-bottom"><button type="button" data-bar-talk disabled>搭话</button><button type="button" data-bar-drink-button>喝一口</button><button type="button" data-bar-glassware>选杯</button><button type="button" class="bar-order-button" data-bar-menu>翻开酒单 ↗</button></div></div>
 <section class="bar-chat" aria-label="酒吧公共聊天"><header class="bar-chat-header"><b>吧台闲聊</b><div class="bar-cheers-invite" data-bar-cheers hidden aria-live="polite"></div></header><div class="bar-log" data-bar-log role="log" aria-label="酒吧聊天记录" aria-live="polite"><button type="button" data-bar-more hidden>调阅更早的闲聊</button><div data-bar-messages></div></div><form class="bar-chat-form"><select name="identityMode" aria-label="聊天身份"><option value="anonymous">匿名</option><option value="real">实名</option></select><textarea name="message" rows="1" maxlength="300" aria-label="酒吧消息" placeholder="说点什么吧……"></textarea><button type="submit">发送</button><p class="bar-feedback" data-bar-feedback role="status" hidden></p></form></section>
 <dialog class="bar-menu-dialog" aria-label="酒吧酒单"><header><div><h2>想喝点什么？</h2><small>THE COUNTER / DRINK MENU</small></div><button type="button" data-bar-menu-close aria-label="关闭酒单">×</button></header><p class="bar-menu-intro">余额 <strong data-bar-balance>—</strong></p><div class="bar-menu-tools"><button type="button" data-bar-coaster>杯垫留言</button><button type="button" data-bar-ranking>饮酒榜</button><button type="button" data-bar-tolerance>酒量设定</button></div><section class="bar-menu-cups" aria-label="选杯" data-bar-cups-menu hidden></section><section class="bar-menu-grid" data-bar-menu-grid></section><section class="bar-order-confirm" data-bar-confirm hidden><p data-bar-order-text></p><div><button type="button" data-bar-order-cancel>再看看</button><button type="button" class="bar-buy" data-bar-buy>确认点单</button></div></section></dialog>`;
 const backdrop=document.createElement('div');backdrop.className='bar-room-backdrop';backdrop.hidden=true;backdrop.setAttribute('aria-hidden','true');
 document.body.append(backdrop,root);
 const portraitZones=['body','head','arms-left','arms-right','ears-left','ears-right','ears-implant'].map(zoneId=>{const part=zoneId.startsWith('ears-')?'ears':zoneId.startsWith('arms-')?'arms':zoneId,button=document.createElement('button');button.type='button';button.className='bar-portrait-zone';button.dataset.portraitPart=part;button.dataset.portraitZone=zoneId;button.setAttribute('aria-label',part==='head'?'摸摸德兰·瓦尔的头':part==='arms'?'碰一下德兰·瓦尔的胳膊':'碰一下德兰·瓦尔');root.querySelector('.bar-scene').append(button);button.hidden=true;return button;});
 const $=selector=>root.querySelector(selector),menu=$('.bar-menu-dialog'),log=$('[data-bar-log]'),messages=$('[data-bar-messages]'),feedback=$('[data-bar-feedback]');
 let oneAppearanceShown=false;
 let open=false,version=0,source=null,snapshot=null,drinks=[],activeGroup=null,returnHash='#/profile',welcomeTimer=0,giftTimer=0,bubbleTimer=0,chatterTimer=0,pendingChatter=false,jiangNoticeAt=null,olderBusy=false,nextBefore=null,paginationStarted=false,selection=null,buying=false,pendingOrder=null,chatBusy=false,layout='',duyiBigCup=false,welcomeShown=false,welcomeFinished=false,lastAlbumTrack=null,currentMusicTrack=null;
 let talkReadyAt=0,talkTimer=0;
 const interactionStats=window.AVEDBarStats?.({api,getUser});
 let cheersMotionUntil=0,cheersLayoutTimer=0;
 const announcedKeptIds=new Set(),pendingKeptLines=[];
 const jiangNoticeLines=[
  time=>`你于 ${time} 在 Sloper 反复触摸值班调酒师。\n\n请与工作人员保持适当距离。`,
  time=>`关于你于 ${time} 在 Sloper 多次触碰蒋正一一事，\n\n现予以批评通告。`,
  time=>`你于 ${time} 在 Sloper 的行为已被记录。\n\n调酒师不是点单按钮，请停止反复触碰。`,
  time=>`蒋正一报告你于 ${time} 在值班期间反复触碰她。\n\n请尊重工作人员的个人空间。`,
  time=>`你于 ${time} 在 Sloper 收到口头提醒后仍继续触碰调酒师。\n\n现正式提醒：请勿再犯。`,
  time=>`你于 ${time} 在 Sloper 滞留期间，反复触碰在岗调酒师蒋正一且无视劝阻。\n现予以口头批评，切勿再犯。`,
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
 const play=AVEDBarPlay({root,api,esc,getSnapshot:()=>snapshot?{...snapshot,menu:drinks}:null,getIdentity:()=>identity.value,apply:data=>{receive(data);if(data.bartenderLine)bubble({text:data.bartenderLine,containment:!!data.bartenderLineContainment},5000);},onError:message=>tell(message)});
 let giftTarget=null,selectedRoundId=null;
 const payment=document.createElement('p');payment.className='bar-host-payment';payment.hidden=true;payment.innerHTML='<span></span><label><input type="checkbox" aria-label="使用全场买单" checked>由请客人买单</label>';menu.querySelector('.bar-menu-intro').after(payment);
 const hospitality=AVEDBarHospitality({root,api,esc,getSnapshot:()=>snapshot?{...snapshot,menu:drinks}:null,getIdentity:()=>identity.value,apply:data=>receive(data),openMenu:person=>openMenu(person),onCheers:person=>inviteCheers(person),onError:message=>tell(message)});
 const extras=AVEDBarExtras({root,api,esc,getSnapshot:()=>snapshot?{...snapshot,menu:drinks}:null,getIdentity:()=>identity.value,apply:data=>{receive(data);if(data.bartenderLine)bubble({text:data.bartenderLine,containment:!!data.bartenderLineContainment},5000);},onPreview:track=>music.preview(track),onPreviewStop:()=>music.stopPreview(),onPlayback:(request,serverTime)=>{if(snapshot)music.configure({...snapshot.music,request,serverTime});paintMusic();}});
 $('[data-bar-drink-button]').onclick=()=>play.sip();
 const money=n=>'¤ '+Number(n||0).toLocaleString();
 let cheersBusy=false,cheersAsking=false,cheersTimer=0,receivedAt=0;const seenCheers=new Set(),splashTimers=new Set();
 // Background synchronization does not interrupt the room.
 const tell=()=>{};
 let viewportFrame;
 function syncBarViewport(){
  cancelAnimationFrame(viewportFrame);viewportFrame=requestAnimationFrame(()=>{
   if(root.hidden)return;const viewport=window.visualViewport;
   if(!viewport||viewport.scale!==1){root.style.removeProperty('--bar-visible-height');root.style.removeProperty('--bar-visible-top');root.classList.remove('bar-keyboard-open');return;}
   root.style.setProperty('--bar-visible-height',viewport.height+'px');root.style.setProperty('--bar-visible-top',viewport.offsetTop+'px');
   const editing=root.contains(document.activeElement)&&document.activeElement.matches('input,textarea');
   root.classList.toggle('bar-keyboard-open',editing&&document.documentElement.clientHeight-viewport.height>120);
  });
 }
 window.visualViewport?.addEventListener('resize',syncBarViewport);window.visualViewport?.addEventListener('scroll',syncBarViewport);
 root.addEventListener('focusin',syncBarViewport);root.addEventListener('focusout',syncBarViewport);window.addEventListener('resize',syncBarViewport);
 // Device-local time; greetings and chatter never enter the shared chat stream.
 const dialogueOverrides=()=>snapshot?.dialogueOverrides||{};
 let dialogueEventValues={};
 const getDialogueContext=()=>({...snapshot?.dialogueVariables,'{真名}':snapshot?.dialogueVariables?.['{真名}']||getUser()?.name,'{饮品名}':drinks.find(drink=>drink.id===snapshot?.myDrink?.drinkId)?.name,'{常喝饮品名}':snapshot?.regularDrink?.name,'{其她客人}':snapshot?.guests?.find(guest=>guest.employeeId!==snapshot.selfId)?.alias,...dialogueEventValues});
 const triggerRolls=AVEDBarDialogue.createTriggerRolls(()=>snapshot?.dialogueTriggerSettings||{});
 const serverDialogue=AVEDBarDialogue.bindServers(dialogueOverrides,triggerRolls,getDialogueContext);
 const dialogueProfiles=AVEDBarDialogue.bindClients(dialogueOverrides,triggerRolls,getDialogueContext);
 const keptDrinkLines=AVEDBarDialogue.bindKept(dialogueOverrides,triggerRolls,getDialogueContext);
 let lastGreeting='',lastChatter='';
 const chatterHistory=new Map();
 function pickLine(lines,last){if(!lines.length)return '';const pool=lines.filter(line=>!line||line!==last);return pool[Math.floor(Math.random()*pool.length)]??lines[0];}
 function pickSpeech(ordinary,special,last,{exclusive=false}={}){const containment=!!special.length&&(exclusive||!ordinary.length||Math.random()<2/3),text=pickLine(containment?special:ordinary,last);return {text,containment};}
 function keptDrinkSpeech(item){triggerRolls.begin();
  const previous=dialogueEventValues;
  dialogueEventValues={...previous,'{留酒人}':item.senderName,'{饮品名}':drinks.find(drink=>drink.id===item.drinkId)?.name};
  try{
   const lines=keptDrinkLines[snapshot?.npc.id];if(!lines)return '';
   const pool=item.recipientMode==='public'?lines.public:[...lines.direct,...(item.recipientMode==='real'?lines.real||[]:[]),...(item.senderMode==='anonymous'?lines.anonymous||[]:[])];
   return pickLine(pool,'');
  }finally{dialogueEventValues=previous;}
 }
 function showPendingKeptDrink(){
  if(!welcomeFinished||!open||document.hidden||document.querySelector('dialog[open]')||!snapshot?.npc||snapshot.npc.id==='none'||!$('[data-bar-bubble]').hidden)return false;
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
 function localGreeting(){triggerRolls.begin();if(snapshot?.npc.id==='one'){if(oneAppearanceShown)return '';oneAppearanceShown=true;return pickLine(dialogueProfiles.one.firstAppearance,lastGreeting);}const dialogue=dialogueProfiles[snapshot?.npc.id];if(!dialogue)return '';const hour=new Date().getHours(),usual=snapshot?.regularDrink,timeLines=dialogue.greetings.find(slot=>hour>=slot.from&&hour<slot.to)?.lines||[];if(!snapshot.selfIsContainment&&window.AVEDContamination?.enabled?.()&&dialogue.pollutionGreetings?.length){const text=pickLine(dialogue.pollutionGreetings,lastGreeting);lastGreeting=text;return {text,containment:true};}let special=snapshot.selfIsContainment?serverDialogue[snapshot.npc.id]?.lines.containmentGreetings||[]:[];if(snapshot.selfIsContainment&&snapshot.npc.shiftId==='night'&&dialogue.nightContainmentGreetings)special=[...special,...dialogue.nightContainmentGreetings];if(snapshot.selfIsContainment&&usual&&dialogue.containmentUsualGreetings)special=[...special,...dialogue.containmentUsualGreetings(usual.name)];const ordinary=[...timeLines,...(usual?dialogue.usualGreetings(usual.name):[])],speech=pickSpeech(ordinary,special,lastGreeting,{exclusive:snapshot.npc.id==='jiang-zhengyi'});lastGreeting=speech.text;return speech;}
 function chooseChatter({active=[],ordinary=[],special=[],requireSpeech=false}){
  const npc=snapshot?.npc.id,recent=chatterHistory.get(npc)||[];
  active=[...new Set(active)];ordinary=[...new Set(ordinary)].filter(text=>!active.includes(text));special=[...new Set(special)].filter(text=>!active.includes(text));
  if(requireSpeech&&[...active,...ordinary,...special].some(text=>text.trim())){active=active.filter(text=>text.trim());ordinary=ordinary.filter(text=>text.trim());special=special.filter(text=>text.trim());}
  const all=[...active,...ordinary,...special],fresh=all.filter(text=>!text||!recent.includes(text));
  const oldest=fresh.length?null:Math.min(...all.map(text=>recent.lastIndexOf(text)));
  const allowed=text=>fresh.length?fresh.includes(text):recent.lastIndexOf(text)===oldest;
  active=active.filter(allowed);ordinary=ordinary.filter(allowed);special=special.filter(allowed);
  const speech=active.length&&(!ordinary.length&&!special.length||Math.random()<2/3)?{text:pickLine(active,lastChatter),containment:false}:pickSpeech(ordinary,special,lastChatter);
  if(speech.text){chatterHistory.set(npc,[...recent,speech.text].slice(-5));lastChatter=speech.text;}
  return speech;
 }
 function localChatter(){return chooseChatter(chatterPools());}
 function chatterPools(){triggerRolls.begin();
  const dialogue=dialogueProfiles[snapshot?.npc.id];if(!dialogue)return '';
  const currentDrink=drinks.find(drink=>drink.id===snapshot?.myDrink?.drinkId);
  const rankedMl=Number(snapshot?.leaderboard?.items?.find(item=>item.employeeId===snapshot?.selfId)?.totalMl)||0;
  const conditions={crowd:(snapshot?.onlineCount||0)>=4,alcohol:(snapshot?.myDrink?.remainingMl||0)>0&&Number(currentDrink?.serving?.strength)>0,holding:!!snapshot?.myDrink&&snapshot.myDrink.remainingMl>0&&snapshot.myDrink.sipsTaken===0&&Date.now()-Date.parse(snapshot.myDrink.createdAt)>=120000,containmentPresent:!!snapshot?.guests?.some(guest=>guest.isContainment),employeeWithContainmentPresent:!snapshot?.selfIsContainment&&!!snapshot?.guests?.some(guest=>guest.isContainment),selfContainment:!!snapshot?.selfIsContainment,rank5000:rankedMl>5000,rank10000:rankedMl>10000};
  const conditional=dialogue.conditionalTalk.filter(item=>conditions[item.when]),ordinary=[...dialogue.smallTalk,...(snapshot?.preferredMusic?dialogue.musicPreference:[]),...conditional.filter(item=>!item.red).map(item=>item.line),...(dialogue.albumTalk&&currentMusicTrack?.album==='Analog Ambience'?dialogue.albumTalk:[])],baseSpecial=['afulei','one'].includes(snapshot?.npc.id)&&conditions.containmentPresent?dialogue.containmentTalk:[],special=[...baseSpecial,...conditional.filter(item=>item.red).map(item=>item.line)];
  return {ordinary,special};
 }
 function greetWhenReady(visit){if(!open||version!==visit)return;if(document.querySelector('dialog[open]')||(snapshot?.npc.image&&portraitPending)){welcomeTimer=setTimeout(()=>greetWhenReady(visit),400);return;}const greetingDuration=bubble(localGreeting(),3500);welcomeShown=true;paintTalkButton();giftTimer=setTimeout(()=>{if(!open||version!==visit)return;welcomeFinished=true;checkKeptDrinks(true);},greetingDuration||0);}
 function positionPortraitZones(){
  const portrait=$('.bar-npc'),scene=$('.bar-scene').getBoundingClientRect(),figure=portrait.getBoundingClientRect(),active=open&&!portrait.hidden&&figure.width>0;
  const profiles=globalThis.AVEDBarPortraitZones,custom=profiles?.outlines[snapshot?.npc.id];
  const stage=custom?$('.bar-stage')?.getBoundingClientRect():null,maxY=stage?.height&&figure.height?Math.max(0,Math.min(1,(stage.top+stage.height*.795846-figure.top)/figure.height)):1;
  for(const zone of portraitZones){
   const part=zone.dataset.portraitPart,ears=part==='ears',id=zone.dataset.portraitZone,shape=custom?profiles.layout(snapshot.npc.id,id,maxY):null;
   zone.hidden=!active||(custom&&!shape)||(ears&&!custom);if(zone.hidden)continue;
   zone.setAttribute('aria-label',id==='ears-implant'?'碰一下'+snapshot.npc.name+'的人工耳蜗':ears?'碰一下'+snapshot.npc.name+'的耳朵':part==='head'?'摸摸'+snapshot.npc.name+'的头':part==='arms'?'碰一下'+snapshot.npc.name+'的胳膊':'碰一下'+snapshot.npc.name+'的身体');
   const bounds=shape?.bounds||(part==='head'?[.26,.02,.5,.36]:part==='arms'?(id==='arms-left'?[.06,.38,.26,.42]:[.68,.38,.26,.42]):[.32,.38,.36,.42]);
   zone.style.clipPath=shape?.clip||'none';zone.style.zIndex=ears?'6':'4';
   zone.style.left=figure.left-scene.left+figure.width*bounds[0]+'px';zone.style.top=figure.top-scene.top+figure.height*bounds[1]+'px';zone.style.width=figure.width*bounds[2]+'px';zone.style.height=figure.height*bounds[3]+'px';
  }
 }
 function positionBubble(){
  const box=$('[data-bar-bubble]'),portrait=$('.bar-npc');if(box.hidden)return;if(portrait.hidden){const scene=$('.bar-scene').getBoundingClientRect();box.dataset.side='left';box.style.width=Math.min(260,Math.max(140,scene.width*.52))+'px';box.style.left=Math.max(10,scene.width*.5-box.offsetWidth*.5)+'px';box.style.top='16px';box.style.fontSize='';for(let size=parseFloat(getComputedStyle(box).fontSize);box.offsetHeight>scene.height-62&&size>10;){size--;box.style.fontSize=size+'px';}return;}
  const scene=$('.bar-scene').getBoundingClientRect(),figure=portrait.getBoundingClientRect(),edge=10,gap=10;
  if(!scene.width||!figure.width)return;
  const leftSpace=Math.max(0,figure.left-scene.left-edge-gap),rightSpace=Math.max(0,scene.right-figure.right-edge-gap);
  const side=leftSpace>=rightSpace?'left':'right',space=Math.max(leftSpace,rightSpace);
  const longLines=['waer','afulei','one','duyi'].includes(snapshot?.npc.id);
  const width=Math.min(Math.max(96,Math.min(longLines?260:210,scene.width*(longLines ? 0.4 : 0.28))),Math.max(76,space));
  box.dataset.side=side;box.style.width=width+'px';
  box.style.left=Math.max(edge,Math.min(scene.width-edge-width,(side==='left'?figure.left-scene.left-width-gap:figure.right-scene.left+gap)))+'px';
  box.style.fontSize='';
  for(let size=parseFloat(getComputedStyle(box).fontSize);box.offsetHeight>scene.height-56&&size>10;){size--;box.style.fontSize=size+'px';}
  const top=figure.top-scene.top+Math.min(22,figure.height*.08);
  box.style.top=Math.max(edge,Math.min(scene.height-box.offsetHeight-46,top))+'px';
 }
 function bubbleDuration(text,duration=3500){return Math.round(Math.max(duration*2,Math.min(24000,5000+Array.from(text).length*170))*2/3);}
 function bubble(line,duration=3500){const {text,containment}=typeof line==='string'?{text:line,containment:false}:line||{};if(!text)return 0;clearTimeout(bubbleTimer);const box=$('[data-bar-bubble]'),displayText=text.replace(/\*([^*]+)\*(?=\S)/g,'*$1* ');box.dataset.containment=containment?'true':'false';box.replaceChildren(...displayText.split(/(\*[^*]+\*)/g).filter(Boolean).map(part=>{if(part.startsWith('*')&&part.endsWith('*')){const em=document.createElement('em');em.textContent=part.slice(1,-1);return em;}return document.createTextNode(part);}));box.hidden=false;positionBubble();const visibleFor=bubbleDuration(text,duration);bubbleTimer=setTimeout(()=>{box.hidden=true;showPendingChatter();paintTalkButton();},visibleFor);paintTalkButton();return visibleFor;}
 function paintTalkButton(){
  clearTimeout(talkTimer);
  const remaining=Math.max(0,talkReadyAt-Date.now());
  $('[data-bar-talk]').disabled=!open||!snapshot?.npc||snapshot.npc.id==='none'||!welcomeShown||!$('[data-bar-bubble]').hidden||remaining>0;
  if(open&&remaining>0)talkTimer=setTimeout(paintTalkButton,remaining);
 }
 function scheduleChatter(){
  clearInterval(chatterTimer);
  chatterTimer=setInterval(()=>{if(open&&!document.hidden&&!menu.open&&snapshot?.npc&&snapshot.npc.id!=='none'){pendingChatter=true;showPendingChatter();}},120000);
 }
 function activeTalkSpeech(){
  const pools=chatterPools(),active=dialogueProfiles[snapshot?.npc.id]?.activeTalk||[];
  const id=snapshot?.npc.id+'/client/activeTalk',setting=snapshot?.dialogueTriggerSettings?.[id];
  const probability=typeof setting==='number'?setting:setting?.probability??AVEDBarDialogue.triggerDefault(id);
  const guaranteed=setting?.enabled!==false&&probability===1&&active.some(text=>text.trim());
  return chooseChatter({...pools,active,requireSpeech:guaranteed});
 }
 function talkToBartender(){
  if(!open||!snapshot?.npc||snapshot.npc.id==='none'||!welcomeShown||menu.open||document.hidden||Date.now()<talkReadyAt||!$('[data-bar-bubble]').hidden)return;
  interactionStats?.talk();
  const visibleFor=bubble(activeTalkSpeech(),4500);
  talkReadyAt=Date.now()+visibleFor+5000;
  pendingChatter=false;scheduleChatter();paintTalkButton();
 }
 $('[data-bar-talk]').onclick=talkToBartender;
 function showPendingChatter(){if(showPendingKeptDrink())return;if(!pendingChatter||!open||document.hidden||menu.open||!snapshot?.npc||snapshot.npc.id==='none'||!$('[data-bar-bubble]').hidden)return;pendingChatter=false;bubble(localChatter(),4500);}
 menu.addEventListener('close',()=>{if(open)showPendingChatter();});
 document.addEventListener('close',()=>{if(open)setTimeout(showPendingChatter,0);},true);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)showPendingChatter();});
 function clearBubble(){clearTimeout(bubbleTimer);const box=$('[data-bar-bubble]');box.hidden=true;box.dataset.containment='false';box.replaceChildren();paintTalkButton();}
 function paintMusic(){const button=$('[data-bar-music]'),available=!!snapshot?.music?.enabled&&!!snapshot.music.tracks?.length,playing=mayPlayMusic()&&!muted&&available;button.disabled=false;button.setAttribute('aria-label','酒吧声音设置');button.title='酒吧声音设置';button.textContent=playing?'♫':'♪';button.style.opacity='1';$('[data-bar-music-enabled]').checked=!muted;$('[data-bar-music-enabled]').disabled=!available;}
 function deferCheersLayout(){
  const remaining=cheersMotionUntil-Date.now();if(remaining<=0)return false;
  clearTimeout(cheersLayoutTimer);cheersLayoutTimer=setTimeout(()=>{paintGlasses();animateCheers(snapshot?.cheers);},remaining);return true;
 }
 function paintGlasses(){
  if(!snapshot||deferCheersLayout())return;const capacity=innerWidth<600?3:innerWidth<1000?5:6,selfId=snapshot.selfId;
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
   if(seenCheers.has(item.id))continue;if(initial){seenCheers.add(item.id);continue;}
   const glasses=[item.senderId,item.recipientId].map(id=>$(`[data-glass-owner="${id}"] [data-drink-motion]`)).filter(Boolean),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.classList.contains('effects-off')||document.hidden;
   if(glasses.length!==2)continue;seenCheers.add(item.id);
   const impact=()=>{if(glasses.some(cup=>cup.isConnected===false))return;window.AVEDBarDrinkArt?.splash(root,glasses);if(window.AVEDBarDrinkArt?.clinkSound(glasses))window.AVEDBarClink?.({own:[item.senderId,item.recipientId].includes(snapshot.selfId)});};
   if(!reduce){cheersMotionUntil=Date.now()+950;const boxes=glasses.map(img=>img.getBoundingClientRect()),centers=boxes.map((box,i)=>box.left+box.width*Number(glasses[i].dataset.rimX||.5)),rims=boxes.map((box,i)=>box.top+box.height*Number(glasses[i].dataset.rim||.12)),middle=centers.reduce((a,b)=>a+b,0)/centers.length,contactY=Math.min(...rims)-12;glasses.forEach((img,i)=>{const side=centers[i]<middle?-1:1,angle=glasses.length===2?-side*9:9,dx=glasses.length===2?middle+side*(boxes[i].width*Number(img.dataset.rimWidth||.9)/2+2)-centers[i]:0,dy=contactY-rims[i];img.animate([{transform:'translate(0,0) rotate(0)'},{transform:`translate(${dx}px,${dy}px) rotate(${angle}deg)`,offset:.4},{transform:`translate(${dx}px,${dy+2}px) rotate(${angle*5/9}deg)`,offset:.6},{transform:'translate(0,0) rotate(0)'}],{duration:950,easing:'ease-in-out'});});const timer=setTimeout(()=>{splashTimers.delete(timer);impact();},380);splashTimers.add(timer);}else if(window.AVEDBarDrinkArt?.clinkSound(glasses))window.AVEDBarClink?.({own:[item.senderId,item.recipientId].includes(snapshot.selfId)});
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
 let touchFeedback=null,portraitMotion=null,paintedBalance=null;
 const portraitCache=new Map();let portraitRequest=0,portraitKey=null,portraitPending=false;
 function clearPortrait(){portraitRequest++;portraitKey=null;portraitPending=false;portraitMotion?.cancel();portraitMotion=null;const image=$('.bar-npc');image.hidden=true;portraitZones.forEach(zone=>zone.hidden=true);}
 function loadPortrait(npc){
  const key=npc.id+'|'+npc.image;let cached=portraitCache.get(npc.id);
  if(cached?.key===key)return cached;
  const image=new Image();image.className='bar-npc';image.hidden=true;image.dataset.bartender=npc.id;image.alt=npc.name+'的立绘';image.decoding='async';
  const loaded=new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;});
  cached={key,image,ready:loaded.then(()=>image.decode())};portraitCache.set(npc.id,cached);image.src=npc.image;
  cached.ready.catch(()=>{if(portraitCache.get(npc.id)===cached)portraitCache.delete(npc.id);});return cached;
 }
 function warmPortraits(){
  for(const npc of Object.values(AVEDBarDialogue.defaults.server))if(npc.image)loadPortrait(npc);
 }
 function showNpc(npc){
  if(!snapshot)return;
  if(snapshot.npc.id!==npc.id){duyiBigCup=false;layout='';paintGlasses();clearBubble();pendingKeptLines.length=0;pendingChatter=false;}
  snapshot={...snapshot,npc};touchFeedback?.select(npc.id);root.dataset.bartender=npc.id;interactionStats?.select(npc.id);
  $('[data-bar-npc]').textContent=npc.name;paintPortrait(npc);paintTalkButton();
 }
 function localNpc(key){
  const id=key==='afulei'&&snapshot.oneReplacement?'one':key;
  const profile=AVEDBarDialogue.defaults.server[id];return {id,name:profile?.name||'无人',image:profile?.image||'',shiftId:snapshot.npc.shiftId};
 }
 function paintPortrait(npc){
  const key=npc.id+'|'+(npc.image||'');if(portraitKey===key)return;
  clearPortrait();portraitKey=key;const token=portraitRequest,visit=version;
  if(!npc.image){const image=new Image();image.className='bar-npc';image.hidden=true;image.dataset.bartender='none';image.alt='';$('.bar-npc').replaceWith(image);return;}
  portraitPending=true;const cached=loadPortrait(npc);
  const selected=cached;
  selected.ready.then(()=>{
   if(token!==portraitRequest||!open||visit!==version||portraitKey!==key)return;
   const current=$('.bar-npc');if(current!==selected.image)current.replaceWith(selected.image);
   selected.image.hidden=false;portraitPending=false;positionBubble();positionPortraitZones();
  }).catch(()=>{
   if(portraitCache.get(npc.id)===selected)portraitCache.delete(npc.id);
   if(token===portraitRequest&&visit===version){portraitPending=false;portraitKey=null;}
  });
 }
 function paintBalance(value){if(value===paintedBalance)return;paintedBalance=value;onBalance(value);$('[data-bar-balance]').textContent=money(value);}
 function receive(data,{initial=false}={}){
  if(!open||String(data.selfId)!==String(getUser()?.id))return;
  if(feedback.textContent==='连接中断，正在重试。')tell('');
  if(snapshot&&(data.serverTime<snapshot.serverTime||data.serverTime===snapshot.serverTime&&data.stateVersion!==undefined&&data.stateVersion<(snapshot.stateVersion??-1)))return;
  if(switchWork&&snapshot)data={...data,acknowledgedTouches:data.touchState?.requestIds||[],touchState:data.npc.id===snapshot.npc.id?data.touchState:null,npc:snapshot.npc};else confirmedNpc=data.npc;
  if(snapshot&&snapshot.npc.id!==data.npc.id){duyiBigCup=false;layout='';}
  if(data.npc.id==='duyi'&&data.bartenderEnlargeCup&&data.bartenderLine){duyiBigCup=true;layout='';}
  interactionStats?.select(data.npc.id);
  const dayChanged=snapshot&&snapshot.day!==data.day;if(snapshot&&snapshot.npc.id!==data.npc.id){clearBubble();pendingKeptLines.length=0;pendingChatter=false;}snapshot=data;notifications.receive(data,{initial});personal.receive(data,{initial});receivedAt=Date.now();extras.receive(data);paintMusic();paintTalkButton();root.dataset.bartender=data.npc.id;touchFeedback?.receive(data);if(!touchFeedback)paintBalance(data.balance);
  $('[data-bar-online]').textContent=data.onlineCount+' 人在座';$('[data-bar-menu]').disabled=false;$('[data-bar-npc]').textContent=data.npc.name;$('[data-bar-switch]').hidden=(data.bartenderOptions?.length||0)<2;paintPortrait(data.npc);positionBubble();positionPortraitZones();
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
  if(open||!getUser())return;window.AVEDBarClink?.({warmup:true});window.AVEDBarInviteSound?.(true);identity.value=stored('aved_bar_identity_'+getUser().id,'anonymous')==='real'?'real':'anonymous';open=true;interactionStats?.start();const visit=++version,owner=getUser().id;window.AVEDBarSipSound?.(true);if(!fromRoute){returnHash=location.hash||'#/profile';history.pushState({...history.state,avedBar:true},'','#/bar');window.dispatchEvent(new Event('aved-bar-change'));}else returnHash='#/profile';
  clearPortrait();root.dataset.bartender='';$('[data-bar-npc]').textContent='值班调酒师';$('[data-bar-switch]').hidden=true;confirmedNpc=null;desiredBartender=null;warmPortraits();
  backdrop.hidden=false;root.hidden=false;syncBarViewport();document.body.classList.add('bar-room-open');document.documentElement.classList.add('bar-room-root-open');document.querySelector('#inner-app-view').inert=true;root.querySelector('[data-bar-exit]').focus();
  oneAppearanceShown=false;messageStore.clear();messages.dataset.key='';nextBefore=null;paginationStarted=false;layout='';duyiBigCup=false;welcomeShown=false;welcomeFinished=false;pendingChatter=false;announcedKeptIds.clear();pendingKeptLines.length=0;jiangNoticeAt=null;lastAlbumTrack=null;currentMusicTrack=null;snapshot=null;paintedBalance=null;touchFeedback=window.AVEDBarTouchFeedback.create({api:request,active:()=>open&&version===visit,authorized:()=>getUser()?.id===owner,onBalance:paintBalance,onLine:data=>{if(data.bartenderLine)bubble(data.bartenderLine,5000);if(data.bartenderNotice)jiangNoticeAt??=new Date();},onCharge:(item,amount)=>showChargeEffect(item.scene,item.point,item.x,item.y,amount),onError:message=>tell(message)});prepareChargeSound();$('[data-bar-glasses]').replaceChildren();tell('');$('[data-bar-menu]').disabled=true;clearBubble();paintMusic();
  try{
   if(switchWork)await switchWork.catch(()=>{});
   await departingTouches;if(!open||version!==visit)return;
   const data=await api('/api/player/bar/enter',{method:'POST',body:{}});if(!open||version!==visit)return;drinks=data.menu;renderMenu();receive(data,{initial:true});if(!muted)music.play().catch(()=>{muted=true;paintMusic();});
   let streamState=null;source=new EventSource('/api/player/bar/events?delta=1');source.addEventListener('bar',event=>{if(!open||version!==visit)return;try{const update=JSON.parse(event.data),{_delta,...fields}=update;if(_delta&&!streamState)return;streamState=_delta?{...streamState,...fields}:fields;receive({...streamState});}catch{}});source.onerror=()=>{if(version===visit){tell('连接中断，正在重试。');$('[data-bar-online]').textContent='— 人在座';api('/api/me',{retries:0}).catch(error=>{if(error.status===401&&version===visit){leave();}});}};
   welcomeTimer=setTimeout(()=>greetWhenReady(visit),250);
   scheduleChatter();
  }catch(error){if(version!==visit)return;tell(error.message);$('[data-bar-online]').textContent='— 人在座';}
 }
 function leave({navigation=true}={}){
  closeSound();music.stop();if(!open)return;interactionStats?.stop({unload:!navigation});const departing=touchFeedback,owner=getUser()?.id;open=false;version++;clearPortrait();const departedVersion=version;const settlement=departing?.settled()||Promise.resolve(null);departingTouches=Promise.allSettled([departingTouches,settlement]);settlement.then(balance=>{if(!open&&version===departedVersion&&getUser()?.id===owner&&typeof balance==='number')onBalance(balance);});welcomeShown=false;welcomeFinished=false;pendingChatter=false;pendingKeptLines.length=0;duyiBigCup=false;lastAlbumTrack=null;currentMusicTrack=null;portraitZones.forEach(zone=>zone.hidden=true);personal.close();play.close();hospitality.close();extras.close();source?.close();source=null;clearTimeout(welcomeTimer);clearTimeout(giftTimer);clearTimeout(bubbleTimer);clearTimeout(talkTimer);clearTimeout(cheersLayoutTimer);cheersMotionUntil=0;clearTimeout(cheersTimer);clearInterval(chatterTimer);for(const timer of splashTimers)clearTimeout(timer);splashTimers.clear();root.querySelectorAll('.bar-pixel-splash').forEach(drop=>drop.remove());music.stop();if(menu.open)menu.close();root.hidden=true;backdrop.hidden=true;document.body.classList.remove('bar-room-open');document.documentElement.classList.remove('bar-room-root-open');document.querySelector('#inner-app-view').inert=false;
  const noticeAt=navigation?jiangNoticeAt:null;jiangNoticeAt=null;
  if(navigation&&location.hash==='#/bar')history.replaceState(history.state,'',returnHash);if(navigation)onExit?.();window.dispatchEvent(new Event('aved-bar-change'));nav.focus();
  if(noticeAt)setTimeout(()=>showJiangNotice(noticeAt),0);
 }
 let asking=false;nav.onclick=async()=>{if(!getUser()||asking)return;asking=true;warmPortraits();try{if(await window.AVEDFeedback.confirm('进去坐坐？',{title:'Sloper',tone:'info',confirmLabel:'进入酒吧',cancelLabel:'取消'}))enter();}finally{asking=false;}};
 $('[data-bar-exit]').onclick=()=>leave();
 $('[data-bar-switch]').onclick=()=>{
  if(!snapshot)return;
  const options=snapshot.bartenderOptions||[],index=options.findIndex(item=>item.id===(snapshot.npc.id==='one'?'afulei':snapshot.npc.id)),next=options[(index+1)%options.length];
  if(!next)return;
  desiredBartender=next.id;clearTimeout(welcomeTimer);showNpc(localNpc(next.id));
  if(switchWork)return;
  const visit=version;
  switchWork=(async()=>{
   try{
    await touchFeedback?.settled();
    while(desiredBartender&&open&&visit===version){
     const selected=desiredBartender;desiredBartender=null;
     const data=await request('/api/player/bar/bartender',{method:'POST',body:{bartenderId:selected,compact:true}});
     if(!open||visit!==version)return;
     confirmedNpc=data.npc;
     if(!desiredBartender){snapshot={...snapshot,balance:data.balance??snapshot.balance,touchState:data.touchState,stateVersion:Math.max(snapshot.stateVersion??0,data.stateVersion),serverTime:Math.max(snapshot.serverTime,data.serverTime)};showNpc(data.npc);touchFeedback?.receive({...data,balance:data.balance??snapshot.balance});welcomeTimer=setTimeout(()=>greetWhenReady(visit),0);}
    }
   }catch(error){if(open&&visit===version){desiredBartender=null;if(confirmedNpc)showNpc(confirmedNpc);tell(error.message);}throw error;}
  })();
  const task=switchWork;task.finally(()=>{if(switchWork===task)switchWork=null;}).catch(()=>{});
 };
 $('[data-bar-glasses]').onclick=async event=>{
  if(event.target.closest('[data-my-drink]')){play.openAction();return;}
  const button=event.target.closest('[data-cheers-target]');if(!button||!snapshot)return;
  const guest=snapshot.guests.find(item=>item.employeeId===Number(button.dataset.cheersTarget));if(!guest)return;
  hospitality.openGuest(guest);
 };
 async function inviteCheers(guest){
  if(!guest||cheersBusy||cheersAsking||!snapshot?.myDrink&&!snapshot?.barPreferences?.glassId)return;
  window.AVEDBarClink?.({own:true,warmup:true});const visit=version;cheersAsking=true;
  try{
   if(!await AVEDFeedback.confirm('和'+guest.alias+'碰一杯？',{title:'碰杯',confirmLabel:'邀请碰杯',cancelLabel:'取消'}))return;
   if(!open||visit!==version)return;cheersBusy=true;paintCheers();
   await api('/api/player/bar/cheers',{method:'POST',body:{targetId:guest.employeeId,identityMode:identity.value,requestId:crypto.randomUUID()}});if(open&&visit===version)tell('');
  }catch(error){if(open&&visit===version)tell(error.message);}finally{cheersBusy=false;cheersAsking=false;if(open&&visit===version)paintCheers();}
 }
 $('[data-bar-cheers]').onclick=async event=>{
  const button=event.target.closest('[data-cheers-reply]'),id=button?.closest('[data-cheers-id]')?.dataset.cheersId,invite=snapshot?.cheersInvites?.find(item=>item.id===id);if(!button||!invite||cheersBusy)return;
  window.AVEDBarClink?.({own:true,warmup:true});const visit=version;cheersBusy=true;paintCheers();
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
 portraitZones.forEach(zone=>zone.onclick=event=>{
  const portrait=$('.bar-npc'),scene=$('.bar-scene'),reduced=document.body.classList.contains('effects-off')||matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!reduced){const from=getComputedStyle(portrait).transform;portraitMotion?.cancel();portraitMotion=portrait.animate([{transform:from==='none'?'scale(1)':from},{transform:'scale(.985)',offset:.28},{transform:'scale(1)'}],{duration:260,easing:'cubic-bezier(.2,.7,.3,1)'});}
  const point=scene.getBoundingClientRect(),target=zone.getBoundingClientRect(),x=event.detail?event.clientX:target.left+target.width/2,y=event.detail?event.clientY:target.top+target.height/2;
  if(!reduced){const spark=document.createElement('span');spark.className='bar-portrait-spark';spark.setAttribute('aria-hidden','true');spark.style.left=Math.max(0,Math.min(point.width,x-point.left))+'px';spark.style.top=Math.max(0,Math.min(point.height,y-point.top))+'px';for(let i=0;i<8;i++){const ray=document.createElement('i');ray.style.setProperty('--spark-angle',i*45+'deg');spark.append(ray);}scene.append(spark);spark.addEventListener('animationend',()=>spark.remove(),{once:true});setTimeout(()=>spark.remove(),800);}
  if(switchWork)return;
  const part=zone.dataset.portraitPart,npcId=snapshot?.npc.id;
  if(['duyi','jiang-zhengyi'].includes(npcId)){if(npcId==='duyi')prepareChargeSound();touchFeedback?.touch(part,{scene,point,x,y});return;}
  interactionStats?.touch();triggerRolls.begin();const lines=dialogueProfiles[npcId]?.[part];if(lines)bubble(pickLine(lines,''));
 });

 root.addEventListener('aved-bar-track-change',event=>{const track=event.detail;currentMusicTrack=track;if(!open||!welcomeShown||snapshot?.npc.id!=='duyi'||!track||track.album!=='Analog Ambience'||track.id===lastAlbumTrack)return;lastAlbumTrack=track.id;if(document.hidden||menu.open)return;setTimeout(()=>{if(open&&snapshot?.npc.id==='duyi'&&!document.hidden&&!menu.open&&$('[data-bar-bubble]').hidden){triggerRolls.begin();bubble(pickLine(dialogueProfiles.duyi.albumTalk,''),4500);}},1000);});
 let portraitLayoutFrame=0;function schedulePortraitLayout(){cancelAnimationFrame(portraitLayoutFrame);portraitLayoutFrame=requestAnimationFrame(()=>{if(open)positionPortraitZones();});}
 const sceneObserver=new ResizeObserver(()=>{if(open){paintGlasses();positionBubble();positionPortraitZones();schedulePortraitLayout();}});sceneObserver.observe($('.bar-scene'));sceneObserver.observe($('.bar-header'));window.addEventListener('resize',()=>{if(open){paintGlasses();positionBubble();positionPortraitZones();schedulePortraitLayout();}});window.addEventListener('pagehide',()=>leave({navigation:false}));
 return {enter,leave,isOpen:()=>open};
};
