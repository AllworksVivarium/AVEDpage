window.AVEDForumBrowser=function({api,getUser,onData,onError,enabled=()=>true,showList=()=>{},getScrollRoot=()=>document.scrollingElement}){
 const form=document.getElementById('new-forum-topic-form'),list=document.getElementById('forum-threads-list-container');
 const bar=document.createElement('div');bar.className='forum-browse-tools';bar.id='forum-search-panel';bar.hidden=true;bar.innerHTML='<form class="forum-search"><input type="search" maxlength="100" aria-label="搜索帖子" placeholder="搜索标题或正文"><button type="submit" class="community-button">搜索</button></form><div class="forum-browse-actions"><label>分类 <select aria-label="帖子分类"><option value="0">全部分类</option></select></label><label>排序 <select aria-label="帖子排序"><option value="activity">最新回复</option><option value="newest">最新发帖</option><option value="hot">热门</option></select></label></div>';
 form.before(bar);form.hidden=true;
 const toolbar=document.getElementById('global-anon-alias').parentElement;
 const searchToggle=document.createElement('button');searchToggle.type='button';searchToggle.className='community-button forum-toolbar-toggle';searchToggle.textContent='筛选和搜索';searchToggle.setAttribute('aria-expanded','false');searchToggle.setAttribute('aria-controls','forum-search-panel');
 const savedButton=document.createElement('button');savedButton.type='button';savedButton.className='community-button forum-toolbar-toggle';savedButton.dataset.scope='saved';savedButton.textContent='我的收藏';savedButton.setAttribute('aria-pressed','false');
 const compose=document.createElement('button');compose.type='button';compose.className='community-button forum-toolbar-toggle';compose.dataset.compose='';compose.textContent='发帖';compose.setAttribute('aria-expanded','false');compose.setAttribute('aria-controls','new-forum-topic-form');
 toolbar.append(searchToggle,savedButton,compose);
 const searchPanel=bar.querySelector('form');
 const input=searchPanel.querySelector('input'),category=bar.querySelector('[aria-label=帖子分类]'),sort=bar.querySelector('[aria-label=帖子排序]'),categoryInput=document.getElementById('new-topic-category');
 const initial=()=>({page:1,pages:1,q:'',sort:'activity',scope:'all',categoryId:0,total:0,nextCursor:null});
 let state=initial(),items=[],request=0,busy=false,touched=false,hasData=false,seedBusy=false,failed=null;
 const scopeViews=new Map();
 const status=document.createElement('p');status.className='forum-load-status';status.setAttribute('role','status');list.before(status);
 const retry=document.createElement('button');retry.type='button';retry.className='community-button forum-load-retry';retry.textContent='重新加载帖子';retry.hidden=true;retry.onclick=()=>{if(failed)load(failed.patch,failed.scroll,failed.append);};status.after(retry);
 const footer=document.createElement('div');footer.className='forum-feed-footer';footer.innerHTML='<button type="button" class="community-button">加载更多</button><p role="status" hidden>已显示全部帖子</p>';list.after(footer);
 const more=footer.querySelector('button'),end=footer.querySelector('p');more.onclick=()=>load({},false,true);
 const loading=window.AVEDForumSkeleton?.({target:list,placeholder:document.getElementById('forum-skeleton-container')});
 const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)&&enabled()&&hasData&&!busy&&!failed&&state.nextCursor)load({},false,true);},{rootMargin:'0px 0px 180px 0px'}):null;observer?.observe(more);
 function updateCategories(categories){
  if(!Array.isArray(categories))return;
  const option=(value,text)=>{const el=document.createElement('option');el.value=String(value);el.textContent=text;return el;},selected=form.hidden?'':categoryInput.value;
  category.replaceChildren(option(0,'全部分类'),...categories.map(c=>option(c.id,c.name)));category.value=String(state.categoryId);
  categoryInput.replaceChildren(...categories.map(c=>option(c.id,c.name)));categoryInput.value=categories.some(c=>String(c.id)===selected)?selected:String(state.categoryId||categories[0]?.id||'');categoryInput.disabled=!categories.length;
 }
 function paint(){
  sort.disabled=busy;category.disabled=busy;searchPanel.querySelector('[type=submit]').disabled=busy;list.setAttribute('aria-busy',String(busy));
  savedButton.disabled=busy;savedButton.setAttribute('aria-pressed',String(state.scope==='saved'));
  more.hidden=!hasData||!state.nextCursor;more.disabled=busy;more.textContent=busy?'正在加载帖子…':'加载更多';end.hidden=!hasData||!!state.nextCursor||!items.length;
 }
 function closeComposer(){form.hidden=true;compose.setAttribute('aria-expanded','false');}
 compose.onclick=()=>{showList();form.hidden=!form.hidden;compose.setAttribute('aria-expanded',String(!form.hidden));if(!form.hidden)document.getElementById('new-topic-title').focus();};
 searchToggle.onclick=()=>{showList();bar.hidden=!bar.hidden;searchToggle.setAttribute('aria-expanded',String(!bar.hidden));if(!bar.hidden)input.focus();};
 searchPanel.onsubmit=e=>{e.preventDefault();load({q:input.value.trim()},true);};sort.onchange=()=>load({sort:sort.value},true);category.onchange=()=>load({categoryId:Number(category.value)},true);
 savedButton.onclick=()=>{
  if(busy)return;showList();
  const scope=state.scope==='saved'?'all':'saved',root=getScrollRoot();
  if(hasData&&!failed)scopeViews.set(state.scope,{state:{...state},items:[...items],top:root.scrollTop});
  const saved=scopeViews.get(scope);
  if(!saved){load({scope},true);return;}
  const token=++request,owner=getUser()?.id;touched=true;seedBusy=false;busy=true;failed=null;retry.hidden=true;loading?.end();
  state={...saved.state};items=[...saved.items];hasData=true;input.value=state.q;updateCategories(state.categories);sort.value=state.sort;
  onData({...state,items,append:false});status.textContent=state.total?'':state.q?'没有找到符合条件的帖子':'暂无帖子。';paint();
  const restore=()=>{if(token!==request||getUser()?.id!==owner)return;root.scrollTo({top:saved.top,behavior:'instant'});};
  requestAnimationFrame(()=>{restore();requestAnimationFrame(()=>{restore();if(token===request){busy=false;paint();}});});
 };
 function accept(d,append){
  state={...state,...d};hasData=true;failed=null;
  if(append){const seen=new Set(items.map(item=>String(item.id)));items=items.concat(d.items.filter(item=>!seen.has(String(item.id))));}else items=d.items;
  updateCategories(d.categories);sort.value=state.sort;onData({...d,items,append});status.textContent=d.total?'':state.q?'没有找到符合条件的帖子':'暂无帖子。';
 }
 async function load(patch={},scroll=false,append=false){
  const owner=getUser()?.id;if(!owner||append&&(busy||!state.nextCursor))return;
  touched=true;seedBusy=false;const wanted={...state,...patch,page:1},cursor=append?state.nextCursor:null,token=++request;busy=true;failed=null;retry.hidden=true;
  if(!append){status.textContent=hasData&&!Object.keys(patch).length?'正在刷新帖子…':'正在加载帖子…';loading?.start({replace:!hasData||Object.keys(patch).length>0});}paint();
  try{
   const query=new URLSearchParams({sort:wanted.sort,q:wanted.q,category:wanted.categoryId||'',scope:wanted.scope});if(cursor)query.set('cursor',cursor);
   const d=await api('/api/player/forum?'+query);if(token!==request||getUser()?.id!==owner)return;
   accept(d,append);if(scroll)(bar.hidden?searchToggle:bar).scrollIntoView({block:'start',behavior:'instant'});
  }catch(error){if(token===request&&getUser()?.id===owner){failed={patch,scroll,append};status.textContent='帖子加载失败。';retry.hidden=false;sort.value=state.sort;category.value=String(state.categoryId);onError(error.message);}}
  finally{if(token===request){busy=false;loading?.end();paint();}}
 }
 paint();
 return {load,closeComposer,updatePreference(id,prefs){
   const item=items.find(item=>String(item.id)===String(id));if(!item)return;Object.assign(item,prefs);
   for(const saved of scopeViews.values()){const cached=saved.items.find(item=>String(item.id)===String(id));if(cached)Object.assign(cached,prefs);if(saved.state.scope==='saved'&&prefs.saved===false&&cached){saved.items=saved.items.filter(item=>String(item.id)!==String(id));saved.state.total=Math.max(0,saved.state.total-1);}else if(saved.state.scope==='saved'&&prefs.saved&&!cached)scopeViews.delete('saved');}
   if(state.scope==='saved'&&!item.saved){items=items.filter(item=>String(item.id)!==String(id));state.total=Math.max(0,state.total-1);}
   onData({...state,items,append:false});status.textContent=state.total?'':'暂无帖子。';paint();
  },published:categoryId=>{categoryInput.value=String(categoryId);return load({categoryId:state.categoryId?categoryId:0});},hasData:()=>hasData,
  beginSeed(){if(touched||busy)return;seedBusy=true;busy=true;status.textContent='正在加载帖子…';loading?.start();paint();},
  endSeed(error){if(!seedBusy)return;seedBusy=false;busy=false;loading?.end();if(error){failed={patch:{},scroll:false,append:false};status.textContent='帖子加载失败。';retry.hidden=false;}paint();},
  seed(d){if(touched)return;accept(d,false);this.endSeed();paint();},
  reset(){request++;scopeViews.clear();busy=false;touched=false;seedBusy=false;hasData=false;items=[];failed=null;loading?.end();retry.hidden=true;state=initial();input.value='';bar.hidden=true;searchToggle.setAttribute('aria-expanded','false');sort.value='activity';updateCategories([]);status.textContent='';closeComposer();paint();}};
};
