import React,{useEffect,useRef} from 'react';
import Sketchfab from '../../public/assets/vendor/sketchfab-viewer-1.12.1.js';

// Keep the selected model and default camera; allow bounded local orbit and zoom.
export default function Jupiter({freeOrbit=false}){
 const frame=useRef(null),hit=useRef(null),apiRef=useRef(null),readyRef=useRef(false);
 useEffect(()=>{
  const iframe=frame.current,surface=hit.current,landing=document.getElementById('landing-view');
  let disposed=false,timer=0,raf=0,last=0,base=null,zoom=1,yaw=0,pitch=0,drag=null;
  const client=new Sketchfab('1.12.1',iframe),reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const motion=()=>!document.hidden&&!reduced.matches&&!document.body.classList.contains('effects-off');
  const sync=()=>{const api=apiRef.current;if(!api||!readyRef.current)return;if(document.body.classList.contains('theme-landing')&&!document.hidden)api.start();else api.stop();};
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  function camera(duration=.25,hoverX=0,hoverY=0){
   if(!base||!readyRef.current||disposed)return;
   const a=base.azimuth+yaw+hoverX,e=base.elevation+pitch+hoverY,r=base.distance*zoom,t=base.target;
   const position=[t[0]+r*Math.cos(e)*Math.cos(a),t[1]+r*Math.cos(e)*Math.sin(a),t[2]+r*Math.sin(e)];
   apiRef.current.setCameraLookAt(position,t,duration);
  }
  function fit(){
   const api=apiRef.current;if(!api||disposed)return;
   api.setEnableCameraConstraints(false);api.recenterCamera(()=>{
    timer=setTimeout(()=>api.getCameraLookAt((error,value)=>{
     if(error||disposed)return;
     const target=value.target,v=value.position.map((n,i)=>n-target[i]);
     base={target,distance:Math.hypot(...v)*.78,azimuth:Math.atan2(v[1],v[0]),elevation:Math.atan2(v[2],Math.hypot(v[0],v[1]))};
     readyRef.current=true;camera(0);iframe.dataset.ready='true';sync();
    }),650);
   });
  }
  client.init('6380860bdb4247b98b30643615c3afab',{
   autostart:1,preload:1,transparent:1,camera:0,ui_theme:'dark',ui_infos:0,ui_controls:0,ui_hint:0,ui_stop:0,ui_animations:0,ui_annotations:0,annotations_visible:0,sound_enable:0,autospin:0,
   success(api){if(disposed)return;apiRef.current=api;api.addEventListener('viewerready',()=>{
    if(disposed)return;api.setBackground({color:[0,0,0],transparent:false});
    api.getAnnotationList((error,list)=>{if(!error)list.forEach((_,index)=>api.hideAnnotation(index));});
    api.unselectAnnotation();api.setUserInteraction(freeOrbit);fit();
   });api.start();},error(){iframe.dataset.ready='unavailable';}
  });
  const move=e=>{
   if(freeOrbit||!readyRef.current)return;
   if(drag){yaw=clamp(drag.yaw+(e.clientX-drag.x)*.0035,-.55,.55);pitch=clamp(drag.pitch+(e.clientY-drag.y)*.0025,-.25,.25);camera(.12);return;}
   if(!motion()||e.pointerType==='touch')return;
   const b=landing.getBoundingClientRect(),hx=((e.clientX-b.left)/b.width-.5)*.045,hy=((e.clientY-b.top)/b.height-.5)*.025;
   if(raf)return;raf=requestAnimationFrame(now=>{raf=0;if(now-last<65)return;last=now;camera(.65,hx,hy);});
  };
  const down=e=>{if(!readyRef.current||e.button!==0)return;drag={x:e.clientX,y:e.clientY,yaw,pitch};surface.setPointerCapture(e.pointerId);surface.dataset.dragging='true';};
  const up=e=>{drag=null;if(surface?.hasPointerCapture(e.pointerId))surface.releasePointerCapture(e.pointerId);if(surface)delete surface.dataset.dragging;};
  const leave=()=>{if(!drag)camera(.8);};
  const wheel=e=>{if(!readyRef.current)return;e.preventDefault();zoom=clamp(zoom*Math.exp(clamp(e.deltaY,-100,100)*.0018),.66,1.3);camera(.22);};
  landing.addEventListener('pointermove',move,{passive:true});landing.addEventListener('pointerleave',leave);
  if(surface){surface.addEventListener('pointerdown',down);surface.addEventListener('pointerup',up);surface.addEventListener('pointercancel',up);surface.addEventListener('wheel',wheel,{passive:false});}
  const observer=new MutationObserver(sync);observer.observe(document.body,{attributes:true,attributeFilter:['class']});document.addEventListener('visibilitychange',sync);
  return()=>{disposed=true;clearTimeout(timer);cancelAnimationFrame(raf);observer.disconnect();landing.removeEventListener('pointermove',move);landing.removeEventListener('pointerleave',leave);document.removeEventListener('visibilitychange',sync);if(surface){surface.removeEventListener('pointerdown',down);surface.removeEventListener('pointerup',up);surface.removeEventListener('pointercancel',up);surface.removeEventListener('wheel',wheel);}readyRef.current=false;apiRef.current?.stop();apiRef.current=null;};
 },[freeOrbit]);
 return <div className="study-jupiter-composite" data-free-orbit={freeOrbit}><iframe ref={frame} className="study-jupiter-viewer" title="Jupiter — Nestaeric" allow="autoplay; fullscreen; xr-spatial-tracking" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/><div className="study-jupiter-tone" aria-hidden="true"/>{!freeOrbit&&<div ref={hit} className="study-jupiter-hit" aria-hidden="true"/>}</div>;
}

