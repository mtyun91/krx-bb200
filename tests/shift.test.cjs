// 퇴근과 전화, 강아지, 직원 카드의 건물 안 카메라, 대표 프로필
const assert=require('assert/strict'),fs=require('fs'),path=require('path'),http=require('http'),root=path.join(__dirname,'..'),S=require('../app/shift.js'),PUP=require('../app/puppy.js'),M=require('../app/me.js'),{KEYS}=require('../app/sync.js');
{const at=(min,o={})=>({min,week:true,us:false,busy:false,...o});
 assert.equal(S.state('chart',at(600)),'day');assert.equal(S.state('chart',at(1109),'day'),'day');assert.equal(S.state('chart',at(1110),'day'),'home');
 assert.equal(S.state('chart',at(1110,{busy:true}),'day'),'over','남은 일이 있으면 회사에 남음');assert.equal(S.state('chart',at(1200),'over'),'home','끝나면 퇴근');
 assert.equal(S.state('chart',at(1200,{busy:true}),'home'),'call','집에 간 사람은 전화로');assert.equal(S.state('chart',at(1210,{busy:true}),'call'),'call');assert.equal(S.state('chart',at(1220),'call'),'home');
 assert.equal(S.state('scout',at(1410,{us:true}),'home'),'night','해외 담당은 미국 장이 열리면 회사로');assert.equal(S.state('trend',at(120,{us:true,week:false}),'home'),'night');assert.equal(S.state('chart',at(120,{us:true}),'home'),'home');
 assert.equal(S.state('chart',at(600,{week:false})),'home','휴일');assert.equal(S.state('chart',at(450),'home'),'day','아침 출근');assert(S.away('home')&&S.away('call')&&!S.away('over'));}
{const l={hair:'가르마',top:0,outfit:'정장',hat:'볼캡'},c=S.casual(l,'risk');assert.notEqual(c.outfit,'정장');assert.equal(c.hair,'가르마');assert.equal(S.casual(l,'risk'),c,'늘 같은 옷');}
{const kinds=new Set();for(let i=0;i<60;i++){let n=0;const x=PUP.next(()=>n++?.5:i/60,true,false);assert(x.sec>0);kinds.add(x.do);}assert.deepEqual([...kinds].sort(),['nap','visit','walk']);assert.notEqual(PUP.next(()=>0,false,false).do,'visit');}
assert.deepEqual(M.clean({name:'<b>가상\n 대표',title:''}),{name:'b 가상 대표',title:'대표'});assert.deepEqual(M.clean(null),{name:'',title:'대표'});assert(KEYS.includes(M.KEY)&&fs.readFileSync(path.join(root,'nh_bridge_core.py'),'utf8').includes(`"${M.KEY}"`));
(async()=>{const {chromium}=require('playwright'),web=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);fs.readFile(path.join(root,u),(e,b)=>{r.writeHead(e?404:200,{'Content-Type':{'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp'}[path.extname(u)]||'text/plain'});r.end(b);});});
 await new Promise(r=>web.listen(0,'127.0.0.1',r));const browser=await chromium.launch(),errors=[];try{const page=await browser.newPage({viewport:{width:1400,height:900}});page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(e.stack));
  await page.clock.install({time:new Date('2026-12-22T18:29:00+09:00')});await page.addInitScript(()=>{localStorage.setItem('partisan.checkup.auto','0');localStorage.setItem('partisan.staff.auto','0');sessionStorage.setItem('partisan.house.in','1');});
  await page.goto(`http://127.0.0.1:${web.address().port}/partisan_investment.html`);await page.waitForFunction(()=>document.querySelector('#hqFloors .hq-level'));const run=async(n=4)=>{for(let i=0;i<n;i++){await page.clock.runFor(250);await page.waitForTimeout(40);}},H=(f,a)=>page.evaluate(([f,a])=>Function('h','a','return '+f)(document.querySelector('#hqFloors').house,a),[f,a]);await run(8);
  const men=Object.keys(await H('h.look()'));assert(men.includes('chart')&&men.includes('boss'));
  // 직원 카드: 그 사람이 있는 층과 구역, 실제로 하는 일
  const ink=id=>page.evaluate(id=>{const c=document.querySelector(id+' canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,s=new Set();for(let i=0;i<d.length;i+=4*997)s.add(d[i]>>3<<10|d[i+1]>>3<<5|d[i+2]>>3);return s.size;},id);
  await page.locator('.duo-face[data-duo-face=sec]').click();await run(6);assert(await page.locator('#staffCam').isVisible());assert.match(await page.locator('#staffCam b').innerText(),/^(\d층|옥상) \d-\d+ /);assert.match(await page.locator('#staffCam time').innerText(),/^18:29:/);assert(await ink('#staffCam')>20,'화면이 비어 있음');
  const same=await page.evaluate(()=>{const l=document.querySelector('#hqFloors').house.look().sec;return document.querySelector('#staffCam b').textContent.startsWith(PartisanPlan.floorOf(l.floor).name);});assert(same,'사옥에 있는 층과 같음');await page.locator('#staffCard [data-close]').click();await run(1);assert(await page.locator('#staffCam').isHidden(),'닫으면 카메라도 멈춤');
  // 18:30: 대문까지 걸어가 퇴근. 대표는 남음
  await page.clock.runFor(63000);let steps=0;for(let i=0;i<70;i++){await H('h.skip(1)');const l=await H('h.look()');if(l.chart?.walk)steps++;if(Object.keys(l).length===1)break;}
  assert.deepEqual(Object.keys(await H('h.look()')),['boss'],'할 일이 없으면 모두 퇴근');assert(steps>2,'걸어서 나감');assert((await H('h.out()')).includes('chart'));
  await page.locator('.duo-face[data-duo-face=sec]').click();await run(6);assert.equal(await page.locator('#staffCam b').innerText(),'집');assert(await ink('#staffCam')>20);await page.locator('#staffCard [data-close]').click();
  // 강아지는 층을 돌아다니고 사람 목록에는 들어가지 않음
  const seen=new Set();for(let i=0;i<12;i++){await page.clock.fastForward(60000);await run(1);await H('h.skip(20)');const p=await H('h.pet()');seen.add(`${p.floor}|${p.u.toFixed(0)}|${p.v.toFixed(0)}`);}assert(seen.size>3,'강아지가 움직이지 않음');
  // 대표 프로필
  await page.evaluate(()=>document.querySelector('nav [data-page=boss]').click());await run();assert.match(await page.locator('[data-me]').innerText(),/이름 적기/);await page.locator('[data-me]').click();await run(5);assert.match(await page.locator('#meCam b').innerText(),/^(\d층|옥상) \d-\d+ /);await page.locator('#meName').fill('가상 이름');await page.locator('#meForm .primary').click();await run();assert.match(await page.locator('[data-me]').innerText(),/가상 이름/);assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem('partisan.me'))).name,'가상 이름');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth)<=1400);assert.deepEqual(errors,[]);console.log('SHIFT PASS');}finally{await browser.close();web.close();}
})().catch(e=>{console.error(e);process.exit(1);});
