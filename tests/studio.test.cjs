/* 새 사옥 — 첫 화면에 입체 건물이 뜨고, 직원 상태·회의·퇴근·소식·직원 카드·날씨·가구 저장이 이어지는지. 날씨는 가짜 응답만 사용 */
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),{KEYS}=require('../app/sync.js'),ST=require('../app/studio.js');
{ // 프로그램 안의 작은 얼굴과 사옥 인물이 같은 번호
 const q=require('fs').readFileSync(require('path').join(__dirname,'../app/hq/people.js'),'utf8'),ids=[...q.match(/const STAFF=(\[.*?\]\]);/)[1].matchAll(/'(\w+)'\]/g)].map(m=>m[1]),pick=[...q.match(/const PICK=(\[.*?\]\]);/)[1].matchAll(/\[(\d+),/g)].map(m=>+m[1]);
 require('assert').deepEqual(Object.entries(require('../app/studio.js').FACE),ids.map((id,i)=>[id,pick[i]]));
 for(const n of pick)require('assert').ok(require('fs').existsSync(require('path').join(__dirname,`../app/hq/face/s${String(n).padStart(2,'0')}.webp`)));
}
const root=path.resolve(__dirname,'..'),out=path.join(root,'work','test-output');fs.mkdirSync(out,{recursive:true});
{const py=fs.readFileSync(path.join(root,'nh_bridge_core.py'),'utf8');for(const k of ST.KEYS){assert(KEYS.includes(k),k);assert(py.includes(`"${k}"`),k);}}
(async()=>{const web=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);fs.readFile(path.join(root,u),(e,b)=>{r.writeHead(e?404:200,{'Content-Type':{'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp'}[path.extname(u)]||'application/octet-stream'});r.end(b);});});
 await new Promise(r=>web.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${web.address().port}`,browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),errors=[];
 const go=async part=>{const sky={current:{temperature_2m:-2,weather_code:73,cloud_cover:100,wind_speed_10m:4,snow_depth:.05}},asked=[];
  const c=await browser.newContext({viewport:{width:1100,height:760}}),page=await c.newPage();page.setDefaultTimeout(60000);page.on('pageerror',e=>errors.push(e.stack));
  await page.route(u=>u.hostname!=='127.0.0.1',r=>{const u=new URL(r.request().url());if(u.hostname==='api.open-meteo.com'){asked.push(u);return r.fulfill({json:sky,headers:{'Access-Control-Allow-Origin':'*'}});}return r.abort();});
  await page.addInitScript(()=>{localStorage.setItem('partisan.checkup.auto','0');localStorage.setItem('partisan.staff.auto','0');sessionStorage.setItem('partisan.page','staff');const D=Date,at=+new D('2026-12-22T10:00:00+09:00'),t0=D.now();globalThis.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()-t0+at);}static now(){return D.now()-t0+at;}};});
  await page.goto(base+'/partisan_investment.html');if(!await page.locator('#staffPage').isVisible())await page.locator('#brandBtn').click();
  await page.waitForFunction(()=>document.querySelector('#hqFloors').house?.ready());assert(await page.locator('.studio iframe').isVisible());assert.equal(await page.locator('.hq-level').count(),0,'예전 사옥은 숨김');assert(!await page.locator('#hallTabs').isVisible(),'아래 대시보드는 없음');assert.equal(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1),true,'첫 화면은 사옥으로 가득 참');
  const H=(f,a)=>page.evaluate(([f,a])=>Function('h','s','a','return '+f)(document.querySelector('#hqFloors').house,document.querySelector('.studio iframe').contentWindow.stage,a),[f,a]),run=n=>H('(()=>{s.frame=s.frame;const w=document.querySelector(".studio iframe").contentWindow;for(let i=0;i<a;i++){s.live(.05,(s._t=(s._t||50)+.05));w.lifeRun(.05,s._t);}})()',n),J=x=>JSON.parse(JSON.stringify(x));
  // 날씨: 고성 천진의 값이 그림에 들어가고, 개인 정보는 보내지 않음
  await page.waitForFunction(()=>document.querySelector('.studio iframe').contentWindow.stage.SKY.code===73);assert(asked.length&&asked.every(u=>u.searchParams.get('latitude')==='38.26'&&!u.username));assert(await H('s.SKY.snow')>.5);
  const l0=await H('h.look()');assert.equal(Object.keys(l0).length,15);for(const id of ['hunt','chart','risk','chief','boss'])assert(l0[id],id);
  await page.screenshot({path:out+'/studio-in.png'});
  const men=o=>['hunt','chart','past','value','flow','scout','trend','lead','trade','risk','audit','tester','sec','chief','boss'].map(id=>({id,name:id,mate:id,work:false,on:false,text:'',...(o[id]||{})}));
  if(part===1){
  // 직원 상태: 일하는 사람, 회의, 퇴근, 더한 직원
  await H('(()=>{h.set=()=>{};h.wake=()=>{};s.staff(a,{},false)})()',men({chart:{work:true,on:true,text:'가상 알파 차트를 보는 중'},'boss':{}}));
  await H("s.staff(a,Object.fromEntries(['chart','flow','risk','lead'].map(k=>[k,{at:'seat',bubble:k==='risk'?'반대':'work'}])),false)",men({}));await run(2600);
  let l=await H('h.look()');for(const id of ['chart','flow','risk','lead']){assert.equal(l[id].floor,2,id+' 회의는 2층');assert.equal(l[id].mode,'sit',id);}assert.equal(new Set(['chart','flow','risk','lead'].map(k=>l[k].seat)).size,4,'한 자리에 한 사람');
  await H('s.staff(a,{},false)',[...men({hunt:{off:true},value:{off:true,call:true}}),{id:'c-new',name:'새 직원',mate:'hunt',work:true,on:true,text:'일하는 중'}]);await H("s.folk.filter(p=>p.duty==='off').forEach(p=>p.left=9999)");await run(2600);for(let i=0;i<10&&await H("s.folk.some(p=>['hunt','value'].includes(p.id)&&!p.away)");i++)await run(300);
  l=await H('h.look()');assert(!l.hunt&&!l.value,'퇴근한 사람은 보이지 않음');assert(l['c-new']);assert.equal(await H("s.where('value').text"),'전화 받는 중');assert.equal(l.chart.duty,'');
  await H('s.staff(a,{},true)',men({}));await run(20);l=await H('h.look()');assert(l.hunt&&!l['c-new'],'출근하면 마당에서 걸어 들어옴');assert.equal(l.hunt.floor,4);await run(2600);
  }else{await H('(()=>{h.set=()=>{};h.wake=()=>{};s.staff(a,{},true)})()',men({}));
  // 소식 전하기
  let told=false;for(let i=0;i<12&&!told;i++){told=await H("h.bring('tester','lead','시험 결과가 나왔습니다')");await run(200);}assert(told);let met=false;for(let i=0;i<30&&!met;i++){await run(60);met=await H("!!s.folk.find(p=>p.id==='tester').errand?.told");}assert(met,'그 사람에게 가서 전함');
  }if(part===1){
  // 겹치지 않음
  let hit=0;for(let i=0;i<60;i++){await run(20);hit+=await H('(()=>{let n=0;const f=s.folk.filter(p=>!p.away);for(const p of f)for(const q of f)if(p!==q&&Math.abs(p.g.position.y-q.g.position.y)<.6&&Math.hypot(p.g.position.x-q.g.position.x,p.g.position.z-q.g.position.z)<.3)n++;return n;})()');}assert.equal(hit,0,'사람끼리 겹침');
  }else{
  // 직원 카드: 같은 건물의 그 사람
  await H('(()=>{const c=document.createElement("canvas");c.id="camT";c.style.cssText="width:320px;height:200px";document.body.append(c);window.camSay=null;h.cam(c,"risk",x=>window.camSay=x)})()');await page.waitForFunction(()=>window.camSay);assert.match(await page.evaluate(()=>window.camSay.place),/^(1층|2층|지하|마당)/);
  assert(await page.evaluate(()=>{const c=document.querySelector('#camT'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,s=new Set();for(let i=0;i<d.length;i+=4*97)s.add(d[i]>>3<<10|d[i+1]>>3<<5|d[i+2]>>3);return s.size;})>12,'화면이 비어 있음');await page.evaluate(()=>{const c=document.querySelector('#camT');c.toBlob;document.querySelector('#hqFloors').house.cam(c,'');});
  // 가구: 놓으면 저장되고 자리도 바꿀 수 있음
  /* 예전 저장본도 프로필 · 꾸미기 · 사옥이 같은 그림을 씀 */{const f=page.frames().find(f=>/app\/hq\//.test(f.url()));assert.deepEqual(await f.evaluate("[oldFace({hair:'curl',skin:3,top:'tee'},1),oldFace({pic:null,f:1,hair:'bob'},0),oldFace({pic:7},1)].map(s=>[s.pic!=null,!!s.f,s.top||''])"),[[true,false,'tee'],[true,true,''],[true,false,'']]);assert(await f.evaluate('folk.every((p,i)=>!!p.faceM&&people[i].pic!=null)'),'그림 얼굴');}
  await H('h.edit()');assert.equal(await H('h.editing()'),true);const n=await H('s.items.length');await H("s.add('tonet')");assert.equal(await H('s.items.length'),n+1);assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem('partisan.hq.items'))).list.length,n+1);await page.screenshot({path:out+'/studio-edit.png'});await H("s.setMode('view')");
  const seat=await H('h.seats()[0]');assert(seat.no);assert.equal(await H('h.sit(a,"audit")',seat.id),seat.no);assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem('partisan.hq.homes'))).audit,seat.id);
  // 사람을 누르면 그 직원 카드가 열리고 같은 자리를 비춤
  await page.evaluate(()=>document.querySelector('.studio iframe').contentWindow.hqTell('open','risk'));await page.locator('#staffCard').waitFor();await page.waitForFunction(()=>/^(1층|2층|지하|마당)/.test(document.querySelector('#staffCam b').textContent));await page.screenshot({path:out+'/studio-card.png'});await page.locator('#staffCard [data-close]').first().click();
  // 마우스: 왼쪽 끌기는 이동, 오른쪽 끌기는 돌리기. 강아지를 누르면 반김
  {const st=()=>page.evaluate(()=>{const s=document.querySelector('.studio iframe').contentWindow.stage;return{az:s.cam.az,x:s.cam.x,z:s.cam.z}}),box=await page.locator('.studio iframe').boundingBox(),X=box.x+box.width*.3,Y=box.y+box.height*.35,drag=async button=>{await page.mouse.move(X,Y);await page.mouse.down({button});for(let i=1;i<6;i++)await page.mouse.move(X+i*18,Y+i*4);await page.mouse.up({button});await page.waitForTimeout(400)},till=(f,v,m)=>page.waitForFunction(([f,v])=>{const c=document.querySelector('.studio iframe').contentWindow.stage.cam;return f?Math.hypot(c.x-v.x,c.z-v.z)>.5:Math.abs(c.az-v.az)>3},[f,v],{timeout:20000}).catch(()=>assert.fail(m));
   await page.evaluate(()=>{const s=document.querySelector('.studio iframe').contentWindow.stage;s.snap(3)});await page.waitForTimeout(400);
   const a=await st();await drag('left');await till(1,a,'왼쪽 끌기는 이동');const b=await st();assert(Math.abs(b.az-a.az)<.5,'왼쪽 끌기에 돌아감');await drag('right');await till(0,b,'오른쪽 끌기는 돌리기');
   assert(await page.evaluate(()=>{const s=document.querySelector('.studio iframe').contentWindow.stage;s.dogHi();return s.dog.joy>0&&!!s.dog.g}),'강아지');}
  // 사옥 안에서 누르면 기능이 창으로 뜨고, 닫으면 사옥으로 돌아옴
  for(const [k,t] of [['meet','회의'],['flow','매매 순서'],['log','기록'],['taught','기조'],['acct','계좌']]){await page.evaluate(k=>document.querySelector('.studio iframe').contentWindow.hqTell('spot',k),k);await page.locator('#hallPop').waitFor();await page.waitForFunction(k=>document.querySelector('#hallPop').dataset.kind===k,k);assert((await page.locator('#hallPopName').textContent()).includes(t),k);assert((await page.locator('#hallBody').innerText()).trim().length>2,k+' 창이 비어 있음');}
  await page.keyboard.press('Escape');await page.locator('#hallPop').waitFor({state:'hidden'});
  // 회의 화면은 회의가 있을 때만 켜짐. 유리문으로 회의실에 들어감
  {const f=page.frames().find(f=>/app\/hq\//.test(f.url()));assert.deepEqual(await f.evaluate("(()=>{board(null);const off=!SCREEN.meet;board({id:'x',name:'가상 알파',busy:['차트'],said:[{who:'차트',say:'찬성'}],line:[1,2,3,4,5,6,7]});paintScreen();const on=SCREEN.meet.name;board(null);return[off,on,items.some(i=>i.t==='screen'),SPOTS.every(s=>s.at())]})()"),[true,'가상 알파',true,true]);
   // 겹친 옷: 모든 점의 몫은 1이고 관절 가까이는 두 뼈를 따라감
   assert(await f.evaluate("folk.every(p=>{const m=[];p.g.traverse(o=>o.isSkinnedMesh&&m.push(o));return m.length&&m.every(o=>{const w=o.geometry.attributes.skinWeight;let two=0;for(let i=0;i<w.count;i++){const s=w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i);if(!(Math.abs(s-1)<.001))return false;two+=w.getX(i)<.99}return two>0})})"),'이음새');
   // 다듬기: 얼굴 · 몸 막대가 저장되고, 다리 길이가 바뀌어도 발은 바닥에 닿음. 처음으로 되돌리기
   assert.deepEqual(await f.evaluate("(()=>{openPeople(1);const sh=people[1].fs;slide('fs','es',40,true);slide('fs','tone',80,true);slide('bs','ll',50,true);const s=JSON.parse(localStorage.getItem('partisan.hq.people'))[STAFF[1][2]],p=pv;p.solo=true;for(let i=0;i<60;i++)p.tick(.03,i*.03);p.g.updateMatrixWorld(true);const y=p.leg.map(l=>+(l[2].getWorldPosition(V()).y-p.g.position.y).toFixed(2)),r=[s.fs.es,s.fs.tone,s.bs.ll,y.every(v=>v>.04&&v<.09),skinOf(people[1])===toneAt(80)];slide('fs','es',0,true);r.push('es' in people[1].fs);wear({fs:undefined,bs:undefined});r.push(!!people[1].fs);return r})()"),[40,80,50,true,true,false,false]);
   // 얼굴 넣기: 우리 얼굴로 만든 세 칸 그림을 넣으면 네 칸으로 저장되고, 지우면 원래 얼굴로 돌아감
   assert.deepEqual(await f.evaluate("(async()=>{const i=new Image();i.src='face/31.webp';await i.decode();const c=document.createElement('canvas');c.width=2100;c.height=900;const g=c.getContext('2d');g.fillStyle='#ff00ff';g.fillRect(0,0,2100,900);for(let k=0;k<3;k++)g.drawImage(i,600*(k+1),0,600,660,60+690*k,120,600,660);const b=await new Promise(r=>c.toBlob(r));setWho(2);faceOpen();await faceIn(new File([b],'a.png',{type:'image/png'}));const n=got.list.length;faceAdd();for(let k=0;k<100&&people[2].pic!==faces[0]?.id;k++)await new Promise(r=>setTimeout(r,50));const id=people[2].pic,saved=JSON.parse(localStorage.getItem('partisan.hq.faces')).length;const im=new Image();im.src=faces[0].img;await im.decode();faceDrop(id);const r=[n,typeof id,saved,im.width,im.height,typeof people[2].pic,JSON.parse(localStorage.getItem('partisan.hq.faces')).length];setMode('view');return r})()"),[3,'string',1,2400,660,'number',0]);}
  // 휴대폰
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(600);assert(await page.evaluate(()=>document.documentElement.scrollWidth)<=390);assert(await H('document.querySelector(".studio iframe").contentDocument.documentElement.scrollWidth<=390'));await page.screenshot({path:out+'/studio-phone.png'});}
  await c.close();};
 try{await Promise.all([1,2].map(go));assert.deepEqual(errors,[]);console.log('STUDIO PASS');}finally{await browser.close();web.close();}
})().catch(e=>{console.error(e);process.exit(1);});
