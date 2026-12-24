/* 한눈 결론 — 차트 위의 한 줄. 여러 기법을 본 app/core.js 의 결론과 추세 흐름(app/flow.js)을 하나로 합쳐 보임.
   직원과 AI도 같은 결론을 자료로 받음. 새 매수 신호를 내지 않고 주문과 이어지지 않음 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanVerdict=api;})(globalThis,function(){
'use strict';
const TONE={이름:'cold',기다림:'cold',지켜봄:'near','기준 충족':'good',확인:'near',버팀:'good','줄이기 살핌':'bad','정리 살핌':'bad','추세 시작':'good','이탈 경고':'bad','추세 이탈':'bad','가짜 돌파':'bad'};
/* J: core.judge 결과, flow: flow.read 결과, last: 마지막 봉 번호. 최근에 난 흐름 표시가 있으면 그것이 먼저 */
function merge(J,flow,last){if(!J)return null;const m=flow?.marks?.filter(x=>['start','warn','exit'].includes(x.k)&&last-x.i<=(x.k==='start'?5:3)).at(-1),out={...J,tone:TONE[J.act]};if(!m)return out;const old=J.act==='기준 충족';
 if(m.k==='warn'&&flow.on?.warn)return {...out,act:'이탈 경고',tone:'bad',say:'거래량이 실린 큰 음봉이 5일선을 깸',next:flow.on.low>0?`${Math.round(flow.on.low).toLocaleString('ko-KR')}을 종가로 깨면 추세 이탈`:'5일선을 되찾는지'};
 if(m.k==='exit'&&!flow.on)return {...out,act:'추세 이탈',tone:'bad',say:m.why.split('. ')[0],next:'다시 추세가 시작되는지'};
 if(m.k==='start'&&flow.on&&!old&&J.stage!=='run')return {...out,act:'추세 시작',tone:'near',say:m.text,next:m.again?(flow.on.low>0?`${Math.round(flow.on.low).toLocaleString('ko-KR')}을 지키는지. 깨면 다시 이탈`:'20일선을 지키는지'):m.sure?`상단선 ${Math.round(J.upper).toLocaleString('ko-KR')}을 거래량을 싣고 넘는지`:'아직 사는 자리가 아님. 저점을 올리며 자리를 지키는지'};
 return out;}
const w=v=>Math.round(v).toLocaleString('ko-KR');
/* 그 차트에 맞춘 대응. 돌파를 셋으로 나누고 가격은 모두 그 종목의 돌파봉과 하루 움직임에서 냄(tools/plan_check.cjs, 결과는 docs/STRATEGY.md).
   조임형: 2021년까지는 바로 사나 기다리나 비슷했고 2022년부터는 눌림이 조금 나았음. 모멘텀을 놓치지 않게 바로 따라가고 돌파봉 저가로 자름. 벌어짐형: 되밀림은 적지만 바로 사면 크게 물림. 눌림을 기다림. 덜 준비형: 가장 나빴음 */
const HOW={조임형:'조였다가 터짐. 돌파봉 저가를 지키면 버팀',벌어짐형:'힘은 세나 이미 벌어짐. 눌림을 기다린 쪽이 나았음',덜준비형:'준비가 덜 된 채 넘음. 넘기거나 눌림을 확인'};
function tune(J,b,x,i){const C=globalThis.PartisanCore||require('./core.js'),T=globalThis.PartisanStart||require('./start.js'),r=x.rib[i];J.lean=C.lean(x,b,i);J.size=C.size(b[i]);J.week=C.weekly(b,i);J.over=x.sup?.[i]?.over??null;const O=J.own=T.own(b,i),L=O.last;
 if(J.lean?.k==='부담')J.con=[`모은 선에서 하루 움직임의 ${J.lean.gap.toFixed(1)}배 벌어짐. 크게 밀린 일이 보통의 두 배를 넘던 자리`,...J.con].slice(0,4);
 if(L){const at=C.lean(x,b,L.i);J.type=at?.k==='부담'?'벌어짐형':(x.sc[L.i-1]?.all??100)<C.THIN?'덜준비형':'조임형';
  if(L.broken&&['확인','기준 충족','버팀','추세 시작'].includes(J.act))Object.assign(J,{act:'가짜 돌파',tone:'bad',say:`돌파봉 저가 ${w(L.low)}을 종가로 깸`,next:`상단선 ${w(J.upper)}을 다시 넘는지`,type:null});
  else if(!L.broken){J.cut=J.hold=L.low;if(J.act==='확인')J.say=HOW[J.type];}else J.type=null;}
 if(r&&['burst','run'].includes(J.stage)&&J.act!=='가짜 돌파'){J.far=r.line+C.FAR*r.atr;J.plan=[J.cut?['깨지면 정리',J.cut]:J.hold&&!J.next.includes(w(J.hold))?['깨지면 줄이기',J.hold]:null,J.lean?.k==='부담'?null:['부담 시작',J.far]].filter(Boolean);}
 return J;}
/* h: {esc, analysis(code):{bars,analysis}, settings(), high(bars,i), guard, more(code), warns()} */
function create(h){const C=globalThis.PartisanCore,F=globalThis.PartisanFlow,P=globalThis.PartisanPower,T=globalThis.PartisanStart,$=id=>document.getElementById(id);let html='',open=false;
 function of(code){const d=h.data(code),b=d?.bars;if(!b||b.length<C.NEED+2)return null;const x=C.cached(b),i=b.length-1;if(!x.st[i])return null;const Q=P.read(b),flow=F.read(b,d.analysis,h.settings());const J=merge(C.judge(b,x,i,{rule:!!d.analysis[i]?.buy,high:P.high(b,Q,i),guard:P.guard(b,Q)[i],...h.more(code)}),flow,i);if(!J)return null;return tune(J,b,x,i);}
 function paint(code,tf){const el=$('verdictBar');if(!el)return;const v=tf==='D'&&code?of(code):null;el.hidden=!v;el.parentElement.classList.toggle('has-verdict',!!v);if(!v){html='';el.innerHTML='';return;}
  const now=`<b class="act ${v.tone}">${h.esc(v.act)}</b><span class="v-say">${h.esc(v.say)}</span><span class="v-next"><small>다음</small>${h.esc(v.next)}</span>${v.type||v.plan?.some(x=>x[0]==='부담 시작')?`<span class="v-plan">${v.type?`<b>${v.type==='덜준비형'?'덜 준비형':v.type}</b>`:''}${(v.plan||[]).filter(([n])=>n==='부담 시작').map(([n,p])=>`<i><small>${n}</small>${w(p)}</i>`).join('')}</span>`:''}<span class="tri">${C.GROUPS.map((n,k)=>`<i title="${n} ${v.groups[k]}"><small>${n}</small><u><em style="width:${v.groups[k]}%"></em></u></i>`).join('')}${v.lean?.k?`<b class="lean ${v.lean.k==='부담'?'bad':'good'}">${v.lean.k}</b>`:''}${v.size<.95?`<b class="lean" title="하루 움직임이 커서 평소보다 적게">평소의 ${Math.round(v.size*100)}%만</b>`:''}${v.week?`<b class="lean" title="주봉 200 밴드 상단선 ${w(v.week.upper)}">주봉 ${v.week.at}</b>`:''}${v.over==null?'':`<b class="lean" title="지금 값에서 30% 위까지 남은 물량. 거래량으로 셈한 추정">위 물량 ${Math.round(v.over*100)}%</b>`}</span><details${open?' open':''}><summary>왜</summary><div><ul class="pro">${v.pro.map(t=>`<li>${h.esc(t)}</li>`).join('')||'<li>없음</li>'}</ul><ul class="con">${v.con.map(t=>`<li>${h.esc(t)}</li>`).join('')||'<li>없음</li>'}</ul><p class="mine">이 종목: 하루 평균 ${v.own.move.toFixed(1)}% 움직임${v.own.n?` · 지난 돌파 ${v.own.n}번 중 ${v.own.fake}번 되밀림`:''}</p></div></details>`;
  if(now!==html){html=now;el.innerHTML=now;el.querySelector('details').addEventListener('toggle',e=>{open=e.target.open;});}}
 // 직원과 AI가 받는 자료
 function facts(code){const v=of(code);if(!v)return null;const d=h.data(code),i=d.bars.length-1,f=F.read(d.bars,d.analysis,h.settings()),s=f.marks.filter(m=>m.k==='start').at(-1);return {결론:v.act,까닭:v.say,다음에볼것:v.next,단계:v.name,준비도:v.ready,묶음점수:Object.fromEntries(C.GROUPS.map((n,k)=>[n,v.groups[k]])),좋은점:v.pro,걸리는점:v.con,돌파유형:v.type||'없음',대응가격:Object.fromEntries((v.plan||[]).map(([n,p])=>[n,Math.round(p)])),각도:v.lean?{판정:v.lean.k||'보통',기울기:+v.lean.slope.toFixed(2),벌어짐:+v.lean.gap.toFixed(1),단위:'하루 움직임의 배수'}:null,이종목:{하루평균움직임:+v.own.move.toFixed(1),지난돌파:v.own.n,그중되밀림:v.own.fake,돌파봉저가:v.own.last?.low??null,주의:'지난 버릇은 다음 돌파를 맞히지 못했음. 저가를 지키는지만 봄'},주봉200밴드:v.week?{자리:v.week.at,상단선:Math.round(v.week.upper)}:'자료 부족',위쪽30퍼센트안물량추정:v.over==null?'자료 부족':`${Math.round(v.over*100)}%`,움직임비중:`보통 종목의 ${Math.round(v.size*100)}%`,모양:v.shapes.map(x=>x.say).slice(0,4),최근추세시작:s?`${s.t} ${s.text} (${i-s.i}거래일 전)`:'없음',이탈경고:f.on?.warn||'없음',주의:'준비도와 물량은 일봉으로 셈한 추정. 매수 기준은 매매기준 하나뿐'};}
 // 보유 종목의 경고와 이탈을 그날 한 번 알림
 const told=new Set();function watch(codes,day){const out=[];for(const c of codes){const d=h.data(c),b=d?.bars;if(!b?.length||b.at(-1).t!==day)continue;const m=F.read(b,d.analysis,h.settings()).marks.at(-1),k=c+day+m?.k;if(!m||m.t!==day||!['warn','exit'].includes(m.k)||told.has(k))continue;told.add(k);out.push({code:c,kind:m.k,why:m.why.split('. ')[0]});}return out;}
 return {of,paint,facts,watch};}
return {merge,tune,HOW,create};
});
