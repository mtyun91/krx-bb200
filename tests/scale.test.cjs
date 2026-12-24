// 차트 세로 눈금: 멀리 있는 선이나 빈 저가가 봉을 납작하게 누르지 않는지
const assert=require('assert');global.PartisanIndicators={defaults:()=>({})};require('../app/chart.js');const P=FlowChart.prototype;
const o={bars:[{h:110,l:100,c:105},{h:120,l:0,c:118},{h:115,l:108,c:110}]};
assert.deepEqual(P.reach.call(o,0,3),[100,120],'저가가 빈 날은 종가로');
assert.deepEqual(P.widen(100,120,300),[100,127]);assert.deepEqual(P.widen(100,120,10),[93,120]);assert.deepEqual(P.widen(100,120,110),[100,120]);assert.deepEqual(P.widen(100,120,122),[100,122]);
assert.deepEqual(P.stretch.call({tall:1},90,130),[90,130]);assert.deepEqual(P.stretch.call({tall:2},90,130),[100,120]);assert(P.stretch.call({tall:.3},10,130)[0]>0,'로그 눈금이 깨지지 않게 0보다 큼');
console.log('SCALE PASS');
