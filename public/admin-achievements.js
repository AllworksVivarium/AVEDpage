async function renderAchievementCopyAdmin(){
 const panel=document.querySelector('#panel'),data=await api('/api/admin/achievements');
 panel.innerHTML='<section class="achievement-copy-admin"><h3>成就文案</h3><div data-achievement-list></div></section>';
 const list=panel.querySelector('[data-achievement-list]');
 for(const item of data.items){
  const entry=document.createElement('details');entry.className='achievement-copy-entry';
  entry.innerHTML='<summary><span>'+esc(item.title)+'</span><small>'+esc(item.code)+'</small></summary><form class="admin-form"><label>成就名<input name="title" maxlength="120" required value="'+esc(item.title)+'"></label><label>说明<textarea name="description" rows="3" maxlength="2000">'+esc(item.description)+'</textarea></label><div class="achievement-copy-condition"><strong>触发条件（只读）</strong><p>'+esc(item.condition)+'</p></div><div class="achievement-copy-actions"><button type="submit" class="small-action">保存</button><span role="status"></span></div></form>';
  list.append(entry);
  const form=entry.querySelector('form'),button=form.querySelector('button'),status=form.querySelector('[role=status]');
  form.onsubmit=async event=>{
   event.preventDefault();if(button.disabled)return;button.disabled=true;status.textContent='';
   const fields=[...form.querySelectorAll('input,textarea')];fields.forEach(field=>field.disabled=true);
   try{
    const result=await api('/api/admin/achievements',{method:'PUT',body:JSON.stringify({code:item.code,title:form.elements.title.value,description:form.elements.description.value,revision:item.revision})});
    Object.assign(item,result.item);entry.querySelector('summary>span').textContent=item.title;form.elements.title.value=item.title;form.elements.description.value=item.description;status.textContent='已保存';
   }catch(error){status.textContent=error.message;}
   finally{button.disabled=false;fields.forEach(field=>field.disabled=false);}
  };
 }
}
