/* 단계, 섹션 평균, 다른 매매법, 저평가, 직원 추천, 위험 한 줄 */
const assert=require('node:assert/strict'),P=require('../app/picks.js');
const st=x=>P.stage(x).join('/');
assert.equal(st({held:true,phase:'FAIL'}),'hold/보유 · 지지 이탈');assert.equal(st({held:true,phase:'READY',kind:'제외'}),'hold/보유 · 주의');
assert.equal(st({fit:'signal',phase:'READY',kind:'괜찮음'}),'good/진입 후보');assert.equal(st({fit:'signal',phase:'READY'}),'good/진입 검토');assert.equal(st({phase:'BASE',fit:'none',kind:'괜찮음'}),'mid/기준에 안 맞음','회의에서 괜찮다고 해도 차트가 안 맞으면 긍정이 아님');assert.equal(st({phase:'BASE',fit:'ready'}),'good/준비 · 넘는 날 대기');assert.equal(st({phase:'READY',fit:'hold',kind:'괜찮음'}),'mid/신호 보류');assert.equal(st({kind:'괜찮음'}),'mid/자료 확인 전');
assert.equal(st({fit:'signal',phase:'READY',kind:'제외'}),'bad/회의에서 제외');assert.equal(st({phase:'WEAK',kind:'괜찮음'}),'bad/주의');assert.equal(st({phase:'BASE',gap:1}),'mid/조건 근접');assert.equal(st({}),'mid/자료 확인 전');
const s=P.sections([{section:'good',day:2,own:4},{section:'good',day:-1,own:null},{section:'bad',day:-3,own:-6}]);assert.deepEqual(s.map(x=>[x.id,x.list.length,x.day,x.own]),[['good',2,.5,4],['bad',1,-3,-6]]);
const kind=m=>m.k,L=[{id:'3',code:'A',k:'제외',day:'20261103'},{id:'2',code:'A',k:'괜찮음',day:'20261102'},{id:'1',code:'B',k:'괜찮음',day:'20261102'},{id:'0',code:'C',k:'괜찮음',day:'20261001'}];
assert.deepEqual(P.passed(L,[],[],kind,'20261028').map(x=>x.code),['B'],'같은 종목은 마지막 회의만, 오래된 회의는 뺌');assert.equal(P.passed(L,['1'],[],kind,'20261028').length,0,'대표가 뺀 종목을 다시 넣지 않음');assert.deepEqual(P.latest(L,kind,'20261028'),{A:'제외',B:'괜찮음'});
// 매매법: 판정이 뒤의 봉에 흔들리지 않음
let x=9;const rnd=()=>(x=(x*1103515245+12345)%2147483648)/2147483648,bars=[];let c=10000;for(let i=0;i<700;i++){const o=c;c=Math.max(1000,c*(1+(rnd()-.49)*.05));bars.push({t:String(i),o,c,h:Math.max(o,c)*(1+rnd()*.01),l:Math.min(o,c)*(1-rnd()*.01),v:1000+rnd()*4000});}
const full=P.prep(bars);let seen=0;for(let i=130;i<700;i++){const a=P.hits(full,i);seen+=a.length;assert.deepEqual(P.hits(P.prep(bars.slice(0,i+1)),i),a);}assert(seen>5);
const r=P.scanSetups(bars);assert.equal(r.all[0],700-130-5);assert.equal(Object.values(r.past).reduce((n,a)=>n+a[0],0)<=seen,true);
const box=[...bars.slice(0,300)];const top=Math.max(...box.slice(-60).map(b=>b.h));box.push({t:'x',o:top*.99,c:top*1.03,h:top*1.04,l:top*.98,v:30000});assert(P.scanSetups(box).now.some(n=>n.k==='box'));
const book={A:{name:'가',price:1,change:1,now:[{k:'box',vol:2,rsi:60,ma20:1,stop:1}],past:{box:[200,130,500]},all:[1000,500,100]},B:{name:'나',price:1,change:1,now:[{k:'rsi',vol:1,rsi:31,ma20:1,stop:1}],past:{rsi:[10,9,90]},all:[1000,500,100]}},O=P.others(book,[]);
assert.deepEqual(O.rows.map(r=>[r.code,r.better]),[['A',true],['B',false]]);assert(O.rows[0].edgeText.includes('65%')&&O.rows[0].edgeText.includes('50%'));assert(O.rows[1].edgeText.includes('확률을 말하지 않습니다'));assert.equal(P.others(book,['A']).rows.length,1);
// 저평가
const V=P.value([{code:'1',name:'싼',sector:'가',per:5,pbr:.5,flags:[],price:50,high52:100,low52:0},{code:'2',name:'적자',sector:'가',per:-3,pbr:.3},{code:'3',name:'경고',sector:'가',per:5,pbr:.5,flags:[{}]},{code:'4',name:'이익 적음',sector:'가',per:11,pbr:.3,flags:[]},{code:'5',name:'덜 싼',sector:'가',per:11,pbr:.95,flags:[]}]);
assert.deepEqual(V.map(r=>r.code),['1','5']);assert(V[0].why.includes('ROE 어림 10.0%')&&V[0].why.includes('50% 자리'));
// 추천은 세 종목까지, 없으면 없다고 함
const none=P.picks({scan:[],others:[],value:[],rows:[],flows:[],meets:[],talk:[],names:[]});assert.equal(none.length,8);assert(none.every(p=>!p.list.length&&p.none));
const some=P.picks({scan:[1,2,3,4].map(v=>({code:'c'+v,name:'n'+v,vol:v,risk:3})),others:O.rows,value:V,rows:[{code:'r',name:'r',phase:'READY',stop:{'지지까지%':-3,손익비:2}},{code:'w',name:'w',phase:'WEAK',stop:{'지지까지%':-1,손익비:9}}],flows:[],meets:[],talk:['가상 급등','가상 또'],names:[['g','가상']]}),g=w=>some.find(p=>p.who===w).list.map(y=>y.code);
assert.deepEqual([g('scout'),g('hunt'),g('chart'),g('risk'),g('trend')],[['c4','c3','c2'],['A'],['r'],['r'],['g']]);
// 위험 한 줄
const w=(q,k)=>P.riskLine({price:100,qty:10,creditQty:0,due:null,share:5,...q},k);assert(w({due:3},90).text.includes('3일'));assert(w({},110).bad&&w({},110).text.includes('아래입니다'));assert(w({share:50},90).text.includes('50%'));assert(w({},90).text.includes('-10.0%')&&w({},90).text.includes('100원'));assert(w({},0).text.includes('직접'));
console.log('PICKS PASS');
