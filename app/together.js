/* 여러 계좌 주문 — 계좌마다 가진 돈이 달라도 같은 비율로 들어가고 나옴. 매수는 그 계좌 순자산의 몇 %, 매도는 그 계좌가 가진 수량의 몇 %.
   대표 본인 계좌에만 주문을 보냄. 고객 계좌는 수량만 셈해 보여줌. 주문은 app/terminal.js의 단추를 누를 때만 나가고, 응답을 모르면 그 계좌만 잠금 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanTogether=api;})(globalThis,function(){
'use strict';
const KEY='partisan.together',n=v=>Number.isFinite(+v)&&+v>0?+v:0;
/* 한 계좌의 수량. net 순자산, cash 주문 가능 금액, price 살 값, est 최대로 들 수 있는 값(시장가는 상한가), held 가진 수량, worth 그 종목 평가액, max 한 종목 최대 비중 % */
function share(q){const pct=Math.min(100,n(q.pct)),px=n(q.price);if(q.side==='SELL'){const h=Math.floor(n(q.held));return {qty:Math.floor(h*pct/100),why:!h?'보유 없음':h*pct/100<1?`${h}주의 ${pct}%는 1주가 안 됨`:''};}
 if(!px||!n(q.net))return {qty:0,why:q.net==null?'순자산을 모름':'가격 확인'};let qty=Math.floor(n(q.net)*pct/100/px),why='';
 const room=n(q.max)?Math.max(0,Math.floor((n(q.net)*Math.min(100,n(q.max))/100-n(q.worth))/px)):Infinity,can=q.cap!=null?Math.floor(n(q.cap)):Math.floor(n(q.cash)/((n(q.est)||px)*1.001));
 if(room<qty){qty=room;why=`한 종목 최대 ${q.max}%까지`;}if(can<qty){qty=can;why='주문 가능 금액까지';}return {qty,why};}
/* h: {esc, money, notify, request, identity(), rows(): 계좌들, home(): 나무 계좌의 {cash,cap,held}, order(): {code,side,type,price,ref,credit,loanDate}, refresh(), changed()} */
function create(h){
 const $=id=>document.getElementById(id),esc=h.esc,money=h.money;let set={on:null,pct:10,off:[]},typed={},last='',html='',solo=null;
 try{const d=JSON.parse(localStorage.getItem(KEY)||'{}');set={on:typeof d.on==='boolean'?d.on:null,pct:n(d.pct)&&d.pct<=100?+d.pct:10,off:Array.isArray(d.off)?d.off.filter(x=>typeof x==='string').slice(0,50):[]};}catch(_){}
 const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(set));}catch(_){}},lock=id=>`partisan.execution.pending:${h.identity()}:${id}`,stuck=id=>!!localStorage.getItem(lock(id));
 const linked=()=>h.rows().filter(x=>!x.trade&&x.tail),on=()=>!!solo||(set.on??linked().some(x=>x.can))&&linked().length>0,mode=()=>solo||set;
 function plan(){const p=h.order(),key=[p.code,p.side,p.credit].join();if(key!==last){last=key;typed={};if(solo&&(solo.code!==p.code||p.side!==solo.side))solo=null;}
  return h.rows().filter(x=>x.tail||x.trade).map(x=>{const b=x.b,q=(b?.holdings||[]).filter(q=>q.code===p.code),mine=x.trade?h.home():null,open=(x.orders||[]).filter(o=>o.code===p.code&&o.side==='매도').reduce((a,o)=>a+(+o.qty||0)-(+o.filled||0),0),px=p.type==='MKT'?p.ref:p.price;
   const s=b?share({side:p.side,pct:mode().pct,net:x.s.net,price:px,est:p.type==='MKT'?px*1.3:px,cash:mine?mine.cash:b.orderable,cap:mine?.cap,held:mine?mine.held:q.reduce((a,q)=>a+(+q.qty||0),0)-open,worth:q.reduce((a,q)=>a+(+q.eval||0),0),max:x.max}):{qty:0,why:x.error||'잔고를 받는 중'};
   const can=!!(x.trade||x.can),lockd=!x.trade&&stuck(x.id),t=typed[x.id];return {id:x.id,label:x.label,trade:x.trade,can,claim:!can&&x.claim===true,stuck:lockd,auto:s.qty,why:s.why,qty:t!=null?t:s.qty,sum:(t!=null?t:s.qty)*(px||0),pick:can&&!lockd&&!!b&&!mode().off.includes(x.id)};});}
 const jobs=()=>plan().filter(x=>x.pick&&x.qty>0);
 function label(){const p=h.order(),j=jobs(),sum=j.reduce((a,x)=>a+x.qty,0);return `${j.length}개 계좌 ${p.credit?'신용':'현금'} ${p.side==='SELL'?(p.credit?'상환 매도':'매도'):'매수'} 모두 ${money(sum)}주${p.type==='MKT'?' 시장가':p.price>0?' '+money(p.price)+'원':''}`;}
 function paint(mod){const has=linked().length>0;$('groupRow').hidden=!has||mod;const live=on()&&!mod;$('groupBox').hidden=!live;for(const id of ['qtyRow','orderCapacity'])$(id).hidden=live;$('orderQty').required=!live;
  document.querySelectorAll('#groupPick .pick').forEach(b=>b.classList.toggle('active',!!b.dataset.group===on()));if(!live)return false;
  const p=h.order(),rows=plan(),sell=p.side==='SELL';if(document.activeElement!==$('groupPct'))$('groupPct').value=mode().pct;$('groupBase').textContent=sell?'보유 수량의':'순자산의';
  const out=rows.map(x=>`<div class="group-line ${x.can?'':'only'}" data-group-id="${esc(x.id)}">${x.can?`<input type="checkbox" data-group-pick aria-label="${esc(x.label)} 주문에 넣기" ${x.pick?'checked':''} ${x.stuck?'disabled':''}>`:'<i></i>'}<span><b>${esc(x.label)}</b><small>${x.stuck?'응답 미확인':x.can?p.credit&&!x.trade?'현금만':esc(x.why):'조회만'+(x.claim&&x.qty?` · ${money(x.qty)}주`:'')+(x.why?' · '+esc(x.why):'')}</small></span>${x.stuck?`<button type="button" class="button small" data-group-free>확인했음</button>`:x.can?`<input type="number" min="0" step="1" data-group-qty value="${x.qty}" aria-label="${esc(x.label)} 수량">`:x.claim?`<button type="button" class="button small" data-group-mine title="본인 명의 계좌일 때만 누르세요. 이 계좌로도 현금 주문이 나갑니다">내 명의</button>`:`<b>${money(x.qty)}주</b>`}<em>${x.sum?money(Math.round(x.sum))+'원':'—'}</em></div>`).join('');
  const el=$('groupRows');const typing=el.contains(document.activeElement)&&document.activeElement.type==='number';if(out!==html&&!typing){html=out;el.innerHTML=out;}else if(typing)rows.forEach(x=>{const e=el.querySelector(`[data-group-id="${x.id}"] em`);if(e)e.textContent=x.sum?money(Math.round(x.sum))+'원':'—';});
  $('orderAmount').textContent=money(Math.round(jobs().reduce((a,x)=>a+x.sum,0)))+'원';return true;}
 // 더 연결한 계좌 하나에 보냄. 보내기 전에 그 계좌를 잠그고, 접수나 거절이 분명할 때만 풂
 async function place(job,p,at){const k=lock(job.id);if(stuck(job.id))return `${job.label} 응답 미확인 주문을 먼저 확인하세요`;if(p.credit)p={...p,credit:'',loanDate:''};
  localStorage.setItem(k,JSON.stringify({at,code:p.code,side:p.side,qty:job.qty}));try{const r=await h.request('/broker/order',{id:job.id,code:p.code,side:p.side,type:p.type,price:p.price,ref:p.ref,qty:job.qty,cid:crypto.randomUUID()});if(!r.ok||!r.orderNo)throw Error('접수 확인을 받지 못함');localStorage.removeItem(k);return `${job.label} ${money(job.qty)}주 접수`;}
  catch(e){if(e.rejected)localStorage.removeItem(k);return `${job.label} ${e.rejected?'거절 · ':'응답 미확인 · '}${e.message}`;}}
 const say=()=>{keep();h.changed();};
 $('groupPick').addEventListener('click',e=>{const b=e.target.closest('[data-group]');if(!b)return;solo=null;set.on=!!b.dataset.group;typed={};if(set.on)h.refresh();say();});
 $('groupPct').addEventListener('input',e=>{const v=+e.target.value;if(v>0&&v<=100){mode().pct=v;typed={};say();}});
 $('groupRows').addEventListener('change',e=>{const id=e.target.closest('[data-group-id]')?.dataset.groupId;if(!id)return;if(e.target.matches('[data-group-pick]')){const m=mode();m.off=e.target.checked?m.off.filter(x=>x!==id):[...m.off,id];html='';e.target.blur();say();}});
 $('groupRows').addEventListener('input',e=>{if(!e.target.matches('[data-group-qty]'))return;typed[e.target.closest('[data-group-id]').dataset.groupId]=Math.max(0,Math.floor(+e.target.value||0));h.changed();});
 $('groupRows').addEventListener('click',e=>{const own=e.target.closest('[data-group-mine]');if(own){own.disabled=true;h.claim(own.closest('[data-group-id]').dataset.groupId).then(()=>{html='';h.changed();});return;}if(!e.target.closest('[data-group-free]'))return;const id=e.target.closest('[data-group-id]').dataset.groupId;localStorage.removeItem(lock(id));html='';h.refresh(true);h.notify('증권사 앱에서 그 주문을 확인한 것으로 보고 잠금을 풀었습니다.');h.changed();});
 return {on,paint,label,jobs,place,pct(v){mode().pct=v;typed={};say();},turn(v){solo=null;set.on=v;say();},
 only(id,code,side='SELL'){solo={code,side,pct:side==='SELL'?100:set.pct,off:h.rows().map(x=>x.id).filter(x=>x!==id)};typed={};html='';h.changed();},clear(){typed={};html='';}};
}
return {KEY,share,create};
});
