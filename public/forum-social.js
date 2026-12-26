(function(){
 let workshopLoad;
 window.AVEDLoadForumWorkshop=()=>workshopLoad||(workshopLoad=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='/forum-workshop.js?v=forum-mentions-20261123';script.onload=()=>resolve(window.AVEDForumWorkshop);script.onerror=()=>{script.remove();workshopLoad=null;reject(Error('通讯编排暂时无法加载，请重试。'));};document.head.append(script);}));
 window.AVEDForumSocial=function({api,esc,getUser,getThread,openThread,getReply,getContext,showToast,refreshForum,getReplyRevision=()=>0,onRepliesChanged=()=>{},onStockRisk=()=>{},getDraftExtra=()=>({}),setDraftExtra=()=>{}}){
  const view=document.getElementById('view-forum'),tools=view.querySelector('.forum-action-toolbar'),nav=document.querySelector('[data-nav="forum"]');
  const inboxButton=document.createElement('button');inboxButton.type='button';inboxButton.className='community-button forum-inbox-button';inboxButton.textContent='消息提醒';tools.prepend(inboxButton);
  const toolbarBack=document.createElement('button');toolbarBack.type='button';toolbarBack.id='forum-toolbar-back';toolbarBack.className='community-button';toolbarBack.textContent='← 返回';toolbarBack.setAttribute('aria-label','返回帖子列表');toolbarBack.hidden=true;toolbarBack.onclick=()=>document.getElementById('forum-global-back')?.click();inboxButton.after(toolbarBack);
  const dot=document.createElement('span');dot.className='forum-unread-dot';dot.hidden=true;dot.setAttribute('aria-hidden','true');nav.append(dot);
  const dialog=document.createElement('dialog');dialog.className='community-dialog forum-social-dialog';dialog.innerHTML='<header><h2>消息提醒</h2><button type="button" aria-label="关闭消息提醒">×</button></header><section class="forum-inbox-section forum-reaction-inbox"><h3>收到反应 <small data-reaction-unread></small></h3><div class="forum-reaction-inbox-list"></div></section><section class="forum-inbox-section"><h3>回复与提及</h3><div class="forum-inbox-list"></div></section>';view.append(dialog);dialog.querySelector('header button').onclick=()=>dialog.close();
  let inbox={unread:0,items:[]},busy=false,lastPoll=0,uid=null,capability=false,people=[],personaBusy=false,replyTarget=null;
  let syncTimer=null,queuedSync=false;
  const presence=window.AVEDForumPresence?.({view,onChange:changed=>{clearTimeout(syncTimer);syncTimer=setTimeout(()=>{if(changed){if(busy)queuedSync=true;else poll(true);}else poll();},changed?250:500);}});
  const forms=['new-forum-topic-form','forum-detail-reply-form'].map(id=>document.getElementById(id));
  const replyForm=forms[1],input=document.getElementById('forum-detail-reply-text'),home=document.createElement('div');home.className='forum-reply-home';replyForm.before(home);
  const composeToggle=document.createElement('button');composeToggle.type='button';composeToggle.className='community-button';composeToggle.textContent='回复';composeToggle.setAttribute('aria-controls',replyForm.id);composeToggle.setAttribute('aria-expanded','false');home.append(composeToggle);replyForm.hidden=true;
  function placeComposer(){if(home.nextElementSibling!==replyForm)home.after(replyForm);}
  function hideComposer(){saveDraft();replyForm.hidden=true;composeToggle.textContent='回复';composeToggle.setAttribute('aria-expanded','false');}
  function showComposer(){replyForm.hidden=false;composeToggle.textContent='收起回复';composeToggle.setAttribute('aria-expanded','true');grow();}
  composeToggle.onclick=()=>{if(!replyForm.hidden){hideComposer();return;}showComposer();input.focus({preventScroll:true});replyForm.scrollIntoView({block:'nearest',behavior:'instant'});};
  const quote=document.createElement('div');quote.className='forum-compose-quote';quote.hidden=true;replyForm.prepend(quote);
  const drafts=new Map();let draftKey=null,expandedId=null,threadContext=null,activeQuote=null,quoteRequest=0;
  const quotePreviews=new WeakMap(),quoteContents=new WeakMap();
  function closeQuotes(except=null){quoteRequest++;activeQuote=except;for(const q of view.querySelectorAll('[data-forum-quote]')){if(q===except)continue;q.setAttribute('aria-expanded','false');q.removeAttribute('aria-busy');if(quotePreviews.has(q))q.innerHTML=quotePreviews.get(q);}}
  const storage=()=>{try{return window.sessionStorage;}catch{return null;}};
  const keyFor=item=>getUser()&&getThread()?'aved.forum.reply-draft:'+getUser().id+':'+getThread().id+':'+(item?.id||0):null;
  function grow(){input.style.height='auto';input.style.height=Math.max(42,input.scrollHeight+input.offsetHeight-input.clientHeight)+'px';}
  function saveDraft(){
   if(!draftKey)return;
   const leading=input.value.length-input.value.trimStart().length,mentions=(window.AVEDForumMentionController?.payload(input)||[]).map(m=>({...m,start:m.start+leading,end:m.end+leading}));
   const draft={body:input.value,mentions,real:!!replyForm.querySelector('[data-forum-real]')?.checked,personaId:replyForm.elements.personaId?.value||'',...getDraftExtra()};if(!draft.body&&!draft.imageData){clearDraft();return;}drafts.set(draftKey,draft);
   try{storage()?.setItem(draftKey,JSON.stringify({...draft,imageData:undefined}));}catch{}
  }
  function clearDraft(key=draftKey){if(!key)return;drafts.delete(key);try{storage()?.removeItem(key);}catch{}}
  function restoreDraft(){
   let draft=drafts.get(draftKey);if(!draft&&draftKey)try{draft=JSON.parse(storage()?.getItem(draftKey)||'null');}catch{}
   input.value=draft?.body||'';window.AVEDForumMentionController?.seed(input,draft?.mentions||[]);setDraftExtra(draft||{});
   const real=replyForm.querySelector('[data-forum-real]');if(real)real.checked=!!draft?.real;
   const identity=replyForm.querySelector('[name=identityMode]');if(identity)identity.value=draft?.real?'real':'anonymous';
   if(replyForm.elements.personaId){replyForm.elements.personaId.value=draft?.personaId||'';replyForm.elements.personaId.dispatchEvent(new Event('change'));}
   grow();requestAnimationFrame(grow);
  }
  function paintQuote(){quote.hidden=!replyTarget;quote.innerHTML=replyTarget?`<div>回复 <b>${esc(replyTarget.anonymousName)} ${replyTarget.floor} 楼</b><button type="button" aria-label="取消指定回复">×</button></div>`:'';if(replyTarget)quote.querySelector('button').onclick=cancelReply;}
  function cancelReply(){saveDraft();threadContext=getUser()&&getThread()?getUser().id+':'+getThread().id:null;replyTarget=null;draftKey=keyFor(null);placeComposer();paintQuote();restoreDraft();hideComposer();closeQuotes();}
  function threadChanged(){const next=getUser()&&getThread()?getUser().id+':'+getThread().id:null;if(next===threadContext)return;saveDraft();threadContext=next;replyTarget=null;expandedId=null;draftKey=keyFor(null);placeComposer();paintQuote();restoreDraft();hideComposer();closeQuotes();}
  function expand(row){
   const id=row?.dataset.replyId||null;expandedId=expandedId===id?null:id;closeQuotes();if(!replyForm.hidden&&(!replyTarget||String(replyTarget.id)!==expandedId))hideComposer();
   for(const item of view.querySelectorAll('.forum-reply-entry')){const open=item.dataset.replyId===expandedId;item.setAttribute('aria-expanded',String(open));const controls=item.querySelector('[data-reply-controls]');if(controls)controls.hidden=!open;}
  }
  function replyTo(item){if(!item)return;saveDraft();replyTarget=item;draftKey=keyFor(item);paintQuote();restoreDraft();placeComposer();expandedId=String(item.id);for(const row of view.querySelectorAll('.forum-reply-entry')){const open=row.dataset.replyId===expandedId;row.setAttribute('aria-expanded',String(open));const controls=row.querySelector('[data-reply-controls]');if(controls)controls.hidden=!open;}closeQuotes();showComposer();input.focus({preventScroll:true});replyForm.scrollIntoView({block:'nearest',behavior:'instant'});}
  function beforeReplies(){placeComposer();}
  function afterReplies(){
   for(const row of view.querySelectorAll('.forum-reply-entry')){const open=row.dataset.replyId===expandedId;row.setAttribute('aria-expanded',String(open));const controls=row.querySelector('[data-reply-controls]');if(controls)controls.hidden=!open;}
   placeComposer();if(activeQuote&&!activeQuote.isConnected)closeQuotes();if(!replyForm.hidden)grow();
  }
  input.rows=1;input.addEventListener('input',()=>{grow();saveDraft();});replyForm.addEventListener('change',saveDraft);window.addEventListener('pagehide',saveDraft);
  view.addEventListener('click',e=>{
   if(e.target.closest('button,a,input,textarea,select,dialog,img,form,.forum-quote-context')||window.getSelection()?.toString())return;
   const row=e.target.closest('.forum-reply-entry');if(row)expand(row);
  });
  view.addEventListener('keydown',e=>{const row=e.target.closest('.forum-reply-entry');if(!row||e.target!==row||!['Enter',' '].includes(e.key))return;e.preventDefault();expand(row);});
  view.addEventListener('click',async e=>{
   const b=e.target.closest('[data-forum-reply]');if(b)replyTo(getReply(Number(b.dataset.forumReply)));
   const q=e.target.closest('[data-forum-quote]');if(!q)return;
   const wasOpen=q.getAttribute('aria-expanded')==='true';closeQuotes(wasOpen?null:q);if(wasOpen)return;
   const token=quoteRequest;if(!quotePreviews.has(q))quotePreviews.set(q,q.innerHTML);q.setAttribute('aria-expanded','true');
   q.setAttribute('aria-busy','true');try{const item=quoteContents.get(q)||await getContext(Number(q.dataset.forumQuote));if(!q.isConnected||activeQuote!==q||token!==quoteRequest)return;if(!item){closeQuotes();return;}quoteContents.set(q,item);q.innerHTML=`<b>↳ ${esc(item.anonymousName)} ${item.floor} 楼</b><span>${esc(item.body)}</span>`;}catch(error){if(activeQuote===q&&token===quoteRequest){closeQuotes();showToast(error.message,'warn');}}finally{if(token===quoteRequest)q.removeAttribute('aria-busy');}

  });
  async function reveal(id){if(!view.querySelector(`[data-reply-id="${id}"]`))await getReply(id,true);const target=view.querySelector(`[data-reply-id="${id}"]`);if(!target)throw Error('回复加载失败。');if(target){target.scrollIntoView({block:'center',behavior:'instant'});target.classList.remove('forum-reply-highlight');requestAnimationFrame(()=>target.classList.add('forum-reply-highlight'));}}
  function paintInbox(){
   const reactions=inbox.reactions||{unread:0,items:[]},comments=inbox.unread||0,count=comments+reactions.unread;
   inboxButton.textContent=count?'消息提醒 ('+(count>99?'99+':count)+')':'消息提醒';inboxButton.dataset.unread=String(count>0);dot.hidden=!count;
   nav.setAttribute('aria-label',count?'匿名论坛，'+comments+' 条新回复或提及，'+reactions.unread+' 条新反应':'匿名论坛');
   dialog.querySelector('[data-reaction-unread]').textContent=reactions.unread?'('+reactions.unread+')':'';
   dialog.querySelector('.forum-reaction-inbox-list').innerHTML=(reactions.items||[]).map(n=>`<button type="button" data-reaction-notice="${n.notificationId}" data-unread="${n.unread!==0}" data-notice-thread="${n.threadId}" data-notice-reply="${n.replyId||0}"><span class="forum-reaction-notice-heading">${window.AVEDForumReactionArt?.icon(n.reaction)||''}<strong>你的${n.replyId?'评论':'帖子'}收到反应</strong></span><small>${n.unread===0?'已读':'新反应'} ${esc(n.title)} →</small></button>`).join('')||'<p>暂无反应提醒。</p>';
   dialog.querySelector('.forum-inbox-list').innerHTML=inbox.items.map(n=>`<button type="button" data-unread="${n.unread!==0}" data-notice-thread="${n.threadId}" data-notice-reply="${n.replyId}" data-comment-kind="${n.kind}" data-mention-notice="${n.mentionId||''}" data-notice-through="${n.through}"><strong>${n.kind==='mention'?esc(n.authorName||'有人')+' 提到了你':n.kind==='reply'?esc(n.authorName||'新回复')+' 回复了你的评论':'你的帖子有新回复了'}</strong><span>${esc(n.kind==='thread'?n.title:n.excerpt)}</span><small>${n.unread===0?'已读':'未读'} ${n.kind==='mention'?esc(n.title):n.kind==='reply'?esc(n.title)+' '+(n.floor||'')+' 楼':(n.unread===0?'共 ':'新增 ')+n.count+' 条回复'} →</small></button>`).join('')||'<p>暂无评论提醒。</p>';
  }
  async function poll(force=false){const user=getUser();if(uid!==(user?.id??null)){uid=user?.id??null;inbox={unread:0,items:[]};people=[];capability=false;lastPoll=0;presence?.reset();onStockRisk(null);cancelReply();paintInbox();renderPeople();dialog.close();workshopDialog?.close();}if(!user||document.hidden&&!force||busy||!force&&Date.now()-lastPoll<30000)return;busy=true;const id=user.id;lastPoll=Date.now();try{
   const threadId=!document.hidden&&!view.classList.contains('hidden')?getThread()?.id||0:0;
   const body=presence?{...presence.request(),threadId,revision:getReplyRevision()}:null;
   const d=await api('/api/player/forum/notifications',body?{method:'POST',body}:undefined);if(getUser()?.id!==id)return;
   inbox=d;paintInbox();presence?.receive(d.presence);onStockRisk(d.stockRisk);
   if(d.repliesChanged&&String(d.threadId)===String(getThread()?.id)&&!document.hidden&&!view.classList.contains('hidden'))await onRepliesChanged();
  }catch(e){if(force&&!document.hidden)showToast(e.message,'warn');}finally{busy=false;if(getUser()?.id!==id)poll();else if(queuedSync){queuedSync=false;poll(true);}}}
  inboxButton.onclick=()=>{paintInbox();dialog.showModal();poll(true);};
  dialog.addEventListener('click',async e=>{
   const b=e.target.closest('[data-notice-thread]');if(!b||b.disabled)return;b.disabled=true;
   const owner=getUser()?.id,thread=Number(b.dataset.noticeThread),reply=Number(b.dataset.noticeReply),through=Number(b.dataset.noticeThrough),kind=b.dataset.commentKind;
   try{
    const opened=await openThread(thread,reply||undefined);
    if(opened===false||getUser()?.id!==owner||String(getThread()?.id)!==String(thread)||getThread()?.preview)throw Error('回复加载失败。');
    if(reply)await reveal(reply);else if(kind==='mention')document.getElementById('forum-detail-main-post').scrollIntoView({block:'center',behavior:'instant'});
    if(getUser()?.id!==owner||document.hidden||view.classList.contains('hidden')||String(getThread()?.id)!==String(thread))return;
    dialog.close();
    if(b.dataset.reactionNotice)await api('/api/player/forum/reactions/read',{method:'POST',body:{notificationIds:[Number(b.dataset.reactionNotice)]}});
    else if(kind==='mention')await api('/api/player/forum/'+thread+'/read',{method:'POST',body:{mentionIds:[Number(b.dataset.mentionNotice)]}});
    else await api('/api/player/forum/'+thread+'/read',{method:'POST',body:kind==='thread'?{through}:{replyIds:[reply]}});
    if(getUser()?.id===owner)await poll(true);
   }catch(error){if(getUser()?.id===owner)showToast(error.message,'warn');}finally{b.disabled=false;}
  });
  function renderPeople(){for(const form of forms){let row=form.querySelector('.forum-persona-row');if(!capability){if(row){row.remove();form.querySelector('[data-forum-real]').disabled=false;}continue;}if(!row){row=document.createElement('div');row.className='forum-persona-row';row.innerHTML='<label>发言身份 <select name="personaId" aria-label="代发身份"></select></label><button type="button" class="community-button" data-workshop-open>通讯编排</button>';form.querySelector('.forum-compose-footer').before(row);row.querySelector('select').onchange=()=>{const real=form.querySelector('[data-forum-real]');real.disabled=!!row.querySelector('select').value;};if(form===forms[0])row.querySelector('button').remove();else row.querySelector('button').onclick=workshop;}const select=row.querySelector('select'),old=select.value;select.innerHTML='<option value="">本人</option>'+[['story','剧情机器人'],['companion','陪玩机器人']].map(([purpose,label])=>{const group=people.filter(p=>(p.purpose||'companion')===purpose);return group.length?`<optgroup label="${label}">${group.map(p=>`<option value="${p.id}">${esc(p.name)} ¤ ${Number(p.balance).toLocaleString()}</option>`).join('')}</optgroup>`:'';}).join('');select.value=people.some(p=>String(p.id)===old)?old:'';form.querySelector('[data-forum-real]').disabled=!!select.value;}}
  async function loadPeople(){const owner=getUser()?.id;if(!owner||personaBusy)return;personaBusy=true;try{const d=await api('/api/player/forum/personas');if(getUser()?.id!==owner)return;people=d.items;capability=d.canManage;renderPeople();}catch(e){if(getUser()?.id===owner){delete forms[0].dataset.personasLoaded;showToast(e.message,'warn');}}finally{personaBusy=false;if(getUser()?.id!==owner)loadPeople();}}
  let workshopDialog;
  async function workshop(){try{if(!workshopDialog){workshopDialog=document.createElement('dialog');workshopDialog.className='community-dialog forum-social-dialog forum-workshop-dialog';workshopDialog.innerHTML='<header><h2>通讯编排</h2><button type="button" aria-label="关闭通讯编排">×</button></header><div data-workshop-content></div>';view.append(workshopDialog);workshopDialog.querySelector('header button').onclick=()=>workshopDialog.close();}workshopDialog.showModal();const mount=await window.AVEDLoadForumWorkshop();await mount({container:workshopDialog.querySelector('[data-workshop-content]'),api,threadId:getThread()?.id,threadTitle:getThread()?.title,onChange:loadPeople,onPublished:async result=>{await refreshForum();await openThread(result.threadId);loadPeople();}});}catch(e){showToast(e.message,'warn');}}
  let oldThread=null;
  const observer=new MutationObserver(()=>{const user=getUser();poll();if(!user)return;if(!view.classList.contains('hidden')){if(!forms[0].dataset.personasLoaded||forms[0].dataset.personasLoaded!==String(user.id)){forms[0].dataset.personasLoaded=String(user.id);loadPeople();}const thread=getThread()?.id||null;if(thread!==oldThread){oldThread=thread;cancelReply();}}});observer.observe(document.getElementById('inner-app-view'),{attributes:true,attributeFilter:['class']});observer.observe(view,{attributes:true,attributeFilter:['class']});
  if(!presence)document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll();});setInterval(()=>poll(),30000);
  return {cancelReply,threadChanged,beforeReplies,afterReplies,deleted(id){if(String(replyTarget?.id)===String(id))cancelReply();if(expandedId===String(id))expandedId=null;},draftKey:()=>draftKey,clearDraft,compose(form){return {personaId:form.elements.personaId?.value?Number(form.elements.personaId.value):null,replyToId:form===forms[1]?replyTarget?.id||null:null};},afterPublish(form,personaId){if(form===replyForm){clearDraft();grow();hideComposer();}else cancelReply();if(form.elements.personaId){form.elements.personaId.value=personaId||'';form.elements.personaId.dispatchEvent(new Event('change'));}poll(true);},reveal};
 };
})();
