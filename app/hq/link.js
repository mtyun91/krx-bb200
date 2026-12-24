/* 새 사옥 8/9 — 프로그램과 잇기: 직원이 하는 일, 회의, 퇴근, 말풍선, 직원 카드 화면, 고성 천진 날씨, 강아지 */
'use strict';
const HOST=(()=>{try{return parent!==window&&parent.PartisanStudio?parent:null}catch{return null}})();
/* 사람 */
const manOf=id=>folk.find(p=>p.id===id),LVN={0:'지하',1:'1층',2:'2층',4:'마당'};
let crewSeen=false,goals={},onMusic=false;
function hire(o){const like=STAFF.find(s=>s[2]===o.mate)||STAFF[0],pre=like[1].split('_')[0],home=items.find(i=>i.id.startsWith(pre+'_')&&T[i.t].chair&&!STAFF.some(s=>s[1]===i.id))?.id||items.find(i=>i.lv===1&&T[i.t].chair&&!STAFF.some(s=>s[1]===i.id))?.id||'';let h=7;for(const c of o.id)h=(h*31+c.charCodeAt(0))>>>0;
  const f=h%FACES.length,sp=wardrobe[o.id]||{...FACES[f],...OFFICE[(h>>5)%OFFICE.length][1],body:'norm',tall:1};STAFF.push([o.name,home,o.id]);people.push(sp);const p=new Person(sp);p.id=o.id;p.home=home;p.tr=TRAIT0;scene.add(p.g);folk.push(p);if(!home||!p.sitOn({id:home,n:0},true)){const s=near(1,11,18.5)||[11,19];p.g.position.set(X(s[0]),p.y0,Z(s[1]));p.mode='idle'}p.left=9;return p}
function leave(p){const i=folk.indexOf(p);p.unpair();scene.remove(p.g);folk.splice(i,1);STAFF.splice(i,1);people.splice(i,1);if(who>=folk.length)who=0}
const tableSeats=()=>{const t=items.find(i=>i.lv===2&&i.t==='meet');return t?items.filter(i=>i.lv===2&&T[i.t].sit&&Math.hypot(i.x-t.x,i.z-t.z)<Math.hypot(T[t.t].w,T[t.t].d)/2+.9).map(i=>i.id):[]};
/* 직원 목록을 받아 하는 일을 정함. market 이면 장중이라 쉬러 나가지 않음 */
function staff(list,g={},market=false){
  goals=g;const seats=tableSeats(),ids=new Set(list.map(o=>o.id));for(const p of[...folk])if(!ids.has(p.id))leave(p);
  for(const o of list){const p=manOf(o.id)||hire(o),i=folk.indexOf(p),was=p.duty;STAFF[i][0]=o.name;p.info=o;
    const D=o.off?'off':g[o.id]&&g[o.id].at!=='desk'?'meet':o.work||o.on?'work':!o.rest&&market&&o.id!=='boss'?'work':null;
    if(D==='meet'){if(!seats.includes(p.chairAt)||folk.some(q=>q!==p&&q.chairAt===p.chairAt))p.chairAt=seats.find(s=>!folk.some(q=>q!==p&&q.chairAt===s))||null}else p.chairAt=null;
    if(o.by&&p.byAt!==o.by&&manOf(o.by)){p.byAt=o.by;p.errand={to:o.by,text:''};p.left=Math.min(p.left,.5)}else if(!o.by)p.byAt='';
    if(D!==was||!crewSeen){p.duty=D;
      if(!crewSeen){if(D==='off'){p.unpair();p.seat=null;p.sitK=0;p.path=null;p.away=true;p.g.visible=false}else if(D==='meet'&&p.chairAt)p.sitOn({id:p.chairAt,n:0},true)}
      else if(p.away&&D!=='off'){const q=near(4,11+(rnd()-.5)*2,40.5)||[11,40];p.away=false;p.path=null;p.seat=null;p.sitK=0;p.g.visible=true;p.g.position.set(X(q[0]),elev(...q,-3,1)||0,Z(q[1]));p.g.rotation.y=Math.PI;p.mode='idle';p.out='x';p.left=.2+rnd()*2}
      else if(D==='meet'||D==='off'||D==='work'&&(p.mode!=='sit'||p.seat?.id!==p.home))p.left=D==='off'?rnd()*8:rnd()*1.5}
  }crewSeen=true;
}
/* 소식 전하러 가기 */
function bring(id,to,text){const p=manOf(id),h=manOf(to);if(!p||!h||p.errand||p.away||h.away||p.path||h.path||p.duty==='meet'||h.duty==='meet'||h.mode!=='sit')return false;p.errand={to,text:String(text).split('\n')[0].slice(0,70)};p.left=0;return true}
/* 말풍선: 지금 하는 일과 방금 한 보고만. 손을 올리면 이름 */
const bubs=new Map();let over=null;
function says(){if(!HOST)return;const W=innerWidth,Q=innerHeight,put=[],live_=mode==='view'&&!tw&&VIEWS[view].open,L=[];
  for(const p of folk){const o=p.info,g=goals[p.id],vote=g?.at==='seat'&&g.bubble&&!['work','ask','none'].includes(g.bubble)?g.bubble:'',told=p.errand?.told?p.errand.text:'',text=told||vote||(o?.on?o.text:'');if(live_&&p.g.visible&&!p.away&&(text||over===p))L.push([p,text,told||vote?2:1])}
  L.sort((a,b)=>b[2]-a[2]);const keep_=new Set();
  for(const[p,text]of L){let e=bubs.get(p.id);if(!e){e=document.createElement('span');e.className='say';$('tags').append(e);bubs.set(p.id,e)}const h=`<b>${esc(p.info?.name||STAFF[folk.indexOf(p)][0])}</b>${text?esc([...text].slice(0,38).join('')+([...text].length>38?'…':'')):''}`;if(e.h_!==h){e.innerHTML=e.h_=h;e.w_=e.offsetWidth;e.k_=e.offsetHeight}
    const v=p.g.position.clone();v.y+=(p.sitK>.5?1.5:1.95)*p.k;v.project(camera);const x=THREE.MathUtils.clamp((v.x+1)/2*W-e.w_/2,6,W-e.w_-70),y=(1-v.y)/2*Q-e.k_-6;if(y<8||y>Q-110||Math.abs(v.x)>1||put.some(o=>x<o[0]+o[2]+4&&x+e.w_+4>o[0]&&y<o[1]+o[3]+3&&y+e.k_+3>o[1]))continue;put.push([x,y,e.w_,e.k_]);e.style.transform=`translate(${x|0}px,${y|0}px)`;e.style.opacity=1;keep_.add(p.id)}
  for(const[id,e]of bubs)if(!keep_.has(id))e.style.opacity=0;SAYBOX=put}
let SAYBOX=[];
/* 직원 카드: 그 사람이 있는 자리를 같은 건물에서 비춤 */
const cams=new Map();
const MODES={brew:'커피 내리는 중',water:'식물에 물 주는 중',read:'책 읽는 중',stretch:'몸 푸는 중',talk:'이야기하는 중',groove:'음악 듣는 중',wash:'손 씻는 중'};
function placeOf(p){const lv=p.lvNow(),[x,z]=p.where();if(lv===4||z>25||z<0||x<0||x>22)return'마당';let b='',bd=1e9;for(const t of TAGS)if(t.lv===lv){const d=Math.hypot(t.p.x+11-x,t.p.z+13-z);if(d<bd){bd=d;b=t.e.textContent}}return`${LVN[lv]} ${b}`}
function doing(p){if(p.away)return{place:'집',text:p.info?.call?'전화 받는 중':'쉬는 중',home:true};const lie=p.mode==='sit'&&byId(p.seat?.id)&&T[byId(p.seat.id).t].lie;return{place:placeOf(p),text:p.path?p.duty==='off'?'퇴근하는 중':p.duty==='meet'?'회의실로 가는 중':p.errand?'소식 전하러 가는 중':'걸어가는 중':lie?lie.bed?'자는 중':'햇볕 쬐는 중':p.mode==='sit'?p.duty==='meet'?'회의 중':p.seat?.id===p.home?'':'쉬는 중':MODES[p.mode]||''}}
function cam_(c,id,tell){if(id)cams.set(c,{id,tell,at:0,tick:0});else cams.delete(c)}
function filmed(dt,alone){for(const[c,o]of cams){o.tick-=dt;if(o.tick>0)continue;o.tick=.07;const p=manOf(o.id);if(!p||!c.isConnected){cams.delete(c);continue}const w0=c.clientWidth,h0=c.clientHeight;if(!w0||!h0)continue;
    const R=renderer.getPixelRatio(),k=Math.min(2,c.ownerDocument.defaultView.devicePixelRatio||1),w=Math.min(760,Math.round(w0*k)),h=Math.round(w*h0/w0);if(c.width!==w||c.height!==h){c.width=w;c.height=h}
    if(renderer.domElement.width<w||renderer.domElement.height<h)renderer.setSize(Math.max(w,900)/R,Math.max(h,600)/R,false);
    const was_={...cam},st=[open,lift,bas],pos=camera.position.clone(),q=camera.quaternion.clone(),box=[camera.left,camera.right,camera.top,camera.bottom,camera.zoom],lv=p.away?9:p.lvNow(),ink=INK.value.clone(),P=p.g.position;
    if(lv===9){Object.assign(cam,{h:22,el:12,az:-24,x:0,y:3.6,z:4,near:.6});open=lift=bas=0}else{Object.assign(cam,{h:4.3,el:27,az:-34,x:P.x,y:P.y+.85,z:P.z,near:0});open=lv===4?0:1;lift=lv===1||lv===0?1:0;bas=lv===0?1:0}
    place();const a=w/h;camera.left=-50*a;camera.right=50*a;camera.top=50;camera.bottom=-50;camera.updateProjectionMatrix();doors(0);INK.value.set(2.4/w,2.4/h);if(alone)renderer.shadowMap.needsUpdate=true;
    renderer.setViewport(0,0,w/R,h/R);renderer.setScissor(0,0,w/R,h/R);renderer.setScissorTest(true);const wet=FALL.map(m=>m.visible),px=fallU.px.value;if(lv!==4&&lv!==9)FALL.forEach(m=>m.visible=false);else fallU.px.value=cam.h/h0*1.1;renderer.render(scene,camera);FALL.forEach((m,i)=>m.visible=wet[i]);fallU.px.value=px;const D=renderer.domElement;c.getContext('2d').drawImage(D,0,D.height-h,w,h,0,0,w,h);renderer.setScissorTest(false);renderer.setViewport(0,0,D.width/R,D.height/R);
    Object.assign(cam,was_);[open,lift,bas]=st;INK.value.copy(ink);camera.position.copy(pos);camera.quaternion.copy(q);[camera.left,camera.right,camera.top,camera.bottom,camera.zoom]=box;wooded();camera.updateProjectionMatrix();if(!alone)doors(0);
    o.at-=.07;if(o.at<=0){o.at=.5;o.tell?.(doing(p))}}}
/* 날씨: 고성 천진의 지금 날씨. 못 받으면 세 시간 안의 마지막 값, 그것도 없으면 시각만 */
async function air(){if(!HOST||document.hidden)return;let d=null;try{const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${PLACE[0]}&longitude=${PLACE[1]}&current=temperature_2m,weather_code,cloud_cover,wind_speed_10m,snow_depth&wind_speed_unit=ms&timezone=Asia%2FSeoul`,{credentials:'omit',referrerPolicy:'no-referrer'}),c=(await r.json()).current,n=v=>Number.isFinite(v)?v:null;if(n(c.weather_code)!=null){d={code:c.weather_code,cloud:(n(c.cloud_cover)??15)/100,wind:n(c.wind_speed_10m)??2,temp:n(c.temperature_2m),depth:n(c.snow_depth)??0};store.set('sky',{at:Date.now(),d})}}catch{}
  if(!d){const s=store.get('sky');if(s&&Date.now()-s.at<108e5)d=s.d;else if(SKY.code!=null)d={code:0,cloud:.15,wind:2,temp:null,depth:0}}if(d){if(SKY.code==null)NOWSKY.first=true;weather(d)}outward('sky',{...SKY,known:!!d})}
/* 강아지: 1층을 돌아다니고, 곁에 와서 앉고, 낮잠을 잠 */
const dog={mode:'sit',left:3,v:0,t:0,legs:[]};
function dogMake(){const C='#f6efe2',D='#e6d8c0',K='#2c2e33',g=dog.g=new THREE.Group(),part=(p,x,y,z,f)=>{const b=new Batch();f(at(b,0,0,0),b);const m=b.build(),s=m.children[0];s.material=skinM;m.add(new THREE.Mesh(s.geometry,INKP));m.position.set(x,y,z);p.add(m);return m},ball=(b,r,x,y,z,sx,sy,sz,c)=>b.add(new THREE.SphereGeometry(r,14,10),new THREE.Matrix4().makeScale(sx,sy,sz).setPosition(x,y,z),c,0);
  dog.body=part(g,0,.2,0,(_,b)=>{ball(b,.1,0,.02,.07,1,1,1.05,C);ball(b,.1,0,.015,-.04,.98,.98,1.25,C);ball(b,.075,0,.05,.13,.9,1,.8,'#ffffff')});
  dog.head=part(dog.body,0,.12,.17,(_,b)=>{ball(b,.088,0,.03,0,1,.95,.98,C);ball(b,.044,0,.004,.075,1,.8,1.05,'#ffffff');ball(b,.014,0,.016,.12,1.1,.8,.8,K);for(const s of[-1,1]){ball(b,.0105,s*.036,.044,.078,1,1.15,.6,K);ball(b,.045,s*.082,.03,-.008,.42,1.15,.8,D)}});
  dog.tail=part(dog.body,0,.07,-.15,(_,b)=>{ball(b,.034,0,.035,-.012,.85,1.6,.85,C)});
  dog.legs=[[-.052,.095],[.052,.095],[-.052,-.1],[.052,-.1]].map(([x,z])=>part(g,x,.17,z,(_,b)=>{b.add(new THREE.CapsuleGeometry(.026,.1,4,10),new THREE.Matrix4().setPosition(0,-.076,0),C,0);ball(b,.03,0,-.143,.012,1,.72,1.25,'#ffffff')}));
  dog.at=near(1,12.5,18.6)||[12.5,18.6];dog.a=.6;scene.add(g)}
function dogRun(dt){if(!dog.g)dogMake();const d=dog,g=d.g;d.t+=dt;d.left-=dt;let go=0;
  if(d.path){const n=d.path[d.i],dx=n[0]-d.at[0],dz=n[1]-d.at[1],e=Math.hypot(dx,dz);if(e<.12){if(++d.i>=d.path.length){d.path=null;d.mode=d.next;d.left=d.next==='nap'?60+rnd()*90:8+rnd()*22}}else{const w=Math.atan2(dx,dz);let q=(w-d.a+9.4248)%6.2832-3.1416;d.a+=q*Math.min(1,dt*6);let ahead=false;for(const p of folk){if(p.away||p.lvNow()!==1||p.sitK>.5)continue;const[x,z]=p.where(),ex=x-d.at[0],ez=z-d.at[1],r=Math.hypot(ex,ez);if(r<.75&&(ex*Math.sin(d.a)+ez*Math.cos(d.a))/r>.3)ahead=true}go=ahead||Math.abs(q)>1.2?0:.85}}
  else if(d.left<=0){const r=rnd(),L=folk.filter(p=>!p.away&&!p.path&&p.lvNow()===1),h=L[rnd()*L.length|0],to=r<.5&&h?near(1,h.where()[0]+(rnd()-.5)*1.6,h.where()[1]+(rnd()-.5)*1.6,1.4,.3):near(1,2+rnd()*18,2+rnd()*22,1.4,.3),p=to&&route(1,d.at,to);if(p){d.path=p;d.i=Math.min(1,p.length-1);d.next=r<.5?'sit':r<.75?'look':'nap'}d.left=2}
  d.v+=(go-d.v)*Math.min(1,dt*5);const nx=d.at[0]+Math.sin(d.a)*d.v*dt,nz=d.at[1]+Math.cos(d.a)*d.v*dt;if(room(1,nx,nz)>.12)d.at=[nx,nz];else if(d.path){const n=d.path[d.i];d.at=[d.at[0]+(n[0]-d.at[0])*dt,d.at[1]+(n[1]-d.at[1])*dt]}d.ph=(d.ph||0)+d.v*dt*17;
  const m=d.path?'walk':d.mode,s=m==='sit'?1:0,l=m==='nap'?1:0;d.s=(d.s||0)+(s-(d.s||0))*Math.min(1,dt*4);d.l=(d.l||0)+(l-(d.l||0))*Math.min(1,dt*3);const b=Math.min(1,d.v/.5);
  g.position.set(X(d.at[0]),Y0+.012,Z(d.at[1]));g.rotation.y=d.a;d.body.position.y=.2-d.l*.108-d.s*.035+Math.abs(Math.sin(d.ph))*.012*b+Math.sin(d.t*2)*.002;d.body.rotation.x=-d.s*.52;d.head.rotation.x=d.s*.5+d.l*.35;d.head.rotation.z=d.l*.25+Math.sin(d.t*.5)*.09*(1-d.l)*(1-b);d.head.rotation.y=Math.sin(d.t*.37)*.4*(1-b)*(1-d.l);d.tail.rotation.z=Math.sin(d.t*(9+b*3))*.5*(1-d.l);
  d.legs.forEach((q,i)=>{const f=i===0||i===3?0:Math.PI,back=i>1;q.rotation.x=Math.sin(d.ph+f)*.55*b+d.l*(back?1.5:-1.5)+d.s*(back?-1.1:.05);q.position.y=.17-d.l*.137-(back?d.s*.085:0);q.position.z=(back?-.1:.095)+(back?d.s*.02:0)});g.visible=lift*2>=0&&!(bas>.5)&&(open>.3)}
