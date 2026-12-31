/* Registration markers share one authoritative status read; no polling or popup. */
window.AVEDPersonnelCompletion=({getUser,request})=>{
 let epoch=0,incomplete=false,required=false;
 function paint(){document.querySelectorAll('[data-personnel-entry]').forEach(el=>{const pending=incomplete&&!!getUser();el.toggleAttribute('data-personnel-pending',pending);const dot=el.querySelector(':scope > .personnel-status-dot');if(pending&&!dot){const marker=document.createElement('i');marker.className='personnel-status-dot';marker.setAttribute('aria-hidden','true');el.append(marker);}else if(!pending)dot?.remove();});}
 function reset(){epoch++;incomplete=required=false;paint();}
 async function enter(){const serial=++epoch,owner=getUser()?.id;if(!owner)return reset();try{const status=await request('/api/personnel-spaces/status');if(serial!==epoch||String(getUser()?.id)!==String(owner))return;required=!!status.required;incomplete=required&&!status.complete;paint();}catch{}}
 document.addEventListener('aved-personnel-saved',event=>{if(String(event.detail?.id)!==String(getUser()?.id))return;epoch++;incomplete=required&&!event.detail.complete;paint();});
 const profile=document.getElementById('view-profile');if(profile)new MutationObserver(paint).observe(profile,{childList:true,subtree:true});
 return {enter,reset};
};
