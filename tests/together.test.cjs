/* 계좌별 같은 비율 수량, 입출금으로 셈한 원금, 계좌 위험과 파는 때. 가상 숫자만 */
const assert=require('node:assert/strict'),T=require('../app/together.js'),A=require('../app/accounts.js');
const buy=(net,x={})=>T.share({side:'BUY',pct:10,net,price:10000,cash:net,...x});
assert.equal(buy(1e7).qty*2,buy(2e7).qty);assert.equal(buy(1e7).qty,100);
assert.deepEqual(buy(1e7,{cash:5e5}),{qty:49,why:'주문 가능 금액까지'});assert.equal(buy(null).qty,0);assert.equal(buy(1e7,{price:0}).qty,0);
assert.equal(buy(1e7,{est:13000,cash:1e6}).qty,76);assert.equal(buy(1e7,{cap:30}).qty,30,'신용은 가능 수량까지');
assert.deepEqual(buy(1e7,{max:15,worth:1e6}),{qty:50,why:'한 종목 최대 15%까지'});assert.equal(buy(1e7,{max:5,worth:1e6}).qty,0);
const sell=(held,pct)=>T.share({side:'SELL',pct,held,price:1});assert.equal(sell(9,50).qty,4);assert.equal(sell(9,100).qty,9);assert.equal(sell(9,500).qty,9);assert.deepEqual(sell(0,50),{qty:0,why:'보유 없음'});assert.equal(sell(-3,50).qty,0);assert.deepEqual(sell(5,10),{qty:0,why:'5주의 10%는 1주가 안 됨'});
const rows=[{day:'20260102',in:true,amt:100,use:true},{day:'20260103',in:false,amt:30,use:true},{day:'20260104',in:true,amt:5,use:false}],key=A.flowKey('toss-6789',rows[2]);
assert.equal(A.deposit('toss-6789',rows,{}).won,70);assert.equal(A.deposit('toss-6789',rows,{[key]:'1'}).won,75);assert.equal(A.deposit('toss-6789',rows,{[A.flowKey('toss-6789',rows[1])]:'0'}).won,100);
assert.deepEqual(A.clean({[key]:'1','fix:toss-6789':'1','max:namu':'20','max:nh-1':'20','max:toss-6789':'500','won:toss-6789':'70','flow:toss-6789:2026+5':'1'}),{[key]:'1','fix:toss-6789':'1','max:namu':'20','won:toss-6789':'70'});
assert.equal(A.todo(null),null);assert.equal(A.todo({act:'보유',keep:100,price:99}).k,'sell');assert.equal(A.todo({act:'추세 이탈',keep:0,price:1}).k,'sell');assert.equal(A.todo({act:'이탈 경고',keep:90,price:99}).k,'trim');assert.equal(A.todo({act:'보유',keep:90,price:99}).k,'hold');
const d=A.danger({s:{net:1000},max:20,b:{holdings:[{code:'111111',name:'가',qty:10,eval:300},{code:'111111',name:'가',qty:10,eval:300},{code:'222222',name:'나',qty:1,eval:100},{code:'AAPL',currency:'USD',qty:1,eval:9}]}},c=>c==='111111'?{act:'보유',keep:27,price:30}:null);
assert.equal(d.use,70);assert.equal(d.top.pct,60);assert.equal(d.loss,6);assert.equal(d.unknown,1);assert.equal(d.over.length,1);assert.equal(d.sell.length,0);assert.equal(A.danger({s:{net:null}},()=>null),null);
console.log('TOGETHER PASS');
