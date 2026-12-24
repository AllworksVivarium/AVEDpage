async function renderBarDialogueAdmin(){
 const data=await api('/api/admin/bar-dialogue'),panel=document.querySelector('#panel');
 let selected=data.bartenders[0].id;
 const drafts=new Map(),dirty=new Set();
 panel.innerHTML='<section class="bar-dialogue-admin"><h3>调酒师文本</h3><label>调酒师<select data-dialogue-npc>'+data.bartenders.map(npc=>'<option value="'+esc(npc.id)+'">'+esc(npc.name)+'</option>').join('')+'</select></label><div data-dialogue-pools></div></section>';
 const root=panel.firstElementChild,list=root.querySelector('[data-dialogue-pools]');
 function rows(pool){return drafts.get(pool.id)??pool.lines.map(line=>({...line}));}
 function render(){
  list.replaceChildren();
  for(const pool of data.pools.filter(pool=>pool.npc===selected)){
   const form=document.createElement('form');form.className='admin-post community-form';form.dataset.dialoguePool=pool.id;
   form.innerHTML='<details><summary>'+esc(pool.label)+' <span data-count></span></summary>'+(pool.variables.length?'<p class="ui-help-note">可用变量：'+esc(pool.variables.join('、'))+'</p>':'')+'<div data-sentences></div><div class="community-filters"><button type="button" class="small-action" data-add>新增句子</button><button type="submit" class="small-action" data-save>保存修改</button><span role="status"></span></div></details>';
   const details=form.querySelector('details'),container=form.querySelector('[data-sentences]'),status=form.querySelector('[role=status]'),save=form.querySelector('[data-save]');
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
   details.open=dirty.has(pool.id);draw();list.append(form);
  }
 }
 root.querySelector('[data-dialogue-npc]').onchange=event=>{selected=event.target.value;render();};
 const warn=event=>{if(dirty.size){event.preventDefault();event.returnValue='';}};
 window.addEventListener('beforeunload',warn);
 const observer=new MutationObserver(()=>{if(!root.isConnected){window.removeEventListener('beforeunload',warn);observer.disconnect();}});observer.observe(panel,{childList:true});
 render();
}
