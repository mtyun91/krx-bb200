/* 새 사옥 — 책장에서 책 한 권을 빼 읽고 도로 꽂기, 리모컨으로 화면 켜고 끄기.
   책은 책장에 꽂혀 있던 바로 그 책이 빠져나와 손에 들리고, 그 자리는 다 읽고 꽂을 때까지 비어 있음 */
'use strict';
Object.assign(USING,{tome:'책 고르는 중',shelve:'책 도로 꽂는 중',tv:'화면 보는 중'});
Object.assign(HOWS,{tome:['arm','point'],shelve:['arm','cup'],tv:['phone','arm']});
Object.assign(USEFEEL,{tome:'read',shelve:'read'});

/* ── 책 ── tm = {id 책장, lv, t 종류, n·m 책장 덩어리에서 이 책이 차지하는 곳, x·y·z 가운데, w·h·d 크기, c 색, out 빠져 있는지} */
/* 책 한 권만 off 만큼 앞으로 당김. null 이면 책장에서 보이지 않게 */
function slideTome(tm,off){const e=baked[tm.lv]?.userData.tomes?.find(e=>e.id===tm.id),q=baked[tm.lv]?.userData.body,A=cache[tm.t+'*']?.p;if(!e||!q||!A)return;const B=q.attributes.position,o=e.p;for(let j=tm.n;j<tm.m;j+=3){const u=A[j],w=A[j+2]+(off||0);B.array[o+j]=e.x+u*e.c+w*e.d;B.array[o+j+1]=A[j+1]+e.up-(off==null?500:0);B.array[o+j+2]=e.z-u*e.d+w*e.c}B.addUpdateRange(o+tm.n,tm.m-tm.n);B.needsUpdate=true}
/* 가구를 옮겨 다시 묶었을 때도 빠진 자리는 그대로 */
function reTome(lv){for(const p of folk)if(p.tome?.out&&p.tome.lv===lv)slideTome(p.tome,null)}
/* 손이 닿는 높이의 책들 */
function tomesOf(i){F.live=true;try{return shape(i.t).b.filter(b=>b.y>.98&&b.y<1.6&&Math.abs(b.x)<T[i.t].w/2-Math.min(.16,T[i.t].w*.1)&&b.z>-.06&&b.h<.36)}finally{F.live=false}}
const bookcase=i=>i.lv!==0&&wayOf(i)==='book'&&!T[i.t].top&&!folk.some(o=>o.spot===i.id||o.tome?.id===i.id);
HELD.tome={y:[1,0,0],z:[0,1,0],o:[.004,.082,.04],how:'cup'};
HELD.remote={y:FL(.3),z:[0,0,1],o:[.004,.112,.03],how:'phone'};
MADE.remote=b=>{b.box(.042,.15,.014,0,-.075,0,'#3a3f41');b.box(.03,.004,.002,0,.058,.0075,'#c2402f',0);for(let j=0;j<4;j++)for(let k=0;k<2;k++)b.box(.009,.009,.002,(k-.5)*.016,.03-j*.02,.0075,'#cfd6d6',0);b.tube(.011,.002,0,-.052,.0075,'#cfd6d6')};
/* 손에 든 책: 등에서 접히는 두 쪽과, 넘어가는 한 장 */
MADE.book=b=>b.box(.001,.001,.001,0,0,0,'#8c9a86',0);
function volume(tm){const G=new THREE.Group(),c=tm?.c||'#8c9a86',h=tm?.h||.21,w=tm?Math.min(tm.d,.19):.148,th=Math.max(.011,(tm?.w||.03)/2),B=(a,b,d,x,y,z,col,g)=>g.add(new THREE.BoxGeometry(a,b,d),new THREE.Matrix4().setPosition(x,y,z),col,0);
  G.wings=[-1,1].map(s=>{const b=new Batch(),W=w-.01,H=h-.012;b.add(new THREE.BoxGeometry(w,h,.0035),new THREE.Matrix4().setPosition(s*w/2,0,-th+.0018),c,25);B(W,H,th-.0035,s*(W/2+.0005),0,-(th-.0035)/2,'#fbfaf5',b);for(let k=0;k<9;k++)B(k%4===3?W*.5:W*.76,.0035,.0006,s*W*(k%4===3?.38:.51),H*(.36-k*.09),.0004,'#bcc4c1',b);const g=b.build();G.add(g);return g});
  {const b=new Batch();B(th*2,h,.0035,0,0,0,c,b);G.spine=b.build();G.add(G.spine)}{const b=new Batch();B(w-.014,h-.016,.0008,(w-.014)/2,0,0,'#fdfcf8',b);G.leaf=b.build();G.leaf.visible=false;G.add(G.leaf)}G.th=th;G.t=3;return G}
const frameOf=(p,kind,q,v)=>{const H=HELD[kind],s=p.arm[1][2],f=q=>V(-s*q[0],-q[1],-q[2]),y=f(H.y).normalize(),z=f(H.z),x=V().crossVectors(y,z).normalize();q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,V().crossVectors(x,y)));v.copy(f(p.palmAt(kind)))},QA=new THREE.Quaternion(),QB=new THREE.Quaternion(),VA=V(0,0,0),VB=V(0,0,0);
{const take=Person.prototype.take;Person.prototype.take=function(kind){const was=this.pk;take.call(this,kind);if(kind==='book'&&was!=='book'&&this.pm){this.arm[1][3].remove(this.pm);this.pm.traverse(m=>m.geometry?.dispose());this.pm=volume(this.tome?.out?this.tome:null);this.arm[1][3].add(this.pm);this.bf=this.bo=this.tome?.out?0:1}}}
Object.assign(Person.prototype,{
  /* 책장으로 가서 한 권을 빼고, 그 앞에서 읽음 */
  do_book(i){const L=tomesOf(i);if(!L.length)return false;const b=L[rnd()*L.length|0];if(!this.useAt(i,'tome',b.x+.15,4.5,undefined,.47))return false;this.tome={...b,id:i.id,lv:i.lv,t:i.t,out:false};this.todo=[()=>{if(!this.tome?.out)return false;this.stay('read',i.a+Math.PI+(rnd()<.5?-1:1)*(.8+rnd()*.9),22+rnd()*26);this.spot=i.id;return true}];return true},
  /* 다 읽었으면 뺐던 자리에 도로 */
  shelves(){const k=this.tome;if(!k)return false;const i=byId(k.id);if(!k.out||!i||i.t!==k.t){this.untome();return false}if((k.tries=(k.tries||0)+1)<4&&this.useAt(i,'shelve',k.x+.15,3,undefined,.47))return true;this.untome();return false},
  untome(){const k=this.tome;this.tome=null;if(k&&byId(k.id)?.t===k.t)slideTome(k,0)},
  /* 든 책의 펴짐과, 가끔 넘기는 한 장 */
  leafs(dt){const m=this.pm;if(this.pk!=='book'||!m?.wings)return;const on=this.mode==='read'&&!this.path;this.bf=K_((this.bf||0)+(on?dt*1.7:-dt*2.6),0,1);this.bo=K_((this.bo||0)+(on&&this.bf>.55?dt*1.7:-dt*3.4),0,1);frameOf(this,'tome',QA,VA);frameOf(this,'book',QB,VB);const f=smooth(0,1,this.bf),o=smooth(0,1,this.bo);m.quaternion.slerpQuaternions(QA,QB,f);m.position.lerpVectors(VA,VB,f);
    m.wings.forEach((g,k)=>{g.rotation.y=(k?-1:1)*(Math.PI/2+(.2-Math.PI/2)*o)});m.spine.position.z=-m.th*o;m.spine.scale.x=1-.12*o;
    m.t-=dt;const l=m.leaf;if(on&&o>.98&&m.t<0){const u=-m.t/.8;l.visible=u<1;l.rotation.y=-(.24+smooth(0,1,u)*(Math.PI-.48));l.position.z=.004;if(u>=1)m.t=5+rnd()*5}else l.visible=false},
  zaps(){if(this.zap_){if(!this.rm)this.rm=this.attach(0,'remote')}else if(this.rm){this.rm.parent?.remove(this.rm);this.rm.traverse(m=>m.geometry?.dispose());this.rm=null}this.zap_=false}
});
/* 책등을 손끝으로 짚어 가다 한 권의 위를 당겨 빼냄 */
EXTRA.tome=function({u,i,q,w,P,G,S_,E,on}){const k=this.tome;if(!k)return;u.most=.2;const D=k.d+.05,top=k.y+k.h/2,z=k.z+k.d/2,off=.055*smooth(1.85,2.3,q)+(D-.055)*smooth(2.7,3.5,q),tr=smooth(.35,1.45,q),F_=this.dir(.97,0,-.06),Q=this.dir(0,1,0),up=smooth(1.45,1.75,q);
  if(q<2.95)G(1,P(k.x+.26*(1-tr),k.y+k.h*.2+(top+.006-k.y-k.h*.2)*up,z+.004-.016*up+off),E(.08,3,.35),'point');{const c=smooth(3.45,4.35,q),A=P(k.x,k.y,z+off),B=S_(.27,-.1,1.12);B.y+=.07*Math.sin(Math.PI*c);G(1,A.lerp(B,c),smooth(2.35,2.65,q),'cup','tome',F_,Q)}
  if(on&&!k.out&&q>1.85){if(q<3.55)slideTome(k,off);else{slideTome(k,null);k.out=true}}this.head.rotation.x+=((1.5-k.y)*.55+.1)*w;this.head.rotation.y+=(.2-.1*tr)*w;return k.out?'book':undefined};
/* 뺐던 칸 앞에 대고 밀어 넣은 뒤 손끝으로 끝까지 */
EXTRA.shelve=function({u,i,q,w,P,G,S_,E,on}){const k=this.tome;if(!k)return;u.most=.2;const D=k.d+.05,z=k.z+k.d/2,off=D-(D-.03)*smooth(1,1.75,q)-.03*smooth(2.05,2.3,q),F_=this.dir(.97,0,-.06),Q=this.dir(0,1,0);G(1,S_(.27,-.1,1.14).lerp(P(k.x,k.y,z+off),smooth(.1,.95,q)),smooth(0,.35,q)*(1-smooth(1.7,1.95,q)),'cup','tome',F_,Q);if(q>1.65)G(1,P(k.x,k.y+k.h*.12,z+off+.004),smooth(1.75,2.02,q)*(1-smooth(2.45,2.85,q)),'point');
  this.head.rotation.x+=((1.5-k.y)*.55+.1)*w;this.head.rotation.y+=.12*w;if(on&&q>.95){if(k.out){k.out=false;k.back=true}slideTome(k,Math.max(0,off))}if(on&&q>2.4&&k.back)this.tome=null;return k.out?'book':undefined};

/* ── 화면 ── 켜져 있는 것: id → 저절로 꺼질 시각 */
const ON_=new Map(),SHOW={w:1024,h:576,t:9,ch:0,tick:0,c:document.createElement('canvas')};SHOW.c.width=SHOW.w;SHOW.c.height=SHOW.h;SHOW.tex=new THREE.CanvasTexture(SHOW.c);SHOW.tex.colorSpace=THREE.SRGBColorSpace;SHOW.tex.anisotropy=4;
const tvSet=(id,on)=>{if(on){if(![...ON_.values()].some(t=>t>NOW)){SHOW.t=0;SHOW.tick=0}ON_.set(id,NOW+40)}else ON_.delete(id)};
/* 리모컨을 들어 켜고, 보다가 한 번 돌리고, 갈 때는 끔 */
EXTRA.tv=function({u,i,q,w,G,S_,on,wob}){u.step=9;const T_=u.T,A=.35,B=Math.max(5,T_*.55),C=T_-2,aim=t=>smooth(t,t+.55,q)*(1-smooth(t+1.15,t+1.75,q)),k=Math.max(aim(A),aim(B),aim(C)),pr=t=>q>t+.8;this.zap_=q>.15&&q<T_-.05&&w>.05;
  const L=S_(.2,.2,.98),H=S_(.4,.17,1.17),F_=this.dir(.5+.46*k,-.22*(1-k),-.62+.72*k),Q=this.dir(-.35,-.5+.2*k,.8);G(0,L.lerp(H,k),smooth(.05,.5,q)*(1-smooth(T_-.45,T_-.05,q)),'phone','remote',F_,Q);if(k>.8)(this.tap??=[])[0]=[-.12*Math.max(0,Math.sin(q*9)),0];
  if(on){if(pr(A)&&!u.a){u.a=1;tvSet(i.id,true)}if(pr(B)&&!u.b){u.b=1;SHOW.ch++;SHOW.tick=0}if(u.a&&!pr(C))ON_.set(i.id,NOW+4);if(pr(C)&&u.a!==2){u.a=2;tvSet(i.id,false)}}this.head.rotation.y+=wob(.5,.05)*w};
/* 화면에 나오는 것: 지금 이곳의 시각과 실제 날씨가 담긴 풍경. 뉴스나 시세를 지어내지 않음 */
function paintShow(){const S=SHOW,c=S.c.getContext('2d'),{w,h,t}=S,m=minuteNow(),d=kstNow(),day=smooth(330,420,m)*(1-smooth(1050,1140,m)),dusk=Math.max(0,1-Math.abs(m-400)/70,1-Math.abs(m-1080)/80),mix=(a,b,k)=>mixC(a,b,Math.max(0,Math.min(1,k))),gray=(SKY.cloud||0)*.7,ink='#43413c';
  c.fillStyle='#2b2f2d';c.fillRect(0,0,w,h);const u=ez(t/.2),v=ez((t-.18)/.3);if(!calm&&t<.45){c.fillStyle='#fbfaf6';c.fillRect(w/2*(1-u),h/2-3-(h/2-3)*v,w*u,6+(h-6)*v);if(t<.4)return}
  const g=c.createLinearGradient(0,0,0,h*.7),top=mix(mix('#24344d','#a9c9dc',day),'#b9c0c2',gray*day),low=mix(mix(mix('#3b4d66','#eaf1ee',day),'#f1c9a0',dusk*.8),'#dfe2df',gray*day);g.addColorStop(0,top);g.addColorStop(1,low);c.fillStyle=g;c.fillRect(0,0,w,h);
  if(day<.3){c.fillStyle='#f6f1dc';for(let i=0;i<40;i++){const a=.35+.35*Math.sin(t*.8+i*2.3);c.globalAlpha=a*(1-gray)*(1-day);c.beginPath();c.arc((i*197)%w,(i*83)%(h*.42),1.6+i%3*.6,0,7);c.fill()}c.globalAlpha=1}
  {const k=day>.3?(m-360)/720:((m+1440-1080)%1440)/720,x=90+k*(w-180),y=h*.52-Math.sin(Math.PI*K_(k,0,1))*h*.36;c.fillStyle=day>.3?'#fff3cf':'#f4f1e2';c.globalAlpha=1-gray*.8;c.beginPath();c.arc(x,y,day>.3?36:27,0,7);c.fill();c.globalAlpha=1}
  const cloud=(x,y,z)=>{c.fillStyle=mix('#6c7a8c','#fbfbf8',day);c.strokeStyle=ink;c.lineWidth=2;c.beginPath();c.moveTo(x-60*z,y);c.bezierCurveTo(x-64*z,y-26*z,x-30*z,y-34*z,x-18*z,y-26*z);c.bezierCurveTo(x-4*z,y-50*z,x+34*z,y-44*z,x+36*z,y-22*z);c.bezierCurveTo(x+62*z,y-26*z,x+70*z,y-4*z,x+58*z,y);c.closePath();c.fill();c.globalAlpha=.55;c.stroke();c.globalAlpha=1};
  for(let i=0;i<2+Math.round((SKY.cloud||0)*4);i++)cloud(((i*263+t*(5+i%3*2))%(w+240))-120,70+i%3*42,.8+i%3*.22);
  const ridge=(y,a,f,col,s)=>{c.fillStyle=mix(mix(col,'#1f2c38',.55*(1-day)),'#c9cfcc',gray*.25);c.strokeStyle=ink;c.lineWidth=2.4;c.beginPath();c.moveTo(-10,h+10);for(let x=-10;x<=w+10;x+=16)c.lineTo(x,y-Math.abs(Math.sin(x*f+s))*a-Math.sin(x*f*2.7+s*3)*a*.22);c.lineTo(w+10,h+10);c.closePath();c.fill();c.stroke()};
  if(S.ch%2){/* 바다 */ridge(h*.62,40,.004,'#a8bcae',2.2);for(let j=0;j<6;j++){const y=h*(.62+j*.075);c.fillStyle=mix(mix(['#9cc3cc','#8fb9c6','#82afbf','#78a6b8','#a9cdd2','#e9dfc6'][j],'#22384a',.6*(1-day)),'#b9c3c4',gray*.3);c.strokeStyle='#ffffff';c.lineWidth=2.5;c.beginPath();c.moveTo(-10,h+10);for(let x=-10;x<=w+10;x+=14)c.lineTo(x,y+Math.sin(x*.018+t*(.9-j*.08)+j*1.7)*(3+j*1.6));c.lineTo(w+10,h+10);c.closePath();c.fill();c.globalAlpha=.5;c.stroke();c.globalAlpha=1}}
  else{/* 산과 숲 */ridge(h*.6,120,.0042,'#b7c7bd',.8);ridge(h*.7,86,.0061,'#9db7a0',2.1);ridge(h*.8,48,.0083,'#86a585',4.4);for(let i=0;i<30;i++){const x=(i*61+17)%w,y=h*(.86+((i*37)%10)*.016),z=.7+((i*53)%10)*.06,s=calm?0:Math.sin(t*.9+i)*2;c.fillStyle=mix(['#6d8f6a','#7c9f74','#8fae7e'][i%3],'#1d2f2c',.55*(1-day));c.strokeStyle=ink;c.lineWidth=2;c.beginPath();c.ellipse(x+s,y-44*z,24*z,34*z,0,0,7);c.fill();c.globalAlpha=.7;c.stroke();c.globalAlpha=1;c.beginPath();c.moveTo(x,y-12*z);c.lineTo(x,y+12*z);c.stroke()}}
  if(SKY.rain>.05||SKY.snow>.1){const sn=SKY.snow>.1;c.strokeStyle=c.fillStyle=sn?'#ffffff':'#dfe9ee';c.lineWidth=2;for(let i=0;i<90;i++){const x=(i*113+t*(sn?14:60))%w,y=(i*71+t*(sn?60:700))%h;c.beginPath();if(sn){c.arc(x+Math.sin(t+i)*8,y,2.6+i%3,0,7);c.fill()}else{c.moveTo(x,y);c.lineTo(x-4,y+24);c.stroke()}}}
  /* 시각과 날씨 */const pad=n=>String(n).padStart(2,'0'),tx=`${m/60|0}:${pad(m%60|0)}`,sub=`${d.getUTCMonth()+1}월 ${d.getUTCDate()}일 ${'일월화수목금토'[d.getUTCDay()]}요일${SKY.temp==null?'':`  ${Math.round(SKY.temp)}°`}`;c.textBaseline='alphabetic';c.fillStyle='#fbfaf6';c.strokeStyle='rgba(38,44,42,.5)';c.lineJoin='round';c.font='600 96px "Noto Sans KR",sans-serif';c.lineWidth=8;c.strokeText(tx,54,h-86);c.fillText(tx,54,h-86);c.font='500 34px "Noto Sans KR",sans-serif';c.lineWidth=5;c.strokeText(sub,58,h-38);c.fillText(sub,58,h-38)}
/* 켜 놓은 화면이 있으면 그림을 갈음 */
function showRun(dt){let any=false;for(const[id,t]of ON_)if(t<=NOW)ON_.delete(id);for(const[id,q]of SHOWS){const on=!SCREEN.meet&&ON_.has(id),m=on?SHOW.tex:SCREEN.tex;if(q.m.material.map!==m)q.m.material.map=m;any||=on&&q.m.visible}if(!any)return;SHOW.t+=dt;if((SHOW.tick-=dt)>0)return;SHOW.tick=calm?20:SHOW.t<.6?.03:.09;paintShow();SHOW.tex.needsUpdate=true}
