/* Text-only local recovery; image bytes and account credentials are never stored here. */
window.AVEDPersonnelDraft=(()=>{
 const key=(owner,id)=>'aved.personnel.text-draft.v1.'+owner+'.'+id;
 function valid(doc){return doc&&typeof doc.message==='string'&&doc.message.length<=500&&['plain','paper','grid'].includes(doc.texture)&&Array.isArray(doc.modules)&&doc.modules.length<=24&&doc.modules.every(m=>m&&typeof m.id==='string'&&/^[a-z][a-z0-9_-]{0,63}$/.test(m.id)&&typeof m.title==='string'&&m.title.length<=80&&typeof m.body==='string'&&m.body.length<=12000&&['ui','heading','code'].includes(m.font)&&[13,14,16,18].includes(m.size)&&[1,2].includes(m.columns));}
 function read(owner,id){try{const raw=localStorage.getItem(key(owner,id));if(!raw||raw.length>180000)return null;const d=JSON.parse(raw);return Number.isSafeInteger(d.revision)&&valid(d.document)?d:null;}catch{return null;}}
 function write(owner,id,revision,document,savedImages={}){try{if(!valid(document))return false;const doc={...document,modules:document.modules.map(m=>({...m,image:savedImages[m.image]?m.image:''}))};const raw=JSON.stringify({revision,document:doc,at:Date.now()});if(raw.length>180000)return false;localStorage.setItem(key(owner,id),raw);return true;}catch{return false;}}
 function clear(owner,id){try{localStorage.removeItem(key(owner,id));}catch{}}
 return {read,write,clear};
})();
