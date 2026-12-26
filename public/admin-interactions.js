// Admin-only button dialogs. Moving nodes preserves form state and event handlers.
(function(){
 let serial=0;const upgraded=new WeakSet();
 function protectBackdropSelection(dialog){
  let pressed=null;
  const outside=event=>{
   if(event.target!==dialog)return false;
   const r=dialog.getBoundingClientRect(),buffer=24;
   return event.clientX<r.left-buffer||event.clientX>r.right+buffer||event.clientY<r.top-buffer||event.clientY>r.bottom+buffer;
  };
  dialog.addEventListener('pointerdown',event=>{
   pressed=event.button===0&&event.isPrimary!==false&&outside(event)?{x:event.clientX,y:event.clientY}:null;
  },true);
  dialog.addEventListener('pointercancel',()=>{pressed=null;},true);
  dialog.addEventListener('close',()=>{pressed=null;});
  dialog.addEventListener('click',event=>{
   const start=pressed;pressed=null;
   if(start&&event.detail>0&&outside(event)&&Math.hypot(event.clientX-start.x,event.clientY-start.y)<=8)dialog.close();
  });
 }
 function syncDialogSummary(summary,button,title,close){
  const sync=()=>{
   const text=summary.textContent;
   const structured=summary.querySelector('.bar-dialogue-pool-title');
   if(structured){
    button.classList.add('bar-dialogue-open-entry');
    if(button.innerHTML!==summary.innerHTML)button.replaceChildren(...[...summary.childNodes].map(node=>node.cloneNode(true)));
   }else if(button.textContent!==text)button.textContent=text;
   const heading=structured?.textContent||text;
   if(title.textContent!==heading)title.textContent=heading;
   close.setAttribute('aria-label','关闭'+heading);
  };
  new MutationObserver(sync).observe(summary,{childList:true,subtree:true,characterData:true});sync();
 }
 function upgrade(){
  for(const details of document.querySelectorAll('#dashboard details')){
   if(!details.isConnected||upgraded.has(details)||details.hasAttribute('data-dossier-section')||details.hasAttribute('data-admin-collapse'))continue;
   const summary=details.querySelector(':scope > summary');if(!summary)continue;
   upgraded.add(details);const wrapper=document.createElement('section');
   for(const attr of details.attributes)if(attr.name!=='open')wrapper.setAttribute(attr.name,attr.value);
   details.removeAttribute('id');details.classList.add('admin-dialog-source');details.open=false;
   wrapper.classList.add('admin-button-panel');
   const button=document.createElement('button');button.type='button';button.className='small-action admin-open-dialog';button.textContent=summary.textContent;button.id='admin-dialog-label-'+(++serial);button.setAttribute('aria-haspopup','dialog');
   const dialog=document.createElement('dialog');dialog.className='admin-dialog';dialog.setAttribute('aria-labelledby',button.id);
   const header=document.createElement('header'),title=document.createElement('h3'),close=document.createElement('button');
   title.textContent=summary.textContent;close.type='button';close.className='small-action';close.textContent='×';close.setAttribute('aria-label','关闭'+summary.textContent);header.append(title,close);
   const body=document.createElement('div');body.className='admin-dialog-body';
   dialog.append(header,body);details.replaceWith(wrapper);wrapper.append(button,dialog);body.append(details);
   button.onclick=()=>{details.open=true;dialog.showModal();};close.onclick=()=>dialog.close();
   dialog.addEventListener('close',()=>{details.open=false;});
   protectBackdropSelection(dialog);
   syncDialogSummary(summary,button,title,close);
  }
  for(const button of document.querySelectorAll('[data-content-delete],[data-speech-remove],[data-rule-remove],[data-delete-employee-id],[data-delete-type],[data-pool-remove],[data-range-remove]'))button.classList.add('small-action','danger');
 }
 const panel=document.getElementById('dashboard');if(!panel)return;
 new MutationObserver(upgrade).observe(panel,{childList:true,subtree:true});upgrade();
 // Persistent deletes already confirm in their handlers; draft removals confirm here.
 const confirmedDraftRemovals=new WeakSet(),pendingDraftRemovals=new WeakSet();
 document.addEventListener('click',async event=>{
  const button=event.target.closest('[data-pool-remove],[data-range-remove]');
  if(!button)return;
  if(confirmedDraftRemovals.delete(button))return;
  event.preventDefault();event.stopImmediatePropagation();
  if(pendingDraftRemovals.has(button))return;
  pendingDraftRemovals.add(button);
  try{
   if(await window.AVEDFeedback.confirm('确认删除这一项配置？保存后生效。')){
    if(button.isConnected&&!button.disabled){confirmedDraftRemovals.add(button);button.click();}
   }
  }finally{pendingDraftRemovals.delete(button);}
 },true);
})();
