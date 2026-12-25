/* 파르티잔 차트의 계산. 목표는 하나: 많이 내린 종목이 매집을 끝내고 200일 밴드가 좁아졌다가 터지는 때를, 너무 이르지 않게 찾는 것.
   여러 기법을 따로 보이지 않고 선 하나(모은 선), 점수 하나(준비도), 단계 하나, 결론 하나로 모음.
   모두 그날까지의 자료로만 계산함. 매수 기준은 app/rule.js 하나뿐이고(65번) 여기서는 새 매수 신호를 내지 않음. 주문과 이어지지 않음 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanCore=api;})(globalThis,function(){
'use strict';
const VERSION=1,NEED=260,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,ramp=(v,a,b)=>clamp((v-a)/(b-a));
// 앞에서부터 더한 값. sum(i,n): i봉까지 n봉의 합
const roll=a=>{const s=new Float64Array(a.length+1);for(let i=0;i<a.length;i++)s[i+1]=s[i]+(+a[i]||0);return (i,n)=>s[i+1]-s[Math.max(0,i+1-n)];};
// 최근 n봉의 최대·최소를 한 번에
function edge(a,n,sign){const q=[],out=new Float64Array(a.length);let h=0;for(let i=0;i<a.length;i++){while(q.length>h&&sign*a[q[q.length-1]]<=sign*a[i])q.pop();q.push(i);if(q[h]<=i-n)h++;out[i]=a[q[h]];}return out;}
// 최근 n봉 안에서 지금 값보다 작은 비율. 5봉마다 뽑아 셈
function rankOf(a,i,n){let c=0,l=0;for(let k=i-5;k>=Math.max(0,i-n);k-=5)if(Number.isFinite(a[k])){c++;if(a[k]<a[i])l++;}return c>=12?l/c:null;}

/* 물량 지도: 어느 값에 산 물량이 아직 남았는지 어림함. 날마다 (그날 거래량 ÷ 지난 250일 거래량)만큼 옛 물량이 손바뀜하고 그날 값에 새로 쌓인다고 봄.
   실제 계좌 자료가 아니라 거래량으로 셈한 추정 */
const BIN=Math.log(1.02);
function supply(bars,at=-1){const N=bars.length,out=[],V=roll(bars.map(b=>b.v)),L=Math.min(...bars.map(b=>b.l>0?b.l:Infinity)),H=Math.max(...bars.map(b=>b.h)),n=Math.max(1,Math.ceil(Math.log(H/L)/BIN)+1),bin=p=>clamp(Math.floor(Math.log(p/L)/BIN),0,n-1)|0,chip=new Float64Array(n),floor=edge(bars.map(b=>b.l),250,-1);let snap=null,peak=0,zone=-1;
 for(let i=0;i<N;i++){const b=bars[i],turn=Math.min(.35,b.v/(V(i,250)||1));for(let k=0;k<n;k++)chip[k]*=1-turn;const a=bin(b.l>0?b.l:b.c),z=bin(b.h);for(let k=a;k<=z;k++)chip[k]+=turn/(z-a+1);
  const now=bin(b.c),lo=bin(floor[i]),top=bin(floor[i]*1.25);let all=0,above=0,near=0,low=0;for(let k=0;k<n;k++){const v=chip[k];all+=v;if(k>now&&k<=now+15)above+=v;if(Math.abs(k-now)<=5)near+=v;if(k>=lo&&k<=top)low+=v;}
  if(lo!==zone){zone=lo;peak=low;}peak=Math.max(peak*.9995,low);   // 바닥 값이 바뀌면 새로 셈
  out.push({over:all?above/all:0,near:all?near/all:0,low:all?low/all:0,kept:peak?low/peak:1});if(i===at)snap=Array.from(chip,(v,k)=>({price:L*Math.exp((k+.5)*BIN),v:all?v/all:0,low:k>=lo&&k<=top}));}
 return {days:out,snap};}

/* 모은 선: 5·10·20·60·120일선, 일목 기준선, 돌파일 평균값(앵커드 VWAP)을 하나로 합침.
   선마다 지난 120봉에 닿았을 때 지킨 비율로 무게를 줌. 폭(spread)은 선들이 흩어진 정도라, 좁을수록 힘이 모인 것 */
const LINES=[5,10,20,60,120];
function ribbon(bars,anchors=[]){const N=bars.length,C=roll(bars.map(b=>b.c)),R=roll(bars.map((b,i)=>i?Math.max(b.h-b.l,Math.abs(b.h-bars[i-1].c),Math.abs(b.l-bars[i-1].c)):b.h-b.l)),hi=edge(bars.map(b=>b.h),26,1),lo=edge(bars.map(b=>b.l),26,-1),lines=LINES.map(n=>bars.map((_,i)=>i>=n-1?C(i,n)/n:null));
 lines.push(bars.map((_,i)=>i>=25?(hi[i]+lo[i])/2:null));const vw=Array(N).fill(null);let a=-1,pv=0,vv=0;const set=new Set(anchors);for(let i=0;i<N;i++){const b=bars[i];if(set.has(i)){a=i;pv=vv=0;}if(a<0)continue;pv+=(b.h+b.l+b.c)/3*b.v;vv+=b.v;if(vv>0)vw[i]=pv/vv;}lines.push(vw);
 const hits=lines.map(()=>[]),W=lines.map(()=>[0,0]),out=[];
 for(let i=0;i<N;i++){const atr=R(i,20)/Math.min(i+1,20);
  // 닿은 지 3봉이 지난 것만 채점하므로 앞을 보지 않음
  const j=i-3;if(j>0)lines.forEach((l,k)=>{const m=l[j],p=l[j-1];if(m==null||p==null)return;const up=bars[j-1].c>p,touch=up?bars[j].l<=m+atr*.25:bars[j].h>=m-atr*.25;if(touch){const ok=up?bars[i].c>=m:bars[i].c<=m;hits[k].push([j,ok]);W[k][0]++;if(ok)W[k][1]++;}while(hits[k].length&&hits[k][0][0]<j-120){const x=hits[k].shift();W[k][0]--;if(x[1])W[k][1]--;}});
  let s=0,w=0;const at=[];lines.forEach((l,k)=>{const m=l[i];if(m==null)return;const g=(W[k][1]+3)/(W[k][0]+6),ww=g*g;at.push([m,ww]);s+=m*ww;w+=ww;});if(at.length<4){out.push(null);continue;}const line=s/w,sp=Math.sqrt(at.reduce((q,[m,ww])=>q+ww*(m-line)**2,0)/w);out.push({line,spread:sp/line,atr});}
 return out;}

/* 준비도의 재료. 0~1 로 맞춤. 이름은 화면과 직원 자료에 그대로 씀 */
const PARTS={
 updown:['매집','오른 날 거래량이 더 많음'],obv:['매집','값보다 누적 거래량이 먼저 오름'],cmf:['매집','종가가 봉 위쪽에서 끝남'],kept:['매집','바닥에서 산 물량이 남아 있음'],
 width:['조임','200일 밴드가 좁음'],knot:['조임','이평선이 한데 모임'],calm:['조임','하루 흔들림이 줄어듦'],dry:['조임','거래가 마름'],
 near:['자리','상단선에 가까움'],turn:['자리','200일선이 더 내리지 않음'],rise:['자리','모은 선이 오르기 시작함'],clear:['자리','위쪽 매물이 적음']};
const KEYS=Object.keys(PARTS),GROUPS=['매집','조임','자리'];
// 처음 값은 모두 같은 무게. 실제 주가로 앞 기간에서만 맞춘 값이 있으면 fit 에 넣음 (tools/core_check.cjs)
const FIT=null;
// 돌파 전날 준비도가 이보다 낮은 돌파(아래 1/5)는 2021년까지와 2022년부터 모두 결과가 가장 나빴음
const THIN=54;
function parts(bars,rib,sup){const N=bars.length,up=[],dn=[],mf=[],tr=[];for(let i=0;i<N;i++){const b=bars[i],p=bars[i-1];up.push(p&&b.c>p.c?b.v:0);dn.push(p&&b.c<p.c?b.v:0);mf.push(b.mf||0);tr.push(b.tr??b.h-b.l);}
 const U=roll(up),D=roll(dn),M=roll(mf),V=roll(bars.map(b=>b.v)),T=roll(tr),obv=bars.map(b=>b.obv),C=bars.map(b=>b.c),oh=edge(obv,120,1),ol=edge(obv,120,-1),ch=edge(C,120,1),cl=edge(C,120,-1),width=bars.map(b=>b.ready?b.width:NaN),knot=rib.map(r=>r?r.spread:NaN),out=[];
 const at=(v,l,h)=>h>l?(v-l)/(h-l):.5;
 for(let i=0;i<N;i++){const b=bars[i];if(i<NEED||!b.ready||!rib[i]||!rib[i-10]){out.push(null);continue;}const u=U(i,50),d=D(i,50),atr=rib[i].atr||1e-9,w=rankOf(width,i,500),k=rankOf(knot,i,250),t10=T(i,10)/10/b.c,t60=T(i,60)/60/b.c,mid0=bars[i-20].mid;
  out.push({updown:ramp(u/(u+d||1),.4,.65),obv:ramp(at(b.obv,ol[i],oh[i])-at(b.c,cl[i],ch[i])*.6,-.1,.6),cmf:ramp(M(i,60)/(V(i,60)||1),-.12,.12),kept:ramp(sup[i].kept,.4,.95)*ramp(sup[i].low,.05,.4),
   width:w==null?.5:1-w,knot:k==null?.5:1-k,calm:1-ramp(t10/t60,.6,1.2),dry:1-ramp(V(i,10)/10/(V(i,60)/60||1),.4,1.3),
   near:b.c>b.upper?1:1-ramp((b.upper-b.c)/atr,.5,8),turn:ramp((b.mid/mid0-1)*100,-2.5,.5),rise:ramp((rib[i].line/rib[i-10].line-1)*100,-2,2),clear:1-ramp(sup[i].over,.05,.6)});}
 return out;}
const sig=x=>1/(1+Math.exp(-x));
// 준비도 0~100. fit 이 있으면 {mean, w} 로 더한 값, 없으면 세 묶음의 평균
function score(p,fit=FIT){if(!p)return null;const g=GROUPS.map(n=>{const k=KEYS.filter(x=>PARTS[x][0]===n);return Math.round(k.reduce((a,x)=>a+p[x],0)/k.length*100);});return {all:fit?Math.round(clamp(sig(KEYS.reduce((a,k)=>a+(p[k]-fit.mean[k])*fit.w[k],0)))*100):Math.round(g.reduce((a,b)=>a+b,0)/3),g};}

/* 단계. 앞에서 이미 넘은 것은 돌파 뒤로 셈 */
const STAGE={down:['내리는 중','#5b7fb8'],floor:['바닥 확인','#7a8290'],gather:['모으는 중','#8d7bc4'],coil:['조이는 중','#e0b04a'],burst:['터지는 중','#ff6b57'],run:['오르는 중','#e4505a'],cool:['식는 중','#a98262']};
function stages(bars,rib,pts,sc){const N=bars.length,out=[],low=edge(bars.map(b=>b.l),250,-1),top=edge(bars.map(b=>b.h),500,1);let burst=-1,lowAt=0;for(let i=0;i<N;i++){const b=bars[i],p=bars[i-1];if(b.l<=low[i])lowAt=i;if(!pts[i]){out.push(null);continue;}
  if(b.c>b.upper&&p.c<=p.upper&&(burst<0||i-burst>20))burst=i;const r=rib[i];if(burst>=0&&b.c<b.mid)burst=-1;
  let s;if(burst>=0)s=i-burst<=5&&b.c>=b.upper?'burst':b.c>=r.line?'run':'cool';else{const [a,q]=sc[i].g,fell=1-low[i]/top[i]>=.3;s=i-lowAt<20||b.c<b.mid&&pts[i].turn<.35&&b.c<r.line?'down':a>=50&&q>=55&&pts[i].turn>=.35?'coil':a>=50?'gather':fell||b.c<b.mid?'floor':'gather';}
  out.push({s,burst});}
 return out;}

/* 모양. 되돌림이 ATR 2.5배를 넘을 때 앞 고점·저점을 확정함. at 은 확정한 봉이라 그 전에는 쓰지 않음 */
function pivots(bars,rib,k=2.5){const out=[];let dir=0,hi=0,lo=0;for(let i=1;i<bars.length;i++){if(bars[i].h>bars[hi].h)hi=i;if(bars[i].l<bars[lo].l)lo=i;const need=k*(rib[i]?.atr||bars[i].c*.03);
  if(dir>=0&&bars[hi].h-bars[i].c>need&&hi<i){out.push({i:hi,p:bars[hi].h,k:1,at:i});dir=-1;lo=i;for(let j=hi+1;j<=i;j++)if(bars[j].l<bars[lo].l)lo=j;}
  else if(dir<=0&&bars[i].c-bars[lo].l>need&&lo<i){out.push({i:lo,p:bars[lo].l,k:-1,at:i});dir=1;hi=i;for(let j=lo+1;j<=i;j++)if(bars[j].h>bars[hi].h)hi=j;}}
 return out;}
function rsi(bars,n=14){let g=0,l=0;return bars.map((b,i)=>{if(!i)return 50;const d=b.c-bars[i-1].c,a=1/Math.min(i,n);g+=(Math.max(0,d)-g)*a;l+=(Math.max(0,-d)-l)*a;return g+l?100*g/(g+l):50;});}
const FIB=[.382,.5,.618];
const NF=new Intl.NumberFormat('ko-KR');
function shapes(bars,piv,R,i,atr){const P=piv.filter(x=>x.at<=i).slice(-9),out=[],b=bars[i],n=P.length,add=(name,dir,power,say,more={})=>out.push({name,dir,power,say,...more}),won=v=>NF.format(Math.round(v));if(n<3)return out;
 const lows=P.filter(x=>x.k<0),highs=P.filter(x=>x.k>0),same=(x,y)=>Math.abs(x.p-y.p)<=Math.max(atr*1.2,y.p*.03);
 // 쌍바닥·삼중바닥, 쌍봉·삼중봉. 값이 비슷하고 10봉 넘게 떨어져 있을 때만
 for(const [L,k] of [[lows,-1],[highs,1]]){const z=L.at(-1);if(!z||i-z.i>80)continue;const m=[z];for(let j=L.length-2;j>=0&&m.length<3;j--)if(same(L[j],z)&&m[0].i-L[j].i>=10)m.unshift(L[j]);else if(k<0?L[j].p<z.p:L[j].p>z.p)break;if(m.length<2)continue;
  let neck=k<0?-Infinity:Infinity;for(let j=m[0].i;j<=z.i;j++)neck=k<0?Math.max(neck,bars[j].h):Math.min(neck,bars[j].l);const done=k<0?b.c>neck:b.c<neck,name=`${m.length===3?'삼중':'쌍'}${k<0?'바닥':'봉'}`;if(k<0?b.c<z.p:b.c>z.p*1.01)continue;add(name,-k,done?1:.5,done?`${name} 완성. 목선 ${won(neck)}을 ${k<0?'넘음':'깸'}`:`${name} 모양. 목선 ${won(neck)}을 ${k<0?'넘어야':'깨면'} 완성`,{neck,pts:m});}
 // N자: 오른 뒤 되돌림이 얼마인지와, 같은 폭만큼 더 갔을 때의 값
 const c=P.at(-1),h=P.at(-2),a=P.at(-3);if(c.k<0&&c.p>a.p&&b.c>c.p){const back=(h.p-c.p)/(h.p-a.p),fib=FIB.reduce((x,y)=>Math.abs(y-back)<Math.abs(x-back)?y:x),good=back>=.3&&back<=.68;add('N자',1,good?b.c>h.p?1:.6:.2,`${(back*100).toFixed(0)}% 되돌린 N자${good?` (피보나치 ${(fib*100).toFixed(1)}% 자리)`:back<.3?'. 되돌림이 얕음':'. 되돌림이 깊음'}`,{goal:c.p+(h.p-a.p),far:c.p+(h.p-a.p)*1.618,pts:[a,h,c]});}
 // 엘리어트: 세 규칙(2파가 시작을 깨지 않음, 3파가 가장 짧지 않음, 4파가 1파와 겹치지 않음)을 지킬 때만 셈
 for(const s of [5,3]){const w=P.slice(-s);if(w.length<s||w[0].k>0)continue;if(s===3){if(w[2].p>w[0].p&&b.c>w[1].p){add('엘리어트',1,.6,'3파로 볼 수 있는 자리 (1파 고점을 넘음)',{pts:w});break;}}else{const [o,p1,p2,p3,p4]=w.map(x=>x.p);if(p2>o&&p3>p1&&p4>p1&&b.c>p4){const five=b.c-p4,ok=p3-p2>=p1-o||p3-p2>=five;if(ok){add('엘리어트',-1,b.c>p3?.7:.3,`5파로 볼 수 있는 자리. 마지막 오름일 수 있음`,{pts:w});break;}}}}
 // 다이버전스: 값과 RSI가 어긋남
 for(const [L,k] of [[highs,1],[lows,-1]]){const y=L.at(-1),x=L.at(-2);if(!x||i-y.i>40)continue;const d=R[y.i]-R[x.i];if(k>0&&y.p>x.p&&d<=-3)add('다이버전스',-1,.6,`고점은 높아졌는데 RSI는 ${(-d).toFixed(0)} 낮아짐`,{pts:[x,y]});if(k<0&&y.p<x.p&&d>=3)add('다이버전스',1,.5,`저점은 낮아졌는데 RSI는 ${d.toFixed(0)} 높아짐`,{pts:[x,y]});}
 // 스프링: 앞 60봉 저가를 깼다가 3봉 안에 되찾음
 for(let j=i-1;j>Math.max(61,i-25);j--){let m=Infinity;for(let q=j-60;q<j;q++)m=Math.min(m,bars[q].l);if(bars[j].l<m){let ok=false;for(let q=j;q<=Math.min(i,j+3);q++)ok||=bars[q].c>m;if(ok&&b.c>m)add('스프링',1,.6,`앞 저가 ${won(m)}을 깼다가 바로 되찾음`,{pts:[{i:j,p:bars[j].l}]});break;}}
 return out;}

/* 자리 지킴: 120봉 안에서 확정된 저점 둘 이상이 차례로 높아지고, 최근 60봉 가운데 상단선 20% 안에서 끝난 날이 80% 이상 (tools/hold_check.cjs) */
const low=new WeakMap();function holding(bars,i){const z=bars[i];if(i<120||!z?.ready)return null;const g=bars.at(-1),key=`${bars.length}|${g.c}|${g.l}|${g.h}`;let P=low.get(bars);if(P?.key!==key){P={key,L:pivots(bars,bars.map(b=>({atr:b.atr}))).filter(x=>x.k<0)};low.set(bars,P);}const L=P.L.filter(x=>x.at<=i&&x.i>i-120);let up=0,near=0;for(let q=L.length-1;q>0&&L[q].p>=L[q-1].p-.3*z.atr;q--)up++;for(let k=i-59;k<=i;k++)if(bars[k].ready&&bars[k].c>=bars[k].upper*.8)near++;return {ok:near>=48&&up>=1&&z.c>L.at(-1).p,near,lows:L.slice(-1-up).map(x=>x.p)};}
/* 넘은 신호를 보류할 까닭. 매수 조건이 아니라 신호에 붙는 주의. 처음 542종목에서는 두 기간 모두 뚜렷했지만, 규칙을 만들 때 쓰지 않은 2,253종목에서는 다른 신호와 다르지 않았음(2026-12-25, docs/STRATEGY.md) */
function careful(bars,i,px){const R=globalThis.PartisanRule||require('./rule.js'),v=R.climb(bars,i,px),h=holding(bars,i),why=[];if(v>=R.HOT)why.push(`60일 저가에서 ${Math.round(v)}% 급하게 올라옴`);if(h&&!h.ok)why.push(h.near<48?'상단선 가까이에서 버틴 날이 적음':'저점을 차례로 올리지 못함');return {why,climb:v,hold:!!h?.ok,lows:h?.lows||[]};}

/* 돌파 관심: 매매 기준의 조건을 다 갖추지는 못했지만 자리를 지키다가, 급하게 오르지 않은 채 상단선을 넘은 날(tools/entry_check.cjs).
   매수 신호가 아님. 차트의 '관심'과 조건검색의 '관심'이 같이 씀 */
function solid(bars,i){const R=globalThis.PartisanRule||require('./rule.js');return R.crossed(bars,i)&&bars[i-1].value20>=30&&!bars.slice(Math.max(0,i-R.LOOK),i+1).some(b=>b.dataBreak)&&R.climb(bars,i)<R.HOT&&!!holding(bars,i)?.ok;}

/* 한 종목 전부. bars: PartisanEngine.indicators 결과 */
function read(bars,opt={}){const anchors=[];for(let i=NEED;i<bars.length;i++)if(bars[i].ready&&bars[i].c>bars[i].upper&&bars[i-1].c<=bars[i-1].upper&&(!anchors.length||i-anchors.at(-1)>20))anchors.push(i);
 const rib=ribbon(bars,anchors),sup=supply(bars,opt.at??bars.length-1),pts=parts(bars,rib,sup.days),sc=pts.map(p=>score(p,opt.fit)),st=stages(bars,rib,pts,sc);return {rib,sup:sup.days,snap:sup.snap,pts,sc,st,piv:opt.fast?null:pivots(bars,rib),rsi:opt.fast?null:rsi(bars)};}

// 같은 일봉을 차트와 결론이 함께 쓰므로 한 번만 셈함
const kept=new WeakMap();function cached(bars){const z=bars.at(-1),key=`${bars.length}|${z.c}|${z.v}`,had=kept.get(bars);if(had?.key===key)return had.x;const x=read(bars);kept.set(bars,{key,x});return x;}

/* 결론 하나. x: read 결과. more: {rule 기준 신호, high 고가권 점검, guard 지키는 선, flow 수급, strong 지수보다 강함} */
function judge(bars,x,i,more={}){const s=x.st[i],p=x.pts[i],q=x.sc[i];if(!s)return null;const b=bars[i],r=x.rib[i],won=v=>NF.format(Math.round(v)),S=shapes(bars,x.piv||[],x.rsi||[],i,r.atr),pro=[],con=[],put=(d,w,t)=>(d>0?pro:con).push([w,t]);
 for(const z of S)put(z.dir,z.power,z.say);const after=s.s==='burst'||s.s==='run'||s.s==='cool';
 if(!after)for(const k of KEYS){if(p[k]>=.7)put(1,p[k]*.6,PARTS[k][1]);if(p[k]<=.25&&k!=='near')put(-1,(1-p[k])*.6,{updown:'내린 날 거래량이 더 많음',obv:'누적 거래량이 따라오지 않음',cmf:'종가가 봉 아래쪽에서 끝남',kept:'바닥 물량이 빠졌거나 덜 쌓임',width:'200일 밴드가 아직 넓음',knot:'이평선이 흩어져 있음',calm:'흔들림이 아직 큼',dry:'거래가 아직 마르지 않음',turn:'200일선이 아직 내려감',rise:'모은 선이 아직 내려감',clear:'위쪽에 물린 물량이 많음'}[k]);}
 else{put(x.sup[i].kept>=.5?1:-1,.8,`바닥에서 산 물량이 ${Math.round(x.sup[i].kept*100)}% 남은 것으로 추정`);if(more.high?.n)put(-1,.4+more.high.n*.25,more.high.names.join(', '));if(b.c>=r.line)put(1,.5,'모은 선 위');else put(-1,.9,'모은 선 아래로 내려옴');}
 if(more.flow)put(more.flow.sum>0?1:-1,.6,`외국인·기관 ${more.flow.days}일 합 ${more.flow.sum>0?'순매수':'순매도'}`);if(more.strong!=null)put(more.strong>0?1:-1,.5,`60일 동안 지수보다 ${more.strong>0?'강함':'약함'} (${more.strong>0?'+':''}${more.strong.toFixed(1)}%p)`);
 const cut=L=>L.sort((a,b)=>b[0]-a[0]).slice(0,3).map(y=>y[1]),sum=L=>L.reduce((a,y)=>a+y[0],0),risk=sum(con)/(sum(con)+sum(pro)||1),far=(b.upper/b.c-1)*100,G=more.guard||r.line,N=S.find(z=>z.name==='N자'),goal=N&&N.goal>b.c?N.goal:null;
 let act,say,next;const bad=con.sort((a,b)=>b[0]-a[0])[0]?.[1];
 if(s.s==='down'){act='이름';say='아직 내리는 중. 사기에 이름';next='저가를 깨지 않고 20거래일이 지나는지';}
 else if(s.s==='floor'){act='이름';say='바닥은 다지는 중이나 매집이 덜 됨';next='오른 날 거래량이 내린 날보다 많아지는지';}
 else if(s.s==='gather'){act='기다림';say=q.g[0]>=50?'모이는 중. 아직 덜 조여짐':'방향이 정해지지 않음';next=`이평선이 모이고 거래가 마르는지. 상단선 ${won(b.upper)}`;}
 else if(s.s==='coil'){act='지켜봄';say=`매집과 조임이 함께 보임. 상단선까지 ${far.toFixed(1)}%`;next=`${won(b.upper)}을 거래량을 싣고 종가로 넘는지`;}
 else if(s.s==='burst'){const ok=!!more.rule,was=x.sc[s.burst-1]?.all??100,thin=was<THIN;act=ok?'기준 충족':'확인';say=ok?'매매 기준에 맞는 돌파':thin?`준비가 덜 된 채 넘음 (전날 준비도 ${was}). 가짜 돌파가 많았던 자리`:`상단선을 넘었으나 매매 기준에는 모자람`;next=`${won(b.upper)} 위에서 버티는지`;}
 else if(s.s==='run'){const h=more.high?.n>=3||risk>.65;act=h?'줄이기 살핌':'버팀';say=h?`오르는 중이나 ${bad}`:'오르는 흐름이 이어짐';next=`${won(G)}을 지키는지`;}
 else{act='정리 살핌';say='돌파 뒤 힘이 빠짐';next=`모은 선 ${won(r.line)}을 되찾는지`;}
 return {stage:s.s,name:STAGE[s.s][0],color:STAGE[s.s][1],ready:q.all,groups:q.g,act,say,next,pro:cut(pro),con:cut(con),risk,hold:G,goal,shapes:S,upper:b.upper,kept:x.sup[i].kept};}
/* 봉 안의 매수·매도 추정. 앞 체결보다 오르면 산 것, 내리면 판 것으로 셈(틱 규칙). 실제 체결 구분이 아님 */
function delta(bars){let s=0,d=1;return bars.map((b,i)=>{const p=bars[i-1];if(p&&b.c!==p.c)d=b.c>p.c?1:-1;const r=b.h-b.l,k=r>0?(2*b.c-b.h-b.l)/r:d;s+=k*b.v;return {buy:b.v*(1+k)/2,sell:b.v*(1-k)/2,sum:s};});}
function foot(bars,n=24){if(!bars.length)return [];const D=delta(bars),lo=Math.min(...bars.map(b=>b.l)),hi=Math.max(...bars.map(b=>b.h)),z=(hi-lo)/n||1,out=Array.from({length:n},(_,k)=>({price:lo+(k+.5)*z,buy:0,sell:0}));bars.forEach((b,i)=>{const a=clamp(Math.floor((b.l-lo)/z),0,n-1),e=clamp(Math.floor((b.h-lo)/z),0,n-1);for(let k=a;k<=e;k++){out[k].buy+=D[i].buy/(e-a+1);out[k].sell+=D[i].sell/(e-a+1);}});return out;}
/* 각도. 모은 선이 하루에 오르는 폭과 값이 벌어진 거리를 그 종목의 하루 움직임으로 나눠, 큰 종목과 작은 종목을 같은 잣대로 봄.
   부담: 오르는 모은 선에서 4배 넘게 벌어짐. 한 달 안에 크게(5배) 밀린 비율이 보통 7~8%, 이 자리는 18~21%(tools/angle_check.cjs). 탄력: 가파르고 아직 덜 벌어짐. 방향을 맞히는 값이 아니라 흔들림의 크기 */
const STEEP=.2,FAR=4;function lean(x,bars,i){const r=x.rib[i],p=x.rib[i-5];if(!r||!p||!(r.atr>0))return null;const slope=(r.line-p.line)/5/r.atr,gap=(bars[i].c-r.line)/r.atr;return {slope,gap,k:slope>0&&gap>=FAR?'부담':slope>=STEEP&&gap>0?'탄력':''};}
/* 비중. 하루 움직임이 보통 종목보다 크면 그만큼 적게. 켈리 비중은 신호 성적이 쌓인 뒤 그림자 기록이 셈함 */
const USUAL=.0435;const size=b=>b?.atr>0?Math.max(.2,Math.min(1,USUAL/(b.atr/b.c))):1;
/* 주봉으로 본 200 밴드. 일봉 돌파가 큰 흐름의 어디쯤인지 보는 것이고 매수 조건이 아님(위치에 따른 성적은 두 기간에서 엇갈렸음, docs/STRATEGY.md) */
const WEEKS=200,weekOf=t=>Math.floor((Date.UTC(+t.slice(0,4),+t.slice(4,6)-1,+t.slice(6,8))/864e5+3)/7);
function weekly(bars,i=bars.length-1){const c=[];let last=null;for(let k=i;k>=0&&c.length<=WEEKS;k--){const w=weekOf(String(bars[k].t));if(!(w>0))return null;if(w!==last){last=w;c.push(bars[k].c);}}if(c.length<WEEKS)return null;c.length=WEEKS;const mid=c.reduce((a,b)=>a+b,0)/WEEKS,sd=Math.sqrt(c.reduce((a,b)=>a+(b-mid)**2,0)/WEEKS),upper=mid+2*sd,p=c[0];return {upper,mid,gap:(upper/p-1)*100,at:p>upper?'상단 위':p>mid?'중심선 위':'중심선 아래'};}
return {holding,careful,solid,weekly,lean,size,USUAL,FAR,STEEP,THIN,VERSION,NEED,PARTS,KEYS,GROUPS,FIT,STAGE,LINES,supply,ribbon,parts,score,stages,pivots,shapes,rsi,read,cached,judge,delta,foot,clamp,ramp};
});
