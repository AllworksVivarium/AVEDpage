import React,{useEffect,useRef} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
const MODEL='/assets/jupiter-lite.fe23bb65dffe.glb',CACHE='aved-jupiter-v1';
let modelBytes;
function loadBytes(){
 if(!modelBytes)modelBytes=(async()=>{
  let cache;try{cache=await caches.open(CACHE);const saved=await cache.match(MODEL);if(saved)return saved.arrayBuffer();}catch{}
  const response=await fetch(MODEL,{cache:'force-cache'});if(!response.ok)throw Error('Model unavailable');
  if(cache)try{await cache.put(MODEL,response.clone());}catch{}
  return response.arrayBuffer();
 })().catch(error=>{modelBytes=null;throw error;});
 return modelBytes;
}
export default function Jupiter({freeOrbit=false}){
 const frame=useRef(null),hit=useRef(null);
 useEffect(()=>{
  const canvas=frame.current,surface=hit.current||canvas;
  let disposed=false,renderer,controls,model,raf=0,previous=0;
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(38,1,.01,50);camera.position.set(0,0,2.7);
  scene.add(new THREE.AmbientLight(0xffffff,2));const light=new THREE.DirectionalLight(0xffffff,2.5);light.position.set(-3,2,4);scene.add(light);
  const visible=()=>!document.hidden&&document.body.classList.contains('theme-landing');
  const moving=()=>!reduced.matches&&!document.body.classList.contains('effects-off');
  function draw(now=0){raf=0;if(disposed||!renderer||!visible())return;const dt=previous?Math.min((now-previous)/1000,.05):0;previous=now;if(model&&moving())model.rotation.y+=dt*.018;controls?.update();renderer.render(scene,camera);if(moving())raf=requestAnimationFrame(draw);}
  function sync(){cancelAnimationFrame(raf);raf=0;previous=0;if(!disposed&&renderer&&visible())raf=requestAnimationFrame(draw);}
  function resize(){if(!renderer)return;const box=canvas.parentElement.getBoundingClientRect();renderer.setSize(Math.max(1,box.width),Math.max(1,box.height),false);camera.aspect=Math.max(1,box.width)/Math.max(1,box.height);camera.updateProjectionMatrix();sync();}
  const observer=new ResizeObserver(resize),stateObserver=new MutationObserver(sync);
  try{
   renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0x000000);renderer.outputColorSpace=THREE.SRGBColorSpace;
   controls=new OrbitControls(camera,surface);controls.enablePan=false;controls.enableDamping=true;controls.dampingFactor=.08;controls.minDistance=2.1;controls.maxDistance=5;controls.minPolarAngle=freeOrbit?0:Math.PI*.32;controls.maxPolarAngle=freeOrbit?Math.PI:Math.PI*.68;controls.addEventListener('change',()=>{if(!moving()&&renderer&&visible())renderer.render(scene,camera);});
   observer.observe(canvas.parentElement);stateObserver.observe(document.body,{attributes:true,attributeFilter:['class']});document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);resize();
   loadBytes().then(bytes=>new GLTFLoader().parseAsync(bytes.slice(0),'/assets/')).then(gltf=>{
    if(disposed){gltf.scene.traverse(o=>{o.geometry?.dispose();if(o.material){for(const m of [o.material].flat()){m.map?.dispose();m.dispose();}}});return;}
    const box=new THREE.Box3().setFromObject(gltf.scene.getObjectByName('jupiter1_A_jupiter1_A_0')||gltf.scene),sphere=box.getBoundingSphere(new THREE.Sphere());gltf.scene.position.sub(sphere.center);model=new THREE.Group();model.add(gltf.scene);model.scale.setScalar(2/Math.max(...box.getSize(new THREE.Vector3()).toArray()));scene.add(model);renderer.compile(scene,camera);renderer.render(scene,camera);canvas.dataset.ready='true';sync();
   }).catch(()=>{if(!disposed)canvas.dataset.ready='unavailable';});
  }catch{canvas.dataset.ready='unavailable';}
  return()=>{disposed=true;cancelAnimationFrame(raf);observer.disconnect();stateObserver.disconnect();document.removeEventListener('visibilitychange',sync);reduced.removeEventListener('change',sync);controls?.dispose();scene.traverse(o=>{o.geometry?.dispose();for(const m of [o.material].flat().filter(Boolean)){m.map?.dispose();m.dispose();}});renderer?.dispose();};
 },[freeOrbit]);
 return <div className="study-jupiter-composite" data-free-orbit={freeOrbit}><canvas ref={frame} className="study-jupiter-viewer" role="img" aria-label="Jupiter — Nestaeric"/><div className="study-jupiter-tone" aria-hidden="true"/>{!freeOrbit&&<div ref={hit} className="study-jupiter-hit" aria-hidden="true"/>}</div>;
}
