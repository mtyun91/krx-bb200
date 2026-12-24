/* 고객계정 비용·수익 배분, 사옥 매매 흐름 칸 나누기 (계산만) */
const assert=require('node:assert/strict'),C=require('../app/clients.js'),H=require('../app/hall.js');
const c0={id:'aaaa',name:'가상 고객',broker:'토스증권',tail:'1234',principal:1e7,start:'20261101',fee:.1,tax:.2,share:50,deals:[{id:'d001',day:'20261102',name:'가',buy:1e6,sell:1.1e6,interest:700}],paid:[]};
let [c]=C.clean({list:[c0]}).list;assert.deepEqual(C.deal(c,c.deals[0]),{gross:100000,fee:2100,tax:2200,interest:700,net:95000});
let s=C.settle(c);assert.deepEqual([s.net,s.cost,s.ours,s.theirs,s.due],[95000,5000,47500,47500,47500]);
c.paid.push({id:'p001',day:'20261103',amount:47500});assert.equal(C.settle(c).due,0);
// 정산 뒤 손실이 나면 다음 수익으로 메울 때까지 받을 돈이 없음
c.deals.push({id:'d002',day:'20261104',name:'나',buy:1e6,sell:950000,interest:0});s=C.settle(c);assert(s.net<95000&&s.due<0,JSON.stringify(s));assert.equal(s.ours+s.theirs,s.net);
c.deals=[c.deals[1]];c.paid=[];s=C.settle(c);assert(s.net<0);assert.deepEqual([s.ours,s.due,s.theirs],[0,0,s.net]);
// 증권사 요율: 증권사가 알려 준 값이 먼저, 모르는 곳은 비움
assert.deepEqual([C.rates('나무증권').fee,C.rates('토스증권').fee,C.rates('토스증권',.0036396).fee,C.rates('토스증권',0).fee,C.rates('토스증권',null).fee,C.rates('삼성증권').fee,C.rates('기타').fee,C.rates('키움증권').tax],[.01,.015,.0036396,0,.015,null,null,.2]);for(const k in C.FEES)assert(C.BROKERS.includes(k),k);
// 깨진 값
const bad=C.clean({list:[{id:'x'},null,{...c0,tail:'12345678901',fee:'<b>',share:900,broker:'<img>',deals:[{id:'d',day:'x'}],secret:'키'}]}).list;assert.equal(bad.length,1);assert.deepEqual([bad[0].tail,bad[0].fee,bad[0].share,bad[0].broker,bad[0].deals.length,'secret' in bad[0]],['',0,100,'기타',0,false]);
for(const x of [null,[],'x',{list:5}])assert.deepEqual(C.clean(x),{list:[]});
// 매매 흐름: 한 종목은 한 칸에만
const f=H.flow({watch:[{code:'1',section:'good',label:'신호 대기'},{code:'2',section:'mid',label:'조건 근접'},{code:'3',section:'mid',label:'관찰'},{code:'4',section:'hold',label:'보유'}],scan:['1','5'],held:{4:{rate:3},6:{rate:-2},7:{rate:1,phase:'FAIL'}},risk:{4:{'5일선거리%':2,'5일선':100},6:{'5일선거리%':-1}},agendas:[{id:'a',code:'5',side:'BUY',reason:'기준'}],decided:[{code:'4',side:'매수',entry:1,stop:1,meet:'m'}],open:false});
assert.deepEqual(Object.fromEntries(Object.entries(f).map(([k,v])=>[k,v.map(x=>x.code)])),{find:['2'],wait:[],buy:['5','1'],hold:['4'],sell:['6','7'],back:[]},JSON.stringify(f));assert.equal(f.sell[0].why,'5일선을 종가로 깸');
console.log('CLIENTS PASS');
