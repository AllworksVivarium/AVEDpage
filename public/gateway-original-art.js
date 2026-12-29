/* Original scene elements: architectural threshold and an orbital observation instrument. */
(function(){
 const landing=document.getElementById('landing-view');if(!landing)return;
 const ns='http://www.w3.org/2000/svg',host=document.createElement('div');host.className='gateway-original-art';host.setAttribute('aria-hidden','true');landing.prepend(host);
 const make=(tag,attrs={})=>{const e=document.createElementNS(ns,tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,v);return e;};
 let scene='',raf=0;
 function render(){
  const next=document.documentElement.dataset.landingScene;if(next===scene)return;scene=next;host.replaceChildren();host.dataset.scene=scene;
  if(scene==='image'){
   const svg=make('svg',{viewBox:'0 0 1000 700',preserveAspectRatio:'none',class:'architecture-threshold'});
   const left=make('g',{class:'threshold-left'}),right=make('g',{class:'threshold-right'});
   left.append(make('path',{d:'M0 0 330 150V550L0 700 M95 0 360 164V536L95 700 M330 150H410 M330 550H410',fill:'none'}));
   right.append(make('path',{d:'M1000 0 670 150V550L1000 700 M905 0 640 164V536L905 700 M670 150H590 M670 550H590',fill:'none'}));
   svg.append(left,right);host.append(svg);
   const crest=make('svg',{viewBox:'0 0 300 260',class:'architecture-crest-frame'});crest.append(make('path',{d:'M20 65V20H65 M235 20H280V65 M280 195V240H235 M65 240H20V195 M143 0H157 M143 260H157',fill:'none'}));host.append(crest);
  }else if(scene==='sphere'){
   const svg=make('svg',{viewBox:'-280 -280 560 560',class:'observation-reticle'});
   svg.append(make('circle',{r:242,fill:'none',class:'observation-hairline'}));
   const rotor=make('g',{class:'observation-rotor'});rotor.append(make('circle',{r:250,fill:'none','stroke-dasharray':'100 820 160 352',transform:'rotate(-72)',class:'observation-sectors'}));rotor.append(make('animateTransform',{attributeName:'transform',type:'rotate',from:'0 0 0',to:'360 0 0',dur:'48s',repeatCount:'indefinite'}));svg.append(rotor);
host.append(svg);
  }
  layout();syncMotion();
 }
 function layout(){const mark=document.getElementById('cover-logo-slot');if(!mark)return;const a=landing.getBoundingClientRect(),b=mark.getBoundingClientRect();host.style.setProperty('--object-x',b.left+b.width/2-a.left+'px');host.style.setProperty('--object-y',b.top+b.height/2-a.top+'px');const radius=parseFloat(getComputedStyle(landing).getPropertyValue('--gateway-sphere-radius'))||160;landing.style.setProperty('--gateway-sphere-wordmark-y',(b.top-a.top+b.height/2-radius-30)+'px');host.style.setProperty('--reticle-size',(radius*2*280/236)+'px');}
 function syncMotion(){const svg=host.querySelector('.observation-reticle');if(!svg)return;if(document.hidden||document.body.classList.contains('effects-off')||matchMedia('(prefers-reduced-motion:reduce)').matches)svg.pauseAnimations();else svg.unpauseAnimations();}
 new MutationObserver(syncMotion).observe(document.body,{attributes:true,attributeFilter:['class']});document.addEventListener('visibilitychange',syncMotion);matchMedia('(prefers-reduced-motion:reduce)').addEventListener('change',syncMotion);
 function schedule(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;layout();});}
 new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['data-landing-scene']});new ResizeObserver(schedule).observe(landing);addEventListener('resize',schedule,{passive:true});document.addEventListener('aved-gateway-change',()=>{render();schedule();});document.fonts?.ready.then(schedule);
 render();
})();
