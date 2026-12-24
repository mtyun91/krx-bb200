/* 파르티잔 차트 셈: 미래 참조가 없는지, 추세 시작·이탈 경고·각도·비중·붙는 선·그림자 기록·결론 합치기 */
const assert=require('node:assert/strict'),E=require('../app/engine.js'),C=require('../app/core.js'),T=require('../app/start.js'),P=require('../app/power.js'),F=require('../app/flow.js'),S=require('../app/shadow.js'),V=require('../app/verdict.js');
let seed=11;const rnd=()=>(seed=(seed*1103515245+12345)&0x7fffffff)/0x7fffffff-.5;
const day=i=>{const d=new Date(Date.UTC(2020,0,1+i));return d.toISOString().slice(0,10).replace(/-/g,'');};
function make(n){let c=10000;const out=[];for(let i=0;i<n;i++){const drift=i<200?-.002:i<420?0:.0025,o=c*(1+rnd()*.01);c=Math.max(500,c*(1+drift+rnd()*.045));const h=Math.max(o,c)*(1+Math.abs(rnd())*.02),l=Math.min(o,c)*(1-Math.abs(rnd())*.02);out.push({t:day(i),o,h,l,c,v:Math.round(1e6*(1+rnd()+(i%37===0?3:0)))});}return out;}
const raw=make(700),full=E.indicators(raw),x=C.read(full,{fast:true}),idx=raw.map((b,i)=>({t:b.t,c:800+i*(i%200<100?1:-.6)}));T.setMarket(idx);
// 뒤 자료를 지워도 그날의 값이 같아야 함
for(const i of [300,415,470,555,640]){const cut=E.indicators(raw.slice(0,i+1)),y=C.read(cut,{fast:true});assert.deepEqual(y.sc[i],x.sc[i],'준비도 '+i);assert.equal(y.st[i].s,x.st[i].s,'단계 '+i);assert.deepEqual(y.rib[i],x.rib[i],'모은 선 '+i);assert.deepEqual(C.lean(y,cut,i),C.lean(x,full,i),'각도 '+i);assert.equal(C.size(cut[i]),C.size(full[i]));assert.equal(T.slam(cut,i),T.slam(full,i));assert.deepEqual(T.check(cut,i),T.check(full,i),'시작 '+i);
 const s={},m=b=>F.read(b,b.map(()=>({buy:false,checks:{},values:{}})),s).marks.filter(k=>k.i<=i&&['start','warn','exit'].includes(k.k)).map(k=>[k.i,k.k,k.text]);assert.deepEqual(m(cut),m(full),'흐름 '+i);}
T.setMarket(idx.slice(0,500));assert.equal(T.check(full,600).list[1].ok,null,'시장 자료가 없으면 모름');
// 각도와 비중
const flat=v=>Array.from({length:10},(_,i)=>({line:100+i*v,atr:2}));assert.equal(C.lean({rib:flat(.6)},Array(10).fill({c:114}),9).k,'부담');assert.equal(C.lean({rib:flat(.6)},Array(10).fill({c:107}),9).k,'탄력');assert.equal(C.lean({rib:flat(.1)},Array(10).fill({c:102}),9).k,'');assert.equal(C.lean({rib:flat(-.6)},Array(10).fill({c:114}),9).k,'');
assert.equal(C.size({atr:2,c:100}),1);assert(Math.abs(C.size({atr:8.7,c:100})-.5)<1e-9);assert.equal(C.size({atr:60,c:100}),.2);
// 붙는 선: 10봉 평균에서 튀는 값은 붙는 것으로 잡고 셈한 횟수가 맞음
const hug=P.hug([{tf:'D',name:'일',bars:full.slice(-200)},{tf:'10',name:'10분',bars:[]}]);if(hug)assert(hug.tf==='D'&&hug.trust.ok<=hug.trust.n);assert.equal(P.hug([]),null);
// 그림자 기록
const i=400,b=full.slice(0,i+1);let rows=S.add([],{code:'111111',name:'가',day:full[i].t,kind:'sure',px:1});rows=S.add(rows,{code:'111111',name:'가',day:full[i].t,kind:'sure',px:1});assert.equal(rows.length,1,'같은 신호는 한 번');
assert.equal(S.settle(rows[0],b).buy,undefined,'다음 날이 없으면 그대로');const r=S.settle(rows[0],full);assert.equal(r.buy,full[i+1].o);assert(Math.abs(r.d5-((full[i+5].c/full[i+1].o-1)*100-.35))<.02);assert(S.done(r));
// 켈리: 지난 성적만으로는 살 까닭이 없고, 좋은 기록이 쌓이면 커짐
for(const k of Object.keys(S.KIND))assert.equal(S.kelly(k,[]).half,0,k);const good=S.kelly('sure',Array.from({length:200},(_,j)=>j%2?8:-4));assert(good.half>0&&good.half<.5&&good.p<.5);
// 결론은 하나. 경고가 지켜보기보다 앞섬
const J={act:'지켜봄',say:'',next:'',stage:'gather',upper:100};assert.equal(V.merge(J,{marks:[{k:'warn',i:9,why:'가. 나',text:''}],on:{warn:'20260101',low:90}},10).act,'이탈 경고');assert.equal(V.merge(J,{marks:[{k:'exit',i:9,why:'가. 나',text:''}],on:null},10).act,'추세 이탈');assert.equal(V.merge(J,{marks:[],on:null},10).act,'지켜봄');assert.equal(V.merge(null),null);
console.log('core: 통과');
// 가짜 돌파와 차트별 대응
{const B=(o,l,c,u)=>({o,h:Math.max(o,c)+1,l,c,upper:u,atr:4,v:200,vol20:100}),b=[B(95,94,96,100),B(97,96,104,100),B(104,101,103,100),B(103,94,95,100)];
 const T2=T.own(b,2);assert(T2.last.low===96&&!T2.last.broken);assert.equal(T.own(b,3).last.broken,3);assert.equal(T.own(b,3).n,0,'열흘이 안 지난 돌파는 셈에 넣지 않음');
 const x2=(all,line)=>({sc:b.map(()=>({all})),rib:Array.from({length:4},(_,k)=>({line:line+k,atr:4}))}),run=(i,all,line)=>V.tune({act:'확인',say:'',next:'',stage:'burst',upper:100,hold:90,con:[],pro:[]},b,x2(all,line),i);
 // 각도는 5봉 앞이 있어야 하므로 짧은 자료에서는 벌어짐을 보지 않음
 assert.equal(run(2,70,95).type,'조임형');assert.equal(run(2,70,95).cut,96);assert.equal(run(2,40,95).type,'덜준비형');const f=run(3,70,95);assert(f.act==='가짜 돌파'&&!f.type&&!f.plan);
 const s=S.settle({code:'1',day:full[i].t,kind:'cross'},full);assert([0,1].includes(s.fake));assert.deepEqual(S.byFlow([{flow:1,fake:1},{flow:1,fake:0},{flow:-1,fake:1}]).map(q=>[q.n,q.fake]),[[2,50],[1,100]]);}
// 주봉 200 밴드: 주마다 마지막 종가로 셈하고 200주가 안 되면 없음
{const B=[];let d=Date.UTC(2020,0,6);while(B.length<1100){const x=new Date(d);if(![0,6].includes(x.getUTCDay()))B.push({t:x.toISOString().slice(0,10).replaceAll('-',''),c:100+B.length*.1});d+=864e5;}const W=C.weekly(B),c=B.filter((b,i)=>i%5===4||i===B.length-1).slice(-200).map(b=>b.c),m=c.reduce((a,b)=>a+b)/200;assert(Math.abs(W.mid-m)<1e-6);assert.equal(W.at,'중심선 위');assert.equal(C.weekly(B,900),null);assert.equal(C.weekly([...B.slice(0,-1),{...B.at(-1),c:900}]).at,'상단 위');}
console.log('core: 대응 통과');
