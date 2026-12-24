/* 설정 자동 저장 · 글자 편집 · 로고 — 설정 동기화는 실제 중계기 함수(파이썬)를 임시 파일로 돌려 확인. 외부 접속 없음 */
const fs=require('node:fs'),os=require('node:os'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
const Y=require('../app/sync.js'),X=require('../app/texts.js'),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..'),artifacts=path.join(root,'work','test-output');fs.mkdirSync(artifacts,{recursive:true});const J=JSON.stringify,P=JSON.parse;
// 합치기: 양쪽에서 더한 것은 모두 남고, 한쪽에서 지운 것은 지워짐
{const m=(b,l,r)=>P(Y.merge(Y.STATE,b&&J(b),J(l),J(r)));
 assert.deepEqual(m({watch:['a','b']},{watch:['a','b','c']},{watch:['d','a']}).watch,['c','d','a']);assert.deepEqual(m(null,{watch:['x','a']},{watch:['a','b']}).watch,['x','a','b']);
 assert.deepEqual(m({settings:{q:1},cash:1},{settings:{q:2},cash:1},{settings:{q:1},cash:5}),{settings:{q:2},cash:5});
 assert.deepEqual(m({notes:[{id:1,t:'a'},{id:2,t:'b'}]},{notes:[{id:1,t:'고침'}]},{notes:[{id:3},{id:1,t:'a'},{id:2,t:'b'}]}).notes,[{id:3},{id:1,t:'고침'}]);
 assert.equal(Y.merge('partisan.v2.chart','tv','classic','tv'),'classic');assert.equal(Y.merge('partisan.v2.chart',undefined,'classic','tv'),'tv');
 assert.deepEqual(P(Y.merge('partisan.v2.chartind',undefined,J({ind:[1],style:{}}),J({ind:[2]}))),{ind:[2],style:{}});
 assert(!Y.KEYS.some(k=>/bridge|bb200\.ai|pending|token|key/i.test(k)),'토큰·키·주문 잠금은 보내지 않음');}
assert(X.allowed('전략 · 보유'));for(const t of ['매수','신용 매도','주문 정지','11,300원','','···'])assert(!X.allowed(t),t);assert.deepEqual(X.clean({직원:' 팀 ',매수:'매도',a:1,차트:'차트'}),{직원:'팀'});
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'psync-')),file=path.join(dir,'s.json');
 const py=spawn(process.platform==='win32'?'python':'python3',['-u','-c',`import sys,json
sys.path.insert(0,${J(root)})
import nh_bridge_core as B
for line in sys.stdin:
    try: r=B.settings_sync(json.loads(line))
    except Exception as e: r={"error":str(e)}
    print(json.dumps(r),flush=True)`],{env:{...process.env,BRIDGE_TOKEN:'test-only',NH_SETTINGS_FILE:file}});let buf='',waits=[];py.stdout.on('data',d=>{buf+=d;let i;while((i=buf.indexOf('\n'))>=0){waits.shift()(P(buf.slice(0,i)));buf=buf.slice(i+1);}});py.stderr.on('data',d=>process.stderr.write(d));
 const core=x=>new Promise(r=>{waits.push(r);py.stdin.write(J(x)+'\n');});
 // 중계기 저장: 뒤늦은 기기는 덮어쓰지 못함 · 모르는 항목은 거절 · 깨진 파일은 그대로 둠
 let a=await core({});assert.deepEqual([a.rev,a.items],[0,{}]);a=await core({id:a.id,rev:0,items:{'partisan.v2.chart':'"tv"','partisan.v2.bridge':'{"token":"T"}'}});assert.deepEqual([a.rev,a.saved],[1,['partisan.v2.chart']]);
 const late=await core({id:a.id,rev:0,items:{'partisan.v2.chart':'"old"'}});assert.deepEqual([late.saved,late.items],[[],{'partisan.v2.chart':'"tv"'}]);assert(!fs.readFileSync(file,'utf8').includes('token'));
 fs.writeFileSync(file,'{broken');assert((await core({})).error.includes('읽을 수 없'));assert.equal(fs.readFileSync(file,'utf8'),'{broken');fs.unlinkSync(file);
 const sent=[],odd=[];
 const web=http.createServer((q,r)=>{const p=path.join(root,new URL(q.url,'http://x').pathname);try{r.setHeader('Content-Type',p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':p.endsWith('.png')?'image/png':'text/html;charset=utf-8');r.end(fs.readFileSync(p));}catch(_){r.writeHead(404);r.end();}});
 const mock=http.createServer(async(q,r)=>{r.setHeader('Access-Control-Allow-Origin','*');r.setHeader('Access-Control-Allow-Headers','*');if(q.method==='OPTIONS'){r.writeHead(204);return r.end();}let raw='';for await(const x of q)raw+=x;const b=raw?P(raw):{},json=(x,s=200)=>{r.writeHead(s,{'Content-Type':'application/json'});r.end(J(x));};
  switch(q.url){case '/staff/past':return json({on:true,near:{},crises:[],eras:[],notes:[],stocks:0,hits:0,status:''});case '/health':return json({ok:true,demo:false,gemini:true});case '/update/check':return json({state:'latest',version:'t'});case '/rt/stream':return json({},404);case '/rt/subscribe':return json({ok:true});
  case '/krx/master':return json({items:[['111111','가상 알파','코스피'],['222222','가상 베타','코스닥']]});case '/trade/status':return json({available:false});
  case '/broker/list':return json({items:[]});case '/settings/sync':sent.push(raw);{const x=await core(b);return json(x,x.error?502:200);}
  case '/staff/list':return json({items:[],notes:[]});case '/staff/duty':return json({duty:{on:false,provider:'gemini',minValue:10,last:'',status:'',phase:'',work:null,progress:0,count:0}});
  case '/krx/daily':case '/krx/book':case '/krx/info':case '/krx/flow':case '/krx/trades':case '/news':case '/krx/chart':case '/market/quotes':return json({error:'없음'},502);default:odd.push(q.url);return json({error:'x'},404);}});
 await Promise.all([web,mock].map(s=>new Promise(r=>s.listen(0,'127.0.0.1',r))));const browser=await chromium.launch(),errors=[];
 const url=`http://127.0.0.1:${web.address().port}/partisan_investment.html`,bridge=`http://127.0.0.1:${mock.address().port}`;
 const device=async(size,host=bridge)=>{const c=await browser.newContext({viewport:size});await c.addInitScript(u=>{sessionStorage.setItem('partisan.page','screener');localStorage.setItem('partisan.staff.brief','0');if(!localStorage.getItem('partisan.v2.bridge'))localStorage.setItem('partisan.v2.bridge',JSON.stringify({url:u,token:'SECRET-TOKEN'}));},host);const p=require('./hall.cjs')(await c.newPage());p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());return p;};
 const text=(p,s,t)=>p.waitForFunction(([s,t])=>document.querySelector(s)?.textContent.includes(t),[s,t],{timeout:12000}),disk=()=>{try{return P(fs.readFileSync(file,'utf8')).items;}catch(_){return {};}},until=async(f,m)=>{for(let i=0;i<100;i++){if(f())return;await new Promise(r=>setTimeout(r,100));}throw Error(m);};
 try{
  const pc=await device({width:1600,height:1000});await pc.goto(url);await text(pc,'#connectionStatus','시세 연결됨');await pc.evaluate(()=>localStorage.setItem('krx.bb200.ai',JSON.stringify({provider:'gemini',key:'SECRET-AI'})));
  // 로고 한 번: 사무실. 메뉴에 직원 없음
  assert.equal(await pc.locator('nav [data-page=staff]').count(),0);await pc.locator('#brandBtn').click();await text(pc,'#staffPage h1','사옥');assert(await pc.locator('#textBar').isHidden());assert(await pc.locator('#staffRun').isVisible());
  assert.deepEqual(await pc.locator('.staff-card span').allInnerTexts(),['퀀트분석부 차장 · 부서장, 종목 찾기','퀀트분석부 과장 · 차트와 볼 가격','퀀트분석부 주임 · 지난 위기와 닮은 시기','투자전략부장 · 기업 분석과 저평가 종목','투자전략부 대리 · 수급·뉴스','글로벌시장부 대리 · 해외 차트, 일상 영어','글로벌시장부 주임 · 해외 뉴스와 유튜브, 시사 영어','운용본부장','운용부 대리 · 주문과 체결 확인','리스크관리부장','성과평가부 차장 · 채점과 복기','IT부 대리 · AI 비교 시험과 프로그램 개선','비서실 대리 · 일정과 업무']);
  // 다섯 번: 글자 편집
  await pc.locator('[data-hall=work]').click();await pc.waitForTimeout(950);for(let i=0;i<5;i++)await pc.locator('#brandBtn').click();await pc.waitForFunction(()=>!document.querySelector('#textBar').hidden);
  const edit=async(sel,v)=>{await pc.locator(sel).click();await pc.locator('#textValue').fill(v);await pc.locator('#textForm .primary').click();};
  await edit('nav [data-page=portfolio]','내 전략');await text(pc,'nav [data-page=portfolio]','내 전략');assert(await pc.locator('#portfolioPage').isHidden(),'편집 중에는 눌러도 기능이 실행되지 않음');
  await edit('[data-staff-card=lead] [data-staff-name]','김본부');await text(pc,'[data-staff-card=lead]','김본부');await edit('[data-staff-card=lead] span','CIO');await text(pc,'[data-staff-card=lead]','CIO');
  await pc.locator('#globalStop').click();await text(pc,'#toast','주문 글자는');assert(await pc.locator('#textDialog').isHidden());await pc.screenshot({path:artifacts+'/text-edit.png'});
  await edit('#dutyBtn','<b>근무</b>');assert.equal(await pc.locator('#dutyBtn b').count(),0,'글자로만 들어감');await pc.locator('#textMove').click();await pc.locator('[data-fund=workspace]').click();assert(await pc.locator('#workspacePage').isVisible());await pc.locator('#textDone').click();
  // 차트 설정을 바꾸면 PC 파일에 저절로 남음 · 토큰과 AI 키는 나가지 않음
  await pc.locator('#tvBtn').click();await pc.locator('[data-ind-del]').first().click();const chips=await pc.locator('.ind-chip').count();await pc.locator('#classicBtn').click();await pc.locator('#search').fill('111111');await pc.locator('[data-search-code="111111"]').click();
  await until(()=>disk()['partisan.v2.chart']?.v==='classic'&&P(disk()['partisan.v2.real']?.v||'{}').watch?.includes('111111')&&disk()['partisan.texts']?.v.includes('CIO'),'파일에 저장되지 않음');
  assert(!sent.join().includes('SECRET')&&!fs.readFileSync(file,'utf8').includes('SECRET'));
  // 브라우저 저장이 통째로 지워져도 마지막 설정 그대로
  await pc.close();const again=await device({width:1600,height:1000});await again.goto(url);await again.waitForFunction(()=>document.querySelector('nav [data-page=portfolio]').textContent.includes('내 전략')&&localStorage.getItem('partisan.v2.chart')==='classic');await text(again,'#connectionStatus','시세 연결됨');
  await again.locator('[data-fund=workspace]').click();await again.waitForFunction(()=>document.querySelector('#classicBtn').classList.contains('active'));assert.equal(await again.locator('.ind-chip').count(),chips);assert((await again.locator('#watchList').innerText()).includes('가상 알파'));
  // 휴대폰에서 더한 관심 종목이 PC에, PC에서 더한 것도 그대로
  const phone=await device({width:390,height:844},bridge.replace('127.0.0.1','localhost'));await phone.goto(url);await phone.waitForFunction(()=>document.querySelector('nav [data-page=portfolio]').textContent.includes('내 전략'));await text(phone,'#connectionStatus','시세 연결됨');await phone.locator('[data-fund=workspace]').click();await phone.locator('#search').fill('222222');await phone.locator('[data-search-code="222222"]').click();
  await text(again,'#watchList','가상 베타');assert.deepEqual([...P(disk()['partisan.v2.real'].v).watch].sort(),['111111','222222']);
  await phone.locator('#brandBtn').click();await phone.waitForTimeout(600);assert(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'mobile width');await phone.screenshot({path:artifacts+'/office-phone.png'});
  assert.deepEqual(odd,[]);assert.deepEqual(errors,[]);console.log('SYNC PASS');
 }finally{await browser.close();web.close();mock.close();mock.closeAllConnections?.();py.kill();fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exit(1);});
