const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');const root=path.resolve(__dirname,'..');const artifacts=path.join(root,'work','test-output');fs.mkdirSync(artifacts,{recursive:true});const {fixtures}=require(root+'/tests/engine.test.cjs');
// 실계좌 연동 흐름을 가상 응답으로만 검증: 잔고 → 관심 종목·차트, 전략 안건 → 주문창 (주문 전송 없음)
(async()=>{const server=http.createServer((req,res)=>{const p=path.join(root,new URL(req.url,'http://localhost').pathname);try{res.setHeader('Content-Type',p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':'text/html;charset=utf-8');res.end(fs.readFileSync(p));}catch(_){res.writeHead(404);res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch();try{
 const page=require('./hall.cjs')(await browser.newPage({viewport:{width:1500,height:1100}}),true);const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.clock.install({time:new Date('2026-11-05T00:40:00Z')});await page.addInitScript(()=>localStorage.setItem('partisan.checkup.auto','0'));await page.addInitScript(()=>sessionStorage.setItem('partisan.page','screener'));
 const bars=fixtures(701);let day=new Date('2026-11-05T00:00:00Z');for(let i=700;i>=0;i--){while([0,6].includes(day.getUTCDay()))day.setUTCDate(day.getUTCDate()-1);bars[i].t=day.toISOString().slice(0,10).replaceAll('-','');day.setUTCDate(day.getUTCDate()-1);}
 let price=11300;const writes=[],aiCalls=[];
 let holdings=[{code:'028050',name:'삼성E&A',type:'현금',qty:30,avg:11000,price:11300,eval:339000,pnl:9000,rate:2.73,credit:false},{code:'028050',name:'삼성E&A',type:'유통융자',qty:9,avg:11500,price:11300,eval:101700,pnl:-1800,rate:-1.74,credit:true,loanDate:'20261201',due:'20270531',loan:60000}];
 const orders=[{no:2001,code:'028050',name:'삼성E&A',side:'매도',qty:10,price:27500,filled:0,open:10,canceled:0}];
 await page.route('**/*',async route=>{const url=new URL(route.request().url());if(url.port===String(server.address().port))return route.continue();if(url.port!=='8766')return route.abort();
 let data={};switch(url.pathname){
 case '/update/check':data={state:'latest',version:'t'};break;
 case '/staff/list':data={items:[],notes:[]};break;case '/staff/past':data={on:true,near:{},crises:[],eras:[],notes:[],stocks:0,hits:0,status:''};break;case '/health':data={ok:true,demo:true,ai:true};break;
case '/news':data={items:[{title:'삼성E&A, 중동 수주 기대',source:'가상일보',link:'https://example.com/a',at:1793000000000}]};break;
case '/ai/ask':{const q=JSON.parse(route.request().postData());aiCalls.push(q);data={text:q.purpose==='lens_plan'?'[A] 눌림 매수 ★\n[B] 관망':'차트 분석 결과',model:'mock',at:1793000000000};break;}
 case '/rt/stream':return route.abort();case '/rt/subscribe':data={ok:true,subscribed:1};break;
 case '/krx/master':data={items:[['067310','하나마이크론','KOSDAQ'],['028050','삼성E&A','KOSPI']]};break;
 case '/krx/daily':data={name:'가상 검증 종목',bars,quote:{date:'20261105',time:'094000',price,open:11275,high:Math.max(11360,price+50),low:Math.min(11235,price-50),vol:3000000}};break;
 case '/krx/chart':data={bars:Array.from({length:8},(_,i)=>({t:'2026110509'+String(i*5).padStart(2,'0'),o:11180+i*12,h:11192+i*12,l:11170+i*12,c:11189+i*12,v:10000})).map((b,i)=>i===7?{...b,h:11310,c:11300}:b)};break;
 case '/trade/status':data={available:true,env:'live',envName:'실전',acct:'*******0000',acctOk:true,armed:false};break;
 case '/trade/balance':data={cash:5000000,orderable:5000000,total:5339000,pnl:9000,rate:.5,holdings};break;
 case '/trade/orders':data={items:orders};break;
 case '/krx/info':data={code:'028050',flags:[],cap:1e12,vi:{}};break;case '/krx/flow':data={items:[]};break;case '/krx/trades':data={items:[]};break;case '/trade/pnl':data={pnl:0,cost:0,buy:0,sell:0,rate:0,items:[]};break;
 case '/trade/capacity':data={sell:{qty:30}};break;case '/krx/book':data={code:'028050',price:11300,prev:11000,upper:14300,lower:7700,asks:[[11310,10]],bids:[[11300,12]],totalAsk:10,totalBid:12};break;
 case '/market/quotes':case '/broker/list':case '/broker/flows':case '/market/index':data={items:[]};break;default:writes.push(url.pathname);return route.abort();}await route.fulfill({json:data});});
 await page.addInitScript(()=>localStorage.setItem('partisan.staff.auto','0'));await page.goto(`http://127.0.0.1:${server.address().port}/partisan_investment.html`);await page.locator('#connectBtn').click();await page.locator('#bridgeToken').fill('MOCK-ONLY');await page.locator('#connectForm button[type=submit]').click();await page.waitForFunction(()=>document.querySelector('#connectionStatus').textContent.includes('가상 시세'));{const r=await page.evaluate(()=>JSON.parse(localStorage.getItem('partisan.v2.bridge')));assert.equal(r.token,'MOCK-ONLY','remembered on this device');await page.reload();await page.waitForFunction(()=>document.querySelector('#connectionStatus').textContent.includes('가상 시세'));}
 // 보유 종목이 관심 종목·차트에 연동
 await page.locator('[data-fund=workspace]').click();await page.waitForFunction(()=>document.querySelector('#watchList').textContent.includes('보유'));
 await page.locator('.watch-item[data-code="028050"]').click();await page.waitForFunction(()=>!document.querySelector('#holdingChip').hidden);assert((await page.locator('#holdingChip').innerText()).includes('보유 39주 (신용 9)'));
 assert.equal(await page.locator('#chartSell').isDisabled(),false);
 await page.locator('#chartSell').click();assert.equal(await page.locator('#orderSide').inputValue(),'SELL');assert.equal(await page.locator('#orderQty').inputValue(),'30');assert.equal(await page.locator('#orderCode').inputValue(),'028050');
 assert((await page.locator('#brokerHoldings').innerText()).includes('삼성E&A'));
 assert((await page.locator('#brokerHoldings').innerText()).includes('유통융자'));await page.locator('[data-broker-sell="1"]').click();assert.equal(await page.locator('#orderCredit').inputValue(),'AA');assert.equal(await page.locator('#orderLoan').inputValue(),'20261201');assert.equal(await page.locator('#orderQty').inputValue(),'9');assert.equal(await page.locator('#brokerReview').innerText(),'신용 상환 매도 9주 11,300원');await page.waitForTimeout(400);await page.screenshot({path:artifacts+'/broker-terminal.png'});
 // 전략 안건 → 주문창 (모의 체결 없음)
 await page.locator('[data-fund=workspace]').click();await page.locator('#search').fill('067310');await page.locator('[data-search-code="067310"]').click();
 await page.waitForFunction(()=>document.querySelector('#stockPrice').textContent.includes('11,300'));assert(await page.locator('#chartSell').isDisabled(),'cannot sell what is not held');
 await page.locator('[data-fund=portfolio]').click();await page.locator('#evaluateBtn').click();await page.waitForFunction(()=>document.querySelector('#agendaList').textContent.includes('매수 검토'));
 await page.locator('[data-approve]').first().click();await page.waitForFunction(()=>!document.querySelector('#terminalPage').hidden);
 assert.equal(await page.locator('#orderCode').inputValue(),'067310');assert.equal(await page.locator('#orderSide').inputValue(),'BUY');assert(+await page.locator('#orderQty').inputValue()>0,'qty sized from broker cash');
 // 보유 종목의 구조 붕괴 → 매도 안건 → 주문창
 holdings=[...holdings,{code:'067310',name:'하나마이크론',qty:12,avg:11300,price:11300,eval:135600,pnl:0,rate:0}];await page.locator('#brokerRefresh').click();await page.waitForFunction(()=>document.querySelector('#brokerHoldings').textContent.includes('하나마이크론'));
 await page.locator('[data-page=portfolio]').click();await page.locator('[data-fund=portfolio]').click();await page.locator('#evaluateBtn').click();price=9900;await page.locator('#evaluateBtn').click();await page.waitForFunction(()=>document.querySelector('#agendaList').textContent.includes('매도 검토'));
 await page.locator('[data-approve]').first().click();assert.equal(await page.locator('#orderSide').inputValue(),'SELL');assert.equal(await page.locator('#orderQty').inputValue(),'12');
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('partisan.v2.demo')));assert(saved.log.some(x=>x.kind==='주문창 이동'));assert(!saved.log.some(x=>/모의/.test(x.kind)));assert(!JSON.stringify(saved).includes('MOCK-ONLY'));
 await page.locator('[data-fund=workspace]').click();await page.locator('.watch-item[data-code="028050"]').click();await page.waitForTimeout(300);await page.screenshot({path:artifacts+'/broker-chart.png'});
 // 단순화 차트: 지금 단계 하나, 옆으로 굴리면 좌우로 움직이고 저장됨
 await page.locator('#easyBtn').click();assert.equal(await page.locator('#easyGuide .now').count(),1);assert.equal(await page.locator('#easyGuide [data-easy]').count(),5);await page.locator('[data-easy=sell]').click();assert((await page.locator('#easyGuide').innerText()).includes('미루지 않습니다'));
 const pos=()=>page.evaluate(()=>document.querySelector('#chart').dataset.end);const was=+await pos();await page.locator('#chart').hover();await page.mouse.wheel(-300,0);await page.waitForTimeout(100);const moved=+await pos();assert(moved<was,`옆으로 ${was} ${moved}`);await page.keyboard.down('Shift');await page.mouse.wheel(0,200);await page.keyboard.up('Shift');await page.waitForTimeout(100);assert(+await pos()>moved);assert.equal(await page.evaluate(()=>localStorage.getItem('partisan.v2.chart')),'easy');await page.locator('#easyBtn').screenshot({path:artifacts+'/easy-btn.png'});await page.locator('#tvBtn').click();
 // 종목 AI 분석 창: 탭별 분석, 내 관점·보유·뉴스가 함께 전달
 await page.locator('#aiBtn').click();await page.waitForFunction(()=>document.querySelector('#aiOut').textContent.includes('눌림 매수'));assert((await page.locator('#aiNews').innerText()).includes('중동 수주'));
 await page.locator('#aiView').fill('신용 스윙, 돌파만');await page.locator('[data-lens=lens_chart]').click();await page.waitForFunction(()=>document.querySelector('#aiOut').textContent.includes('차트 분석 결과'));
 assert.equal(aiCalls.length,2);assert.equal(aiCalls[0].purpose,'lens_plan');assert(aiCalls[0].facts.뉴스[0].includes('중동 수주'));assert.equal(aiCalls[0].facts.보유.신용수량,9);assert.equal(aiCalls[1].facts.내관점,'신용 스윙, 돌파만');assert(!aiCalls[1].facts.뉴스,'chart lens has no news');assert(aiCalls[0].facts.매매기준.맞는조건.length+aiCalls[0].facts.매매기준.안맞는조건.length===6,'매매 기준 조건표');assert.equal(aiCalls[0].facts.이탈신호['추세 이탈'].조건.length,2);assert(!aiCalls[0].facts.정밀신호);
 await page.locator('[data-lens=lens_plan]').click();await page.waitForTimeout(200);assert.equal(aiCalls.length,2,'cached per tab');await page.screenshot({path:artifacts+'/ai-dialog.png'});await page.locator('#aiDialog [data-close]').click();
 // 정밀 신호: 판단 패널 조건표 → 성적표 계산(작업자) → 패널에 성적 표시
 assert((await page.locator('#decisionBody .guide header b').innerText()).length>1,'매수 안내');await page.locator('#decisionBody .more-say>summary').click();
 assert.equal(await page.locator('#decisionBody .sig').count(),2);assert((await page.locator('#decisionBody [data-rule]').innerText()).includes('200일 밴드 상단'));
 await page.locator('[data-page=lab]').click();await page.locator('#sigReportBtn').click();await page.waitForFunction(()=>document.querySelector('#sigReportBody').textContent.includes('판정'),null,{timeout:60000});
 assert((await page.locator('#sigReportBody').innerText()).includes('추세 이탈'));await page.screenshot({path:artifacts+'/signal-report.png'});
 await page.locator('[data-fund=workspace]').click();await page.waitForFunction(()=>document.querySelector('#decisionBody .sig-stat'));await page.screenshot({path:artifacts+'/signal-panel.png'});
 // 신호 조건 수치 변경 → 패널 조건 문구·성적표 상태·저장 반영
 await page.locator('[data-sig-params]').click();await page.locator('#sigFields input[name=exitVol]').fill('1.4');await page.waitForFunction(()=>document.querySelector('#sigPreview').textContent.includes('→'));await page.screenshot({path:artifacts+'/signal-params.png'});
 await page.locator('#signalForm button.primary').click();await page.waitForFunction(()=>document.querySelector('#decisionBody [data-sig=EXIT]').textContent.includes('1.4배 이상'));
 assert((await page.locator('#decisionBody [data-sig=EXIT]').innerText()).includes('다시 계산 필요'));
 assert.equal((await page.evaluate(()=>JSON.parse(localStorage.getItem('partisan.v2.demo')))).settings.signal.exitVol,1.4);
 await page.locator('[data-sig-params]').click();assert.equal(await page.locator('#sigFields input[name=exitVol]').inputValue(),'1.4');await page.locator('#sigDefaults').click();assert.equal(await page.locator('#sigFields input[name=exitVol]').inputValue(),'1.2');await page.locator('#signalDialog [data-close]').click();
 assert.deepEqual(writes,[],'no order, arm or other write requests');assert.deepEqual(errors,[]);
 console.log('BROKER LINK PASS: holdings join watch list and chart, held chip, sell/buy buttons prefill ticket, strategy agenda goes to ticket, structure-break sell agenda, no paper fills, no order requests');
 }finally{await browser.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1});
