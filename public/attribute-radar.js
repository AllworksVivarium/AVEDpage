(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AVEDAttributeRadar=api;})(globalThis,function(){
 const labels=['力量','意志','洞察','敏捷','智力','体质'],vertices=[[70,18],[115,44],[115,96],[70,122],[25,96],[25,44]];
 const labelPos=[[70,10.5],[125.5,43.5],[125.5,101.5],[70,135.5],[14.5,101.5],[14.5,43.5]];
 function points(values){return values.map((value,i)=>{const ratio=Math.min(100,Math.max(0,value))/100;return [70+(vertices[i][0]-70)*ratio,70+(vertices[i][1]-70)*ratio];});}
 function render(values){
  const valid=Array.isArray(values)&&values.length===6&&values.every(v=>Number.isSafeInteger(v)&&v>=0),dots=valid?points(values):null;
  const poly=pts=>pts.map(p=>p.map(n=>Number(n.toFixed(1))).join(',')).join(' ');
  const outerGrid='<polygon class="hud-radar-grid-outer" points="'+poly(vertices)+'"/>';
  const innerGrid=[.66,.33].map(s=>'<polygon class="hud-radar-grid-inner" points="'+poly(vertices.map(([x,y])=>[70+(x-70)*s,70+(y-70)*s]))+'"/>').join('');
  const ticks=vertices.map(([x,y])=>{const dx=x-70,dy=y-70,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len;return 'M'+(x+ux*1.5).toFixed(1)+' '+(y+uy*1.5).toFixed(1)+'L'+(x+ux*4.2).toFixed(1)+' '+(y+uy*4.2).toFixed(1);}).join('');
  const shape=dots?'<polygon class="hud-radar-values" points="'+poly(dots)+'"/>'+dots.map(([x,y],i)=>'<g class="hud-radar-node'+(values[i]>100?' is-over':'')+'"><title>'+labels[i]+' '+values[i]+'</title>'+(values[i]>100?'<circle class="hud-radar-over-pulse" cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="6.4" fill="none" stroke="currentColor" stroke-width="0.7"/><circle class="hud-radar-over-limit" cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="4.2" fill="none" stroke="currentColor" stroke-width="1.25"/>':'')+'<circle class="hud-radar-point" cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="2.1"/></g>').join(''):'';
  const aria=valid?'六维属性：'+values.map((v,i)=>labels[i]+' '+v).join('，'):'六维档案未录入';
  const axisLabels=labelPos.map(([x,y],i)=>'<text class="hud-radar-label'+(valid&&values[i]>100?' is-over':'')+'" x="'+x+'" y="'+y+'">'+labels[i]+'</text>').join('');
  const svg='<svg viewBox="0 0 140 140" role="img" aria-label="'+aria+'"><g class="hud-radar-reticle" fill="none" stroke="currentColor">'+outerGrid+innerGrid+'<path class="hud-radar-axes" d="M70 18v104M25 44l90 52M25 96l90-52"/><path class="hud-radar-ticks" d="'+ticks+'"/><path class="hud-radar-crosshair" d="M66.5 70h7M70 66.5v7"/></g>'+shape+'<circle class="hud-radar-center" cx="70" cy="70" r="1.4" fill="currentColor"/><g fill="currentColor" font-size="9.5" text-anchor="middle">'+axisLabels+'</g></svg>';
  const overflow=valid?values.flatMap((v,i)=>v>100?['<span>'+labels[i]+' <b>'+v+'</b> ↑</span>']:[]):[];
  return svg+(overflow.length?'<div class="hud-radar-overflow" aria-label="超出 100 基准的属性">'+overflow.join('')+'</div>':'');
 }
 return {points,render};
});
