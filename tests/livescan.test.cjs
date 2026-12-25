// 관심 종목 아래 실시간 조건검색 — 가짜 중계기만 사용
const http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');const root=path.resolve(__dirname,'..'),artifacts=path.join(root,'work','test-output');fs.mkdirSync(artifacts,{recursive:true});
const {fixtures}=require('./engine.test.cjs'),E=require('../app/engine.js'),L=require('../app/livescan.js');
// 6/7이 될 종목을 말없이 놓치던 길. 화면 없이 훑기만 돌려 봄
async function leaks(){const S=require('../app/screener.js'),R=require('../app/rule.js'),D=require('../app/days.js'),real=Date.now,was=R.ready,box={};let T=0;Date.now=()=>T;const had=globalThis.localStorage;Object.defineProperty(globalThis,'localStorage',{configurable:true,writable:true,value:{getItem:k=>box[k]??null,setItem:(k,v)=>{box[k]=String(v);}}});
 const at=s=>{T=Date.parse(s+':00+09:00');},now=()=>{const s=new Date(T+324e5).toISOString();return {day:s.slice(0,10).replace(/-/g,''),text:s.slice(0,19).replace('T',' '),min:+s.slice(11,13)*60+ +s.slice(14,16)};};
 const days=['20261221'];while(days.length<720)days.unshift(D.open(D.shift(days[0],-1),-1));const wave=days.map((t,i)=>{const c=10000+Math.round(300*Math.sin(i/7));return {t,o:c-10,h:c+40,l:c-40,c,v:1e6};}),items=n=>Array.from({length:n},(_,i)=>({code:String(200000+i*10),name:'가'+i,market:'코스피'}));
 const make=(n,o={})=>{const list=items(n);return new L.LiveScan({E,S,items:()=>list,settings:()=>E.DEFAULTS,mode:()=>'real',open:()=>false,now,ready:()=>true,changed(){},on:true,request:async(p,q)=>({bars:wave.slice(-q.count).map(b=>({...b})),quote:{}}),...o});};
 try{
  at('2026-12-22T08:30');{const asked=[],s=make(1,{request:async(p,q)=>{asked.push(q.count);return {bars:wave.slice(-(q.count-1)).map(b=>({...b})),quote:{}};}});let part;s.h.extra=(i,b,k,p)=>{part=!!p;};await s.step();assert(asked.length>1||part,'한 봉이 빠져 499봉이 오면 더 받거나 덜 받은 것으로 적음 '+asked);}
  at('2026-12-21T16:00');{const low=wave.map((x,i)=>i<719?x:{...x,o:9550,c:9500,l:9400}),far={request:async(p,q)=>({bars:low.slice(-q.count).map(b=>({...b})),quote:{}})};R.ready=()=>({met:5,n:6,left:8,conds:[]});const s=make(1,far);await s.step();s.pool={};assert(s.edge.has('200000'),'하나만 모자라고 선까지 8% 남은 종목은 이튿날 장중에 봄');R.ready=()=>({met:4,n:6,left:8,conds:[]});s.save();const z=make(1,far);z.load();assert(z.edge.has('200000'),'새로고침해도 볼 종목이 남음');z.checked={};z.done.clear();z.pool={};await z.step();assert(!z.edge.has('200000'),'둘이 모자라면 뺌');R.ready=was;}
  at('2026-12-22T10:00');{const list=items(200),s=make(200,{open:()=>true,watch:()=>list.slice(0,60).map(x=>x.code)});s.map=new Map(list.map(x=>[x.code,x]));for(const x of list)s.done.add(x.code);for(const x of list.slice(100,130))s.edge.add(x.code);let rest=0;for(let n=0;n<240;n++){T+=400;const x=s.pick(list);if(x){rest+=s.edge.has(x.code);s.checked[x.code]=T;}}assert(rest>=30,'가까운 종목이 60개여도 나머지를 봄 '+rest);}
  at('2026-12-21T16:00');{for(const k in box)delete box[k];let set={...E.DEFAULTS};const s=make(20,{settings:()=>set});for(let n=0;n<60;n++){await s.step();T+=300;}assert.equal(s.done.size,20);set={...set,capital:set.capital+1};await s.step();assert.equal(s.done.size,20,'판정과 상관없는 설정을 바꿔도 이어서 봄');set={...set,rule:{...(set.rule||{}),vol:2}};await s.step();assert.equal(s.done.size,1,'매매 기준을 바꾸면 처음부터');}
  {for(const k in box)delete box[k];const s=make(1,{request:async()=>{throw Error('x');}});for(let n=0;n<6;n++){await s.step();T+=5000;}assert(/못 받음 1/.test(s.status()),'두 번 넘게 받지 못한 종목 수를 보여 줌 '+s.status());}
 }finally{Date.now=real;R.ready=was;if(had===undefined)delete globalThis.localStorage;else globalThis.localStorage=had;}}
(async()=>{
 assert.equal(L.session('20261105',600),'20261105');assert.equal(L.session('20261106',940),'20261109');assert.equal(L.session('20261107',600),'20261109');
 for(const [d,m,to] of [['20261224',940,'20261228'],['20261225',600,'20261228'],['20261230',940,'20270104'],['20270208',600,'20270210']])assert.equal(L.session(d,m),to,'휴장일은 다음 거래일로');
 await leaks();
 const bars=fixtures(701);let day=new Date('2026-11-05T00:00:00Z');for(let i=700;i>=0;i--){while([0,6].includes(day.getUTCDay()))day.setUTCDate(day.getUTCDate()-1);bars[i].t=day.toISOString().slice(0,10).replaceAll('-','');day.setUTCDate(day.getUTCDate()-1);}
 const hitBar=bars.at(-1),past=bars.slice(0,-1),sig=c=>{const b=E.indicators([...past,{...hitBar,o:c*.998,h:c*1.001,l:c*.997,c}]);return E.analyze(b,700,E.DEFAULTS).signal;};
 let c=hitBar.c;while(sig(c))c-=20;const low=c-10,calm={...hitBar,o:low-15,h:low+10,l:low-25,c:low};   // 조건 바로 아래
 const g=L.gap(E,[...past,calm],E.DEFAULTS,'20261105');assert(g!=null&&g<=3,'near '+g);
 const flat=bars.map(b=>({...b,v:10}));assert.equal(L.gap(E,flat,E.DEFAULTS,'20261105'),null,'거래대금이 모자라면 오늘 안에 불가능');
 const today={111111:hitBar,222222:calm},hits={},subs=[],odd=[];let streams=[],fail=true;
 const web=http.createServer((q,r)=>{const p=path.join(root,new URL(q.url,'http://x').pathname);try{r.setHeader('Content-Type',p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':'text/html;charset=utf-8');r.end(fs.readFileSync(p));}catch(_){r.writeHead(404);r.end();}});
 const mock=http.createServer(async(q,r)=>{r.setHeader('Access-Control-Allow-Origin','*');r.setHeader('Access-Control-Allow-Headers','*');if(q.method==='OPTIONS'){r.writeHead(204);return r.end();}
  let raw='';for await(const x of q)raw+=x;const b=raw?JSON.parse(raw):{},json=(x,s=200)=>{r.writeHead(s,{'Content-Type':'application/json'});r.end(JSON.stringify(x));};
  switch(q.url){
  case '/staff/past':return json({on:true,near:{},crises:[],eras:[],notes:[],stocks:0,hits:0,status:''});case '/health':return json({ok:true,demo:false});case '/settings/sync':return json({off:true});case '/update/check':return json({state:'latest',version:'t'});
  case '/rt/stream':r.writeHead(200,{'Content-Type':'text/event-stream'});r.write('data: {"type":"status","connected":true}\n\n');streams.push(r);return;
  case '/rt/subscribe':subs.push(b);return json({ok:true,subscribed:1});
  case '/krx/master':return json({items:[['111111','포착 종목','코스피'],['222222','근접<b>종목','코스닥'],['555555','오류 종목','코스피'],['444444','상장지수','ETF'],...Array.from({length:12},(_,i)=>[String(700001+i),'거래 없는 '+i,'코스피'])]});
  case '/krx/daily':hits[b.code]=(hits[b.code]||0)+1;assert([500,720,3000].includes(b.count));if(b.code==='555555')return json({error:'x'},502);return json({name:'x',bars:today[b.code]?[...past,today[b.code]]:flat,quote:{date:'20261105',time:'094000',...(x=>({price:x.c,open:x.o,high:x.h,low:x.l,vol:x.v}))(today[b.code]||flat.at(-1))}});
  case '/krx/book':return json({code:b.code,price:0});case '/krx/info':return json({code:b.code,flags:[]});case '/broker/list':case '/market/quotes':return json({items:[]});case '/krx/flow':case '/krx/trades':case '/news':return json({items:[]});
  case '/trade/status':return json({available:false});case '/market/index':return json({bars:[]});case '/krx/chart':return json({bars:[]});default:odd.push(q.url);return json({error:'x'},404);}});
 await Promise.all([web,mock].map(s=>new Promise(r=>s.listen(0,'127.0.0.1',r))));const browser=await chromium.launch();
 try{const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.clock.install({time:new Date('2026-11-05T00:40:00Z')});await page.addInitScript(()=>localStorage.setItem('partisan.checkup.auto','0'));await page.addInitScript(()=>sessionStorage.setItem('partisan.page','screener'));
  await page.addInitScript(()=>localStorage.setItem('partisan.staff.auto','0'));await page.addInitScript(u=>localStorage.setItem('partisan.v2.bridge',JSON.stringify({url:u,token:'MOCK'})),`http://127.0.0.1:${mock.address().port}`);
  const text=(s,t)=>page.waitForFunction(([s,t])=>document.querySelector(s)?.textContent.includes(t),[s,t],{timeout:12000}),url=`http://127.0.0.1:${web.address().port}/partisan_investment.html`;
  await page.goto(url);await text('#connectionStatus','시세 연결됨');await page.locator('[data-fund=workspace]').click();assert.equal(await page.locator('.watch-panel h2').first().innerText(),'관심 종목');
  await text('#liveScanStat','감시 2종목');await text('#scanCount','1종목');await text('#liveScanList','포착 종목');assert(!hits['444444'],'ETF 제외');assert(hits['700001']<=2,'살핌 한 번, 화면에 떴으면 차트로 한 번');assert(hits['555555']>=1);
  {const S=require('../app/shadow.js'),B=require('../app/buycard.js'),R=require('../app/rule.js'),f=E.indicators([...past,calm]),i=f.length-1,want=S.step(f,i-1)==='prep'&&!!B.near(f[i],f[i-1],R.crossAt(f,i-1));assert(want,'시험 자료가 준비 종목이고 선 1.5% 안');await page.waitForFunction(()=>JSON.parse(localStorage.getItem('partisan.near')||'{}').rows?.['222222']?.prep===true,null,{timeout:12000});assert(!JSON.parse(await page.evaluate(()=>localStorage.getItem('partisan.near'))).rows['111111'],'이미 넘은 종목은 뺌');await text('#toast','돌파 임박');}
  assert(!(await page.locator('#liveScanList').innerText()).includes('근접'),'아직 넘지 않은 종목은 목록에 없음');assert((await page.locator('#liveScanList').innerText()).includes('돌파 7/7'));
  // 차트 네 개: 칸마다 종목과 봉을 고르고, 고르지 않은 칸은 보는 종목. 뜬 종목은 일봉을 미리 받음
  await page.locator('#quadBtn').click();assert.equal(await page.locator('.quad-pane').count(),4);assert(!await page.locator('#chart').isVisible());await page.locator('[data-quad="1"] [data-quad-find]').fill('근접');await page.locator('[data-quad="1"] [data-quad-code="222222"]').click();await page.locator('[data-quad="1"] select').selectOption('W');
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('partisan.quad')).panes[1]),{code:'222222',tf:'W'});await page.waitForFunction(()=>document.querySelector('[data-quad="1"] .empty-note').hidden);await page.locator('[data-quad="1"] [data-quad-follow]').click();assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('partisan.quad')).panes[1].code),'');await page.locator('#quadBtn').click();assert(await page.locator('#chart').isVisible());
  // 가까운 종목은 체결 스트림으로 → 조건에 닿는 순간 포착
  await page.waitForFunction(()=>true);for(let i=0;i<40&&!subs.at(-1)?.codes.includes('222222');i++)await page.waitForTimeout(100);assert(subs.at(-1).codes.includes('222222')&&subs.at(-1).codes.includes('111111'));
  today['222222']=hitBar;for(const s of streams)s.write('data: '+JSON.stringify({type:'tick',code:'222222',time:'094010',price:hitBar.c,open:hitBar.o,high:hitBar.h,low:hitBar.l,qty:1,vol:hitBar.v,mkt:'1'})+'\n\n');
  await text('#scanCount','2종목');await text('#liveScanList','09:40');assert((await page.locator('#liveScanList').innerText()).includes('근접<b>종목'),'글자 그대로');
  // 눌러 보기만 하면 관심 종목에 넣지 않고, ＋ 를 누르면 넣음
  await page.locator('[data-scan-code="111111"]').click();await text('#stockName','포착 종목');assert.equal(await page.locator('.watch-item').count(),0);
  await page.locator('.scan-add[data-screen-watch="222222"]').click();assert.equal(await page.locator('.watch-item').count(),1);assert(await page.locator('.scan-add[data-screen-watch="222222"]').isDisabled());
  await page.screenshot({path:artifacts+'/livescan.png'});
  await page.locator('#marketScanBtn').click();assert.equal(await page.locator('#screenRows tr').count(),2);assert(!await page.locator('#readyBox').isVisible()&&!await page.locator('#othersBox').isVisible(),'돌파 6/7 목록만');await page.locator('[data-screen-view=more]').click();assert(await page.locator('#othersBox').isVisible()&&!await page.locator('#screenRows').isVisible());await page.locator('[data-ready-tab=over]').click();{const t=await page.locator('#overBox').innerText();assert(t.includes('밴드 상단을 넘었고')&&t.includes('많이 걸린 조건')&&t.includes('거래대금'),t);}await page.locator('[data-screen-view=live]').click();assert((await page.locator('#screenStatus').innerText()).includes('실시간 · 감시'));await page.screenshot({path:artifacts+'/livescan-page.png'});await page.locator('[data-fund=workspace]').click();
  // 조건에서 벗어나면 빠짐 · 빠른 재확인 · 새로고침해도 준비를 처음부터 하지 않음
  {const v=E.indicators([...past,hitBar]).at(-2).vol20;today['111111']={...hitBar,v:Math.round(v*1.2)};}await page.clock.fastForward(16000);await text('#liveScanList','돌파 6/7');today['111111']=calm;const n=hits['700001'];await page.clock.fastForward(16000);await text('#scanCount','1종목');
  await page.reload();await text('#connectionStatus','시세 연결됨');await page.locator('[data-fund=workspace]').click();await text('#liveScanStat','감시');await text('#scanCount','1종목');assert.equal(hits['700001'],n,'오늘 불가능한 종목은 다시 받지 않음');
  // 끄면 멈춤
  await page.locator('#liveScanBtn').click();await text('#liveScanBtn','실시간 꺼짐');await page.waitForTimeout(500);const off={...hits};await page.clock.fastForward(20000);await page.waitForTimeout(500);assert.equal(hits['111111'],off['111111']);
  await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'mobile width');
  await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:artifacts+'/livescan-mobile.png'});
  assert.deepEqual(odd,[],'no other requests');assert.deepEqual(errors,[]);console.log('LIVESCAN PASS');
 }finally{await browser.close();for(const s of streams)s.end();web.close();mock.close();mock.closeAllConnections?.();}
})().catch(e=>{console.error(e);process.exit(1);});
