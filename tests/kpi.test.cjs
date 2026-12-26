// 매매 채점 · 하지 않은 매매 · 팀 KPI — 가상 체결 내역으로만 검증
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),artifacts=path.join(root,'work','test-output');fs.mkdirSync(artifacts,{recursive:true});
const K=require('../app/kpi.js'),near=(a,b)=>assert(Math.abs(a-b)<1e-6,`${a} / ${b}`);
const row=(date,no,side,qty,avg,code='111111')=>({date,no,code,name:'가상',side,qty,avg});
{ // 나눠 사고 나눠 판 거래 하나, 산 기록 없는 매도, 다시 산 거래
 const {list,orphan}=K.trades([row('20261005',2,'현금매도',5,130),row('20261002',1,'현금매수',10,100),row('20261005',1,'현금매수',10,120),row('20261007',1,'현금매도',15,90),row('20261008',1,'매수',1,95),row('20261001',1,'매도',3,50,'222222')]);
 assert.equal(list.length,2);assert.equal(orphan,1);assert.equal(list[0].to,'20261007');assert.equal(list[0].buys.length,2);assert.equal(list[1].left,1);assert.equal(list[1].to,'');
 assert.equal(K.trades([row('20261001',1,'매수',5,10),row('20261002',1,'매도',8,10)]).orphan,1,'산 것보다 많이 판 몫은 뺌');}
const D=i=>`202610${String(i+1).padStart(2,'0')}`,mk=cs=>cs.map((c,i)=>({t:D(i),o:c,h:c+2,l:c-2,c})),base={support:()=>95,signal:()=>['돌파']},one=(buy,sell,q=10)=>K.trades([row(D(buy[0]),1,'매수',q,buy[1]),...(sell?[row(D(sell[0]),2,'매도',q,sell[1])]:[])]).list[0];
{ // 손절: 지킴 / 늦음 / 깨진 적 없음 / 오늘 깨짐
 const b=mk([100,100,98,94,92,90,85,84,83,82,81,80]);
 let x=K.judge(one([1,100],[4,92]),{...base,bars:b});assert.equal(x.kept,'yes');near(x.pnl,-80);near(x.ret,-8);near(x.after,(82/92-1)*100);assert(x.final);
 x=K.judge(one([1,100],[6,85]),{...base,bars:b});assert.equal(x.kept,'late');assert.equal(x.lateDays,3);near(x.lateCost,70);// 다음 날 시가 92 → 85, 10주
 x=K.judge(one([1,100]),{...base,bars:b.slice(0,3)});assert.equal(x.kept,'none');near(x.pnl,-20);assert(!x.final);
 x=K.judge(one([1,100]),{...base,bars:b.slice(0,4)});assert.equal(x.kept,'now');
 x=K.judge(one([1,100]),{...base,bars:b.slice(0,8)});assert.equal(x.kept,'late');near(x.lateCost,80);
 x=K.judge(one([1,100],[4,92]),{...base,bars:b,meet:{day:D(0),kind:'제외',decision:{side:'매수',stop:91}}});assert.equal(x.stop,91);assert.equal(x.kept,'none');assert(x.notes.find(n=>n[0]==='lead')[1].includes('제외인데 삼'));
 x=K.judge(one([1,100]),{...base,support:()=>105,bars:b});assert.equal(x.kept,undefined,'지지 아래에서 산 거래는 손절 채점에서 뺌');
 assert.equal(K.judge(one([1,200]),{...base,bars:b}).skip,'주가 조정으로 비교 못 함');assert(K.judge(one([20,100]),{...base,bars:b}).skip);
 x=K.judge(one([1,99],[4,93]),{...base,bars:b});assert(x.edge>0,'그날 평균보다 싸게 사고 비싸게 팔면 유리');}
const say=(who,stance)=>({who,stance}),M=(n,code,day,kind,ex,st={},more={})=>({id:'m'+n,at:`2026-${day.slice(4,6)}-${day.slice(6)} 10:00:00`,day,code,name:'종목'+n,kind,items:Object.entries(st).map(([w,s])=>say(w,s)),...(ex==null?{}:{grade:{from:day,to:day,ret:ex,mkt:0,ex}}),...more});
{ // 사지 않은 것만 세고 같은 날 두 번째 회의는 뺌
 const L=[M(1,'A','20261001','제외',8),M(2,'B','20261001','지켜보기',-6),M(3,'C','20261001','괜찮음',7),M(4,'D','20261001','괜찮음',9),M(5,'A','20261001','제외',8)],s=K.skipped(L,m=>m.code==='D');
 assert.deepEqual([s.team.n,s.team.rose,s.team.fell,s.boss.n],[2,1,1,1]);near(s.team.avg,1);}
{ // 사람마다 다른 KPI. 표본이 모자라면 달성·미달을 말하지 않음
 const L=Array.from({length:20},(_,i)=>M(i,'X'+i,'20261001',i%2?'괜찮음':'제외',i%2?2:-2,{chart:i<15?(i%2?'찬성':'반대'):(i%2?'반대':'찬성'),risk:i%2?'찬성':'반대',flow:'중립'},{reviewed:i<19}));
 const r=K.measure({day:'20261101',list:L,deals:[{kept:'yes',from:'20261001',to:'20261002',edge:1},{kept:'late',from:'20261001',to:'20261002',edge:-2}],plans:[{day:'20261010',done:true},{day:'20261011'},{day:'20261102'}],trend:{week:['20261029','20261030'],did:new Set(['20261029'])}}),g=w=>r.find(x=>x.who===w);
 assert.equal(r.length,11);assert.equal(new Set(r.map(x=>x.who)).size,11);near(g('chart').v,75);assert.equal(g('chart').state,'달성');assert.equal(g('risk').n,10,'위험 담당은 반대만');assert.equal(g('risk').state,'표본 부족');assert.equal(g('flow').state,'자료 없음');near(g('team').v,4);near(g('boss').v,50);near(g('trade').v,-.5);near(g('audit').v,95);near(g('sec').v,50);near(g('trend').v,50);assert.equal(g('chart').prev,null);}
(async()=>{
 const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');const {fixtures}=require('./engine.test.cjs');
 const bars=fixtures(701);let day=new Date('2026-11-05T00:00:00Z');for(let i=700;i>=0;i--){while([0,6].includes(day.getUTCDay()))day.setUTCDate(day.getUTCDate()-1);bars[i].t=day.toISOString().slice(0,10).replaceAll('-','');day.setUTCDate(day.getUTCDate()-1);}
 const last=bars.at(-1),A=bars[680],B=bars[690],hist=[{...row(A.t,1,'현금매수',10,A.c),name:'가상<b>알파'},row(B.t,1,'현금매도',10,B.c),row(B.t,9,'매도',5,100,'222222')],hits={},asks=[],posts=[];
 const items=st=>['scout','chart','flow','risk','lead'].map((who,i)=>({who,stance:st[i],conf:3,text:'가상',notes:[]})),meet=(id,code,b,st,ex)=>({id,at:`${b.t.slice(0,4)}-${b.t.slice(4,6)}-${b.t.slice(6)} 10:00:00`,day:b.t,code,name:id,price:b.c,items:items(st),grade:{from:b.t,to:b.t,ret:ex,mkt:0,ex}});
 const saved=[meet('안산종목','222222',bars[685],['찬성','반대','반대','반대','반대'],9),meet('산종목','111111',bars[679],['찬성','찬성','찬성','중립','찬성'],3)];
 const web=http.createServer((q,r)=>{if(q.url.startsWith('/art/'))return r.end('{}');const p=path.join(root,new URL(q.url,'http://x').pathname);try{r.setHeader('Content-Type',p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':'text/html;charset=utf-8');r.end(fs.readFileSync(p));}catch(_){r.writeHead(404);r.end();}});
 const mock=http.createServer(async(q,r)=>{r.setHeader('Access-Control-Allow-Origin','*');r.setHeader('Access-Control-Allow-Headers','*');if(q.method==='OPTIONS'){r.writeHead(204);return r.end();}
  let raw='';for await(const c of q)raw+=c;const b=raw?JSON.parse(raw):{},json=(x,s=200)=>{r.writeHead(s,{'Content-Type':'application/json'});r.end(JSON.stringify(x));};hits[q.url]=(hits[q.url]||0)+1;posts.push(q.url);
  switch(q.url){
  case '/ai/usage':return json({today:'',days:{},runs:[]});case '/health':return json({ok:true,demo:false,gemini:true});case '/settings/sync':return json({off:true});case '/update/check':return json({state:'latest',version:'t'});case '/rt/stream':return json({},404);case '/rt/subscribe':return json({ok:true,subscribed:1});
  case '/krx/master':return json({items:[['111111','가상 알파','코스피'],['222222','가상 베타','코스닥']]});case '/krx/daily':return json({name:'x',bars,quote:{date:last.t,time:'153000',price:last.c,open:last.o,high:last.h,low:last.l,vol:last.v}});
  case '/krx/book':return json({code:b.code,price:last.c,asks:[],bids:[],askQty:[],bidQty:[]});case '/krx/info':return json({code:b.code,flags:[]});case '/krx/trades':case '/news':return json({items:[]});
  case '/krx/flow':return json({items:[...bars].reverse().slice(0,40).map(x=>({date:x.t,foreign:100,inst:50,person:0,program:0}))});
  case '/trade/status':return json({available:true,env:'live',envName:'실전',acct:'****',acctOk:true,armed:false});case '/trade/balance':return json({cash:5e6,orderable:5e6,total:5e6,pnl:0,holdings:[]});case '/trade/orders':return json({items:[]});case '/trade/pnl':return json({pnl:0,cost:0,buy:0,sell:0,rate:0,items:[]});
  case '/trade/history':return json({items:hist.filter(x=>x.date>=b.from&&x.date<=b.to),notes:[]});
  case '/staff/list':return json({items:saved,notes:[]});case '/staff/settle':return json({items:saved,notes:[],graded:0,failed:''});case '/staff/duty':return json({duty:{on:false}});case '/staff/note':return json({items:saved,notes:[]});
  case '/ai/ask':asks.push(b);return json({text:'의견: 중립 · 확신 2\n가상',model:'fake'});default:return json({error:'x'},404);}});
 await Promise.all([web,mock].map(s=>new Promise(r=>s.listen(0,'127.0.0.1',r))));const browser=await chromium.launch();
 try{const page=await browser.newPage({viewport:{width:1500,height:1200},deviceScaleFactor:2}),errors=[];page.on('pageerror',e=>errors.push(e.stack));await page.clock.install({time:new Date('2026-11-05T05:00:00Z')});
  await page.addInitScript(u=>{if(localStorage.getItem('partisan.v2.bridge'))return;localStorage.setItem('partisan.v2.bridge',JSON.stringify({url:u,token:'MOCK'}));localStorage.setItem('partisan.staff.auto','0');localStorage.setItem('partisan.patrol.on','0');localStorage.setItem('partisan.staff.brief','0');localStorage.setItem('partisan.checkup.auto','0');},`http://127.0.0.1:${mock.address().port}`);
  const text=(s,t)=>page.waitForFunction(([s,t])=>document.querySelector(s)?.textContent.includes(t),[s,t],{timeout:60000}),all=s=>page.locator(s).evaluate(e=>e.textContent);
  await page.goto(`http://127.0.0.1:${web.address().port}/partisan_investment.html`);await text('#connectionStatus','시세 연결됨');await page.locator('[data-page=lab]').click();await text('#kpiBody','손절을 제때');
  // 장중에는 눌러도 조회하지 않음
  await page.locator('#kpiRun').click();await text('#toast','15시 40분');await page.clock.fastForward(120000);assert(!hits['/trade/history'],'장중에는 체결 내역을 부르지 않음');
  // 장이 끝나면 시키지 않아도 채점
  await page.clock.fastForward(6000000);await page.waitForFunction(()=>document.querySelectorAll('.deal').length===1,null,{timeout:15000});await text('#kpiState','채점함');
  const deal=await all('#dealBody');for(const w of ['서진','태오','준호','지안','나은','끝난 거래1건','매도 1건은 뺐습니다','회의 결론은 괜찮음'])assert(deal.includes(w),w+' / '+deal);assert.equal(await page.locator('#dealBody summary b b').count(),0,'종목 이름은 글자로만');
  const miss=await all('#missBody');assert(miss.includes('안산종목')&&miss.includes('놓침'));assert(!miss.includes('산종목',miss.indexOf('안산종목')+4),'산 종목은 놓친 매매가 아님');assert.equal(await page.locator('#kpiBody tbody tr').count(),11);
  await page.locator('.deal summary').click();await page.screenshot({path:artifacts+'/kpi.png',fullPage:true});
  // 하루에 한 번만, 새로고침해도 남아 있음
  const n=hits['/trade/history'];await page.clock.fastForward(300000);assert.equal(hits['/trade/history'],n);const kept=await page.evaluate(()=>localStorage.getItem('partisan.kpi'));assert(kept.includes('"rows"'));assert(!kept.includes('MOCK'));
  await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'휴대폰 폭');await page.locator('#labPage').screenshot({path:artifacts+'/kpi-phone.png'});
  assert.equal(asks.length,0,'채점에 AI를 부르지 않음');assert(!posts.some(u=>['/trade/order','/trade/modify','/trade/cancel','/trade/arm'].includes(u)),'주문 요청 없음');assert.deepEqual(errors,[]);
 }finally{await browser.close();web.close();mock.close();}
 console.log('kpi: 채점·놓친 매매·팀 KPI 통과');
})().catch(e=>{console.error(e);process.exit(1);});
