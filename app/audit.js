/* 업무 순서 점검 — 성과평가부가 회의·결정·매매·복기 기록을 일의 순서대로 대조해 빠진 곳을 세고, 추가할 일을 적음.
   모두 정해진 계산이고 AI를 부르지 않음. 지시와 할 일은 대표가 누를 때만 들어가며 주문과 무관 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanAudit=api;})(globalThis,function(){
'use strict';
const DAYS=30,BOOK=12,iso=d=>`${d.slice(0,4)}-${d.slice(4,6)}-${d.slice(6)}`,shift=(d,n)=>new Date(Date.parse(iso(d))+n*864e5).toISOString().slice(0,10).replaceAll('-',''),gap=(a,b)=>Math.round((Date.parse(iso(b))-Date.parse(iso(a)))/864e5);
// 하루 일의 순서: [이름, 담당, 다음 단계로 넘기는 것]. 담당은 app/persona.js 의 FLOW 와 같음(시험이 비교)
const STEPS=[['ready','준비하기',['lead'],'장 전·장 마감 회의의 판단'],['find','찾기',['hunt'],'오늘 볼 종목'],['think','따지기',['chart','value','flow','risk'],'찬성·반대와 근거'],['decide','정하기',['lead'],'결론과 손절 가격'],['boss','대표 결정',['boss'],'매수·매도·관망'],['confirm','확인하기',['trade'],'체결 여부'],['review','돌아보기',['audit','tester'],'채점과 복기'],['next','다음에 반영',['audit'],'승인된 교훈']];
const ROLE={chart:'차트',flow:'수급·뉴스',risk:'위험'};
/* 빠진 곳 세기. due(m): 그 회의 뒤에 매매 기준의 신호가 났는지(모르면 true), deals: 채점한 대표 매매(없으면 null), classify·split: 회의 분류와 의견 읽기
   돌려주는 값마다 n 빠진 건수, of 살펴본 건수, prev 앞 30일 [n, of], to 지시받을 직원('' 이면 대표 할 일), add 추가할 일, own 대표 매매가 드러나는 항목 */
function check({day,list,briefs,notes,deals,classify,split,due=()=>true}){
 const part=(from,to)=>{const inn=d=>d>from&&d<=to,M=list.filter(m=>inn(m.day)&&!m.stopped),out={},put=(id,all,bad)=>{const x=all.filter(bad);out[id]={n:x.length,of:all.length,at:x.filter(m=>m.items).slice(0,3).map(m=>({id:m.id,name:m.name}))};},at=(m,w)=>m.items.find(o=>o.who===w),old=M.filter(m=>m.day<day);
  // 기록이 있는 날만 셈. 휴장일과 프로그램을 켜지 않은 날은 알 수 없음
  const B=briefs.filter(b=>inn(b.day)&&!b.stopped),days=[...new Set([...old,...B].map(x=>x.day))].filter(d=>d<day&&!(globalThis.PartisanDays||require('./days.js')).rest(d));
  for(const k of ['pre','close'])put(k,days,d=>!B.some(b=>b.day===d&&b.kind===k));
  put('scout',M,m=>!at(m,'scout')||!!at(m,'scout').error);
  put('fail',M,m=>['chart','flow','risk','lead'].some(w=>!at(m,w)||at(m,w).error));
  for(const w in ROLE)put('blank_'+w,M.filter(m=>at(m,w)&&!at(m,w).error),m=>!at(m,w).stance);
  put('nodata',M.filter(m=>Array.isArray(m.news)||Array.isArray(m.flow)),m=>!m.news?.length||!m.flow?.length);
  const L=M.filter(m=>at(m,'lead')&&!at(m,'lead').error);put('blank_lead',L,m=>!at(m,'lead').stance);
  put('stop',L.filter(m=>at(m,'lead').stance==='찬성'),m=>!split(at(m,'lead').text).choices.some(c=>c.side==='매수'&&c.stop>0&&c.stop<c.entry));
  put('pick',old.filter(m=>classify(m)==='괜찮음'&&due(m)),m=>!m.decision&&!deals?.some(t=>t.code===m.code&&t.buys?.some(([d])=>d>=m.day&&gap(m.day,d)<=10)));
  if(deals){const T=deals.filter(t=>!t.skip&&inn(t.from));put('nomeet',T,t=>!t.team&&!t.signal?.length);put('late',deals.filter(t=>!t.skip&&inn(t.to||t.from)&&t.kept),t=>t.kept==='late'||t.kept==='now');
   put('fill',M.filter(m=>m.decision?.side==='매수'&&gap(m.day,day)>10),m=>!deals.some(t=>t.code===m.code&&t.buys.some(([d])=>d>=m.day&&gap(m.day,d)<=10)));}
  // 5거래일 뒤 채점이므로 연휴를 넣어 12일이 지난 회의부터
  put('grade',M.filter(m=>gap(m.day,day)>=12),m=>!m.grade);
  const G=M.filter(m=>m.grade?.ex!=null);put('review',G,m=>!m.reviewed);
  put('lost',G.filter(m=>m.review?.next),m=>!notes.some(n=>n.meeting===m.id));return out;};
 const now=part(shift(day,-DAYS),day),was=part(shift(day,-2*DAYS),shift(day,-DAYS)),lessons=notes.filter(n=>n.kind==='lesson'),state=(n,of)=>({n,of,at:[]});
 now.wait=state(lessons.filter(n=>!n.on).length,lessons.length);
 const over=['chart','flow','risk','lead'].map(w=>[w,notes.filter(n=>n.on&&n.who===w).length]);now.book=state(over.filter(x=>x[1]>BOOK).length,over.filter(x=>x[1]).length);
 // [번호, 단계, 무게, 빠진 것, 지시받을 직원, 추가할 일, 대표 매매가 드러나는지]
 const ALL=[['late','boss',9,'손절 가격이 깨졌는데 바로 정리하지 않은 매매','','손절 가격이 깨진 매매를 다시 보고, 다음 매수부터 가격 알림을 같이 걸기',1],['nomeet','boss',8,'신호도 회의도 없이 산 매매','','매매 기준 신호가 났거나 회의에서 본 종목만 사기',1],['stop','decide',8,'손절 가격 없이 찬성한 결론','lead','찬성 결론에는 매수 가격보다 낮은 손절 가격이 있는 매수 선택지를 꼭 하나 넣어'],
  ['fail','think',7,'직원 답이 빠진 채 끝난 회의','','직원 답이 빠진 회의를 다시 열고 AI 연결과 사용 한도 확인하기'],['blank_risk','think',7,'위험 담당의 찬반이 빠진 회의','risk','첫 줄에 찬성·중립·반대와 확신 숫자를 정해진 형식으로 꼭 적어'],['blank_lead','decide',7,'결론이 찬성·중립·반대로 정해지지 않은 회의','lead','첫 줄에 찬성·중립·반대와 확신 숫자를 정해진 형식으로 꼭 적어'],
  ['pick','boss',6,'괜찮다고 한 종목에 신호가 났는데 정하지 않은 회의','','대표실 결재할 것의 사기에서 살지 정하기'],['fill','confirm',6,'매수를 골랐는데 체결 기록이 없는 회의','','매수를 고르고 체결되지 않은 종목의 까닭 확인하기',1],
  ['blank_chart','think',5,'차트 담당의 찬반이 빠진 회의','chart','첫 줄에 찬성·중립·반대와 확신 숫자를 정해진 형식으로 꼭 적어'],['blank_flow','think',5,'수급·뉴스 담당의 찬반이 빠진 회의','flow','첫 줄에 찬성·중립·반대와 확신 숫자를 정해진 형식으로 꼭 적어'],['nodata','think',5,'뉴스나 수급 자료가 비어 있던 회의','flow','뉴스나 수급 자료가 비어 있으면 없다고 먼저 밝히고 확신을 2 이하로 낮춰'],
  ['review','review',5,'채점이 끝났는데 복기하지 않은 회의','','채점이 끝난 회의 복기하기'],['grade','review',5,'기한이 지났는데 채점되지 않은 회의','','채점이 밀린 회의 확인하기'],['wait','next',5,'대표 승인을 기다리는 교훈','','직원 창에서 교훈을 읽고 승인하거나 버리기'],['lost','next',4,'다음에 할 일이 수첩에 남지 않은 복기','','복기에서 나온 다음 할 일을 담당 직원에게 지시하기'],['book','next',4,`수첩이 ${BOOK}개를 넘어 오래된 지시가 쓰이지 않는 직원`,'','직원 수첩에서 오래된 지시 지우기'],
  ['scout','find',3,'조건검색 결과가 빠진 회의','','조건검색 상태 확인하기'],['pre','ready',3,'장 전 회의가 없던 날','','평일 08:00~08:59에 화면을 켜 장 전 회의 열기'],['close','ready',3,'장 마감 회의가 없던 날','','평일 15:50 뒤에 화면을 켜 장 마감 회의 열기']];
 const rows=ALL.filter(a=>now[a[0]]).map(([id,step,weight,label,to,add,own])=>({id,step,weight,label,to,add,own:!!own,...now[id],prev:was[id]?.of?[was[id].n,was[id].of]:null}));
 const steps=STEPS.map(([id,name,who,out])=>{const r=rows.filter(x=>x.step===id),seen=r.filter(x=>x.of),bad=r.filter(x=>x.n);return {id,name,who,out,bad:bad.length,state:!seen.length?'자료 없음':bad.length?`빠진 것 ${bad.length}가지`:'이상 없음'};});
 // 돈이 걸린 것 먼저, 무게가 같으면 자주 빠진 것 먼저
 return {steps,gaps:rows.filter(x=>x.n).sort((a,b)=>b.weight-a.weight||b.n/b.of-a.n/a.of),deals:!!deals};}
const count=g=>g.id==='wait'?`${g.n}건`:g.id==='book'?`${g.n}명`:`${g.of}${['pre','close'].includes(g.id)?'일':'건'} 중 ${g.n}${['pre','close'].includes(g.id)?'일':'건'}`;
// h: {store,escape,now,weekday,loaded,connected,fetch,meetings,briefs,notes,plans,deals,classify,split,label,note(who,text),plan(text),report,notify,busy,visible}
function create(h){const $=id=>document.getElementById(id),esc=h.escape,KEY='partisan.audit';let told='',running=false;try{told=h.store.getItem(KEY)||'';}catch(_){}
 const look=()=>check({day:h.now().day,list:h.meetings(),briefs:h.briefs(),notes:h.notes(),deals:h.deals(),classify:h.classify,split:h.split,due:h.due}),who=id=>id==='boss'?'대표':h.label(id);
 const has=g=>g.to?h.notes().some(n=>n.on&&n.who===g.to&&n.text===g.add):h.plans().some(p=>!p.done&&p.text===g.add);
 function paint(){if(!h.visible())return;const el=$('flowBody');$('flowRun').disabled=running;if(!h.loaded()){el.innerHTML='<div class="empty-note">회의 기록을 불러오면 표시됩니다.</div>';return;}const r=look();
  el.innerHTML=`<ol class="flow-steps">${r.steps.map((s,i)=>`<li data-flow="${s.id}" class="${s.bad?'low':s.state==='이상 없음'?'ok':''}"><b>${i+1}. ${s.name}</b><small>${esc(s.who.map(who).join(', '))}</small><span>${s.out}</span><em>${s.state}</em></li>`).join('')}</ol>`
   +(r.gaps.length?`<div class="table-scroll"><table class="review-table flow-table"><thead><tr><th>단계</th><th>빠진 것</th><th>최근 30일</th><th>앞 30일</th><th>추가할 일</th><th></th></tr></thead><tbody>${r.gaps.map(g=>`<tr data-gap="${g.id}"><td>${STEPS.find(s=>s[0]===g.step)[1]}</td><td>${g.label}${g.at.length?`<small>${g.at.map(m=>`<button type="button" class="symbol-link" data-lab-meet="${esc(m.id)}">${esc(m.name)}</button>`).join(' ')}</small>`:''}</td><td><b>${count(g)}</b></td><td>${g.prev?`${g.prev[1]} 중 ${g.prev[0]}`:'—'}</td><td>${g.add}<small>${g.to?esc(who(g.to))+' 업무 수첩':'대표 할 일'}</small></td><td><button type="button" class="button" data-gap-add="${g.id}" ${has(g)?'disabled':''}>${has(g)?'넣음':g.to?'지시하기':'할 일에 넣기'}</button></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty-note">최근 30일 기록에서 빠진 것이 없습니다.</div>')
   +(r.deals?'':'<p class="small-note">대표 매매를 채점하기 전이라 매매와 체결은 살펴보지 않았습니다.</p>');}
 async function run(){if(running)return;if(!h.connected()){h.notify('시세를 먼저 연결하세요');return;}running=true;paint();try{await h.fetch();}finally{running=false;paint();}if(!h.loaded()){h.notify('회의 기록을 받지 못했습니다');return;}const n=look().gaps.length;h.notify(n?`업무 순서 점검 · 빠진 것 ${n}가지`:'업무 순서 점검 · 빠진 것 없음');}
 // 장 마감 회의 뒤 하루 한 번, 빠진 것이 있을 때만 보고
 function daily(){const k=h.now();if(!h.weekday()||k.min<960||told===k.day||!h.loaded()||h.busy())return;told=k.day;try{h.store.setItem(KEY,told);}catch(_){}const g=look().gaps;if(g.length)h.report('audit',`업무 순서를 점검했습니다. 빠진 것 ${g.length}가지입니다.\n${g.slice(0,3).map(x=>`${x.label} ${count(x)}`).join('\n')}`);paint();}
 setInterval(daily,30000);$('flowRun').addEventListener('click',()=>run());
 async function put(g){if(!g||has(g)){paint();return;}if(g.to){if(await h.note(g.to,g.add))h.notify(`${who(g.to)} 업무 수첩에 적었습니다. 다음 회의부터 적용됩니다`);}else{h.plan(g.add);h.notify('할 일에 넣었습니다');}paint();}
 $('flowBody').addEventListener('click',e=>{const b=e.target.closest('[data-gap-add]');if(!b)return;b.disabled=true;put(look().gaps.find(x=>x.id===b.dataset.gapAdd));});
 // IT부 점검표에서도 바로 처리. 이름으로 찾고, 이제 빠지지 않은 것은 ''
 const by=label=>h.loaded()?look().gaps.find(g=>g.label===label):null;
 return {paint,run,state(label){const g=by(label);return !h.loaded()?null:!g?'':has(g)?'넣음':g.to?'지시하기':'할 일에 넣기';},fix:label=>put(by(label)),left:()=>h.loaded()?look().gaps.length:0,
  // AI 에게는 건수만. 대표 매매가 드러나는 항목은 보유·잔고 보내기를 켠 때만
  facts:own=>{if(!h.loaded())return null;const r=look();return {기간:'최근 30일',순서:r.steps.map(s=>s.name).join(' → '),빠진것:r.gaps.filter(g=>own||!g.own).map(g=>({단계:STEPS.find(s=>s[0]===g.step)[1],내용:g.label,건수:count(g),추가할일:g.add}))};}};}
return {STEPS,check,count,create};
});
