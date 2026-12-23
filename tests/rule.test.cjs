/* 매매 기준 하나로 판정하는지 — 조건검색·실시간·차트·전략 연구가 같은 봉에서 같은 답을 내는지. 외부 접속 없음 */
const assert=require('node:assert/strict'),{fixtures}=require('./engine.test.cjs'),R=require('../app/rule.js'),E=require('../app/engine.js'),S=require('../app/screener.js'),L=require('../app/livescan.js'),T=require('../app/study.js');
const bars=E.indicators(fixtures(730)),set=(rule,more={})=>({...E.DEFAULTS,minValue:0,rule:R.clean(rule),...more});
// 처음 기준: 조건을 하나씩 어기면 신호가 사라짐
assert.equal(R.signal(bars,700,R.BASE).kind,'breakout');assert.equal(R.signal(bars,701,R.BASE),null,'넘은 날 하루만');assert.equal(R.signal(bars,650,R.BASE),null,'전고점 없음');
for(const [k,v] of [['value',99],['drop',60],['baseRange',5],['vol',20],['bottom',250],['mesh',1],['prior',9],['close',100],['peak',2]]){const c=R.check(bars,700,{...R.BASE,[k]:v}),x=c.conds.find(z=>z.k===k);assert.equal(!!c.signal,x.ok,k);assert.equal(c.signal!=null,k==='peak',k);}
assert.equal(R.check(bars,250,R.BASE),null,'250봉까지는 자료 부족');assert.equal(R.check(bars,700,{...R.BASE,breadth:50}).conds.at(-1).ok,null,'시장 체력은 확인 못 함으로 보이고 막지 않음');assert(R.signal(bars,700,{...R.BASE,breadth:50}));
{const b=bars.map(x=>({...x}));b[600].dataBreak=true;assert.equal(R.signal(b,700,R.BASE),null);assert.equal(R.check(b,700,R.BASE),null);}
assert.equal(E.analyze(bars,700,set(R.BASE,{minValue:99999})).signal,false,'설정한 거래대금보다 적으면 뺌');assert.equal(E.analyze(bars,700,{...E.DEFAULTS}).signal,true,'기준을 안 주면 처음 기준');
// 지금 쓰는 기준: 올린 것이 없으면 처음 기준
const store=v=>({getItem:k=>k==='partisan.study'?v:null});assert.deepEqual(T.live(store(null),'real'),{name:'처음 기준',rule:T.clean(T.BASE)});assert.equal(T.live(store('{깨짐'),'real').name,'처음 기준');
assert.deepEqual(T.live(store(JSON.stringify({base:{vol:9},adopt:{name:'2배',rule:{...T.BASE,vol:2}}})),'real'),{name:'2배',rule:T.clean({...T.BASE,vol:2})});assert.equal(T.live(store(JSON.stringify({adopt:{name:'2배',rule:{vol:2}}})),'demo').name,'처음 기준');
// 가짜 시세 여러 벌에서 모든 화면의 답을 견줌
let seed=11;const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;},gs=()=>(rnd()+rnd()+rnd()+rnd()-2)*1.2,days=fixtures(1100).map(x=>x.t);
function series(n){let c=20000+rnd()*40000,left=0,drift=0,vol=.02,v=1e6;return Array.from({length:n},(_,i)=>{if(!left--){const k=rnd();left=10+Math.floor(rnd()*50);if(k<.45){drift=0;vol=.006+rnd()*.006;v=3e5;}else if(k<.7){drift=.004+rnd()*.01;vol=.018;v=2.5e6;}else{drift=-.004;vol=.02;v=8e5;}}
 const o=c*(1+gs()*vol*.3),z=Math.max(100,c*(1+drift+gs()*vol));c=z;return {t:days[i],o:Math.round(o),h:Math.round(Math.max(o,z)*(1+rnd()*vol*.6))+1,l:Math.round(Math.min(o,z)*(1-rnd()*vol*.6))-1,c:Math.round(z),v:Math.round(v*(.4+rnd()*1.6))};});}
const rules=[R.BASE,{value:5,vol:1.2,drop:10,buy:1},{value:5,width:60,buy:2,first:50,ma:20},{value:5,vol:1,buy:3,stop:2,ma:60},{value:5,drop:20,width:50,buy:3,half:10,hold:10}].map(R.clean);
(async()=>{let hit=0,re=0,saved=0,full=0;
 for(let k=0;k<40;k++){const raw=series(1100),b=E.indicators(raw),rule=rules[k%rules.length],cfg=set(rule),line=E.timeline(b,cfg),found=[];
  for(let i=721;i<b.length;i++){const a=line[i];assert.deepEqual(a.buy,R.signal(b,i,rule));if(!a.buy&&!(R.crossed(b,i)||i%60===0))continue;
   const part=raw.slice(i+1-R.NEED,i+1),day=raw[i].t,one=S.inspect(E,{code:'111111',name:'가상'},{bars:part},cfg,day,950);
   assert.equal(!!one,a.signal,`조건검색 ${k}:${i}`);if(one){assert.equal(one.kind,a.buy.kind);assert(Math.abs(one.stop-a.buy.stop)<1e-6);}
   assert.equal(!!R.check(b,i,rule).signal,a.signal,'조건표');
   // 500봉을 먼저 받아 되는지 보는 길도 같은 답이어야 함
   let calls=[];const r=await L.fetchBars(E,async(_,q)=>{calls.push(q.count);return {bars:raw.slice(Math.max(0,i+1-q.count),i+1)};},'111111',cfg,day);assert(calls[0]===R.FIRST&&calls.length<=2);if(r.part){saved++;assert.equal(a.signal,false,`덜 받고 놓친 신호 ${k}:${i}`);}else full++;
   if(a.buy){hit++;re+=a.buy.kind==='retest';found.push([a.buy.at,i,a.buy.kind]);}}
  // 전략 연구가 센 매매는 모두 이 신호로 산 것
  for(const x of T.simulate('A',b,[rule],{from:b[721].t})[0]){const at=b.findIndex(z=>z.t===x.sig),buy=b.findIndex(z=>z.t===x.t);assert(found.some(f=>f[0]===at&&f[1]===buy-1&&f[2]===(rule.buy===3?'retest':'breakout')),`연구 ${k} ${x.sig}`);}}
 assert(hit>40&&re>10&&saved>5&&full>5,`${hit}/${re}/${saved}/${full}`);
 // 지지 확인을 기다리는 종목은 실시간 감시에서 빠지지 않음
 {const rule=R.clean({value:5,buy:3,ma:60}),b=bars.slice(0,702);assert(R.waiting(b,701,rule));assert.equal(L.gap(E,b,set(rule),'99999999')!=null,true);assert.equal(R.waiting(b,701,R.BASE),false);}
 console.log(`RULE PASS · 신호 ${hit}(지지 확인 ${re}) · 500봉에서 끝낸 확인 ${saved}, 더 받은 확인 ${full}`);
})().catch(e=>{console.error(e);process.exit(1);});
