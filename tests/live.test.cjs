// 실시간 체결 · 봉 주기 · 지표 설정 · Claude 대화 — 가상 중계기(이 파일이 띄우는 서버)로만 검증
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),artifacts=path.join(root,'work','test-output');fs.mkdirSync(artifacts,{recursive:true});
const IN=require('../app/indicators.js');
// ── 계산 ──
{
 const v=Array.from({length:50},(_,i)=>i+1),s=IN.sma(v,5);assert.equal(s[3],null);assert.equal(s[4],3);assert.equal(s[49],48);
 const mk=(day,m,c)=>({t:day+String(Math.floor(m/60)).padStart(2,'0')+String(m%60).padStart(2,'0'),o:c,h:c+2,l:c-2,c,v:10});
 const five=[];for(let m=540;m<=930;m+=5)five.push(mk('20261105',m,1000+m));
 assert.equal(IN.baseOf(45),15);assert.equal(IN.baseOf(7),1);assert.equal(IN.baseOf(20),10);assert.equal(IN.baseOf(60),30);assert.equal(IN.baseOf(120),30);
 const g=IN.groupMinutes(five,45);assert.equal(g[0].t,'202611050900');assert.equal(g[1].t,'202611050945');assert.equal(g[0].v,90);assert.equal(g[0].o,1540);assert.equal(g[0].c,1580);assert.equal(g[0].h,1582);
 const end=['20261104','20261105','20261106'].flatMap(d=>[545,550,930].map(m=>mk(d,m,100)));assert.equal(IN.toStart(end,5)[3].t,'202611050900','end-stamped bars move to slot start');
 const start=['20261104','20261105'].flatMap(d=>[540,545].map(m=>mk(d,m,100)));assert.equal(IN.toStart(start,5),start);
 const b=[mk('20261105',540,100)];IN.applyMinute(b,5,'20261105',544,110,3);assert.equal(b.length,1);assert.equal(b[0].h,110);assert.equal(b[0].v,13);IN.applyMinute(b,5,'20261105',545,90,1);assert.equal(b[1].t,'202611050905');
 for(const [t,x] of [['10','10'],['25분','25'],['45분봉','45'],['일봉','D'],['주','W'],['0',null],['391',null],['1.5',null],['abc',null]])assert.equal(IN.parseTf(t),x,t);
 assert.equal(IN.compute(five,IN.make('mesh')).length,24,'mesh 5..120 step 5');
 for(const k of Object.keys(IN.DEFS)){const x=IN.make(k),n=IN.compute([],x).length,l=IN.compute(five,x);assert.equal(l.length,n,k);for(const q of l){assert.equal(q.v.length,five.length,k);assert(q.v.every(y=>y==null||Number.isFinite(y)),k);}}
 const mem={d:{'partisan.v2.indicators':JSON.stringify({ma:false,rsi:true})},getItem(k){return this.d[k]??null;},setItem(k,x){this.d[k]=x;}},c=IN.load(mem);
 assert(c.ind.find(x=>x.k==='rsi').on);assert(!c.ind.find(x=>x.id==='ma5').on,'old choices kept');assert(c.ind.find(x=>x.k==='mesh').on);
 assert.equal(IN.make('ma',{p:[99999],c:['red;x']}).p[0],600);assert.equal(IN.make('ma',{c:['red;x']}).c[0],'#e3b04b');assert.equal(IN.make('nope'),null);
}
console.log('INDICATORS PASS');
(async()=>{
 const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');const {fixtures}=require('./engine.test.cjs');
 const bars=fixtures(701);let day=new Date('2026-11-05T00:00:00Z');for(let i=700;i>=0;i--){while([0,6].includes(day.getUTCDay()))day.setUTCDate(day.getUTCDate()-1);bars[i].t=day.toISOString().slice(0,10).replaceAll('-','');day.setUTCDate(day.getUTCDate()-1);}
 const page0=http.createServer((q,r)=>{const p=path.join(root,new URL(q.url,'http://x').pathname);try{r.setHeader('Content-Type',p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':'text/html;charset=utf-8');r.end(fs.readFileSync(p));}catch(_){r.writeHead(404);r.end();}});
 const subs=[],dailies=[],charts=[],asks=[],stt=[],tts=[],replies=[],odd=[];let streams=[],bookPrice=11300,bookCalls=0,askMode='ok',opened=0;
 const minuteBars=(tf,count)=>{const out=[],n=+tf||1;for(const d of ['20261103','20261104','20261105'])for(let m=540;m<=(d==='20261105'?579:930);m+=n)out.push({t:d+String(Math.floor(m/60)).padStart(2,'0')+String(m%60).padStart(2,'0'),o:11280,h:11310,l:11270,c:11290,v:100});return out.slice(-count);};
 const mock=http.createServer(async(q,r)=>{r.setHeader('Access-Control-Allow-Origin','*');r.setHeader('Access-Control-Allow-Headers','*');if(q.method==='OPTIONS'){r.writeHead(204);return r.end();}
  let raw='';for await(const c of q)raw+=c;const b=raw?JSON.parse(raw):{},json=(x,s=200)=>{r.writeHead(s,{'Content-Type':'application/json'});r.end(JSON.stringify(x));};assert.equal(q.headers['x-bridge-token'],'MOCK');
  switch(q.url){
  case '/settings/sync':return json({off:true});case '/update/check':return json({state:'latest',version:'t'});case '/staff/past':return json({on:true,near:{},crises:[],eras:[],notes:[],stocks:0,hits:0,status:''});case '/health':return json({ok:true,demo:false,ai:true,gemini:true,askStream:true});
  case '/rt/stream':opened++;r.writeHead(200,{'Content-Type':'text/event-stream'});r.write('data: {"type":"status","connected":true,"msg":"가상"}\n\n');streams.push(r);return;
  case '/rt/subscribe':subs.push(b);return json({ok:true,subscribed:b.codes.length});
  case '/krx/master':return json({items:[['111111','가상 알파','코스피'],['222222','가상 베타','코스닥']]});
  case '/krx/daily':dailies.push(b.count);return json({name:'가상 알파',bars,quote:{date:'20261105',time:'094000',price:11300,open:11275,high:11360,low:11235,vol:3000000}});
  case '/broker/list':case '/market/quotes':return json({items:[]});
  case '/krx/chart':charts.push(b);return json({bars:minuteBars(b.tf,b.count)});
  case '/krx/book':bookCalls++;return json({code:b.code,price:bookPrice,open:11275,high:11360,low:11235,vol:3000500,prev:11000,upper:14300,lower:7700,asks:[[bookPrice+10,10]],bids:[[bookPrice,12]],totalAsk:10,totalBid:12});
  case '/trade/status':return json({available:true,env:'live',envName:'실전',acct:'****',acctOk:true,armed:false});
  case '/trade/balance':return json({cash:5e6,orderable:5e6,total:5339000,pnl:9000,holdings:[{code:'111111',name:'가상 알파',type:'현금',qty:30,avg:11000,price:11300,eval:339000,pnl:9000,rate:2.73,credit:false}]});
  case '/trade/orders':return json({items:[]});case '/trade/capacity':return json({cash:{qty:1,amt:1}});case '/news':return json({items:[{title:'가상 뉴스 제목',source:'가상',link:'#',at:1793000000000}]});
  case '/ai/stt':stt.push(b);return json({text:'받아 적은 질문'});case '/ai/tts':tts.push(b);return json({audio:Buffer.alloc(2400).toString('base64'),mime:'audio/L16;rate=24000',rate:24000});
  case '/ai/ask':asks.push(b);if(replies.length){const t=replies.shift();r.writeHead(200,{'Content-Type':'text/event-stream'});for(let i=0;i<t.length;i+=9){r.write('data: '+JSON.stringify({d:t.slice(i,i+9)})+'\n\n');await new Promise(z=>setTimeout(z,10));}return r.end('data: '+JSON.stringify({done:true,text:t,model:'mock'})+'\n\n');}if(askMode==='error'){r.writeHead(200,{'Content-Type':'text/event-stream'});r.write('data: {"d":"중간"}\n\n');return r.end('data: {"error":"Claude API 키가 맞지 않습니다"}\n\n');}
   r.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8'});r.write('data: {"d":"<b>지금"}\n\n');await new Promise(z=>setTimeout(z,500));return r.end('data: {"d":" 자리"}\n\ndata: {"done":true,"text":"<b>지금 자리는 눌림","model":"mock"}\n\n');
  case '/krx/info':return json({flags:[],cap:1e12,vi:{}});case '/krx/flow':case '/krx/trades':return json({items:[]});case '/trade/pnl':return json({pnl:0,cost:0,buy:0,sell:0,rate:0,items:[]});
  case '/market/index':return json({bars:[]});default:odd.push(q.url);return json({error:'x'},404);}
 });
 await Promise.all([page0,mock].map(s=>new Promise(r=>s.listen(0,'127.0.0.1',r))));const browser=await chromium.launch();
 try{
  const page=require('./hall.cjs')(await browser.newPage({viewport:{width:1600,height:1000}}),true),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.clock.install({time:new Date('2026-11-05T00:40:00Z')});await page.addInitScript(()=>localStorage.setItem('partisan.checkup.auto','0'));await page.addInitScript(()=>sessionStorage.setItem('partisan.page','screener'));
  await page.addInitScript(()=>localStorage.setItem('partisan.staff.auto','0'));await page.addInitScript(()=>{   // 가짜 음성 인식·읽기
   window.__said=[];window.__recs=[];window.SpeechRecognition=window.webkitSpeechRecognition=class{start(){window.__recs.push(this);}abort(){this.dead=true;}};
   window.SpeechSynthesisUtterance=class{constructor(t){this.text=t;}};Object.defineProperty(window,'speechSynthesis',{value:{cancel(){},getVoices:()=>[],speak(u){if(u.text.trim())window.__said.push(u.text);if(!window.__hold)setTimeout(()=>u.onend?.(),30);}}});
   window.__talk=t=>{const r=window.__recs.at(-1);r.onresult({results:[[{transcript:t}]]});};});
  await page.addInitScript(u=>{if(!localStorage.getItem('partisan.v2.bridge'))localStorage.setItem('partisan.v2.bridge',JSON.stringify({url:u,token:'MOCK'}));},`http://127.0.0.1:${mock.address().port}`);
  const send=m=>{for(const s of streams)s.write('data: '+JSON.stringify(m)+'\n\n');},tick=(price,x={})=>send({type:'tick',code:'111111',time:'094100',price,open:11275,high:Math.max(11360,price),low:11235,qty:7,vol:3000100,mkt:'1',...x});
  const text=(sel,t)=>page.waitForFunction(([s,t])=>document.querySelector(s)?.textContent.includes(t),[sel,t],{timeout:9000});
  await page.goto(`http://127.0.0.1:${page0.address().port}/partisan_investment.html`);await text('#connectionStatus','시세 연결됨');await page.locator('[data-fund=workspace]').click();await page.locator('.watch-item[data-code="111111"]').click();await text('#stockPrice','11,300');
  // 체결 → 현재가 · 관심 종목 · 연결 표시
  await page.waitForFunction(()=>true);for(let i=0;i<40&&!subs.length;i++)await page.waitForTimeout(100);assert(subs.at(-1).codes.includes('111111'));assert(subs.at(-1).client,'device id sent');
  tick(11420);await text('#stockPrice','11,420');await text('.watch-item[data-code="111111"] [data-live-price]','11,420');await text('#liveStat','실시간 09:41:00');
  tick(99999,{mkt:'2'});await page.waitForTimeout(700);assert((await page.locator('#stockPrice').innerText()).includes('11,420'),'other-market trades ignored');
  // 차트를 확대·이동해 둔 채로 체결이 와도 위치 유지
  await page.locator('#classicBtn').click();const box=await page.locator('#chart').boundingBox();await page.mouse.move(box.x+500,box.y+150);await page.mouse.down();await page.mouse.move(box.x+800,box.y+150,{steps:5});await page.mouse.up();
  const barAt=async()=>{await page.mouse.move(box.x+box.width-90,box.y+170);await page.mouse.move(box.x+box.width-80,box.y+150);return (await page.locator('#chartTooltip').innerText()).slice(0,10);};
  const was=await barAt();assert(was<'2026.11.05','chart scrolled back: '+was);tick(11430);await text('#stockPrice','11,430');await page.waitForTimeout(300);assert.equal(await barAt(),was,'scrolled view kept on tick');
  await page.locator('#latestBtn').click();
  // 지나간 봉을 눌러도 위쪽 현재가는 계속 실시간
  await page.locator('#chart').click({position:{x:300,y:200}});tick(11435);await text('#stockPrice','11,435');await page.locator('#latestBtn').click();
  // 분석 차트에서 봉 주기: 버튼 · 직접 입력
  await page.locator('[data-tf="10"]').click();await page.waitForFunction(()=>document.querySelector('[data-tf="10"]').classList.contains('active')&&!document.querySelector('#chartHint').textContent);assert(charts.some(c=>c.tf==='10'));
  await page.screenshot({path:artifacts+'/live-classic-10m.png'});
  await page.locator('#tfInput').fill('45');await page.locator('#tfInput').press('Enter');await page.waitForFunction(()=>document.querySelector('[data-tf="45"]')?.classList.contains('active')&&!document.querySelector('#chartHint').textContent);assert(charts.some(c=>c.tf==='15'&&c.count===1200),'45분봉은 15분봉으로 만듦');
  // 봉 수 칸: 적은 만큼 과거 봉을 더 청함. 45분봉은 15분봉 세 배, 일봉은 그대로. 범위 밖이면 청하지 않음
  const more=async n=>{await page.locator('#countInput').fill(n);await page.locator('#countInput').press('Enter');await page.waitForFunction(()=>!document.querySelector('#countInput').disabled&&!document.querySelector('#chartHint').textContent);};
  await more('2000');assert(charts.some(c=>c.tf==='15'&&c.count===6000));const before5=charts.length;await more('5');await more('30000');assert.equal(charts.length,before5);
  await page.locator('[data-tf="D"]').click();await more('6000');assert.equal(dailies.at(-1),6000);await page.locator('[data-tf="45"]').click();await page.waitForFunction(()=>!document.querySelector('#chartHint').textContent);
  await page.locator('#chart').hover({position:{x:700,y:150}});assert.match(await page.locator('#chartTooltip').innerText(),/2026\.11\.0\d \d\d:\d\d/);
  await page.locator('#tvBtn').click();await page.waitForFunction(()=>document.querySelectorAll('#tvChart canvas').length>0);assert(await page.locator('[data-tf="45"]').evaluate(e=>e.classList.contains('active')),'period shared by both charts');
  bookPrice=11440;tick(11440);await page.waitForFunction(()=>document.querySelector('.tv-legend').textContent.includes('11,440'));await page.screenshot({path:artifacts+'/live-tv-45m.png'});
  // 종목을 바꿔도 주기 유지
  await page.locator('#search').fill('222222');await page.locator('[data-search-code="222222"]').click();await page.waitForFunction(()=>document.querySelector('.watch-item[data-code="222222"]')?.classList.contains('active'));assert(await page.locator('[data-tf="45"]').evaluate(e=>e.classList.contains('active')));await page.locator('.watch-item[data-code="111111"]').click();
  // 틱봉을 고른 채 종목을 바꾸거나 화면을 다시 열어도 빈 차트로 남지 않음
  await page.locator('#classicBtn').click();const drawn=()=>page.waitForFunction(()=>{const e=document.querySelector('#chart');return document.querySelector('#tickPick').value==='T60'&&!document.querySelector('#chartHint').textContent&&new Set(e.getContext('2d').getImageData(0,e.height>>2,e.width*.8|0,e.height>>1).data.filter((x,i)=>i%400===3)).size>1;},null,{timeout:9000,polling:300}),asked=c=>charts.filter(x=>x.tf==='T60'&&x.code===c).length;
  await page.locator('#tickPick').selectOption('T60');await drawn();await page.locator('.watch-item[data-code="222222"]').click();for(let i=0;i<50&&!asked('222222');i++)await page.waitForTimeout(100);assert(asked('222222'),'틱봉도 새 종목으로 다시 받음');await drawn();await page.screenshot({path:artifacts+'/live-tick.png'});
  await page.locator('.watch-item[data-code="111111"]').click();const seen=asked('111111');await page.reload();await text('#connectionStatus','시세 연결됨');for(let i=0;i<50&&asked('111111')<=seen;i++)await page.waitForTimeout(100);assert(asked('111111')>seen,'다시 열어도 틱봉을 받음');await page.locator('[data-fund=workspace]').click();await drawn();
  await page.locator('[data-tf="D"]').click();await page.locator('#tvBtn').click();
  // 지표: 그물망 기본 표시, 숨기기, 추가 후 기간·색 바꾸기, 저장
  assert((await page.locator('#indBar').innerText()).includes('그물망 5~120(5)'));
  await page.locator('[data-ind-on="mesh"]').click();assert(await page.locator('.ind-chip',{hasText:'그물망'}).evaluate(e=>e.classList.contains('off')));await page.locator('[data-ind-on="mesh"]').click();
  await page.locator('[data-ind-menu]').click();await page.locator('[data-ind-new="ma"]').click();await page.locator('#indPanel [name=p0]').fill('11');await page.locator('#indPanel [name=c0]').fill('#ff00ff');await text('#indBar','이평 11');
  await page.locator('[data-ind-menu]').click();await page.locator('[data-ind-new="rsi"]').click();await text('#indBar','RSI 14·9');await page.locator('[data-ind-edit="mesh"]').click();await page.locator('#indPanel [name=p1]').fill('60');await text('#indBar','그물망 5~60(5)');
  await page.screenshot({path:artifacts+'/live-indicators.png'});await page.locator('#classicBtn').click();await page.waitForTimeout(300);await page.locator('[data-ind-close]').click();await page.screenshot({path:artifacts+'/live-classic-mesh.png'});
  const cfg=await page.evaluate(()=>JSON.parse(localStorage.getItem('partisan.v2.chartind')));assert(cfg.ind.some(x=>x.k==='ma'&&x.p[0]===11&&x.c[0]==='#ff00ff'));
  await page.locator('#tvBtn').click();await page.locator('#hlineBtn').click();const tb=await page.locator('#tvChart').boundingBox();await page.mouse.click(tb.x+300,tb.y+150);await page.locator('[data-ind-style]').click();assert((await page.locator('#indPanel').innerText()).includes('수평선'));await page.locator('[data-line-del]').click();assert(!(await page.locator('#indPanel').innerText()).includes('수평선'));await page.locator('[data-ind-close]').click();
  // Claude 대화: 조각 표시, 글자 그대로(HTML 아님), 이어 묻기에 이전 대화, 오류 표시
  await page.locator('[data-side2=ask]').click();await page.locator('#askInput').fill('지금 자리 어때?');await page.locator('#askInput').press('Enter');await text('#askLog','<b>지금');await text('#askLog','눌림');await page.waitForFunction(()=>document.querySelector('#askStop').hidden);
  assert.equal(asks[0].purpose,'lens_ask');assert.equal(asks[0].question,'지금 자리 어때?');assert.equal(asks[0].facts.보는차트.주기,'일봉');assert.equal(asks[0].facts.보는차트.봉.값.at(-1)[4],11440,'live price reaches Claude');assert(asks[0].facts.보는차트.지표.some(x=>x.startsWith('이평 11')));assert(asks[0].facts.뉴스[0].includes('가상 뉴스'));
  askMode='error';await page.locator('#askInput').fill('그럼 손절은?');await page.locator('#askSend').click();await text('#askLog','키가 맞지 않습니다');assert.deepEqual(asks[1].history.map(x=>x.role),['user','assistant']);await page.screenshot({path:artifacts+'/live-ask.png'});
  // Gemini 가 먼저 쓰이고, 차트 그림이 같이 감
  assert.equal(asks[0].provider,'gemini');assert.equal(asks[0].image.mime,'image/jpeg');const jpg=Buffer.from(asks[0].image.data,'base64');assert.equal(jpg.readUInt16BE(0),0xffd8);fs.writeFileSync(artifacts+'/live-shot.jpg',jpg);
  // 말로 차트 바꾸기 · 되돌리기 · 주문 명령은 무시
  replies.push('30분봉으로 바꾸고 RSI를 넣었어요.\n<<실행>>[{"do":"봉","tf":"30"},{"do":"지표추가","k":"cci","p":[14]},{"do":"지표변경","id":"mesh","on":false},{"do":"선","price":11100},{"do":"주문","side":"BUY","qty":1},{"do":"지표추가","k":"constructor"}]<</실행>>');
  await page.locator('#askInput').fill('30분봉으로 바꾸고 CCI 넣어 줘');await page.locator('#askSend').click();await text('.ask-did','가격선 11,100');assert(!(await page.locator('#askLog').innerText()).includes('실행'));
  assert(await page.locator('[data-tf="30"]').evaluate(e=>e.classList.contains('active')));await text('#indBar','CCI 14');assert(await page.locator('.ind-chip',{hasText:'그물망'}).evaluate(e=>e.classList.contains('off')));await page.screenshot({path:artifacts+'/live-ask-act.png'});
  await page.locator('[data-ask-undo]').click();await page.waitForFunction(()=>document.querySelector('[data-tf="D"]').classList.contains('active')&&!document.querySelector('#indBar').textContent.includes('CCI'));assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('partisan.v2.drawings'))['111111'].h),[]);
  // 음성 대화: 듣기 → 묻기(짧은 답) → 문장마다 읽기 → 다시 듣기
  await page.locator('#voiceBtn').click();await text('#voiceState','듣는 중');replies.push('첫 문장이에요. 두 번째 문장은 11,300원이에요. 끝이에요.');await page.evaluate(()=>window.__talk('지금 어때'));await text('#voiceText','지금 어때');
  await page.waitForFunction(()=>window.__said.join(' ').includes('끝이에요.'));assert.equal(await page.evaluate(()=>window.__said.join(' ')),'첫 문장이에요. 두 번째 문장은 11300원이에요. 끝이에요.');assert.equal(asks.at(-1).fast,true);assert.equal(asks.at(-1).question,'지금 어때');await text('#voiceState','듣는 중');
  // 말하는 도중 끊기, 종목을 바꿔 이어서 묻기
  await page.evaluate(()=>{window.__hold=true;window.__said=[];});replies.push('긴 답이에요. 계속 말해요.');await page.evaluate(()=>window.__talk('길게 말해 줘'));await text('#voiceState','말하는 중');await page.screenshot({path:artifacts+'/live-voice.png'});await page.locator('#voiceCut').click();await text('#voiceState','듣는 중');assert.equal(await page.evaluate(()=>window.__said.length),1);
  await page.evaluate(()=>{window.__hold=false;window.__said=[];});replies.push('가상 베타로 바꿀게요.\n<<실행>>[{"do":"종목","name":"가상베타","ask":"어때?"}]<</실행>>','베타는 괜찮아요. 지켜보세요.');await page.evaluate(()=>window.__talk('가상 베타 어때'));await page.waitForFunction(()=>window.__said.length===3);assert.deepEqual(await page.evaluate(()=>window.__said),['가상 베타로 바꿀게요.','베타는 괜찮아요.','지켜보세요.']);assert.equal(asks.at(-1).facts.코드,'222222');
  // 음성 인식이 막힌 브라우저 → 녹음 받아쓰기로 넘어감 (마이크 없음 → 이유를 알리고 꺼짐)
  await text('#voiceState','듣는 중');await page.evaluate(()=>window.__recs.at(-1).onerror({error:'network'}));await text('#toast','마이크');assert(await page.locator('#voiceBar').isHidden());
  await page.locator('.ask-more summary').click();await page.locator('#askAccount').uncheck();await page.screenshot({path:artifacts+'/live-askset.png'});await page.locator('.ask-more summary').click();await page.locator('.watch-item[data-code="111111"]').click();replies.push('네.');const cnt=asks.length;await page.locator('#askInput').fill('보유 빼고');await page.locator('#askSend').click();for(let i=0;i<50&&asks.length===cnt;i++)await page.waitForTimeout(100);assert.equal(asks.at(-1).facts.계좌,'사용자가 보내지 않음');assert.equal(typeof asks.at(-1).facts.보유,'string');fs.writeFileSync(artifacts+'/live-shot-hidden.jpg',Buffer.from(asks.at(-1).image.data,'base64'));await page.waitForFunction(()=>document.querySelector('#askStop').hidden);
  // 주문 화면: 잔고 평가와 호가에 체결 반영
  await page.locator('[data-side2=decide]').click();await page.locator('#chartBuy').click();await page.waitForFunction(()=>document.querySelector('#bookTable .book-row'));for(let i=0;i<50&&subs.at(-1).book!=='111111';i++)await page.waitForTimeout(100);assert.equal(subs.at(-1).book,'111111');
  tick(11500);await text('#brokerHoldings','11,500');await text('#brokerHoldings','15,000');send({type:'book',code:'111111',time:'094200',asks:[[11510,777]],bids:[[11500,888]],totalAsk:777,totalBid:888});await text('#bookTable','777');
  // 스트림이 끊기면 3초 조회로 이어지고 다시 붙음
  await page.locator('[data-fund=workspace]').click();const n=opened;for(const s of streams)s.end();streams=[];bookPrice=11620;await text('#stockPrice','11,620');for(let i=0;i<60&&opened===n;i++)await page.waitForTimeout(100);assert(opened>n,'reconnects');await text('#liveStat','3초 조회');assert(bookCalls>0);
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(200);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no overflow on phone');await page.screenshot({path:artifacts+'/live-mobile.png'});
  assert(!(await page.evaluate(()=>localStorage.getItem('partisan.v2.ask')||'')).includes('MOCK'));assert.deepEqual(odd,[]);assert.deepEqual(errors,[]);
  console.log('LIVE PASS: ticks update price/list/chart/balance/book, view kept, typed periods on both charts, indicators edited and saved, AI chat with chart image, chart commands and undo, voice talk, polling fallback and reconnect');
 }finally{await browser.close();mock.closeAllConnections();mock.close();page0.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
