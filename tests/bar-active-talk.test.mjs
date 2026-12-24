import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import dialogue from '../public/bar-dialogue.js';

const source=readFileSync(new URL('../public/bar-ui.js',import.meta.url),'utf8');
function fixture({dedicated=[],visibleFor=10000}={}){
 let now=100000,nextTimer=0,fallbacks=0;const timers=new Map(),shown=[],button={},box={hidden:true};
 const overrides={'duyi/client/activeTalk':dedicated.map((text,index)=>({id:'default-'+index,text}))};
 const triggerRolls=dialogue.createTriggerRolls(()=>({}));
 const context={open:true,welcomeShown:true,snapshot:{npc:{id:'duyi'}},menu:{open:false},document:{hidden:false},pendingChatter:true,talkReadyAt:0,talkTimer:0,chatterTimer:0,lastChatter:'',Date:{now:()=>now},Math,
  triggerRolls,dialogueProfiles:dialogue.bindClients(()=>overrides,triggerRolls),
  $:selector=>selector==='[data-bar-talk]'?button:box,
  setTimeout:(fn,delay)=>{const id=++nextTimer;timers.set(id,{fn,at:now+delay});return id;},clearTimeout:id=>timers.delete(id),
  setInterval:(fn,delay)=>{const id=++nextTimer;timers.set(id,{fn,at:now+delay,interval:delay});return id;},clearInterval:id=>timers.delete(id),
  localChatter:()=>{fallbacks++;return {text:'当前符合条件的闲聊。',containment:true};},showPendingChatter(){},
  bubble:speech=>{shown.push(speech);box.hidden=false;context.setTimeout(()=>{box.hidden=true;context.paintTalkButton();},visibleFor);return visibleFor;}
 };
 vm.createContext(context);
 vm.runInContext(source.match(/^ function pickLine\([^\n]+/m)[0],context);
 vm.runInContext(source.slice(source.indexOf(' function paintTalkButton('),source.indexOf(' function showPendingChatter(')),context);
 const advance=ms=>{const end=now+ms;for(;;){const due=[...timers].filter(([,timer])=>timer.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!due)break;const [id,timer]=due;now=timer.at;timers.delete(id);timer.fn();if(timer.interval)timers.set(id,{...timer,at:now+timer.interval});}now=end;};
 return {context,shown,button,box,timers,advance,get fallbacks(){return fallbacks;}};
}

test('manual conversation prefers its own pool and otherwise reuses eligible idle speech including its color',()=>{
 const active=fixture({dedicated:['专门回应。']});active.context.talkToBartender();assert.equal(active.shown[0].text,'专门回应。');assert.equal(active.fallbacks,0);
 const fallback=fixture();fallback.context.talkToBartender();assert.equal(fallback.fallbacks,1);assert.equal(fallback.shown[0].text,'当前符合条件的闲聊。');assert.equal(fallback.shown[0].containment,true);
});

test('manual cooldown is the actual bubble duration plus five seconds, and restarting idle chatter drops pending speech',()=>{
 for(const visibleFor of [9000,10000,24000]){
  const f=fixture({visibleFor});f.context.talkToBartender();
  assert.equal(f.context.talkReadyAt,100000+visibleFor+5000);assert.equal(f.button.disabled,true);assert.equal(f.context.pendingChatter,false);
  assert.equal([...f.timers.values()].filter(timer=>timer.interval===120000).length,1);
  f.context.talkToBartender();assert.equal(f.shown.length,1);
  f.advance(visibleFor);assert.equal(f.box.hidden,true);assert.equal(f.button.disabled,true);
  f.advance(4999);f.context.talkToBartender();assert.equal(f.shown.length,1);
  f.advance(1);assert.equal(f.button.disabled,false);f.context.talkToBartender();assert.equal(f.shown.length,2);
  assert.equal([...f.timers.values()].filter(timer=>timer.interval===120000).length,1);
 }
});

test('closed rooms, greetings, open menus and existing speech block manual conversation; switching cannot bypass cooldown',()=>{
 for(const block of [f=>f.context.open=false,f=>f.context.welcomeShown=false,f=>f.context.menu.open=true,f=>f.context.document.hidden=true,f=>f.box.hidden=false]){
  const f=fixture();block(f);f.context.talkToBartender();assert.equal(f.shown.length,0);
 }
 const f=fixture();f.context.talkToBartender();f.box.hidden=true;f.context.snapshot.npc.id='waer';f.context.talkToBartender();assert.equal(f.shown.length,1);
});
