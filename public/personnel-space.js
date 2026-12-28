/* Authenticated personnel pages; content is read only when opened. */
(()=>{
 'use strict';
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const presets=['基础信息','外貌描述','个人信息','背景故事','性格特征','过去经历'];
 const sectionEnglish={'基础信息':'BASIC INFORMATION','外貌':'APPEARANCE','外貌描述':'APPEARANCE','个人信息':'PERSONAL DETAILS','背景故事':'BACKGROUND','个人背景设定':'BACKGROUND','性格':'PERSONALITY','性格特征':'PERSONALITY','过去经历':'EXPERIENCE'};
 const english=(value,cls='')=>'<span class="personnel-en '+cls+'" lang="en" aria-hidden="true">'+esc(value)+'</span>';
 const button=(label,attrs='')=>`<button type="button" ${attrs}>${label}</button>`;
 const image=(url,label,cls='')=>url?`<img class="${cls}" src="${esc(url)}" alt="${esc(label)}" loading="lazy" decoding="async">`:'';
 const select=(name,value,choices)=>`<select data-field="${name}">${choices.map(([v,t])=>`<option value="${v}" ${String(value)===String(v)?'selected':''}>${t}</option>`).join('')}</select>`;
 const rich=value=>window.AVEDDossierContent.rich(value).replaceAll('tabindex="0" aria-label="遮盖内容，聚焦可查阅"','tabindex="0" role="button" aria-expanded="false" aria-label="遮盖内容"');
 function identity(person,images,message=''){
  return '<div class="personnel-identity"><div class="personnel-photo-frame">'+image(images.portrait,'正脸头像','personnel-portrait')+english('ID PORTRAIT','personnel-photo-label')+'</div><div class="personnel-identity-copy">'+english('EMPLOYEE RECORD','personnel-record-eyebrow')+'<h1>'+esc(person.name)+'</h1><dl class="personnel-employment">'+[['所属部门',person.department,'DEPARTMENT'],['职务',person.positionTitle,'POSITION']].filter(([,value])=>value).map(([label,value,en])=>'<div><dt><span>'+label+'</span>'+english(en)+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl>'+(message?'<div class="personnel-message">'+english('PERSONAL NOTE')+rich(message)+'</div>':'')+'</div></div>';
 }
 function mediaFigure(url,label,en){
  if(!url)return '';
  const content=image(url,label),linked=/^\/api\/(?:admin\/)?personnel-spaces\/\d+\/images\/[a-z][a-z0-9_-]{0,63}\?v=[a-f0-9]+$/.test(url);
  return '<figure class="personnel-media-card"><figcaption><span>'+label+'</span>'+english(en)+'</figcaption>'+(linked?'<a class="personnel-media-link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer" aria-label="'+label+'">'+content+'</a>':content)+'</figure>';
 }
 function render(data){
  const p=data.employee,d=data.document,a=data.images,media=mediaFigure(a.card,'人物卡大图','CHARACTER SHEET')+mediaFigure(a.standing,'补充立绘','STANDING PORTRAIT');
  const modules=(d.modules||[]).filter(m=>m.body.trim()||a[m.image]).map((m,i)=>'<section class="personnel-module personnel-font-'+esc(m.font)+' personnel-size-'+Number(m.size)+' '+(m.indent?'personnel-indent':'')+'"><header><span>'+String(i+1).padStart(2,'0')+'</span><div class="personnel-section-title">'+english(Object.hasOwn(sectionEnglish,m.title)?sectionEnglish[m.title]:'PROFILE SECTION')+'<h2>'+esc(m.title)+'</h2></div></header><div class="personnel-copy personnel-columns-'+Number(m.columns)+'">'+rich(m.body)+'</div>'+(m.image?image(a[m.image],m.title):'')+'</section>').join('');
  return '<article class="personnel-page personnel-texture-'+esc(d.texture||'plain')+'"><header class="personnel-masthead"><div class="personnel-company"><span class="personnel-company-mark" aria-hidden="true"></span><div><span>A.V.E.D.</span>'+english('PERSONNEL PROFILE')+'</div></div><span class="personnel-file-number">'+english('RECORD NO.')+'<b>'+String(p.id).padStart(4,'0')+'</b></span></header>'+identity(p,a,d.message)+'<div class="personnel-content-layout '+(media?'personnel-has-media':'')+'"><div class="personnel-modules">'+modules+'</div>'+(media?'<aside class="personnel-media">'+media+'</aside>':'')+'</div></article>';
 }
 function create({getUser,root=null,onOpen=()=>{},onBack=()=>{},openWork=null,admin=false}){
  const request=(path,options={})=>AVEDHttp.request(path,{...options,body:options.body===undefined?undefined:JSON.stringify(options.body)});
  const path=id=>`/api/${admin?'admin/':''}personnel-spaces/${id}`;
  let serial=0,editorSerial=0,shown=null,editing=null,pending={},pendingFiles=0,dirty=false,locked=false,summaryTrigger=null;
  const summary=document.createElement('dialog');summary.className='personnel-dialog personnel-summary';summary.setAttribute('aria-label','个人资料');
  const editor=document.createElement('dialog');editor.className='personnel-dialog personnel-editor';editor.setAttribute('aria-label','编辑个人空间');
  document.body.append(summary,editor);
  const current=owner=>String(getUser()?.id)===String(owner);
  function reveal(event){const node=event.target.closest('.dossier-redaction');if(node&&(event.type==='click'||event.key==='Enter'||event.key===' ')){event.preventDefault();node.classList.toggle('personnel-revealed');node.setAttribute('aria-expanded',String(node.classList.contains('personnel-revealed')));}}
  for(const node of [summary,editor,root].filter(Boolean)){node.addEventListener('click',reveal);node.addEventListener('keydown',reveal);}
  function reset(){serial++;editorSerial++;shown=null;editing=null;pending={};dirty=false;locked=false;summary.close();editor.close();if(root)root.replaceChildren();}
  async function openSummary(id,trigger){
   if(!getUser())return;
   const epoch=++serial,owner=getUser().id;summaryTrigger=trigger;summary.innerHTML=`<header>${button('×','data-summary-close aria-label="关闭个人资料"')}</header><div class="personnel-status" role="status"></div>`;summary.showModal();summary.setAttribute('aria-busy','true');
   try{
    const data=await request(path(id)+'/summary');if(epoch!==serial||!current(owner)||!summary.open)return;
    const p=data.employee;summary.innerHTML=`<header><span>个人资料</span><div>${button('进入个人空间','data-space-enter="'+p.id+'"')}${button('×','data-summary-close aria-label="关闭个人资料"')}</div></header><div class="personnel-summary-body">${identity(p,data.images,data.document.message||p.bio)}</div>`;
   }catch(error){if(epoch===serial&&current(owner)&&summary.open)summary.querySelector('[role=status]').textContent=error.message;}
   finally{if(epoch===serial)summary.removeAttribute('aria-busy');}
  }
  summary.addEventListener('click',event=>{if(event.target.closest('[data-summary-close]'))summary.close();const enter=event.target.closest('[data-space-enter]');if(enter){summary.close();onOpen(Number(enter.dataset.spaceEnter));}});
  summary.addEventListener('close',()=>{if(summaryTrigger?.isConnected)summaryTrigger.focus();});
  function navigation(data){return `<nav class="personnel-navigation">${button('返回','data-space-back')}${data?.canEdit?button('编辑个人空间','data-space-edit="'+data.employee.id+'"'):''}</nav>`;}
  async function show(id){
   if(!root||!getUser())return;const epoch=++serial,owner=getUser().id;shown=null;root.innerHTML=navigation()+`<div class="personnel-status" role="status"></div>`;root.setAttribute('aria-busy','true');
   try{
    const data=await request(path(id));if(epoch!==serial||!current(owner))return;
    shown=data;root.innerHTML=navigation(data)+render(data)+`<section class="personnel-works" hidden><h2>作品${english('WORKS & WRITING')}</h2><div data-space-works></div>${button('更多作品','data-space-more hidden')}<p role="status"></p></section>`;
    if(!admin)await loadWorks(epoch,owner);
   }catch(error){if(epoch===serial&&current(owner))root.querySelector('[role=status]').textContent=error.message;}
   finally{if(epoch===serial)root.removeAttribute('aria-busy');}
  }
  let next=null,worksBusy=0;
  async function loadWorks(epoch=serial,owner=getUser()?.id,more=false){
   if(!shown||worksBusy===epoch)return;worksBusy=epoch;const section=root.querySelector('.personnel-works'),id=shown.employee.id,moreButton=section.querySelector('[data-space-more]');moreButton.disabled=true;
   try{
    const data=await request(path(id)+'/works'+(more?'?before='+next:''));if(epoch!==serial||!current(owner))return;
    next=data.next;const host=section.querySelector('[data-space-works]');
    host.insertAdjacentHTML('beforeend',data.items.map(w=>`<button type="button" class="personnel-work" data-space-work="${w.id}">${image(w.thumbnail,w.title)}<strong>${esc(w.title)}</strong>${w.excerpt?`<p>${esc(w.excerpt)}</p>`:''}</button>`).join(''));
    section.hidden=!host.children.length;moreButton.hidden=!next;section.querySelector('[role=status]').textContent='';
   }catch(error){if(epoch===serial&&current(owner)){section.hidden=false;section.querySelector('[role=status]').textContent=error.message;}}
   finally{if(worksBusy===epoch)worksBusy=0;moreButton.disabled=false;}
  }
  root?.addEventListener('click',event=>{
   if(event.target.closest('[data-space-back]')){serial++;onBack();}
   const edit=event.target.closest('[data-space-edit]');if(edit)openEditor(Number(edit.dataset.spaceEdit));
   if(event.target.closest('[data-space-more]'))loadWorks(serial,getUser()?.id,true);
   const work=event.target.closest('[data-space-work]');if(work&&openWork)openWork(Number(work.dataset.spaceWork));
  });
  const upload=(slot,label,required=false)=>`<div class="personnel-upload" data-upload="${slot}"><label>${label}<input type="file" accept="image/png,image/jpeg,image/webp" data-upload-input="${slot}"></label><div data-upload-preview>${image(editing.images[slot],label)}</div>${!required?button('移除图片','data-image-remove="'+slot+'"'):''}</div>`;
  function moduleFields(m){return `<details class="personnel-module-fields" data-module="${m.id}" open><summary>${esc(m.title)}</summary><div class="personnel-module-controls"><label>模块名称<input data-field="title" list="personnel-module-presets" maxlength="80" value="${esc(m.title)}"></label><label>布局${select('columns',m.columns,[[1,'单栏'],[2,'双栏']])}</label><label>字体${select('font',m.font,[['ui','正文'],['heading','标题字体'],['code','等宽']])}</label><label>字号${select('size',m.size,[[13,'13'],[14,'14'],[16,'16'],[18,'18']])}</label><label class="personnel-check"><input data-field="indent" type="checkbox" ${m.indent?'checked':''}>首行缩进</label></div><label>正文<textarea data-field="body" maxlength="12000" rows="7">${esc(m.body)}</textarea></label><div class="personnel-format-tools">${['加粗','小标题','列表','引用','表格','遮盖'].map(t=>button(t,'data-format="'+t+'"')).join('')}</div>${upload('image_'+m.id,'图片版设定')}<div class="personnel-module-actions">${button('上移','data-module-action="up"')}${button('下移','data-module-action="down"')}${button('移除模块','data-module-action="remove"')}</div></details>`;}
  function error(message){const node=editor.querySelector('[role=alert]');if(node)node.textContent=message;}
  function collect(){
   const f=editor.querySelector('form');if(!f)return;
   editing.document={message:f.elements.message.value,texture:f.elements.texture.value,modules:[...f.querySelectorAll('[data-module]')].map(row=>{const values=Object.fromEntries([...row.querySelectorAll('[data-field]')].map(el=>[el.dataset.field,el.type==='checkbox'?el.checked:el.value]));return {...values,id:row.dataset.module,columns:Number(values.columns),size:Number(values.size),image:editing.images['image_'+row.dataset.module]?'image_'+row.dataset.module:''};})};
  }
  let previewFrame=null;
  function preview(){if(previewFrame!==null)return;previewFrame=requestAnimationFrame(()=>{previewFrame=null;if(editing&&editor.open){collect();editor.querySelector('[data-space-preview]').innerHTML=render(editing);}});}
  async function openEditor(id){
   if(!getUser()||locked)return;const epoch=++editorSerial,owner=getUser().id;
   editor.innerHTML=`<header><h2>编辑个人空间</h2>${button('×','data-editor-close aria-label="关闭编辑"')}</header><div role="alert"></div>`;pending={};pendingFiles=0;dirty=false;editor.showModal();editor.setAttribute('aria-busy','true');
   try{
    const data=await request(path(id));if(epoch!==editorSerial||!current(owner)||!editor.open)return;if(!data.canEdit)throw Error('您的权限不足');editing=data;
    editor.innerHTML=`<header><h2>${esc(data.employee.name)} / 编辑个人空间</h2><div>${button('预览','data-preview-toggle aria-pressed="false"')}${button('×','data-editor-close aria-label="关闭编辑"')}</div></header><div class="personnel-editor-layout"><form class="personnel-edit-form"><div class="personnel-editor-actions"><button type="submit">保存</button><p role="alert"></p></div><div class="personnel-fixed-images">${upload('portrait','正脸头像',true)}${upload('card','人物卡大图',true)}${upload('standing','补充立绘')}</div><label>个人留言<textarea name="message" maxlength="500" rows="3">${esc(data.document.message)}</textarea></label><label>纹理<select name="texture">${[['plain','无纹理'],['paper','纸纹'],['grid','网格']].map(([k,t])=>`<option value="${k}" ${k===data.document.texture?'selected':''}>${t}</option>`).join('')}</select></label><datalist id="personnel-module-presets">${presets.map(t=>`<option value="${t}">`).join('')}</datalist><div data-space-modules>${data.document.modules.map(moduleFields).join('')}</div><div class="personnel-add-module"><select aria-label="模块名称" data-module-preset>${presets.map(t=>`<option>${t}</option>`).join('')}<option value="">自定义模块</option></select>${button('添加模块','data-module-add')}</div></form><div class="personnel-preview" data-space-preview></div></div>`;
    preview();
   }catch(e){if(epoch===editorSerial&&current(owner))error(e.message);}
   finally{if(epoch===editorSerial)editor.removeAttribute('aria-busy');}
  }
  async function closeEditor(){if(locked||pendingFiles)return;if(dirty&&!await window.AVEDFeedback.confirm('放弃未保存的修改？'))return;editor.close();}
  editor.addEventListener('cancel',event=>{event.preventDefault();closeEditor();});
  editor.addEventListener('close',()=>{editorSerial++;editing=null;pending={};dirty=false;});
  editor.addEventListener('input',event=>{if(event.target.matches('input[type=file]'))return;dirty=true;const row=event.target.closest('[data-module]');if(row&&event.target.dataset.field==='title')row.querySelector('summary').textContent=event.target.value;preview();});
  const fileVersions=new Map();
  editor.addEventListener('change',async event=>{
   const input=event.target.closest('[data-upload-input]');if(!input||!input.files[0]||locked)return;
   const slot=input.dataset.uploadInput,epoch=editorSerial,owner=getUser()?.id,version=(fileVersions.get(slot)||0)+1;fileVersions.set(slot,version);pendingFiles++;input.disabled=true;editor.querySelector('[type=submit]').disabled=true;
   try{
    const value=await AVEDImageUpload.read(input.files[0],{kind:slot==='portrait'?'avatar':'life'});
    if(epoch!==editorSerial||!current(owner)||!editing||fileVersions.get(slot)!==version||!input.isConnected)return;
    pending[slot]=value;editing.images[slot]=value;dirty=true;input.closest('[data-upload]').querySelector('[data-upload-preview]').innerHTML=image(value,input.closest('label').textContent);error('');preview();
   }catch(e){if(epoch===editorSerial)error(e.message);}
   finally{if(epoch===editorSerial){pendingFiles--;input.disabled=false;const submit=editor.querySelector('[type=submit]');if(submit)submit.disabled=pendingFiles>0||locked;}}
  });
  editor.addEventListener('click',event=>{
   const b=event.target.closest('button');if(!b)return;
   if(b.hasAttribute('data-editor-close')){closeEditor();return;}
   if(!editing||locked||pendingFiles)return;
   if(b.hasAttribute('data-preview-toggle')){const on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(on));editor.classList.toggle('personnel-preview-open',on);preview();return;}
   if(b.dataset.format){
    const area=b.closest('[data-module]').querySelector('textarea'),selected=area.value.slice(area.selectionStart,area.selectionEnd),formats={'加粗':`**${selected}**`,'小标题':`\n## ${selected}\n`,'列表':`\n- ${selected}\n`,'引用':`\n> ${selected}\n`,'表格':`\n|  |  |\n| --- | --- |\n| ${selected} |  |\n`,'遮盖':`[遮盖]${selected}[/遮盖]`};
    area.setRangeText(formats[b.dataset.format],area.selectionStart,area.selectionEnd,'select');area.focus();area.dispatchEvent(new Event('input',{bubbles:true}));return;
   }
   if(b.hasAttribute('data-module-add')){
    const host=editor.querySelector('[data-space-modules]');if(host.children.length>=24){error('资料内容无效。');return;}
    const m={id:'m_'+crypto.randomUUID().replaceAll('-',''),title:editor.querySelector('[data-module-preset]').value,body:'',image:'',columns:1,indent:false,font:'ui',size:13};
    host.insertAdjacentHTML('beforeend',moduleFields(m));host.lastElementChild.querySelector('input').focus();
   }
   if(b.dataset.moduleAction){const row=b.closest('[data-module]');if(b.dataset.moduleAction==='remove'){delete pending['image_'+row.dataset.module];delete editing.images['image_'+row.dataset.module];row.remove();}else if(b.dataset.moduleAction==='up')row.previousElementSibling?.before(row);else row.nextElementSibling?.after(row);}
   if(b.dataset.imageRemove){const slot=b.dataset.imageRemove;delete editing.images[slot];pending[slot]='';b.closest('[data-upload]').querySelector('[data-upload-preview]').replaceChildren();b.closest('[data-upload]').querySelector('input').value='';}
   dirty=true;preview();
  });
  editor.addEventListener('submit',async event=>{
   event.preventDefault();if(locked||pendingFiles||!editing)return;collect();
   if(!editing.images.portrait){error('请上传正脸头像。');return;}if(!editing.images.card){error('请上传人物卡大图。');return;}
   const owner=getUser()?.id,epoch=editorSerial,id=editing.employee.id;locked=true;error('');const fields=[...editor.querySelectorAll('input,select,textarea,button')];fields.forEach(el=>el.disabled=true);
   try{
    const keys=new Set(['portrait','card','standing',...editing.document.modules.map(m=>m.image).filter(Boolean)]);
    const saved=await request(path(id),{method:'PUT',body:{revision:editing.revision,document:editing.document,images:Object.fromEntries(Object.entries(pending).filter(([k])=>keys.has(k)))}});
    if(epoch!==editorSerial||!current(owner))return;dirty=false;editor.close();if(root&&shown?.employee.id===id)await show(id);
   }catch(e){if(epoch===editorSerial&&current(owner))error(e.message);}
   finally{locked=false;if(epoch===editorSerial)fields.forEach(el=>el.disabled=false);}
  });
  return {show,openSummary,openEditor,reset};
 }
 window.AVEDPersonnelSpace={create,render};
})();
