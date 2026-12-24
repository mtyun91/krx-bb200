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
// 매매 틀 두 단계: 뒤 봉을 붙여도 그날의 단계가 같고, 산 뒤는 손절이 먼저면 손절, 60일이 지나야 성적에 들어감
{const b=(o,h,l,c,i)=>({t:day(i),o,h,l,c,v:1,atr:2,ready:true}),flat=n=>Array.from({length:n},(_,i)=>b(100,101,99,100,i)),r={code:'111111',day:day(0),kind:'prep'};
 let q=flat(5);q[2]=b(100,111,91,100,2);assert.equal(S.follow(r,q).plan,-8.35,'같은 날 둘 다면 손절이 먼저');assert.equal(S.follow(r,q).g,0);q=flat(5);q[2]=b(100,112,99,111,2);q[3]=b(80,81,79,80,3);assert.deepEqual([S.follow(r,q).plan,S.follow(r,q).g],[-20.35,1],'밀린 시가에 정리');
 q=flat(62);assert.equal(S.follow(r,q.slice(0,61)).plan,-.35);assert.equal(S.follow(r,q.slice(0,60)).plan,undefined,'아직이면 비워 둠');assert.equal(S.follow(r,[q[0]]).buy,undefined);q[3]={...q[3],dataBreak:true};assert(S.follow(r,q).bad);
 const rows=[{...r,plan:5,g:1,day:'20260101'},{...r,plan:-8,g:0,day:'20260102'},{...r,day:'20260103'},{...r,plan:-8,day:'20260601'},{...r,kind:'six',code:'2',day:'20260601'},{...r,code:'2',day:'20260602'}],z=S.stepSum(rows,'20260605'),p=z.find(x=>x.kind==='prep');assert.deepEqual([p.n,p.done,p.wait,p.lost,p.avg,p.win],[5,2,2,1,-1.5,50],'먼저 끝난 손절만 세지 않음');
 assert.deepEqual(S.live(rows,'20260605').map(x=>[x.code,x.kind]),[['2','six']],'한 종목에 하나, 2단계 먼저');
 const many=Array.from({length:1600},(_,i)=>({code:'9',day:String(i),kind:'cross'}));let L=[{code:'1',day:'1',kind:'prep'}];for(const x of many.slice(0,1600))L=S.add(L,x);assert(L.some(x=>x.kind==='prep')&&L.length===1501,'다른 신호가 많아도 단계 기록은 남음');
 for(let i=521;i<full.length;i+=9)assert.equal(S.step(E.indicators(raw.slice(0,i+1)),i),S.step(full,i),'단계 '+i);}
// 대표 결정의 네 갈래와 다음 회의에 넘기는 것
{const D=require('../app/decide.js'),m=(id,side,way,ret,step)=>({id,code:id,name:'가'+id,day:'20261105',step,items:[{who:'lead',stance:'찬성'}],decision:{side,final:true,why:'까닭'+id,at:'2026-11-05 16:00'},...(way?{path:{way,ret}}:{})}),L=[m('1','매수','오름',10,'six'),m('2','매수','내림',-8),m('3','관망','오름',10,'six'),m('4','관망','내림',-8),m('5','매수')],kind=()=>'괜찮음';
 assert.deepEqual(L.map(D.outcome),['hit','hurt','miss','dodge','wait']);assert.equal(D.outcome({decision:{side:'매수'}}),'','확정하지 않은 것은 세지 않음');const c=D.count(L);assert.deepEqual([c.all,c.right,c.buyAvg,c.skipAvg],[4,2,1,1]);assert.equal(D.angles(L,kind).find(x=>x.name==='뜻이 달랐음').all,2);
 const f=D.facts(L,{id:'x',code:'9',step:'six'},kind);assert(f.맞은정도.includes('말하지 않음'));assert.deepEqual(f.비슷한결정.slice(0,2).map(x=>x.대표이유),['까닭1','까닭3']);assert.equal(f.같은단계['안 샀는데 올랐음'],1);assert.equal(D.facts([L[4]],{id:'x'},kind),null);assert(!/계좌|예수금|보유|순자산|잔고/.test(JSON.stringify(f)));
 assert.deepEqual(D.lines('**위험**: 손절은 9,000원\n이어서\n팀장: 찬성합니다').map(x=>[x.who,x.text]),[['risk','손절은 9,000원\n이어서'],['lead','찬성합니다']]);assert.equal(D.lines('그냥 말')[0].who,'lead');assert(D.canDecide(L[4],'20261109')&&!D.canDecide(L[4],'20261112'));assert(!D.view({...L[4],decision:null,talk:[{who:'boss',side:'매수',text:'<b>'}]},{esc:s=>String(s).replace(/</g,'&lt;'),name:x=>x,sprite:()=>'',today:'20261105',side:''}).includes('<p><b>'));}
// 팔 때의 네 갈래, 직원 말의 맞음·다름과 근거 가격, 승인 단추는 그날 확정한 것만
{const D=require('../app/decide.js'),s=(side,way)=>({sell:'지지 이탈',decision:{side,final:true},path:way?{way,ret:1}:undefined});assert.deepEqual([s('매도','내림'),s('매도','오름'),s('관망','오름'),s('관망','내림')].map(D.outcome),['saved','early','kept','bled']);
 const l=D.lines('위험: 맞음 | 거래량이 두 배입니다\n팀장: 일부 맞음 | 선이 가깝습니다\n근거: 상단선 | 12,300원\n근거: 나쁨 | 0');assert.deepEqual(l.map(x=>[x.who,x.ok]),[['risk','맞음'],['lead','일부 맞음']]);assert.deepEqual(l[1].marks,[{t:'상단선',v:12300}]);
 const m={decision:{side:'매수',final:true,at:'2026-11-05 10:00'}};assert(D.canGo(m,'20261105')&&!D.canGo(m,'20261106')&&!D.canGo({decision:{...m.decision,sent:'x'}},'20261105')&&!D.canGo({decision:{...m.decision,side:'관망'}},'20261105')&&!D.canGo({decision:{side:'매수',at:'2026-11-05'}},'20261105'));}
// 장중 포착: 한 종목에 하루 한 번, 2단계 뒤에 장중 돌파가 와도 다시 알리지 않음. 다음 날은 새로 시작. 위험은 시간대와 자리로 달라짐
{const I=require('../app/intraday.js'),box={},store={getItem:k=>box[k]||null,setItem:(k,v)=>{box[k]=v;}};let d='20261105';const c=I.create({store,day:()=>d}),x={name:'가',price:101,vol:1,vol20:1,line:100,rise:2,at:'10:10',kind:'six'};assert.deepEqual([c.put('1',x),c.put('1',x),c.put('1',{...x,at:'11:00',kind:'now'}),c.put('1',x)],[true,false,false,false]);assert.deepEqual([c.get('1').kind,c.get('1').at],['now','10:10']);assert(I.create({store,day:()=>d}).get('1'),'새로 고쳐도 남음');d='20261106';assert(c.put('1',x));
 const r=(o)=>I.risk({min:640,at:'10:10',rise:2,gap:false,line:100,price:101,vol:900,vol20:1000,index:null,...o});assert.equal(r({}).level,'낮음');assert.equal(r({gap:true,rise:9,price:98}).level,'높음');assert(r({min:700}).list[0].s.includes('63%')&&r({min:700,price:99}).list[0].s.includes('22%'));assert(r({index:{name:'코스피',chg:-1.5}}).list.some(q=>q.k==='코스피'&&q.tone==='bad'));for(let t=540;t<930;t+=5)assert(I.share(t+5)>=I.share(t));assert.equal(I.share(930),1);}
// 장중 돌파 기록은 넘는 순간의 값에 산 것으로 봄
{const b=(o,h,l,c,i)=>({t:day(i),o,h,l,c,v:1,atr:2,ready:true}),q=Array.from({length:62},(_,i)=>b(100,101,99,100,i)),r={code:'1',day:day(0),kind:'now',px:100};assert.equal(S.follow(r,q).buy,100);q[0]=b(99,104,90,91,0);assert.equal(S.follow(r,q).plan,-9.35,'그날 종가로 손절');assert.equal(S.cross(q,3),null,'자료가 짧으면 없음');}
console.log('core: 대응 통과');
