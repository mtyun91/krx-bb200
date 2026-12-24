/* AI 비용 — 중계기가 센 토큰(모델이 알려 준 값)을 공식 단가와 환율로 원으로 바꿔 보여 줌. 버전 옆의 작은 글자와 자세한 창.
   단가를 고칠 때는 PRICE 와 AS_OF 만 바꿈 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanCost=api;})(globalThis,function(){
'use strict';
// 100만 토큰당 달러 [입력, 출력]. from 이 있으면 그날부터 적용. Claude: platform.claude.com 요금표, Gemini: 유료 등급
const AS_OF='2026-12-22',PRICE=[
 {id:'claude-fable-5-2',name:'Claude Fable 5.2',usd:[8,40]},{id:'claude-opus-5-6',name:'Claude Opus 5.6',usd:[4,20]},{id:'claude-opus-5-5',name:'Claude Opus 5.5',usd:[4,20],old:true},
 {id:'claude-sonnet-5-6',name:'Claude Sonnet 5.6',usd:[2,10]},{id:'claude-haiku-5-5',name:'Claude Haiku 5.5',usd:[.1,.5]},
 {id:'gemini-3.8-flash',name:'Gemini 3.8 Flash',usd:[.75,3.75],from:['20270101',[1.5,7.5]]},{id:'gemini-3.5-flash-lite',name:'Gemini 3.5 Flash-Lite',usd:[.3,2.5]}];
const FALLBACK=1400,DAYS=21,WHAT={staff_english:'영어 과외',staff_english_lines:'영어 과외',staff_chart:'종목 회의',staff_flow:'종목 회의',staff_risk:'종목 회의',staff_lead:'종목 회의',staff_report:'종목 회의',staff_relay:'종목 회의',staff_debate:'종목 회의',staff_ask:'종목 회의',staff_brief:'종목 회의',staff_dept:'부서 회의',staff_news:'뉴스 해석',staff_trend:'동향 정리',yt_watch:'영상 요약',staff_talk:'직원과 대화',staff_sec:'비서',staff_review:'복기',compare:'AI 비교 시험',staff_check:'버전 점검',staff_past:'과거 시장 정리',staff_study:'전략 연구',staff_study_check:'전략 연구',lens_ask:'차트 AI 대화',tts:'음성 읽기',stt:'음성 받아쓰기'};
const what=k=>WHAT[k]||(k.startsWith('lens_')?'종목 AI 분석':/^staff_(pre|close|morning|day)/.test(k)?'전체 회의':k.startsWith('staff_')?'직원':'그 밖');
// 모델이 알려 준 이름 끝의 판 번호(-001, -preview-…)는 같은 값으로 봄. 음성 모델처럼 값을 모르는 것은 null
const model=id=>PRICE.find(p=>id===p.id||id.startsWith(p.id)&&/^(-\d+|-preview.*|@.*)$/.test(id.slice(p.id.length)))||null;
const rateOf=(p,day)=>p.from&&day>=p.from[0]?p.from[1]:p.usd,usd=(p,i,o,day)=>{const [a,b]=rateOf(p,day);return (i*a+o*b)/1e6;};
// {모델 또는 '모델|용도': [횟수, 입력, 출력]} → 합계
function sum(use,day){const t={calls:0,in:0,out:0,usd:0,unknown:0};for(const [k,[n,i,o]] of Object.entries(use||{})){t.calls+=n;t.in+=i;t.out+=o;const p=model(k.split('|')[0]);if(p)t.usd+=usd(p,i,o,day);else t.unknown+=i+o;}return t;}
const add=(a,b)=>Object.fromEntries(Object.keys(a).map(k=>[k,a[k]+b[k]])),zero=()=>({calls:0,in:0,out:0,usd:0,unknown:0});
const tok=n=>n>=1e8?(n/1e8).toFixed(1)+'억':n>=1e4?(n/1e4).toFixed(n>=1e5?0:1)+'만':n.toLocaleString('ko-KR'),won=v=>v>0&&v<1?'1원 미만':Math.round(v).toLocaleString('ko-KR')+'원';
// 한 달 어림과 모델별 비교. d: 중계기 /ai/usage 답
function report(d){const rate=d.rate>0?d.rate:FALLBACK,today=sum(d.days[d.today],d.today),month=Object.entries(d.days).filter(([k])=>k.slice(0,6)===d.today.slice(0,6)).reduce((a,[k,u])=>add(a,sum(u,k)),zero()),recent=Object.entries(d.days).slice(-20),all=recent.reduce((a,[k,u])=>add(a,sum(u,k)),zero()),n=recent.length||1;
 const meets=d.runs.filter(r=>r.name.startsWith('종목 회의')).map(r=>sum(r.use,r.at.slice(0,10).replace(/-/g,''))),m=meets.length||1,mi=meets.reduce((a,x)=>a+x.in,0)/m,mo=meets.reduce((a,x)=>a+x.out,0)/m;
 const kinds={};for(const [k,u] of Object.entries(d.days))if(k.slice(0,6)===d.today.slice(0,6))for(const [q,v] of Object.entries(u)){const w=what(q.split('|')[1]||''),s=sum({[q]:v},k);kinds[w]=add(kinds[w]||zero(),s);}
 return {rate,real:d.rate>0,today,month,meets:meets.length,meet:meets.length?{in:mi,out:mo}:null,kinds,models:PRICE.filter(p=>!p.old).map(p=>({id:p.id,name:p.name,usd:rateOf(p,d.today),meet:meets.length?usd(p,mi,mo,d.today)*rate:null,month:all.calls?usd(p,all.in/n*DAYS,all.out/n*DAYS,d.today)*rate:null}))};}
/* h: {request, connected, notify, esc} */
function create(h){const $=id=>document.getElementById(id),esc=h.esc;let d=null,busy=false;
 async function load(){if(busy||!h.connected())return d;busy=true;try{d=await h.request('/ai/usage',{});paint();}catch(_){}finally{busy=false;}return d;}
 function paint(){if(!d?.days)return;const r=report(d),t=r.today;$('costBtn').textContent=t.calls?`AI 오늘 ${t.calls}회 · ${tok(t.in+t.out)} 토큰 · ${won(t.usd*r.rate)}`:'AI 오늘 0원';$('costBtn').hidden=false;if(!$('costDialog').open)return;
  const last=d.runs.slice(0,12).map(x=>{const s=sum(x.use,x.at.slice(0,10).replace(/-/g,''));return `<tr><td>${esc(x.name)}<small>${esc(x.at.slice(5))} · ${esc(Object.keys(x.use).map(k=>model(k)?.name||k).join(', '))}</small></td><td>${s.calls}회</td><td>${tok(s.in)}</td><td>${tok(s.out)}</td><td><b>${won(s.usd*r.rate)}</b></td></tr>`;}).join('');
  $('costBody').innerHTML=`<div class="cost-top">${[['오늘',r.today],['이번 달',r.month]].map(([n,s])=>`<div><span>${n}</span><b>${won(s.usd*r.rate)}</b><small>${s.calls}회 · 입력 ${tok(s.in)} · 출력 ${tok(s.out)}</small></div>`).join('')}<div><span>종목 회의 한 번 평균</span><b>${r.meet?tok(Math.round(r.meet.in+r.meet.out))+' 토큰':'기록 없음'}</b><small>${r.meet?`입력 ${tok(Math.round(r.meet.in))} · 출력 ${tok(Math.round(r.meet.out))} · 회의 ${r.meets}건`:'회의를 한 번 하면 계산합니다'}</small></div></div>
   <h3>모델을 바꾸면</h3><table class="dept-table"><thead><tr><th>모델</th><th>종목 회의 한 번</th><th>한 달 (거래일 ${DAYS}일)</th><th>100만 토큰당 입력 / 출력</th></tr></thead><tbody>${r.models.map(m=>`<tr><td>${esc(m.name)}</td><td><b>${m.meet==null?'—':won(m.meet)}</b></td><td>${m.month==null?'—':won(m.month)}</td><td>$${m.usd[0]} / $${m.usd[1]}</td></tr>`).join('')}</tbody></table>
   <h3>회의별</h3>${last?`<div class="table-scroll"><table class="dept-table"><thead><tr><th>회의</th><th>AI</th><th>입력</th><th>출력</th><th>비용</th></tr></thead><tbody>${last}</tbody></table></div>`:'<p class="small-note">기록 없음</p>'}
   <h3>이번 달 용도별</h3>${Object.entries(r.kinds).sort((a,b)=>b[1].usd-a[1].usd).map(([k,s])=>`<p class="cost-kind"><span>${esc(k)}</span><small>${s.calls}회 · ${tok(s.in+s.out)} 토큰</small><b>${won(s.usd*r.rate)}</b></p>`).join('')||'<p class="small-note">기록 없음</p>'}
   <p class="small-note">유료 단가로 계산한 값입니다. Gemini 무료 등급 키는 청구되지 않습니다. 모델 비교는 지금 쓴 토큰 수를 그대로 넣은 어림값이고, 모델마다 토큰 세는 방식과 답 길이가 달라 실제와 차이가 납니다. ${r.month.unknown?`단가를 모르는 모델 ${tok(r.month.unknown)} 토큰은 뺐습니다. `:''}단가 ${AS_OF} 기준 · 환율 ${r.real?`1달러 ${r.rate.toLocaleString('ko-KR')}원`:`받지 못해 1달러 ${FALLBACK.toLocaleString('ko-KR')}원으로 계산`}</p>`;}
 $('costBtn').addEventListener('click',()=>{$('costDialog').showModal();paint();load();});setInterval(()=>{if(!document.hidden)load();},60000);
 // 회의 하나가 끝난 뒤 그 회의의 비용 한 줄
 return {load,data:()=>d,rate:()=>d?.rate>0?d.rate:0,async run(id){const x=(await load())?.runs?.find(r=>r.id===id);if(!x)return '';const s=sum(x.use,d.today);return `AI ${s.calls}회 · ${tok(s.in+s.out)} 토큰 · 유료라면 ${won(s.usd*report(d).rate)}`;}};}
return {PRICE,AS_OF,model,sum,report,tok,won,create};
});
