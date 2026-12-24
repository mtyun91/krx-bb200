/* 힘 봉 — 파르티잔 차트에서만 쓰는 봉. 이퀴볼륨과 랭코를 하루 봉 하나에 합침.
   폭: 그날 거래량 ÷ 앞 20일 평균. 색: 종가로 쌓은 랭코 벽돌의 방향. 진하기: 힘(거래량과 하루 움직임). 속이 빈 봉: 추세와 반대로 간 날
   그날까지의 자료로만 계산하고 지난 봉은 바뀌지 않음. 보는 방법일 뿐 매수 기준이 아님(65번) */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanPower=api;})(globalThis,function(){
'use strict';
const SPAN=20,THIN=.45,FAT=3;
/* bars → [{dir 1·0·-1, brick 벽돌 크기, level 마지막 벽돌 끝, run 같은 방향 벽돌 수, ratio 거래량 배수, wide 폭, power 0~100}] */
function read(bars){let level=null,dir=0,run=0,vol=0,tr=0;const out=[];
 for(let i=0;i<bars.length;i++){const b=bars[i],p=bars[i-1],move=p?Math.max(b.h-b.l,Math.abs(b.h-p.c),Math.abs(b.l-p.c)):b.h-b.l;tr+=move;if(i>=SPAN)tr-=out[i-SPAN].move;
  const atr=tr/Math.min(i+1,SPAN),brick=Math.max(atr,b.c*.001,1e-9),mean=i?vol/Math.min(i,SPAN):0,ratio=mean>0?b.v/mean:1;level??=b.c;
  // 가던 쪽은 벽돌 하나, 뒤집을 때는 둘만큼 움직여야 함
  const gap=(b.c-level)/brick,need=d=>dir===-d?2:1;let n=0;if(gap>=need(1)){n=Math.floor(gap);if(dir!==1)run=0;dir=1;}else if(-gap>=need(-1)){n=Math.floor(-gap);if(dir!==-1)run=0;dir=-1;}
  if(n){level+=dir*n*brick;run+=n;}
  const day=p&&atr>0?Math.min(1,Math.abs(b.c-p.c)/(atr*1.5)):0,power=Math.round((Math.min(1,ratio/3)*.5+day*.5)*100);
  out.push({dir,brick,level,run,ratio,wide:Math.max(THIN,Math.min(FAT,ratio||THIN)),power,move});vol+=+b.v||0;if(i>=SPAN)vol-=+bars[i-SPAN].v||0;}
 return out;}
// 보이는 봉의 왼쪽 가장자리들. 폭의 합이 그림 넓이와 같음
function edges(wides,left,plot){const sum=wides.reduce((a,b)=>a+b,0)||1,e=[left];for(const w of wides)e.push(e.at(-1)+w/sum*plot);return e;}
const say=q=>q?`랭코 ${q.dir>0?`상승 ${q.run}칸`:q.dir<0?`하락 ${q.run}칸`:'방향 없음'} · 힘 ${q.power} · 거래량 ${q.ratio.toFixed(1)}배`:'';
/* 200일 밴드 상단선과의 관계. bars 는 지표가 붙은 일봉(upper, ready) */
function band(bars,Q,i){const b=bars[i],q=Q[i];if(!b?.ready||!(b.upper>0))return null;const over=j=>j>=0&&bars[j].ready&&bars[j].c>bars[j].upper;if(!over(i))return {over:false,gap:(b.upper/b.c-1)*100,text:`상단선까지 ${((b.upper/b.c-1)*100).toFixed(1)}%`};
 let s=i;while(over(s-1))s--;const day=Q[s],strong=day.dir>0&&day.ratio>=1.5&&day.power>=60,last=Q.slice(Math.max(s,i-2),i+1),now=last.reduce((a,x)=>a+x.power,0)/last.length,fade=i-s>=3&&now<day.power*.5;
 return {over:true,days:i-s+1,strong,fade,gap:(b.c/b.upper-1)*100,text:`상단선 위 ${i-s+1}일째 · ${strong?'거래량 실린 돌파':'거래량 약한 돌파'}${fade?' · 힘이 줄어듦':q.dir<0?' · 랭코 하락 전환':''}`};}
/* 종가 아래의 지지 자리. 서로 가까운 것(벽돌 0.6개 안)은 하나로 묶고, 겹친 수와 지난 120일 동안 닿았을 때 닷새 뒤에도 지킨 횟수를 셈 */
const LOOK=120;
function supports(bars,Q,i,struct=0,sky=null){const b=bars[i],q=Q[i];if(i<SPAN||!q)return [];const near=q.brick*.6,from=Math.max(0,i-LOOK),lo=Math.min(...bars.slice(from,i+1).map(x=>x.l)),hi=Math.max(...bars.slice(from,i+1).map(x=>x.h)),N=40,bin=Array(N).fill(0),size=(hi-lo)/N||1;
 for(let j=from;j<=i;j++){const x=bars[j];bin[Math.min(N-1,Math.floor(((x.h+x.l+x.c)/3-lo)/size))]+=+x.v||0;}let k=-1;for(let j=0;j<N;j++)if(lo+(j+.5)*size<b.c&&(k<0||bin[j]>bin[k]))k=j;
 const all=[['랭코 전환',q.dir>0?q.level-2*q.brick:0],['5일선',b.ma5],['20일선',b.ma20],['60일선',b.ma60],['밴드 상단선',b.ready?b.upper:0],['구조 지지',struct],['일목 기준선',sky?.base||0],['구름 위',sky?.a?Math.max(sky.a,sky.b):0],['거래 많은 자리',k<0?0:lo+(k+.5)*size]].filter(x=>x[1]>0&&x[1]<b.c).sort((x,y)=>y[1]-x[1]),out=[];
 for(const [n,p] of all){const g=out.at(-1);if(g&&g.top-p<=near){g.names.push(n);g.sum+=p;}else out.push({top:p,sum:p,names:[n]});}
 return out.map(g=>{const price=g.sum/g.names.length;let hit=0,held=0;for(let j=from;j<=i-5;j++)if(bars[j].l<=price+q.brick*.4&&bars[j].c>=price-q.brick*.4&&(!j||bars[j-1].c>price)){hit++;if(bars[j+5].c>=price)held++;j+=4;}
  return {price,names:g.names,n:g.names.length,gap:(price/b.c-1)*100,hit,held};}).slice(0,3);}
/* 고가권 점검. 120일 고가에서 5% 안이거나 200일 밴드 상단선 위일 때만. 다섯 가지 가운데 켜진 것을 셈.
   수치는 처음 정한 값이고 검증한 매도 기준이 아님. 그래서 이 종목에서 지난번 셋 넘게 켜진 뒤 어떻게 됐는지를 함께 보임 */
const HOT=3,HIGH=['5일선과 벌어짐','거래량 정점 뒤 줄어듦','거래량 실린 윗꼬리','힘 없는 새 고가','거래량 실린 음봉'];
function high(bars,Q,i){const b=bars[i],q=Q[i];if(i<LOOK||!q)return null;let top=0;for(let j=i-LOOK+1;j<=i;j++)top=Math.max(top,bars[j].h);if(b.c<top*.95&&!(b.ready&&b.c>b.upper))return null;
 const avg=(a,z)=>{let s=0;for(let j=a;j<=z;j++)s+=Q[j].power;return s/(z-a+1);};let peak=i;for(let j=i-10;j<=i;j++)if(Q[j].ratio>Q[peak].ratio)peak=j;let before=0;for(let j=i-20;j<i;j++)before=Math.max(before,bars[j].h);
 const last=f=>[i-2,i-1,i].some(f),tail=j=>{const x=bars[j],r=x.h-x.l;return r>0&&(x.h-Math.max(x.o,x.c))/r>=.5&&Q[j].ratio>=1.5;},red=j=>bars[j].c<bars[j].o&&Q[j].ratio>=2;
 const on=[b.ma5>0&&(b.c-b.ma5)/q.brick>=1.5,Q[peak].ratio>=3&&i-peak>=2&&q.ratio<Q[peak].ratio*.4&&b.c>=bars[peak].c,last(tail),b.h>before&&avg(i-2,i)<avg(i-12,i-3)*.8,last(red)];return {on,n:on.filter(Boolean).length,names:HIGH.filter((_,k)=>on[k])};}
// 지키는 선: 랭코가 오르는 동안 뒤집히는 가격. 오르기만 하고 내려오지 않음
function guard(bars,Q){let line=0;return Q.map((q,i)=>{if(q.dir<=0){line=0;return null;}line=Math.max(line,q.level-2*q.brick);return line;});}
// 켜진 날들(잇달아 켜진 것은 한 번)과 그 뒤 10거래일
function past(bars,Q,from=LOOK){const days=[];let was=false;for(let i=from;i<bars.length;i++){const x=high(bars,Q,i),on=!!x&&x.n>=HOT;if(on&&!was)days.push(i);was=on;}const done=days.filter(i=>i+10<bars.length).map(i=>(bars[i+10].c/bars[i].c-1)*100);return {days,n:done.length,down:done.filter(v=>v<0).length,avg:done.length?done.reduce((a,b)=>a+b,0)/done.length:null};}
/* 일목균형표의 핵심: 전환선 9, 기준선 26, 그날 자리에 놓인 구름(26일 앞에서 그려 온 값), 후행스팬. 삼역호전 셋을 함께 셈 */
function cloud(bars){const mid=(i,n)=>{if(i<n-1)return null;let h=-Infinity,l=Infinity;for(let j=i-n+1;j<=i;j++){h=Math.max(h,bars[j].h);l=Math.min(l,bars[j].l);}return (h+l)/2;},T=bars.map((_,i)=>mid(i,9)),K=bars.map((_,i)=>mid(i,26));
 return bars.map((b,i)=>{const s=i-26,A=s>=25?(T[s]+K[s])/2:null,B=s>=51?mid(s,52):null,ok=A!=null&&B!=null;return {turn:T[i],base:K[i],a:ok?A:null,b:ok?B:null,on:K[i]==null||!ok?null:[T[i]>K[i],b.c>bars[i-26].c,b.c>Math.max(A,B)]};});}
/* 파는 방법 견주기. 200일 밴드 상단선을 종가로 처음 넘은 다음 날 시가에 산 것으로 보고, 방법마다 신호 다음 날 시가에 팖.
   20거래일 안에 다시 넘은 것은 같은 돌파로 봄. 수수료·세금·이자는 빼지 않음. 60거래일이 지나면 그날 팖. 아직 끝나지 않은 것은 세지 않음 */
const MAX=60,EXITS=['5일선 종가 이탈','20일선 종가 이탈','지키는 선 이탈','상단선 안으로 다시 들어옴','샹들리에 (22일 고가 - 3ATR)','파라볼릭 SAR','일목 기준선 이탈'];
function exits(bars,Q=read(bars),C=cloud(bars)){const G=guard(bars,Q),out=EXITS.map(()=>[]);let was=-99;
 for(let i=Math.max(LOOK,1);i<bars.length-1;i++){const b=bars[i],p=bars[i-1];if(!(b.ready&&p.ready&&b.c>b.upper&&p.c<=p.upper)||i-was<SPAN)continue;const buy=bars[i+1].o;if(!(buy>0)||i+1+MAX+1>=bars.length)continue;was=i;
  let af=.02,ep=b.h,sar=Math.min(b.l,p.l);const stop=[];for(let j=i+1;j<=i+MAX;j++){const x=bars[j];let top=0;for(let k=Math.max(i,j-21);k<=j;k++)top=Math.max(top,bars[k].h);
   sar=Math.min(sar+af*(ep-sar),bars[j-1].l,bars[j-2].l);if(x.h>ep){ep=x.h;af=Math.min(.2,af+.02);}
   const hit=[x.ma5>0&&x.c<x.ma5,x.ma20>0&&x.c<x.ma20,G[j]==null||x.c<G[j],x.c<x.upper,x.c<top-3*Q[j].brick,x.c<sar,C[j].base!=null&&x.c<C[j].base];hit.forEach((v,k)=>{if(v)stop[k]??=j;});}
  EXITS.forEach((_,k)=>{const j=stop[k]??i+MAX;out[k].push({day:b.t,ret:(bars[j+1].o/buy-1)*100,hold:j-i});});}
 return out;}
// 여러 종목의 결과를 합침. 평균이 좋은 순서
function rank(list){const mid=a=>{a=[...a].sort((x,y)=>x-y);return a.length?(a[(a.length-1)>>1]+a[a.length>>1])/2:null;};return EXITS.map((name,k)=>{const R=list.flatMap(x=>x[k]),v=R.map(r=>r.ret),n=v.length;return {name,n,avg:n?v.reduce((a,b)=>a+b,0)/n:null,mid:mid(v),win:n?v.filter(x=>x>0).length/n*100:null,worst:n?Math.min(...v):null,hold:n?R.reduce((a,r)=>a+r.hold,0)/n:null};}).sort((a,b)=>(b.avg??-1e9)-(a.avg??-1e9));}
/* 봉 견주기: 어느 봉에서 상단선 돌파가 잘 맞았는지. 주봉은 40봉(약 200거래일), 나머지는 200봉 밴드.
   넘은 다음 봉 시가에 사고 지키는 선이 깨진 다음 봉 시가에 팖. 봉마다 들고 가는 때가 다르므로 비용 cost(%)를 한 번씩 뺌 */
function runs(bars,len=200,cost=.25){const Q=read(bars),G=guard(bars,Q),out=[];let s=0,q=0,was=false,until=-1;
 for(let i=0;i<bars.length;i++){const c=bars[i].c;s+=c;q+=c*c;if(i>=len){const o=bars[i-len].c;s-=o;q-=o*o;}if(i<len-1)continue;const m=s/len,over=c>m+2*Math.sqrt(Math.max(0,q/len-m*m)),hit=over&&!was&&i>=len;was=over;if(!hit||i<=until||!(bars[i+1]?.o>0))continue;
  let j=i+1;while(j<bars.length&&!(G[j]==null||bars[j].c<G[j]))j++;if(j+1>=bars.length)break;out.push({ret:(bars[j+1].o/bars[i+1].o-1)*100-cost,hold:j-i});until=j;}
 return out;}
const FEW=10;
// [{tf,name,bars}] → 봉마다 지금 방향과 지난 성적. 열 번이 안 되면 추천하지 않음
function frames(list){const rows=list.map(x=>{const R=runs(x.bars,x.tf==='W'?40:200),v=R.map(r=>r.ret),n=v.length;return {tf:x.tf,name:x.name,dir:read(x.bars).at(-1)?.dir||0,n,avg:n?v.reduce((a,b)=>a+b,0)/n:null,win:n?v.filter(y=>y>0).length/n*100:null,worst:n?Math.min(...v):null,cling:x.bars.length?cling(x.bars):null};}),hug=rows.filter(r=>r.cling).sort((a,b)=>b.cling.score-a.cling.score)[0]?.tf||'',ok=rows.filter(r=>r.n>=FEW&&r.avg>0).sort((a,b)=>b.avg-a.avg),d=rows.map(r=>r.dir);return {rows,best:ok[0]?.tf||'',hug,same:d.length>1&&d[0]&&d.every(x=>x===d[0])?d[0]:0};}
/* 붙는 선: 최근 60봉에서 값이 어느 이평선에 닿고 지켰는지. 다섯 번 넘게 닿아 열에 일곱을 지키고, 열에 일곱 봉이 그 선 한쪽에 있어야 붙는다고 봄 */
const LINES=[5,10,20,60,120],TOUCH=5;
function cling(bars,look=60){const N=bars.length;if(N<40)return null;const all=[];for(const n of LINES){if(N<n+30)continue;const ma=Array(N).fill(null);let s=0;for(let i=0;i<N;i++){s+=bars[i].c;if(i>=n)s-=bars[i-n].c;if(i>=n-1)ma[i]=s/n;}
  const from=Math.max(n,N-1-look),span=bars.slice(from,N).reduce((a,b)=>a+b.h-b.l,0)/(N-from),tol=span*.35;let up=0,down=0,count=0,ut=0,uh=0,dt=0,dh=0;
  for(let j=from;j<N-1;j++){const b=bars[j],m=ma[j],was=bars[j-1].c>=ma[j-1];count++;if(b.c>=m)up++;else down++;if(was&&b.l<=m+tol){ut++;if(b.c>=m-tol)uh++;}if(!was&&b.h>=m-tol){dt++;if(b.c<=m+tol)dh++;}}
  const side=up>=down?1:-1,touch=side>0?ut:dt,held=side>0?uh:dh,stay=Math.max(up,down)/count,last=bars[N-1],m=ma[N-1],gap=(last.c/m-1)*100,off=side>0?m-last.c:last.c-m;if(touch<TOUCH||held/touch<.7||stay<.7)continue;
  all.push({n,side,touch,held,stay,line:m,gap,score:held/(touch+3)*stay,state:off>tol?'깨짐':Math.abs(last.c-m)<=tol?'닿음':Math.abs(last.c-m)>=span*3?'멀어짐':'타는 중'});}
 return all.sort((a,b)=>b.score-a.score)[0]||null;}
/* 붙는 선을 믿어도 되는지: 그때까지로 고른 선이 다음에 닿았을 때(20봉 안) 지켰는지를, 받아 둔 봉에서 앞에서부터 되풀이해 셈 */
const SURE=12;function trust(bars){let n=0,ok=0,base=0,hit=0;const N=bars.length,A=(m,j)=>{let s=0;for(let k=j-m+1;k<=j;k++)s+=bars[k].c;return s/m;},next=(m,side,i,tol)=>{for(let j=i+1;j<=i+20&&j+3<N;j++){const v=A(m,j);if((bars[j-1].c-A(m,j-1))*side<=0)return null;if(side>0?bars[j].l<=v+tol:bars[j].h>=v-tol)return (bars[j].c-v)*side>=-tol&&(bars[j+3].c-A(m,j+3))*side>0;}return null;};
 for(let i=Math.max(80,N-400);i<N-5;i+=7){const c=cling(bars.slice(Math.max(0,i-200),i+1));if(!c)continue;let span=0;for(let k=i-19;k<=i;k++)span+=(bars[k].h-bars[k].l)/20;const r=next(c.n,c.side,i,span*.35);if(r==null)continue;n++;if(r)ok++;}
 return {n,ok};}
// 여러 봉 가운데 가장 잘 붙는 것. 지난번에 고른 선이 다음에도 지킨 비율로 무게를 줌
function hug(list){return list.filter(x=>x.bars.length>=40).map(x=>{const c=cling(x.bars);if(!c)return null;const t=trust(x.bars);return {...x,...c,trust:t,rank:c.score*(t.ok+3)/(t.n+6)};}).filter(Boolean).sort((a,b)=>b.rank-a.rank)[0]||null;}
/* 1분 간격, 30틱 간격으로 잘게 나눈 봉 가운데 잘 붙는 것. list: [{tf, name, kind, size, bars}].
   많이 견줄수록 우연히 맞은 봉이 앞에 오므로 이웃한 봉(1분 앞뒤)도 같이 붙는지로 점수를 고르게 하고, 지난번에 고른 선이 다음에도 지킨 비율을 곱함. 비슷한 길이는 하나만 남김 */
function finest(list,max=5){const rows=list.filter(x=>x.bars.length>=60).map(x=>({...x,bars:x.bars.slice(-500)})).map(x=>({...x,c:cling(x.bars)})),at=new Map(rows.map(x=>[x.kind+x.size,x.c?.score||0])),got=rows.filter(x=>x.c).map(x=>{const near=x.step?[x.size-x.step,x.size+x.step].map(s=>at.get(x.kind+s)).filter(v=>v!=null):[];return {...x,even:near.length?(x.c.score*2+near.reduce((a,b)=>a+b,0))/(2+near.length):x.c.score};}).sort((a,b)=>b.even-a.even).slice(0,16)
  .map(({c,...x})=>{const t=trust(x.bars);return {...x,...c,trust:t,rank:x.even*(t.ok+3)/(t.n+6)};}).sort((a,b)=>b.rank-a.rank),out=[];for(const x of got){if(out.some(o=>o.kind===x.kind&&Math.abs(o.size-x.size)/Math.max(o.size,x.size)<.2)||out.filter(o=>o.kind===x.kind).length>=(x.kind==='T'?2:4))continue;out.push(x);if(out.length>=max)break;}return out;}
// 차트를 보며 하는 한마디. 정해진 계산이라 AI를 쓰지 않음
const COACH={1:{'타는 중':'타고 오르는 중. 지켜지는 동안은 들고 볼 자리','닿음':'가까이 내려옴. 여기서 지키는지 볼 때','멀어짐':'위로 멀어짐. 따라 사기보다 다시 붙기를 기다릴 때','깨짐':'아래로 내려옴. 다음 봉에서 되찾는지 볼 때'},'-1':{'타는 중':'눌려 내리는 중. 넘기 전에는 서두르지 않을 자리','닿음':'가까이 올라옴. 넘는지 볼 때','멀어짐':'아래로 많이 벌어짐. 되돌림이 나올 수 있는 자리','깨짐':'위로 넘음. 다음 봉에서 지키는지 볼 때'}};
const coach=c=>c?COACH[c.side][c.state]:'';
return {cling,trust,hug,finest,SURE,coach,LINES,TOUCH,runs,frames,FEW,cloud,exits,rank,EXITS,MAX,SPAN,LOOK,HOT,HIGH,read,edges,say,band,supports,high,guard,past};
});
