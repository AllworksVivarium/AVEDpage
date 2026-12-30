/* Cut employee photographs out of shared screen overlays without changing the UI around them. */
(()=>{
 const selector='.hud-avatar,[data-emp-photo-slot],.personnel-pass,.personnel-staff-record,.personnel-board-portrait,.hud-avatar-choices,img[alt*="头像"],img[alt*="证件照"],.forum-author-avatar';
 let queued=0;
 function clip(width,height,rects,left=0,top=0){
  let path=`M0 0H${Math.ceil(width)}V${Math.ceil(height)}H0Z`;
  for(const box of rects){const l=Math.max(0,box.left-left),t=Math.max(0,box.top-top),r=Math.min(width,box.right-left),b=Math.min(height,box.bottom-top);if(r>l&&b>t)path+=`M${l.toFixed(1)} ${t.toFixed(1)}H${r.toFixed(1)}V${b.toFixed(1)}H${l.toFixed(1)}Z`;}
  return `path(evenodd,"${path}")`;
 }
 function update(){
  queued=0;const visible=[...document.querySelectorAll(selector)].filter(node=>node.getClientRects().length).map(node=>node.getBoundingClientRect()).filter(box=>box.width>0&&box.height>0&&box.bottom>0&&box.top<innerHeight&&box.right>0&&box.left<innerWidth);
  const rects=visible.filter((box,i)=>!visible.some((other,j)=>j!==i&&other.left<=box.left&&other.top<=box.top&&other.right>=box.right&&other.bottom>=box.bottom&&(other.width*other.height>box.width*box.height||j<i)));
  document.body.style.setProperty('--employee-screen-clip',clip(innerWidth,innerHeight,rects));
  for(const pane of document.querySelectorAll('.terminal-content-pane')){const box=pane.getBoundingClientRect();pane.style.setProperty('--employee-pane-clip',clip(pane.clientWidth,pane.clientHeight,rects,box.left+pane.clientLeft,box.top+pane.clientTop));}
 }
 const schedule=()=>{if(!queued)queued=requestAnimationFrame(update);};
 new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','src','hidden','open']});
 addEventListener('scroll',schedule,{passive:true,capture:true});addEventListener('resize',schedule,{passive:true});document.addEventListener('load',schedule,true);schedule();
})();
