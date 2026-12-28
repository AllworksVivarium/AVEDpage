import React,{useEffect,useRef,useState} from 'react';
const extra=[{text:'ALLWORKS VIVARIUM',lang:'en'},{text:'ENGINEERING DIRECTORATE',lang:'en'},{text:'CONTAINMENT PROTOCOL',lang:'en'},{text:'OBSERVATION ACTIVE',lang:'en'},{text:'SIGNAL MONITORING',lang:'en'}];
export default function EntryConsole({moving,mottoLines}){
 const messages=useRef([...mottoLines,...extra]);
 const [lines,setLines]=useState([]),progress=useRef({index:0,char:0,started:false});
 useEffect(()=>{
  if(!moving){setLines(messages.current.slice(0,4));return;}
  let timer=0,disposed=false;progress.current={index:0,char:0,started:false};setLines([]);
  function tick(){
   if(disposed)return;
   const p=progress.current,message=messages.current[p.index%messages.current.length];
   if(!p.started){setLines(old=>[...(p.index%4===0?[]:old),{...message,text:''}]);p.started=true;p.char=0;}
   p.char++;
   setLines(old=>[...old.slice(0,-1),{...message,text:Array.from(message.text).slice(0,p.char).join('')}]);
   if(p.char>=Array.from(message.text).length){p.index++;p.started=false;timer=setTimeout(tick,1100);}else timer=setTimeout(tick,message.lang==='zh'?190:115);
  }
  timer=setTimeout(tick,500);return()=>{disposed=true;clearTimeout(timer);};
 },[moving]);
 return <div className="study-entry-console"><span className="study-console-sr">{mottoLines.map(line=>line.text).join(' ')}</span><div className="study-entry-console-lines" aria-hidden="true">{lines.map((line,i)=><span key={i} lang={line.lang} dir={line.lang==='he'?'rtl':undefined} className={i===lines.length-1&&moving?'is-typing':''}>{line.text||'\u00a0'}</span>)}</div></div>;
}

