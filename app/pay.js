/* 레벨과 연봉 — 직원이 실제로 한 일과 KPI 로만 경험치를 쌓음. 연봉은 화면 속 금액이고 실제 돈, 계좌, 주문과 무관.
   승진은 대표가 결재해야 되고, 레벨이 오를 때마다 보상 하나를 대표가 골라 줌. AI 호출 없음 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanPay=api;})(globalThis,function(){
'use strict';
const KEY='partisan.pay',NEED=300,DAY=10,KPI=100,STOCKS=3,TEAM=2;
/* 2026년 세전 연봉(만원). 사원은 300인 이상 사업체 대졸 정규직 초임 평균 5,001만원(경총),
   대리~부장은 직급별 임금 조사 두 번(노동연구원, 사원의 1.36·1.76·2.07·2.55배)의 배율을 곱함. 주임은 사원과 대리의 가운데, 본부장은 가정 */
const RANKS=[['사원',5000],['주임',5900],['대리',6800],['과장',8800],['차장',10400],['부장',12700],['본부장',16000]];
// 해마다 1월에 앞 해 소비자물가만큼 올림. 2026년은 한은 11월 전망(1~11월 실적과 같음), 2027년은 전망
const CPI={2026:2.7,2027:2.4},BASE=2026;
const rankOf=t=>{const s=String(t).split(' · ')[0];for(const i of [6,5,4,3,2,1,0])if(s.endsWith(RANKS[i][0]))return i;return 0;};
// 직급마다 레벨 둘. 짝수 레벨은 다음 직급까지의 40%
const first=r=>r*2+1,rankAt=l=>Math.min(6,Math.floor((l-1)/2));
const prices=year=>{let k=1;for(let y=BASE;y<year&&CPI[y];y++)k*=1+CPI[y]/100;return k;};
function salary(level,year=BASE){const r=rankAt(level),a=RANKS[r][1],b=RANKS[r+1]?.[1]??a*1.2;return Math.round((level%2?a:a+(b-a)*.4)*prices(year)/10)*10;}
const money=v=>v>=1e4?`${Math.floor(v/1e4)}억${v%1e4?` ${(v%1e4).toLocaleString('ko-KR')}만`:''}원`:`${v.toLocaleString('ko-KR')}만원`;
const blank=r=>({lv:first(r),p:0,day:'',got:0,month:'',gift:0,stocks:[],slots:0,bonus:[]});
function clean(m,r){const b=blank(r),n=(v,lo,hi,d)=>Number.isFinite(+v)?Math.min(hi,Math.max(lo,Math.floor(+v))):d;if(!m||typeof m!=='object')return b;const lv=n(m.lv,b.lv,14,b.lv);
 return {lv,p:n(m.p,0,NEED,0),day:/^\d{8}$/.test(m.day)?m.day:'',got:n(m.got,0,DAY+TEAM,0),month:/^\d{6}$/.test(m.month)?m.month:'',gift:n(m.gift,0,20,0),slots:n(m.slots,0,STOCKS,0),stocks:(Array.isArray(m.stocks)?m.stocks:[]).filter(c=>/^[0-9A-Z]{6}$/.test(c)).slice(0,STOCKS),bonus:(Array.isArray(m.bonus)?m.bonus:[]).filter(x=>/^\d{4}-[1-4]$/.test(x?.q)&&x.won>0).slice(-12)};}
const top=r0=>r0===6?14:12;   // 본부장은 한 자리
/* 하루치를 더함. did: 오늘 실제로 한 일의 수, team: 가까운 동료와 함께 회의한 날의 0~2(bond.js), kpi: 달성|미달|그 밖. 바뀐 일을 알림 글로 돌려줌 */
function grow(m,{day,did,kpi,year,cap,team=0}){const out=[],today=Math.min(DAY,did*2)+(did?Math.min(TEAM,team):0);if(m.day!==day){m.day=day;m.got=0;}if(today>m.got){m.p+=today-m.got;m.got=today;}
 const month=day.slice(0,6),q=`${day.slice(0,4)}-${Math.floor((+day.slice(4,6)-1)/3)+1}`;
 if(kpi==='달성'&&m.month!==month){m.month=month;m.p+=KPI;out.push(`KPI 달성으로 경험치 ${KPI}`);if(!m.bonus.some(b=>b.q===q)){const won=Math.round(salary(m.lv,year)/12);m.bonus.push({q,won});out.push(`성과급 ${money(won)}`);}}
 while(m.p>=NEED&&m.lv<cap&&m.lv%2){m.p-=NEED;m.lv++;m.gift++;out.push(`레벨 ${m.lv}, 연봉 ${money(salary(m.lv,year))}`);}
 if(m.p>NEED)m.p=NEED;return out;}
const ready=(m,cap)=>m.p>=NEED&&m.lv<cap&&!(m.lv%2);
function promote(m,cap){if(!ready(m,cap))return false;m.p-=NEED;m.lv++;m.gift++;return true;}
/* h:{ids, title(id), setTitle(id,직급), label, did(id), team(id), kpi(id), now, ready, report(id,글), notify, esc, codes, name, quote(code), seats(), sit(자리,id), wear(id), changed, cheer(id)} */
function create(h){const esc=h.esc;let all={};const start={};
 const load=()=>{let d={};try{d=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch(_){}all={};for(const id of h.ids){start[id]??=rankOf(h.title(id));all[id]=clean(d[id],start[id]);h.setTitle(id,RANKS[start[id]][0],RANKS[rankAt(all[id].lv)][0]);}};
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(all));}catch(_){}h.changed();},year=()=>+h.now().day.slice(0,4),cap=id=>top(start[id]);
 function tick(){if(!h.ready())return;const day=h.now().day,before=JSON.stringify(all);for(const id of h.ids){const l=grow(all[id],{day,did:h.did(id),team:h.team?.(id)||0,kpi:h.kpi(id),year:year(),cap:cap(id)});if(l.length)h.report(id,`${l.join(' · ')}`);}if(JSON.stringify(all)!==before)save();}
 const held=id=>h.kpi(id)==='미달';
 function line(id){const m=all[id];if(!m)return '';const up=ready(m,cap(id)),max=m.lv>=cap(id),y=String(year()),got=m.bonus.filter(b=>b.q.startsWith(y)).reduce((s,b)=>s+b.won,0),free=h.codes().filter(c=>!m.stocks.includes(c)),seats=m.gift?h.seats():[];
  return `<section class="pay"><div class="pay-top"><b>Lv ${m.lv}</b><span>${RANKS[rankAt(m.lv)][0]}</span><span>연봉 ${money(salary(m.lv,year()))}</span>${got?`<span>올해 성과급 ${money(got)}</span>`:''}<div class="pay-bar" role="img" aria-label="경험치 ${m.p} / ${NEED}"><i style="width:${max?100:m.p/NEED*100}%"></i></div><small>${max?'가장 높은 레벨':`${m.p} / ${NEED}`}</small>${up?held(id)?'<em>KPI 미달로 승진 보류</em>':`<button type="button" class="button primary" data-pay="up">${RANKS[rankAt(m.lv+1)][0]} 승진 결재</button>`:''}</div>
   ${m.gift?`<div class="pay-gift"><span>보상 ${m.gift}개</span>${m.slots<STOCKS?'<button type="button" class="button" data-pay="slot">담당 종목 늘리기</button>':''}${seats.length?`<label>지정석 <select data-pay-seat><option value="">고르기</option>${seats.map(s=>`<option value="${esc(s.id)}">${esc(s.no)}</option>`).join('')}</select></label>`:''}<button type="button" class="button" data-pay="wear">옷과 장비</button></div>`:''}
   ${m.slots?`<div class="pay-stocks"><span>담당 종목</span>${m.stocks.slice(0,m.slots).map(c=>{const q=h.quote(c);return `<span><button type="button" class="symbol-link" data-pay-open="${c}">${esc(h.name(c))}</button>${q==null?'':` <b class="${q>0?'up':q<0?'down':''}">${q>0?'+':''}${q.toFixed(2)}%</b>`}<button type="button" class="pay-x" data-pay-drop="${c}" aria-label="${esc(h.name(c))} 빼기">×</button></span>`;}).join('')}${m.stocks.length<m.slots&&free.length?`<select data-pay-add aria-label="담당 종목 더하기"><option value="">종목 고르기</option>${free.map(c=>`<option value="${c}">${esc(h.name(c))}</option>`).join('')}</select>`:''}</div>`:''}</section>`;}
 const spend=(id,say)=>{all[id].gift--;save();h.notify(say);h.cheer(id);};
 // 카드 안의 단추와 고르기. 처리했으면 true
 function act(id,e){const m=all[id],b=e.target.closest('button')?.dataset||{},s=e.target;if(!m)return false;
  if(e.type==='change'){if(!s.value)return false;if(s.dataset.payAdd!==undefined){if(m.stocks.length<m.slots){m.stocks.push(s.value);save();}return true;}if(s.dataset.paySeat!==undefined&&m.gift){const no=h.sit(s.value,id);if(no)spend(id,`${h.label(id)} 지정석을 ${no}로 정했습니다`);return true;}return false;}
  if(b.pay==='up'){if(held(id)||!promote(m,cap(id)))return true;h.setTitle(id,'',RANKS[rankAt(m.lv)][0]);save();h.report(id,`${RANKS[rankAt(m.lv)][0]}으로 승진했습니다. 연봉 ${money(salary(m.lv,year()))}`.replace('리으로','리로'));h.cheer(id);return true;}
  if(b.pay==='slot'&&m.gift&&m.slots<STOCKS){m.slots++;spend(id,'담당 종목을 하나 더 맡길 수 있습니다');return true;}if(b.pay==='wear'&&m.gift){h.wear(id);spend(id,'고른 옷과 장비는 저장하면 바로 입습니다');return true;}
  if(b.payOpen){h.open(b.payOpen);return true;}if(b.payDrop){m.stocks=m.stocks.filter(c=>c!==b.payDrop);save();return true;}return false;}
 // 비서실장에게 맡겼을 때: 승진은 KPI 미달이 아니면 결재하고, 보상은 담당 종목 칸부터
 function auto({up,gift}){const out=[];for(const id of h.ids){const m=all[id];if(up&&ready(m,cap(id))&&!held(id)&&promote(m,cap(id))){h.setTitle(id,'',RANKS[rankAt(m.lv)][0]);out.push(`${h.label(id)} ${RANKS[rankAt(m.lv)][0]} 승진`);h.cheer(id);}if(gift&&m.gift&&m.slots<STOCKS){m.slots++;m.gift--;out.push(`${h.label(id)} 담당 종목 칸 늘림`);}}if(out.length)save();return out;}
 const waiting=()=>h.ids.filter(id=>all[id]&&(all[id].gift||ready(all[id],cap(id))&&!held(id)));
 function paint(el){if(!el)return;const y=year(),rows=[...h.ids].sort((a,b)=>all[b].lv-all[a].lv),sum=rows.reduce((s,id)=>s+salary(all[id].lv,y),0),raise=CPI[y-1];
  const html=`<div class="table-scroll"><table class="review-table"><thead><tr><th>직원</th><th>직급</th><th>레벨</th><th>연봉</th><th>월급</th><th>올해 성과급</th><th>경험치</th></tr></thead><tbody>${rows.map(id=>{const m=all[id],s=salary(m.lv,y),b=m.bonus.filter(x=>x.q.startsWith(y+'')).reduce((a,x)=>a+x.won,0);return `<tr data-pay-row="${id}"><td><b>${esc(h.label(id))}</b></td><td>${RANKS[rankAt(m.lv)][0]}</td><td>${m.lv}</td><td>${money(s)}</td><td>${money(Math.round(s/12))}</td><td>${b?money(b):'—'}</td><td>${m.lv>=cap(id)?'—':`${m.p} / ${NEED}`}</td></tr>`;}).join('')}<tr><td><b>합계</b></td><td></td><td></td><td><b>${money(sum)}</b></td><td>${money(Math.round(sum/12))}</td><td></td><td></td></tr></tbody></table></div>
   <details class="small-note"><summary>금액과 경험치 기준</summary><p>세전 금액이며 실제 돈이나 계좌와 관계없습니다. 사원은 300인 이상 회사의 대졸 초임 평균(경총), 대리부터 부장까지는 한국노동연구원 직급별 임금의 배율로 셈했습니다. 본부장 연봉과 성과급(KPI를 달성한 분기에 한 달 치)은 가정입니다.</p><p>해마다 1월에 앞 해 소비자물가만큼 올립니다. 2026년 2.7%, 2027년 2.4%(한국은행 2026년 11월 전망)${raise?`. 올해는 ${raise}% 올린 금액입니다`:''}${y>BASE&&!raise?'. 앞 해 물가가 아직 들어오지 않아 올리지 않았습니다':''}.</p><p>경험치는 그날 한 일 하나에 2, 하루 ${DAY}까지, KPI를 달성한 달에 ${KPI}입니다. 편한 사이인 동료와 함께 회의한 날은 1, 잘 맞는 사이면 ${TEAM}를 더 받습니다. ${NEED}이 차면 레벨이 오르고, 직급이 바뀌는 레벨은 대표 결재가 필요합니다.</p></details>`;if(el.dataset.html!==html&&!el.querySelector('details[open]')){el.innerHTML=html;el.dataset.html=html;}}
 load();setInterval(()=>{if(!document.hidden)tick();},30000);
 return {auto,line,act,paint,tick,waiting,reload:load,level:id=>all[id]?.lv,due:id=>ready(all[id],cap(id))&&!held(id)?'승진 결재':`보상 ${all[id].gift}개`};}
return {KEY,NEED,RANKS,CPI,rankOf,rankAt,first,salary,money,clean,grow,ready,promote,top,prices,create};
});
