/* 장중 보고 — 가짜 자료만 사용 */
const assert=require('node:assert/strict'),{Patrol,fund,fundText,fundRisks,risks,signs,fresh,money}=require('../app/patrol.js');
(async()=>{
 const keys=x=>risks({day:'20261105',price:100,prev:100,support:0,hold:null,flags:[],...x}).map(o=>o.key),hold={qty:10,due:[]};
 assert.deepEqual(keys({}),[]);assert.deepEqual(keys({price:94,support:95}),['support','drop5']);assert.deepEqual(keys({price:89,support:95}),['support','drop10']);assert.deepEqual(keys({price:94,prev:94,support:95}),[]);assert.deepEqual(keys({price:94,prev:94,support:95,hold}),['support']);
 assert.deepEqual(keys({price:100,support:99.5}),[]);assert.deepEqual(keys({price:100,support:99.5,hold}),['near']);assert.deepEqual(keys({price:0}),[]);assert.deepEqual(keys({flags:[{text:'투자주의',level:1},{text:'VI 발동',level:3}]}),['flag:VI 발동']);
 assert.deepEqual(keys({hold:{qty:1,due:['20261110','20261110','20261201','20261101','']}}),['due:20261110']);
 const c=h=>({items:[{id:'BRK',name:'거래량 돌파',hit:h,entry:100,stop:95}]});assert.equal(signs(c(true),c(false)).length,1);assert.equal(signs(c(true),c(true)).length,0);assert.equal(signs(null,null).length,0);
 const at=Date.parse('2026-11-05T01:00:00Z'),N=(title,t=at)=>({title,at:t});
 assert.deepEqual(fresh([N('코스맥스, 3분기 최대 실적'),N('코스맥스 3분기 최대 실적 달성'),N('화장품주 강세'),N('코스맥스 어제 기사',at-864e5),N('코스맥스 신공장 착공')],'코스맥스','20261105',[]).map(x=>x.title),['코스맥스, 3분기 최대 실적','코스맥스 신공장 착공']);
 assert.equal(fresh([N('코스맥스, 3분기 최대 실적')],'코스맥스','20261105',['코스맥스 3분기 최대 실적']).length,0);
 const F=(foreign,inst,vol=1000,date='20261105')=>money([{date,foreign,inst,vol}],'20261105')?.key;assert.deepEqual([F(40,30),F(-40,-30),F(40,-90),F(20,10),F(40,30,1000,'20261104'),F(0,90)],['buy','sell',undefined,undefined,undefined,undefined]);
 const bk={cash:1e6,net:9e6,loan:1e6,rows:[{name:'가',qty:100,price:60000,eval:6e6,creditQty:100,support:50000},{name:'나',qty:100,price:30000,eval:3e6,creditQty:0,support:31000},{name:'다',qty:0,price:1,eval:0}]},f=fund(bk);assert.deepEqual([Math.round(f.credit),Math.round(f.topPct),f.loss,f.below.join(),f.n],[67,67,1e6,'나',2]);assert.deepEqual(fundRisks(f).map(o=>o.key),['top','credit','loss']);assert(fundText(f).includes('순자산 900만원'));assert.equal(fund(null),null);assert.equal(fund({rows:[]}),null);
 // 돌아가며 확인 · 같은 일은 하루 한 번 · 다시 열어도 반복하지 않음 · AI에는 제목만
 const mem={},store={getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=v;}},said=[],reqs=[];let min=600,day='20261105',open=true,aiFail=false,price=94;
 const h={store,on:true,now:()=>({day,min}),open:()=>open,ready:()=>true,codes:()=>['A','B'],name:c=>({A:'가나다',B:'라마바'})[c],fund:()=>null,look:async c=>({today:true,sup:95,res:110,price:c==='A'?price:100,prev:100,support:95,hold:c==='A'?{qty:3,due:[]}:null,now:c==='B'?{items:[{id:'PB',name:'추세 눌림 재개',hit:true,entry:101,stop:97}]}:null,was:{items:[]}}),margin:()=>150,
  request:async(p,b)=>{reqs.push([p,b]);if(p==='/news')return {items:[N(b.q+' 수주 공시')]};if(p==='/krx/flow')return {items:[]};if(p==='/krx/info')return {flags:[]};if(aiFail)throw Error('한도');return {text:'호재. 수주입니다.'};},ai:async()=>({ready:true,provider:'gemini'}),say:(w,t,u)=>said.push([w,t,u]),changed(){}};
 const run=async(p,n)=>{for(let i=0;i<n;i++)await p.step();};let p=new Patrol(h);await run(p,12);
 const by=w=>said.filter(x=>x[0]===w);assert.equal(by('risk').length,3);assert(by('risk')[0][1].startsWith('가나다 · 구조 지지 95원이 깨졌습니다')&&by('risk')[0][2]===true);assert.equal(by('chart').length,1);assert(by('chart')[0][1].includes('손절 97원'));assert.equal(by('flow').length,2);assert(by('flow')[0][1].includes('호재'));
 const ai=reqs.filter(r=>r[0]==='/ai/ask');assert.equal(ai.length,2);assert.deepEqual(Object.keys(ai[0][1].facts),['종목','제목']);assert(p.status('flow').includes('2종목'));
 const n=said.length;p=new Patrol(h);await run(p,12);assert.equal(said.length,n,'다시 열어도 같은 말을 하지 않음');
 open=false;min=932;await run(p,2);assert.equal(said.length,n+1);assert(said.at(-1)[0]==='lead'&&said.at(-1)[1].includes('차트 신호 1건, 위험 3건, 뉴스·수급 2건'),said.at(-1)[1]);min=950;await run(p,8);assert(said.some(x=>x[0]==='chart'&&x[1].includes('다음 거래일에 볼 가격')&&x[1].includes('저항 110원')));{const k=said.length;await run(p,8);assert.equal(said.length,k,'정리는 한 번만');}assert(p.status('chart').includes('정리함'));
 day='20261106';open=true;min=600;aiFail=true;said.length=0;h.request=(q=>async(a,b)=>a==='/news'?{items:[N(b.q+' 증설',at+864e5)]}:q(a,b))(h.request);await run(p,12);assert(said.some(x=>x[1]==='가나다 뉴스 · 가나다 증설'),'AI가 막혀도 제목은 보고');assert.equal(reqs.filter(r=>r[0]==='/ai/ask').length,3,'막히면 쉬었다가 다시');
 p.toggle(false);const r=reqs.length;await run(p,4);assert.equal(reqs.length,r);assert(!reqs.some(x=>/trade|order/.test(x[0])));console.log('PATROL PASS');
})().catch(e=>{console.error(e);process.exit(1);});
