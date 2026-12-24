/* 종목 상태·수급·체결, 실현손익·매매 내역, 체결 알림, 가격 알림. 조회와 알림만 하고 주문은 보내지 않는다. */
(function(root){'use strict';
const ALERT_KEY='partisan.v2.alerts',SEEN_KEY='partisan.v2.fills',PUSH_KEY='partisan.v2.push';
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d;}catch(_){return d;}},write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(_){}};
// 주문별 누적 체결 수량을 앞 조회와 비교해 새로 체결된 만큼만 돌려줌
function fillDiff(seen,orders,first){const out=[];
 for(const o of orders){const k=String(o.no),f=+o.filled||0,a=+o.avg||0,p=seen[k]||{f:0,a:0,r:''},rej=String(o.reject||'').trim();
  if(!first&&f>p.f){const q=f-p.f,px=p.f&&a&&p.a?(a*f-p.a*p.f)/q:a;out.push({kind:'fill',o,qty:q,price:Math.round(px),open:+o.open||0});}
  if(!first&&rej&&!p.r&&!/정상/.test(rej)&&!f&&!(+o.open>0)&&!(+o.canceled>0))out.push({kind:'reject',o,reason:rej});
  seen[k]={f:Math.max(f,p.f),a:f>=p.f?a:p.a,r:rej};}
 return out;}
function cleanAlerts(a){return (Array.isArray(a)?a:[]).filter(x=>x&&/^[0-9A-Z]{6}$/.test(x.code)&&+x.price>0&&['up','down'].includes(x.dir)).slice(0,50).map(x=>({id:String(x.id),code:x.code,price:+x.price,dir:x.dir}));}
// h: {request,escape,money,date,name,price,notify,log,now,connected,open,mode,selected,page,account,refresh,busy,changed}
function PartisanDesk(h){
 const $=id=>document.getElementById(id),esc=h.escape,money=h.money,INFO=60000,FLOW=300000;
 const info={},flow={},trades={},busy=new Set();let tab='',alerts=cleanAlerts(read(ALERT_KEY,[])),pnl=null,hist=null,histBusy=false,period='0',hTok=0,fillTimer=0,gen=0;
 const sign=x=>x>0?'up':x<0?'down':'',plus=x=>`${x>0?'+':''}${money(x)}`;
 async function load(store,path,code,age){const old=store[code];if(!code||!h.connected()||busy.has(path+code)||old&&Date.now()-old.got<age)return;busy.add(path+code);const g=gen;
  try{const r=await h.request(path,{code});if(g===gen)store[code]={...r,got:Date.now()};}catch(e){if(g===gen)store[code]={...(old||{}),error:e.message==='not found'?'중계기를 최신으로 업데이트하면 표시됩니다':e.message,got:Date.now()};}
  finally{busy.delete(path+code);}if(code===h.selected()){paint();h.changed();}}
 // ── 종목 상태 표시 (경고·VI)
 const flags=code=>info[code]?.flags||[];
 const flagText=code=>flags(code).map(f=>f.text).join(' · ');
 function paintFlags(){const c=h.selected();$('stockFlags').innerHTML=flags(c).map(f=>`<span class="flag l${+f.level||1}">${esc(f.text)}</span>`).join('');}
 function paint(){paintFlags();if(tab==='info')paintInfo();}
 // 신용 잔고와 공매도 (토스증권을 연결했을 때만). 신용이 빠르게 늘면 관심이 몰린 자리일 수 있음
 function lend(x){if(!x)return '';const s=x.sum||{},p=(v,d)=>v==null?'—':`${d&&v>0?'+':''}${v.toFixed(2)}%`,row=(k,v)=>`<div><span>${k}</span><b>${v}</b></div>`,L=(x.items||[]).slice(0,10);
  return `<section><h3>신용 · 공매도 <small>토스증권</small></h3>${x.error?`<p class="error">${esc(x.error)}</p>`:!L.length?'<p class="muted">자료 없음</p>':`<div class="info-grid">${row('신용 잔고 5일',p(s['신용잔고5일변화%'],1))+row('신용 잔고 20일',p(s['신용잔고20일변화%'],1))+row('공매도 5일 평균',p(s['공매도비중5일평균%']))+row('공매도 20일 평균',p(s['공매도비중20일평균%']))+row('대차 잔고 20일',p(s['대차잔고20일변화%'],1))}</div><table class="info-table"><thead><tr><th>날짜</th><th>신용 잔고율</th><th>공매도 비중</th></tr></thead><tbody>${L.map(r=>`<tr><td>${esc(r.date.slice(4,6)+'/'+r.date.slice(6,8))}</td><td>${p(r.credit)}</td><td>${p(r.short)}</td></tr>`).join('')}</tbody></table>`}</section>`;}
 function paintInfo(){const c=h.selected(),x=info[c],f=flow[c],t=trades[c],row=(k,v)=>`<div><span>${k}</span><b>${v}</b></div>`,num=(v,s='')=>Number.isFinite(+v)&&+v?(+v).toLocaleString('ko-KR')+s:'—';
  if(!c){$('infoPane').innerHTML='<div class="empty-note">종목을 고르세요.</div>';return;}
  const err=q=>q?.error?`<p class="error">${esc(q.error)}</p>`:'',wait=h.connected()?'불러오는 중…':'시세를 연결하면 표시됩니다.';
  const cap=x?.cap?(x.cap>=1e12?(x.cap/1e12).toFixed(2)+'조':Math.round(x.cap/1e8).toLocaleString('ko-KR')+'억'):'—';
  const items=f?.items||[],sum=(k,n)=>items.slice(0,n).reduce((s,r)=>s+(+r[k]||0),0),cell=v=>`<td class="${sign(v)}">${plus(v)}</td>`;
  const sums=items.length?[5,20].filter(n=>items.length>=n).map(n=>`<tr class="sum"><td>${n}일 합</td>${['foreign','inst','person','program'].map(k=>cell(sum(k,n))).join('')}</tr>`).join(''):'';
  const side=r=>r.offer>0&&r.price>=r.offer?'up':r.bid>0&&r.price<=r.bid?'down':'';
  $('infoPane').innerHTML=`<section><h3>종목 상태</h3>${flags(c).length?`<div class="flag-row">${flags(c).map(q=>`<span class="flag l${+q.level||1}">${esc(q.text)}</span>`).join('')}</div>`:x&&!x.error?'<p class="muted">시장경보·VI 없음</p>':''}${x?.notice?`<p class="muted">${esc(x.notice)}</p>`:''}${err(x)}
   ${x&&x.cap!=null?`<div class="info-grid">${row('업종',esc(x.sector||'—'))+row('시가총액',cap)+row('PER / PBR',`${num(x.per)} / ${num(x.pbr)}`)+row('외국인 지분',num(x.foreign,'%'))+row('52주 고가',num(x.high52))+row('52주 저가',num(x.low52))+row('신용 잔고율',num(x.creditRate,'%'))+row('담보유지비율',esc(x.keepRate||'—'))+row('VI 상승 발동가',num(x.vi?.up))+row('VI 하락 발동가',num(x.vi?.down))}</div>`:x?'':`<p class="muted">${wait}</p>`}</section>
   <section><h3>투자자별 순매수 <small>주</small></h3>${err(f)}${items.length?`<div class="info-scroll"><table class="info-table"><thead><tr><th>날짜</th><th>외국인</th><th>기관</th><th>개인</th><th>프로그램</th></tr></thead><tbody>${sums}${items.map(r=>`<tr><td>${esc(r.date.slice(4,6)+'/'+r.date.slice(6,8))}</td>${cell(r.foreign)+cell(r.inst)+cell(r.person)+cell(r.program)}</tr>`).join('')}</tbody></table></div><p class="muted">당일 값은 장이 끝난 뒤 달라질 수 있습니다.</p>`:f?'':`<p class="muted">${wait}</p>`}</section>${lend(f?.lend)}
   <section><h3>체결 ${t?.power?`<small>체결강도 <b class="${t.power>=100?'up':'down'}">${(+t.power).toFixed(1)}</b></small>`:''}</h3>${err(t)}${t?.items?.length?`<table class="info-table tape"><thead><tr><th>시각</th><th>가격</th><th>수량</th></tr></thead><tbody>${t.items.slice(0,30).map(r=>`<tr><td>${esc(clock(r.time))}</td><td>${money(r.price)}</td><td class="${side(r)}">${money(r.qty)}</td></tr>`).join('')}</tbody></table>`:t?.error?'':t?'<p class="muted">오늘 체결 없음</p>':`<p class="muted">${wait}</p>`}</section>`;}
 const clock=t=>{const d=String(t||'').replace(/\D/g,'');return d.length>=6?`${d.slice(0,2)}:${d.slice(2,4)}:${d.slice(4,6)}`:String(t||'');};
 function select(){paint();const c=h.selected();if(!c)return;load(info,'/krx/info',c,INFO);load(flow,'/krx/flow',c,FLOW);if(tab==='info')load(trades,'/krx/trades',c,INFO);}
 function show(on){tab=on?'info':'';if(on){paintInfo();select();}}
 // 실시간 체결 → 체결 목록 · 가격 알림
 let tapeTimer=0;
 function tick(m,polled){const t=trades[m.code];
  if(!polled&&t?.items&&+m.qty>0){t.items.unshift({time:m.time,price:+m.price,qty:+m.qty,offer:+m.offer,bid:+m.bid});t.items.length=Math.min(t.items.length,40);if(+m.power>0)t.power=+m.power;
   if(m.code===h.selected()&&tab==='info'&&!tapeTimer)tapeTimer=setTimeout(()=>{tapeTimer=0;if(tab==='info'&&!h.pressed()&&['workspace','boss'].includes(h.page())){const s=$('infoPane').querySelector('.info-scroll')?.scrollTop||0;paintInfo();const e=$('infoPane').querySelector('.info-scroll');if(e)e.scrollTop=s;}},700);}
  const hit=alerts.filter(a=>a.code===m.code&&(a.dir==='up'?+m.price>=a.price:+m.price<=a.price));if(!hit.length)return;
  alerts=alerts.filter(a=>!hit.includes(a));write(ALERT_KEY,alerts);for(const a of hit)tell('가격 알림',a.code,`${h.name(a.code)} ${money(a.price)}원 ${a.dir==='up'?'이상':'이하'} 도달 · 현재 ${money(+m.price)}원`);paintAlerts();h.changed();}
 // ── 알림
 function tell(kind,code,text){if(kind!=='체결')h.said?.(kind,text);h.notify(`${kind} · ${text}`,true);h.log(kind,code,text);pop(kind,code,text);}
 // 다른 창을 보고 있을 때의 브라우저 알림. 누르면 그 종목 차트로
 function pop(kind,code,text){
  try{if(read(PUSH_KEY,false)&&root.Notification?.permission==='granted'){const n=new Notification(kind,{body:text,tag:kind+code+text});n.onclick=()=>{root.focus();n.close();if(code)h.go?.(code);};}}catch(_){}}
 async function push(on){if(!on){write(PUSH_KEY,false);return paintAlerts();}
  if(!root.Notification){h.notify('이 주소에서는 브라우저가 알림을 막습니다. PC의 127.0.0.1 주소나 https 주소로 열면 켤 수 있습니다.');return paintAlerts();}
  const p=await Notification.requestPermission();write(PUSH_KEY,p==='granted');if(p!=='granted')h.notify('브라우저 설정에서 이 사이트의 알림을 허용하세요.');paintAlerts();}
 function openAlerts(){const c=h.selected();if(!c){h.notify('종목을 먼저 고르세요');return;}$('alertPrice').value=Math.round(h.price(c))||'';paintAlerts();$('alertDialog').showModal();}
 function paintAlerts(){const c=h.selected();$('alertTitle').textContent=`${c?h.name(c):''} 가격 알림`;$('alertPush').checked=!!(read(PUSH_KEY,false)&&root.Notification?.permission==='granted');
  $('alertBtn').textContent=alerts.some(a=>a.code===c)?`알림 ${alerts.filter(a=>a.code===c).length}`:'알림';
  $('alertList').innerHTML=alerts.map(a=>`<div class="alert-row"><span>${esc(h.name(a.code))} · ${money(a.price)}원 ${a.dir==='up'?'이상':'이하'}</span><button type="button" class="text-button" data-alert-del="${esc(a.id)}">지우기</button></div>`).join('')||'<p class="muted">등록한 알림이 없습니다.</p>';}
 function addAlert(e){e.preventDefault();const c=h.selected(),p=Math.round(+$('alertPrice').value),cur=h.price(c);if(!(p>0)||!(cur>0)){h.notify('가격과 현재 시세를 확인하세요');return;}if(p===cur){h.notify('현재가와 다른 가격을 입력하세요');return;}
  if(alerts.length>=50){h.notify('알림은 50개까지 등록할 수 있습니다');return;}alerts.push({id:crypto.randomUUID(),code:c,price:p,dir:p>cur?'up':'down'});write(ALERT_KEY,alerts);paintAlerts();h.changed();}
 // ── 체결 통보: 계좌를 다시 조회해 앞 조회와 비교
 function notice(){clearTimeout(fillTimer);fillTimer=setTimeout(async()=>{if(h.busy()){notice();return;}await h.refresh();},400);}
 let account='';
 function orders(){const a=h.account();if(!a.status?.available||a.status.acctOk!==true||!a.balance)return;
  const id=`${a.status.env}:${a.status.acct}:${h.now().day}`;let s=read(SEEN_KEY,null),first=s?.id!==id;if(first)s={id,m:{}};
  const out=fillDiff(s.m,a.orders||[],first);write(SEEN_KEY,s);
  if(account!==id){account=id;pnl=hist=null;loadPnl();}
  for(const x of out){const o=x.o,who=`${o.name||h.name(o.code)} ${o.credit?'신용 ':''}${o.side}`;if(x.kind==='fill')h.filled?.({code:o.code,name:o.name||h.name(o.code),sell:/매도|SELL/i.test(o.side),credit:!!o.credit,qty:x.qty,price:x.price,open:x.open});if(x.kind==='fill')tell('체결',o.code,`${who} ${money(x.qty)}주 ${money(x.price)}원${x.open?` · 남은 주문 ${money(x.open)}주`:''}`);else tell('주문 거부',o.code,`${who} · ${x.reason}`);}
  if(out.some(x=>x.kind==='fill'))loadPnl();}
 // ── 당일 실현손익 · 매매 내역
 async function loadPnl(){if(!h.connected()||!h.account().status?.available)return;const g=gen;try{const r=await h.request('/trade/pnl',{});if(g!==gen)return;pnl=r;}catch(e){if(g!==gen)return;pnl={error:e.message==='not found'?'중계기를 최신으로 업데이트하면 표시됩니다':e.message};}paintPnl();if(period==='0')paintHist();h.pnl?.();}
 function paintPnl(){const p=pnl,ok=p&&!p.error,c=(k,v,cls='')=>`<div class="acct-cell ${cls}"><span>${k}</span><strong>${v}</strong></div>`,w=v=>ok?money(v)+'원':'—';
  $('pnlStats').innerHTML=c('당일 매매손익',ok?plus(p.pnl)+'원':'—',ok?sign(p.pnl):'')+c('당일 실현수익률',ok?`${p.rate>0?'+':''}${(+p.rate).toFixed(2)}%`:'—',ok?sign(p.rate):'')+c('당일 매수',w(p?.buy))+c('당일 매도',w(p?.sell))+c('당일 제비용',w(p?.cost));}
 function paintHist(){document.querySelectorAll('[data-hist]').forEach(b=>b.classList.toggle('active',b.dataset.hist===period));const el=$('histBody');
  if(period==='0'){if(!pnl){el.innerHTML='<div class="empty-note">계좌를 조회하면 표시됩니다.</div>';return;}if(pnl.error){el.innerHTML=`<p class="error">${esc(pnl.error)}</p>`;return;}
   el.innerHTML=pnl.items.length?`<table class="hts-table"><thead><tr><th>종목</th><th>매수</th><th>매도</th><th>평균 매입가</th><th>매도가</th><th>실현손익</th><th>수익률</th></tr></thead><tbody>${pnl.items.map(q=>`<tr><td>${esc(q.name||q.code)}<small>${esc(q.kind)}</small></td><td>${money(q.buyQty)}</td><td>${money(q.sellQty)}</td><td>${money(q.avg)}</td><td>${money(q.sellPrice)}</td><td class="${sign(q.pnl)}">${plus(q.pnl)}</td><td class="${sign(q.rate)}">${(+q.rate).toFixed(2)}%</td></tr>`).join('')}</tbody></table>`:'<div class="empty-note">오늘 매매한 종목이 없습니다.</div>';return;}
  if(histBusy){el.innerHTML='<div class="empty-note">날짜별로 조회하는 중… 한 달은 10초 안팎 걸립니다.</div>';return;}if(!hist){el.innerHTML='';return;}if(hist.error){el.innerHTML=`<p class="error">${esc(hist.error)}</p>`;return;}
  const buy=hist.items.filter(q=>!/매도|SELL/i.test(q.side)).reduce((s,q)=>s+q.amount,0),sell=hist.items.filter(q=>/매도|SELL/i.test(q.side)).reduce((s,q)=>s+q.amount,0);
  el.innerHTML=(hist.items.length?`<p class="muted">매수 ${money(buy)}원 · 매도 ${money(sell)}원 · ${hist.items.length}건</p><table class="hts-table"><thead><tr><th>날짜</th><th>종목</th><th>구분</th><th>수량</th><th>평균가</th><th>금액</th></tr></thead><tbody>${hist.items.map(q=>`<tr><td>${h.date(q.date)}</td><td>${esc(q.name||q.code)}</td><td class="${/매도|SELL/i.test(q.side)?'down':'up'}">${q.credit?'신용 ':''}${esc(q.side)}</td><td>${money(q.qty)}</td><td>${money(q.avg)}</td><td>${money(q.amount)}</td></tr>`).join('')}</tbody></table>`:'<div class="empty-note">이 기간의 체결 내역이 없습니다.</div>')+(hist.notes?.length?`<p class="muted">체결이 없는 날의 증권사 응답: ${hist.notes.map(esc).join(' / ')}</p>`:'');}
 async function loadHist(days){period=days;hist=null;const tok=++hTok,g=gen;if(days==='0'){histBusy=false;paintHist();loadPnl();return;}
  if(!h.connected()){hist={error:'나무증권 계좌를 연결하세요'};paintHist();return;}histBusy=true;paintHist();const to=h.now().day,d=new Date(Date.UTC(+to.slice(0,4),+to.slice(4,6)-1,+to.slice(6,8)-(+days)));
  let r;try{r=await h.request('/trade/history',{from:d.toISOString().slice(0,10).replaceAll('-',''),to});}catch(e){r={error:e.message==='not found'?'중계기를 최신으로 업데이트하면 표시됩니다':e.message};}if(tok!==hTok||g!==gen)return;histBusy=false;hist=r;paintHist();}
 function reset(){gen++;hTok++;for(const o of [info,flow,trades])for(const k in o)delete o[k];pnl=hist=null;histBusy=false;period='0';account='';paintPnl();paintHist();paint();}
 // 주문창에 붙일 종목 상태. 조회가 늦거나 실패해도 주문을 막지 않음
 async function status(code){if(!info[code]||info[code].error||Date.now()-info[code].got>INFO)await Promise.race([load(info,'/krx/info',code,0),new Promise(r=>setTimeout(r,3000))]);const x=info[code];return !x||x.error?'종목 상태(시장경보·VI) 확인 못 함':flagText(code)?`주의: ${flagText(code)}`:'';}
 // AI에 넘길 근거
 function facts(code){const x=info[code],f=flow[code]?.items;return {종목상태:x&&!x.error?flagText(code)||'시장경보·VI 없음':'조회 전',...(f?.length?{투자자순매수:{열:'일자,외국인,기관,개인,프로그램 (주)',값:f.slice(0,10).map(r=>[r.date,r.foreign,r.inst,r.person,r.program])}}:{}),...(x?.cap?{종목정보:{업종:x.sector,시가총액억원:Math.round(x.cap/1e8),PER:x.per,PBR:x.pbr,'신용잔고율%':x.creditRate}}:{})};}
 $('alertForm').addEventListener('submit',addAlert);$('alertPush').addEventListener('change',e=>push(e.target.checked));
 document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='alertBtn')openAlerts();else if(b.dataset.alertDel){alerts=alerts.filter(a=>a.id!==b.dataset.alertDel);write(ALERT_KEY,alerts);paintAlerts();h.changed();}else if(b.dataset.hist!=null)loadHist(b.dataset.hist);});
 setInterval(()=>{const c=h.selected();if(!c||document.hidden||!h.connected()||!['workspace','boss'].includes(h.page())||!h.open())return;load(info,'/krx/info',c,30000);if(tab==='info')load(flow,'/krx/flow',c,FLOW);},5000);
 paintPnl();paintHist();paintAlerts();
 return {tell,pop,firm:c=>({info:info[c],flow:flow[c]?.items}),select:()=>{select();paintAlerts();},show,paint:paintFlags,tick,notice,orders,reset,facts,status,alerts:()=>alerts,reloadAlerts(){alerts=cleanAlerts(read(ALERT_KEY,[]));paintAlerts();h.changed();},loadPnl,pnl:()=>pnl};
}
PartisanDesk.fillDiff=fillDiff;PartisanDesk.cleanAlerts=cleanAlerts;root.PartisanDesk=PartisanDesk;
if(typeof module!=='undefined')module.exports=PartisanDesk;
})(typeof window!=='undefined'?window:globalThis);
