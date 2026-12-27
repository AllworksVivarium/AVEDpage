function barDialogueModes(pool){
 const probability=pool.trigger?.probability??1,chance=probability<1?probability:(pool.trigger?.defaultChance??0.5),percent=Number((chance*100).toFixed(2))+'%';
 return [['always','满足条件时必定抽取一句'],['chance','满足条件时概率抽取（'+percent+'）']];
}
function barDialogueRelationLines(pool){
 const model=pool.composition;if(!model)return ['触发条件：'+(pool.condition||pool.label)];
 const targetLabel=model.type==='replace'?'替换目标':model.type==='append'?'追加到':'参与目标';
 return ['池名称：'+(model.chineseName||model.name)+'（'+model.name+'）','池关系：'+model.relation,...(model.targets.length?[targetLabel+'：'+model.targets.map(x=>'「'+(x.chineseName||x.name)+'」（'+x.name+'）').join('、')]:[]),'触发条件：'+(pool.condition||pool.label),'抽取说明：'+model.note];
}
function barDialogueTextExport(data,npcId){
 const npc=data.bartenders.find(item=>item.id===npcId);if(!npc)throw Error('调酒师不存在。');
 const sections=[npc.name+' 调酒师台词',''];
 for(const group of groupBarDialoguePools(data.pools.filter(item=>item.npc===npcId))){
  sections.push('【'+group.label+'】','');
  for(const audience of group.audiences){
   if(group.audiences.length>1)sections.push('〔'+audience.label+'〕');
   for(const pool of audience.pools){
    const probability=pool.trigger?.probability??1;
    sections.push('【'+(pool.label||pool.key)+'】','分类编号：'+pool.id,...barDialogueRelationLines(pool),'开关：'+(pool.trigger?.enabled===false?'关闭':'开启'),'抽取方式：'+(pool.composition?.type==='unused'?'当前未使用（保留设置）':pool.composition?.type==='append'?'开启且条件满足时追加，由主池决定是否发言':barDialogueModes(pool).find(([value])=>value===(probability===1?'always':'chance'))[1]));
    if(pool.variables?.length)sections.push('可用变量：'+pool.variables.join('、'));
    if(pool.lines.length)pool.lines.forEach((line,index)=>sections.push(String(index+1)+'. '+line.text));else sections.push('（无台词）');
    sections.push('');
   }
  }
 }
 sections.push('【通用占位符】',...(data.placeholders||[]).map(item=>item.token+'：'+item.description));
 return sections.join('\r\n');
}

function groupBarDialoguePools(pools){
 // Only continuous water counting and paid touch are intrinsically Duyi-only.
 pools=pools.filter(pool=>!(pool.npc==='duyi'&&pool.scope==='server'&&['headSix','bodySix'].includes(pool.key)));
 pools=pools.filter(pool=>pool.npc==='duyi'||!(pool.scope==='water'||['paidTouch','firstPaidTouch'].includes(pool.key)));
 const categories=[['entry','进门时间问候'],['usual','常喝饮品'],['chatter','闲聊互动'],['order','点单反馈'],['water','矿泉水互动'],['drinking','饮用反馈'],['cup','选杯互动'],['kept','收到留酒'],['touch','立绘触碰'],['song','音乐互动']];
 const drinking=new Set(['finished','finishedAlcohol','containmentFinished','threeFinished','three','five','ten','repeatNone','repeatRival','rankFirst','bottledBeer']);
 function category(pool){
  if(pool.scope==='kept')return 'kept';
  if(['usualGreetings','containmentUsualGreetings','regular','containmentRegular','containmentRegularNamed'].includes(pool.key))return 'usual';
  if(pool.scope==='water'||['water','repeatWater'].includes(pool.key))return 'water';
  if(pool.key==='firstAppearance'||/greetings/i.test(pool.key))return 'entry';
  if(/^(touch|head|arms|body|ears)|paidTouch|firstPaidTouch/.test(pool.key))return 'touch';
  if(/^(song|containmentSong)/.test(pool.key)||['albumTalk','musicPreference'].includes(pool.key))return 'song';
  if(['cup','containmentCup'].includes(pool.key))return 'cup';
  if(pool.scope==='client')return 'chatter';
  if(drinking.has(pool.key))return 'drinking';
  return 'order';
 }
 const sequence=['firstAppearance','activeTalk','smallTalk','greetings.0','greetings.5','greetings.11','greetings.14','greetings.18','greetings.22','containmentGreetings','nightContainmentGreetings','pollutionGreetings','usualGreetings','containmentUsualGreetings','regular','containmentRegular','containmentRegularNamed','purchase','purchaseAlcohol','purchaseCocktail','newDrink','soft','work','coffee','milk','milkNight','energy','containmentPurchase','same','rapidOrder','rapidOrder20','rapidOrderOverEight','water','first','repeatWater','secondToTenth','afterTenth','count','finished','finishedAlcohol','containmentFinished','threeFinished','three','five','ten','repeatNone','repeatRival','rankFirst','bottledBeer','head','headRepeat','headFour','headSix','arms','armsFour','armsSix','body','bodyFour','bodySix','firstPaidTouch','paidTouch','song','containmentSong','songNocturne','songAnalog','albumTalk','musicPreference'];
 const rank=pool=>sequence.includes(pool.key)?sequence.indexOf(pool.key):sequence.length;
 return categories.map(([id,label])=>({id,label,
  audiences:[['general','员工台词'],['containment','收容物相关台词']].map(([audienceId,audienceLabel])=>({id:audienceId,label:audienceLabel,
   pools:pools.filter(pool=>category(pool)===id&&(/containment/i.test(pool.key)||pool.key.endsWith('.red')?'containment':'general')===audienceId).sort((a,b)=>rank(a)-rank(b))
  })).filter(audience=>audience.pools.length)
 })).filter(group=>group.audiences.length);
}

async function renderBarDialogueAdmin(){
 const data=await api('/api/admin/bar-dialogue'),panel=document.querySelector('#panel');
 const placeholderHelp='<details data-admin-collapse><summary>通用占位符</summary><ul>'+data.placeholders.map(item=>'<li><code>'+esc(item.token)+'</code>：'+esc(item.description)+'</li>').join('')+'</ul><p class="ui-help-note">所有台词分类均可使用；未列出的花括号内容保留原文。</p></details>';
 let selected=data.bartenders[0].id;
 const drafts=new Map(),dirty=new Set(),expandedGroups=new Map();
 panel.innerHTML='<section class="bar-dialogue-admin"><h3>调酒师文本</h3><label>调酒师<select data-dialogue-npc>'+data.bartenders.map(npc=>'<option value="'+esc(npc.id)+'">'+esc(npc.name)+'</option>').join('')+'</select></label><div class="community-filters"><button type="button" class="small-action" data-dialogue-export>TXT全文导出</button></div><p class="ui-help-note">主池有开关及必定／概率抽取两种方式，控制本次是否发言。追加池只有开关，开启且满足条件后加入指定主池；主池不发言时，追加项也不单独发言。</p>'+placeholderHelp+'<div data-dialogue-pools></div></section>';
 const root=panel.firstElementChild,list=root.querySelector('[data-dialogue-pools]');
 const statsEntry=window.AVEDAdminBarStats?.({container:root,api,esc});
 function rows(pool){return drafts.get(pool.id)??pool.lines.map(line=>({...line}));}
 function render(){
  statsEntry?.select(selected);
  list.replaceChildren();
  const groups=groupBarDialoguePools(data.pools.filter(pool=>pool.npc===selected)),parents=new Map();
  for(const group of groups){
   const section=document.createElement('details');section.className='bar-dialogue-group';section.setAttribute('data-admin-collapse','');section.dataset.dialogueGroup=group.id;
   const summary=document.createElement('summary');summary.textContent=group.label;section.append(summary);
   if(selected==='duyi'&&group.id==='touch'){
    const note=document.createElement('p');note.className='ui-help-note';note.textContent='头部、胳膊、身体合并计数；最近10秒内第11～12次提醒，第13次起收费。首次收费前，超出10秒的触碰不再计数。';section.append(note);
   }
   const groupKey=selected+'/'+group.id;section.open=group.audiences.some(audience=>audience.pools.some(pool=>dirty.has(pool.id)))||(expandedGroups.get(groupKey)??group.id==='entry');section.ontoggle=()=>expandedGroups.set(groupKey,section.open);
   for(const audience of group.audiences){
    const subsection=document.createElement('section');subsection.className='bar-dialogue-audience';subsection.dataset.dialogueAudience=audience.id;
    const heading=document.createElement('h4');heading.textContent=audience.label;
    const triggers=document.createElement('div');triggers.className='bar-dialogue-triggers';if(group.audiences.length>1)subsection.append(heading);subsection.append(triggers);section.append(subsection);
    if(selected==='duyi'&&group.id==='touch'){
     for(const [prefix,title] of [['head','头部台词'],['arms','胳膊台词'],['body','身体台词'],['paid','收费台词']]){
      const pools=audience.pools.filter(pool=>prefix==='paid'?['armsSix','firstPaidTouch','paidTouch'].includes(pool.key):pool.key.startsWith(prefix)&&pool.key!=='armsSix');if(!pools.length)continue;
      const block=document.createElement('section'),titleNode=document.createElement('h5'),content=document.createElement('div');block.className='bar-dialogue-touch-part';titleNode.textContent=title;content.className='bar-dialogue-triggers';block.append(titleNode,content);triggers.append(block);for(const pool of pools)parents.set(pool.id,content);
     }
    }else for(const pool of audience.pools)parents.set(pool.id,triggers);
   }
   list.append(section);
  }
  for(const pool of groups.flatMap(group=>group.audiences.flatMap(audience=>audience.pools))){
   const form=document.createElement('form');form.className='bar-dialogue-trigger community-form';form.dataset.dialoguePool=pool.id;
   const modelInfo=pool.composition,title=modelInfo?.chineseName||pool.label;
   const targetNames=modelInfo?.targets?.every(target=>target.id.includes('/client/greetings.'))?'当前时段进门问候池':(modelInfo?.targets||[]).map(target=>target.chineseName||target.name).join('、');
   const relationship=modelInfo?.type==='append'?'追加到「'+targetNames+'」':modelInfo?.type==='replace'?'替换「'+targetNames+'」':modelInfo?.type==='unused'?'当前未使用':'';
   form.innerHTML='<details><summary><span class="bar-dialogue-pool-title">'+esc(title)+' <span data-count></span></span>'+(modelInfo?.name?'<small class="bar-dialogue-pool-code">'+esc(modelInfo.name)+'</small>':'')+(relationship?'<span class="bar-dialogue-pool-target">'+esc(relationship)+'</span>':'')+'</summary>'+(pool.variables.length?'<p class="ui-help-note">可用变量：'+esc(pool.variables.join('、'))+'</p>':'')+'<div data-sentences></div><div class="community-filters"><button type="button" class="small-action" data-add>新增句子</button><button type="submit" class="small-action" data-save>保存修改</button><span role="status"></span></div></details>';
   const details=form.querySelector('details'),container=form.querySelector('[data-sentences]'),status=form.querySelector('[role=status]'),save=form.querySelector('[data-save]');
   const model=document.createElement('div');model.className='bar-dialogue-pool-model';for(const text of barDialogueRelationLines(pool)){const line=document.createElement('p');line.textContent=text;model.append(line);}details.querySelector('summary').after(model);
   const controls=document.createElement('div');controls.className='bar-dialogue-trigger-controls';model.after(controls);
   const switchLabel=document.createElement('label'),switchInput=document.createElement('input'),switchText=document.createElement('span');switchInput.type='checkbox';switchInput.setAttribute('aria-label','启用'+pool.label);switchLabel.className='bar-dialogue-enable';switchLabel.append(switchInput,switchText);controls.append(switchLabel);
   const triggerLabel=document.createElement('label'),triggerSelect=document.createElement('select');triggerLabel.className='bar-dialogue-trigger-mode';triggerLabel.append(triggerSelect);controls.append(triggerLabel);
   const appended=pool.composition?.type==='append',unused=pool.composition?.type==='unused';let triggerBusy=false;
   const paintModes=()=>{const enabled=pool.trigger.enabled!==false;switchInput.checked=enabled;switchText.textContent=enabled?'开启':'关闭';switchInput.disabled=triggerBusy||unused;triggerLabel.hidden=appended||unused;triggerSelect.replaceChildren();for(const [value,text] of barDialogueModes(pool)){const option=document.createElement('option');option.value=value;option.textContent=text;triggerSelect.append(option);}triggerSelect.value=pool.trigger.probability===1?'always':'chance';triggerSelect.disabled=triggerBusy||!enabled||unused;};
   if(appended){const hint=document.createElement('p');hint.className='ui-help-note';hint.textContent='开启且条件满足时追加；主池关闭或概率未通过时，本项不单独发言。旧概率数值保留，但不再用于追加判断。';controls.append(hint);}
   async function changeTrigger(patch,text){
    if(triggerBusy)return;triggerBusy=true;paintModes();
    try{
     if(!await AVEDFeedback.confirm('确认将“'+pool.label+'”改为“'+text+'”？'))return;
     const result=await api('/api/admin/bar-dialogue',{method:'PATCH',body:JSON.stringify({poolId:pool.id,revision:pool.trigger.revision,...patch,confirmed:true})});
     pool.trigger={...pool.trigger,...result.trigger};
    }catch(error){AVEDFeedback.alert(error.message);}finally{triggerBusy=false;paintModes();}
   }
   switchInput.onchange=()=>{const enabled=switchInput.checked;changeTrigger({enabled},enabled?'开启':'关闭');};
   triggerSelect.onchange=()=>{const mode=triggerSelect.value;changeTrigger({mode},barDialogueModes(pool).find(([value])=>value===mode)[1]);};paintModes();
   const lines=rows(pool);drafts.set(pool.id,lines);save.disabled=!dirty.has(pool.id);
   function changed(){dirty.add(pool.id);save.disabled=false;status.textContent='未保存';}
   function draw(){
    form.querySelector('[data-count]').textContent='（'+lines.length+' 句）';
    container.replaceChildren();
    lines.forEach((line,index)=>{
     const row=document.createElement('div');row.className='bar-dialogue-row';
     const input=document.createElement('textarea');input.value=line.text;input.rows=3;input.maxLength=4000;input.required=true;input.setAttribute('aria-label',pool.label+' 第 '+(index+1)+' 句');
     input.oninput=()=>{line.text=input.value;changed();};
     const remove=document.createElement('button');remove.type='button';remove.className='small-action danger';remove.textContent='删除';remove.setAttribute('aria-label','删除第 '+(index+1)+' 句');remove.onclick=()=>{lines.splice(index,1);changed();draw();};
     row.append(input,remove);container.append(row);
    });
   }
   form.querySelector('[data-add]').onclick=()=>{lines.push({id:'custom-'+crypto.randomUUID(),text:''});changed();draw();container.lastElementChild.querySelector('textarea').focus();};
   form.onsubmit=async event=>{
    event.preventDefault();save.disabled=true;form.querySelectorAll('textarea,button').forEach(el=>el.disabled=true);
    try{const result=await api('/api/admin/bar-dialogue',{method:'PUT',body:JSON.stringify({poolId:pool.id,revision:pool.revision,lines})});pool.lines=result.lines;pool.revision=result.revision;dirty.delete(pool.id);status.textContent='已保存';}
    catch(error){status.textContent=error.message;}
    finally{form.querySelectorAll('textarea,button').forEach(el=>el.disabled=false);save.disabled=!dirty.has(pool.id);}
   };
   details.open=dirty.has(pool.id);draw();parents.get(pool.id).append(form);
  }
 }
 root.querySelector('[data-dialogue-export]').onclick=async event=>{
  const button=event.currentTarget,npcId=selected;button.disabled=true;
  try{
   const current=await api('/api/admin/bar-dialogue'),text=barDialogueTextExport(current,npcId),npc=current.bartenders.find(item=>item.id===npcId);
   const url=URL.createObjectURL(new Blob(['\uFEFF',text],{type:'text/plain;charset=utf-8'})),link=document.createElement('a');
   link.href=url;link.download=npc.name.replace(/[\\/:*?"<>|]/g,'_')+'-台词全文.txt';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch(error){AVEDFeedback.alert(error.message);}finally{button.disabled=false;}
 };
 root.querySelector('[data-dialogue-npc]').onchange=event=>{selected=event.target.value;render();};
 const warn=event=>{if(dirty.size){event.preventDefault();event.returnValue='';}};
 window.addEventListener('beforeunload',warn);
 const observer=new MutationObserver(()=>{if(!root.isConnected){window.removeEventListener('beforeunload',warn);observer.disconnect();}});observer.observe(panel,{childList:true});
 render();
}
