window.AVEDPayrollNotices={create({getUser,api,onReceipt=()=>{}}){
 let owner=null,lastCheck=0,busy=false,dialog=null,dismissed=new Set();
 function close(){const current=dialog;dialog=null;if(current?.open)current.close();current?.remove();}
 function available(){
  const app=document.getElementById('inner-app-view'),bar=document.querySelector('.bar-room');
  return !!getUser()&&!document.hidden&&((app&&!app.classList.contains('hidden'))||(bar&&!bar.hidden))&&!document.querySelector('dialog[open]');
 }
 async function ensure(){
  const id=getUser()?.id||null;
  if(owner!==id){owner=id;lastCheck=0;dismissed=new Set();close();}
  if(busy||!id||!available()||Date.now()-lastCheck<30000)return;
  busy=true;lastCheck=Date.now();
  try{
   const data=await api('/api/player/payroll-notices',{retries:0});
   if(getUser()?.id!==id||!available())return;
   const notice=data.items?.find(item=>Number.isSafeInteger(item.id)&&Number.isSafeInteger(item.amount)&&item.amount>0&&!dismissed.has(item.id));
   if(!notice)return;
   const card=document.createElement('dialog'),sessionDismissed=dismissed;dialog=card;
   card.id='payroll-notice';card.className='payroll-notice-dialog';card.setAttribute('aria-labelledby','payroll-notice-title');card.setAttribute('aria-describedby','payroll-notice-amount');
   const header=document.createElement('header');header.className='payroll-notice-heading';
   const heading=document.createElement('h2');heading.id='payroll-notice-title';heading.textContent='工资已到账';header.append(heading);
   const content=document.createElement('section');content.className='payroll-notice-content';
   const amount=document.createElement('p');amount.id='payroll-notice-amount';amount.className='payroll-notice-amount';
   const label=document.createElement('span');label.textContent='入账';
   const value=document.createElement('strong');value.textContent=notice.amount.toLocaleString('zh-CN');
   const unit=document.createElement('span');unit.textContent='元';amount.append(label,value,unit);content.append(amount);
   const footer=document.createElement('footer');footer.className='payroll-notice-actions';
   const button=document.createElement('button');button.type='button';button.className='community-button';button.textContent='确认收到';footer.append(button);
   card.append(header,content,footer);
   card.addEventListener('close',()=>{sessionDismissed.add(notice.id);if(dialog===card)dialog=null;card.remove();},{once:true});
   button.onclick=async()=>{
    if(button.disabled||getUser()?.id!==id||dialog!==card)return;
    button.disabled=true;card.setAttribute('aria-busy','true');
    try{
     await api('/api/player/payroll-notices/read',{method:'POST',body:{id:notice.id},retries:0});
     sessionDismissed.add(notice.id);
     if(getUser()?.id!==id||dialog!==card)return;
     close();lastCheck=0;onReceipt();
    }catch{/* An unconfirmed receipt remains unread and the same button can retry. */}
    finally{button.disabled=false;card.removeAttribute('aria-busy');}
   };
   document.body.append(card);card.showModal();button.focus?.({preventScroll:true});
  }catch{/* Background reminders retry without interrupting the current page. */}
  finally{busy=false;}
 }
 document.addEventListener('visibilitychange',ensure);
 return {ensure,close};
}};
