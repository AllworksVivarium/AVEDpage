/* Cosmetic signal noise. Never changes form values or the underlying text. */
(()=>{
 const canvas=document.createElement('canvas');canvas.className='terminal-corruption-field';canvas.setAttribute('aria-hidden','true');document.body.append(canvas);
 const ctx=canvas.getContext('2d');if(!ctx)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),glyphs='01░▒╳∷ΨЖλξ∑∅⋈⌁#%&?';let timer=0,tick=0;
 function allowed(){return !document.hidden&&!reduced.matches&&document.body.classList.contains('theme-inner')&&window.AVEDContamination?.enabled()===true&&window.AVEDEffectsEnabled?.()!==false;}
 function draw(){
  if(!allowed()){sync();return;}
  const width=innerWidth,height=innerHeight;if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  ctx.clearRect(0,0,width,height);ctx.font='10px monospace';tick++;
  for(let band=0;band<6;band++){
   const y=(height*(band+.5)/6+Math.sin(tick*.13+band)*9),x=70+((band*173+tick*7)%Math.max(1,width-130));
   ctx.fillStyle='rgba(204,35,49,'+(band%2?.28:.18)+')';
   const text=Array.from({length:14+band*3},()=>glyphs[Math.random()*glyphs.length|0]).join('');ctx.fillText(text,x,y);
   ctx.fillStyle='rgba(190,20,34,.08)';ctx.fillRect(60,y+4,Math.max(0,width-80),1);
  }
  // Portraits, fields and active dialogs remain unobscured.
  for(const el of document.querySelectorAll('img,.hud-avatar,input,textarea,select,dialog[open]')){const r=el.getBoundingClientRect();if(r.width&&r.height&&r.bottom>0&&r.top<height)ctx.clearRect(r.left-2,r.top-2,r.width+4,r.height+4);}
 }
 function sync(){const active=allowed();canvas.hidden=!active;if(active&&!timer){draw();timer=setInterval(draw,160);}else if(!active&&timer){clearInterval(timer);timer=0;ctx.clearRect(0,0,canvas.width,canvas.height);}}
 new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
 document.addEventListener('aved-contamination-change',sync);document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);window.addEventListener('resize',()=>{if(allowed())draw();});sync();
})();
