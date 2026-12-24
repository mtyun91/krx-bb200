const assert=require('node:assert/strict');
const S=require('../app/screener.js'),E=require('../app/engine.js');
const {fixtures}=require('./engine.test.cjs');
const bars=fixtures(701),day=bars.at(-1).t,item={code:'111111',name:'가상 알파',market:'KOSPI'};
const row=S.inspect(E,item,{bars},E.DEFAULTS,day,600);assert(row);assert.equal(row.kind,'breakout');assert.equal(row.provisional,true);assert(row.value>0);
assert.equal(S.inspect({...E,analyze:()=>({signal:false,phase:'WAIT',context:{quality:99}})},item,{bars},E.DEFAULTS,day,600),null,'WAIT must not be promoted to entry review');
assert.equal(S.inspect(E,item,{bars},E.DEFAULTS,'20000101',600),null,'future data excluded');
assert.equal(S.inspect(E,item,{bars},E.DEFAULTS,day,950).provisional,false);
assert.equal(S.universe([item,{code:'222222',name:'가상 ETF',market:'KOSPI'},{code:'333333',name:'가상스팩',market:'KOSDAQ'},{code:'x',name:'오류'}]).length,1);
const rows=[row,{...row,code:'444444',name:'가상 베타',market:'KOSDAQ',kind:'retest',risk:.1,vol:1}];
assert.equal(S.filter(rows,{query:'베타',market:'KOSDAQ',kind:'retest'})[0].code,'444444');assert.equal(S.filter(rows,{query:'없음'}).length,0);assert.equal(S.filter(rows,{sort:'risk'})[0].code,'444444');
assert.equal(S.filter([{...row,market:'코스피'}],{market:'KOSPI'}).length,1);assert.equal(S.filter([{...row,market:'코스닥'}],{market:'KOSDAQ'}).length,1);assert.equal(S.universe([{...item,market:'ETF'}]).length,0);
// 조건검색 목록: 돌파 6/7 이상만. 하나 모자란 것은 무엇이 모자란지, 둘 모자란 것과 거래 적은 것은 뺌
{const R=require('../app/rule.js'),v=E.indicators(bars).at(-2).vol20,put=x=>E.indicators([...bars.slice(0,-1),{...bars.at(-1),...x}]),of=b=>S.six(b,item,E.DEFAULTS.rule,'20991231',950);
 const full=of(put({}));assert.equal(full.kind,'breakout');assert.equal(full.met,full.n);assert.equal(full.miss,'');const six=of(put({v:Math.round(v*1.2)}));assert.equal(six.kind,'six');assert.equal(six.met,six.n-1);assert(six.miss.includes('거래량'));assert.equal(six.stop,bars.at(-1).l);
 assert.equal(of(put({v:Math.round(v*.8)})),null,'평소보다 거래가 적은 6/7은 거름');assert.equal(of(E.indicators(bars.slice(0,-1))),null,'넘지 않은 종목은 없음');}
console.log('SCREENER PASS: strict signals, no future bars, provisional labels, universe exclusion, filters and risk sort');
