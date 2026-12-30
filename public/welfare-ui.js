window.AVEDWelfareUI=function({api,esc,byId,getUser,getProfile,onBalance,onPreferences,showToast}){
 const home=byId('game-panel-home'),area=document.createElement('section');area.className='welfare-dashboard';home.append(area);
 area.innerHTML='<header class="welfare-heading"><div><span class="section-kicker">COMPANY MUTUAL AID / BALANCE REGISTER</span><h3>公司爱心账户</h3></div></header><div id="company-fund-summary" class="finance-grid"></div><div class="fund-donation-slot"></div><div class="balance-rankings"><section><h4>公司财神榜 <small>HIGHEST ASSETS</small></h4><ol id="highest-balances"></ol></section><section><h4>公司破产榜 <small>LOWEST ASSETS</small></h4><ol id="lowest-balances"></ol></section><section><h4>公司爱心榜 <small>LIFETIME DONATIONS</small></h4><ol id="company-donation-ranking"></ol></section></div>';
 let overview=null,request=0,prefUser=null,balanceRevision=0;const money=n=>'¤ '+Number(n).toLocaleString(),donationForms=new Map();
 const renderedRanks=new Map();
 const fundPanel=document.createElement('section');fundPanel.className='company-fund-panel';
 for(const child of [...area.children])if(!child.matches('.balance-rankings'))fundPanel.append(child);
 const intrusionEntry=document.createElement('div');intrusionEntry.className='fund-intrusion';fundPanel.querySelector('.welfare-heading').append(intrusionEntry);const intrusionControl=window.AVEDIntrusion?.mount(intrusionEntry);
 const rankingPanel=document.createElement('section');rankingPanel.className='company-ranking-panel';rankingPanel.innerHTML='<header class="welfare-heading"><h3>公司荣誉榜</h3></header>';rankingPanel.append(area.querySelector('.balance-rankings'));area.append(fundPanel,rankingPanel);
 const begging=window.AVEDBeggingUI({api,esc,getUser,onBalance,showToast,host:rankingPanel.querySelector('header'),onChanged:()=>refresh().catch(()=>{})});
 area.addEventListener('click',event=>{const button=event.target.closest('[data-beg-employee]');if(!button)return;const recipient=overview?.highest.find(row=>row.id===Number(button.dataset.begEmployee));if(recipient)void begging.request(recipient);});
 const rankingPanels=[...area.querySelectorAll('.balance-rankings>section')],rankingTabs=document.createElement('div');rankingTabs.className='ranking-tabs';rankingTabs.setAttribute('role','tablist');rankingTabs.setAttribute('aria-label','公司资产榜');
 rankingTabs.innerHTML=['财神榜','破产榜','爱心榜'].map((label,i)=>'<button type="button" role="tab" id="ranking-tab-'+i+'" aria-controls="ranking-panel-'+i+'" data-ranking-tab="'+i+'">'+label+'</button>').join('');
 area.querySelector('.balance-rankings').before(rankingTabs);
 const rankingModes=['wealth','bankrupt','kindness'];
 const rankingEmblems=['<path d="M3 8h4v4h3V5h4v7h3V8h4v11H3zM5 21h14"/>','<path d="M5 3h14v3h3v12h-3v3H5v-3H2V6h3z"/><path class="rank-cut" d="m13 3-3 7h5l-4 11"/>','<path d="M3 5h7v3h4V5h7v3h3v7h-3v3h-4v3h-3v3h-4v-3H7v-3H3v-3H0V8h3z"/>'];
 const rankingHero=document.createElement('div');rankingHero.className='ranking-hero';rankingTabs.after(rankingHero);
 function selectRanking(index){rankingPanel.dataset.ranking=rankingModes[index];rankingHero.innerHTML='<svg viewBox="-1 0 26 26" aria-hidden="true">'+rankingEmblems[index]+'</svg><div><span class="ranking-hero-code">'+['COMPANY HALL OF FAME','BOTTOM OF THE VAULT','COMPANY KINDNESS REGISTER'][index]+'</span><h4>'+['公司财神榜','公司破产榜','公司爱心榜'][index]+'</h4></div>';rankingPanels.forEach((panel,i)=>{panel.id='ranking-panel-'+i;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby','ranking-tab-'+i);panel.hidden=i!==index;const button=rankingTabs.children[i];button.setAttribute('aria-selected',String(i===index));button.tabIndex=i===index?0:-1;});}
 rankingTabs.onclick=e=>{const button=e.target.closest('[data-ranking-tab]');if(button)selectRanking(Number(button.dataset.rankingTab));};
 rankingTabs.onkeydown=e=>{const index=Number(e.target.dataset.rankingTab);if(!Number.isInteger(index))return;const next=e.key==='ArrowRight'?(index+1)%3:e.key==='ArrowLeft'?(index+2)%3:e.key==='Home'?0:e.key==='End'?2:null;if(next!==null){e.preventDefault();selectRanking(next);rankingTabs.children[next].focus();}};
 selectRanking(0);
 const rankingControl=document.createElement('div');rankingControl.className='ranking-preferences';rankingControl.innerHTML="<label>上榜身份 <select aria-label=\"排行榜身份\"><option value=\"anonymous\">内网 ID</option><option value=\"real\">实名</option></select></label>";rankingTabs.before(rankingControl);
 rankingControl.querySelector('select').onchange=async e=>{const select=e.target,old=getProfile().rankingIdentity||'anonymous';select.disabled=true;try{const d=await api('/api/player/preferences',{method:'PUT',body:{rankingIdentity:select.value}});onPreferences(d);await refresh();}catch(err){select.value=old;showToast(err.message);}finally{select.disabled=false;}};
 function confirmPayment(message,title='确认捐款'){return new Promise(resolve=>{const d=document.createElement('dialog');d.className='welfare-confirm';d.innerHTML='<header></header><p></p><div><button type="button" data-cancel>取消</button><button type="button" data-confirm></button></div>';d.querySelector('header').textContent=d.querySelector('[data-confirm]').textContent=title;d.querySelector('p').textContent=message;area.append(d);let accepted=false;d.querySelector('[data-cancel]').onclick=()=>d.close();d.querySelector('[data-confirm]').onclick=()=>{accepted=true;d.close();};d.onclose=()=>{d.remove();resolve(accepted);};d.showModal();d.querySelector('[data-cancel]').focus();});}
 const transfer=document.createElement('dialog');transfer.className='welfare-transfer-dialog';transfer.setAttribute('aria-labelledby','welfare-transfer-title');transfer.innerHTML='<header><h3 id="welfare-transfer-title">一对一捐赠</h3><button type="button" data-transfer-close aria-label="关闭捐赠窗口">×</button></header><form><div data-transfer-entry><p>捐赠给 <strong data-transfer-name></strong></p><label>捐赠金额<input name="amount" type="number" min="1" step="1" required inputmode="numeric"></label><button type="submit">下一步</button></div><div data-transfer-review hidden><p data-transfer-copy></p><div class="transfer-actions"><button type="button" data-transfer-back>返回修改</button><button type="button" data-transfer-confirm>确认捐赠</button></div></div><p role="status" data-transfer-status></p></form>';area.append(transfer);
 let recipient=null,transferAmount=0,transferKey='',transferBusy=false;
 transfer.querySelector('[data-transfer-close]').onclick=()=>{if(!transferBusy)transfer.close();};transfer.addEventListener('cancel',e=>{if(transferBusy)e.preventDefault();});
 function review(value){transfer.querySelector('[data-transfer-entry]').hidden=value;transfer.querySelector('[data-transfer-review]').hidden=!value;}
 area.addEventListener('click',e=>{const button=e.target.closest('[data-donate-employee]');if(!button)return;recipient=overview?.lowest.find(x=>x.id===Number(button.dataset.donateEmployee));if(!recipient||recipient.id===Number(getUser()?.id))return;transfer.querySelector('form').reset();transfer.querySelector('[data-transfer-name]').textContent=recipient.name;transfer.querySelector('[data-transfer-status]').textContent='';transferAmount=0;transferKey='';review(false);transfer.showModal();transfer.querySelector('input').focus();});
 transfer.querySelector('form').onsubmit=e=>{e.preventDefault();if(transferBusy)return;const amount=Number(e.target.elements.amount.value);if(!Number.isSafeInteger(amount)||amount<1)return;if(amount>(getUser()?.balance||0)){transfer.querySelector('[data-transfer-status]').textContent='可用余额不足。';return;}if(amount!==transferAmount||!transferKey)transferKey=crypto.randomUUID();transferAmount=amount;transfer.querySelector('[data-transfer-copy]').textContent='确认从本人账户扣除 '+money(amount)+'，捐赠给 '+recipient.name+'？';transfer.querySelector('[data-transfer-status]').textContent='';review(true);transfer.querySelector('[data-transfer-back]').focus();};
 transfer.querySelector('[data-transfer-back]').onclick=()=>{if(!transferBusy)review(false);};
 transfer.querySelector('[data-transfer-confirm]').onclick=async e=>{if(transferBusy)return;transferBusy=true;e.target.disabled=true;try{const d=await api('/api/player/donate/employee',{method:'POST',body:{recipientId:recipient.id,amount:transferAmount,requestId:transferKey}});onBalance(d.personal.balance);draw(d);transfer.close();showToast('已向'+recipient.name+'捐赠 '+money(transferAmount)+'。');transferKey='';}catch(err){transfer.querySelector('[data-transfer-status]').textContent=err.message;}finally{transferBusy=false;e.target.disabled=false;}};

 function stat(label,value,note=''){const content='<span>'+label+'</span><strong>'+esc(value)+'</strong>'+(note?'<small class="finance-stat-note">'+esc(note)+'</small>':'');return '<article>'+ (label==='清算债务支出'?'<button type="button" class="debt-history-entry" aria-haspopup="dialog">'+content+'</button>':content)+'</article>';}
 const debtHistory=document.createElement('dialog');debtHistory.className='welfare-transfer-dialog debt-history-dialog';debtHistory.setAttribute('aria-labelledby','debt-history-title');debtHistory.innerHTML='<header><h3 id="debt-history-title">破产清算名单</h3><button type="button" data-debt-close aria-label="关闭窗口">×</button></header><ol data-debt-records></ol><button type="button" data-debt-more hidden>更多记录</button>';area.append(debtHistory);
 let debtOffset=0,debtBusy=false,debtRequest=0;
 async function loadDebtHistory(reset=false){
  if(debtBusy&&!reset)return;
  const serial=++debtRequest,owner=getUser()?.id;debtBusy=true;
  const more=debtHistory.querySelector('[data-debt-more]');more.disabled=true;
  if(reset){debtOffset=0;debtHistory.querySelector('[data-debt-records]').replaceChildren();more.hidden=true;}
  try{
   const d=await api('/api/player/debt/history?offset='+debtOffset);
   if(serial!==debtRequest||owner!==getUser()?.id)return;
   const list=debtHistory.querySelector('[data-debt-records]');
   list.insertAdjacentHTML('beforeend',d.items.map(x=>'<li><strong>'+esc(x.name)+'</strong><span>'+esc(money(x.amount))+'</span><small>'+AVEDTime.markup(x.createdAt,'relative-clock')+'</small></li>').join('')||(!debtOffset?'<li>暂无清算记录。</li>':''));
   debtOffset=d.next;more.hidden=d.next===null;
  }catch(err){if(serial===debtRequest&&owner===getUser()?.id){showToast(err.message);if(reset)debtHistory.close();}}
  finally{if(serial===debtRequest){debtBusy=false;more.disabled=false;}}
 }
 debtHistory.querySelector('[data-debt-close]').onclick=()=>debtHistory.close();
 debtHistory.querySelector('[data-debt-more]').onclick=()=>loadDebtHistory();
 byId('company-fund-summary').addEventListener('click',e=>{if(!e.target.closest('.debt-history-entry'))return;debtHistory.showModal();void loadDebtHistory(true);});
 function syncBalance(){balanceRevision++;for(const [form,paint] of donationForms){if(!form.isConnected)donationForms.delete(form);else paint();}}
 async function actionBalance(){const owner=getUser()?.id,d=await api('/api/player/finance');if(getUser()?.id!==owner)throw Error('账户已切换，请重试。');onBalance(d.balance);syncBalance();return d.balance;}
 function donationForm(target){
  const form=document.createElement('form');form.className='donation-form';
  form.innerHTML='<h4>向爱心账户捐款</h4><div class="donation-entry-row"><input name="amount" type="number" min="1" step="1" required inputmode="numeric" placeholder="金额" aria-label="自定义捐款金额"><button type="submit" class="community-button">捐款</button></div><div class="donation-presets"><button type="button" data-trim="100">捐出百位以下尾数</button><button type="button" data-trim="1000">捐出千位以下尾数</button></div><div class="donation-debt" hidden><span data-debt-amount></span><button type="button" class="community-button" data-transfer-debt>捐出负债</button></div><p class="donation-status" role="status"></p>';
  target.append(form);let key='',lastAmount=0,busy=false,debtKey='',lastDebt=0,paintedBalance=null;
  const status=form.querySelector('.donation-status'),input=form.elements.amount;
  function paint(){
   const balance=Number(getUser()?.balance||0),debt=balance<0;
   if(paintedBalance!==null&&paintedBalance!==balance&&!busy)status.textContent='';paintedBalance=balance;
   form.dataset.mode=debt?'debt':'donation';form.querySelector('h4').textContent=debt?'把账单交给公司':'向爱心账户捐款';
   form.querySelector('.donation-entry-row').hidden=form.querySelector('.donation-presets').hidden=debt;form.querySelector('.donation-debt').hidden=!debt;
   form.querySelector('[data-debt-amount]').textContent=debt?'当前负债 '+money(-balance):'';
   input.disabled=busy||balance<=0;input.max=String(Math.max(0,balance));
   form.querySelector('[type=submit]').disabled=busy||balance<=0;
   form.querySelectorAll('[data-trim]').forEach(b=>b.disabled=busy||balance<=0);
   form.querySelector('[data-transfer-debt]').disabled=busy||!debt;
  }
  donationForms.set(form,paint);paint();
  form.querySelectorAll('[data-trim]').forEach(b=>b.onclick=async()=>{
   if(busy)return;busy=true;paint();
   try{const balance=await actionBalance(),amount=Math.max(0,balance)%Number(b.dataset.trim);input.value=amount||'';status.textContent=balance<0?'负债可以交给公司承担。':amount?'':'当前余额没有可捐尾数。';}
   catch(err){status.textContent=err.message;}finally{busy=false;paint();}
  });
  form.onsubmit=async e=>{
   e.preventDefault();if(busy)return;const amount=Number(input.value);
   if(!Number.isSafeInteger(amount)||amount<1){status.textContent='请输入正整数捐款金额。';return;}
   busy=true;paint();
   try{
    const balance=await actionBalance();if(balance<amount){status.textContent=balance<0?'负债可以交给公司承担。':'可用余额不足。';return;}
    if(!await confirmPayment('确认向公司爱心账户捐出 '+money(amount)+'？'))return;
    if(amount!==lastAmount||!key){key=crypto.randomUUID();lastAmount=amount;}
    const d=await api('/api/player/donate',{method:'POST',body:{amount,requestId:key}});key='';onBalance(d.personal.balance);draw(d);form.reset();status.textContent='已捐款 '+money(amount)+'。';await refreshProfile();
   }catch(err){status.textContent=err.message;}finally{busy=false;paint();}
  };
  form.querySelector('[data-transfer-debt]').onclick=async()=>{
   if(busy)return;busy=true;paint();
   try{
    const balance=await actionBalance();if(balance>=0){debtKey='';status.textContent='当前没有需要转交的负债。';return;}
    const debt=-balance;if(!await confirmPayment('将 '+money(debt)+' 的负债交给公司爱心账户承担，你的余额归零。','确认转交负债'))return;
    if(debt!==lastDebt||!debtKey){debtKey=crypto.randomUUID();lastDebt=debt;}
    const d=await api('/api/player/debt/transfer',{method:'POST',body:{expectedDebt:debt,requestId:debtKey}});debtKey='';onBalance(d.personal.balance);draw(d);form.reset();
    status.textContent=d.personal.balance<0?'上一笔已处理，当前仍有负债。':'账单已交给公司，负债已清零。';await refreshProfile();
   }catch(err){status.textContent=err.message;if(err.code==='BALANCE_CHANGED')await actionBalance().catch(()=>{});}
   finally{busy=false;paint();}
  };
 }
 donationForm(area.querySelector('.fund-donation-slot'));
 function draw(d){overview=d;syncBalance();intrusionControl?.refresh();const rankingSelect=rankingControl.querySelector('select'),contained=getUser()?.identityKind==='player_containment';rankingSelect.querySelector('[value=real]').disabled=contained;rankingSelect.disabled=contained;rankingSelect.value=contained?'anonymous':d.personal.rankingIdentity||'anonymous';rankingSelect.title=contained?'收容物仅使用内网 ID 上榜':'';const f=d.fund;byId('company-fund-summary').innerHTML=stat('爱心账户余额',money(f.balance))+stat('员工累计捐款',money(f.donated))+stat('累计低保支出',money(f.reliefAmount),'累计 '+Number(f.reliefCount||0).toLocaleString()+' 次')+stat('清算债务支出',money(f.debtReliefAmount||0),'累计 '+Number(f.debtReliefCount||0).toLocaleString()+' 次')+stat('股市交易费',money(f.stockFees||0),Number(f.stockFeeTrades||0).toLocaleString()+' 笔交易费')+stat('小游戏税费',money(Math.max(0,(f.totalTaxes||0)-(f.stockFees||0))),Number(Math.max(0,(f.taxPayments||0)-(f.stockFeeTrades||0))).toLocaleString()+' 笔税费');

  for(const [key,id,mode] of [['highest','highest-balances','wealth'],['lowest','lowest-balances','bankrupt'],['donors','company-donation-ranking','kindness']]){
   const rows=(d[key]||[]).slice(0,10),signature=JSON.stringify([getUser()?.id,rows]),list=byId(id);
   if(renderedRanks.get(id)===signature)continue;
   list.innerHTML=rows.map((x,i)=>{
   const place=i+1,top=place<=3,name=(x.isContainment?'<span class="containment-ranking-alias" data-containment-rank-name data-alias="'+esc(x.name)+'">'+esc(x.name)+'</span>':esc(x.name))+(x.identityMode==='real'?'<small>实名</small>':''),amount='<strong class="rank-amount '+(key!=='donors'&&(x.totalAssets??x.balance)<0?'loss':'')+'">'+money(key==='donors'?x.donated:(x.totalAssets??x.balance))+'</strong>',donate=key==='lowest'&&x.id!==Number(getUser()?.id)?'<button type="button" class="rank-donate" data-donate-employee="'+x.id+'">捐赠</button>':key==='highest'&&x.canReceiveBegging&&x.id!==Number(getUser()?.id)?'<button type="button" class="rank-donate" data-beg-employee="'+x.id+'"'+(x.hasBegged?' disabled':'')+'>'+(x.hasBegged?'已乞讨':'乞讨')+'</button>':'';
   const title=place===1?({wealth:'财神之座',bankrupt:'负债之躯',kindness:'公司活菩萨'})[mode]:mode==='bankrupt'?(place===2?'两袖清风':'最后一枚'):place===2?'第二席':'第三席';
   return '<li class="'+(top?'rank-top rank-top-'+place+' ':'rank-standard ')+(x.id===Number(getUser()?.id)?'ranking-self':'')+'">'+(top?'<div class="rank-scene" aria-hidden="true">'+(window.AVEDRankingArt?.render(mode,place)||'')+'<span class="rank-podium-number">'+String(place).padStart(2,'0')+'</span></div><div class="rank-copy"><span class="rank-seat-label">'+title+'</span><span class="rank-person" data-contamination-exempt data-type-ignore>'+name+'</span>'+amount+'</div>':'<span class="rank-number">'+String(place).padStart(2,'0')+'</span><span class="rank-person" data-contamination-exempt data-type-ignore>'+name+'</span>'+amount)+donate+'</li>';
  }).join('')||'<li>暂无在册人员。</li>';
   renderedRanks.set(id,signature);
  }
 }
 async function refresh(){if(!getUser())return;void begging.refresh();const serial=++request,owner=getUser().id,revision=balanceRevision;const d=await api('/api/player/welfare');if(serial!==request||owner!==getUser()?.id)return;if(revision===balanceRevision)onBalance(d.personal.balance);draw(d);if(prefUser!==getUser().id){prefUser=getUser().id;configurePreferences();}}
 function configurePreferences(){document.querySelectorAll('select[name=identityMode]').forEach(select=>{if(select.closest('#speech-edit-dialog'))return;select.value='anonymous';const toggle=select.closest('form')?.querySelector('[data-forum-real]');if(toggle)toggle.checked=false;});}
 function profile(){const container=byId('view-profile');if(!container)return;container.querySelector('#personal-finance')?.remove();const section=document.createElement('section');section.id='personal-finance';section.className='personal-finance';section.innerHTML='<header><span class="section-kicker">PERSONAL LEDGER / IDENTITY</span><h3>个人账目与公开身份</h3></header><div id="personal-finance-summary" class="finance-grid"></div><form id="profile-identity-form" class="community-form"><label>排行榜公开身份<select name="rankingIdentity"><option value="anonymous">使用内网 ID</option><option value="real">使用员工实名</option></select></label><label>论坛默认发言身份<select name="forumIdentity"><option value="anonymous">匿名发言</option><option value="real">实名发言</option></select></label><button class="community-button">保存身份选择</button><p role="status"></p></form><div class="profile-donation-slot"></div><details id="personal-ledger-drawer"><summary>最近收支流水</summary><div id="personal-ledger"></div><button id="personal-ledger-more" type="button" hidden>更多记录</button></details>';container.append(section);donationForm(section.querySelector('.profile-donation-slot'));const f=byId('profile-identity-form'),p=getProfile();f.elements.rankingIdentity.value=getUser()?.identityKind==='player_containment'?'anonymous':p.rankingIdentity||'anonymous';if(getUser()?.identityKind==='player_containment'){f.elements.rankingIdentity.querySelector('[value=real]').disabled=true;f.elements.rankingIdentity.disabled=true;}f.elements.forumIdentity.value=p.forumIdentity||'anonymous';f.onsubmit=async e=>{e.preventDefault();const button=f.querySelector('button');button.disabled=true;try{const d=await api('/api/player/preferences',{method:'PUT',body:Object.fromEntries(new FormData(f))});onPreferences(d);configurePreferences();f.querySelector('[role=status]').textContent='已保存。';await refresh();}catch(err){f.querySelector('[role=status]').textContent=err.message;}finally{button.disabled=false;}};bindLedger(section);refreshProfile().catch(err=>showToast(err.message));}
 async function refreshProfile(){const box=byId('personal-finance');if(!box||byId('view-profile').classList.contains('hidden'))return;const data=await api('/api/player/finance');if(!box.isConnected)return;box.querySelector('#personal-finance-summary').innerHTML=stat('当前余额',money(data.balance))+stat('个人累计捐款',money(data.donated))+stat('低保领取次数',data.relief.count+' 次')+stat('低保累计金额',money(data.relief.amount))+stat('签到累计金额',money(data.checkins.amount));}
 function bindLedger(section){let loaded=false,busy=false,cursor=null;const drawer=section.querySelector('#personal-ledger-drawer'),more=section.querySelector('#personal-ledger-more');async function load(){if(busy)return;busy=true;more.disabled=true;try{const d=await api('/api/player/ledger'+(cursor?'?before='+cursor:''));if(!section.isConnected)return;const box=section.querySelector('#personal-ledger');if(!loaded)box.replaceChildren();box.insertAdjacentHTML('beforeend',d.items.map(x=>'<article><span>'+esc(x.reason)+'</span><strong class="'+(x.delta<0?'loss':'')+'">'+(x.delta>0?'+':'')+money(x.delta)+'</strong><small>'+AVEDTime.markup(x.createdAt)+'</small></article>').join('')||'<p>暂无收支记录。</p>');loaded=true;cursor=d.next;more.hidden=!cursor;}catch(err){showToast(err.message);}finally{busy=false;more.disabled=false;}}drawer.addEventListener('toggle',()=>{if(drawer.open&&!loaded)load();});more.onclick=load;}

 setInterval(()=>{if(!getUser()||document.hidden)return;if(!byId('view-casino').classList.contains('hidden')&&!home.classList.contains('hidden'))refresh().catch(()=>{});else if(!byId('view-profile').classList.contains('hidden'))refreshProfile().catch(()=>{});},30000);
 return {refresh,profile,configurePreferences,syncBalance};
};
