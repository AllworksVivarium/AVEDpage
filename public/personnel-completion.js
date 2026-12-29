/* One status read on entry; no polling. The dot follows the existing profile button. */
window.AVEDPersonnelCompletion=({getUser,request,onOpen})=>{
 let epoch=0,incomplete=false,notice=null,timer=null;
 function paint(){document.querySelectorAll('[data-own-space-enter],[data-own-space-edit]').forEach(el=>el.toggleAttribute('data-personnel-incomplete',incomplete&&!!getUser()));}
 function close(){clearTimeout(timer);notice?.remove();notice=null;}
 function reset(){epoch++;incomplete=false;close();paint();}
 function show(){close();notice=document.createElement('aside');notice.className='personnel-completion-notice';notice.setAttribute('role','status');const link=document.createElement('button');link.type='button';link.textContent='人员档案尚未完备，请尽快上传证件照与员工资料卡，完成个人空间登记。';link.onclick=()=>{if(getUser()){close();onOpen();}};const dismiss=document.createElement('button');dismiss.type='button';dismiss.textContent='×';dismiss.setAttribute('aria-label','关闭提示');dismiss.onclick=close;notice.append(link,dismiss);document.body.append(notice);timer=setTimeout(close,12000);}
 async function enter({notify=false}={}){const serial=++epoch,owner=getUser()?.id;if(!owner)return reset();try{const status=await request('/api/personnel-spaces/status');if(serial!==epoch||String(getUser()?.id)!==String(owner))return;incomplete=status.required&&!status.complete;paint();if(incomplete&&notify)show();else if(!incomplete)close();}catch{/* A failed status read never blocks entry or fabricates an incomplete record. */}}
 document.addEventListener('aved-personnel-saved',event=>{if(String(event.detail?.id)!==String(getUser()?.id))return;incomplete=!event.detail.complete;if(!incomplete)close();paint();});
 const profile=document.getElementById('view-profile');if(profile)new MutationObserver(paint).observe(profile,{childList:true,subtree:true});
 return {enter,reset};
};
