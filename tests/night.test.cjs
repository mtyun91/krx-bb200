/* 새 사옥의 밤과 주말 — 평일 밤은 회사에서 지냄, 오늘 야근 체크, 사람마다 다른 집, 자쿠지와 객실, 잔잔한 음악, 강아지 소리, 계절과 생일. 날씨는 가짜 응답만 사용 */
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),root=path.resolve(__dirname,'..'),out=path.join(root,'work','test-output');fs.mkdirSync(out,{recursive:true});
(async()=>{const web=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);fs.readFile(path.join(root,u),(e,b)=>{r.writeHead(e?404:200,{'Content-Type':{'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp'}[path.extname(u)]||'application/octet-stream'});r.end(b);});});
 await new Promise(r=>web.listen(0,'127.0.0.1',r));const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']}),errors=[];
 const go=async(at,job)=>{const c=await browser.newContext({viewport:{width:1100,height:760}}),page=await c.newPage();page.setDefaultTimeout(60000);page.on('pageerror',e=>errors.push(e.stack));
  await page.route(u=>u.hostname!=='127.0.0.1',r=>/open-meteo/.test(r.request().url())?r.fulfill({json:{current:{temperature_2m:3,weather_code:1,cloud_cover:10,wind_speed_10m:2,snow_depth:0}},headers:{'Access-Control-Allow-Origin':'*'}}):r.abort());
  await page.addInitScript(at=>{localStorage.setItem('partisan.checkup.auto','0');localStorage.setItem('partisan.staff.auto','0');sessionStorage.setItem('partisan.page','staff');const D=Date,t=+new D(at),t0=D.now();globalThis.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()-t0+t);}static now(){return D.now()-t0+t;}};},at);
  await page.goto(`http://127.0.0.1:${web.address().port}/partisan_investment.html`);if(!await page.locator('#staffPage').isVisible())await page.locator('#brandBtn').click();await page.waitForFunction(()=>document.querySelector('#hqFloors').house?.ready());
  const fr=page.frames().find(f=>/app\/hq\//.test(f.url())),tick=n=>fr.evaluate(n=>{for(let i=0;i<n;i++){window._t=(window._t||50)+.05;stage.live(.05,_t);lifeRun(.05,_t);swing(.05);if(i%2)dogRun(.1);}},n);await tick(40);await job(page,fr,tick);await c.close();};
 try{await Promise.all([
  // 수요일 밤 9시: 아무도 집에 가지 않음
  go('2026-12-23T21:00:00+09:00',async(page,fr,tick)=>{
   assert.equal(await fr.evaluate(()=>folk.filter(p=>p.away).length),0,'평일 밤에는 회사에 있음');assert.equal(await fr.evaluate(()=>folk.length),15);
   // 오늘 야근: 체크하면 저장되고 그 사람은 자리에서 일함
   await fr.locator('#goLate').click();await fr.locator('#lateList label').first().waitFor();assert.equal(await fr.locator('#lateList input').count(),13);assert.equal(await fr.locator('#lateList input:checked').count(),0);
   await fr.locator('#lateList input[value=chart]').check();assert.deepEqual(JSON.parse(await page.evaluate(()=>localStorage.getItem('partisan.late'))),{day:'20261223',ids:['chart']});await page.waitForTimeout(300);
   assert(await fr.evaluate(()=>manOf('chart').info.late),'야근 표시가 남음');await fr.locator('#lateList input[value=chart]').uncheck();assert.deepEqual(JSON.parse(await page.evaluate(()=>localStorage.getItem('partisan.late'))).ids,[]);await fr.locator('#endLate').click();
   // 자쿠지: 탈의실에서 갈아입고 들어감. 옷 입은 채로는 들어가지 않음
   const soaked=await fr.evaluate(()=>{const p=manOf('value');for(let k=0;k<30&&!p.wet;k++){p.unpair();if(p.mode==='sit'){p.rise();p.mode='idle'}p.seat=null;p.path=null;p.left=99;p.do_spa();for(let i=0;i<3600&&!(p.wet&&p.mode==='sit');i++){window._t+=.05;stage.live(.05,_t);lifeRun(.05,_t);swing(.05);if(folk.some(q=>!q.wet&&q.mode==='sit'&&byId(q.seat?.id)?.t==='spa'))return'옷 입은 채';if(!p.path&&!p.chg&&!p.bathing&&!p.wet)break}}return p.wet&&byId(p.seat?.id)?.t});assert.equal(soaked,'spa');
   // 객실마다 1인 침대 두 개
   assert.equal(await fr.evaluate(()=>items.filter(i=>i.t==='single'&&i.lv===0).length),8);assert(await fr.evaluate(()=>{const p=manOf('chart');SKY.ms=Date.parse('2026-12-23T17:30:00Z');return drowsy(p)}),'새벽에는 졸림');
   // 오디오: 처음 누르면 천천히 커지는 피아노, 다시 누르면 목록
   await page.evaluate(()=>document.querySelector('.studio iframe').contentWindow.hqTell('dj'));await page.waitForFunction(()=>document.querySelector('.studio iframe').contentWindow.eval('onMusic'));assert.equal(await page.locator('#musicDock').count(),0);
   await page.evaluate(()=>document.querySelector('.studio iframe').contentWindow.hqTell('dj'));await page.locator('#musicDock').waitFor();assert.equal(await page.locator('.mu-title').innerText(),'잔잔한 피아노');await page.locator('#musicDock [data-mu=soft]').click();await page.waitForFunction(()=>!document.querySelector('.studio iframe').contentWindow.eval('onMusic'));
   assert.equal(await fr.evaluate(()=>PUPPY.whine()),true);assert.equal(await fr.evaluate(()=>PUPPY.whine()),false,'겹쳐 울지 않음');}),
  // 토요일 낮: 모두 집. 집이 서로 다름
  go('2026-12-26T14:00:00+09:00',async(page,fr)=>{
   await page.waitForFunction(()=>document.querySelector('#hqFloors').house.look&&Object.keys(document.querySelector('#hqFloors').house.look()).length===2);assert.deepEqual(await fr.evaluate(()=>folk.filter(p=>!p.away).map(p=>p.id).sort()),['boss','chief']);
   const kinds=await fr.evaluate(()=>folk.filter(p=>p.away).map(p=>{const h=HOMES[HOMEOF[p.id]??homeNo(p.id)];return h.L+h.w+h.v}));assert.equal(new Set(kinds).size,13,'집이 모두 다름');
   // 계절과 생일
   const l=await fr.evaluate(()=>{const r={};SKY.ms=Date.parse('2026-04-10T03:00:00Z');season(.05,1);r.spring=[U.leafK.value,!!LEAF.g];SKY.ms=Date.parse('2026-07-10T03:00:00Z');season(.05,2);r.summer=[U.leafK.value,!!LEAF.g];r.day=/^\d\d-\d\d$/.test(bdayOf('chart'));SKY.ms=Date.parse('2026-12-26T03:00:00Z');people[folk.findIndex(p=>p.id==='chief')].bd='12-26';r.is=isBday(manOf('chief'));r.not=isBday(manOf('boss'));partyAt=-9;party(.05,3);r.cake=PARTY.size;return r});
   assert(l.spring[0]>.5&&l.spring[1]);assert.deepEqual(l.summer,[0,false]);assert(l.day&&l.is&&l.cake>=1);
   await page.evaluate(()=>document.querySelector('.studio iframe').contentWindow.hqTell('open','risk'));await page.locator('#staffCard').waitFor();await page.waitForFunction(()=>document.querySelector('#staffCam b').textContent==='집');await page.locator('#staffCard').screenshot({path:out+'/night-home.png'});})]);
  assert.deepEqual(errors,[]);console.log('NIGHT PASS');}finally{await browser.close();web.close();}
})().catch(e=>{console.error(e);process.exit(1);});
