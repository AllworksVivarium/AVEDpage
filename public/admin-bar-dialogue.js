function barDialogueTextExport(data,npcId){
 const npc=data.bartenders.find(item=>item.id===npcId);if(!npc)throw Error('调酒师不存在。');
 const sections=[npc.name+' 调酒师台词',''];
 for(const pool of data.pools.filter(item=>item.npc===npcId)){
  const probability=pool.trigger?.probability??1;
  sections.push('【'+(pool.label||pool.key)+'】','分类编号：'+pool.id,'触发条件：'+(pool.label||pool.key),'触发方式：'+(probability===1?'满足条件时必定触发':'满足条件时概率触发（'+Number((probability*100).toFixed(4))+'%）'));
  if(pool.variables?.length)sections.push('可用变量：'+pool.variables.join('、'));
  if(pool.lines.length)pool.lines.forEach((line,index)=>sections.push(String(index+1)+'. '+line.text));else sections.push('（无台词）');
  sections.push('');
 }
 sections.push('【通用占位符】',...(data.placeholders||[]).map(item=>item.token+'：'+item.description));
 return sections.join('\r\n');
}

function groupBarDialoguePools(pools){
 const duyiOnly=new Set(['purchase','purchaseAlcohol','purchaseCocktail','newDrink','work','milkNight','three','five','bottledBeer','waterExtra','ten','repeatNone','repeatRival','head','headRepeat','headFour','headSix','arms','armsFour','armsSix','paidTouch','firstPaidTouch']);
 pools=pools.filter(pool=>pool.npc==='duyi'||!(pool.scope==='water'||pool.scope==='server'&&duyiOnly.has(pool.key)||pool.scope==='client'&&pool.key==='coasterTalk'));
 const categories=[['entry','进门台词'],['chatter','闲聊台词'],['order','点单台词'],['drinking','饮用反馈'],['touch','立绘触碰'],['song','背景音乐相关']];
 const drinking=new Set(['finished','finishedAlcohol','containmentFinished','threeFinished','three','five','ten','repeatNone','repeatRival','rankFirst','bottledBeer']);
 const greetingOrder=['usualGreetings','pollutionGreetings','containmentGreetings','nightContainmentGreetings','containmentUsualGreetings'];
 const order=pool=>pool.key.startsWith('greetings.')?0:greetingOrder.includes(pool.key)?greetingOrder.indexOf(pool.key)+1:greetingOrder.length+1;
 function category(pool){
  if(pool.scope==='kept'||/greetings/i.test(pool.key))return 'entry';
  if(/^(touch|head|arms)|paidTouch|firstPaidTouch/.test(pool.key))return 'touch';
  if(/^(song|containmentSong)/.test(pool.key)||pool.key==='albumTalk')return 'song';
  if(pool.scope==='client')return 'chatter';
  if(drinking.has(pool.key))return 'drinking';
  return 'order';
 }
 return categories.map(([id,label])=>({
  id,label,
  audiences:[['general','通用与员工'],['containment','收容物相关']].map(([audienceId,audienceLabel])=>({
   id:audienceId,label:audienceLabel,
   pools:pools.filter(pool=>category(pool)===id&&(/containment/i.test(pool.key)?'containment':'general')===audienceId).sort((a,b)=>id==='entry'?order(a)-order(b):id==='chatter'?Number(b.key==='activeTalk')-Number(a.key==='activeTalk'):0)
  })).filter(audience=>audience.pools.length)
 })).filter(group=>group.audiences.length);
}

async function renderBarDialogueAdmin(){
 const data=await api('/api/admin/bar-dialogue'),panel=document.querySelector('#panel');
 const placeholderHelp='<details data-admin-collapse><summary>通用占位符</summary><ul>'+data.placeholders.map(item=>'<li><code>'+esc(item.token)+'</code>：'+esc(item.description)+'</li>').join('')+'</ul><p class="ui-help-note">所有台词分类均可使用；未列出的花括号内容保留原文。</p></details>';
 let selected=data.bartenders[0].id;
 const drafts=new Map(),dirty=new Set(),expandedGroups=new Map();
 panel.innerHTML='<section class="bar-dialogue-admin"><h3>调酒师文本</h3><label>调酒师<select data-dialogue-npc>'+data.bartenders.map(npc=>'<option value="'+esc(npc.id)+'">'+esc(npc.name)+'</option>').join('')+'</select></label><div class="community-filters"><button type="button" class="small-action" data-dialogue-export>TXT全文导出</button></div>'+placeholderHelp+'<div data-dialogue-pools></div></section>';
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
   const groupKey=selected+'/'+group.id;section.open=group.audiences.some(audience=>audience.pools.some(pool=>dirty.has(pool.id)))||(expandedGroups.get(groupKey)??group.id==='entry');section.ontoggle=()=>expandedGroups.set(groupKey,section.open);
   for(const audience of group.audiences){
    const subsection=document.createElement('section');subsection.className='bar-dialogue-audience';subsection.dataset.dialogueAudience=audience.id;
    const heading=document.createElement('h4');heading.textContent=audience.label;
    const triggers=document.createElement('div');triggers.className='bar-dialogue-triggers';subsection.append(heading,triggers);section.append(subsection);
    for(const pool of audience.pools)parents.set(pool.id,triggers);
   }
   list.append(section);
  }
  for(const pool of groups.flatMap(group=>group.audiences.flatMap(audience=>audience.pools))){
   const form=document.createElement('form');form.className='bar-dialogue-trigger community-form';form.dataset.dialoguePool=pool.id;
   form.innerHTML='<details><summary>'+esc(pool.label)+' <span data-count></span></summary>'+(pool.variables.length?'<p class="ui-help-note">可用变量：'+esc(pool.variables.join('、'))+'</p>':'')+'<div data-sentences></div><div class="community-filters"><button type="button" class="small-action" data-add>新增句子</button><button type="submit" class="small-action" data-save>保存修改</button><span role="status"></span></div></details>';
   const details=form.querySelector('details'),container=form.querySelector('[data-sentences]'),status=form.querySelector('[role=status]'),save=form.querySelector('[data-save]');
   const triggerLabel=document.createElement('label'),triggerSelect=document.createElement('select');
   triggerLabel.className='bar-dialogue-trigger-mode';
   for(const [value,text] of [['always','满足条件时必定触发'],['chance','满足条件时概率触发']]){const option=document.createElement('option');option.value=value;option.textContent=text;triggerSelect.append(option);}
   const mode=()=>pool.trigger.probability===1?'always':'chance';triggerSelect.value=mode();
   triggerLabel.append(triggerSelect);details.querySelector('summary').after(triggerLabel);
   triggerSelect.onchange=async()=>{
    const next=triggerSelect.value;triggerSelect.value=mode();triggerSelect.disabled=true;
    try{
     const name=data.bartenders.find(npc=>npc.id===pool.npc).name;
     const text=next==='always'?'满足条件时必定触发':'满足条件时概率触发';
     if(!await AVEDFeedback.confirm('确认将“'+name+' / '+pool.label+'”改为“'+text+'”？'))return;
     const result=await api('/api/admin/bar-dialogue',{method:'PATCH',body:JSON.stringify({poolId:pool.id,revision:pool.trigger.revision,mode:next,confirmed:true})});
     pool.trigger=result.trigger;triggerSelect.value=mode();
    }catch(error){AVEDFeedback.alert(error.message);}
    finally{triggerSelect.disabled=false;}
   };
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
