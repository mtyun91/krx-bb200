/* 성과 — 직원들이 대표의 지난 매매를 채점하고, 하지 않은 매매를 추적하고, 팀 모두의 KPI를 잼.
   체결 내역 조회만 하며 주문과 무관. 매매 기록은 이 기기에만 두고 설정 동기화·내보내기·노션에 넣지 않음. 모두 정해진 계산 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanKpi=api;})(globalThis,function(){
'use strict';
const DAYS=90,FEW=20,sold=r=>/매도|SELL/i.test(r.side),iso=d=>`${d.slice(0,4)}-${d.slice(4,6)}-${d.slice(6)}`,shift=(d,n)=>new Date(Date.parse(iso(d))+n*864e5).toISOString().slice(0,10).replaceAll('-',''),gap=(a,b)=>Math.round((Date.parse(iso(b))-Date.parse(iso(a)))/864e5);
const won=v=>Math.round(v).toLocaleString('ko-KR'),pc=(v,n=1)=>`${v>0?'+':''}${v.toFixed(n)}%`,mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
// 체결 내역 → 종목마다 산 때부터 다 판 때까지를 거래 하나로 묶음. 산 기록이 없는 매도는 세기만 함
function trades(rows){const open={},out=[];let orphan=0;
 for(const r of [...rows].sort((a,b)=>a.date===b.date?a.no-b.no:a.date<b.date?-1:1)){const q=+r.qty,p=+r.avg;if(!(q>0&&p>0))continue;let t=open[r.code];
  if(!sold(r)){if(!t)out.push(t=open[r.code]={id:`${r.code}-${r.date}-${r.no}`,code:r.code,name:r.name,from:r.date,to:'',credit:false,left:0,buys:[],sells:[]});t.buys.push([r.date,p,q]);t.left+=q;t.credit=t.credit||!!r.credit;continue;}
  if(!t){orphan++;continue;}const n=Math.min(q,t.left);if(n<q)orphan++;t.sells.push([r.date,p,n]);t.left-=n;if(!t.left){t.to=r.date;delete open[r.code];}}
 return {list:out,orphan};}
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0),avgOf=a=>sum(a,x=>x[1]*x[2])/sum(a,x=>x[2]);
// 거래 하나 채점. bars: 확정된 일봉, support(i): i봉까지의 구조 지지, signal(i): 그날이나 전날 종가에 맞은 매매 기준 이름, meet: 사기 전 2주 안의 회의, flow: 수급 표
function judge(t,{bars,support,signal,meet,flow}){const at=d=>bars.findIndex(b=>b.t===d),last=bars.length-1,i=at(t.from),buy=avgOf(t.buys),out={...t,buy,notes:[]};
 const now=bars[last]?.c,sellAmt=sum(t.sells,x=>x[1]*x[2]),qty=sum(t.buys,x=>x[2]);
 if(i<1)return {...out,skip:'산 날 일봉 없음'};const b=bars[i],p0=avgOf(t.buys.filter(x=>x[0]===t.from));
 if(p0>b.h*1.02||p0<b.l*.98)return {...out,skip:'주가 조정으로 비교 못 함'};
 out.pnl=sellAmt+t.left*now-buy*qty;out.ret=(out.pnl/(buy*qty))*100;out.done=!!t.to;
 // 차트: 산 자리
 const why=signal(i);out.signal=why;const sup=support(i-1),far=sup>0?(buy/sup-1)*100:null;out.notes.push(['chart',`${why.length?`매매 기준(${why.join('·')})에 맞는 자리`:'매매 기준에 없는 자리'}${far==null?'':far>=0?`. 지지에서 ${far.toFixed(1)}% 위`:'. 지지 아래에서 삼'}`,why.length?'good':'mid']);
 // 수급: 산 날까지 5거래일
 const f=(flow||[]).filter(r=>r.date<=t.from).slice(0,5);if(f.length===5){const n=sum(f,r=>(+r.foreign||0)+(+r.inst||0));out.notes.push(['flow',`사기 전 5거래일 외국인·기관 ${n>=0?'순매수':'순매도'} ${won(Math.abs(n))}주`,n>=0?'good':'bad']);}
 // 위험: 손절. 회의에서 고른 손절이 있으면 그 가격, 없으면 사기 전날의 구조 지지
 const own=meet?.decision?.side==='매수'&&+meet.decision.stop>0?+meet.decision.stop:0,stop=own||sup;if(stop>0&&stop<buy){out.stop=stop;out.stopBy=own?'회의에서 정한 손절':'구조 지지';const k=t.to?at(t.to):last,j=bars.findIndex((x,n)=>n>=i&&n<=k&&x.c<stop);
  if(j<0){out.kept='none';out.notes.push(['risk',`${out.stopBy} ${won(stop)}원이 깨진 적 없음`,'good']);}
  else if(k<=j+1){out.kept=t.to?'yes':'now';out.notes.push(['risk',t.to?`${out.stopBy} ${won(stop)}원이 깨지고 바로 정리함`:`${out.stopBy} ${won(stop)}원이 깨짐. 지금 정할 때`,t.to?'good':'bad']);}
  else{const day=bars[j+1].t,ref=bars[j+1].o;out.kept='late';out.lateDays=k-j;out.lateCost=sum(t.sells.filter(x=>x[0]>day),x=>(ref-x[1])*x[2])+t.left*(ref-now);out.notes.push(['risk',`${out.stopBy} ${won(stop)}원이 깨진 뒤 ${out.lateDays}거래일 ${t.to?'늦게 정리':'째 보유'}. ${out.lateCost>0?`${won(out.lateCost)}원 더 잃음`:`결과는 ${won(-out.lateCost)}원 나음`}`,'bad']);}}
 else out.notes.push(['risk',sup>0?'지지 아래에서 사서 손절 기준 없음':'손절 기준을 계산할 자료 없음','mid']);
 // 매매: 체결가와 그날 평균 가격
 const edge=(x,s)=>{const d=bars[at(x[0])];if(!d)return null;const m=(d.h+d.l+d.c)/3;return s*(m-x[1])/m*100;},e=[...t.buys.map(x=>[edge(x,1),x[1]*x[2]]),...t.sells.map(x=>[edge(x,-1),x[1]*x[2]])].filter(x=>x[0]!=null);
 if(e.length){out.edge=sum(e,x=>x[0]*x[1])/sum(e,x=>x[1]);out.notes.push(['trade',`체결가가 그날 평균보다 ${Math.abs(out.edge).toFixed(1)}% ${out.edge>=0?'유리':'불리'}`,out.edge>=0?'good':'bad']);}
 // 본부장: 회의 결론과 맞았는지
 const c=meet?.kind||'';out.team=c;out.notes.push(['lead',c?`${+meet.day.slice(4,6)}월 ${+meet.day.slice(6)}일 회의 결론은 ${c}${c==='괜찮음'?'':'인데 삼'}`:'사기 전 2주 안에 회의 없음',c==='괜찮음'?'good':'mid']);
 // 성과평가: 판 뒤
 if(t.to){const k=at(t.to);if(k>=0&&k+5<=last){out.after=(bars[k+5].c/avgOf(t.sells)-1)*100;out.notes.push(['audit',`판 뒤 5거래일 ${pc(out.after)}. ${out.after>=5?'일찍 팜':out.after<=-5?'잘 팖':'큰 차이 없음'}`,out.after>=5?'bad':'good']);out.final=true;}}
 return out;}
// 채점된 회의. 같은 종목·같은 기준일은 첫 회의만
function graded(list){const seen=new Set();return [...list].sort((a,b)=>a.at<b.at?-1:1).filter(m=>{if(m.grade?.ex==null)return false;const k=m.code+m.grade.from;return !seen.has(k)&&seen.add(k);});}
// 회의했지만 사지 않은 종목이 그 뒤 어떻게 됐는지. bought(code,day): 회의 뒤 열흘 안에 샀는지
function skipped(list,bought){const rows=graded(list).filter(m=>m.kind&&!bought(m)),pack=a=>({n:a.length,avg:mean(a.map(m=>m.grade.ex)),rose:a.filter(m=>m.grade.ex>=5).length,fell:a.filter(m=>m.grade.ex<=-5).length});
 return {rows,team:pack(rows.filter(m=>m.kind!=='괜찮음')),boss:pack(rows.filter(m=>m.kind==='괜찮음'))};}
const GOAL={hit:55,stop:90,job:90};
// 사람마다 하나씩. 값과 표본, 앞 90일 값
function measure({day,list,deals,plans,trend}){const part=(from,to)=>{const inn=d=>d>from&&d<=to,G=graded(list).filter(m=>inn(m.day)),says=(who,only)=>{const a=G.map(m=>[m.items.find(o=>o.who===who)?.stance,m.grade.ex]).filter(([s])=>s==='반대'||s==='찬성'&&!only);return {n:a.length,ok:a.filter(([s,x])=>s==='찬성'?x>0:x<0).length};};
  const T=deals.filter(t=>!t.skip&&inn(t.to||t.from)),cut=T.filter(t=>t.kept==='yes'||t.kept==='late'),ed=T.filter(t=>t.edge!=null),due=list.filter(m=>inn(m.day)&&gap(m.day,day)>=12&&!m.grade?.void),past=plans.filter(p=>p.day&&p.day<day&&inn(p.day)),good=G.filter(m=>m.kind==='괜찮음'),bad=G.filter(m=>m.kind==='제외'),wd=trend.week.filter(inn);
  const rate=(ok,n)=>({n,v:n?ok/n*100:null}),hit=(w,o)=>{const x=says(w,o);return rate(x.ok,x.n);};
  return {team:{n:Math.min(good.length,bad.length),v:good.length&&bad.length?mean(good.map(m=>m.grade.ex))-mean(bad.map(m=>m.grade.ex)):null},boss:rate(cut.filter(t=>t.kept==='yes').length,cut.length),hunt:hit('scout'),chart:hit('chart'),flow:hit('flow'),risk:hit('risk',true),lead:hit('lead'),trade:{n:ed.length,v:mean(ed.map(t=>t.edge))},audit:rate(due.filter(m=>m.grade&&m.reviewed).length,due.length),trend:rate(wd.filter(d=>trend.did.has(d)).length,wd.length),sec:rate(past.filter(p=>p.done).length,past.length)};};
 const a=part(shift(day,-DAYS),day),b=part(shift(day,-2*DAYS),shift(day,-DAYS));
 return [['team','괜찮음과 제외 종목의 수익 차이',0,'p',10],['boss','손절을 제때 지킨 비율',GOAL.stop,'%',5],['hunt','찾아온 종목이 지수를 이긴 비율',GOAL.hit,'%',FEW],['chart','찬성·반대가 맞은 비율',GOAL.hit,'%',FEW],['flow','찬성·반대가 맞은 비율',GOAL.hit,'%',FEW],['risk','반대한 종목이 지수보다 못한 비율',GOAL.hit,'%',FEW],['lead','최종 결론이 맞은 비율',GOAL.hit,'%',FEW],['trade','대표 주문의 체결가 (그날 평균 대비)',0,'d',10],['audit','회의 채점과 복기를 마친 비율',GOAL.job,'%',5],['trend','평일에 동향을 정리한 비율',GOAL.job,'%',5],['sec','지난 일정을 마친 비율',GOAL.job,'%',5]]
  .map(([who,label,goal,unit,need])=>{const x=a[who],enough=x.n>=need;return {who,label,goal,unit,need,n:x.n,v:x.v,prev:b[who].n>=need?b[who].v:null,state:x.v==null?'자료 없음':!enough?'표본 부족':x.v>=goal?'달성':'미달'};});}
const show=(v,u)=>v==null?'—':u==='%'?`${Math.round(v)}%`:u==='p'?`${v>0?'+':''}${v.toFixed(1)}%p`:pc(v,2),goalText=k=>k.unit==='%'?`${k.goal}% 이상`:'0보다 위';
// 대표 매매 요약. 수수료와 세금은 빼기 전
function summary(deals){const c=deals.filter(t=>!t.skip&&t.done),w=c.filter(t=>t.pnl>0),up=sum(w,t=>t.pnl),dn=-sum(c.filter(t=>t.pnl<0),t=>t.pnl),late=deals.filter(t=>t.kept==='late');return {n:c.length,win:c.length?w.length/c.length*100:null,ratio:dn>0?up/dn:null,ret:mean(c.map(t=>t.ret)),late:late.length,cost:sum(late,t=>t.lateCost),sig:c.filter(t=>t.signal?.length).length};}
// h: {store,request,escape,now,weekday,open,ready,account,load(code)→{bars,support,signal},meetings,loaded,plans,feed,classify,name,label,report,notify,changed,visible}
function create(h){const $=id=>document.getElementById(id),esc=h.escape,KEY='partisan.kpi',blank=()=>({id:'',done:'',rows:[],deals:[],orphan:0,trend:[],since:''});
 let s=(()=>{try{const d=JSON.parse(h.store.getItem(KEY)||'null');return d&&Array.isArray(d.rows)&&Array.isArray(d.deals)?{...blank(),...d}:blank();}catch(_){return blank();}})(),busy='',rest=0,error='';
 const save=()=>{try{h.store.setItem(KEY,JSON.stringify(s));}catch(_){}},acct=()=>{const a=h.account();return a.status?.available&&a.status.acctOk===true&&a.balance?`${a.status.env}:${a.status.acct}`:'';},mine=()=>{const id=acct();return !id||s.id===id?s.deals:[];};
 const closed=()=>{const k=h.now();return h.weekday()&&k.min<940?shift(k.day,-1):k.day;},quiet=()=>{const k=h.now();return !h.open()&&(!h.weekday()||k.min<530||k.min>=940);};
 const meetings=()=>h.meetings().map(m=>({...m,kind:h.classify(m)}));
 const bought=m=>mine().some(t=>t.code===m.code&&t.buys.some(([d])=>d>=m.day&&gap(m.day,d)<=10));
 function seeTrend(){const day=h.now().day;if(!s.since)s.since=day;for(const f of h.feed())if(f.who==='trend'&&!f.me&&/^동향을 정리/.test(f.text)&&!s.trend.includes(f.day))s.trend.push(f.day);s.trend=s.trend.slice(-250);}
 function rows(){seeTrend();const day=h.now().day,week=[];for(let d=s.since>shift(day,-2*DAYS)?s.since:shift(day,-2*DAYS);d<day;d=shift(d,1))if(!(globalThis.PartisanDays||require('./days.js')).rest(d))week.push(d);return measure({day,list:meetings(),deals:mine(),plans:h.plans(),trend:{week,did:new Set(s.trend)}});}
 async function run(hand=false){const id=acct();if(busy||!h.ready())return;if(!id){if(hand)h.notify('나무증권 계좌를 먼저 조회하세요');return;}if(!quiet()){if(hand)h.notify('매매 채점은 장이 끝난 뒤 15시 40분부터 합니다');return;}
  busy='체결 내역 조회 중';error='';paint();const old=s.id===id?s:{...blank(),trend:s.trend,since:s.since},day=h.now().day,done=closed(),keep=x=>acct()===id&&x;
  try{if(!h.loaded())await h.fetch();if(!h.loaded())throw Error('회의 기록을 받지 못했습니다');if(!keep(true))return;const start=old.done?shift(old.done,-3):shift(day,-DAYS-2),got=new Map(old.rows.map(r=>[r.date+'|'+r.no,r]));
   for(let a=start;a<=day;a=shift(a,31)){const to=shift(a,30)<day?shift(a,30):day,r=await h.request('/trade/history',{from:a,to});if(!keep(true))return;for(const x of r.items||[])if(x.date<=done)got.set(x.date+'|'+x.no,{date:x.date,no:x.no,code:x.code,name:x.name,side:x.side,qty:x.qty,avg:x.avg,credit:!!x.credit});}
   const all=[...got.values()].filter(r=>r.date>shift(day,-400)),{list,orphan}=trades(all),M=meetings(),was=new Map(old.deals.map(t=>[t.id,t])),deals=[];let fresh=0,miss=0;
   for(const t of list){const o=was.get(t.id);if(o?.final&&t.to===o.to){deals.push(o);continue;}busy=`${t.name||h.name(t.code)} 매매 확인 중`;paint();
    let d=null;try{d=await h.load(t.code,done);}catch(_){}if(!keep(true))return;if(!d){miss++;if(o)deals.push(o);continue;}
    let flow=o?.flow;if(!flow&&gap(t.from,day)<=25)try{flow=((await h.request('/krx/flow',{code:t.code})).items||[]).filter(r=>r.date<=t.from).slice(0,5).map(r=>({date:r.date,foreign:r.foreign,inst:r.inst}));}catch(_){}
    const meet=M.filter(m=>m.code===t.code&&m.kind&&(m.day<t.from||m.day===t.from&&m.at.slice(11,16)<'15:30')&&gap(m.day,t.from)<=14).sort((a,b)=>a.at<b.at?1:-1)[0],x=judge(t,{...d,meet,flow});if(flow)x.flow=flow;if(t.to&&!o?.to)fresh++;deals.push(x);}
   if(!keep(true))return;s={...old,id,done:miss?old.done:done,rows:all,deals:deals.sort((a,b)=>(a.to||'9')<(b.to||'9')?1:-1),orphan};seeTrend();save();
   if(miss)throw Error(`${miss}종목은 일봉을 받지 못했습니다`);if(fresh)h.report('audit',`대표 매매 ${fresh}건을 팀이 채점했습니다. 성과평가부에서 보실 수 있습니다.`);}
  catch(e){error=e.message==='not found'?'중계기를 최신으로 업데이트하면 표시됩니다':e.message;rest=Date.now()+600000;if(hand)h.notify('매매 채점을 마치지 못했습니다 · '+error);}
  finally{busy='';paint();h.changed();}}
 const tone={good:'g',bad:'b',mid:''},pill=k=>`<em class="kpi-state ${k.state==='달성'?'ok':k.state==='미달'?'low':''}">${k.state}</em>`,who=id=>id==='team'?'팀 전체':id==='boss'?'대표':h.label(id);
 function paint(){if(!h.visible())return;$('kpiRun').disabled=!!busy;$('kpiState').textContent=busy||(error?`마지막 채점 실패 · ${error}`:s.done&&mine()===s.deals?`${+s.done.slice(4,6)}월 ${+s.done.slice(6)}일까지 채점함`:'계좌를 조회하면 장이 끝난 뒤 채점');
  const on=h.loaded();if(!on){for(const id of ['kpiBody','missBody'])$(id).innerHTML='<div class="empty-note">회의 기록을 불러오면 표시됩니다.</div>';}
  else{$('kpiBody').innerHTML=`<div class="table-scroll"><table class="review-table kpi-table"><thead><tr><th>누구</th><th>KPI</th><th>최근 90일</th><th>목표</th><th>앞 90일</th><th>표본</th><th>상태</th></tr></thead><tbody>${rows().map(k=>`<tr data-kpi="${k.who}"><td><b>${esc(who(k.who))}</b></td><td>${k.label}</td><td><b>${show(k.v,k.unit)}</b></td><td>${goalText(k)}</td><td>${show(k.prev,k.unit)}</td><td>${k.n} / ${k.need}</td><td>${pill(k)}</td></tr>`).join('')}</tbody></table></div>`;
   const m=skipped(meetings().filter(x=>gap(x.day,h.now().day)<=DAYS),bought),box=(t,x)=>`<div><span>${t}</span><b>${x.n}건</b><small>${x.n?`지수 대비 평균 ${show(x.avg,'p')} · 5%p 넘게 오름 ${x.rose} · 내림 ${x.fell}`:'채점된 회의 없음'}</small></div>`;
   $('missBody').innerHTML=`<div class="score-grid two">${box('팀이 거른 종목',m.team)}${box('팀은 괜찮다고 했지만 사지 않은 종목',m.boss)}</div>${m.rows.length?`<div class="table-scroll"><table class="review-table"><thead><tr><th>종목</th><th>팀 결론</th><th>5거래일 뒤 지수 대비</th><th>결과</th></tr></thead><tbody>${[...m.rows].sort((a,b)=>Math.abs(b.grade.ex)-Math.abs(a.grade.ex)).slice(0,30).map(x=>`<tr><td><button type="button" class="symbol-link" data-lab-meet="${esc(x.id)}"><b>${esc(x.name)}</b><small>${iso(x.day)}</small></button></td><td>${x.kind}</td><td class="${x.grade.ex>0?'up':'down'}">${show(x.grade.ex,'p')}</td><td>${x.grade.ex>=5?'놓침':x.grade.ex<=-5?'잘 피함':'큰 차이 없음'}</td></tr>`).join('')}</tbody></table></div>`:''}${mine().length?'':'<p class="small-note">실제 매매를 채점하기 전이라 산 종목이 섞여 있을 수 있습니다.</p>'}`;}
  const D=mine(),z=summary(D),cell=(k,v,c='')=>`<div><span>${k}</span><b class="${c}">${v}</b></div>`;
  $('dealBody').innerHTML=D.length?`<div class="score-grid">${cell('끝난 거래',z.n+'건')}${cell('이긴 비율',show(z.win,'%'))}${cell('번 돈 ÷ 잃은 돈',z.ratio==null?'—':z.ratio.toFixed(2)+'배')}${cell('거래당 평균',z.ret==null?'—':pc(z.ret),z.ret>0?'up':z.ret<0?'down':'')}${cell('늦은 손절',z.late+'건')}${cell('늦어서 더 잃은 돈',z.late?won(z.cost)+'원':'—')}</div>${D.slice(0,60).map(t=>`<details class="deal"><summary><b>${esc(t.name||h.name(t.code))}</b><small>${iso(t.from)} ~ ${t.to?iso(t.to):'보유 중'}${t.credit?' · 신용':''}</small>${t.skip?`<span>${t.skip}</span>`:`<span class="${t.pnl>0?'up':t.pnl<0?'down':''}">${pc(t.ret)} · ${t.pnl>0?'+':''}${won(t.pnl)}원</span>`}</summary>${t.notes.map(([w,x,c])=>`<p class="${tone[c]}"><b>${esc(h.label(w))}</b>${esc(x)}</p>`).join('')}${h.diary(t)}</details>`).join('')}<p class="small-note">수수료와 세금을 빼기 전입니다.${s.orphan?` 산 기록이 조회 기간 밖인 매도 ${s.orphan}건은 뺐습니다.`:''}</p>`:`<div class="empty-note">${busy?esc(busy):'채점한 매매가 없습니다.'}</div>`;}
 setInterval(()=>{if(!busy&&Date.now()>rest&&h.loaded()&&acct()&&quiet()&&h.ready()&&!(s.id===acct()&&s.done===closed()))run().catch(()=>{});},20000);
 return {paint,run,state:id=>h.loaded()?rows().find(x=>x.who===id)?.state||'':'',deals:()=>s.done&&mine()===s.deals?s.deals:null,line(id){const k=h.loaded()&&rows().find(x=>x.who===id);return k?`<h3>KPI</h3><div class="kpi-line"><span>${k.label}</span><b>${show(k.v,k.unit)}</b><small>목표 ${goalText(k)} · 표본 ${k.n} / ${k.need}</small>${pill(k)}</div>`:'';},
  // AI 에게는 비율만. 대표 매매는 보유·잔고 보내기를 켠 때만
  facts:own=>rows().filter(k=>own||!['boss','trade'].includes(k.who)).map(k=>({누구:who(k.who),KPI:k.label,값:show(k.v,k.unit),목표:goalText(k),표본:k.n,상태:k.state}))};}
return {trades,judge,graded,skipped,measure,summary,create};
});
