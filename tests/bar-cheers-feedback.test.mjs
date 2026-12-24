import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const ui=readFileSync(new URL('../public/bar-ui.js',import.meta.url),'utf8');
test('cheers wait for both visible vessels, synchronize splash and sound at contact, and survive layout updates',()=>{
 let sound=0,splash=0,moves=0,paint=0;const timers=new Map();let next=0;
 const cups=[100,250].map(left=>({isConnected:true,dataset:{fillRatio:'.5'},getBoundingClientRect:()=>({left,top:100,width:40,height:60}),animate(){moves++;}}));
 let ready=false;
 const context={seenCheers:new Set(),snapshot:{selfId:1},root:{},splashTimers:new Set(),cheersMotionUntil:0,cheersLayoutTimer:0,Date:{now:()=>1000},Math,matchMedia:()=>({matches:false}),document:{hidden:false,body:{classList:{contains:()=>false}}},
  $:selector=>selector.includes('"1"')?cups[0]:ready?cups[1]:null,
  setTimeout:(fn,delay)=>{const id=++next;timers.set(id,{fn,delay});return id;},clearTimeout:id=>timers.delete(id),paintGlasses:()=>paint++,
  window:{AVEDBarClink:()=>sound++,AVEDBarDrinkArt:{splash:()=>splash++,clinkSound:pair=>pair.length===2}}
 };
 vm.createContext(context);vm.runInContext(ui.slice(ui.indexOf(' function animateCheers('),ui.indexOf(' const messageStore=')),context);
 vm.runInContext(ui.slice(ui.indexOf(' function deferCheersLayout('),ui.indexOf(' function paintGlasses(')),context);
 const event=[{id:'once',senderId:1,recipientId:2}];context.animateCheers(event);assert.equal(context.seenCheers.size,0);
 ready=true;context.animateCheers(event);assert.equal(moves,2);assert.equal(sound,0);assert.equal(context.cheersMotionUntil,1950);
 context.animateCheers(event);assert.equal(moves,2,'SSE duplicates do not replay');
 assert.equal(context.deferCheersLayout(),true);assert.ok([...timers.values()].some(timer=>timer.delay===950));assert.equal(paint,0);
 [...timers.values()].find(timer=>timer.delay===380).fn();assert.equal(sound,1);assert.equal(splash,1);
 context.Date.now=()=>1950;assert.equal(context.deferCheersLayout(),false);
});

test('clink audio reuses a context unlocked during a gesture rather than creating a blocked context on SSE',async()=>{
 let contexts=0,waves=0,gesture=true,enabled=true;
 const parameter=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}});
 class AudioContext{
  constructor(){contexts++;this.state='suspended';this.currentTime=0;this.destination={};}
  resume(){if(this.state==='running'||gesture){this.state='running';return Promise.resolve();}return Promise.reject(Error('gesture required'));}
  createGain(){return {gain:parameter(),connect(){},disconnect(){}};}
  createOscillator(){waves++;return {frequency:parameter(),connect(){},start(){},stop(){},disconnect(){}};}
 }
 const context={window:{AudioContext,AVEDBarSound:{enabled:()=>enabled,output:()=>({})}},setTimeout};
 vm.createContext(context);const audio=readFileSync(new URL('../public/bar-audio.js',import.meta.url),'utf8');
 vm.runInContext(audio.slice(audio.indexOf('window.AVEDBarClink='),audio.indexOf('/* Native audio URLs')),context);
 context.window.AVEDBarClink({warmup:true});await Promise.resolve();assert.equal(contexts,1);assert.equal(waves,0);
 gesture=false;context.window.AVEDBarClink({own:true});await Promise.resolve();assert.equal(waves,3);
 context.window.AVEDBarClink({own:true});await Promise.resolve();assert.equal(contexts,1);assert.equal(waves,6);
 enabled=false;context.window.AVEDBarClink();await Promise.resolve();assert.equal(waves,6,'disabled spectator sounds remain silent');
});
