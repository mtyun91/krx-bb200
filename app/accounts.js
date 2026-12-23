/* 증권사 계좌 — 나무증권(주문)과 더 연결한 증권사(조회만)를 나눠 보여주고, 계좌 이름을 붙임.
   여기서는 주문하지 않음. 계좌번호는 끝 4자리만 오고, 붙인 이름과 잔고는 AI와 노션으로 보내지 않음 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanAccounts=api;})(globalThis,function(){
'use strict';
const KEY='partisan.accounts',HOME='namu',text=v=>String(v??'').replace(/[\u0000-\u001f]+/g,' ').trim().slice(0,20);
function clean(d){const o={};if(d&&typeof d==='object'&&!Array.isArray(d))for(const [k,v] of Object.entries(d).slice(0,50))if(/^[a-z]{2,12}(-\d{4})?$/.test(k)&&typeof v==='string'&&text(v))o[k]=text(v);return o;}
/* h: {esc, money, notify, request, connected(), account(), changed()} */
function create(h){
 const $=id=>document.getElementById(id),esc=h.esc,cls=v=>v>0?'up':v<0?'down':'',won=v=>h.money(v)+'원',usd=v=>'$'+(+v||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}),cash=(v,c)=>c==='USD'?usd(v):won(v),both=(a,b)=>won(a)+(b?' · '+usd(b):'');
 const load=()=>{try{return clean(JSON.parse(localStorage.getItem(KEY)||'{}'));}catch(_){return {};}};
 let names=load(),links=[],seen={},cur='',at=0,busy=false,error='';
 const nameOf=(id,base)=>names[id]||base,title=()=>nameOf(HOME,'나무증권');
 function all(){const a=h.account(),s=a.status,b=a.balance;return [{id:HOME,broker:'나무증권',tail:String(s?.acct||'').match(/\d{4}$/)?.[0]||'',trade:true,error:s&&!s.available?'연결되지 않음':'',b:b&&{total:b.total,pnl:b.pnl,orderable:b.orderable}},...links.map(x=>({...x,trade:false,error:x.error||seen[x.id]?.error||'',b:seen[x.id]?.balance}))];}
 function paint(){if($('clientsPage').hidden)return;
  $('brokerList').innerHTML=all().map(x=>`<div class="broker-row ${x.id===cur?'active':''}" data-acct="${esc(x.id)}"><input data-acct-name maxlength="20" value="${esc(nameOf(x.id,x.broker))}" aria-label="${esc(x.broker)} 계좌 이름" autocomplete="off"><span>${esc(x.broker)}${x.tail?' 끝 '+esc(x.tail):''}<small>${x.trade?'조회 · 주문':'조회만'}</small></span>${x.b?`<span>주식 평가<b>${both(x.b.total,x.b.totalUsd)}</b></span><span>평가손익<b class="${cls(x.b.pnl)}">${both(x.b.pnl,x.b.pnlUsd)}</b></span><span>주문가능<b>${both(x.b.orderable,x.b.orderableUsd)}</b></span>`:`<span class="wide">${esc(x.error||(busy?'불러오는 중':'잔고를 아직 받지 못했습니다'))}</span>`}${x.trade||!x.b?'<i></i>':`<button type="button" class="button" data-acct-open>${x.id===cur?'접기':'보유 종목'}</button>`}</div>`).join('');
  $('brokerNote').textContent=error||(links.length?'':'다른 증권사는 PC에서 윈도우_증권사_연결.bat 으로 연결합니다.');
  const v=seen[cur],el=$('brokerView');el.hidden=!v?.balance;if(el.hidden)return;
  el.innerHTML=`<table class="dept-table"><thead><tr><th>종목</th><th>수량</th><th>평균가</th><th>현재가</th><th>평가금액</th><th>평가손익</th><th>수익률</th></tr></thead><tbody>${v.balance.holdings.map(q=>`<tr><td><b>${esc(q.name)}</b> ${esc(q.code)}</td><td>${(+q.qty).toLocaleString('ko-KR',{maximumFractionDigits:6})}</td><td>${cash(q.avg,q.currency)}</td><td>${cash(q.price,q.currency)}</td><td>${cash(q.eval,q.currency)}</td><td class="${cls(q.pnl)}">${cash(q.pnl,q.currency)}</td><td class="${cls(q.rate)}">${(+q.rate).toFixed(2)}%</td></tr>`).join('')||'<tr><td colspan="7">보유 종목이 없습니다.</td></tr>'}</tbody></table>${v.orders.length?`<h3>미체결 주문</h3><table class="dept-table"><thead><tr><th>주문한 때</th><th>종목</th><th>구분</th><th>주문가</th><th>주문 / 체결</th></tr></thead><tbody>${v.orders.map(o=>`<tr><td>${esc(o.at)}</td><td>${esc(o.code)}</td><td>${esc(o.side)}</td><td>${o.price?cash(o.price,o.currency):'시장가'}</td><td>${(+o.qty).toLocaleString('ko-KR',{maximumFractionDigits:6})} / ${(+o.filled).toLocaleString('ko-KR',{maximumFractionDigits:6})}</td></tr>`).join('')}</tbody></table>`:''}`;}
 // 이름을 고치는 중에는 다시 그리지 않음
 const repaint=()=>{if(!document.activeElement?.matches?.('[data-acct-name]'))paint();};
 async function refresh(force){if(busy||!h.connected()||!force&&Date.now()-at<60000)return;busy=true;at=Date.now();repaint();
  try{const r=await h.request('/broker/list',{});links=(Array.isArray(r.items)?r.items:[]).filter(x=>/^[a-z]{2,12}(-\d{4})?$/.test(x?.id||'')&&x.id!==HOME);error='';
   for(const x of links){if(x.error)continue;try{seen[x.id]=await h.request('/broker/view',{id:x.id});}catch(e){seen[x.id]={error:e.message};}repaint();}
  }catch(e){error=e.message;}finally{busy=false;repaint();}}
 $('brokerList').addEventListener('change',e=>{const id=e.target.closest('[data-acct]')?.dataset.acct;if(!id||!e.target.matches('[data-acct-name]'))return;const v=text(e.target.value),base=all().find(x=>x.id===id)?.broker;if(v&&v!==base)names[id]=v;else delete names[id];
  try{localStorage.setItem(KEY,JSON.stringify(names));}catch(_){h.notify('저장 공간이 부족합니다',true);}e.target.value=nameOf(id,base);h.changed();});
 $('brokerList').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&e.target.matches('[data-acct-name]'))e.target.blur();});
 $('brokerList').addEventListener('click',e=>{const id=e.target.closest('[data-acct-open]')&&e.target.closest('[data-acct]').dataset.acct;if(id){cur=cur===id?'':id;paint();}});
 $('brokerReload').addEventListener('click',()=>refresh(true));
 return {paint(){repaint();refresh();},title,reload(){names=load();repaint();h.changed();}};
}
return {KEY,clean,create};
});
