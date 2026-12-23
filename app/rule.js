/* 대표 매매 기준 — 많이 내린 종목이 횡보한 뒤 높은 거래량으로 200일 밴드 상단을 넘는 자리.
   조건검색·실시간 조건검색·차트·안건·직원·상시 근무·전략 연구가 모두 이 파일로 판정함. 다른 곳에 매수 기준을 따로 만들지 말 것.
   nh_bridge_core.py 의 rule_* 와 같은 식 (tests/duty.test.cjs 가 대조). 신호는 검토 자료이며 주문과 이어지지 않음 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanRule=api;})(globalThis,function(){
'use strict';
// NEED: 밴드 폭 순위까지 정확히 재는 데 드는 봉 수. FIRST: 한 번에 받을 수 있는 봉 수
const COST={buy:.0006,sell:.0026},CREDIT=.09,LOOK=250,RETEST=15,NEED=720,FIRST=500;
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
// 그 봉의 시가에 살 수 없거나(up) 팔 수 없는가. 거래가 없었거나 하루 내내 상·하한가에 묶인 날
const stuck=(bars,j,up)=>{const b=bars[j];if(!(b.v>0))return true;if(b.o!==b.h||b.o!==b.l)return false;const x=b.o/bars[j-1].c-1,m=b.t<'20150615'?.13:.25;return up?x>m:x<-m;};
const SHARE=.05;// 하루 거래대금 가운데 우리가 사고팔 수 있다고 보는 몫
// 신호 다음 날 시가부터 한 번의 매매. amount: 한 종목에 쓰려는 금액(억). 0이면 거래량 한도를 안 봄. 못 산 몫은 현금으로 셈. end: 볼 수 있는 마지막 봉. 끝까지 들고 있으면 그 종가로 셈. log.add: 지지를 확인한 날
function trade(bars,s,i,r,end,log={},amount=0){const level=bars[i].upper,legs=[];let stop=bars[i].l;if(r.stop===2){stop=Infinity;for(let k=i-60;k<i;k++)stop=Math.min(stop,bars[k].l);}
 const cap=j=>amount>0?bars[j].o*bars[j].v/1e8*SHARE/amount:Infinity,buy=(j,w)=>{const b=bars[j];if(b.dataBreak||stuck(bars,j,true))return 0;w=Math.min(w,cap(j));legs.push({w,px:b.o,t:b.t,j});return w;};let late=0;
 if(r.buy!==3&&!buy(i+1,r.buy===2?r.first/100:1))return null;let cash=0,held=legs.reduce((a,l)=>a+l.w,0),paid=0,touch=false,halved=false,done=null,cost=0;
 const mean=()=>legs.reduce((a,l)=>a+l.w*l.px,0)/legs.reduce((a,l)=>a+l.w,0),sell=(px,w,j)=>{cash+=w*(px*(1-COST.sell)/(mean()*(1+COST.buy))-1);paid+=w*days(legs[0].t,bars[j].t)/365*CREDIT;held-=w;};
 // k봉 시가부터 팔릴 때까지. 하한가·거래정지면 다음 날로 미루고 거래량이 적으면 나눠 팖
 const leave=k=>{for(let d=k;d<=end&&held>1e-9;d++){if(bars[d].dataBreak){sell(bars[d-1].c,held,d-1);done=d-1;break;}done=d;if(stuck(bars,d,false)){late++;continue;}sell(bars[d].o,Math.min(held,cap(d)),d);}};
 for(let j=i+1;j<=end;j++){const b=bars[j];if(b.dataBreak){if(held>0){sell(bars[j-1].c,held,j-1);done=j-1;}break;}
  if(held>0&&r.half&&!halved&&j>legs[0].j&&b.h>=mean()*(1+r.half/100)){halved=true;sell(Math.max(b.o,mean()*(1+r.half/100)),Math.min(held/2,cap(j)),j);stop=Math.max(stop,mean());}
  const line=avgAt(s,r.ma,j),out=b.c<stop||held>0&&j>legs[0].j&&b.c<line||held>0&&r.hold&&j-legs[0].j+1>=r.hold;
  if(out){if(held>0){if(j+1<=end)leave(j+1);else{sell(b.c,held,j);done=j;}}break;}
  if(b.l<=level*1.03)touch=true;
  if(r.buy!==1&&!halved&&touch&&j>i+1&&j-i<=RETEST&&b.c>=level&&b.c>b.o&&b.c>bars[j-1].h&&(r.buy===2?legs.length===1:!legs.length)){log.add=j;const w=r.buy===2?1-r.first/100:1;if(j+1<=end)held+=buy(j+1,w);}
  if(r.buy===3&&!legs.length&&j-i>RETEST)break;}
 if(!legs.length)return null;const open=held>1e-9;if(open){sell(bars[end].c,held,end);done=end;}
 return {sig:bars[i].t,t:legs[0].t,exit:bars[done].t,ret:cash*100,credit:(cash-paid)*100,hold:done-legs[0].j+1,legs:legs.length,open,late,got:legs.reduce((a,l)=>a+l.w,0)};}
/* ── 오늘 판정. 시장 체력은 한 종목 자료로 잴 수 없어 판정에서 빼고 '확인 못 함'으로 보임 */
const SAY={value:f=>`${Math.round(f.value).toLocaleString('ko-KR')}억`,drop:f=>`${f.drop.toFixed(1)}%`,bottom:f=>`${f.bottom}일`,baseRange:(f,r)=>`${f.range(r.baseDays).toFixed(1)}%`,width:f=>f.width==null?'자료 부족':`하위 ${f.width.toFixed(1)}%`,mesh:f=>`${f.mesh.toFixed(1)}%`,
 align:(f,r)=>(r.align===1?f.align:f.start)?'맞음':'아님',peak:f=>['없음','있음','넘음'][f.peak],prior:f=>`${f.prior}번`,vol:f=>`${f.vol.toFixed(1)}배`,close:f=>`${f.close.toFixed(0)}%`,obv:f=>`${f.obv}일`};
const broken=(bars,i)=>{for(let k=Math.max(1,i-LOOK+1);k<=i;k++)if(bars[k].dataBreak)return true;return false;};
const local=r=>({...clean(r||BASE),breadth:null});
const passes=(bars,s,i,r)=>crossed(bars,i)&&!broken(bars,i)&&conds(features(bars,s,i,null),r).every(c=>c[1]);
const stopAt=(bars,k,r)=>{if(r.stop!==2)return bars[k].l;let m=Infinity;for(let j=k-60;j<k;j++)m=Math.min(m,bars[j].l);return m;};
// i봉이 매수 신호인가. kind: breakout 상단을 넘은 날 · retest 넘은 뒤 지지를 확인한 날. at: 넘은 봉. 아니면 null
function signal(bars,i,rule){const r=local(rule);if(!(i>LOOK)||!bars[i])return null;let s=null;const S=()=>s??=sums(bars),out=(kind,k)=>({kind,at:k,stop:stopAt(bars,k,r),vol:bars[k-1].vol20>0?bars[k].v/bars[k-1].vol20:0});
 if(r.buy!==3&&crossed(bars,i)&&passes(bars,S(),i,r))return out('breakout',i);
 if(r.buy!==1)for(let k=i-2;k>=i-RETEST&&k>LOOK;k--)if(crossed(bars,k)&&passes(bars,S(),k,r)){const log={};trade(bars,s,k,r,i,log);if(log.add===i)return out('retest',k);}
 return null;}
// 넘은 뒤 지지 확인을 기다리는 중인가
function waiting(bars,i,rule){const r=local(rule);if(r.buy===1)return false;const s=sums(bars);for(let k=i;k>i-RETEST&&k>LOOK;k--)if(crossed(bars,k)&&passes(bars,s,k,r)){const log={};trade(bars,s,k,r,i,log);if(!log.add)return true;}return false;}
/* 넘기 전 준비. i봉 종가까지로 셈하고, 넘는 날에만 알 수 있는 것(거래량·종가 위치·OBV)은 뺌. 넘은 뒤면 null.
   CHANCE: 처음 기준에서 준비 조건이 다 맞은 채 하루 움직임 0~1·1~2·2~3배 거리일 때 20거래일 안에 매수 신호가 난 비율(tools/ready_check.cjs). 오를 확률이 아님 */
const PREP=3,CHANCE=[30,21,18],LATE=['vol','close','obv'];
// 다음 봉이 얼마를 넘어 마감해야 200일 밴드 상단을 넘는가. 그 봉의 종가가 밴드도 함께 끌어올림
function crossAt(bars,i){let s=0,q=0;for(let k=i-198;k<=i;k++){s+=bars[k].c;q+=bars[k].c**2;}const f=p=>{const m=(s+p)/200;return p-m-2*Math.sqrt(Math.max(0,(q+p*p)/200-m*m));};let lo=0,hi=s/199;while(f(hi)<=0)hi*=1.5;for(let n=0;n<50;n++){const m=(lo+hi)/2;f(m)>0?hi=m:lo=m;}return hi;}
function ready(bars,i,rule,now=null){const b=bars[i],z=now||b;if(!(i>LOOK)||!b?.ready||b.c>b.upper||z.c>z.upper||broken(bars,i))return null;const r=local(rule),L=bars.slice(0,i+1);L.push({...b});const f=features(L,sums(L),i+1,null),list=conds(f,{...r,...(r.peak?{peak:1}:{})}).filter(c=>!LATE.includes(c[0])).map(([k,ok])=>({k,ok,label:k==='baseRange'?`${r.baseDays}일 고저 폭 ${r.baseRange}% 이하`:say(k,k==='peak'?1:r[k]),value:SAY[k](f,r)})),ok=list.every(c=>c.ok),px=crossAt(bars,i),atr=(z.upper-z.c)/b.atr,near=ok&&atr<PREP;
 return {ok,near,conds:list,met:list.filter(c=>c.ok).length,n:list.length,left:(px/z.c-1)*100,atr,px,vol:(r.vol||0)*b.vol20,chance:near&&sign(rule||BASE)===sign(BASE)?CHANCE[Math.min(2,Math.floor(atr))]:null};}
/* 눌림 없이 급하게 올라와 넘었는가: 앞 60봉 저가부터 오른 폭(%). HOT 이상이면 보류를 권함(tools/climb_check.cjs). 매수 조건에는 넣지 않은 참고 */
const HOT=34;function climb(bars,i,px=bars[i].c){let lo=Infinity;for(let k=Math.max(0,i-60);k<i;k++)lo=Math.min(lo,bars[k].l);return (px/lo-1)*100;}
// 화면에 보일 조건표. state: 오늘 넘음 | 위에 있음 | 아래. 자료가 모자라면 null
function check(bars,i,rule){const full=clean(rule||BASE),r=local(rule);if(!(i>LOOK)||!bars[i]||broken(bars,i))return null;const f=features(bars,sums(bars),i,null),sig=signal(bars,i,rule);
 const list=[{k:'cross',label:'종가가 200일 밴드 상단을 넘음 (양봉)',ok:crossed(bars,i),value:bars[i].c>bars[i].upper?crossed(bars,i)?'오늘 넘음':'위에 있음':`${((bars[i].upper/bars[i].c-1)*100).toFixed(1)}% 남음`},...conds(f,r).map(([k,ok])=>({k,label:k==='baseRange'?`${r.baseDays}일 고저 폭 ${r.baseRange}% 이하`:say(k,r[k]),ok,value:SAY[k](f,r)}))];
 if(full.breadth!=null)list.push({k:'breadth',label:say('breadth',full.breadth),ok:null,value:'확인 못 함'});
 return {signal:sig,wait:!sig&&waiting(bars,i,rule),conds:list,met:list.filter(c=>c.ok).length,n:list.filter(c=>c.ok!==null).length,stop:sig?.stop??stopAt(bars,i,r),line:avgAt(sums(bars),r.ma,i),ma:r.ma,run:['buy','first','stop','ma','half','hold'].filter(k=>full[k]!=null).map(k=>say(k,full[k]))};}
// 봉을 덜 받았을 때 쓰는 느슨한 기준. 이것도 못 맞추면 나머지 봉을 받을 필요가 없음
const loose=r=>({...clean(r||BASE),drop:null,width:null});
return {FIELDS,BASE,LOOK,RETEST,NEED,FIRST,clean,sign,say,words,sums,avgAt,crossed,features,conds,trade,stuck,SHARE,days,signal,waiting,check,loose,local,ready,crossAt,PREP,climb,HOT};
});
