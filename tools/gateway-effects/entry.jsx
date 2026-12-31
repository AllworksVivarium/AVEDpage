import React, {useEffect,useLayoutEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {createPortal} from 'react-dom';
import Beams from './Beams.jsx';
import Silk from './Silk.jsx';
import Noise from './Noise.jsx';
import Jupiter from './Jupiter.jsx';
import EntryConsole from './EntryConsole.jsx';
import DecryptedText from './DecryptedText.jsx';

const landing=document.getElementById('landing-view');
function mountCosmos(){
 if(!landing)return ()=>{};
 const row=landing.querySelector('.landing-brand-row'),wordmark=landing.querySelector('.gateway-wordmark'),logo=document.getElementById('cover-logo-slot');
 const originalRowNodes=[...row.childNodes];
 const footerRight=[...landing.querySelectorAll('.landing-edge-line')].at(-1)?.querySelector('span:last-child'),footerNodes=footerRight?[...footerRight.childNodes]:[],creditHost=document.createElement('span');if(footerRight)footerRight.replaceChildren(creditHost);
 if(logo&&wordmark)wordmark.prepend(logo);
 row.replaceChildren();
 const motto=landing.querySelector('.landing-motto'),readout=document.createElement('section'),consoleHost=document.createElement('div');readout.className='study-entry-readout';const mottoLines=[...motto.querySelectorAll('p')].map((node,index)=>({text:node.textContent.trim(),lang:['zh','en','he'][index]}));motto.before(readout);readout.append(motto,consoleHost);motto.hidden=true;
 const art=document.createElement('div');art.className='gateway-study-art';art.setAttribute('aria-hidden','true');landing.prepend(art);
 const sculpture=document.createElement('div');sculpture.className='study-jupiter-layer';landing.prepend(sculpture);
 const noiseHost=document.createElement('div');noiseHost.className='study-noise-layer';landing.append(noiseHost);
 const intro=document.createElement('div');intro.className='study-intro';intro.setAttribute('aria-hidden','true');
 for(let i=0;i<12;i++){const tile=document.createElement('i');tile.style.setProperty('--i',i);intro.append(tile);}landing.append(intro);
 intro.addEventListener('animationend',event=>{if(event.target===intro)intro.remove();});
 // Limit breathing to Latin text in the entry scene and login dialog.
 const smallText=[],breathingNodes=[];
 for(const region of [landing,document.getElementById('login-modal')]){
  if(!region)continue;
  const walk=document.createTreeWalker(region,NodeFilter.SHOW_TEXT);
  while(walk.nextNode()){
   const node=walk.currentNode;
   if(/[A-Za-z]/.test(node.textContent)&&!node.parentElement.closest('svg,script,style,.landing-brand-row,.gateway-study-art'))smallText.push(node);
  }
 }
 smallText.forEach((node,index)=>{
  const fragment=document.createDocumentFragment();let last=0;
  for(const match of node.textContent.matchAll(/[A-Za-z][A-Za-z0-9 .:/\\_\[\]<>-]*/g)){
   fragment.append(document.createTextNode(node.textContent.slice(last,match.index)));
   const span=document.createElement('span');span.className='study-breathe';breathingNodes.push(span);span.lang='en';span.textContent=match[0];span.style.animationDelay=`${-(index%7)*.6}s`;fragment.append(span);last=match.index+match[0].length;
  }
  fragment.append(document.createTextNode(node.textContent.slice(last)));node.replaceWith(fragment);
 });
 function useMotion(){
  const read=()=>({onLanding:document.body.classList.contains('theme-landing'),moving:document.body.classList.contains('theme-landing')&&!document.body.classList.contains('effects-off')&&!document.hidden&&!matchMedia('(prefers-reduced-motion:reduce)').matches,visible:document.body.classList.contains('theme-landing')&&!document.hidden});
  const [state,setState]=useState(read);
  useEffect(()=>{const media=matchMedia('(prefers-reduced-motion:reduce)'),sync=()=>setState(read());const observer=new MutationObserver(sync);observer.observe(document.body,{attributes:true,attributeFilter:['class']});media.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);return()=>{observer.disconnect();media.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync);};},[]);
  return state;
 }
 class VisualBoundary extends React.Component{state={failed:false};static getDerivedStateFromError(){return{failed:true};}render(){return this.state.failed?null:this.props.children;}}
 function Title({moving}){
  useLayoutEffect(()=>{landing.dataset.cosmosMounted='true';return()=>{delete landing.dataset.cosmosMounted;};},[]);
  const [ready,setReady]=useState(false);
  useEffect(()=>{if(!moving){setReady(false);return;}const timer=setTimeout(()=>setReady(true),350);return()=>clearTimeout(timer);},[moving]);
  const text=(value,sub=false)=>ready?<DecryptedText text={value} speed={60} maxIterations={10} characters="ABCD1234!?" sequential revealDirection="start" useOriginalCharsOnly={false} animateOn="both" parentClassName={sub?'study-decrypt study-sub-decrypt':'study-decrypt'} className="study-revealed" encryptedClassName="study-encrypted"/>:value;
  return <h1 className="study-title"><span className="study-heading-line">{text('ALLWORKS')}</span><span className="study-heading-line">{text('VIVARIUM')}<span className="study-period" aria-hidden="true">.</span></span><span className="study-title-sub">{text('ENGINEERING DIRECTORATE',true)}</span></h1>;
 }
 function App(){const {moving,visible,onLanding}=useMotion();useEffect(()=>{const copy=landing.querySelector("#open-login-btn .login-trigger-copy");if(!copy)return;copy.style.setProperty("animation",moving?"aved-login-ink-breathe 4.8s ease-in-out infinite":"none","important");return()=>copy.style.removeProperty("animation");},[moving]);const [jupiterLoaded,setJupiterLoaded]=useState(onLanding);useEffect(()=>{if(onLanding)setJupiterLoaded(true);},[onLanding]);return <>{createPortal(<VisualBoundary><Beams beamWidth={2} beamHeight={15} beamNumber={12} lightColor="#ffffff" speed={2} noiseIntensity={1.75} scale={0.2} rotation={0} paused={!moving||!visible}/></VisualBoundary>,art)}{createPortal(jupiterLoaded?<Jupiter/>:null,sculpture)}{footerRight&&createPortal(<a className="study-jupiter-credit" href="https://sketchfab.com/3d-models/jupiter-6380860bdb4247b98b30643615c3afab" target="_blank" rel="noopener noreferrer">Jupiter · Nestaeric / CC BY 4.0</a>,creditHost)}{createPortal(<Title moving={moving}/>,row)}{createPortal(<EntryConsole moving={moving} mottoLines={mottoLines}/>,consoleHost)}{createPortal(<Noise patternSize={250} patternScaleX={1} patternScaleY={1} patternRefreshInterval={2} patternAlpha={15} paused={!moving}/>,noiseHost)}</>;}
 const host=document.createElement('div');host.style.display='contents';landing.append(host);const root=createRoot(host);root.render(<App/>);
 return ()=>{root.unmount();if(footerRight)footerRight.replaceChildren(...footerNodes);row.replaceChildren(...originalRowNodes);motto.hidden=false;readout.before(motto);readout.remove();for(const span of breathingNodes)if(span.isConnected)span.replaceWith(document.createTextNode(span.textContent));art.remove();sculpture.remove();noiseHost.remove();intro.remove();host.remove();};
}


function mountBackground(kind,pane){
 if(!pane)return ()=>{};
 const art=document.createElement('div');art.className='terminal-purchased-art';art.setAttribute('aria-hidden','true');pane.prepend(art);
 class VisualBoundary extends React.Component{state={failed:false};static getDerivedStateFromError(){return{failed:true};}render(){return this.state.failed?null:this.props.children;}}
 function App(){
  const read=()=>!document.body.classList.contains('theme-inner')||document.body.classList.contains('effects-off')||document.hidden||matchMedia('(prefers-reduced-motion:reduce)').matches;
  const [paused,setPaused]=useState(read);
  useEffect(()=>{const media=matchMedia('(prefers-reduced-motion:reduce)'),sync=()=>setPaused(read()),observer=new MutationObserver(sync);observer.observe(document.body,{attributes:true,attributeFilter:['class']});media.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);return()=>{observer.disconnect();media.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync);};},[]);
  return <VisualBoundary>{kind==='silk'?<Silk speed={5} scale={1} color="#7B7481" noiseIntensity={1.5} rotation={0} paused={paused}/>:<Beams beamWidth={2} beamHeight={15} beamNumber={12} lightColor="#ffffff" speed={2} noiseIntensity={1.75} scale={0.2} rotation={0} paused={paused}/>}</VisualBoundary>;
 }
 const root=createRoot(art);root.render(<App/>);return()=>{root.unmount();art.remove();};
}
function mountBuildingNoise(){
 if(!landing)return ()=>{};
 const host=document.createElement('div');host.className='building-noise-layer';host.setAttribute('aria-hidden','true');landing.append(host);
 function App(){
  const read=()=>!document.body.classList.contains('theme-landing')||document.body.classList.contains('effects-off')||document.hidden||matchMedia('(prefers-reduced-motion:reduce)').matches;
  const [paused,setPaused]=useState(read);
  useEffect(()=>{const media=matchMedia('(prefers-reduced-motion:reduce)'),sync=()=>setPaused(read()),observer=new MutationObserver(sync);observer.observe(document.body,{attributes:true,attributeFilter:['class']});media.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);return()=>{observer.disconnect();media.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync);};},[]);
  return <Noise patternSize={250} patternScaleX={1} patternScaleY={1} patternRefreshInterval={2} patternAlpha={15} paused={paused}/>;
 }
 const root=createRoot(host);root.render(<App/>);return()=>{root.unmount();host.remove();};
}
let buildingNoiseCleanup=null;
function syncBuildingNoise(){if(window.AVEDGateway?.selected==='image'){if(!buildingNoiseCleanup)buildingNoiseCleanup=mountBuildingNoise();}else if(buildingNoiseCleanup){buildingNoiseCleanup();buildingNoiseCleanup=null;}}
document.addEventListener('aved-gateway-change',syncBuildingNoise);syncBuildingNoise();
let cleanup=null;
function syncGateway(){const selected=window.AVEDGateway?.selected;if(selected==='cosmos'){if(!cleanup)cleanup=mountCosmos();}else if(cleanup){cleanup();cleanup=null;}}
document.addEventListener('aved-gateway-change',syncGateway);syncGateway();
let textureCleanup=null,textureKind=null,texturePane=null;
function syncTexture(){const kind=document.body.dataset.terminalPattern,pane=document.querySelector('.terminal-content-pane');if(kind===textureKind&&pane===texturePane)return;if(textureCleanup){textureCleanup();textureCleanup=null;}textureKind=kind;texturePane=pane;if(pane&&['silk','beams'].includes(kind))textureCleanup=mountBackground(kind,pane);}
const textureObserver=new MutationObserver(syncTexture);textureObserver.observe(document.body,{attributes:true,attributeFilter:['data-terminal-pattern'],childList:true,subtree:true});syncTexture();


