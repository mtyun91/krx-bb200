/* 직원 사이 — 같이 회의하고 같이 맞히면 가까워지고, 의견이 맞서면 조금 멀어짐. 회의 기록에서 셈하고, 사옥에서 나눈 이야기는 조금만 더함.
   서먹해도 일은 그대로 함. 가까우면 사옥에서 조금 더 힘차게 움직이고, 함께 회의한 날 경험치를 하루 1~2 더 받음.
   신호, 회의 결론, 주문에는 닿지 않음. AI 호출 없음. 새 사옥(app/hq)도 이 파일의 처음 사이를 씀 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanBond=api;})(globalThis,function(){
'use strict';
const KEY='partisan.bond',LOW=22,BASE=48,SLOW=120,DAY=3,TALK=.5,TALKS=1.5;
const TEAMS=[['hunt','chart','past'],['value','flow'],['scout','trend'],['lead','trade'],['sec','chief']];
// 처음 사이. persona.js 의 tie 에 적힌 대로. 없는 사이는 BASE, 같은 부서는 10 더함
const FIRST={'chart|flow':34,'risk|trend':32,'lead|risk':54,'audit|sec':52,'scout|trade':40,'audit|tester':56,'chart|hunt':55,'trend|value':44,'hunt|past':60,'scout|trend':66,'lead|sec':60};
const LEVEL=[[0,'서먹한 사이'],[42,'보통 사이'],[58,'편한 사이'],[74,'잘 맞는 사이'],[90,'단짝']];
const pair=(a,b)=>a<b?`${a}|${b}`:`${b}|${a}`;
const first=(a,b)=>FIRST[pair(a,b)]??BASE+(TEAMS.some(t=>t.includes(a)&&t.includes(b))?10:0)-(a==='audit'||b==='audit'?6:0);
const level=v=>LEVEL.reduce((n,[k],i)=>v>=k?i:n,0),name=v=>LEVEL[level(v)][1];
// 쌓인 점수가 클수록 천천히 오름. 아래로는 LOW 까지만
const value=(a,b,p)=>{const f=first(a,b);return Math.round(Math.max(LOW,p>=0?f+(100-f)*(1-Math.exp(-p/SLOW)):f+p*.4)*10)/10;};
const SEAT={scout:'hunt'};   // 종목 회의의 발굴 자리는 퀀트분석부 부서장
/* 회의 기록 → 두 사람마다 {p 점수, n 같이 한 회의, hit 같이 맞힌 의견}. 같은 날은 DAY 번까지만 셈 */
function tally(list,briefs,right){const out={},day={},put=(a,b,p,o={})=>{const x=out[pair(a,b)]??={p:0,n:0,hit:0};x.p+=p;x.n+=o.n||0;x.hit+=o.hit||0;};
 const meet=(ids,d)=>{for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const k=d+pair(ids[i],ids[j]);day[k]=(day[k]||0)+1;put(ids[i],ids[j],day[k]<=DAY?1:0,{n:1});}};
 for(const b of Array.isArray(briefs)?briefs:[])if(!b?.stopped)meet([...new Set((b?.own||[]).filter(o=>o?.who&&!o.error&&o.text).map(o=>o.who))],b.day);
 for(const m of Array.isArray(list)?list:[]){if(!m||m.kind||m.stopped)continue;const L=(m.items||[]).filter(o=>o?.who&&!o.error&&(o.stance||o.text)).map(o=>({id:SEAT[o.who]||o.who,s:o.stance||''})),ex=m.grade?.ex;meet([...new Set(L.map(o=>o.id))],m.day);
  for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],b=L[j];if(a.id===b.id||!a.s||!b.s)continue;const against=a.s!==b.s&&a.s!=='중립'&&b.s!=='중립';
   if(ex!=null&&right(a.s,ex)&&right(b.s,ex))put(a.id,b.id,3,{hit:1});else if(against)put(a.id,b.id,-1);}}
 return out;}
const blank=()=>({p:{},d:'',t:{}}),okPair=k=>/^[a-z0-9-]{2,16}\|[a-z0-9-]{2,16}$/.test(k);
function clean(o){const b=blank();if(!o||typeof o!=='object')return b;const pick=(x,hi)=>Object.fromEntries(Object.entries(x&&typeof x==='object'?x:{}).filter(([k,v])=>okPair(k)&&Number.isFinite(+v)&&+v>0).slice(0,300).map(([k,v])=>[k,Math.min(hi,+v)]));return {p:pick(o.p,200),d:/^\d{8}$/.test(o.d)?o.d:'',t:pick(o.t,TALKS)};}
/* 힘이 나는 정도 0~1: 가장 가까운 세 사람의 평균 */
const eager=(id,vs)=>{const l=vs.filter(x=>x.a===id||x.b===id).map(x=>x.v).sort((a,b)=>b-a).slice(0,3);return l.length?Math.max(0,Math.min(1,(l.reduce((s,v)=>s+v,0)/l.length-50)/45)):0;};
/* h: {ids(), ready():회의 기록을 받았는지, records(), briefs(), right, now(), up(a,b,같이 맞혔는지): 한 단계 가까워졌거나 의견이 같이 맞았을 때, changed(map)} */
function create(h){let own=blank(),memo=null,seen='',was=null;
 const read=()=>{try{own=clean(JSON.parse(localStorage.getItem(KEY)||'null'));}catch(_){own=blank();}},save=()=>{try{localStorage.setItem(KEY,JSON.stringify(own));}catch(_){}};read();
 function all(){const L=h.records()||[],B=h.briefs?.()||[],k=[L.length,L[0]?.id,B.length,B[0]?.id,L.filter(m=>m.grade?.ex!=null).length].join();if(k!==seen||!memo){seen=k;memo=tally(L,B,h.right);}return memo;}
 const of=(a,b)=>{const k=pair(a,b),x=all()[k]||{p:0,n:0,hit:0};return {v:value(a,b,x.p+(own.p[k]||0)),n:x.n,hit:x.hit};};
 // 사옥에서 이야기를 나눔. 하루에 두 사람마다 TALKS 까지만
 function talked(a,b){if(a===b||a==='boss'||b==='boss')return;const d=h.now().day,k=pair(a,b);if(!okPair(k))return;if(own.d!==d){own.d=d;own.t={};}const t=own.t[k]||0;if(t>=TALKS)return;own.t[k]=t+TALK;own.p[k]=Math.min(200,(own.p[k]||0)+TALK);save();tick();}
 const list=id=>h.ids().filter(x=>x!==id).map(x=>({id:x,...of(id,x)})).sort((a,b)=>b.v-a.v);
 // 오늘 같이 회의한 사람 가운데 가장 가까운 사이로 정하는 경험치
 function team(id){const d=h.now().day,met=new Set();for(const m of h.records()||[]){if(m.day!==d||m.stopped)continue;const l=(m.items||[]).filter(o=>!o.error&&o.stance).map(o=>SEAT[o.who]||o.who);if(l.includes(id))l.forEach(x=>x!==id&&met.add(x));}const v=Math.max(0,...[...met].map(x=>of(id,x).v));return v>=74?2:v>=58?1:0;}
 // 한 단계 가까워지거나 의견이 같이 맞은 두 사람을 알림. 처음 한 번은 견줄 것이 없어 조용히 지나감
 function tick(){if(h.ready&&!h.ready())return null;const ids=h.ids(),out={},n={};for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const a=ids[i],b=ids[j],x=of(a,b),k=pair(a,b),o=was?.[k];out[k]=x.v;n[k]=[level(x.v),x.hit];if(o&&(n[k][0]>o[0]||n[k][1]>o[1]))h.up?.(a,b,n[k][1]>o[1]);}was=n;h.changed?.(out);return out;}
 return {of,list,talked,team,tick,reload(){read();was=null;tick();}};}
return {KEY,LEVEL,TEAMS,FIRST,pair,first,level,name,value,tally,clean,eager,create};
});
