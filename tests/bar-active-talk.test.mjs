import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import dialogue from '../public/bar-dialogue.js';

const source=readFileSync(new URL('../public/bar-ui.js',import.meta.url),'utf8');

test('all bubble types display for two thirds of their previous reading duration',()=>{
 const context={Math,Array};vm.createContext(context);
 vm.runInContext(source.match(/^ function bubbleDuration\([^\n]+/m)[0],context);
 for(const duration of [3500,4500,5000])for(const text of ['短句。','中'.repeat(40),'长'.repeat(200)]){
  const previous=Math.max(duration*2,Math.min(24000,5000+Array.from(text).length*170));
  assert.equal(context.bubbleDuration(text,duration),Math.round(previous*2/3));
 }
});

test('manual-chat includes saved timed chatter for every bartender while preferring fresh dedicated answers',()=>{
 for(const npc of Object.keys(dialogue.names)){
  const overrides={[npc+'/client/smallTalk']:[{id:'default-0',text:'管理端保存的定时闲聊。'}],[npc+'/client/activeTalk']:[]};
  const rolls=dialogue.createTriggerRolls(()=>({}));
  const context={Math,Date,chatterHistory:new Map(),triggerRolls:rolls,snapshot:{npc:{id:npc},selfId:1,selfIsContainment:false,guests:[],onlineCount:1,leaderboard:{items:[]}},drinks:[],currentMusicTrack:null,lastChatter:'',dialogueProfiles:dialogue.bindClients(()=>overrides,rolls)};
  vm.createContext(context);
  for(const name of ['pickLine','pickSpeech'])vm.runInContext(source.match(new RegExp('^ function '+name+'\\([^\\n]+','m'))[0],context);
  vm.runInContext(source.slice(source.indexOf(' function chooseChatter('),source.indexOf(' function greetWhenReady(')),context);
  vm.runInContext(source.slice(source.indexOf(' function activeTalkSpeech('),source.indexOf(' function talkToBartender(')),context);
  assert.equal(context.activeTalkSpeech().text,'管理端保存的定时闲聊。',npc);
  overrides[npc+'/client/activeTalk']=[{id:'default-0',text:'专用搭话回答。'}];
  assert.equal(context.activeTalkSpeech().text,'专用搭话回答。',npc);
  overrides[npc+'/client/activeTalk']=[];
  assert.equal(context.activeTalkSpeech().text,'管理端保存的定时闲聊。',npc);
 }
});
function fixture({dedicated=[],visibleFor=10000}={}){
 let now=100000,nextTimer=0,fallbacks=0;const timers=new Map(),shown=[],button={},box={hidden:true};
 const overrides={'duyi/client/activeTalk':dedicated.map((text,index)=>({id:'default-'+index,text}))};
 const triggerRolls=dialogue.createTriggerRolls(()=>({}));
 const context={interactionStats:null,open:true,welcomeShown:true,snapshot:{npc:{id:'duyi'}},menu:{open:false},document:{hidden:false},pendingChatter:true,talkReadyAt:0,talkTimer:0,chatterTimer:0,lastChatter:'',chatterHistory:new Map(),Date:{now:()=>now},Math:{floor:Math.floor,min:Math.min,max:Math.max,random:()=>0},
  triggerRolls,dialogueProfiles:dialogue.bindClients(()=>overrides,triggerRolls),
  $:selector=>selector==='[data-bar-talk]'?button:box,
  setTimeout:(fn,delay)=>{const id=++nextTimer;timers.set(id,{fn,at:now+delay});return id;},clearTimeout:id=>timers.delete(id),
  setInterval:(fn,delay)=>{const id=++nextTimer;timers.set(id,{fn,at:now+delay,interval:delay});return id;},clearInterval:id=>timers.delete(id),
  chatterPools:()=>{fallbacks++;return {ordinary:[],special:['当前符合条件的闲聊。']};},showPendingChatter(){},
  bubble:speech=>{shown.push(speech);box.hidden=false;context.setTimeout(()=>{box.hidden=true;context.paintTalkButton();},visibleFor);return visibleFor;}
 };
 vm.createContext(context);
 vm.runInContext(source.match(/^ function pickLine\([^\n]+/m)[0],context);
 vm.runInContext(source.match(/^ function pickSpeech\([^\n]+/m)[0],context);
 vm.runInContext(source.slice(source.indexOf(' function chooseChatter('),source.indexOf(' function localChatter(')),context);
 vm.runInContext(source.slice(source.indexOf(' function paintTalkButton('),source.indexOf(' function showPendingChatter(')),context);
 const advance=ms=>{const end=now+ms;for(;;){const due=[...timers].filter(([,timer])=>timer.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!due)break;const [id,timer]=due;now=timer.at;timers.delete(id);timer.fn();if(timer.interval)timers.set(id,{...timer,at:now+timer.interval});}now=end;};
 return {context,shown,button,box,timers,advance,get fallbacks(){return fallbacks;}};
}

test('both chatter pools remain eligible and a six-line repertoire never repeats inside the last five conversations',()=>{
 const f=fixture();let step=0;f.context.Math.random=()=>[0,.9,.3,.8,.1,.7][step++%6];
 const pools={active:['主动1','主动2','主动3'],ordinary:['闲聊1','闲聊2','闲聊3'],special:[]},seen=[];
 for(let i=0;i<30;i++){
  const speech=f.context.chooseChatter(pools);
  assert.ok(!seen.slice(-5).includes(speech.text));seen.push(speech.text);
 }
 assert.ok(seen.some(text=>text.startsWith('主动')));assert.ok(seen.some(text=>text.startsWith('闲聊')));
 const small=fixture(),short=[];
 for(let i=0;i<10;i++)short.push(small.context.chooseChatter({active:['主动'],ordinary:['闲聊']}).text);
 for(let i=1;i<short.length;i++)assert.notEqual(short[i],short[i-1],'limited pools reuse the least recently spoken line');
});

test('manual conversation favors dedicated answers while retaining eligible idle speech and its color',()=>{
 const active=fixture({dedicated:['专门回应。']});active.context.talkToBartender();assert.equal(active.shown[0].text,'专门回应。');assert.equal(active.fallbacks,1);
 const fallback=fixture();fallback.context.talkToBartender();assert.equal(fallback.fallbacks,1);assert.equal(fallback.shown[0].text,'当前符合条件的闲聊。');assert.equal(fallback.shown[0].containment,true);
});

test('manual cooldown is the actual bubble duration plus three seconds, and restarting idle chatter drops pending speech',()=>{
 for(const visibleFor of [6000,6667,16000]){
  const f=fixture({visibleFor});f.context.talkToBartender();
  assert.equal(f.context.talkReadyAt,100000+visibleFor+3000);assert.equal(f.button.disabled,true);assert.equal(f.context.pendingChatter,false);
  assert.equal([...f.timers.values()].filter(timer=>timer.interval===120000).length,1);
  f.context.talkToBartender();assert.equal(f.shown.length,1);
  f.advance(visibleFor);assert.equal(f.box.hidden,true);assert.equal(f.button.disabled,true);
  f.advance(2999);f.context.talkToBartender();assert.equal(f.shown.length,1);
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


test('an empty bartender disables active talk and schedules no automatic speech',()=>{
 const f=fixture();f.context.snapshot.npc={id:'none'};f.context.paintTalkButton();assert.equal(f.button.disabled,true);
 f.context.talkToBartender();assert.equal(f.shown.length,0);assert.equal(f.fallbacks,0);
 f.context.scheduleChatter();for(const timer of [...f.timers.values()])if(timer.interval)timer.fn();assert.equal(f.shown.length,0);
});

test('preferred-song lines join the base chatter pool for every bartender only when a preference exists',()=>{
 for(const npc of Object.keys(dialogue.names)){
  const overrides={[npc+'/client/smallTalk']:[{id:'default-0',text:'基础闲聊。'}],[npc+'/client/musicPreference']:[{id:'default-0',text:'喜欢{偏好乐曲名}吗？'}]};
  const snapshot={npc:{id:npc},selfId:1,guests:[],onlineCount:1,leaderboard:{items:[]}},rolls=dialogue.createTriggerRolls(()=>({}));
  const state={snapshot,drinks:[],currentMusicTrack:null,triggerRolls:rolls,Date,dialogueProfiles:dialogue.bindClients(()=>overrides,rolls,()=>({'{偏好乐曲名}':'单曲甲'}))};
  vm.createContext(state);vm.runInContext(source.slice(source.indexOf(' function chatterPools('),source.indexOf(' function greetWhenReady(')),state);
  assert.ok(state.chatterPools().ordinary.includes('基础闲聊。'));assert.equal(state.chatterPools().ordinary.includes('喜欢单曲甲吗？'),false);
  snapshot.preferredMusic={trackId:1,title:'单曲甲'};
  const merged=state.chatterPools();assert.ok(merged.ordinary.includes('基础闲聊。'));assert.ok(merged.ordinary.includes('喜欢单曲甲吗？'));
  snapshot.preferredMusic=null;assert.equal(state.chatterPools().ordinary.includes('喜欢单曲甲吗？'),false);
 }
});
