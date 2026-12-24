/* 대표실 — 대표가 보고 정하는 곳. 대표 차트, 오늘 숫자, 직원 부르기, 결재할 것, 부서 상태를 한 화면에 둠.
   사옥(로고) 화면은 회사 전체를 훑는 곳, 부서 화면은 실무를 자세히 보는 곳. 여기는 글 대신 색·점·막대로 보이고 누르면 자세한 화면으로 감.
   어디서든 종목과 직원을 찾는 검색, 차트 위 기업 줄도 여기서 만듦. 주문을 넣는 기능은 없음 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanBoss=api;})(globalThis,function(){
'use strict';
// 대표실 조직도에 적는 맡은 일. 한눈에 읽히게 여섯 글자 안팎
const JOB={hunt:'종목 찾기',chart:'차트',scout:'해외 차트',past:'과거 시장',value:'기업 분석',flow:'수급 · 뉴스',trend:'해외 뉴스',lead:'회의 결론',trade:'체결 확인',risk:'위험 · 손절',audit:'채점 · 복기',tester:'프로그램 점검',sec:'일정'},RANK=['본부장','부장','차장','과장','대리','주임'];
const COOL=3,REST=2,DAYMS=864e5,ms=d=>Date.UTC(+d.slice(0,4),+d.slice(4,6)-1,+d.slice(6,8));
/* 연속 손실. deals: 끝난 거래 {to, ret}. 끝난 순서로 마지막부터 잇달아 진 횟수를 세고, 마지막 거래가 REST일보다 오래됐으면 말하지 않음 */
function cool(deals,day){const D=deals.filter(t=>t.to&&Number.isFinite(t.ret)).sort((a,b)=>a.to<b.to?-1:a.to>b.to?1:0);let n=0,sum=0;for(let i=D.length-1;i>=0&&D[i].ret<0;i--){n++;sum+=D[i].ret;}
 return n>=COOL&&(ms(day)-ms(D.at(-1).to))/DAYMS<=REST+(new Date(ms(day)).getUTCDay()===1?2:0)?{n,avg:sum/n,last:D.at(-1).to}:null;}
/* 검색. 이름 앞이 맞는 것 > 이름 안에 있는 것 > 코드 */
const flat=s=>String(s).toLowerCase().replace(/\s/g,'');
function search(q,stocks,people,n=8){q=flat(q);if(!q)return {stocks:[],people:[]};const rank=x=>{const a=flat(x.name);return a===q?0:a.startsWith(q)?1:a.includes(q)?2:String(x.code||'').startsWith(q.toUpperCase())?3:9;};
 const pick=l=>l.map(x=>[rank(x),x]).filter(x=>x[0]<9).sort((a,b)=>a[0]-b[0]||a[1].name.length-b[1].name.length).map(x=>x[1]);return {stocks:pick(stocks).slice(0,n),people:people.filter(p=>flat(p.name).includes(q)||flat(p.team).includes(q)).slice(0,5)};}
/* 기업 줄에 넣을 값. info: /krx/info, flow: /krx/flow items(최근 날이 앞) */
function firm(info,flow,price){if(!info||info.error)return null;const at=info.high52>info.low52&&price>0?Math.max(0,Math.min(100,(price-info.low52)/(info.high52-info.low52)*100)):null,sum=k=>flow?.length>=5?flow.slice(0,5).reduce((s,r)=>s+(+r[k]||0),0):null;
 return {sector:info.sector||'',cap:info.cap||0,per:info.per>0?+info.per:null,pbr:info.pbr>0?+info.pbr:null,roe:info.per>0&&info.pbr>0?info.pbr/info.per*100:null,loss:info.per<0,at,foreign:sum('foreign'),inst:sum('inst')};}
/* h: {esc, money, name, price(code), won(원), selected(), stocks(), people(), depts(), net(), held(), deals(), market(), firm(code), opinion(code), brings(id), load(id), call(id), people→{id,name,team,rank,lead}, meet(id), face(id), openStock(code), openStaff(id), openDept(page), askFirm(code), day(), report(id,글), notify, shown()} */
function create(h){const $=id=>document.getElementById(id),esc=h.esc,last={},set=(id,html)=>{if(last[id]!==html){last[id]=html;$(id).innerHTML=html;}},pc=(v,d=1)=>v==null?'—':`<b class="${v>0?'up':v<0?'down':''}">${v>0?'+':''}${v.toFixed(d)}%</b>`;
 const link=(c,n)=>`<button type="button" class="symbol-link" data-screen-open="${esc(c)}"><b>${esc(n)}</b></button>`;
 // ── 위 숫자 줄
 function top(){const n=h.net(),H=h.held(),D=h.deals().filter(t=>t.to).sort((a,b)=>a.to<b.to?-1:1).slice(-10),m=h.market();
  set('bossTop',`${h.me()}<div class="boss-tile"><small>순자산</small><strong>${n?h.money(n.net):'—'}</strong><span>${n?`평가손익 ${n.pnl==null?'—':`<b class="${n.pnl>0?'up':n.pnl<0?'down':''}">${n.pnl>0?'+':''}${h.money(n.pnl)}</b>`}`:'계좌를 조회하면 나옵니다'}</span></div>
   <div class="boss-tile"><small>보유 · 5일선</small><div class="dots">${H.map(q=>`<button type="button" data-screen-open="${esc(q.code)}" class="dot ${q.gap==null?'':q.gap<0?'bad':q.gap<1?'near':'good'}" title="${esc(q.name)} ${q.gap==null?'5일선 자료 없음':`5일선 ${q.gap>0?'+':''}${q.gap.toFixed(1)}%`}">${esc(q.name.slice(0,4))}</button>`).join('')||'<span>보유 종목 없음</span>'}</div></div>
   <div class="boss-tile"><small>끝난 거래 최근 ${D.length||10}건</small><div class="runs">${D.map(t=>`<i class="${t.ret>0?'win':'lose'}" title="${esc(t.name)} ${t.ret.toFixed(1)}%" style="height:${Math.min(26,6+Math.abs(t.ret)*1.6).toFixed(0)}px"></i>`).join('')||'<span>아직 없음</span>'}</div></div>
   <div class="boss-tile"><small>오늘 시장</small>${m?`<span>코스피 ${pc(m.kospi)} 코스닥 ${pc(m.kosdaq)}</span>${m.up+m.down?`<i class="bar2" title="오른 종목 ${m.up} · 내린 종목 ${m.down}"><em style="width:${m.up/(m.up+m.down)*100}%"></em></i>`:''}`:'<span>시세를 연결하면 나옵니다</span>'}</div>`);}
 // ── 작은 조직도: 부서 줄(상태, 누르면 부서로) 아래에 그 부서 사람(누르면 통화). 부서장이 맨 앞
 function tree(){const L=h.people(),man=p=>{const b=h.brings(p.id);return `<div class="call-face"><button type="button" data-boss-call="${p.id}" title="${esc(p.name)} ${esc(p.rank)} · ${esc(JOB[p.id]||'')}" aria-label="${esc(p.name)} 부르기"><i class="${h.load(p.id)==='많음'?'full':''}">${h.face(p.id)}</i><span><b>${esc(p.name)}</b> ${esc(p.rank)}<small>${esc(JOB[p.id]||'')}</small></span></button>${b?`<button type="button" class="ask-dot" data-boss-meet="${p.id}" title="${esc(b)} 면담을 기다림" aria-label="${esc(p.name)} 면담하기">!</button>`:''}</div>`;};
  const chief=()=>`<div class="call-face"><button type="button" data-boss-chief title="고다은 비서실장 · Claude 창을 엽니다"><i>${h.face('chief')}</i><span><b>고다은</b> 비서실장<small>Claude로 열기</small></span></button></div>`;
  set('bossTree',h.depts().map(d=>{const men=L.filter(p=>p.team===d.name).sort((a,b)=>(b.lead?1:0)-(a.lead?1:0)||RANK.indexOf(a.rank)-RANK.indexOf(b.rank));return `<section class="${men.length<2&&d.name!=='비서실'?'solo':''}"><button type="button" class="dept-line" data-boss-dept="${d.page}"><i class="lamp ${d.tone}"></i><b>${esc(d.name)}</b><span>${esc(d.text)}</span></button><div class="tree-men">${d.name==='비서실'?chief():''}${men.map(man).join('')}</div></section>`;}).join(''));}
 // ── 차트 위 기업 줄: 차트가 있는 화면 어디서나
 function firmBar(){const el=$('firmBar');if(!el.offsetParent)return;const c=h.selected();if(!c){set('firmBar','');return;}const src=h.firm(c),f=firm(src.info,src.flow,h.price(c)),o=h.opinion(c);
  set('firmBar',f?`<span class="firm-sector">${esc(f.sector||'업종 없음')}</span><span>시총 <b>${f.cap?h.won(f.cap):'—'}</b></span><span>PER <b>${f.loss?'적자':f.per?.toFixed(1)??'—'}</b></span><span>PBR <b>${f.pbr?.toFixed(2)??'—'}</b></span>${f.roe==null?'':`<span title="PBR ÷ PER로 어림한 값">ROE <b>${f.roe.toFixed(1)}%</b></span>`}${o?`<details class="firm-say"><summary>${esc(o.who)} ${esc(o.day)}</summary><p>${esc(o.text)}</p></details>`:''}<button type="button" class="text-button" data-firm-ask>기업 분석</button>`:`<span>${src.info?.error?'기업 정보를 받지 못했습니다':'기업 정보를 받는 중'}</span>`);}
 // ── 연속 손실: 막지 않고 권하기만 함
 let told='';function rest(){const c=cool(h.deals(),h.day()),key=c?`${c.last}|${c.n}`:'',el=$('restBar');let seen='';try{seen=localStorage.getItem('partisan.rest')||'';}catch(_){}el.hidden=!c||seen===key;if(el.hidden)return;
  set('restBar',`${h.face('risk')}<b>${c.n}번 잇달아 손실</b><span>평균 ${pc(c.avg)}. 오늘은 새로 사지 않고 쉬는 것을 권합니다. 보유 종목은 5일선만 보세요.</span><button type="button" class="button" data-rest="call">이야기하기</button><button type="button" class="button" data-rest="ok">알겠습니다</button>`);
  if(told!==key){told=key;h.report('risk',`최근 ${c.n}번 잇달아 손실입니다. 평균 ${c.avg.toFixed(1)}%입니다. 오늘은 새로 사지 않고 쉬는 것을 권합니다. 사더라도 평소보다 적게, 손절 자리부터 정하세요.`);}}
 // ── 어디서든 찾기
 const box=$('findAny'),list=$('findList');let rows=[],cur=0;
 function find(){const r=search(box.value,h.stocks(),h.people());rows=[...r.stocks.map(x=>({kind:'stock',id:x.code,html:`<b>${esc(x.name)}</b><small>${esc(x.code)}</small>`})),...r.people.map(p=>({kind:'staff',id:p.id,html:`<b>${esc(p.name)}</b><small>${esc(p.team)}</small>`}))];cur=0;show();}
 function show(){list.hidden=!box.value.trim();box.setAttribute('aria-expanded',!list.hidden);list.innerHTML=rows.map((r,i)=>`<button type="button" role="option" aria-selected="${i===cur}" class="${i===cur?'on':''}" data-find="${i}">${r.html}</button>`).join('')||'<p>찾는 종목이나 직원이 없습니다</p>';}
 function go(i){const r=rows[i];if(!r)return;box.value='';show();box.blur();r.kind==='stock'?h.openStock(r.id):h.openStaff(r.id);}
 box.addEventListener('input',find);box.addEventListener('keydown',e=>{if(e.isComposing)return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();cur=(cur+(e.key==='ArrowDown'?1:rows.length-1))%Math.max(1,rows.length);show();}else if(e.key==='Enter'){e.preventDefault();go(cur);}else if(e.key==='Escape'){box.value='';show();box.blur();}});
 box.addEventListener('blur',()=>setTimeout(()=>{list.hidden=true;},150));list.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-find]');if(b){e.preventDefault();go(+b.dataset.find);}});
 document.addEventListener('keydown',e=>{if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||'')&&!document.activeElement?.isContentEditable&&!document.querySelector('dialog[open]')){e.preventDefault();box.focus();}});
 $('bossPage').addEventListener('click',e=>{const t=e.target,c=t.closest('[data-boss-call]'),m=t.closest('[data-boss-meet]'),d=t.closest('[data-boss-dept]');if(t.closest('[data-me]'))h.openMe();else if(t.closest('[data-boss-chief]'))h.chief();else if(m)h.meet(m.dataset.bossMeet);else if(c)h.call(c.dataset.bossCall);else if(d)h.openDept(d.dataset.bossDept);});
 $('firmBar').addEventListener('click',e=>{if(e.target.closest('[data-firm-ask]'))h.askFirm(h.selected());});
 $('restBar').addEventListener('click',e=>{const b=e.target.closest('[data-rest]');if(!b)return;if(b.dataset.rest==='call')h.call('risk');else{const c=cool(h.deals(),h.day());try{localStorage.setItem('partisan.rest',c?`${c.last}|${c.n}`:'');}catch(_){}$('restBar').hidden=true;}});
 function paint(){firmBar();if(!h.shown())return;top();tree();}
 // 차트는 하나뿐이라 대표실과 퀀트분석부가 같은 것을 옮겨 씀
 function dock(boss){const el=$('chartPanel'),to=boss?$('bossChart'):$('workspacePage');if(el.parentElement===to)return;if(boss)to.append(el);else to.insertBefore(el,to.querySelector('.decision-panel'));const w=document.querySelector('.watch-panel');if(boss)$('bossWatch').append(w);else to.prepend(w);dispatchEvent(new Event('resize'));}
 setInterval(()=>{if(!document.hidden)paint();},3000);setInterval(()=>{if(!document.hidden)rest();},60000);setTimeout(rest,8000);
 return {paint,dock,cool:()=>cool(h.deals(),h.day()),rest};}
return {JOB,RANK,COOL,cool,search,firm,create};
});
