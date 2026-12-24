/* 계좌 관리 — 회사 돈(고유계정)과 맡은 돈(고객계정)을 나눠 보고, 고객계정의 거래 비용과 수익 배분을 계산함.
   앱키·계좌번호 전체는 받지 않음. 계좌는 끝 4자리만. 여기 적은 것은 AI와 노션으로 보내지 않음 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanClients=api;})(globalThis,function(){
'use strict';
const KEY='partisan.clients',BROKERS=['토스증권','나무증권','키움증권','한국투자증권','삼성증권','미래에셋증권','KB증권','신한투자증권','기타'];
const n=v=>Number.isFinite(+v)?+v:0,won=v=>Math.max(0,Math.round(n(v))),rate=(v,max)=>Math.min(max,Math.max(0,n(v))),text=(v,k)=>String(v??'').replace(/[\u0000-\u001f]+/g,' ').trim().slice(0,k),day=v=>/^\d{8}$/.test(v)?v:'';
/* 휴대폰으로 연 계좌가 온라인으로 KRX 주식을 살 때의 공개 요율(%). 이벤트 우대는 계좌마다 달라 넣지 않음. 삼성·KB는 계좌와 금액에 따라 달라 비워 둠.
   매도 세금은 2026-01-01부터 코스피(거래세 0.05 + 농특세 0.15)와 코스닥 모두 0.2. 요율이 바뀌면 여기와 확인한 달을 함께 고침 */
const SEEN='2026년 12월',FEES={토스증권:.015,나무증권:.01,키움증권:.015,한국투자증권:.0140527,미래에셋증권:.014,신한투자증권:.013},TAX=.2;
// 이 계좌에 넣을 요율과 그 출처. own: 증권사가 직접 알려 준 이 계좌의 요율
function rates(broker,own){const real=Number.isFinite(own)&&own>=0&&own<=5,fee=real?own:FEES[broker]??null;return {fee,tax:TAX,why:real?`${broker}이 알려 준 이 계좌의 수수료율입니다.`:fee!=null?`${broker} 비대면 계좌의 공개 요율입니다(${SEEN} 확인). 우대를 받고 있으면 고치세요.`:broker==='기타'?'증권사 앱의 수수료 안내를 보고 적으세요.':`${broker}은 계좌와 금액에 따라 요율이 달라 넣지 못했습니다. 앱의 수수료 안내를 보고 적으세요.`};}
// 깨졌거나 모르는 값은 버림
function clean(d){const id=x=>/^[\w-]{4,40}$/.test(x?.id||''),arr=x=>Array.isArray(x)?x:[];
 return {list:arr(d?.list).filter(c=>id(c)&&text(c.name,20)).slice(0,50).map(c=>({id:c.id,name:text(c.name,20),rel:text(c.rel,20),broker:BROKERS.includes(c.broker)?c.broker:'기타',tail:/^\d{4}$/.test(c.tail)?c.tail:'',principal:won(c.principal),start:day(c.start),style:text(c.style,40),memo:text(c.memo,500),fee:rate(c.fee,5),tax:rate(c.tax,5),share:rate(c.share,100),
  deals:arr(c.deals).filter(x=>id(x)&&day(x.day)).slice(0,3000).map(x=>({id:x.id,day:x.day,name:text(x.name,30),buy:won(x.buy),sell:won(x.sell),interest:won(x.interest)})),paid:arr(c.paid).filter(x=>id(x)&&day(x.day)).slice(0,500).map(x=>({id:x.id,day:x.day,amount:won(x.amount)}))}))};}
// 거래 한 건: 매수·매도 수수료, 매도 세금, 신용 이자를 뺀 손익
function deal(c,x){const fee=Math.round((x.buy+x.sell)*c.fee/100),tax=Math.round(x.sell*c.tax/100),gross=x.sell-x.buy;return {gross,fee,tax,interest:x.interest,net:gross-fee-tax-x.interest};}
/* 정산은 처음부터의 합으로 함. 손실이 있으면 그만큼 메운 뒤부터 나눔. ours: 회사 몫 누계, due: 이번에 받을 돈(음수면 이미 더 받은 돈) */
function settle(c){const s={gross:0,fee:0,tax:0,interest:0,net:0};for(const x of c.deals){const r=deal(c,x);for(const k in s)s[k]+=r[k];}const paid=c.paid.reduce((a,x)=>a+x.amount,0),ours=Math.floor(Math.max(0,s.net)*c.share/100);return {...s,cost:s.fee+s.tax+s.interest,ours,theirs:s.net-ours,paid,due:ours-paid};}
/* h: {esc, money, now, notify, account(), pnl(), linked(c), spare(증권사): 아직 등록하지 않은 고객 연결, link(), changed()} */
function create(h){
 const $=id=>document.getElementById(id),esc=h.esc,m=v=>h.money(v)+'원',cls=v=>v>0?'up':v<0?'down':'',plus=v=>`<b class="${cls(v)}">${v>0?'+':''}${m(v)}</b>`,date=d=>d?`${d.slice(0,4)}.${d.slice(4,6)}.${d.slice(6)}`:'—';
 const load=()=>{try{return clean(JSON.parse(localStorage.getItem(KEY)||'{}'));}catch(_){return {list:[]};}};let data=load(),cur='',sure='';
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(data));}catch(_){h.notify('저장 공간이 부족합니다',true);}h.changed();paint();},of=id=>data.list.find(c=>c.id===id),uid=()=>crypto.randomUUID();
 const put=c=>h.linked(c)?.won||c.principal,cell=(k,v,c='')=>`<div class="acct-cell ${c}"><span>${k}</span><strong>${v}</strong></div>`;
 function paint(){if($('clientsPage').hidden)return;const b=h.account().balance,p=h.pnl(),all=data.list.map(settle),sum=k=>all.reduce((a,x)=>a+x[k],0);
  $('ownStats').innerHTML=cell('총평가',b?m(b.total):'—')+cell('평가손익',b?m(b.pnl):'—',b?cls(b.pnl):'')+cell('주문가능',b?m(b.orderable):'—')+cell('당일 매매손익',p&&!p.error?m(p.pnl):'—',p&&!p.error?cls(p.pnl):'')+cell('당일 제비용',p&&!p.error?m(p.cost):'—');
  $('clientStats').innerHTML=cell('계좌',data.list.length+'개')+cell('맡은 원금',m(data.list.reduce((a,c)=>a+put(c),0)))+cell('비용 뺀 손익',m(sum('net')),cls(sum('net')))+cell('회사 몫 누계',m(sum('ours')))+cell('받을 정산',m(all.reduce((a,x)=>a+Math.max(0,x.due),0)));
  $('clientList').innerHTML=data.list.map((c,i)=>`<button type="button" class="client-card ${c.id===cur?'active':''}" data-client="${c.id}"><i>${esc([...c.name][0])}</i><span><b>${esc(c.name)}</b><small>${esc([c.rel,c.broker,c.tail&&'끝 '+c.tail].filter(Boolean).join(' · '))}</small></span><span>${plus(all[i].net)}<small>받을 정산 ${m(Math.max(0,all[i].due))}</small></span></button>`).join('')||'<p class="empty-note">고객 계좌가 없습니다.</p>';
  const c=of(cur),el=$('clientView');el.hidden=!c;if(!c)return;const s=settle(c),row=(k,v)=>`<div><span>${k}</span><b>${v}</b></div>`;
  $('clientHead').innerHTML=`<div class="section-title"><h2>${esc(c.name)}</h2><div class="button-row"><button type="button" class="button" data-client-edit>프로필 고치기</button><button type="button" class="button" data-client-drop>${sure===c.id?'기록까지 지웁니다. 한 번 더':'계좌 지우기'}</button></div></div><div class="client-facts">${row('관계',esc(c.rel||'—'))+row('증권사',esc(c.broker)+(c.tail?' 끝 '+c.tail:''))+row('API',(l=>l?l.b?'연결됨 · 순자산 '+(l.s.net==null?'—':m(Math.round(l.s.net))):esc(l.error||'불러오는 중'):'<button type="button" class="text-button" data-client-link>연결하기</button>')(h.linked(c)))+row('원금',m(put(c)))+row('시작',date(c.start))+row('투자 성향',esc(c.style||'—'))+row('원금 대비',put(c)?(s.net/put(c)*100).toFixed(2)+'%':'—')}</div>${c.memo?`<p class="client-memo">${esc(c.memo)}</p>`:''}`;
  $('clientSettle').innerHTML=row('매매 손익',plus(s.gross))+row(`수수료 ${c.fee}%`,m(s.fee))+row(`매도 세금 ${c.tax}%`,m(s.tax))+row('신용 이자',m(s.interest))+row('나눌 손익',plus(s.net))+row(`회사 몫 ${c.share}%`,m(s.ours))+row(`${esc(c.name)} 몫`,m(s.theirs))+row('이미 정산',m(s.paid))+row(s.due<0?'더 받은 돈':'받을 정산',m(Math.abs(s.due)));
  $('clientPay').disabled=s.due<=0;
  const rows=[...c.deals.map(x=>({...x,r:deal(c,x)})),...c.paid].sort((a,b)=>b.day.localeCompare(a.day));
  $('clientRows').innerHTML=rows.map(x=>x.r?`<tr><td>${date(x.day)}</td><td><b>${esc(x.name)}</b></td><td>${m(x.buy)}</td><td>${m(x.sell)}</td><td>${m(x.r.fee+x.r.tax+x.r.interest)}</td><td>${plus(x.r.net)}</td><td><button type="button" class="icon-button" data-deal-drop="${x.id}" aria-label="${esc(x.name)} 거래 지우기">×</button></td></tr>`:`<tr><td>${date(x.day)}</td><td><b>정산</b></td><td colspan="3"></td><td>${m(x.amount)}</td><td><button type="button" class="icon-button" data-paid-drop="${x.id}" aria-label="정산 지우기">×</button></td></tr>`).join('')||'<tr><td colspan="7">거래 기록이 없습니다.</td></tr>';}
 const iso=d=>d?`${d.slice(0,4)}-${d.slice(4,6)}-${d.slice(6)}`:'',raw=v=>String(v||'').replaceAll('-','');
 function edit(c){const f=$('clientForm').elements;$('clientForm').dataset.id=c?.id||'';$('clientTitle').textContent=c?.id?'프로필 고치기':'고객 계좌 추가';const d=c?.id?c:{name:'',rel:'',broker:'토스증권',tail:'',principal:'',start:h.now().day,style:'',memo:'',fee:'',tax:TAX,share:50,...c};
  for(const k of ['name','rel','broker','tail','principal','style','memo','fee','tax','share'])f[k].value=d[k];f.start.value=iso(d.start);fill(!c?.id);$('clientDialog').showModal();}
 // 증권사를 고르면 끝 4자리와 수수료율, 세율을 채움. 이미 정산에 쓰는 값은 대표가 '넣기'를 눌러야 바뀜
 function fill(put){const f=$('clientForm').elements;if(put&&!f.tail.value){const s=h.spare(f.broker.value);if(s.length===1){f.tail.value=s[0].tail;if(!f.name.value)f.name.value=s[0].who;}}
  const r=rates(f.broker.value,h.linked({broker:f.broker.value,tail:f.tail.value})?.fee);if(put){f.fee.value=r.fee??'';f.tax.value=r.tax;}
  const same=r.fee==null||+f.fee.value===r.fee&&+f.tax.value===r.tax;$('clientRate').innerHTML=`${esc(r.why)}${same?'':` 수수료 ${r.fee}%, 매도 세금 ${r.tax}% <button type="button" class="text-button" data-rate-put>넣기</button>`}`;}
 $('clientForm').addEventListener('change',e=>{if(e.target.name==='broker'){$('clientForm').elements.tail.value='';fill(true);}});
 // 적는 동안 바로 고침. 칸을 벗어날 때 고치면 줄이 늘어나 저장 버튼이 밀림
 $('clientForm').addEventListener('input',e=>{if(['tail','fee','tax'].includes(e.target.name))fill(false);});
 $('clientRate').addEventListener('click',e=>{if(e.target.closest('[data-rate-put]'))fill(true);});
 $('clientBroker').innerHTML=BROKERS.map(b=>`<option>${b}</option>`).join('');
 $('clientAdd').addEventListener('click',()=>edit());$('clientApi').addEventListener('click',()=>h.link());
 $('clientForm').addEventListener('submit',e=>{e.preventDefault();const f=e.target.elements,id=e.target.dataset.id,old=of(id),c={...(old||{id:uid(),deals:[],paid:[]})};for(const k of ['name','rel','broker','tail','principal','style','memo','fee','tax','share'])c[k]=f[k].value;c.start=raw(f.start.value);const [x]=clean({list:[c]}).list;if(!x)return;if(old)data.list[data.list.indexOf(old)]=x;else data.list.push(x);cur=x.id;$('clientDialog').close();save();});
 $('clientList').addEventListener('click',e=>{const id=e.target.closest('[data-client]')?.dataset.client;if(id){cur=cur===id?'':id;sure='';$('dealDay').value=iso(h.now().day);paint();}});
 $('clientHead').addEventListener('click',e=>{const c=of(cur);if(!c)return;if(e.target.closest('[data-client-link]'))h.link();else if(e.target.closest('[data-client-edit]'))edit(c);else if(e.target.closest('[data-client-drop]')){if(sure!==c.id){sure=c.id;paint();return;}sure='';data.list=data.list.filter(x=>x.id!==c.id);cur='';save();}});
 $('dealForm').addEventListener('submit',e=>{e.preventDefault();const c=of(cur),f=e.target.elements;if(!c)return;const x={id:uid(),day:raw(f.day.value),name:text(f.name.value,30),buy:won(f.buy.value),sell:won(f.sell.value),interest:won(f.interest.value)};if(!day(x.day)||!x.buy||!x.sell){h.notify('날짜와 매수·매도 금액을 적으세요');return;}c.deals.push(x);for(const k of ['name','buy','sell','interest'])f[k].value='';save();f.name.focus();});
 $('clientPay').addEventListener('click',()=>{const c=of(cur),due=c?settle(c).due:0;if(due>0){c.paid.push({id:uid(),day:h.now().day,amount:due});save();}});
 $('clientRows').addEventListener('click',e=>{const c=of(cur),a=e.target.closest('[data-deal-drop]')?.dataset.dealDrop,b=e.target.closest('[data-paid-drop]')?.dataset.paidDrop;if(!c||!a&&!b)return;c.deals=c.deals.filter(x=>x.id!==a);c.paid=c.paid.filter(x=>x.id!==b);save();});
 return {paint,list:()=>data.list,enroll:edit,reload(){data=load();paint();}};
}
return {KEY,BROKERS,FEES,rates,clean,deal,settle,create};
});
