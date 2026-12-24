/* 추세 시작의 질과 빠른 이탈 경고. 2021년까지의 일봉으로 고르고 2022년부터의 일봉으로 한 번 확인함(tools/start_check.cjs, 결과는 docs/STRATEGY.md).
   시작: 다섯 가지를 셈하지만 많이 맞는다고 평균 결과가 좋지는 않았음(tools/start_score_check.cjs). 맞은 수가 많으면 크게 오른 것도 크게 밀린 것도 많았을 뿐이라 화면에는 점수를 보이지 않고, 네 가지 이상이면서 자리를 지키던 것만 따로 부름. 경고: 거래량이 실린 큰 음봉이 5일선을 깬 날. 매수 기준(app/rule.js)과 따로이며 주문과 이어지지 않음 */
(function(root,factory){const api=factory(()=>typeof module==='object'&&module.exports?require('./core.js'):root.PartisanCore);if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanStart=api;})(globalThis,function(core){
'use strict';
const NEED=4,ROOM=5;let market=new Map();
// 코스닥 지수 일봉. 60일 평균 위인 날을 적어 둠
function setMarket(bars){const m=new Map();let s=0;bars.forEach((b,i)=>{s+=b.c;if(i>=60)s-=bars[i-60].c;if(i>=59)m.set(b.t,b.c>s/60);});market=m;return m.size;}
const marketKey=()=>market.size?[...market.keys()].at(-1)+market.size+[...market.values()].at(-1):'';
const began=(bars,i)=>{const b=bars[i],p=bars[i-1];return !!p&&b.ma60!=null&&p.ma60!=null&&b.ma20>b.ma60&&p.ma20<=p.ma60&&b.c>b.ma20;};
const cache=new WeakMap();function over(bars,i){const C=core(),z=bars.at(-1),key=bars.length+'|'+z.c+'|'+z.v;if(!C||i<260)return null;let had=cache.get(bars);if(had?.key!==key)cache.set(bars,had={key,days:C.supply(bars).days});return had.days[i].over;}
/* 다섯 가지. ok 가 null 이면 자료가 없어 모름(맞은 수에 넣지 않음) */
function check(bars,i){const b=bars[i],q=bars[i-5];if(!b?.ready||!q)return null;const v=over(bars,i),m=market.get(b.t)??null,L=[
 ['상단선이 가까움',(b.upper-b.c)/b.atr<ROOM,b.c>b.upper?'이미 위':`하루 움직임의 ${((b.upper-b.c)/b.atr).toFixed(1)}배 남음`],['시장이 받쳐 줌',m,m==null?'자료 없음':m?'코스닥 60일선 위':'코스닥 60일선 아래'],['200일선 위',b.c>b.mid,`${((b.c/b.mid-1)*100).toFixed(0)}%`],
 ['60일선이 오름',b.ma60>q.ma60,`5일 ${((b.ma60/q.ma60-1)*100).toFixed(1)}%`],['위쪽 매물이 적음',v==null?null:1-(v-.05)/.55>.5,v==null?'자료 없음':`바로 위 ${(v*100).toFixed(0)}%`]].map(([name,ok,value])=>({name,ok,value})),n=L.filter(x=>x.ok).length;
 return {n,of:L.length,sure:n>=NEED,list:L,text:`조건 ${L.length}가지 중 ${n}`};}
// 거래량 실린 큰 음봉이 5일선을 깸. 하루 평균 움직임의 1.2배가 넘는 몸통
const slam=(bars,j)=>{const b=bars[j],p=bars[j-1];return !!p&&b.ma5!=null&&b.c<b.ma5&&b.o-b.c>1.2*b.atr&&b.v>(p.vol20||0);};
/* 가짜 돌파: 상단선을 넘은 봉의 저가를 열흘 안에 종가로 깸. 기준 가격은 종목마다 자기 돌파봉에서 나옴.
   past 는 그 종목의 지난 돌파 가운데 되밀린 수. 지난 버릇이 다음 돌파를 맞히지는 못했으므로(tools/own_check.cjs) 판정에는 쓰지 않고 참고로만 보임 */
/* 다시 시작: 이탈 뒤에도 20일선이 60일선 위에 남아 있으면 '추세 시작'은 다시 뜰 수 없어 그 빈틈을 메움. 200일선 위에서 거래량이 1.5배로 늘며 20일 고가를 넘은 양봉.
   2021년까지의 일봉으로 고르고 2022년부터의 일봉으로 한 번 확인함(tools/again_check.cjs). 약한 시작보다 나았지만 이것만으로 이익이 나지는 않았음 */
const AGAIN=60;function again(bars,i,end){const b=bars[i],p=bars[i-1];if(!p||i-end<3||i-end>AGAIN||!(b.ma20>b.ma60)||!(b.c>b.mid)||!(b.c>b.o)||!(b.v>=1.5*p.vol20))return false;let h=0;for(let k=i-20;k<i;k++)h=Math.max(h,bars[k].h);return b.c>h;}
const HOLD=10;const crossed=(b,i)=>b[i].upper!=null&&b[i-1]?.upper!=null&&b[i].c>b[i].upper&&b[i-1].c<=b[i-1].upper&&b[i].c>b[i].o;
const broke=(b,i,end=b.length-1)=>{for(let j=i+1;j<=Math.min(end,i+HOLD);j++)if(b[j].c<b[i].l)return j;return 0;};
function own(b,i=b.length-1){let n=0,fake=0,last=null;for(let j=1;j<=i;j++)if(crossed(b,j)){if(j+HOLD<=i){n++;if(broke(b,j,i))fake++;}if(i-j<=HOLD){const k=broke(b,j,i);last={i:j,low:b[j].l,broken:k,vol:b[j].v/(b[j-1].vol20||Infinity)};}}return {n,fake,last,move:b[i].atr/b[i].c*100};}
return {above:t=>market.get(t)??null,again,HOLD,crossed,broke,own,NEED,setMarket,marketKey,began,check,slam};
});
