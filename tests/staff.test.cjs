// 직원 회의 — 가짜 중계기·가짜 AI 답만 사용
const http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');const root=path.resolve(__dirname,'..'),artifacts=path.join(root,'work','test-output');fs.mkdirSync(artifacts,{recursive:true});
const {fixtures}=require('./engine.test.cjs'),S=require('../app/staff.js');
(async()=>{
 assert.deepEqual(S.parse('의견: 찬성 · 확신 3\n지금'),{stance:'찬성',conf:3,text:'지금'});assert.equal(S.parse('**의견: 반대** · 확신: 5\nx').stance,'반대');assert.deepEqual(S.parse('좋아 보입니다'),{stance:'',conf:null,text:'좋아 보입니다'});assert.equal(S.parse('의견: 중립\n확신 5').conf,null);
 const bars=fixtures(701);let day=new Date('2026-11-05T00:00:00Z');for(let i=700;i>=0;i--){while([0,6].includes(day.getUTCDay()))day.setUTCDate(day.getUTCDate()-1);bars[i].t=day.toISOString().slice(0,10).replaceAll('-','');day.setUTCDate(day.getUTCDate()-1);}
 const asks=[],saved=[],odd=[];let failFlow=false,failAll=false,hold=null,last=bars.at(-1);
 const say={staff_chart:'의견: 찬성 · 확신 4\n11,060원 저항을 넘었고 지지는 10,274원입니다.',staff_flow:'의견: 중립 · 확신 2\n외국인 3일 순매수 <img src=x onerror=alert(1)>',staff_risk:'의견: 반대 · 확신 3\n지지까지 9.1% 손실입니다.',staff_lead:'의견: 찬성 · 확신 3\n결론: 눌림을 기다립니다.\nA. 11,060원 매수 · 손절 10,274원\nB. 관망'};
 const web=http.createServer((q,r)=>{const p=path.join(root,new URL(q.url,'http://x').pathname);try{r.setHeader('Content-Type',p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':'text/html;charset=utf-8');r.end(fs.readFileSync(p));}catch(_){r.writeHead(404);r.end();}});
 const mock=http.createServer(async(q,r)=>{r.setHeader('Access-Control-Allow-Origin','*');r.setHeader('Access-Control-Allow-Headers','*');if(q.method==='OPTIONS'){r.writeHead(204);return r.end();}
  let raw='';for await(const x of q)raw+=x;const b=raw?JSON.parse(raw):{},json=(x,s=200)=>{r.writeHead(s,{'Content-Type':'application/json'});r.end(JSON.stringify(x));};
  switch(q.url){
  case '/health':return json({ok:true,demo:false,gemini:true});case '/update/check':return json({state:'latest',version:'t'});case '/rt/stream':return json({},404);case '/rt/subscribe':return json({ok:true,subscribed:1});
  case '/krx/master':return json({items:[['111111','가상 알파','코스피'],['222222','가상 베타','코스닥']]});
  case '/krx/daily':return json({name:'x',bars,quote:{date:last.t,time:'094000',price:last.c,open:last.o,high:last.h,low:last.l,vol:last.v}});
  case '/krx/book':return json({code:b.code,price:0});case '/krx/info':return json({code:b.code,flags:[]});case '/krx/trades':return json({items:[]});
  case '/krx/flow':return json({items:[{date:'20261105',foreign:777,inst:-5,person:1,program:0}]});case '/news':return json({items:[{title:'뉴스제목표시',source:'가상',at:1,link:''}]});
  case '/trade/status':return json({available:false});case '/staff/list':return json({items:saved});case '/staff/add':saved.unshift(b.meeting);return json({ok:true});
  case '/ai/ask':asks.push(b);if(hold)await hold;if(failAll||failFlow&&b.purpose==='staff_flow')return json({error:'무료 한도에 걸렸습니다'},502);return json({text:say[b.purpose],model:'fake'});
  default:odd.push(q.url);return json({error:'x'},404);}});
 await Promise.all([web,mock].map(s=>new Promise(r=>s.listen(0,'127.0.0.1',r))));const browser=await chromium.launch();
 try{const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>{errors.push('dialog');d.dismiss();});await page.clock.install({time:new Date('2026-11-05T00:40:00Z')});
  await page.addInitScript(u=>localStorage.setItem('partisan.v2.bridge',JSON.stringify({url:u,token:'MOCK'})),`http://127.0.0.1:${mock.address().port}`);
  const text=(s,t)=>page.waitForFunction(([s,t])=>document.querySelector(s)?.textContent.includes(t),[s,t],{timeout:12000});
  await page.goto(`http://127.0.0.1:${web.address().port}/partisan_investment.html`);await text('#connectionStatus','시세 연결됨');await page.locator('[data-page=workspace]').click();await page.locator('#search').fill('111111');await page.locator('[data-search-code="111111"]').click();await text('#stockPrice','11,300');
  await page.locator('#staffMeetBtn').click();assert.equal(await page.locator('.staff-card').count(),5);assert.equal(await page.locator('#staffStock').inputValue(),'111111');assert.equal(asks.length,0,'누르기 전에는 AI를 부르지 않음');
  let open;hold=new Promise(r=>open=r);await page.locator('#staffRun').click();await page.waitForFunction(()=>document.querySelectorAll('.staff-card.busy').length===2);await page.screenshot({path:artifacts+'/staff-busy.png'});hold=null;open();
  await text('#staffUsed','오늘 1 / 10회');assert.equal(await page.locator('.say').count(),5);assert((await page.locator('.say').first().innerText()).includes('눌림을 기다립니다'));assert.equal(await page.locator('.say img').count(),0,'AI 글은 글자로만');
  // 맡은 자료만 전달 · 위험과 팀장은 앞선 의견을 봄
  const by=k=>asks.find(a=>a.purpose==='staff_'+k).facts;assert.equal(asks.length,4);assert(!by('chart').뉴스&&!by('chart').투자자순매수);assert(!by('flow').최근30봉&&JSON.stringify(by('flow')).includes('777'));assert.equal(by('risk').앞선의견.length,3);assert.equal(by('lead').직원의견.length,4);assert(JSON.stringify(by('lead')).includes('지지까지 9.1%'));
  assert.equal(saved.length,1);assert.equal(saved[0].price,11300);assert.deepEqual(saved[0].items.map(o=>o.stance),['찬성','찬성','중립','반대','찬성']);assert(!('busy'in saved[0]));await page.screenshot({path:artifacts+'/staff.png'});
  // 한 명이 실패해도 진행하고 의견 없음으로 남김
  failFlow=true;await page.locator('#staffRun').click();await text('#staffUsed','오늘 2 / 10회');assert.equal(saved[0].items.find(o=>o.who==='flow').stance,'');assert(await page.locator('.say .error').count()===1);failFlow=false;
  // 모두 실패하면 기록하지 않음
  failAll=true;const n=asks.length;await page.locator('#staffRun').click();await text('#toast','무료 한도');assert.equal(saved.length,2);assert.equal(asks.length,n+2,'두 명이 막히면 더 부르지 않음');failAll=false;
  // 중단하면 남은 직원을 부르지 않음
  hold=new Promise(r=>open=r);const k=asks.length;await page.locator('#staffRun').click();await page.waitForFunction(()=>document.querySelectorAll('.staff-card.busy').length===2);await page.locator('#staffStop').click();hold=null;open();await text('#staffUsed','오늘 3 / 10회');assert.equal(asks.length,k+2);assert.equal(saved[0].stopped,true);
  // 하루 한도 · 이름 · 다시 열어도 기록 유지
  while(saved.length<5)saved.push({...saved[2],id:'x'+saved.length});await page.locator('#staffLimit').selectOption('5');await page.locator('#staffNames').click();await page.locator('#staffNameFields [name=lead]').fill('김<b>팀장');await page.locator('#staffForm button.primary').click();
  await page.reload();await text('#connectionStatus','시세 연결됨');await page.locator('[data-page=staff]').click();await text('#staffUsed','오늘 5 / 5회');assert(await page.locator('#staffRun').isDisabled());assert((await page.locator('#staffTeam').innerText()).includes('김<b>팀장'));
  await page.locator('.meet-row').nth(2).click();assert((await page.locator('#staffMeeting').innerText()).includes('지지까지 9.1%'));
  await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'mobile width');await page.screenshot({path:artifacts+'/staff-mobile.png'});
  assert.deepEqual(odd,[],'주문 등 다른 요청 없음');assert.deepEqual(errors,[]);console.log('STAFF PASS');
 }finally{await browser.close();web.close();mock.close();mock.closeAllConnections?.();}
})().catch(e=>{console.error(e);process.exit(1);});
