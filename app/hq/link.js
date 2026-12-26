/* 새 사옥 8/9 — 프로그램과 잇기: 직원이 하는 일, 회의, 퇴근, 말풍선, 직원 카드 화면, 고성 천진 날씨 */
'use strict';
const HOST=(()=>{try{return parent!==window&&parent.PartisanStudio?parent:null}catch{return null}})();
/* 사람 */
const manOf=id=>folk.find(p=>p.id===id),LVN={0:'지하',1:'1층',2:'2층',4:'마당'};
let crewSeen=false,goals={},onMusic=false,trade_=false;
function hire(o){const like=STAFF.find(s=>s[2]===o.mate)||STAFF[0],pre=like[1].split('_')[0],home=items.find(i=>i.id.startsWith(pre+'_')&&T[i.t].chair&&!STAFF.some(s=>s[1]===i.id))?.id||items.find(i=>i.lv===1&&T[i.t].chair&&!STAFF.some(s=>s[1]===i.id))?.id||'';let h=7;for(const c of o.id)h=(h*31+c.charCodeAt(0))>>>0;
  const f=h%FACES.length===NOFACE?9:h%FACES.length,suits=officeOf(FACES[f].f),sp=oldFace(newFit(wardrobe[o.id]),f)||{...FACES[f],...suits[(h>>5)%suits.length][1],body:'norm',tall:1};STAFF.push([o.name,home,o.id]);people.push(sp);const p=new Person(sp);p.id=o.id;p.home=home;p.tr=TRAIT0;scene.add(p.g);folk.push(p);if(!home||!p.sitOn({id:home,n:0},true)){const s=near(1,11,18.5)||[11,19];p.g.position.set(X(s[0]),p.y0,Z(s[1]));p.mode='idle'}p.left=9;return p}
function leave(p){const i=folk.indexOf(p);p.unpair();p.under?.off();scene.remove(p.g);folk.splice(i,1);STAFF.splice(i,1);people.splice(i,1);if(who>=folk.length)who=0}
const tableSeats=()=>{const t=items.find(i=>i.lv===2&&i.t==='meet');return t?items.filter(i=>i.lv===2&&T[i.t].sit&&Math.hypot(i.x-t.x,i.z-t.z)<Math.hypot(T[t.t].w,T[t.t].d)/2+.9).map(i=>i.id):[]};
/* 직원 목록을 받아 하는 일을 정함. market 이면 장중이라 쉬러 나가지 않음 */
function staff(list,g={},market=false){
  goals=g;trade_=!!market;if(market)openDay=kstNow().getUTCDate();const seats=tableSeats(),ids=new Set(list.map(o=>o.id));for(const p of[...folk])if(!ids.has(p.id))leave(p);
  for(const o of list){const p=manOf(o.id)||hire(o),i=folk.indexOf(p),was=p.duty;STAFF[i][0]=o.name;p.info=o;
    const D=o.off?'off':g[o.id]&&g[o.id].at!=='desk'?'meet':o.work||o.on||o.desk?'work':!o.rest&&market&&o.id!=='boss'?'work':null;
    if(D==='meet'){if(!seats.includes(p.chairAt)||folk.some(q=>q!==p&&q.chairAt===p.chairAt))p.chairAt=seats.find(s=>!folk.some(q=>q!==p&&q.chairAt===s))||null}else p.chairAt=null;
    if(o.by&&p.byAt!==o.by&&manOf(o.by)){p.byAt=o.by;p.errand={to:o.by,text:''};p.left=Math.min(p.left,.5)}else if(!o.by)p.byAt='';
    if(D!==was||!crewSeen){p.duty=D;if(!crewSeen&&D&&p.nite){unbed(p);if(D==='work'&&byId(p.home))p.sitOn({id:p.home,n:0},true)}
      if(!crewSeen){if(D==='off'){p.unpair();p.seat=null;p.sitK=0;p.path=null;p.away=true;p.g.visible=false}else if(D==='meet'&&p.chairAt)p.sitOn({id:p.chairAt,n:0},true)}
      else if(p.away&&D!=='off'){if(!p.trip)comes(p,D==='meet')}
      else if(D==='meet'||D==='off'||D==='work'&&(p.mode!=='sit'||p.seat?.id!==p.home))p.left=D==='off'?rnd()*8:rnd()*1.5}
  }crewSeen=true;$('goLate').hidden=!HOST;if(!$('late').hidden)lates();
}
/* 소식 전하러 가기 */
function bring(id,to,text){const p=manOf(id),h=manOf(to);if(!p||!h||p.errand||p.away||h.away||p.path||h.path||p.duty==='meet'||h.duty==='meet'||h.mode!=='sit')return false;p.errand={to,text:String(text).split('\n')[0].slice(0,70)};p.left=0;return true}
/* 말풍선: 지금 하는 일과 방금 한 보고만. 손을 올리면 이름 */
const bubs=new Map();let over=null;
function says(){const W=innerWidth,Q=innerHeight,put=[],live_=mode==='view'&&!tw&&VIEWS[view].open,L=[];
  for(const p of folk){const o=p.info,g=goals[p.id],vote=g?.at==='seat'&&g.bubble&&!['work','ask','none'].includes(g.bubble)?g.bubble:'',told=p.errand?.told?p.errand.text:'',own=told||vote||(o?.on?o.text:''),w=own?null:p.word,text=own||w?.text||'';if(live_&&p.g.visible&&!p.away&&(text||HOST&&over===p))L.push([p,text,told||vote?3:own?2:w?w.mind?.5:1.5:1,w])}
  L.sort((a,b)=>b[2]-a[2]);const keep_=new Set();
  for(const[p,text,,w]of L){let e=bubs.get(p.id);if(!e){e=document.createElement('span');e.className='say';$('tags').append(e);bubs.set(p.id,e)}const cl='say'+(w?w.mind?' mind':' talk':'');if(e.className!==cl){e.className=cl;e.h_=''}const h=`${HOST?`<b>${esc(p.info?.name||STAFF[folk.indexOf(p)][0])}</b>`:''}${text?esc([...text].slice(0,38).join('')+([...text].length>38?'…':'')):''}`;if(e.h_!==h){e.innerHTML=e.h_=h;e.w_=e.offsetWidth;e.k_=e.offsetHeight}
    const v=p.g.position.clone();v.y+=(p.sitK>.5?1.5:1.95)*p.k;v.project(camera);const x=THREE.MathUtils.clamp((v.x+1)/2*W-e.w_/2,6,W-e.w_-70),y=(1-v.y)/2*Q-e.k_-(w?w.mind?19:12:6);if(y<8||y>Q-110||Math.abs(v.x)>1||put.some(o=>x<o[0]+o[2]+4&&x+e.w_+4>o[0]&&y<o[1]+o[3]+3&&y+e.k_+3>o[1]))continue;put.push([x,y,e.w_,e.k_]);e.style.transform=`translate(${x|0}px,${y|0}px)`;if(w)e.style.setProperty('--tx',THREE.MathUtils.clamp((v.x+1)/2*W-x,12,e.w_-12)+'px');e.style.opacity=1;keep_.add(p.id)}
  for(const[id,e]of bubs)if(!keep_.has(id))e.style.opacity=0;SAYBOX=put}
let SAYBOX=[];
/* 직원 카드: 그 사람이 있는 자리를 같은 건물에서 비춤 */
const cams=new Map();
const MODES={dress:'옷 갈아입는 중',brew:'커피 내리는 중',water:'식물에 물 주는 중',read:'책 읽는 중',stretch:'몸 푸는 중',talk:'이야기하는 중',groove:'음악 듣는 중',wash:'손 씻는 중',pet:'강아지를 쓰다듬는 중',fetch:'강아지와 공놀이하는 중',phone:'휴대폰 보는 중',attend:'대표실에 와 있는 중',push:'의자 옮기는 중'};
function placeOf(p){const lv=p.lvNow(),[x,z]=p.where();if(lv===4||z>25||z<0||x<0||x>22)return'마당';let b='',bd=1e9;for(const t of TAGS)if(t.lv===lv){const d=Math.hypot(t.p.x+11-x,t.p.z+13-z);if(d<bd){bd=d;b=t.e.textContent}}return`${LVN[lv]} ${b}`}
function doing(p){const d=doing_(p);if(p.word&&!p.info?.on)Object.assign(d,{say:p.word.text,mind:p.word.mind});return d}
function doing_(p){if(p.away&&p.trip)return{place:'밖',text:'점심 먹으러 나감'};if(p.away)return{place:'집',text:p.info?.call?'전화 받는 중':HOUSE1?.id===p.id?HOUSE1.text:'쉬는 중',home:true};const lie=p.mode==='sit'&&byId(p.seat?.id)&&T[byId(p.seat.id).t].lie;return{place:placeOf(p),text:p.sum&&!p.sum.at?p.path&&!p.fn_?'대표실로 가는 중':'대표가 부른 것을 보는 중':p.fn_&&!p.fn_.own?'휴대폰 확인하는 중':p.path?p.duty==='off'?'퇴근하는 중':p.duty==='meet'?'회의실로 가는 중':p.errand?'소식 전하러 가는 중':p.push_?'의자 옮기는 중':p.box?'택배 옮기는 중':p.pack?.call<0&&p.pack.st==='porch'?'택배 받으러 가는 중':'걸어가는 중':lie?lie.bed?'자는 중':'햇볕 쬐는 중':p.wet&&p.mode==='sit'?'자쿠지에서 쉬는 중':p.asleep&&p.mode==='sit'?'눈 붙이는 중':p.mode==='sit'?p.duty==='meet'?'회의 중':p.seat?.id===p.home?'':'쉬는 중':p.mode==='use'?USING[p.u?.k]||'':MODES[p.mode]||''}}
function cam_(c,id,tell){if(id)cams.set(c,{id,tell,at:0,tick:0});else cams.delete(c)}
function filmed(dt,alone){for(const[c,o]of cams){o.tick-=dt;if(o.tick>0)continue;o.tick=soft?.07:.04;const p=manOf(o.id);if(!p||!c.isConnected){cams.delete(c);continue}const w0=c.clientWidth,h0=c.clientHeight;if(!w0||!h0)continue;
    const R=renderer.getPixelRatio(),k=Math.max(soft?1:2,Math.min(3,c.ownerDocument.defaultView.devicePixelRatio||1)),w=Math.min(soft?640:1280,Math.round(w0*k)),h=Math.round(w*h0/w0);if(c.width!==w||c.height!==h){c.width=w;c.height=h}
    if(renderer.domElement.width<w||renderer.domElement.height<h)renderer.setSize(Math.max(w,900)/R,Math.max(h,600)/R,false);
    const was_={...cam},st=[open,lift,bas],pos=camera.position.clone(),q=camera.quaternion.clone(),box=[camera.left,camera.right,camera.top,camera.bottom,camera.zoom],lv=p.away&&!p.trip?9:p.lvNow(),ink=INK.value.clone(),P=p.g.position;
    const hm=lv===9?homeFor(p):null;if(hm){const m=hm.man.g.position;Object.assign(cam,{h:4.35,el:26,az:-36,x:m.x*.45,y:Y0+1.02,z:m.z*.45,near:.6});open=lift=bas=0}else{Object.assign(cam,{h:4.3,el:27,az:-34,x:P.x,y:P.y+.85,z:P.z,near:0});open=lv===4?0:1;lift=lv===1||lv===0?1:0;bas=lv===0?1:0}
    place();const a=w/h;camera.left=-50*a;camera.right=50*a;camera.top=50;camera.bottom=-50;camera.updateProjectionMatrix();doors(0);{const n=Math.max(2,1.9*w/w0,inkW(h,cam.h));INK.value.set(n/w,n/h)};if(alone&&!hm)renderer.shadowMap.needsUpdate=true;
    renderer.setViewport(0,0,w/R,h/R);renderer.setScissor(0,0,w/R,h/R);renderer.setScissorTest(true);const wet=FALL.map(m=>m.visible),px=fallU.px.value;if(lv!==4)FALL.forEach(m=>m.visible=false);else fallU.px.value=cam.h/h0*1.1;filming=true;if(hm)homeShot(p,.07,()=>renderer.render(scene,camera));else renderer.render(scene,camera);filming=false;FALL.forEach((m,i)=>m.visible=wet[i]);fallU.px.value=px;const D=renderer.domElement;c.getContext('2d').drawImage(D,0,D.height-h,w,h,0,0,w,h);renderer.setScissorTest(false);renderer.setViewport(0,0,D.width/R,D.height/R);
    Object.assign(cam,was_);[open,lift,bas]=st;INK.value.copy(ink);camera.position.copy(pos);camera.quaternion.copy(q);[camera.left,camera.right,camera.top,camera.bottom,camera.zoom]=box;wooded();camera.updateProjectionMatrix();if(!alone)doors(0);
    o.at-=.07;if(o.at<=0){o.at=.5;o.tell?.(doing(p))}}}
/* 날씨: 고성 천진의 지금 날씨와 어제부터 내일까지의 시간별 예보. 못 받으면 세 시간 안의 마지막 값, 그것도 없으면 시각만 */
async function air(){if(!HOST||document.hidden)return;let d=null;try{const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${PLACE[0]}&longitude=${PLACE[1]}&current=temperature_2m,weather_code,cloud_cover,wind_speed_10m,snow_depth&hourly=temperature_2m,precipitation_probability,weather_code&past_days=1&forecast_days=2&wind_speed_unit=ms&timezone=Asia%2FSeoul`,{credentials:'omit',referrerPolicy:'no-referrer'}),j=await r.json(),c=j.current,H=j.hourly||{},n=v=>Number.isFinite(v)?v:null,t0=Date.parse(H.time?.[0]+'+09:00'),row=L=>Array.isArray(L)?L.slice(0,96).map(n):[];if(n(c.weather_code)!=null){d={code:c.weather_code,cloud:(n(c.cloud_cover)??15)/100,wind:n(c.wind_speed_10m)??2,temp:n(c.temperature_2m),depth:n(c.snow_depth)??0,hr:Number.isFinite(t0)?{at:t0,T:row(H.temperature_2m),P:row(H.precipitation_probability),C:row(H.weather_code)}:null};store.set('sky',{at:Date.now(),d})}}catch{}
  if(!d){const s=store.get('sky');if(s&&Date.now()-s.at<108e5)d=s.d;else if(SKY.code!=null)d={code:0,cloud:.15,wind:2,temp:null,depth:0,hr:null}}if(d){if(SKY.code==null)NOWSKY.first=true;weather(d)}outward('sky',{...SKY,hr:null,known:!!d})}
