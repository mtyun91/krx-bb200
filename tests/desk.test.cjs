// 체결 알림 · 종목 정보 · 실현손익 · 매매 내역 · 가격 알림 — 가상 중계기로만 검증
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),artifacts=path.join(root,'work','test-output');fs.mkdirSync(artifacts,{recursive:true});
const D=require('../app/desk.js');
{const s={},o=(no,filled,avg,x={})=>({no,filled,avg,open:10-filled,...x});
 assert.deepEqual(D.fillDiff(s,[o(1,3,100)],true),[],'first look is silent');
 let r=D.fillDiff(s,[o(1,5,102),o(2,0,0)]);assert.equal(r.length,1);assert.equal(r[0].qty,2);assert.equal(r[0].price,105,'price of the new part only');
 assert.deepEqual(D.fillDiff(s,[o(1,5,102)]),[],'same fill once');assert.deepEqual(D.fillDiff(s,[]),[]);assert.deepEqual(D.fillDiff(s,[o(1,5,102)]),[],'empty reply does not reset');
 r=D.fillDiff(s,[o(3,10,50)]);assert.equal(r[0].qty,10);
 r=D.fillDiff(s,[{no:4,filled:0,open:0,canceled:0,reject:'증거금부족'},{no:5,filled:0,open:0,canceled:0,reject:'정상'},{no:6,filled:0,open:5,reject:'0'}]);assert.deepEqual(r.map(x=>x.o.no),[4]);
 assert.equal(D.cleanAlerts([{id:1,code:'111111',price:5,dir:'up'},{code:'<b>',price:1,dir:'up'},null]).length,1);}
(async()=>{
 const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');const {fixtures}=require('./engine.test.cjs');
 const bars=fixtures(701);let day=new Date('2026-11-05T00:00:00Z');for(let i=700;i>=0;i--){while([0,6].includes(day.getUTCDay()))day.setUTCDate(day.getUTCDate()-1);bars[i].t=day.toISOString().slice(0,10).replaceAll('-','');day.setUTCDate(day.getUTCDate()-1);}
 const web=http.createServer((q,r)=>{const p=path.join(root,new URL(q.url,'http://x').pathname);try{r.setHeader('Content-Type',p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':'text/html;charset=utf-8');r.end(fs.readFileSync(p));}catch(_){r.writeHead(404);r.end();}});
 let streams=[],orders=[{no:7,code:'111111',name:'가상 알파',side:'매도',qty:10,price:11500,filled:0,avg:0,open:10,canceled:0}],hits={},subs=[],hist=[],odd=[],old=false,hold=0;
 const mock=http.createServer(async(q,r)=>{r.setHeader('Access-Control-Allow-Origin','*');r.setHeader('Access-Control-Allow-Headers','*');if(q.method==='OPTIONS'){r.writeHead(204);return r.end();}
  let raw='';for await(const c of q)raw+=c;const b=raw?JSON.parse(raw):{},json=(x,s=200)=>{r.writeHead(s,{'Content-Type':'application/json'});r.end(JSON.stringify(x));};hits[q.url]=(hits[q.url]||0)+1;
  if(old&&/info|flow|trades|pnl|history/.test(q.url))return json({error:'not found'},404);
  switch(q.url){
  case '/settings/sync':return json({off:true});case '/update/check':return json({state:'latest',version:'t'});case '/staff/past':return json({on:true,near:{},crises:[],eras:[],notes:[],stocks:0,hits:0,status:''});case '/market/index':return json({bars:[]});case '/health':return json({ok:true,demo:false});case '/rt/stream':r.writeHead(200,{'Content-Type':'text/event-stream'});r.write('data: {"type":"status","connected":true,"msg":"가상"}\n\n');streams.push(r);return;
  case '/rt/subscribe':subs.push(b);return json({ok:true,subscribed:1});case '/krx/master':return json({items:[['111111','가상 알파','코스피'],['222222','가상 베타','코스닥']]});
  case '/krx/daily':return json({name:'가상 알파',bars,quote:{date:'20261105',time:'094000',price:11300,open:11275,high:11360,low:11235,vol:3000000}});case '/krx/chart':return json({bars:[]});
  case '/market/quotes':return json({items:[]});case '/krx/book':return json({code:b.code,price:11300,prev:11000,upper:14300,lower:7700,asks:[[11310,10]],bids:[[11300,12]],totalAsk:10,totalBid:12});
  case '/krx/info':return json({code:b.code,flags:b.code==='111111'?[{text:'투자경고',level:2},{text:'VI 발동',level:3}]:[],notice:'',sector:'가상<b>업종',cap:1.2345e12,per:12.3,pbr:1.1,high52:15000,low52:8000,foreign:21.5,creditRate:1.2,keepRate:'140%',vi:{up:12400,down:10100}});
  case '/krx/flow':return json({lend:{items:[{date:'20261104',short:3.2,credit:1.25},{date:'20261103',short:null,credit:1.2}],sum:{'신용잔고5일변화%':12.24,'공매도비중5일평균%':3.1}},items:Array.from({length:20},(_,i)=>({date:String(20261105-i%5),foreign:i?1000:-500,inst:200,person:-700,program:10}))});
  case '/krx/trades':return json({power:103.4,items:[{time:'094000',price:11300,qty:5,offer:11300,bid:11290}]});
  case '/trade/status':return json({available:true,env:'live',envName:'실전',acct:'****',acctOk:true,armed:true});
  case '/trade/balance':if(hold)await new Promise(z=>setTimeout(z,hold));return json({cash:5e6,orderable:5e6,total:5339000,pnl:9000,holdings:[{code:'111111',name:'가상 알파',type:'현금',qty:30,avg:11000,price:11300,eval:339000,pnl:9000,rate:2.73,credit:false}]});
  case '/trade/orders':return json({items:orders});case '/trade/capacity':return json({cash:{qty:88,amt:1e6},sell:{qty:30}});case '/news':return json({items:[]});
  case '/trade/pnl':return json({pnl:12000,cost:830,buy:0,sell:275000,rate:4.8,items:[{code:'111111',name:'가상 알파',buyQty:0,sellQty:3,avg:11000,sellPrice:11500,pnl:1500,cost:80,rate:4.5,kind:'현금'}]});
  case '/trade/history':hist.push(b);await new Promise(z=>setTimeout(z,b.from==='20261006'?300:10));return json({items:[{date:'20261104',no:1,code:'222222',name:b.from==='20261006'?'한달':'한주',side:'매수',qty:3,avg:1000,amount:3000}],notes:['내역 없음']});
  default:odd.push(q.url);return json({error:'x'},404);}});
 await Promise.all([web,mock].map(s=>new Promise(r=>s.listen(0,'127.0.0.1',r))));const browser=await chromium.launch();
 try{const ctx=await browser.newContext({viewport:{width:1600,height:1000}}),page=require('./hall.cjs')(await ctx.newPage(),true),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.clock.install({time:new Date('2026-11-05T00:40:00Z')});await page.addInitScript(()=>sessionStorage.setItem('partisan.page','screener'));
  await page.addInitScript(()=>localStorage.setItem('partisan.staff.auto','0'));await page.addInitScript(u=>{if(!localStorage.getItem('partisan.v2.bridge'))localStorage.setItem('partisan.v2.bridge',JSON.stringify({url:u,token:'MOCK'}));},`http://127.0.0.1:${mock.address().port}`);
  const send=m=>{for(const s of streams)s.write('data: '+JSON.stringify(m)+'\n\n');},text=(sel,t)=>page.waitForFunction(([s,t])=>document.querySelector(s)?.textContent.includes(t),[sel,t],{timeout:9000}),url=`http://127.0.0.1:${web.address().port}/partisan_investment.html`;
  await page.goto(url);await text('#connectionStatus','시세 연결됨');await page.locator('[data-fund=workspace]').click();await page.locator('.watch-item[data-code="111111"]').click();
  // 종목 상태 · 정보 · 수급 · 체결
  await text('#stockFlags','투자경고');await text('#stockFlags','VI 발동');await page.locator('[data-side2=info]').click();await text('#infoPane','1.23조');await text('#infoPane','체결강도');
  const info=await page.locator('#infoPane').innerText();assert(info.includes('가상<b>업종'),'escaped');assert(info.includes('5일 합')&&info.includes('+3,500'),info);assert(await page.locator('#infoPane td.down').count()>5);
  send({type:'tick',code:'111111',time:'094105',price:11310,open:11275,high:11360,low:11235,qty:77,vol:3000100,offer:11310,bid:11300,power:110.5,mkt:'1'});await text('#infoPane .tape','09:41:05');await text('#infoPane','110.5');assert(/신용 잔고 5일\s*\+12\.24%/.test(info)&&info.includes('1.25%'),info);await page.screenshot({path:artifacts+'/stock-info.png'});await page.locator('#infoPane').evaluate(e=>{for(let x=e;x;x=x.parentElement)if(x.scrollHeight>x.clientHeight+20&&/auto|scroll/.test(getComputedStyle(x).overflowY)){x.scrollTop=430;break;}});await page.screenshot({path:artifacts+'/stock-lend.png'});
  // 체결 통보 → 바로 계좌 재조회 → 새로 체결된 만큼 알림
  const before=hits['/trade/orders'],pnl=hits['/trade/pnl'];orders=[{...orders[0],filled:3,avg:11510,open:7}];send({type:'fill',code:'111111'});send({type:'order',code:'111111'});send({type:'fill',code:'111111'});
  await text('#toast','체결 · 가상 알파 매도 3주 11,510원 · 남은 주문 7주');await page.waitForTimeout(300);assert.equal(hits['/trade/orders']-before,1,'burst of notices → one refresh');assert.equal(hits['/trade/pnl']-pnl,1);
  // 새로고침 사이에 체결된 것도 알림, 이미 알린 것은 반복하지 않음
  orders=[{...orders[0],filled:10,avg:11517,open:0}];streams=[];await page.reload();await text('#toast','매도 7주 11,520원');
  await page.locator('[data-page=portfolio]').click();assert.equal((await page.locator('#tradeLog').innerText()).match(/체결/g).length>=2,true);
  // 가격 알림
  await page.locator('[data-fund=workspace]').click();await page.locator('.watch-item[data-code="111111"]').click();await page.locator('#alertBtn').click();await page.locator('#alertPrice').fill('11400');await page.locator('#alertForm button[type=submit]').click();await text('#alertList','11,400원 이상');await page.locator('#alertPrice').fill('11100');await page.locator('#alertForm button[type=submit]').click();await page.screenshot({path:artifacts+'/alerts.png'});await page.locator('#alertDialog [data-close]').click();assert.equal(await page.locator('#alertBtn').innerText(),'알림 2');
  for(let i=0;i<50&&!streams.length;i++)await page.waitForTimeout(100);const t=(p,code='111111')=>send({type:'tick',code,time:'094200',price:p,open:11275,high:11420,low:11235,qty:1,vol:3000200,mkt:'1'});
  t(11390);await page.waitForTimeout(200);assert.equal(await page.locator('#alertBtn').innerText(),'알림 2');t(11410);await text('#toast','11,400원 이상 도달');assert.equal(await page.locator('#alertBtn').innerText(),'알림 1','fires once');
  // 다른 종목을 봐도 알림 종목은 구독 유지
  await page.evaluate(()=>localStorage.setItem('x','1'));assert(subs.at(-1).codes.includes('111111'));
  // 주문 화면: 실현손익 · 기간 내역 (늦게 온 앞 조회가 덮지 않음)
  await page.locator('#chartBuy').click();await text('#pnlStats','+12,000원');await text('#histBody','+1,500');await page.locator('[data-hist="30"]').click();await page.locator('[data-hist="7"]').click();await text('#histBody','한주');await page.waitForTimeout(500);assert((await page.locator('#histBody').innerText()).includes('한주'));assert.deepEqual(hist.map(x=>x.from),['20261006','20261029']);await text('#histBody','내역 없음');
  // 주문 확인창에 종목 경고. 조회가 겹쳐도 주문 확인이 막히지 않음
  await page.locator('#orderPrice').fill('11300');await page.locator('#orderQty').fill('1');hold=400;send({type:'fill',code:'111111'});await page.waitForTimeout(550);await page.locator('#brokerReview').click();await page.locator('#brokerConfirm').waitFor({state:'visible'});assert((await page.locator('#brokerConfirmDetails').innerText()).includes('주의: 투자경고 · VI 발동'));await page.screenshot({path:artifacts+'/order-warn.png'});await page.locator('#brokerConfirm [data-close]').click();hold=0;
  await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:artifacts+'/desk-terminal.png',fullPage:true});
  // 중계기가 꺼졌다 켜지면 끊김을 표시하고, 잔고는 남긴 채 스스로 다시 붙음
  const port=mock.address().port;for(const s of streams)s.end();streams=[];await new Promise(z=>{mock.close(z);mock.closeAllConnections();});await page.clock.fastForward(5000);await text('#connectionStatus','연결 끊김');assert((await page.locator('#brokerHoldings').innerText()).includes('가상 알파'),'holdings kept');
  await new Promise(z=>mock.listen(port,'127.0.0.1',z));await page.clock.fastForward(5000);await text('#connectionStatus','시세 연결됨');
  // PC가 꺼진 채 화면을 열어도 켜지면 붙음
  for(const s of streams)s.end();streams=[];await new Promise(z=>{mock.close(z);mock.closeAllConnections();});await page.reload();await text('#connectionStatus','PC 연결 대기');await new Promise(z=>mock.listen(port,'127.0.0.1',z));await page.clock.fastForward(10500);await text('#connectionStatus','시세 연결됨');
  // 예전 중계기: 안내만 나오고 나머지는 동작
  old=true;await page.reload();await text('#connectionStatus','시세 연결됨');await page.locator('[data-fund=workspace]').click();await page.locator('.watch-item[data-code="111111"]').click();await page.locator('[data-side2=info]').click();await text('#infoPane','중계기를 최신으로');
  await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'mobile width');
  assert.deepEqual(odd,[],'no order requests');assert.deepEqual(errors,[]);console.log('DESK PASS');
 }finally{await browser.close();for(const s of streams)s.end();web.close();mock.close();mock.closeAllConnections?.();}
})().catch(e=>{console.error(e);process.exit(1);});
