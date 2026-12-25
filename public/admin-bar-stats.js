window.AVEDAdminBarStats=function({container,api,esc}){
 let dialog=null;
 const entry=document.createElement('button');entry.type='button';entry.className='small-action';entry.dataset.barBackdoor='';entry.hidden=true;entry.style.width='40px';entry.style.height='32px';container.append(entry);
 function open(){
  if(dialog?.open)return;
  dialog=document.createElement('dialog');dialog.className='admin-dialog bar-stats-dialog';dialog.setAttribute('aria-label','请输入密码');
  dialog.innerHTML='<header><h3>请输入密码</h3><button type="button" data-stats-close>关闭</button></header><form><label>口令<input type="password" name="code" inputmode="numeric" autocomplete="off" required></label><button type="submit">查看</button><p role="status"></p></form><div data-stats-results></div>';
  document.body.append(dialog);dialog.querySelector('[data-stats-close]').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{dialog.remove();dialog=null;},{once:true});
  const form=dialog.querySelector('form'),results=dialog.querySelector('[data-stats-results]'),status=form.querySelector('[role=status]');
  form.onsubmit=async event=>{
   event.preventDefault();const button=form.querySelector('button');button.disabled=true;results.replaceChildren();status.textContent='';
   try{
    const data=await api('/api/admin/bar-interaction-stats',{method:'POST',body:JSON.stringify({code:form.elements.code.value})});
    const number=value=>Number(value).toLocaleString('zh-CN'),duration=ms=>{const minutes=Math.floor(ms/60000);return Math.floor(minutes/60)+'小时 '+minutes%60+'分钟';};
    results.innerHTML='<p class="ui-help-note">仅统计启用后的累计数据；停留时长为近似值</p><div class="bar-stats-cards">'+data.items.sort((a,b)=>b.talkCount-a.talkCount||b.visibleMs-a.visibleMs).map(item=>'<section class="bar-stats-card"><h4>'+esc(item.name)+'</h4><dl><div><dt>停留时长</dt><dd>'+duration(item.visibleMs)+'</dd></div><div><dt>搭话次数</dt><dd>'+number(item.talkCount)+'</dd></div><div><dt>触碰次数</dt><dd>'+number(item.touchCount)+'</dd></div><div><dt>触碰扣费</dt><dd>'+number(item.touchCharge)+'</dd></div></dl></section>').join('')+'</div>';
   }catch(error){status.textContent=error.message;}finally{button.disabled=false;}
  };
  dialog.showModal();form.elements.code.focus();
 }
 entry.onclick=()=>{if(!entry.hidden)open();};
 return {select(npcId){entry.hidden=npcId!=='duyi';if(entry.hidden&&dialog?.open)dialog.close();}};
};
