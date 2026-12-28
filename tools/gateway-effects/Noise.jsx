import React,{useEffect,useRef} from 'react';
// React Bits Noise, adapted for bounded tile rendering and AVED motion settings.
// Source: David Haz / react-bits c83b5e7e026f, MIT + Commons Clause.
export default function Noise({patternSize=250,patternScaleX=1,patternScaleY=1,patternRefreshInterval=2,patternAlpha=15,paused=false}){
 const ref=useRef(null);
 useEffect(()=>{
  const canvas=ref.current,ctx=canvas.getContext('2d',{alpha:true});if(!ctx)return;
  const tile=document.createElement('canvas');tile.width=tile.height=patternSize;const paint=tile.getContext('2d');if(!paint)return;
  const pixels=paint.createImageData(patternSize,patternSize);let frame=0,raf=0;
  function draw(){for(let i=0;i<pixels.data.length;i+=4){const value=Math.random()*255;pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=value;pixels.data[i+3]=patternAlpha;}paint.putImageData(pixels,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.save();ctx.scale(patternScaleX,patternScaleY);ctx.fillStyle=ctx.createPattern(tile,'repeat');ctx.fillRect(0,0,canvas.width/patternScaleX,canvas.height/patternScaleY);ctx.restore();}
  function resize(){const b=canvas.parentElement.getBoundingClientRect();canvas.width=Math.max(1,Math.round(b.width));canvas.height=Math.max(1,Math.round(b.height));draw();}
  function loop(){if(frame++%patternRefreshInterval===0)draw();raf=requestAnimationFrame(loop);}
  const observer=new ResizeObserver(resize);observer.observe(canvas.parentElement);resize();if(!paused)raf=requestAnimationFrame(loop);
  return()=>{cancelAnimationFrame(raf);observer.disconnect();};
 },[patternSize,patternScaleX,patternScaleY,patternRefreshInterval,patternAlpha,paused]);
 return <canvas ref={ref} className="study-noise-overlay" aria-hidden="true"/>;
}
