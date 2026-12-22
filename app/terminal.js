/* 주문 · 잔고 (나무증권 실계좌). 현금·신용 주문, 호가, 정정·취소. 자동으로 주문을 허용하거나 보내지 않는다. */
(function(root){'use strict';
root.PartisanTerminal=function(h){
 const $=id=>document.getElementById(id),esc=h.escape,money=h.money;
 let status=null,balance=null,orders=[],updated='',draft=null,readyAt=0,busy=false,refreshing=null,epoch=0,locked=false;
 let orderNote='',side='BUY',modOrder=null,capacity=null,capKey='',capTimer=0,book=null,bookTimer=0,bookBusy=false;
 const pendingKey=()=>`partisan.execution.pending:${h.identity()}:${status?.env||''}:${status?.acct||''}`;
 const notice=text=>$('brokerNotice').textContent=text;
 const day=t=>t&&t.length>=8?`${t.slice(0,4)}.${t.slice(4,6)}.${t.slice(6,8)}`:'—';
 const tick=p=>p<2000?1:p<5000?5:p<20000?10:p<50000?50:p<200000?100:p<500000?500:1000;   // KRX 호가 단위
 const isSell=o=>/매도|SELL/i.test(o.side);
 const code=()=>$('orderCode').value.trim().toUpperCase();
 const credit=()=>$('orderCredit').value==='AA';
 const lots=c=>(balance?.holdings||[]).filter(q=>q.code===c);
 function dueSoon(t){if(!/^\d{8}$/.test(t))return false;const d=new Date(`${t.slice(0,4)}-${t.slice(4,6)}-${t.slice(6,8)}T00:00:00+09:00`);return d-Date.now()<7*864e5;}
 function stats(){
  const b=balance,av=status?.available,won=x=>x==null||!Number.isFinite(+x)?'—':money(+x)+'원',w=(k,v,cls='')=>`<div class="acct-cell ${cls}"><span>${k}</span><strong>${v}</strong></div>`;
  const m=b&&b.margin>0?b.margin.toFixed(1)+'%':'—';
  return [w('예수금',b?won(b.cash):'—'),w('D+2 예수금',b?won(b.d2??b.cash):'—'),w('주문가능',b?won(b.orderable):'—'),w('출금가능',b?won(b.withdrawable):'—'),
   w('총평가',b?won(b.total):'—'),w('평가손익',b?won(b.pnl):'—',b?(b.pnl>=0?'up':'down'):''),
   w('신용 대출금',b?won(b.loanAmt):'—'),w('담보비율',m,b&&b.loanAmt>0&&b.margin>0&&b.margin<150?'warn':''),w('미수금',b?won(b.unpaid):'—',b&&b.unpaid>0?'warn':''),
   w('일 한도 잔여',av?money(Math.max(0,status.maxDay-status.usedToday))+'원':'—')].join('');
 }
 function accountView(){
  $('brokerStats').innerHTML=stats();$('brokerUpdated').textContent=updated||'조회 전';
  const rows=balance?.holdings||[];
  $('brokerHoldings').innerHTML=rows.length?`<table class="hts-table"><thead><tr><th>종목</th><th>구분</th><th>수량</th><th>평균가</th><th>현재가</th><th>평가손익</th><th>수익률</th><th>대출일 / 만기</th><th>대출금</th><th></th></tr></thead><tbody>${rows.map((q,i)=>`<tr><td><button class="symbol-link" data-open="${esc(q.code)}"><b>${esc(q.name)}</b><small>${esc(q.code)}</small></button></td><td>${q.credit?`<span class="credit-tag">${esc(q.type||'신용')}</span>`:'<span class="cash-tag">현금</span>'}</td><td>${money(q.qty)}</td><td>${money(q.avg)}</td><td>${money(q.price)}</td><td class="${q.pnl>=0?'up':'down'}">${money(q.pnl)}</td><td class="${q.rate>=0?'up':'down'}">${Number.isFinite(+q.rate)?(+q.rate).toFixed(2)+'%':'—'}</td><td class="${q.credit&&dueSoon(q.due)?'warn':''}">${q.credit?`${day(q.loanDate)}<small>만기 ${day(q.due)}</small>`:'—'}</td><td>${q.credit?money(q.loan):'—'}</td><td><button class="button sell small" data-broker-sell="${i}">${q.credit?'상환 매도':'매도'}</button></td></tr>`).join('')}</tbody></table>`:`<div class="empty-note">${balance?'보유 잔고가 없습니다.':'증권사 잔고를 조회하면 표시됩니다.'}</div>`;
 }
 // 실시간 체결 → 잔고 평가 (증권사 값에 가격 변화분만 더함. 다음 계좌 조회 때 증권사 값으로 다시 맞춤)
 let viewTimer=0,bookPaint=0;
 function live(c,p){
  if(book?.code===c&&book.price!==p){book.price=p;paintBook();}
  let sum=0;for(const q of balance?.holdings||[]){if(q.code!==c||!(q.price>0)||q.price===p)continue;const d=(p-q.price)*q.qty;q.price=p;q.pnl=(+q.pnl||0)+d;q.eval=(+q.eval||0)+d;if(q.avg>0)q.rate=q.pnl/(q.avg*q.qty)*100;sum+=d;}
  if(!sum)return false;balance.pnl=(+balance.pnl||0)+sum;balance.total=(+balance.total||0)+sum;
  paintAccount();return true;
 }
 // 버튼을 누르는 중에 다시 그리면 클릭이 사라지므로 손을 뗄 때까지 미룸
 function paintAccount(){if(!viewTimer&&h.active())viewTimer=setTimeout(()=>{viewTimer=0;if(h.pressed())paintAccount();else accountView();},700);}
 function liveBook(m){if(book?.code!==m.code||!m.asks?.length)return;Object.assign(book,{asks:m.asks,bids:m.bids,totalAsk:m.totalAsk,totalBid:m.totalBid});paintBook();}
 function paintBook(){if(!bookPaint&&h.active())bookPaint=setTimeout(()=>{bookPaint=0;if(h.pressed())paintBook();else renderBook();},200);}
 function render(){
  accountView();
  const available=status?.available,valid=available&&status.acctOk===true;
  const mode=available?`${status.envName} · ${status.armed?'주문 허용':'주문 정지'}`:'주문 서버 미확인';
  $('executionStatus').textContent=mode;
  $('brokerCaption').textContent=available?`${status.envName} · ${status.acct}${balance?.creditProduct?' · '+balance.creditProduct:''} · 1회 ${money(status.maxOrder)}원 / 일 ${money(status.maxDay)}원`:'나무증권 실계좌가 연결되지 않았습니다.';
  $('brokerArm').disabled=!valid||busy||status?.armed||locked;
  $('brokerReview').disabled=!valid||!status?.armed||busy||locked||!balance;
  $('brokerReconcile').hidden=!locked;
  $('brokerOrders').innerHTML=orders.length?`<table class="hts-table"><thead><tr><th>주문번호 / 종목</th><th>구분</th><th>주문가</th><th>주문 / 체결</th><th>미체결</th><th>상태</th><th></th></tr></thead><tbody>${orders.map(o=>`<tr><td>#${esc(o.no)} · ${esc(o.name||o.code)}</td><td class="${isSell(o)?'down':'up'}">${o.credit?'신용 ':''}${esc(o.side)}${o.loanDate&&o.credit?`<small>대출 ${day(o.loanDate)}</small>`:''}</td><td>${money(o.price)}</td><td>${money(o.qty)} / ${money(o.filled)}</td><td>${money(o.open)}</td><td>${esc(o.reject||(+o.open>0?'미체결':+o.canceled>0?'취소':+o.filled>0?'체결':'접수'))}</td><td>${+o.open>0?`<button class="button small" data-broker-modify="${esc(o.no)}" ${busy?'disabled':''}>정정</button> <button class="button small" data-broker-cancel="${esc(o.no)}" ${busy?'disabled':''}>취소</button>`:''}</td></tr>`).join('')}</tbody></table>`:'<div class="empty-note">당일 주문이 없습니다.'+(orderNote?`<br>증권사 응답: ${esc(orderNote)}`:'')+'</div>';
  ticketView();h.changed?.();
 }
 // ---- 주문창 표시
 function ticketView(){
  const c=code(),mod=side==='MOD',sell=side==='SELL',cr=credit();
  document.querySelectorAll('.side-tab').forEach(b=>b.classList.toggle('active',b.dataset.side===side));
  $('brokerTicket').dataset.side=side;
  $('orderName').textContent=/^[0-9A-Z]{6}$/.test(c)?h.name(c):'—';
  document.querySelectorAll('#creditPick .pick').forEach(b=>{b.classList.toggle('active',b.dataset.credit===(cr?'AA':''));b.textContent=b.dataset.credit?(sell?'신용 상환':'신용'):'현금';b.disabled=mod;});
  const loanLots=lots(c).filter(q=>q.credit),cur=$('orderLoan').value;
  $('orderLoan').innerHTML=loanLots.map(q=>`<option value="${esc(q.loanDate)}">대출 ${day(q.loanDate)} · ${money(q.qty)}주 · 만기 ${day(q.due)}</option>`).join('')||'<option value="">신용 잔고 없음</option>';
  if(loanLots.some(q=>q.loanDate===cur))$('orderLoan').value=cur;
  $('loanRow').hidden=!(sell&&cr);
  $('orderCode').readOnly=mod;$('orderQty').readOnly=mod;$('orderType').disabled=mod;
  if(mod&&$('orderType').value!=='LMT')$('orderType').value='LMT';
  $('orderPrice').disabled=$('orderType').value==='MKT';
  const label=mod?(modOrder?`#${modOrder.no} 가격 정정`:'미체결 주문의 정정 버튼을 누르세요'):`${cr?'신용':'현금'} ${sell?(cr?'상환 매도':'매도'):'매수'}`;
  const btn=$('brokerReview');btn.textContent=label;btn.className=`button full ${mod?'primary':sell?'sell':'buy'}`;
  if(mod&&!modOrder)btn.disabled=true;
  capView();amount();
 }
 function capView(){
  const el=$('orderCapacity'),c=capacity;
  if(side==='MOD'){el.textContent=modOrder?`미체결 ${money(modOrder.open)}주 · 현재 주문가 ${money(modOrder.price)}원`:'정정할 주문을 고르세요';return;}
  if(!c){el.textContent=status?.available?'가능 수량 조회 중':'가능 수량 조회 전';return;}
  if(c.error){el.textContent='가능 수량 조회 실패 · '+c.error;return;}
  if(side==='SELL'){const s=c.sell;el.textContent=s?`매도 가능 ${money(s.qty)}주${s.open?` · 미체결 매도 ${money(s.open)}주`:''}`:'—';return;}
  const k=credit()?c.credit:c.cash;
  el.innerHTML=k?.error?`${credit()?'신용':'현금'} 가능 조회 실패 · ${esc(k.error)}`:`${credit()?`신용 가능 <b>${money(k?.qty)}주</b> · ${money(k?.amt)}원${k?.rate?` · 이자율 ${(+k.rate).toFixed(2)}%`:''}${k?.kind?` · ${esc(k.kind)}`:''}`:`현금 가능 <b>${money(k?.qty)}주</b> · ${money(k?.amt)}원`}`;
 }
 function capQty(){const c=capacity;if(!c||c.error)return 0;if(side==='SELL')return Math.floor(+c.sell?.qty||0);const k=credit()?c.credit:c.cash;return Math.floor(+k?.qty||0);}
 function loadCapacity(force=false){
  clearTimeout(capTimer);const c=code();
  if(side==='MOD'||!/^[0-9A-Z]{6}$/.test(c)||!status?.available||status.acctOk!==true||!h.connected()){capacity=null;capView();return;}
  const p=$('orderType').value==='MKT'?0:Math.round(+$('orderPrice').value||0),loan=side==='SELL'&&credit()?$('orderLoan').value:'';
  const key=[c,side,credit(),loan,side==='BUY'?p:''].join('|');if(!force&&key===capKey&&capacity)return;
  capTimer=setTimeout(async()=>{capKey=key;capacity=null;capView();const version=epoch;
   try{const r=await h.request('/trade/capacity',{code:c,side,price:p,loanDate:loan});if(version===epoch&&capKey===key)capacity=r;}
   catch(e){if(version===epoch&&capKey===key)capacity={error:e.message};}capView();},350);
 }
 // ---- 호가
 function renderBook(){
  const b=book,el=$('bookTable');
  if(!b||b.code!==code()){$('bookName').textContent='호가';$('bookPrice').textContent='—';$('bookFoot').textContent='';el.innerHTML='<div class="empty-note">종목을 고르면 10단계 호가가 표시됩니다.</div>';return;}
  const max=Math.max(1,...b.asks.map(x=>x[1]),...b.bids.map(x=>x[1])),chg=b.prev?(b.price/b.prev-1)*100:0,cls=p=>p>b.prev?'up':p<b.prev?'down':'';
  const row=(x,kind)=>!(x[0]>0)?'':`<button type="button" class="book-row ${kind} ${x[0]===b.price?'now':''}" data-book-price="${x[0]}">${kind==='ask'?`<span class="vol"><i style="width:${x[1]/max*100}%"></i>${money(x[1])}</span>`:'<span></span>'}<b class="${cls(x[0])}">${money(x[0])}</b>${kind==='bid'?`<span class="vol"><i style="width:${x[1]/max*100}%"></i>${money(x[1])}</span>`:'<span></span>'}</button>`;
  $('bookName').textContent=`${b.name||h.name(b.code)} 호가`;$('bookPrice').innerHTML=`<b class="${cls(b.price)}">${money(b.price)}</b> <small class="${cls(b.price)}">${chg>=0?'+':''}${chg.toFixed(2)}%</small>`;
  el.innerHTML=[...b.asks].reverse().map(x=>row(x,'ask')).join('')+b.bids.map(x=>row(x,'bid')).join('');
  $('bookFoot').innerHTML=`<span>매도잔량 ${money(b.totalAsk)}</span><span>상한 <b class="up">${money(b.upper)}</b> · 하한 <b class="down">${money(b.lower)}</b></span><span>매수잔량 ${money(b.totalBid)}</span>${b.notice?`<em>${esc(b.notice)}</em>`:''}`;
 }
 async function loadBook(){
  clearTimeout(bookTimer);const c=code();
  if(h.active()&&!document.hidden&&h.connected()&&/^[0-9A-Z]{6}$/.test(c)&&!bookBusy){bookBusy=true;
   try{const r=await h.request('/krx/book',{code:c});if(r.code===code())book=r;}catch(_){if(book?.code!==c)book=null;}finally{bookBusy=false;}if(h.pressed())paintBook();else renderBook();}
  else if(book?.code!==c){book=null;renderBook();}
  bookTimer=setTimeout(loadBook,3000);
 }
 // 조회가 겹치면 앞 조회가 끝난 뒤 새로 조회 (체결 통보로 조회가 잦아져도 주문 확인이 실패하지 않게)
 async function refresh(){while(refreshing)await refreshing;if(!h.connected())return false;const run=refreshOnce();refreshing=run;try{return await run;}finally{if(refreshing===run)refreshing=null;}}
 async function refreshOnce(){
  const version=epoch;
  try{
   const s=await h.request('/trade/status',{});if(version!==epoch)return false;status=s;
   locked=!!localStorage.getItem(pendingKey());
   if(s.available&&s.acctOk===true){
    const b=await h.request('/trade/balance',{}),o=await h.request('/trade/orders',{});
    if(version!==epoch)return false;
    balance={...b,holdings:Array.isArray(b.holdings)?b.holdings:[]};orders=Array.isArray(o.items)?o.items:[];orderNote=o.note||'';updated=h.time();
    notice(locked?'응답 미확인 주문이 있습니다. 중복 전송을 막았습니다. 당일 주문내역을 대조하세요.':`${s.envName} · ${s.armed?'주문 허용 중':'주문 정지 상태'} · 주문은 매번 확인 후 전송합니다.${balance.holdings.some(q=>q.credit&&dueSoon(q.due))?' · 만기 7일 이내 신용 잔고가 있습니다.':''}`);
    loadCapacity();
   }else{balance=null;orders=[];notice(s.acctMsg||'실계좌 미연결 · 윈도우: 윈도우_실계좌_연결.bat 을 한 번 실행하세요 · 맥: 맥에서_실행.command --trade');}
   render();return true;
  }catch(e){if(version===epoch){status=null;notice(`계좌 조회 실패 · ${e.message}${balance?` · 아래는 ${updated.slice(11)} 조회 값이며 주문은 다시 조회된 뒤 가능합니다.`:''}`);render();}return false;}
 }
 function confirm(kind,title,details,payload={}){
  draft={kind,payload,cid:crypto.randomUUID(),identity:h.identity(),epoch,env:status?.env,acct:status?.acct};readyAt=Date.now()+1500;
  $('brokerConfirmTitle').textContent=title;$('brokerConfirmDetails').textContent=details;
  $('brokerRead').checked=false;$('brokerReason').value='';$('brokerConfirmSubmit').disabled=true;
  $('brokerConfirm').showModal();setTimeout(updateConfirm,1550);
 }
 function updateConfirm(){$('brokerConfirmSubmit').disabled=busy||!draft||Date.now()<readyAt||!$('brokerRead').checked||!$('brokerReason').value.trim();}
 function refPrice(c){return book?.code===c&&book.price>0?book.price:h.price(c);}
 function estimate(p){return p.type==='MKT'?Math.ceil(p.ref*1.3)*p.qty:p.price*p.qty;}   // 시장가는 상한가(+30%)까지 체결될 수 있다고 보고 계산 (중계기와 같음)
 function validate(p){
  if(!status?.available||!status.armed||status.acctOk!==true)throw Error('주문 서버와 주문 허용 상태를 확인하세요.');
  if(locked)throw Error('응답 미확인 주문을 먼저 점검하세요.');
  if(!['BUY','SELL'].includes(p.side)||!/^[0-9A-Z]{6}$/.test(p.code)||!Number.isSafeInteger(p.qty)||p.qty<1)throw Error('종목코드와 정수 수량을 확인하세요.');
  if(p.type==='LMT'&&!(Number.isSafeInteger(p.price)&&p.price>0))throw Error('지정가를 확인하세요.');
  if(p.type==='MKT'&&!(p.ref>0))throw Error('현재가를 모르면 시장가 주문을 낼 수 없습니다.');
  const amount=estimate(p);
  if(!Number.isSafeInteger(amount)||amount>status.maxOrder||amount+status.usedToday>status.maxDay)throw Error(`실행기에 설정한 주문 한도를 초과합니다${p.type==='MKT'?' (시장가는 현재가의 130%로 계산)':''}.`);
  if(!balance)throw Error('최신 잔고 조회가 필요합니다.');
  if(p.side==='BUY'&&!p.credit&&amount*1.001>balance.orderable)throw Error('수수료 여유를 포함한 주문 가능 금액이 부족합니다.');
  if(p.side==='BUY'&&p.credit&&capacity?.credit&&!capacity.credit.error&&p.qty>capacity.credit.qty)throw Error('신용 주문 가능 수량을 초과합니다.');
  if(p.side==='SELL'){
   const mine=lots(p.code).filter(q=>p.credit?q.credit&&(!p.loanDate||q.loanDate===p.loanDate):!q.credit),qty=mine.reduce((s,q)=>s+(+q.qty||0),0);
   const reserved=orders.filter(x=>x.code===p.code&&isSell(x)&&!!x.credit===!!p.credit&&(!p.credit||!p.loanDate||!x.loanDate||x.loanDate===p.loanDate)).reduce((s,o)=>s+(+o.open||0),0);
   if(p.credit&&!p.loanDate)throw Error('상환할 대출 건을 고르세요.');
   if(p.qty>qty-reserved)throw Error(`${p.credit?'해당 대출 건':'현금 잔고'} 수량에서 미체결 매도를 뺀 수량을 초과합니다.`);
  }
 }
 function payload(){
  const p={code:code(),side,type:$('orderType').value,price:Math.round(Number($('orderPrice').value)||0),qty:Number($('orderQty').value),credit:credit()?'AA':''};
  if(p.side==='SELL'&&p.credit)p.loanDate=$('orderLoan').value;
  p.ref=refPrice(p.code);if(p.type==='MKT')p.price=0;return p;
 }
 function describe(p){return `${status.envName} · 계좌 ${status.acct}\n${h.name(p.code)} (${p.code})\n${p.credit?'신용':'현금'} ${p.side==='BUY'?'매수':p.credit?'상환 매도':'매도'}${p.loanDate?` · 대출 ${day(p.loanDate)}`:''}\n${money(p.qty)}주 · ${p.type==='MKT'?`시장가 (현재가 ${money(p.ref)}원)`:`지정가 ${money(p.price)}원`}\n주문 금액 ${p.type==='MKT'?'최대 ':''}${money(estimate(p))}원${p.credit&&p.side==='BUY'?'\n\n신용 매수는 대출 이자가 붙고, 담보비율이 내려가면 반대매매될 수 있습니다.':''}\n\n주문 접수는 체결이 아닙니다. 미체결 주문은 취소하기 전까지 남을 수 있습니다.`;}
 async function review(e){e.preventDefault();if(busy)return;busy=true;render();try{
  if(!await refresh())throw Error('계좌를 새로고침한 후 다시 시도하세요.');
  if(side==='MOD'){
   if(!modOrder)throw Error('정정할 주문을 고르세요.');const o=orders.find(x=>String(x.no)===String(modOrder.no));if(!o||!(o.open>0))throw Error('정정할 미체결 수량이 없습니다.');
   const price=Math.round(Number($('orderPrice').value)||0);if(!(price>0)||price===+o.price)throw Error('새 가격을 입력하세요.');
   if(!status?.armed)throw Error('주문 허용 상태에서 정정할 수 있습니다.');
   confirm('modify','주문 가격 정정',`${status.envName} · 계좌 ${status.acct}\n주문 #${o.no} · ${o.name||o.code}\n미체결 ${money(o.open)}주 · ${money(o.price)}원 → ${money(price)}원\n\n정정은 새 주문번호로 접수됩니다. 결과를 주문내역에서 확인하세요.`,{code:o.code,orderNo:o.no,price});return;
  }
  const p=payload();validate(p);await h.quote(p.code);if(!h.fresh(p.code))throw Error('정규장 최신 시세가 없습니다.');const warn=await h.status(p.code);
  confirm('order',status.env==='live'?`실제 자금 ${p.credit?'신용 ':''}주문 확인`:`${status.envName} 주문 확인`,describe(p)+(warn?`\n\n${warn}`:''),p);
 }catch(e){h.notify(e.message);}finally{busy=false;render();updateConfirm();}}
 async function submit(e){
  e.preventDefault();if(busy||!draft||Date.now()<readyAt||!$('brokerRead').checked||!$('brokerReason').value.trim())return;
  if($('claudeDesk')?.open){h.notify('크롬 Claude 회의 중에는 주문을 보내지 않습니다.');return;}
  const d=draft;busy=true;updateConfirm();render();let sent=false,key='';const had=new Set();
  try{
   if(d.identity!==h.identity()||d.epoch!==epoch)throw Error('연결이 변경되었습니다. 처음부터 확인하세요.');
   if(!await refresh())throw Error('계좌 상태를 확인하지 못했습니다.');
   if(status?.env!==d.env||status?.acct!==d.acct)throw Error('주문 계좌가 변경되었습니다.');
   if(d.kind==='order'||d.kind==='modify'){
    if(d.kind==='order'){validate(d.payload);await h.quote(d.payload.code);if(!h.fresh(d.payload.code))throw Error('최신 시세가 없어 주문하지 않았습니다.');}
    else{const o=orders.find(x=>String(x.no)===String(d.payload.orderNo));if(!o||!(o.open>0))throw Error('정정할 미체결 수량이 없습니다.');}
    if(d.epoch!==epoch||draft!==d)throw Error('주문 확인이 취소되었습니다.');
    key=pendingKey();localStorage.setItem(key,JSON.stringify({at:h.time(),kind:d.kind,...d.payload}));locked=true;
    for(const o of orders)had.add(String(o.no));sent=true;const r=await h.request(d.kind==='order'?'/trade/order':'/trade/modify',{...d.payload,cid:d.cid});
    if(!r.ok||!(+r.orderNo>0))throw Error('접수 확인을 받지 못했습니다. 주문내역을 확인하세요.');
    localStorage.removeItem(key);locked=false;
    const what=d.kind==='order'?'주문':'정정';notice(`${what} #${r.orderNo} 접수 · 체결 상태를 확인하세요.`);h.notify(`${what} #${r.orderNo} 접수 — 체결 내역에서 확인하세요.`);
    if(d.kind==='modify'){modOrder=null;setSide('BUY');}
   }else if(d.kind==='arm'){
    if(draft!==d)throw Error('허용 요청이 취소되었습니다.');
    status=await h.request('/trade/arm',{on:true});h.notify('주문을 허용했습니다. 자동 매매는 꺼져 있습니다.');
   }else if(d.kind==='cancel'){
    if(draft!==d)throw Error('취소 확인이 만료되었습니다.');
    const o=orders.find(o=>String(o.no)===String(d.payload.orderNo)&&o.code===d.payload.code);
    if(!o||!(o.open>0))throw Error('취소할 미체결 수량이 없습니다.');
    const r=await h.request('/trade/cancel',d.payload);if(!r.ok)throw Error('취소 접수를 확인하지 못했습니다.');h.notify('취소 요청 접수 · 주문내역에서 결과를 확인하세요.');
   }else if(d.kind==='reconcile'){
    localStorage.removeItem(pendingKey());locked=false;h.notify('주문내역 대조 확인을 기록하고 잠금을 해제했습니다. 기존 주문은 취소되지 않습니다.');
   }
   draft=null;$('brokerConfirm').close();await refresh();
  }catch(e){
   h.notify(e.message);
   // 증권사가 거부를 확정했고 주문내역에도 새 주문이 없으면 잠그지 않음. 하나라도 불확실하면 잠금 유지
   if(sent&&e.rejected&&await refresh()&&!orders.some(o=>o.code===d.payload.code&&!had.has(String(o.no))&&(+o.open>0||+o.filled>0))){localStorage.removeItem(key);locked=false;sent=false;draft=null;$('brokerConfirm').close();notice('접수되지 않은 주문 · '+e.message);}
   if(sent){locked=true;draft=null;$('brokerConfirm').close();notice('응답 미확인 · 자동 재전송하지 않습니다. 주문내역을 확인한 후 잠금을 해제하세요.');}
  }finally{busy=false;render();updateConfirm();}
 }
 async function stop(){
  epoch++;draft=null;$('brokerConfirm').close();h.stopObserver();
  if(!h.connected()){notice('연결이 없어 서버 정지를 확인할 수 없습니다. 중계기 상태를 직접 확인하세요.');h.notify('서버 정지 미확인 · 중계기 연결을 확인하세요.');return;}
  try{status=await h.request('/trade/arm',{on:false});notice('신규 주문 정지 확인 · 이미 접수된 주문은 자동 취소되지 않습니다.');h.notify('주문 정지 확인. 기존 미체결은 별도로 취소하세요.');}
  catch(e){status=null;notice('주문 정지 확인 실패 · '+e.message);h.notify('서버 정지 미확인 · 중계기를 직접 확인하세요.');}render();
 }
 function setSide(s){side=s;if(s!=='MOD')modOrder=null;$('orderSide').value=s==='SELL'?'SELL':'BUY';if(s==='SELL'&&credit()&&!lots(code()).some(q=>q.credit))setCredit('');capKey='';loadCapacity();ticketView();}
 function setCredit(v){$('orderCredit').value=v;capKey='';loadCapacity();ticketView();}
 // 종목·가격·수량·방향을 채움. 매도는 현금 잔고가 없고 신용 잔고만 있으면 신용 상환으로
 function prepare(c,price=0,s='BUY',qty='',opts={}){
  const cc=(c||'').toUpperCase();$('orderCode').value=cc;$('orderType').value='LMT';
  const t=price>0?tick(price):1;$('orderPrice').value=price>0?Math.round(price/t)*t:'';$('orderQty').value=qty;
  side=s==='SELL'?'SELL':'BUY';modOrder=null;$('orderSide').value=side;
  let cr=opts.credit??'';const my=lots(cc);
  if(side==='SELL'&&opts.credit==null&&my.length&&!my.some(q=>!q.credit))cr='AA';
  $('orderCredit').value=cr;ticketView();
  if(side==='SELL'&&cr){const lot=opts.loanDate?my.find(q=>q.credit&&q.loanDate===opts.loanDate):my.filter(q=>q.credit).sort((a,b)=>String(a.due).localeCompare(String(b.due)))[0];if(lot){$('orderLoan').value=lot.loanDate;if(qty==='')$('orderQty').value=lot.qty;}}
  if(side==='SELL'&&!cr&&qty===''&&my.length){$('orderQty').value=my.filter(q=>!q.credit).reduce((s,q)=>s+q.qty,0)||'';}
  capKey='';capacity=null;ticketView();loadCapacity();book=book?.code===cc?book:null;renderBook();loadBook();
 }
 function amount(){const t=$('orderType').value,q=Number($('orderQty').value),p=t==='MKT'?refPrice(code())*1.3:Number($('orderPrice').value),total=p*q;$('orderAmount').textContent=total>0?(t==='MKT'?'최대 ':'')+money(Math.ceil(total))+'원':'—';}
 function reset(){epoch++;draft=null;status=null;balance=null;orders=[];updated='';locked=false;capacity=null;capKey='';book=null;modOrder=null;$('brokerConfirm').close();prepare('');render();}
 $('brokerTicket').addEventListener('submit',review);
 $('brokerTicket').addEventListener('input',e=>{if(e.target.id==='orderCode'){if(/^[0-9A-Z]{6}$/i.test(code())){capKey='';loadCapacity();loadBook();}ticketView();}else{if(e.target.id==='orderPrice'&&side==='BUY')loadCapacity();amount();}});
 $('brokerTicket').addEventListener('change',e=>{if(e.target.id==='orderLoan'){const lot=lots(code()).find(q=>q.credit&&q.loanDate===e.target.value);if(lot)$('orderQty').value=lot.qty;capKey='';loadCapacity();}if(e.target.id==='orderType'){if(e.target.value==='LMT'&&!$('orderPrice').value){const r=refPrice(code());if(r)$('orderPrice').value=r;}capKey='';loadCapacity();}ticketView();});
 $('brokerConfirmForm').addEventListener('submit',submit);$('brokerRead').addEventListener('change',updateConfirm);$('brokerReason').addEventListener('input',updateConfirm);
 $('brokerConfirm').addEventListener('close',()=>{if(!$('brokerConfirm').open)draft=null;});
 document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;try{
  if(b.id==='globalStop'||b.id==='brokerDialogStop'){await stop();return;}
  if(b.dataset.side){if(b.dataset.side==='MOD'&&!modOrder)h.notify('당일 주문 · 미체결에서 정정할 주문의 정정 버튼을 누르세요.');setSide(b.dataset.side);return;}
  if(b.dataset.credit!=null&&b.closest('#creditPick')){setCredit(b.dataset.credit);return;}
  if(b.dataset.tick){const p=Number($('orderPrice').value)||refPrice(code());if(p>0){const t=tick(p+(+b.dataset.tick<0?-1:0));$('orderPrice').value=Math.max(t,Math.round(p/t)*t+(+b.dataset.tick)*t);if(side==='BUY')loadCapacity();amount();}return;}
  if(b.dataset.step){$('orderQty').value=Math.max(1,(Number($('orderQty').value)||0)+(+b.dataset.step));amount();return;}
  if(b.dataset.pct){const max=capQty();if(!max){h.notify('가능 수량을 먼저 조회하세요.');return;}$('orderQty').value=Math.max(1,Math.floor(max*(+b.dataset.pct)/100));amount();return;}
  if(b.dataset.bookPrice){if($('orderType').value==='MKT')$('orderType').value='LMT';$('orderPrice').value=b.dataset.bookPrice;if(side==='BUY')loadCapacity();ticketView();return;}
  if(busy)return;
  if(b.id==='brokerRefresh'){await refresh();loadBook();return;}
  if(b.id==='brokerArm'){if(await refresh()&&status?.available&&!locked)confirm('arm',`${status.envName} 주문 허용`,`${status.envName} · ${status.acct}\n1회 ${money(status.maxOrder)}원 / 일 ${money(status.maxDay)}원\n주문마다 확인이 필요합니다. 자동 매매는 꺼져 있습니다.`);}
  if(b.dataset.brokerCancel){if(await refresh()){const o=orders.find(o=>String(o.no)===b.dataset.brokerCancel);if(o?.open>0)confirm('cancel','미체결 주문 취소',`주문 #${o.no} · ${o.name||o.code}\n미체결 ${money(o.open)}주 전량 취소를 요청합니다.`,{orderNo:o.no,code:o.code});}}
  if(b.dataset.brokerModify){const o=orders.find(o=>String(o.no)===b.dataset.brokerModify);if(o?.open>0){side='MOD';modOrder=o;$('orderCode').value=o.code;$('orderType').value='LMT';$('orderPrice').value=o.price;$('orderQty').value=o.open;$('orderCredit').value=o.credit?'AA':'';ticketView();loadBook();$('orderPrice').focus();}}
  if(b.dataset.brokerSell!=null){const q=balance?.holdings[+b.dataset.brokerSell];if(q)prepare(q.code,q.price,'SELL',q.qty,{credit:q.credit?'AA':'',loanDate:q.loanDate});}
  if(b.id==='brokerReconcile'&&await refresh())confirm('reconcile','응답 미확인 주문 대조',`${localStorage.getItem(pendingKey())||''}\n\n위 주문과 증권사 당일 주문내역을 대조했는지 확인하세요. 아직 확인되지 않으면 닫고 기다리세요. 잠금 해제는 기존 주문을 취소하지 않습니다.`);
 }catch(e){h.notify(e.message);}});
 render();loadBook();
 return {live,liveBook,code:()=>code(),refresh,prepare,reset,isBusy:()=>busy,snapshot:()=>({status,balance,orders,updated,locked}),book:()=>loadBook()};
};
})(globalThis);
