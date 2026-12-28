import React,{useEffect,useRef} from 'react';

// The earlier AVED knot study, retained as a foreground sculpture above Beams.
export default function Knot({paused=false}){
 const ref=useRef(null);
 const state=useRef({phase:0,pointer:{x:-1000,y:-1000}});
 useEffect(()=>{
  const canvas=ref.current,ctx=canvas.getContext('2d');if(!ctx)return;
  const landing=document.getElementById('landing-view');
  let width=0,height=0,frame=0,last=0;
  const mesh=[],strands=42,steps=200;
  const center=t=>[(2+.6*Math.cos(3*t))*Math.cos(2*t),(2+.6*Math.cos(3*t))*Math.sin(2*t),.9*Math.sin(3*t)];
  for(let k=0;k<strands;k++){
   const line=[],a=k/strands*Math.PI*2;
   for(let j=0;j<=steps;j++){
    const t=j/steps*Math.PI*2,c=center(t),next=center(t+.001),dx=next[0]-c[0],dy=next[1]-c[1],d=Math.hypot(dx,dy),r=.43+.08*Math.sin(t*5);
    line.push([c[0]-dy/d*r*Math.cos(a),c[1]+dx/d*r*Math.cos(a),c[2]+r*Math.sin(a)]);
   }mesh.push(line);
  }
  function paint(){
   ctx.clearRect(0,0,width,height);
   const mobile=width<768,scale=mobile?Math.min(width*.195,height*.15):Math.min(width*.145,height*.28);
   const cx=mobile?width*.57:width*.72,cy=mobile?height*.36:height*.46;
   const phase=state.current.phase,ay=.55+Math.sin(phase*.24)*.13,az=-.47+Math.sin(phase*.17)*.08;
   for(const line of mesh){
    const points=line.map(p=>{
     const x=p[0]*Math.cos(ay)+p[2]*Math.sin(ay),z=-p[0]*Math.sin(ay)+p[2]*Math.cos(ay),y=p[1];
     let sx=cx+(x*Math.cos(az)-y*Math.sin(az))*scale,sy=cy+((x*Math.sin(az)+y*Math.cos(az))*.84+z*.35)*scale;
     const dx=sx-state.current.pointer.x,dy=sy-state.current.pointer.y,radius=mobile?80:140;
     const force=paused?0:Math.exp(-(dx*dx+dy*dy)/(radius*radius));
     return[sx+dx*force*.22,sy+dy*force*.22,z];
    });
    for(let j=1;j<points.length;j++){
     const p=points[j-1],q=points[j],light=Math.round(105+Math.max(-1,Math.min(1,(p[2]+.3)/1.6))*65);
     ctx.strokeStyle=`rgba(${light+12},${light+12},${light+9},${.36+(p[2]+1.5)*.13})`;ctx.lineWidth=.65;
     ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.stroke();
    }
   }
  }
  function tick(now){frame=0;if(paused)return;if(now-last>=40){state.current.phase+=.012;paint();last=now;}frame=requestAnimationFrame(tick);}
  function resize(){const b=landing.getBoundingClientRect();width=b.width;height=b.height;const dpr=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.max(1,Math.round(width*dpr));canvas.height=Math.max(1,Math.round(height*dpr));ctx.setTransform(dpr,0,0,dpr,0,0);paint();}
  function point(e){if(paused||e.pointerType==='touch')return;const b=landing.getBoundingClientRect();state.current.pointer={x:e.clientX-b.left,y:e.clientY-b.top};}
  const leave=()=>{state.current.pointer={x:-1000,y:-1000};};
  const observer=new ResizeObserver(resize);observer.observe(landing);landing.addEventListener('pointermove',point,{passive:true});landing.addEventListener('pointerleave',leave);
  resize();if(!paused)frame=requestAnimationFrame(tick);
  return()=>{cancelAnimationFrame(frame);observer.disconnect();landing.removeEventListener('pointermove',point);landing.removeEventListener('pointerleave',leave);};
 },[paused]);
 return <canvas ref={ref} className="study-knot-canvas" aria-hidden="true"/>;
}
