/* 전략 연구 — 200일 밴드 상단 돌파 매매의 기준을 하나씩 과거 자료로 시험. 운용부 화면, 판정은 성과평가부.
   계산은 studyworker.js 가 이 파일의 simulate 로 하고 AI 는 후보와 허점만 말함. 주문·자동 매매와 이어지지 않음.
   마지막 20% 기간은 앞뒤 기간을 통과한 후보만 한 번 열어 봄(cuts 를 저장해 두어 자료가 늘어도 안 바뀜) */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanStudy=api;})(globalThis,function(){
'use strict';
const KEY='partisan.study',DB='partisan-study',BARS=2500,COST={buy:.0006,sell:.0026},CREDIT=.09,LOOK=250,RETEST=15;
// 조건: [이름, 최소, 최대, 단위, 설명 | 고르는 값]. 비우면 보지 않음
const FIELDS={
 value:['평균 거래대금',1,10000,'억 이상'],drop:['2년 고점에서 내렸던 폭',5,90,'% 이상'],bottom:['1년 최저가 뒤 지난 날',5,250,'거래일 이상'],
 baseDays:['횡보로 보는 기간',20,250,'거래일'],baseRange:['횡보 기간의 고저 폭',5,200,'% 이하'],width:['밴드 폭 (지난 500일 중 하위)',1,100,'% 안'],
 mesh:['5·20·60·120일선이 모인 폭',1,60,'% 이하'],align:['이평선 배열',1,2,['','5>20>60>120 정배열이 끝남','20일선이 60일선을 20일 안에 넘음']],
 peak:['앞선 전고점 (120일 안에 상단을 찌르고 밀린 봉)',1,2,['','있음','있고 이번에 넘음']],prior:['전에 거래가 터진 날 (1년 안 3배 이상)',1,50,'번 이상'],
 vol:['넘는 날 거래량 (20일 평균)',.5,20,'배 이상'],close:['넘는 날 종가 위치 (그날 고저 안)',1,100,'% 이상'],obv:['OBV 신고가',20,250,'일'],breadth:['시장 체력 (200일선 위 종목)',5,95,'% 이상'],
 buy:['사는 방법',1,3,['','돌파 다음 날 시가에 모두','일부 먼저, 지지 확인 뒤 나머지','지지 확인 뒤에만']],first:['먼저 사는 비율',10,90,'%'],
 stop:['손절',1,2,['','종가가 돌파한 봉 저가 아래','종가가 직전 60일 저가 아래']],ma:['매도선',3,120,'일선을 종가로 깨면'],half:['절반 익절',3,100,'% 오르면'],hold:['최대 보유',3,250,'거래일']};
const BASE={value:30,drop:30,baseDays:120,baseRange:60,width:25,peak:1,vol:1.5,buy:1,stop:1,ma:20};
const WHOLE=['bottom','baseDays','align','peak','prior','obv','buy','stop','ma','hold'];
function clean(r){const out={};for(const [k,[,lo,hi]] of Object.entries(FIELDS)){const v=r?.[k];if(v===null||v===undefined||v===''||!Number.isFinite(+v))continue;out[k]=Math.min(hi,Math.max(lo,WHOLE.includes(k)?Math.round(+v):+v));}
 out.value??=30;out.buy??=1;out.stop??=1;out.ma??=20;if(out.baseRange!=null)out.baseDays??=120;else delete out.baseDays;if(out.buy===2)out.first??=50;else delete out.first;return out;}
const sign=r=>{const c=clean(r);return Object.keys(FIELDS).filter(k=>c[k]!=null).map(k=>k+c[k]).join('|');};
const say=(k,v)=>{const [n,,,u]=FIELDS[k];return Array.isArray(u)?`${n}: ${u[v]}`:`${n} ${v}${u}`;};
const words=r=>{const c=clean(r);return Object.keys(FIELDS).filter(k=>c[k]!=null).map(k=>say(k,c[k]));};
// 출발 기준과 다른 조건만
const diff=(r,b)=>{const x=clean(r),y=clean(b);return Object.keys(FIELDS).filter(k=>x[k]!==y[k]).map(k=>x[k]==null?`${FIELDS[k][0]} 보지 않음`:say(k,x[k]));};
/* ── 계산. bars: PartisanEngine.indicators 결과 */
function sums(bars){const s=new Float64Array(bars.length+1);for(let i=0;i<bars.length;i++)s[i+1]=s[i]+bars[i].c;return s;}
const avgAt=(s,n,i)=>i+1<n?null:(s[i+1]-s[i+1-n])/n;
const crossed=(bars,i)=>{const b=bars[i],p=bars[i-1];return i>LOOK&&p.ready&&b.c>b.upper&&p.c<=p.upper&&b.c>b.o;};
// i봉 종가까지로만 잰 값. 준비 조건은 전날까지
function features(bars,s,i,breadth){const b=bars[i],p=i-1,hi=(n,e=p)=>{let m=-Infinity;for(let k=Math.max(0,e-n+1);k<=e;k++)m=Math.max(m,bars[k].h);return m;},lo=(n,e=p)=>{let m=Infinity;for(let k=Math.max(0,e-n+1);k<=e;k++)m=Math.min(m,bars[k].l);return m;};
 let low=p;for(let k=p;k>p-LOOK;k--)if(bars[k].l<bars[low].l)low=k;
 let n=0,less=0;for(let k=Math.max(199,p-500);k<p;k++){n++;if(bars[k].width<bars[p].width)less++;}
 const m=[5,20,60,120].map(x=>avgAt(s,x,p)),now=[5,20,60,120].map(x=>avgAt(s,x,i));let start=false;for(let k=i;k>i-20;k--)if(avgAt(s,20,k)>avgAt(s,60,k)&&avgAt(s,20,k-1)<=avgAt(s,60,k-1))start=true;
 let peak=0,top=0;for(let k=i-120;k<=i-3;k++)if(bars[k].ready&&bars[k].h>=bars[k].upper&&bars[k].c<bars[k].o){peak=1;break;}if(peak){top=hi(120);if(b.c>top)peak=2;}
 let prior=0;for(let k=p-LOOK+1;k<=p;k++)if(k>0&&bars[k].v>=bars[k-1].vol20*3)prior++;
 let obv=0;for(let k=p;k>=Math.max(0,i-LOOK)&&bars[k].obv<b.obv;k--)obv++;
 return {value:bars[p].value20,drop:(1-bars[low].l/hi(500))*100,bottom:i-low,range:d=>(hi(d)/lo(d)-1)*100,width:n>=60?less/n*100:null,mesh:(Math.max(...m)/Math.min(...m)-1)*100,align:now[0]>now[1]&&now[1]>now[2]&&now[2]>now[3]?1:0,start,peak,prior,vol:bars[p].vol20>0?b.v/bars[p].vol20:0,close:b.h>b.l?(b.c-b.l)/(b.h-b.l)*100:100,obv,breadth:breadth?.get(b.t)??null};}
// 조건마다 맞는지. 사는 방법과 파는 방법은 빼고
function conds(f,r){const out=[],add=(k,ok)=>{if(r[k]!=null)out.push([k,!!ok]);};add('value',f.value>=r.value);add('drop',f.drop>=r.drop);add('bottom',f.bottom>=r.bottom);if(r.baseRange!=null)out.push(['baseRange',f.range(r.baseDays)<=r.baseRange]);
 add('width',f.width!=null&&f.width<=r.width);add('mesh',f.mesh<=r.mesh);add('align',r.align===1?f.align:f.start);add('peak',f.peak>=r.peak);add('prior',f.prior>=r.prior);add('vol',f.vol>=r.vol);add('close',f.close>=r.close);add('obv',f.obv>=r.obv);add('breadth',f.breadth!=null&&f.breadth>=r.breadth);return out;}
const days=(a,b)=>{const d=s=>Date.UTC(+s.slice(0,4),+s.slice(4,6)-1,+s.slice(6));return Math.round((d(b)-d(a))/864e5);};
// 신호 다음 날 시가부터 한 번의 매매. end: 볼 수 있는 마지막 봉. 끝까지 들고 있으면 그 종가로 셈
function trade(bars,s,i,r,end){const level=bars[i].upper,legs=[];let stop=bars[i].l;if(r.stop===2){stop=Infinity;for(let k=i-60;k<i;k++)stop=Math.min(stop,bars[k].l);}
 const buy=(j,w)=>{const b=bars[j];if(b.dataBreak)return false;if(b.o===b.h&&b.o===b.l&&b.o/bars[j-1].c>1.25)return false;legs.push({w,px:b.o,t:b.t,j});return true;};// 상한가로 시작해 묶이면 살 수 없음
 if(r.buy!==3&&!buy(i+1,r.buy===2?r.first/100:1))return null;let cash=0,held=legs.reduce((a,l)=>a+l.w,0),paid=0,touch=false,halved=false,done=null,cost=0;
 const mean=()=>legs.reduce((a,l)=>a+l.w*l.px,0)/legs.reduce((a,l)=>a+l.w,0),sell=(px,w,j)=>{cash+=w*(px*(1-COST.sell)/(mean()*(1+COST.buy))-1);paid+=w*days(legs[0].t,bars[j].t)/365*CREDIT;held-=w;};
 for(let j=i+1;j<=end;j++){const b=bars[j];if(b.dataBreak){if(held>0){sell(bars[j-1].c,held,j-1);done=j-1;}break;}
  if(held>0&&r.half&&!halved&&j>legs[0].j&&b.h>=mean()*(1+r.half/100)){halved=true;sell(Math.max(b.o,mean()*(1+r.half/100)),held/2,j);stop=Math.max(stop,mean());}
  const line=avgAt(s,r.ma,j),out=b.c<stop||held>0&&j>legs[0].j&&b.c<line||held>0&&r.hold&&j-legs[0].j+1>=r.hold;
  if(out){if(held>0){const k=Math.min(j+1,end);sell(j+1<=end?bars[k].o:b.c,held,k);done=k;}break;}
  if(b.l<=level*1.03)touch=true;
  if(r.buy!==1&&!halved&&touch&&j>i+1&&j-i<=RETEST&&j+1<=end&&b.c>=level&&b.c>b.o&&b.c>bars[j-1].h&&(r.buy===2?legs.length===1:!legs.length)){const w=r.buy===2?1-r.first/100:1;if(buy(j+1,w))held+=w;}
  if(r.buy===3&&!legs.length&&j-i>RETEST)break;}
 if(!legs.length)return null;const open=held>1e-9;if(open){sell(bars[end].c,held,end);done=end;}
 return {sig:bars[i].t,t:legs[0].t,exit:bars[done].t,ret:cash*100,credit:(cash-paid)*100,hold:done-legs[0].j+1,legs:legs.length,open};}
// 한 종목에서 여러 기준을 한꺼번에. from·to: 신호가 난 날의 범위, last: 이 날까지의 봉만 씀
function simulate(code,bars,rules,{from='',to='99999999',last='99999999',breadth}={}){const out=rules.map(()=>[]),free=rules.map(()=>0),s=sums(bars);let end=bars.length-1;while(end>=0&&bars[end].t>last)end--;let broke=-1;
 for(let i=1;i<end;i++){if(bars[i].dataBreak)broke=i;if(!crossed(bars,i)||broke>i-LOOK||bars[i].t<from||bars[i].t>to)continue;const f=features(bars,s,i,breadth);
  rules.forEach((r,k)=>{if(i<free[k]||!conds(f,r).every(c=>c[1]))return;const x=trade(bars,s,i,r,end);if(!x)return;while(free[k]<bars.length&&bars[free[k]].t<x.exit)free[k]++;out[k].push({code,...x});});}
 return out;}
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
// 다섯 종목까지 같은 금액으로 굴렸다고 본 어림. 들고 있는 동안의 평가 손실은 넣지 않음
function account(list){let eq=1,peak=1,dd=0,held=[];const close=t=>{held.sort((a,b)=>a.exit<b.exit?-1:1);while(held.length&&held[0].exit<=t){const x=held.shift();eq+=x.size*x.ret/100;peak=Math.max(peak,eq);dd=Math.max(dd,1-eq/peak);}};
 const L=list.slice().sort((a,b)=>a.t<b.t?-1:a.t>b.t?1:a.code<b.code?-1:1);for(const x of L){close(x.t);if(held.length<5)held.push({...x,size:eq/5});}close('99999999');const years=L.length?Math.max(1,days(L[0].t,L.reduce((m,x)=>x.exit>m?x.exit:m,''))/365):1;return {year:eq>0?(eq**(1/years)-1)*100:-100,dd:dd*100};}
function stats(list){const n=list.length;if(!n)return {n:0};const R=list.map(x=>x.ret),up=R.filter(x=>x>0),dn=R.filter(x=>x<=0),bad=R.slice().sort((a,b)=>a-b).slice(0,Math.max(1,Math.round(n/20))),sumDn=-dn.reduce((a,b)=>a+b,0);
 // 신호는 같은 시기에 몰려 나오므로 달마다 묶어 오차를 셈
 const avg=mean(R),g={};for(const x of list)(g[x.sig.slice(0,6)]??=[]).push(x.ret-avg);const M=Object.values(g),se=M.length>1?Math.sqrt(M.reduce((a,m)=>a+m.reduce((x,y)=>x+y,0)**2,0)*M.length/(M.length-1))/n:0,span=days(list.reduce((m,x)=>x.sig<m?x.sig:m,'99999999'),list.reduce((m,x)=>x.sig>m?x.sig:m,''))/7;
 return {n,win:up.length/n*100,avg,credit:mean(list.map(x=>x.credit)),pf:sumDn>0?up.reduce((a,b)=>a+b,0)/sumDn:null,worst:mean(bad),hold:mean(list.map(x=>x.hold)),week:n/Math.max(1,span),z:se>0?avg/se:0,...account(list)};}
// 후보를 많이 시험할수록 우연히 좋아 보이는 것이 나오므로 넘어야 할 선을 높임
const bar=tries=>Math.max(1.65,Math.sqrt(2*Math.log(Math.max(1,tries))));
function judge(a,b,base,tries){if(a.n<60||b.n<30)return ['표본 부족',`앞 ${a.n}건, 뒤 ${b.n}건 (앞 60건, 뒤 30건부터 봄)`];
 if(!(a.credit>0&&b.credit>0))return ['떨어짐','신용 이자까지 빼면 앞이나 뒤 기간이 손해'];if(base&&!(a.avg>base.a.avg&&b.avg>base.b.avg))return ['떨어짐','출발 기준보다 앞뒤 모두 나아지지 않음'];
 const z=Math.min(a.z,b.z);if(z<bar(tries)/Math.SQRT2)return ['우연일 수 있음',`시험한 후보 ${tries}개를 감안하면 차이가 뚜렷하지 않음`];return ['통과','앞뒤 기간 모두 나아짐'];}
const judgeLast=x=>x.n<15?['표본 부족','마지막 기간 신호 15건 미만']:x.credit>0&&x.pf>1?['통과','마지막 기간도 이익']:['떨어짐','마지막 기간은 손해'];
// 날짜 목록을 앞 50% · 뒤 30% · 마지막 20%로 자름
const split=dates=>{const d=dates.slice(500);return d.length<500?null:{from:d[0],mid:d[Math.floor(d.length*.5)],last:d[Math.floor(d.length*.8)]};};
// 저장 모양: 숫자 배열로 담아 가볍게
const pack=b=>({t:Int32Array.from(b,x=>+x.t),o:Float32Array.from(b,x=>x.o),h:Float32Array.from(b,x=>x.h),l:Float32Array.from(b,x=>x.l),c:Float32Array.from(b,x=>x.c),v:Float64Array.from(b,x=>x.v)}),unpack=d=>Array.from(d.t,(t,i)=>({t:String(t),o:d.o[i],h:d.h[i],l:d.l[i],c:d.c[i],v:d.v[i]}));
const open=()=>new Promise((ok,no)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('bars');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
const wrap=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
// 새로 받은 봉을 붙임. 겹치는 날의 종가가 다르면(수정주가가 바뀜) null → 처음부터 다시 받음
function join(old,add){const m=new Map(old.map(b=>[b.t,b])),same=add.filter(b=>m.has(b.t));if(!same.length||same.some(b=>Math.abs(b.c/m.get(b.t).c-1)>.002))return null;return [...old,...add.filter(b=>b.t>old.at(-1).t)].slice(-BARS);}
/* AI 답에서 후보 읽기. 한 줄에 '후보: 이름 | 까닭 | {"vol":2}'. 모르는 조건은 버리고 이미 시험한 것은 뺌 */
function parse(text,base,done=[]){const seen=new Set([sign(base),...done]),out=[];for(const l of String(text||'').split('\n')){const m=l.match(/^[\s\-*\d.]*후보\s*[:：]\s*([^|]+)\|([^|]+)\|\s*(\{.*\})/);if(!m)continue;let j;try{j=JSON.parse(m[3]);}catch(_){continue;}if(!j||Object.keys(j).some(k=>!FIELDS[k]))continue;const rule=clean({...clean(base),...j}),s=sign(rule);if(seen.has(s))continue;seen.add(s);out.push({name:m[1].trim().slice(0,40),why:m[2].trim().slice(0,200),rule});if(out.length>=5)break;}return out;}
const SEED=[
 ['q-buy','돌파한 날 살까, 지지를 확인하고 살까',[['반씩 나눠 사기',{buy:2,first:50}],['30% 먼저 사기',{buy:2,first:30}],['지지 확인 뒤에만 사기',{buy:3}]]],
 ['q-vol','넘는 날 거래량은 몇 배부터 의미가 있나',[['거래량 안 봄',{vol:null}],['2배',{vol:2}],['3배',{vol:3}],['5배',{vol:5}]]],
 ['q-base','바닥과 횡보를 얼마나 봐야 하나',[['최저가 뒤 60일',{bottom:60}],['최저가 뒤 120일',{bottom:120}],['횡보 폭 40% 안',{baseRange:40}],['밴드 폭 하위 15%',{width:15}]]],
 ['q-line','정배열은 끝난 뒤가 나은가, 시작할 때가 나은가',[['정배열이 끝난 뒤',{align:1}],['정배열이 시작할 때',{align:2}],['이평선이 10% 안에 모임',{mesh:10}],['이평선이 5% 안에 모임',{mesh:5}]]],
 ['q-flow','돈이 쌓인 흔적이 있으면 나은가',[['OBV 120일 신고가',{obv:120}],['OBV 250일 신고가',{obv:250}],['전에 거래 터진 날 3번',{prior:3}]],'외국인·기관 순매수는 최근 20일치만 받을 수 있어 과거로 시험하지 못합니다. 거래량으로 대신 봅니다.'],
 ['q-exit','산 뒤에 얼마나 들고 가나',[['10일선',{ma:10}],['60일선',{ma:60}],['최대 10거래일',{hold:10}],['10% 오르면 절반 익절',{half:10}]]],
 ['q-market','시장이 약할 때 쉬어야 하나',[['시장 체력 40% 이상',{breadth:40}],['시장 체력 50% 이상',{breadth:50}]]]];
const id=()=>'s'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const fresh=()=>({v:1,base:clean(BASE),cuts:null,ask:SEED.map(([i,text,,note])=>({id:i,text,note:note||''})),tries:SEED.flatMap(([q,,list])=>list.map(([name,r],k)=>({id:q+k,q,name,why:'',by:'처음 후보',rule:clean({...BASE,...r}),at:''}))),adopt:null});
/* h: {store, E, esc, notify, request, now, closed(), quiet(), connected, items(), mode(), pick(id), need, cost, rate, name, report, visible, changed, open(code), worker} */
function create(h){const $=i=>document.getElementById(i),esc=h.esc,MIN=100,LOAD='partisan.study.load';let S,mine='',stale=false,busy='',who='',job=null,stat={n:0,at:'',first:''},loading=false,halt=false,q='',ai='',watch={},note='',bad=0,left=0;
 const slot=()=>h.mode()==='demo'?KEY+'.demo':KEY,read=()=>{let d=null;mine=slot();try{d=JSON.parse(h.store.getItem(mine)||'null');}catch(_){}S=d&&d.v===1&&Array.isArray(d.tries)&&Array.isArray(d.ask)?d:fresh();S.base=clean(S.base);S.tries=S.tries.filter(t=>t&&t.rule).map(t=>({...t,rule:clean(t.rule)}));if(!S.ask.some(x=>x.id===q))q=S.ask[0]?.id||'';};read();
 const save=()=>{if(stale){stale=false;try{const d=JSON.parse(h.store.getItem(mine)||'null');for(const k of ['tries','ask'])if(Array.isArray(d?.[k]))S[k].push(...d[k].filter(x=>!S[k].some(y=>y.id===x.id)));}catch(_){}}S.tries=S.tries.slice(-300);try{h.store.setItem(mine,JSON.stringify(S));}catch(_){h.notify('저장 공간이 부족해 연구 기록을 저장하지 못했습니다',true);}},key=c=>`${h.mode()}:${c}`,tested=()=>S.tries.filter(t=>t.a).length;
 const store=async m=>(await open()).transaction('bars',m).objectStore('bars');
 async function count(){try{const k=(await wrap((await store('readonly')).getAllKeys())).filter(x=>String(x).startsWith(h.mode()+':'));stat.n=k.length;if(k.length){const x=await wrap((await store('readonly')).get(k[Math.floor(k.length/2)]));stat.at=String(x.t.at(-1));stat.first=String(x.t[0]);}}catch(_){stat.n=0;}paint();}
 // 전 종목 일봉 모으기. 장이 닫혀 있고 다른 조회가 없을 때만 받고, 끊겨도 이어서 받음
 async function collect(){if(loading)return;if(!h.connected()){h.notify('시세를 먼저 연결하세요');return;}loading=true;halt=false;bad=0;h.store.setItem(LOAD,'1');const done=h.closed();let again=false;
  try{const items=h.items();if(!items.length)throw Error('종목 목록을 먼저 받아야 합니다. 조건검색을 한 번 열어 주세요');const todo=[];const s=await store('readonly'),keys=new Set(await wrap(s.getAllKeys()));for(const x of items)if(!keys.has(key(x.code)))todo.push(x);else if(String((await wrap((await store('readonly')).get(key(x.code)))).end)<done)todo.push(x);left=todo.length;
   while(todo.length&&!halt){if(!h.connected()){note='연결을 기다리는 중';paint();await wait(3000);continue;}if(!h.quiet()){note='장중에는 쉬고, 끝나면 이어서 받습니다';paint();await wait(5000);continue;}if(h.closed()!==done){again=true;break;}const x=todo.shift();left=todo.length;note=`${x.name} 받는 중`;paint();
    try{const old=await wrap((await store('readonly')).get(key(x.code))),get=async n=>h.E.normalize((await h.request('/krx/daily',{code:x.code,count:n})).bars).filter(b=>b.t<=done);let rows=old?join(unpack(old),await get(120)):null;rows??=await get(BARS);if(rows.length)await wrap((await store('readwrite')).put({...pack(rows),end:done,name:x.name},key(x.code)));}
    catch(e){if(e.name==='QuotaExceededError')throw Error('저장 공간이 부족합니다');if(++bad>30&&bad>items.length*.1)throw Error('받지 못한 종목이 많아 멈췄습니다 · '+e.message);}
    await wait(60);}
   if(!halt&&!again){h.store.setItem(LOAD,'0');h.report('audit',`전략 연구 자료를 ${done.slice(4,6)}월 ${done.slice(6)}일까지 받았습니다.${bad?` 받지 못한 종목 ${bad}개`:''}`);}
  }catch(e){h.notify('자료를 모으지 못했습니다 · '+e.message,true);h.store.setItem(LOAD,'0');}finally{loading=false;note='';left=0;await count();h.changed();}if(again)collect();}
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 function calc(rules,opt){return new Promise((ok,no)=>{const w=job=new Worker('app/studyworker.js');w.onmessage=e=>{const m=e.data;if(m.step){busy=m.step;paint();return;}w.terminate();job=null;m.ok?ok(m.out):no(Error(m.error));};w.onerror=()=>{w.terminate();job=null;no(Error('계산을 시작하지 못했습니다'));};w.stop=()=>{w.terminate();job=null;no(Error('멈춤'));};w.postMessage({mode:h.mode(),rules,...opt});});}
 async function work(name,f){if(busy)return;if(stat.n<MIN){h.notify(`계산하려면 자료가 ${MIN}종목 넘게 있어야 합니다. 이 기기에서 자료 모으기를 먼저 하세요`);return;}busy=name;who='audit';paint();h.changed();try{await f();save();}catch(e){if(e.message!=='멈춤')h.notify(name+' · '+e.message,true);}finally{busy='';paint();h.changed();}}
 const ends=t=>({end:t.end,why:t.endWhy});
 async function test(list){await work('시험 중',async()=>{const base=S.base,sb=sign(base),need=!S.baseAt||S.baseAt.sign!==sb||S.baseAt.codes!==stat.n,rules=[...(need?[base]:[]),...list.map(t=>t.rule)],r=await calc(rules,{kind:'try',cuts:S.cuts});if(!r.cuts)throw Error('기간이 짧습니다. 자료를 더 모아야 합니다');S.cuts=r.cuts;
   const parts=r.trades.map(L=>({a:stats(L.filter(x=>x.sig<S.cuts.mid)),b:stats(L.filter(x=>x.sig>=S.cuts.mid))}));if(need)S.baseAt={sign:sb,codes:r.codes,...parts.shift()};const n=tested()+list.filter(t=>!t.a).length;
   list.forEach((t,i)=>{Object.assign(t,parts[i],{at:h.now().text.slice(0,16),codes:r.codes,vs:sb});[t.end,t.endWhy]=judge(t.a,t.b,sign(t.rule)===sb?null:S.baseAt,n);delete t.c;delete t.seen;});
   const ok=list.filter(t=>t.end==='통과');h.report('audit',`전략 연구 후보 ${list.length}개를 시험했습니다. ${ok.length?`통과 ${ok.map(t=>t.name).join(', ')}`:'통과한 후보가 없습니다'}.`);});}
 // 마지막 기간은 통과한 후보만, 후보마다 한 번
 async function last(t){if(t.c||t.end!=='통과')return;await work('마지막 확인 중',async()=>{const r=await calc([t.rule],{kind:'last',cuts:S.cuts});t.c=stats(r.trades[0]);[t.lastEnd,t.lastWhy]=judgeLast(t.c);if(t.lastEnd==='통과')t.watch=h.closed();h.report('audit',`「${t.name}」 마지막 확인은 ${t.lastEnd}입니다. ${t.lastWhy}.${t.watch?' 오늘부터 지켜봅니다.':''}`);});}
 async function look(){const L=S.tries.filter(t=>t.watch);if(!L.length)return;await work('지켜보는 기준 확인 중',async()=>{const r=await calc(L.map(t=>t.rule),{kind:'watch',from:L.map(t=>t.watch)});L.forEach((t,i)=>{t.w={...stats(r.trades[i]),at:h.closed()};watch[t.id]=r.trades[i].slice(-10).reverse();});});}
 const past=()=>S.tries.filter(t=>t.a).slice(-40).map(t=>({이름:t.name,질문:S.ask.find(x=>x.id===t.q)?.text||'',출발과다른점:diff(t.rule,S.base),앞기간:brief(t.a),뒤기간:brief(t.b),판정:t.end,까닭:t.endWhy})),brief=x=>x.n?{건수:x.n,'승률%':r1(x.win),'거래당%':r1(x.avg,2),'이자뺀거래당%':r1(x.credit,2),손익비율:r1(x.pf,2),'나쁜5%평균':r1(x.worst),보유일:r1(x.hold),'최대하락%':r1(x.dd)}:{건수:0},r1=(v,n=1)=>v==null?null:+v.toFixed(n);
 const LISTED=()=>Object.fromEntries(Object.entries(FIELDS).map(([k,[n,lo,hi,u]])=>[k,Array.isArray(u)?`${n}. ${u.map((x,i)=>x&&`${i}=${x}`).filter(Boolean).join(', ')}`:`${n} (${lo}~${hi}${u})`]));
 const SIZE=[{in:6000,out:6000},{in:7000,out:3000}],usd=(m,z)=>{const p=h.cost.model(m);return p?((p.from&&h.now().day>=p.from[0]?p.from[1]:p.usd)[0]*z.in+(p.from&&h.now().day>=p.from[0]?p.from[1]:p.usd)[1]*z.out)/1e6:0;},AIS=[['claude-fable-5-2','Fable 5.2'],['claude-opus-5-6','Opus 5.6'],['claude-sonnet-5-6','Sonnet 5.6'],['claude-haiku-5-5','Haiku 5.5'],['gemini','Gemini']];
 let has=[];const other=()=>has.find(a=>a!==ai&&(a==='gemini')!==(ai==='gemini'))||has.find(a=>a!==ai)||ai,mid=a=>a==='gemini'?'gemini-3.8-flash':a,price=()=>(usd(mid(ai),SIZE[0])+usd(mid(other()),SIZE[1]))*(h.rate()||1400);
 async function think(){const Q=S.ask.find(x=>x.id===q);if(!Q||busy)return;const p=await h.pick(ai).catch(()=>null);if(!p?.ready){h.notify(h.need);return;}busy='후보 찾는 중';who='lead';paint();h.changed();
  try{const run={id:'study-'+id(),name:'전략 연구 · '+Q.text},facts={질문:Q.text,...(Q.note?{한계:Q.note}:{}),대표의매매:'많이 내린 종목이 바닥을 확인하고 횡보한 뒤 이평선과 그물망이 정리되고, 전고점과 거래 흔적이 있는 자리에서 높은 거래량으로 200일 볼린저 밴드 상단을 넘을 때 사서 대응한다.',출발기준:clean(S.base),출발기준성적:S.baseAt?.a?{앞기간:brief(S.baseAt.a),뒤기간:brief(S.baseAt.b)}:'아직 계산 전',쓸수있는조건:LISTED(),이미시험:past()},ask=(purpose,facts,p)=>h.request('/ai/ask',{purpose,facts,run,fresh:true,provider:p.provider,key:p.key,model:p.model});
   const r=await ask('staff_study',facts,p),found=parse(r.text,S.base,S.tries.map(t=>sign(t.rule)));if(!found.length)throw Error('새로 시험할 후보를 얻지 못했습니다');const rows=found.map(x=>({id:id(),q,by:AIS.find(a=>a[0]===ai)[1],at:'',...x}));S.tries.push(...rows);save();paint();
   busy='허점 찾는 중';paint();try{const o=await h.pick(other()),c=await ask('staff_study_check',{질문:Q.text,출발기준:clean(S.base),후보:found.map(x=>({이름:x.name,까닭:x.why,다른점:diff(x.rule,S.base)})),이미시험:past()},o);Q.hole={by:AIS.find(a=>a[0]===o.id)?.[1]||'',text:c.text.slice(0,2000)};}catch(e){h.notify('허점은 받지 못했습니다 · '+e.message);}
   save();h.report('lead',`「${Q.text}」에 시험할 후보 ${rows.length}개를 올렸습니다.`);
  }catch(e){h.notify('후보를 찾지 못했습니다 · '+e.message,true);}finally{busy='';paint();h.changed();}}
 const sg=(v,n=1)=>v==null?'—':(v>0?'+':'')+v.toFixed(n)+'%',tone=e=>e==='통과'?'pass':e==='떨어짐'?'fail':'',d8=t=>t?`${t.slice(0,4)}.${t.slice(4,6)}.${t.slice(6)}`:'';
 const cells=x=>!x?'<td colspan="7" class="muted">시험 전</td>':!x.n?'<td>0</td><td colspan="6">신호 없음</td>':`<td>${x.n}<small>주 ${x.week.toFixed(1)}번</small></td><td>${x.win.toFixed(0)}%</td><td>${sg(x.avg,2)}<small>이자 빼면 ${sg(x.credit,2)}</small></td><td>${x.pf==null?'—':x.pf.toFixed(2)}</td><td>${sg(x.worst)}</td><td>${x.hold.toFixed(0)}일</td><td>${sg(x.year)}<small>하락 −${x.dd.toFixed(0)}%</small></td>`,HEAD='<th>거래</th><th>승률</th><th>거래당</th><th>손익 비율</th><th>나쁜 5%</th><th>보유</th><th>5종목 계좌 연</th>';
 function row(t,base){const two=!t.a?[['',null]]:[['앞',t.a],['뒤',t.b],...(t.c?[['마지막',t.c]]:[])];return two.map(([n,x],i)=>`<tr>${i?'':`<td rowspan="${two.length}"><b>${esc(t.name)}</b><small>${esc(base?'다른 후보를 견주는 바탕':diff(t.rule,S.base).join(', ')||'출발 기준과 같음')}</small>${t.why?`<small>${esc(t.why)}</small>`:''}${t.by?`<small>${esc(t.by)}</small>`:''}</td>`}<td>${n}</td>${cells(x)}${i?'':`<td rowspan="${two.length}" class="verdict ${tone(t.lastEnd||t.end)}">${base?'':esc(t.c?`마지막 확인 ${t.lastEnd}`:t.end||'')}<small>${esc(base?'':t.c?t.lastWhy:t.endWhy||'')}${!base&&t.a&&t.vs!==sign(S.base)?' · 지금과 다른 출발 기준으로 시험함':''}</small></td><td rowspan="${two.length}" class="study-act">${base?'':act(t)}</td>`}</tr>`).join('');}
 const act=t=>`${t.a?'':`<button type="button" class="button" data-study="test" data-id="${t.id}">시험</button>`}${t.end==='통과'&&!t.c?`<button type="button" class="button primary" data-study="last" data-id="${t.id}">마지막 확인</button>`:''}${t.a&&t.lastEnd==='통과'&&sign(t.rule)!==sign(S.base)?`<button type="button" class="button" data-study="base" data-id="${t.id}">출발 기준으로</button>`:''}${t.a?'':`<button type="button" class="button" data-study="del" data-id="${t.id}">지우기</button>`}`;
 // 자료를 받는 동안 자주 그려도 누르던 버튼이 바뀌지 않게, 달라진 곳만 바꿈
 const drawn={},put=(i,html)=>{if(drawn[i]!==html){drawn[i]=html;$(i).innerHTML=html;}};
 function paint(){if(!h.visible())return;if(mine!==slot()&&!busy&&!loading)read();const Q=S.ask.find(x=>x.id===q),L=S.tries.filter(t=>t.q===q),todo=L.filter(t=>!t.a),W=S.tries.filter(t=>t.watch);
  $('studyData').textContent=loading?`${stat.n?`${stat.n.toLocaleString()}종목 있음 · `:''}${left.toLocaleString()}종목 남음 · ${note}`:stat.n?`${stat.n.toLocaleString()}종목 · ${d8(stat.first)}~${d8(stat.at)}`:'이 기기에 모은 자료 없음';$('studyLoad').textContent=loading?'멈추기':stat.n?'새 시세 받기':'자료 모으기';$('studyBusy').textContent=busy;$('studyStop').hidden=!job;
  $('studyCuts').textContent=S.cuts?`앞 ${d8(S.cuts.from)}~, 뒤 ${d8(S.cuts.mid)}~, 마지막 ${d8(S.cuts.last)}~ · 시험한 후보 ${tested()}개 · 마지막 기간을 연 횟수 ${S.tries.filter(t=>t.c).length}번`:'';
  put('studyAsks',S.ask.map(x=>`<button type="button" class="seg ${x.id===q?'active':''}" data-ask="${esc(x.id)}">${esc(x.text)}<small>${S.tries.filter(t=>t.q===x.id&&t.a).length} / ${S.tries.filter(t=>t.q===x.id).length}</small></button>`).join(''));$('studyNote').textContent=Q?.note||'';$('studyNote').hidden=!Q?.note;$('studyDrop').hidden=!Q||L.some(t=>t.a);
  put('studyTable',`<table class="review-table study-table"><thead><tr><th>기준</th><th>기간</th>${HEAD}<th>판정</th><th></th></tr></thead><tbody>${row({name:'출발 기준',rule:S.base,...(S.baseAt?.sign===sign(S.base)?S.baseAt:{})},true)}${L.map(t=>row(t)).join('')}</tbody></table>`);
  put('studyBase',words(S.base).map(w=>`<li>${esc(w)}</li>`).join(''));$('studyTest').disabled=!!busy||!todo.length;$('studyTest').textContent=todo.length?`후보 ${todo.length}개 시험`:'시험할 후보 없음';
  $('studyHole').hidden=!Q?.hole;if(Q?.hole)put('studyHole',`<b>허점</b> <small>${esc(Q.hole.by)}</small><p>${esc(Q.hole.text)}</p>`);
  const sel=$('studyAi'),opt=has.map(a=>`<option value="${a}">${esc(AIS.find(x=>x[0]===a)[1])}</option>`).join('');if(sel.dataset.html!==opt){sel.innerHTML=opt;sel.dataset.html=opt;}if(ai)sel.value=ai;$('studyThink').disabled=!!busy||!ai||!Q;$('studyCost').textContent=ai?`약 ${h.cost.won(price())} · 허점은 ${AIS.find(x=>x[0]===other())[1]}`:'AI를 연결하면 후보를 더 찾을 수 있습니다';
  $('studyWatch').closest('section').hidden=!W.length&&!S.adopt;$('studyWatch').innerHTML=(S.adopt?`<div class="study-on"><b>직원들이 보는 기준: ${esc(S.adopt.name)}</b><small>${esc(S.adopt.at)}</small><button type="button" class="button" data-study="off">그만 쓰기</button></div>`:'')+W.map(t=>{const w=t.w,ready=w?.n>=20&&w.credit>0;return `<article class="study-watch"><div><b>${esc(t.name)}</b><small>${d8(t.watch)}부터 · ${w?`${d8(w.at)}까지 신호 ${w.n}건${w.n?`, 거래당 ${sg(w.avg,2)}`:''}`:'확인 전'}</small><p>${ready?'20건이 넘었고 이익입니다.':`신호 20건이 쌓이고 이익이면 직원 기준으로 올릴 수 있습니다.`}</p>${(watch[t.id]||[]).map(x=>`<button type="button" class="button" data-open="${esc(x.code)}">${esc(h.name(x.code))}<small>${d8(x.sig)} ${sg(x.ret)}</small></button>`).join('')}</div>${ready&&S.adopt?.name!==t.name?`<button type="button" class="button primary" data-study="adopt" data-id="${t.id}">직원 기준으로</button>`:''}</article>`;}).join('');}
 async function show(){paint();await count();if(h.connected()){try{has=(await h.pick('')).ok;has=AIS.map(a=>a[0]).filter(a=>has.includes(a));if(!has.includes(ai))ai=has.includes('claude-opus-5-6')?'claude-opus-5-6':has[0]||'';}catch(_){}paint();}}
 $('studyLoad').addEventListener('click',()=>{if(loading){halt=true;h.store.setItem(LOAD,'0');}else collect();});$('studyStop').addEventListener('click',()=>job?.stop());$('studyTest').addEventListener('click',()=>test(S.tries.filter(t=>t.q===q&&!t.a)));$('studyLook').addEventListener('click',look);$('studyThink').addEventListener('click',think);$('studyAi').addEventListener('change',e=>{ai=e.target.value;paint();});
 $('studyAsks').addEventListener('click',e=>{const b=e.target.closest('[data-ask]');if(b){q=b.dataset.ask;paint();}});$('studyDrop').addEventListener('click',()=>{S.ask=S.ask.filter(x=>x.id!==q);S.tries=S.tries.filter(t=>t.q!==q);q=S.ask[0]?.id||'';save();paint();});
 $('studyForm').addEventListener('submit',e=>{e.preventDefault();const t=$('studyText').value.trim().slice(0,120);if(!t)return;q=id();S.ask.push({id:q,text:t,note:''});$('studyText').value='';save();paint();});
 $('studyRoot').parentElement.addEventListener('click',e=>{const b=e.target.closest('[data-study]');if(!b)return;const t=S.tries.find(x=>x.id===b.dataset.id),k=b.dataset.study;if(k==='test')test([t]);if(k==='last')last(t);if(k==='del'){S.tries=S.tries.filter(x=>x!==t);save();paint();}if(k==='base'){S.base=clean(t.rule);S.baseAt=null;save();h.notify('출발 기준을 바꿨습니다. 새 후보는 이 기준과 견줍니다');paint();}if(k==='adopt'){S.adopt={name:t.name,rule:t.rule,at:h.now().text.slice(0,10)};save();h.report('lead',`「${t.name}」을 직원들이 보는 기준으로 올렸습니다.`);paint();}if(k==='off'){S.adopt=null;save();paint();}});
 // 새 후보를 손으로 만들기
 $('studyNew').addEventListener('click',()=>{const c=clean(S.base);$('studyFields').innerHTML=Object.entries(FIELDS).map(([k,[n,lo,hi,u]])=>`<label>${esc(n)}${Array.isArray(u)?`<select name="${k}"><option value="">보지 않음</option>${u.map((x,i)=>x&&`<option value="${i}" ${c[k]===i?'selected':''}>${esc(x)}</option>`).join('')}</select>`:`<span><input name="${k}" type="number" min="${lo}" max="${hi}" step="any" value="${c[k]??''}" placeholder="보지 않음">${esc(u)}</span>`}</label>`).join('');$('studyName').value='';$('studyDialog').showModal();});
 $('studyMake').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target),rule=clean(Object.fromEntries(Object.keys(FIELDS).map(k=>[k,f.get(k)])));if([sign(S.base),...S.tries.map(t=>sign(t.rule))].includes(sign(rule))){h.notify('이미 있는 기준입니다');return;}S.tries.push({id:id(),q,name:$('studyName').value.trim().slice(0,40)||diff(rule,S.base)[0].slice(0,40),why:'',by:'대표',rule,at:''});save();$('studyDialog').close();paint();});
 return {show,paint,reload(){if(busy)stale=true;else{read();paint();}},resume(){if(!loading&&h.connected()&&h.items().length&&h.store.getItem(LOAD)==='1')collect();},busy:id=>!!busy&&who===id,now:id=>busy&&who===id?`전략 연구 · ${busy}`:id==='audit'&&loading&&left?`전략 연구 자료 ${left.toLocaleString()}종목 남음`:'',
  // 직원에게 주는 것: 올린 기준과 이 종목이 조건마다 맞는지
  facts(bars){if(!S.adopt)return null;const i=bars.length-1,r=clean(S.adopt.rule);if(i<=LOOK)return null;const f=features(bars,sums(bars),i,null),c=conds(f,{...r,breadth:null});return {이름:S.adopt.name,'200일상단':bars[i].c>bars[i].upper?crossed(bars,i)?'오늘 넘음':'위에 있음':'아래',맞는조건:c.filter(x=>x[1]).map(x=>say(x[0],r[x[0]])),안맞는조건:c.filter(x=>!x[1]).map(x=>say(x[0],r[x[0]])),운용:['buy','first','stop','ma','half','hold'].filter(k=>r[k]!=null).map(k=>say(k,r[k]))};},
  summary:()=>({출발기준:words(S.base),시험:past().slice(-15),직원기준:S.adopt?.name||'아직 없음',지켜보는기준:S.tries.filter(t=>t.watch).map(t=>({이름:t.name,부터:t.watch,신호:t.w?.n??'확인 전'}))})};}
return {KEY,DB,FIELDS,BASE,SEED,clean,sign,words,diff,sums,features,conds,trade,simulate,stats,judge,judgeLast,bar,split,pack,unpack,join,parse,crossed,open,wrap,create};
});
