// 주제 회의와 위쪽 비서실 두 사람 — 가상 중계기만 사용. 주문 요청이 없어야 함
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),artifacts=path.join(root,'work','test-output');fs.mkdirSync(artifacts,{recursive:true});
const T=require('../app/topics.js'),D=require('../app/duo.js'),P=require('../app/persona.js');
for(const t of T.LIST)if(!t.brief){assert(t.who.length>=3&&t.who.length<=4&&new Set(t.who).size===t.who.length,t.id);assert(!t.who.includes('lead'));for(const w of t.who)assert(P.WHO[w],w);assert(!t.own===!/보유/.test(t.q||''),t.id);}
assert(T.only('가상 알파','가상 알파')&&T.only('가상알파 어때?','가상 알파')&&!T.only('가상 알파랑 반도체 중에 뭐가 나아','가상 알파'));
{const x={on:true,sign:[],wait:3,mail:[],date:'2026-11-05',left:-1,live:'',scan:'',plans:[],min:600,weekday:true};
 assert.equal(D.chief(x)[0].t,'급한 일은 없습니다. 신호를 기다리는 종목은 3개입니다');assert.match(D.sec(x)[0].t,/장 마감까지 5시간 30분/);assert.match(D.sec({...x,weekday:false})[0].t,/쉽니다/);
 const s={...x,sign:[{kind:'팔기',title:'가',act:''},{kind:'인사',title:'나'}],plans:[{time:'09:00',text:'지난 일정'},{time:'14:00',text:'통화'}],left:2,live:'시장 분석'};assert.deepEqual(D.chief(s).map(o=>[o.t,o.go,o.hot]),[['가, 팔 때를 정해 주세요','sign',true]]);assert.deepEqual(D.sec(s).map(o=>o.t).slice(0,3),['시장 분석 회의 중입니다 · 2명 준비 중','14:00 통화','읽고 정하실 것이 1건 있습니다']);}
// 체결 알림: 체결이 말풍선 맨 앞, 끄면 말하지 않고, 연결 계좌는 보유 수량이 달라진 만큼
{const A=require('../app/accounts.js'),q=(code,qty)=>({code,name:code,qty});assert.deepEqual(A.moves([q('1',40),q('2',5)],[q('1',30),q('3',2)]).map(m=>[m.code,m.sell,m.qty,m.left]),[['1',true,10,30],['2',true,5,0],['3',false,2,2]]);assert.deepEqual(A.moves([q('1',4)],[q('1',4)]),[]);
 assert.deepEqual(D.chief({on:true,sign:[],mail:[],fills:['가 5주 매도 체결']}),[{t:'가 5주 매도 체결',go:'order',hot:true}]);
 const said=[],mem={},V=D.voice({store:{getItem:k=>mem[k]??null,setItem:(k,v)=>mem[k]=v},clock:()=>1,ready:()=>true,blocked:()=>false,speak:async t=>said.push(t),hush(){},changed(){}});V.say('하나','하나');V.set(false);V.say('둘','둘');assert.deepEqual([said,V.recent(),mem[D.VOICE_KEY]],[['하나'],['둘','하나'],'0']);}
(async()=>{const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),posts=[],asks=[],saved=[];
 const web=http.createServer((q,r)=>{const p=path.join(root,new URL(q.url,'http://x').pathname);try{r.setHeader('Content-Type',p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':p.endsWith('.json')?'application/json':p.endsWith('.png')?'image/png':'text/html;charset=utf-8');r.end(fs.readFileSync(p));}catch(_){r.writeHead(404);r.end();}});
 const mock=http.createServer(async(q,r)=>{r.setHeader('Access-Control-Allow-Origin','*');r.setHeader('Access-Control-Allow-Headers','*');if(q.method==='OPTIONS'){r.writeHead(204);return r.end();}let raw='';for await(const c of q)raw+=c;const b=raw?JSON.parse(raw):{},json=(x,s=200)=>{r.writeHead(s,{'Content-Type':'application/json'});r.end(JSON.stringify(x));};posts.push(q.url);
  switch(q.url){case '/health':return json({ok:true,gemini:true});case '/settings/sync':return json({off:true});case '/update/check':return json({state:'latest',version:'t'});case '/rt/subscribe':return json({ok:true});case '/krx/master':return json({items:[['111111','가상 알파','코스피']]});case '/trade/status':return json({available:false});
  case '/staff/list':return json({items:[],notes:[],briefs:saved});case '/staff/duty':return json({duty:{on:false}});case '/staff/add':saved.unshift(b.brief||b.meeting);return json({ok:true});
  case '/ai/ask':asks.push(b);if(b.facts?.직원?.부서장)return json({text:'판단: 중립 | 급하지 않습니다\n주목: 가상 알파 | 수주 | 거래량이 붙음\n기다립니다',model:'fake'});return json({text:'판단: 긍정 | <b>근거</b>가 있습니다\n거래량이 늘었습니다',model:'fake'});default:return json({error:'x'},404);}});
 await Promise.all([web,mock].map(s=>new Promise(r=>s.listen(0,'127.0.0.1',r))));const browser=await chromium.launch();
 try{const page=await browser.newPage({viewport:{width:1500,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.stack));await page.clock.install({time:new Date('2026-11-05T02:00:00Z')});
  await page.addInitScript(u=>{window.__open=[];window.open=u=>{window.__open.push(u);return {};};localStorage.setItem('partisan.v2.bridge',JSON.stringify({url:u,token:'MOCK'}));localStorage.setItem('partisan.v2.real',JSON.stringify({version:2,watch:['111111']}));localStorage.setItem('partisan.v2.askcfg',JSON.stringify({account:false}));sessionStorage.setItem('partisan.house.in','1');for(const k of ['partisan.staff.auto','partisan.patrol.on','partisan.staff.brief','partisan.checkup.auto'])localStorage.setItem(k,'0');},`http://127.0.0.1:${mock.address().port}`);
  const text=(s,t)=>page.waitForFunction(([s,t])=>document.querySelector(s)?.textContent.includes(t),[s,t],{timeout:12000});
  await page.goto(`http://127.0.0.1:${web.address().port}/partisan_investment.html`);await text('#connectionStatus','시세 연결됨');
  // 비서실장 얼굴은 Claude 대화, 정소율 얼굴은 직원 카드
  await page.locator('[data-duo-face=chief]').click();assert.match((await page.evaluate(()=>window.__open))[0],/^https:\/\/claude\.ai\//);await page.locator('[data-duo-face=sec]').click();assert(await page.locator('#staffCard').evaluate(d=>d.open));await page.keyboard.press('Escape');
  // 대표실에서 바로 열면 회의가 보이는 화면으로 감. 직원은 동시에, 본부장은 마지막
  await page.locator('nav [data-page=boss]').click();assert(await page.locator('.boss-desk #staffFeed').isVisible());await page.locator('.boss-desk [data-topic=market]').click();await text('#staffMeeting','급하지 않습니다');assert(await page.locator('#staffMeeting').isVisible());
  assert.deepEqual(asks.slice(0,4).map(a=>a.facts.직원.업무.length>0),[true,true,true,true]);assert.equal(asks.length,5);assert(asks[4].facts.직원.부서장&&asks[4].facts.앞선보고.length===4);assert(asks.every(a=>a.purpose==='staff_dept'));assert.deepEqual(JSON.stringify(asks.map(a=>a.facts)).match(/.{30}([^실]계좌|예수금|잔고).{20}/g),null);
  await page.waitForFunction(()=>!document.querySelector('[data-topic=market]').disabled);assert.equal(await page.locator('#staffMeeting .day-box').count(),5);assert.equal(await page.locator('#staffMeeting .day-text b').count(),0,'답은 글자로만');await text('#staffMeeting','거래량이 붙음');assert.deepEqual([saved[0].kind,saved[0].title,saved[0].private],['topic','시장 분석',false]);await page.screenshot({path:artifacts+'/topics.png'});
  // 보유 점검은 보내기를 켜지 않으면 열지 않음, 찾은 종목이 없으면 새 종목도 열지 않음
  await page.locator('#staffPage [data-topic=own]').click();await text('#toast','보유·잔고 보내기');await page.locator('#staffPage [data-topic=fresh]').click();await text('#toast','아직 찾은 종목이 없습니다');assert.equal(asks.length,5);
  // 직접 적은 질문
  await page.locator('#topicText').fill('반도체가 너무 오른 건 아닌지');await page.locator('#topicForm button').click();await page.waitForFunction(()=>document.querySelector('#staffMeeting h2')?.textContent==='반도체가 너무 오른 건 아닌지'&&!document.querySelector('[data-topic=market]').disabled);assert.equal(asks.length,9);assert(asks[8].facts.대표말.startsWith('반도체가'));
  await page.locator('nav [data-page=boss]').click();await text('#staffFeed','회의를 시작합니다');assert(!posts.some(u=>/order|buy|sell/.test(u)));assert.deepEqual(errors,[]);console.log('TOPICS PASS');
 }finally{await browser.close();web.close();mock.close();mock.closeAllConnections?.();}
})().catch(e=>{console.error(e);process.exit(1);});
