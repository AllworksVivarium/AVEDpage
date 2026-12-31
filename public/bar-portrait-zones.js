/* Coordinates refer to the complete transparent portrait, not the stage. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AVEDBarPortraitZones=api;})(globalThis,function(){
 const outlines={bicuillute:{
  body:[[.35,.285],[.50,.30],[.68,.35],[.70,.54],[.64,.68],[.72,.78],[.75,1],[.235,1],[.25,.89],[.32,.74],[.28,.56],[.22,.32]],
  head:[[.302,.105],[.35,.067],[.425,.055],[.495,.071],[.535,.105],[.547,.165],[.538,.232],[.512,.265],[.505,.296],[.454,.307],[.39,.282],[.365,.24],[.329,.218],[.299,.165]],
  'arms-left':[[.112,.355],[.16,.33],[.21,.328],[.258,.443],[.286,.56],[.445,.57],[.55,.552],[.60,.635],[.548,.671],[.30,.697],[.22,.685],[.17,.645],[.14,.53]],
  'arms-right':[[.683,.352],[.733,.36],[.762,.40],[.781,.492],[.814,.486],[.82,.506],[.787,.534],[.817,.526],[.812,.551],[.785,.566],[.798,.567],[.786,.59],[.764,.605],[.794,.67],[.804,.78],[.86,.829],[.90,.973],[.91,1],[.79,1],[.755,.92],[.721,.873],[.699,.78],[.685,.665],[.676,.61],[.605,.644],[.566,.619],[.566,.568],[.588,.525],[.637,.486],[.666,.464],[.685,.454]],
  'ears-left':[[.341,.168],[.367,.168],[.381,.192],[.383,.22],[.365,.214],[.344,.197]],
  'ears-implant':[[.329,.128],[.347,.128],[.355,.139],[.35,.152],[.346,.158],[.373,.155],[.375,.177],[.356,.177],[.34,.166],[.323,.167],[.322,.155],[.326,.148],[.318,.142],[.318,.134]]
 }};
 function layout(npc,zone,maxY=1){const source=outlines[npc]?.[zone];if(!source)return null;const points=[];for(let i=0;i<source.length;i++){const a=source[(i+source.length-1)%source.length],b=source[i],insideA=a[1]<=maxY,insideB=b[1]<=maxY;if(insideA!==insideB){const t=(maxY-a[1])/(b[1]-a[1]);points.push([a[0]+(b[0]-a[0])*t,maxY]);}if(insideB)points.push(b);}if(points.length<3)return null;const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;return {bounds:[x,y,w,h],clip:'polygon('+points.map(p=>((p[0]-x)/w*100).toFixed(3)+'% '+((p[1]-y)/h*100).toFixed(3)+'%').join(',')+')',part:zone.startsWith('ears-')?'ears':zone.startsWith('arms-')?'arms':zone};}
 return {outlines,layout};
});
