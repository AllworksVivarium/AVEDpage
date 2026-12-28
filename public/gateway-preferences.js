/* Load before the body: selected purchased gateways survive logout and reload. */
(function(){
 const key='aved_gateway_background_v1',choices=['image','sphere','cosmos'];
 const read=()=>{try{const value=localStorage.getItem(key);return choices.includes(value)?value:'image';}catch{return 'image';}};
 let selected=read(),owned=null;
 function apply(){document.documentElement.dataset.landingScene=selected;document.body?.classList.toggle('landing-sphere',selected==='sphere');document.body?.classList.toggle('landing-cosmos',selected==='cosmos');}
 function save(){try{localStorage.setItem(key,selected);return true;}catch{return false;}}
 function notify(){apply();document.dispatchEvent(new Event('aved-gateway-change'));}
 window.AVEDGateway={get selected(){return selected;},apply,
  select(value){if(!choices.includes(value)||value!=='image'&&!owned?.includes(value))return false;selected=value;const saved=save();notify();return {saved};},
  setEntitlements(value){owned=value?.backgrounds?.owned||['image'];if(!owned.includes(selected)){selected='image';save();}notify();}
 };
 apply();document.addEventListener('DOMContentLoaded',apply);
 addEventListener('storage',event=>{if(event.key!==key&&event.key!==null)return;selected=read();if(owned&&!owned.includes(selected))selected='image';notify();});
})();
