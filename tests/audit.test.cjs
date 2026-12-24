// 업무 순서 점검 — 가상 회의 기록으로만 검증. 주문과 AI 요청이 없어야 함
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),artifacts=path.join(root,'work','test-output');fs.mkdirSync(artifacts,{recursive:true});
const A=require('../app/audit.js'),P=require('../app/persona.js'),{classify}=require('../app/staff.js'),{split}=require('../app/evidence.js');
const BUY='결론\n선택: 매수 | 100 | 90 | 130 | 이유',items=(st={},text=BUY)=>['scout','chart','flow','risk','lead'].map(who=>({who,stance:'찬성',conf:3,text:who==='lead'?text:'가상',notes:[],...st[who]}));
const M=(id,day,o={})=>({id,at:`${day.slice(0,4)}-${day.slice(4,6)}-${day.slice(6)} 10:00:00`,day,code:'111111',name:id,price:100,items:items(),news:[{title:'가'}],flow:[['20261001',1,1]],decision:{side:'관망'},...o}),G={from:'20261010',to:'20261016',ret:1,mkt:0,ex:1};
const go=(list,o={})=>A.check({day:'20261105',list,briefs:[],notes:[],deals:null,classify,split,...o}),of=(r,id)=>r.gaps.find(g=>g.id===id);
{ // 담당은 조직도와 같음
 const f=Object.fromEntries(P.FLOW);for(const [n,ids] of A.STEPS.filter(s=>f[s[1]]).map(s=>[s[1],s[2]]))assert.deepEqual([...ids].sort(),[...f[n]].sort(),n);assert.equal(A.STEPS.filter(s=>f[s[1]]).length,5);}
{ // 기록이 없으면 이상 없음이 아니라 자료 없음
 const r=go([]);assert.equal(r.gaps.length,0);assert(r.steps.every(s=>s.state==='자료 없음'));assert.equal(r.deals,false);}
{ // 다 갖춘 회의는 걸리지 않음
 const r=go([M('가','20261020',{grade:G,reviewed:true,review:{miss:'',next:''}})],{briefs:[{day:'20261020',kind:'pre'},{day:'20261020',kind:'close'}],deals:[]});assert.deepEqual(r.gaps,[]);assert.equal(r.steps.find(s=>s.id==='think').state,'이상 없음');assert.equal(r.steps.find(s=>s.id==='confirm').state,'자료 없음');}
{ // 단계마다 빠진 것
 const L=[M('손절없음','20261103',{items:items({},'결론\n선택: 매수 | 100 | 0 | 130 | 이유')}),M('손절뒤집힘','20261103',{items:items({},'선택: 매수 | 100 | 110 | 130 | 이유')}),M('답없음','20261103',{items:items({risk:{error:'한도',stance:''}})}),M('형식','20261103',{items:items({chart:{stance:''}})}),M('미결정','20261103',{decision:undefined}),M('오늘','20261105',{decision:undefined}),M('채점밀림','20261020'),M('복기밀림','20261020',{grade:G}),M('수첩없음','20261020',{grade:G,reviewed:true,review:{miss:'가',next:'나'}}),M('중단','20261103',{stopped:true,items:[]}),M('옛날','20260901',{items:[]}),M('무자료','20261103',{news:[]}),M('채점불가','20261020',{grade:{void:'종가 없음'}})];
 const r=go(L,{notes:[{id:'n',who:'risk',kind:'lesson',on:false,meeting:'x',text:'가'},...Array.from({length:13},(_,i)=>({id:'b'+i,who:'lead',kind:'boss',on:true,meeting:'',text:'나'}))]});
 assert.deepEqual([of(r,'stop').n,of(r,'fail').n,of(r,'blank_chart').n,of(r,'pick').n,of(r,'grade').n,of(r,'review').n,of(r,'lost').n,of(r,'wait').n,of(r,'book').n,of(r,'nodata').n],[2,1,1,1,1,1,1,1,1,1]);
 assert.deepEqual(of(r,'pick').at.map(x=>x.name),['미결정'],'오늘 회의는 아직 재촉하지 않음');assert.equal(of(r,'blank_risk'),undefined,'답이 없는 것과 형식이 틀린 것을 나눔');assert.equal(r.gaps[0].id,'stop','돈이 걸린 것 먼저');assert.equal(of(r,'pre').n,2,'기록이 있는 날만 셈');assert(!of(r,'nomeet'));}
{ // 대표 매매
 const T=(o)=>({code:'111111',from:'20261020',to:'20261022',team:'괜찮음',kept:'yes',buys:[['20261020',1,1]],...o}),r=go([M('체결없음','20261020',{code:'222222',grade:G,reviewed:true,decision:{side:'매수'}}),M('체결','20261019',{grade:G,reviewed:true,decision:{side:'매수'}}),M('아직','20261103',{code:'333333',decision:{side:'매수'}})],{deals:[T({}),T({team:'',kept:'late'}),T({team:'',skip:'일봉 없음'})]});
 assert.deepEqual([of(r,'nomeet').n,of(r,'nomeet').of,of(r,'late').n,of(r,'fill').n,of(r,'fill').of],[1,2,1,1,2]);assert(of(r,'late').own&&of(r,'nomeet').own&&of(r,'fill').own);}
{ // 신호가 났을 때만 정하라고 하고, 신호대로 산 매매는 회의가 없어도 걸리지 않음
 const m=M('가','20261103',{decision:undefined});assert.equal(go([m]).gaps.some(g=>g.id==='pick'),true);assert.equal(go([m],{due:()=>false}).gaps.some(g=>g.id==='pick'),false);
 const t={code:'222222',from:'20261020',to:'20261022',team:'',buys:[['20261020',1,1]]};assert.equal(of(go([],{deals:[t]}),'nomeet').n,1);assert.equal(of(go([],{deals:[{...t,signal:['BUY']}]}),'nomeet'),undefined);}
{ // 앞 30일과 비교
 const r=go([M('가','20261103',{news:[]}),M('나','20260925',{news:[]}),M('다','20260925')]);assert.deepEqual([of(r,'nodata').n,of(r,'nodata').prev],[1,[1,2]]);}
(async()=>{const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),posts=[],notes=[],saved=[M('손<b>절','20261103',{items:items({},'결론')}),M('나종목','20261103',{decision:undefined})];
 const web=http.createServer((q,r)=>{if(q.url.startsWith('/art/'))return r.end('{}');const p=path.join(root,new URL(q.url,'http://x').pathname);try{r.setHeader('Content-Type',p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':'text/html;charset=utf-8');r.end(fs.readFileSync(p));}catch(_){r.writeHead(404);r.end();}});
 const mock=http.createServer(async(q,r)=>{r.setHeader('Access-Control-Allow-Origin','*');r.setHeader('Access-Control-Allow-Headers','*');if(q.method==='OPTIONS'){r.writeHead(204);return r.end();}let raw='';for await(const c of q)raw+=c;const b=raw?JSON.parse(raw):{},json=(x,s=200)=>{r.writeHead(s,{'Content-Type':'application/json'});r.end(JSON.stringify(x));};posts.push([q.url,b]);
  switch(q.url){case '/health':return json({ok:true,gemini:true});case '/settings/sync':return json({off:true});case '/update/check':return json({state:'latest',version:'t'});case '/rt/subscribe':return json({ok:true});case '/krx/master':return json({items:[['111111','가상 알파','코스피']]});case '/trade/status':return json({available:false});
  case '/staff/list':case '/staff/settle':return json({items:saved,notes,briefs:[],graded:0});case '/staff/duty':return json({on:false,phase:''});case '/staff/note':notes.unshift({id:'n'+notes.length,who:b.who,kind:'boss',on:true,text:b.text,at:'2026-11-05 14:00',meeting:''});return json({items:saved,notes});default:return json({error:'x'},404);}});
 await Promise.all([web,mock].map(s=>new Promise(r=>s.listen(0,'127.0.0.1',r))));const browser=await chromium.launch();
 try{const page=await browser.newPage({viewport:{width:1500,height:1200}}),errors=[];page.on('pageerror',e=>errors.push(e.stack));await page.clock.install({time:new Date('2026-11-05T05:00:00Z')});
  await page.addInitScript(u=>{localStorage.setItem('partisan.v2.bridge',JSON.stringify({url:u,token:'MOCK'}));for(const k of ['partisan.staff.auto','partisan.patrol.on','partisan.staff.brief','partisan.checkup.auto'])localStorage.setItem(k,'0');},`http://127.0.0.1:${mock.address().port}`);
  const text=(s,t)=>page.waitForFunction(([s,t])=>document.querySelector(s)?.textContent.includes(t),[s,t],{timeout:12000}),feed=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('partisan.staff.feed')||'[]').filter(f=>f.who==='audit'&&/업무 순서를 점검/.test(f.text)).length);
  await page.goto(`http://127.0.0.1:${web.address().port}/partisan_investment.html`);await text('#connectionStatus','시세 연결됨');await page.locator('[data-page=lab]').click();await text('#flowBody','손절 가격 없이 찬성한 결론');
  assert.equal(await page.locator('.flow-steps li').count(),8);assert.equal(await page.locator('#flowBody small b').count(),0,'종목 이름은 글자로만');await text('#flowBody','살펴보지 않았습니다');await page.locator('#labPage').screenshot({path:artifacts+'/audit.png'});
  assert.equal(posts.filter(x=>x[0]==='/staff/note').length,0,'누르기 전에는 수첩에 적지 않음');
  await page.locator('[data-gap-add=stop]').click();await text('[data-gap-add=stop]','넣음');assert.deepEqual([notes.length,notes[0].who],[1,'lead']);assert(await page.locator('[data-gap-add=stop]').isDisabled());
  assert.equal(await page.locator('[data-gap-add=pick]').count(),0,'신호가 나지 않은 종목은 재촉하지 않음');
  await page.locator('#flowRun').click();await text('#toast','업무 순서 점검 · 빠진 것');
  // 장중에는 보고하지 않고, 16시 뒤 하루 한 번만
  await page.clock.runFor(61000);assert.equal(await feed(),0);await page.clock.fastForward(7200000);await page.clock.runFor(61000);assert.equal(await feed(),1);await page.clock.runFor(120000);assert.equal(await feed(),1);
  await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'휴대폰 폭');await page.locator('#labPage').screenshot({path:artifacts+'/audit-phone.png'});
  assert(!posts.some(([u])=>/^\/(ai\/ask|trade\/(order|modify|cancel|arm))/.test(u)),'AI와 주문 요청 없음');assert.deepEqual(errors,[]);
 }finally{await browser.close();web.close();mock.close();}
 console.log('audit: 업무 순서 점검 통과');
})().catch(e=>{console.error(e);process.exit(1);});
