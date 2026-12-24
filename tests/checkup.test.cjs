// 버전 점검 — 가상 기록과 가상 AI 답으로만 검증. 새 버전마다 스스로 한 번, 승인한 것만 노션으로
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),artifacts=path.join(root,'work','test-output');fs.mkdirSync(artifacts,{recursive:true});
const C=require('../app/checkup.js'),quiet={bridge:'',signal:'',notion:'',ai:''},go=(use={},o={})=>C.check({use:{...C.blank(),...use},gaps:[],lost:[],state:quiet,...o}),ids=r=>r.map(x=>x.id);
assert.deepEqual(go(),[]);
assert.equal(C.plain('계좌 1234-56-7890 잔고 1,234,500원 http://x.y/z?k=1 실패'),'계좌 # 잔고 #원 실패','숫자와 주소는 남기지 않음');
assert.deepEqual([C.area('/krx/daily'),C.area('/trade/balance'),C.area('/health')],['시세','계좌·주문 조회','']);
assert.deepEqual(ids(go({err:{'가 없음':3}})),['err:가 없음']);
assert.deepEqual(ids(go({call:{시세:{n:100,bad:2,ms:100}}})),[],'가끔 실패는 넘어감');assert.deepEqual(ids(go({call:{시세:{n:40,bad:3,ms:40*4000},AI:{n:40,bad:0,ms:40*9000}}})),['bad:시세','slow:시세'],'AI가 오래 걸리는 것은 느림으로 치지 않음');
assert.deepEqual(ids(go({walk:{sec:600,jump:3,back:5,stuck:1}},{lost:['2-1']})),['jump','back','stuck','lost']);
assert.deepEqual(ids(go({},{gaps:[{단계:'정하기',내용:'가',건수:'3건 중 1건',추가할일:'나'}],state:{...quiet,signal:'x'}})),['signal','gap:가']);
{const r=C.read('인사말\n보완: 표 정리 | 표가 길다 | 작음\n- 순서: 회의 순서 | 까닭\n발전: 가 나 다 | 까닭 | 큼\n발전: 전에 낸 것 | 까닭 | 큼\n발전: 둘째 것 | 까\n발전: 넷째 것 | 까닭임 | 아주큼',['전에 낸 것']);assert.deepEqual(r.map(x=>[x.kind,x.title,x.size]),[['fix','표 정리','작음'],['flow','회의 순서','보통'],['grow','가 나 다','큼'],['grow','넷째 것','보통']]);}
{const plan={SEATS:[{id:'a',no:'2-5',floor:2},{id:'b',no:'2-6',floor:2},{id:'c',no:'2-7',floor:2,off:true}],PLACES:[{id:'p',no:'3-1',floor:3}],journey:(f,t)=>t.id==='p'?null:[1]};assert.deepEqual(C.lost(plan),['3-1']);}
(async()=>{const {chromium}=require('playwright'),posts=[];let notion=false,ai=true;
 const web=http.createServer((q,r)=>{const p=path.join(root,new URL(q.url,'http://x').pathname);try{r.setHeader('Content-Type',p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':p.endsWith('.json')?'application/json':p.endsWith('.webp')?'image/webp':'text/html;charset=utf-8');r.end(fs.readFileSync(p));}catch(_){r.writeHead(404);r.end();}});
 const V=JSON.parse(fs.readFileSync(path.join(root,'version.json'))).version;
 const mock=http.createServer(async(q,r)=>{r.setHeader('Access-Control-Allow-Origin','*');r.setHeader('Access-Control-Allow-Headers','*');if(q.method==='OPTIONS'){r.writeHead(204);return r.end();}let raw='';for await(const c of q)raw+=c;const b=raw?JSON.parse(raw):{},json=(x,s=200)=>{r.writeHead(s,{'Content-Type':'application/json'});r.end(JSON.stringify(x));};posts.push([q.url,b]);
  switch(q.url){case '/health':return json({ok:true,gemini:ai});case '/settings/sync':return json({off:true});case '/update/check':return json({state:'latest',version:V});case '/update/back':return json(b.rev?{state:'updated',version:'2.831',restart:false}:{held:false,items:[{rev:'a'.repeat(40),version:'2.832',day:'20261224',title:'가상 <b>변경</b>',stay:true},{rev:'b'.repeat(40),version:'2.831',day:'20261224',title:'둘째 변경',stay:false}]});case '/update/log':return json({log:[{version:V,title:'가상 <b>업데이트</b>',lines:['가상 변경 하나']}]});
  case '/update/propose':return notion?json({ok:true}):json({error:'노션이 연결되지 않았습니다'},502);case '/rt/subscribe':return json({ok:true});case '/krx/master':return json({items:[['111111','가상 알파','코스피']]});case '/trade/status':return json({available:false});case '/broker/list':return json({items:[]});case '/backup/run':return json({dir:'C:/가상/KRX_백업',files:[{file:'partisan-20261224-101500.json',kb:84},{file:'partisan-20261224.json',kb:80}],saved:null,error:''});
  case '/staff/list':case '/staff/settle':return json({items:[],notes:[],briefs:[],graded:0});case '/staff/duty':return json({on:false,phase:''});case '/market/index':case '/news/top':return json({items:[]});
  case '/ai/ask':return b.purpose==='staff_check'?json({text:'보완: 가상 <i>표</i> 줄이기 | 표가 길어 끝이 안 보임 | 작음\n발전: 가상 알림 넓히기 | 놓치는 자리가 줄어듦 | 큼',model:'gemini-3.8-flash'}):json({error:'x'},500);default:return json({error:'x'},404);}});
 await Promise.all([web,mock].map(s=>new Promise(r=>s.listen(0,'127.0.0.1',r))));const browser=await chromium.launch();
 try{const page=require('./hall.cjs')(await browser.newPage({viewport:{width:1500,height:1100}})),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.clock.install({time:new Date('2026-11-05T09:00:00Z')});
  await page.addInitScript(u=>{localStorage.setItem('partisan.v2.bridge',JSON.stringify({url:u,token:'MOCK'}));for(const k of ['partisan.staff.auto','partisan.patrol.on','partisan.staff.brief'])localStorage.setItem(k,'0');if(!localStorage.getItem('partisan.checkup.use'))localStorage.setItem('partisan.checkup.use',JSON.stringify({'1.0':{err:{'가상 오류':4},call:{시세:{n:50,bad:9,ms:9}},walk:{sec:0,jump:0,back:0,stuck:0}}}));},`http://127.0.0.1:${mock.address().port}`);
  const text=(s,t)=>page.waitForFunction(([s,t])=>document.querySelector(s)?.textContent.includes(t),[s,t],{timeout:12000}),asked=()=>posts.filter(([u,b])=>u==='/ai/ask'&&b.purpose==='staff_check'),said=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('partisan.staff.feed')||'[]').filter(f=>f.who==='tester'));
  await page.goto(`http://127.0.0.1:${web.address().port}/partisan_investment.html`);await text('#connectionStatus','시세 연결됨');assert.equal(asked().length,0);
  // 아무것도 누르지 않아도 점검하고 보고
  for(let i=0;i<40&&!asked().length;i++){await page.clock.runFor(2000);await page.waitForTimeout(50);}assert.equal(asked().length,1);await page.clock.runFor(1000);
  {const f=asked()[0][1].facts;assert.equal(f.바뀐것[0].제목,'가상 <b>업데이트</b>');assert(JSON.stringify(f.찾은문제).includes('가상 오류'));assert(!/계좌번호|예수금|보유/.test(JSON.stringify([f.바뀐것,f.찾은문제])));}
  for(let i=0;i<20&&!(await said()).length;i++)await page.waitForTimeout(100);{const s=await said();assert.equal(s.length,1);assert(/버전을 점검했습니다/.test(s[0].text)&&/제안 2가지/.test(s[0].text),s[0].text);}
  await page.locator('#brandBtn').click();await page.locator('[data-hall=sign]').click();await text('#hallSign','IT부 제안');await page.locator('#hallSign [data-hall-do=it]').click();await text('#checkBody','시세 요청이 자주 실패함');await text('#checkBody','화면 오류 4번');assert.equal(await page.locator('#checkBody b b,#checkBody i').count(),0,'받은 글은 글자로만');
  await page.waitForFunction(()=>document.querySelector('#backupPick'));assert.deepEqual(await page.locator('#backupPick option').allTextContents(),['2026.12.24 (되돌리기 전) · 84KB','2026.12.24 · 80KB']);assert.match(await page.textContent('#backupStat'),/^최근 2026\.12\.24 · 2개$/);
  assert.equal(await page.locator('.check-table tbody tr').count(),2);await page.locator('#itPage').screenshot({path:artifacts+'/checkup.png'});
  // 노션이 끊겨 있으면 승인은 남기고 다시 보낼 수 있음
  await page.locator('[data-item-do=승인]').first().click();await text('#toast','노션에 올리지 못했습니다');await text('.check-table','노션에 보내기 전');notion=true;await page.locator('[data-item-do=승인]').first().click();await text('#toast','제안함에 올렸습니다');await page.locator('[data-item-do=보류]').click();await text('.check-table','보류');
  assert.deepEqual(posts.filter(x=>x[0]==='/update/propose').map(x=>x[1].title),['가상 <i>표</i> 줄이기','가상 <i>표</i> 줄이기'],'보류는 보내지 않음');
  // 같은 버전에서는 다시 묻지 않음. 하루 뒤 계산만 한 번 더
  await page.reload();await text('#connectionStatus','시세 연결됨');for(let i=0;i<20;i++)await page.clock.runFor(2000);assert.equal(asked().length,1);await page.clock.fastForward(21*36e5);for(let i=0;i<10;i++){await page.clock.runFor(2000);await page.waitForTimeout(30);}
  assert.equal(await page.evaluate(v=>JSON.parse(localStorage.getItem('partisan.checkup'))[v].again,V),true);assert.equal(asked().length,1);
  await page.locator('[data-page=it]').click();await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'휴대폰 폭');await page.locator('#itPage').screenshot({path:artifacts+'/checkup-phone.png'});
  // 지난 버전으로 되돌리기: 묻고, 기록을 백업한 뒤 고른 버전만 보냄
  assert.deepEqual(await page.locator('#verPick option').allTextContents(),['2.832 · 2026.12.24 · 가상 <b>변경</b>','2.831 · 2026.12.24 · 둘째 변경']);await text('#verBody','2.831 버전은 다음에 켤 때 최신으로');
  const sent=()=>posts.filter(([u,b])=>u==='/update/back'&&b.rev).map(x=>x[1].rev);await page.locator('#verPick').selectOption({index:1});page.once('dialog',d=>d.dismiss());await page.locator('#verBack').click();assert.deepEqual(sent(),[]);
  page.once('dialog',d=>d.accept());await Promise.all([page.waitForEvent('load'),page.locator('#verBack').click()]);assert.deepEqual(sent(),['b'.repeat(40)]);{const p=posts.map(x=>x[0]+(x[1].do||x[1].rev||''));assert(p.lastIndexOf('/backup/runnow')<p.indexOf('/update/back'+'b'.repeat(40))&&p.includes('/backup/runnow'));}
  assert(!posts.some(([u])=>/^\/trade\/(order|modify|cancel|arm)/.test(u)));assert.deepEqual(errors,[]);
 }finally{await browser.close();web.close();mock.close();}
 console.log('checkup: 버전 점검 통과');
})().catch(e=>{console.error(e);process.exit(1);});
