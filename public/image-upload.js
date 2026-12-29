/* Resize before transmission; server validation remains authoritative. */
window.AVEDImageUpload=(()=>{
 const types=['image/png','image/jpeg','image/webp'],maxBytes=800000;
 const data=blob=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('图片读取失败。'));reader.readAsDataURL(blob);});
 async function decode(file,avatar=false){
  if(typeof createImageBitmap==='function'){
   try{return await createImageBitmap(file,{imageOrientation:'from-image',...(avatar?{resizeWidth:512,resizeQuality:'high'}:{})});}
   catch{/* Older browsers may not support bitmap resize options; use the image decoder. */}
  }
  return new Promise((resolve,reject)=>{const image=new Image(),url=URL.createObjectURL(file);image.onload=()=>{URL.revokeObjectURL(url);resolve(image);};image.onerror=()=>{URL.revokeObjectURL(url);reject(Error('图片无法读取，请换成 PNG、JPG 或 WEBP 后重试。'));};image.src=url;});
 }
 function cropSquare(image,width,height){
  return new Promise((resolve)=>{
   const dialog=document.createElement('dialog');dialog.className='avatar-crop-dialog';dialog.setAttribute('aria-label','裁切头像');
   dialog.innerHTML='<form method="dialog"><h2>裁切头像</h2><canvas width="320" height="320" aria-label="正方形头像预览"></canvas><label>横向位置<input name="x" type="range" min="0" max="100" value="50"></label><label>纵向位置<input name="y" type="range" min="0" max="100" value="50"></label><label>缩放<input name="zoom" type="range" min="1" max="3" step="0.01" value="1"></label><footer><button value="cancel">取消</button><button value="confirm">确认裁切</button></footer></form>';
   const form=dialog.querySelector('form'),canvas=dialog.querySelector('canvas'),ctx=canvas.getContext('2d');let rect;
   const draw=()=>{const side=Math.min(width,height)/Number(form.elements.zoom.value);rect={x:(width-side)*Number(form.elements.x.value)/100,y:(height-side)*Number(form.elements.y.value)/100,side};ctx.clearRect(0,0,320,320);ctx.drawImage(image,rect.x,rect.y,side,side,0,0,320,320);};
   form.addEventListener('input',draw);dialog.addEventListener('close',()=>{const result=dialog.returnValue==='confirm'?rect:null;dialog.remove();resolve(result);},{once:true});document.body.append(dialog);draw();dialog.showModal();
  });
 }
 async function prepare(file,{kind='image',crop=false}={}){
  if(!file?.size)return null;if(!types.includes(file.type))throw Error('请选择 PNG、JPG 或 WEBP 图片。');if(file.size>20000000)throw Error('请选择 20 MB 以内的原始图片。');
  const image=await decode(file,kind==='avatar');let canvas;
  try{
   const width=image.width||image.naturalWidth,height=image.height||image.naturalHeight;
   if(!width||!height)throw Error('图片尺寸无法读取。');
   const selection=kind==='avatar'&&crop&&width!==height?await cropSquare(image,width,height):null;
   if(kind==='avatar'&&crop&&width!==height&&!selection)throw new DOMException('','AbortError');
  if(kind!=='avatar'&&width*height>(kind==='life'?32000000:16000000))throw Error(kind==='life'?'请将图片缩小至 3200 万像素以内。':'请将图片缩小至 1600 万像素以内。');
   const edge=kind==='avatar'?512:1536;
   // A resized bitmap does not change the original file: avatars must always be encoded.
   const targetBytes=kind==='life'?1400000:maxBytes;
   if(kind!=='avatar'&&(kind==='life'?width<=1600&&height<=24000:Math.max(width,height)<=edge)&&file.size<=targetBytes)return file;
   canvas=document.createElement('canvas');const ctx=canvas.getContext('2d');if(!ctx)throw Error('当前浏览器无法处理图片。');let scale=kind==='life'?Math.min(1,1600/width,24000/height):Math.min(1,edge/(kind==='avatar'?Math.min(width,height):Math.max(width,height)));
   for(let attempt=0;attempt<7;attempt++){
    canvas.width=Math.max(1,Math.round((kind==='avatar'?Math.min(width,height):width)*scale));canvas.height=kind==='avatar'?canvas.width:Math.max(1,Math.round(height*scale));ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';if(kind==='avatar'){const side=selection?.side||Math.min(width,height);ctx.drawImage(image,selection?.x??(width-side)/2,selection?.y??(height-side)/2,side,side,0,0,canvas.width,canvas.height);}else ctx.drawImage(image,0,0,canvas.width,canvas.height);
    const quality=Math.max(.62,.88-attempt*.05),blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));
    if(!blob)throw Error('图片压缩失败，请换一张图片。');if(blob.size<=targetBytes&&types.includes(blob.type))return blob;scale*=.8;
   }
   throw Error('图片仍然过大，请先缩小后重试。');
  }finally{image.close?.();if(canvas){canvas.width=canvas.height=1;}}
 }
 // Preview and save reuse the same compressed avatar without decoding the original twice.
 const avatarCache=new WeakMap();
 function cachedPrepare(file,options={}){
  if(options.kind!=='avatar'||!file)return prepare(file,options);
  if(!avatarCache.has(file)){const task=prepare(file,options).catch(error=>{avatarCache.delete(file);throw error;});avatarCache.set(file,task);}
  return avatarCache.get(file);
 }
 async function read(file,options){const blob=await cachedPrepare(file,options);return blob?data(blob):'';}
 return {prepare:cachedPrepare,read};
})();
