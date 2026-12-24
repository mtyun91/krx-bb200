/* 새 사옥 — 강아지. 갈색 곱슬 푸들: 직원 곁에 가서 쓰다듬음을 받고, 따라다니고, 문을 나가 마당에서 놀다 들어옴 */
'use strict';
const dog={mode:'sit',left:4,v:0,t:0,ph:0,y:0,lv:1,a:.6,by:null,joy:0,P:{}};
const FUR={c:'#9d623f',l:'#ab6f4a',d:'#8b5333',m:'#c2a086',e:'#8a5b3f',t:'#ab8b77',k:'#33231d'};
const mild=()=>{const h=((SKY.ms||Date.now())/36e5+9)%24;return SKY.rain<.1&&h>=6.5&&h<20.5};
const toilet=(lv,x,z)=>lv===1&&x>17&&z<10.6||lv===2&&x>16.4&&z<5.6;
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
function dogMake(){const g=dog.g=new THREE.Group();g.scale.setScalar(1.24);
  const part=(p,x,y,z,f)=>{const b=new Batch();f(at(b,0,0,0),b);const m=b.build(),s=m.children[0];s.material=skinM;m.add(new THREE.Mesh(s.geometry,INKP));m.position.set(x,y,z);p.add(m);return m};
  const ball=(b,r,x,y,z,sx,sy,sz,c)=>b.add(new THREE.SphereGeometry(r,14,10),new THREE.Matrix4().makeScale(sx,sy,sz).setPosition(x,y,z),c,0);
  /* 곱슬 털: 둥근 몸에 작은 털 뭉치를 고르게 둘러 윤곽이 몽글몽글함 */
  let sd=7;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const wool=(b,x,y,z,rx,ry,rz,n,r,c,skip)=>{b.add(new THREE.SphereGeometry(1,16,12),new THREE.Matrix4().makeScale(rx,ry,rz).setPosition(x,y,z),c[0],0);for(let i=0;i<n;i++){const h=1-2*(i+.5)/n,q=Math.sqrt(1-h*h),f=i*2.39996+R()*.5,u=[Math.cos(f)*q,h,Math.sin(f)*q];if(skip?.(...u))continue;const k=r*(.8+R()*.45);b.add(new THREE.SphereGeometry(k,8,6),new THREE.Matrix4().setPosition(x+u[0]*rx*.97,y+u[1]*ry*.97,z+u[2]*rz*.97),c[R()*c.length|0],0)}};
  const C=[FUR.c,FUR.c,FUR.c,FUR.l,FUR.d];
  dog.body=part(g,0,.2,0,(_,b)=>{wool(b,0,.02,.075,.088,.09,.092,46,.022,C);wool(b,0,.015,-.045,.086,.086,.112,54,.022,C)});
  dog.head=part(dog.body,0,.135,.155,(_,b)=>{wool(b,0,.04,0,.084,.08,.08,60,.021,C,(x,y,z)=>z>.72&&y<.45);wool(b,0,.098,-.004,.058,.036,.054,20,.021,[FUR.c,FUR.l]);
    wool(b,0,.01,.072,.05,.036,.036,26,.013,[FUR.m,FUR.m,FUR.l]);ball(b,.0165,0,.026,.112,1.2,.85,.8,FUR.k)});
  dog.eyes=part(dog.head,0,.05,.079,(_,b)=>{for(const s of[-1,1]){ball(b,.0145,s*.037,0,0,1,1.1,.62,'#241712');ball(b,.0042,s*.037+.004,.006,.0088,1,1,.6,'#ffffff')}});
  dog.lids=part(dog.head,0,.047,.083,(_,b)=>{for(const s of[-1,1])ball(b,.014,s*.037,0,0,1,.16,.4,FUR.k)});
  dog.tongue=part(dog.head,0,-.02,.1,(_,b)=>ball(b,.014,0,-.008,0,.8,1.25,.45,'#e59a95'));
  dog.ears=[-1,1].map(s=>part(dog.head,s*.076,.068,-.008,(_,b)=>{wool(b,s*.012,-.04,0,.024,.05,.036,26,.017,[FUR.e,FUR.e,FUR.d]);wool(b,s*.014,-.078,.002,.02,.022,.03,12,.015,[FUR.t,FUR.m])}));
  dog.tail=part(dog.body,0,.07,-.145,(_,b)=>{b.add(new THREE.CapsuleGeometry(.014,.04,4,8),new THREE.Matrix4().setPosition(0,.02,-.004),FUR.c,0);wool(b,0,.062,-.008,.026,.028,.026,16,.014,[FUR.c,FUR.l])});
  dog.legs=[[-.052,.095],[.052,.095],[-.052,-.1],[.052,-.1]].map(([x,z])=>part(g,x,.17,z,(_,b)=>{wool(b,0,-.062,0,.028,.075,.03,24,.014,C);wool(b,0,-.146,.012,.027,.018,.034,14,.011,[FUR.c,FUR.l])}));
  dog.ball=(()=>{const b=new Batch(),m=(b.add(new THREE.SphereGeometry(.042,14,10),new THREE.Matrix4(),'#dcdf9d',0),b.build());m.children[0].material=skinM;m.add(new THREE.Mesh(m.children[0].geometry,INKP));m.visible=false;scene.add(m);return m})();
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.lineJoin='round';x.beginPath();x.moveTo(32,55);x.bezierCurveTo(2,34,8,9,24,11);x.quadraticCurveTo(30,12,32,20);x.quadraticCurveTo(34,12,40,11);x.bezierCurveTo(56,9,62,34,32,55);x.fillStyle='#e08274';x.fill();x.lineWidth=4;x.strokeStyle='#4a3732';x.stroke();const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;
  dog.hearts=[0,1,2].map(()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,transparent:true,depthWrite:false}));s.visible=false;scene.add(s);return s});
  const n=near(1,12.5,18.6)||[12.5,18.6];dog.at=n;g.traverse(m=>m.castShadow=false);dog.ball.traverse(m=>m.castShadow=false);dog.under=new Under(.2,.42,.62);scene.add(g)}
/* 가기: 층이 달라도 계단과 문을 지나감 */
function dogGo(lv,to,next,speed=.95){const d=dog,p=to&&trip(d.lv,d.at,lv,to);if(!p)return false;d.path=p;d.i=Math.min(1,p.length-1);d.next=next;d.speed=speed;d.mode='walk';return true}
function dogStay(mode,left,then){const d=dog;d.path=null;d.mode=mode;d.left=left;d.then=then||null}
/* 곁으로: 앉은 사람은 의자 옆, 선 사람은 앞 */
function beside(p){const a=p.g.rotation.y,[x,z]=p.where(),lv=p.lvNow(),sit=p.sitK>.5,L=sit?[[.02,.62],[.02,-.62],[-.35,.6],[-.35,-.6]]:[[.66,0],[.5,.5],[.5,-.5]];let b=null,bd=1e9;for(const[f,r]of L){const q=near(lv,x+Math.sin(a)*f-Math.cos(a)*r,z+Math.cos(a)*f+Math.sin(a)*r,.6,.17);if(!q)continue;const e=Math.hypot(q[0]-x,q[1]-z),w=Math.abs(e-.62)+Math.hypot(q[0]-dog.at[0],q[1]-dog.at[1])*.01;if(e>.4&&e<1&&w<bd){b=q;bd=w}}return b}
const dogFace=p=>{const[x,z]=p.where();return Math.atan2(x-dog.at[0],z-dog.at[1])};
/* 쓰다듬기: 앉은 사람 곁에서는 앞발을 들고, 선 사람은 쪼그려 앉음 */
function patMe(p,sec){dog.by=p;dog.face=()=>dogFace(p);treatOn();dogStay(p.sitK>.5?'up':'sit',sec,()=>{dog.by=null;dogStay('sit',2+rnd()*5)})}
function dogVisit(p,hurry){const q=!p.path&&beside(p);return!!q&&dogGo(p.lvNow(),q,()=>{if(p.path||p.away||Math.hypot(p.where()[0]-dog.at[0],p.where()[1]-dog.at[1])>1.25)return dogStay('look',1);dog.face=()=>dogFace(p);if(p.sitK===1&&!p.asleep&&!byId(p.seat?.id)?.lie||p.mode==='idle')patMe(p,4+rnd()*4);else dogStay('sit',8+rnd()*12)},hurry?2.1:.95)}
function dogOut(){const S=[[-3.5,24],[-4,10],[6,31],[17,31],[24.5,12],[25,22],[3,33],[14.5,34]],s=S[rnd()*S.length|0],q=near(4,s[0]+(rnd()-.5)*3,s[1]+(rnd()-.5)*3,2.4,.5);return dogGo(4,q,()=>{dog.face=null;const r=rnd();dogStay(r<.55?'sniff':r<.75?'roll':'lie',r<.55?4+rnd()*4:r<.75?4:12+rnd()*16)},1.25)}
function dogIn(){const q=near(1,4+rnd()*14,14+rnd()*8,2.4,.4);return dogGo(1,q,()=>{dog.face=null;dogStay(SKY.snow>.1||SKY.rain>.1||U.snow.value>.2?'shake':'look',1.6)},1.5)}
function dogNap(){const i=items.find(i=>i.t==='dogbed'&&i.lv!==4);if(!i){const L=folk.filter(p=>p.mode==='sit'&&p.sitK===1&&!p.away&&p.lvNow()!==4),p=L[rnd()*L.length|0],q=p&&beside(p);return!!q&&dogGo(p.lvNow(),q,()=>{dog.face=null;dogStay('nap',60+rnd()*90)})}
  const q=near(i.lv,i.x+Math.sin(i.a)*.75,i.z+Math.cos(i.a)*.75,1.2,.2);return!!q&&dogGo(i.lv,q,()=>{dog.bed=i.id;dog.face=()=>i.a;dog.mode='walk';dog.path=[dog.at,[i.x,i.z]];dog.i=1;dog.speed=.6;dog.next=()=>dogStay('nap',70+rnd()*110)})}
function dogFollow(p,sec){dog.tail_=p;dog.till=dog.t+sec;dog.re=0;dog.path=null;dog.mode='heel'}
function dogPlan(){const d=dog,late=lateNight(),here=folk.filter(p=>!p.away&&p.lvNow()!==0);
  if(d.lv===4){if(!mild()||rnd()<.32){if(dogIn())return}else if(dogOut())return}
  const walk=here.filter(p=>p.path&&p.lvNow()===d.lv&&!p.solo),sat=here.filter(p=>p.mode==='sit'&&p.sitK===1&&p.lvNow()!==4&&!p.asleep),L=[[late?.5:3,()=>sat.length&&dogVisit(sat[rnd()*sat.length|0])],[late?.2:1.8,()=>walk.length&&(dogFollow(walk[rnd()*walk.length|0],14+rnd()*20),true)],[mild()?2:0,dogOut],[late?.3:1,()=>dogGo(1,near(1,2+rnd()*18,11+rnd()*12,1.4,.35),()=>{d.face=null;dogStay(rnd()<.5?'look':'lie',6+rnd()*14)})],[late?5:1,dogNap]];
  for(let k=0;k<5;k++){let u=rnd()*L.reduce((a,x)=>a+x[0],0),n=0;while(n<L.length-1&&(u-=L[n][0])>0)n++;if(L[n][1]())return}d.left=2}
/* 공놀이: 던지면 물어 옴 */
const LAWN=[[-3.6,22,0],[-3.8,8,0],[24.8,10,0],[25,24,0],[5,33,1],[16,34,1]];
const canPlay=()=>dog.g&&mild()&&!dog.play&&!dog.by&&!['nap','up'].includes(dog.mode);
Person.prototype.do_fetch=function(){if(!canPlay())return false;const s=LAWN[rnd()*LAWN.length|0],q=near(4,s[0],s[1],2.4,.8);if(!q)return false;let to=null;for(let k=0;k<14&&!to;k++){const a=rnd()*6.28,r=4+rnd()*3,e=near(4,q[0]+Math.sin(a)*r,q[1]+Math.cos(a)*r,.6,.5);if(e&&sees(4,q,e)&&Math.hypot(e[0]-q[0],e[1]-q[1])>3.4)to=e}if(!to||!this.goTo(4,q,()=>{if(!dog.play||dog.play.p!==this)return this.stay('idle',null,2);this.stay('fetch',Math.atan2(to[0]-q[0],to[1]-q[1]),90);dog.play.st='call';dog.play.w=0}))return false;dog.play={p:this,to,at:q,n:3+(rnd()*3|0),st:'come',w:0};dogFollow(this,999);return true};
Person.prototype.do_pet=function(){const d=dog;if(!d.g||d.by||d.play||d.wait||!['sit','look','lie'].includes(d.mode))return false;let q=null,bd=1e9;for(let k=0;k<8;k++){const a=k*.785,e=near(d.lv,d.at[0]+Math.sin(a)*.72,d.at[1]+Math.cos(a)*.72,.3);if(!e)continue;const r=Math.hypot(e[0]-d.at[0],e[1]-d.at[1]),w=Math.hypot(e[0]-this.where()[0],e[1]-this.where()[1]);if(r>.55&&r<.95&&w<bd){q=e;bd=w}}
  if(!q||!this.goTo(d.lv,q,()=>{d.wait=null;const[x,z]=this.where(),r=Math.hypot(d.at[0]-x,d.at[1]-z);if(r>1.2||d.path||d.by)return this.stay('idle',null,1);this.stay('pet',Math.atan2(d.at[0]-x,d.at[1]-z),7);patMe(this,6)}))return false;d.wait=this;d.left=Math.max(d.left,22);d.face=()=>dogFace(this);return true};
function playing(dt){const d=dog,g=d.play,p=g.p,B=d.ball;if(p.away||!folk.includes(p)||(p.mode!=='fetch'&&g.st!=='come')||p.duty==='meet'){d.play=null;p.th=0;d.by=null;d.mouth=false;B.visible=false;if(p.mode==='fetch')p.left=0;dogStay('look',2);return}
  g.w+=dt;const hand=()=>p.arm[0][3].getWorldPosition(B.position);if(g.st==='come')return;B.visible=true;
  if(g.st==='call'){hand();const[x,z]=p.where();if(Math.hypot(x-d.at[0],z-d.at[1])<1.7&&g.w>1){g.st='wind';g.w=0;dogStay('look',99);d.face=()=>dogFace(p)}else if(g.w>25)p.mode='idle'}
  else if(g.st==='wind'){p.th=Math.min(1,g.w/.85);hand();if(p.th>=.72&&g.w>.62){g.st='fly';g.w=0;g.from=B.position.clone();dogGo(4,g.to,()=>{},3.1)}}
  else if(g.st==='fly'){p.th=Math.min(1,.72+g.w*.7);const T_=1.05,u=Math.min(1,g.w/T_),y=elev(...g.to,-Y0*0,true)+Y0+.05;B.position.set(g.from.x+(X(g.to[0])-g.from.x)*u,g.from.y+(y-g.from.y)*u+4*1.15*u*(1-u),g.from.z+(Z(g.to[1])-g.from.z)*u);if(g.w>T_){const e=g.w-T_;B.position.y=y+Math.abs(Math.sin(e*7))*.22*Math.exp(-e*3.2)}if(g.w>1.6)p.th=0;
    if(!d.path&&g.w>T_){d.mouth=true;g.st='back';g.w=0;const a=p.g.rotation.y,[x,z]=p.where(),q=near(4,x+Math.sin(a)*.72,z+Math.cos(a)*.72,.5,.2);if(!q||!dogGo(4,q,()=>{d.face=()=>dogFace(p);dogStay('sit',99);g.st='give';g.w=0},2.3))p.mode='idle'}else if(g.w>12)p.mode='idle'}
  else if(g.st==='give'){if(g.w>.7&&!d.by){d.by=p}if(g.w>1.5&&d.mouth){d.mouth=false}if(!d.mouth)hand();if(g.w>3.6){d.by=null;if(--g.n>0){g.st='wind';g.w=-.6;dogStay('look',99)}else{d.play=null;B.visible=false;p.th=0;p.left=.4;dogStay('sit',3);if(rnd()<.6)d.then=()=>dogFollow(p,25)}}}}
/* 화면에서 강아지를 누르면 반김 */
function dogAt(e){const d=dog;if(!d.g||!d.g.visible)return false;const v=d.g.position.clone();v.y+=.24;const w=v.clone();w.y+=.5;v.project(camera);w.project(camera);const x=(v.x+1)/2*innerWidth,y=(1-v.y)/2*innerHeight,r=Math.max(13,Math.abs(w.y-v.y)*innerHeight*.42);return Math.hypot(e.clientX-x,e.clientY-y)<r}
function dogHi(){const d=dog;d.joy=3.2;if(!d.play&&!d.by&&!d.path){d.bed=null;d.wait=null;d.face=()=>Math.atan2(camera.position.x-d.g.position.x,camera.position.z-d.g.position.z);dogStay('look',4)}}
/* 사람 쪽 동작: 손을 뻗어 쓰다듬고, 공을 던짐 */
function patting(p,dt,t){const on=dog.by===p&&(!p.path)&&(p.mode==='sit'&&p.sitK===1||p.mode==='pet'||p.mode==='fetch');p.petK=(p.petK||0)+((on?1:0)-(p.petK||0))*Math.min(1,dt*3.2);
  if(p.th>0){const g=p.g,a=g.rotation.y,f=[Math.sin(a),Math.cos(a)],W=(q,r,y)=>V(g.position.x+f[0]*q-f[1]*r,g.position.y+y*p.k,g.position.z+f[1]*q+f[0]*r),u=p.th,P=u<.5?W(.25,.2,1.1).lerp(W(-.22,.3,1.62),smooth(0,.5,u)):u<.75?W(-.22,.3,1.62).lerp(W(.46,.16,1.52),smooth(.5,.75,u)):W(.46,.16,1.52).lerp(W(.3,.12,.95),smooth(.75,1,u));p.chest.rotation.y+=(u<.5?-.3*smooth(0,.5,u):-.3+.55*smooth(.5,.75,u))*(u>.75?1-smooth(.75,1,u):1);p.hold2(0,P,smooth(0,.15,u),V(.6,-.3,-.6))}
  const k=p.petK;if(k<.01||!dog.head)return;const H=dog.head.getWorldPosition(V()),a=p.g.rotation.y,r=-Math.cos(a)*(H.x-p.g.position.x)+Math.sin(a)*(H.z-p.g.position.z),i=r>=0?0:1,s=r>=0?1:-1,sit=p.mode==='sit';
  if(sit){p.chest.rotation.z+=s*.2*k;p.chest.rotation.x+=.1*k;p.head.rotation.y+=(-s*.75-p.head.rotation.y)*k;p.head.rotation.x+=.3*k}else{p.head.rotation.x+=.12*k}
  const q=Math.sin(t*4.2)*.045,b=dog.a;if(treating()){H.x+=Math.sin(b)*.2;H.z+=Math.cos(b)*.2;H.y+=.02}else{H.y+=p.mode==='sit'?.13:.09;H.x-=Math.sin(b)*(.03+q);H.z-=Math.cos(b)*(.03+q)}p.hold(i,H,k,.7)}
const crouch=p=>p.sitK>0?0:p.petK||0;
function dogRun(dt){if(!dog.g)dogMake();const d=dog,g=d.g,K=THREE.MathUtils,P=d.P;dt=Math.min(dt,.1);d.t+=dt;d.left-=dt;d.joy=Math.max(0,d.joy-dt);let want=0;
  if(mode==='items'&&!d.path&&!d.play)d.left=Math.max(d.left,1);
  if(d.play)playing(dt);
  /* 회사에 들어오는 사람 마중 */
  if(!d.play&&!d.by&&d.mode!=='nap')for(const p of folk){const o=p.lvNow()===4;if(p.wasOut&&!o&&!p.away&&!p.metAt&&d.lv===1&&rnd()<.6){p.metAt=d.t;dogFollow(p,9);d.joy=5;p.greet={o:{g},t:1.6,wave:true}}if(o)p.metAt=0;p.wasOut=o}
  if(d.mode==='heel'){const p=d.tail_;if(!p||p.away||!folk.includes(p)||d.t>d.till&&!d.play||p.duty==='off'&&p.lvNow()===4){d.tail_=null;dogStay('look',2+rnd()*3)}}
  if(d.tail_&&(d.mode==='heel'||d.heel)){const p=d.tail_,a=p.g.rotation.y,[x,z]=p.where(),lv=p.lvNow(),e=Math.hypot(x-d.at[0],z-d.at[1]);d.re-=dt;if(p.away||d.t>d.till&&!d.play){d.tail_=null;d.heel=false;dogStay('look',2)}
    else if(d.re<=0&&(e>1.25||lv!==d.lv)&&!(d.path&&d.at[1]>24.3&&d.at[1]<27.6&&d.at[0]>9&&d.at[0]<13)&&!(d.path&&d.at[0]>13.9&&d.at[0]<17&&d.at[1]<5.6&&d.lv!==4)){d.re=.45;if(toilet(lv,x,z)){d.tail_=null;d.heel=false;d.face=()=>dogFace(p);dogStay('sit',6+rnd()*5)}else{const q=near(lv,x-Math.sin(a)*.85-Math.cos(a)*.4,z-Math.cos(a)*.85+Math.sin(a)*.4,1.4,.2);if(q&&dogGo(lv,q,()=>{d.mode='heel'},Math.min(2.6,1.15+Math.max(0,e-1.3)*.7)))d.heel=true}}}
  if(d.path){const n=d.path[d.i],dx=n[0]-d.at[0],dz=n[1]-d.at[1],e=Math.hypot(dx,dz),last=d.i===d.path.length-1;if(e<(last?.09:.16+d.v*.07)){if(++d.i>=d.path.length){d.path=null;d.heel=false;const f=d.next;d.next=null;d.mode='look';d.left=1;f?.()}}else{const q=wrap(Math.atan2(dx,dz)-d.a);d.a+=q*Math.min(1,dt*(7+d.v*2));let r=e;for(let i=d.i;i<d.path.length-1&&r<1.6;i++)r+=Math.hypot(d.path[i+1][0]-d.path[i][0],d.path[i+1][1]-d.path[i][1]);const st=d.at[0]>13.9&&d.at[0]<17&&d.at[1]<4.9&&d.lv!==4;want=Math.min(d.speed,.35+r*1.5,st?1.05:9)*Math.max(0,Math.cos(Math.min(1.57,Math.abs(q)*1.05)))}}
  else{if(d.face){const q=wrap(d.face()-d.a);d.a+=K.clamp(q*4,-4,4)*dt;d.turn=Math.abs(q)}else d.turn=0;
    /* 걸어오는 사람에게 길을 비켜 줌 */
    if(!d.by&&!d.play&&!d.wait&&d.mode!=='heel'&&!d.bed)for(const p of folk){if(p.away||!p.path||p===d.wait||p.lvNow()!==d.lv)continue;const a=p.g.rotation.y,[x,z]=p.where(),ex=d.at[0]-x,ez=d.at[1]-z,f=ex*Math.sin(a)+ez*Math.cos(a),s=ex*-Math.cos(a)+ez*Math.sin(a);if(f<-.1||f>1.7||Math.abs(s)>.5)continue;const w=s>=0?1:-1;for(const k of[w,-w]){const q=near(d.lv,x+Math.sin(a)*(f+.25)-Math.cos(a)*k*1.05,z+Math.cos(a)*(f+.25)+Math.sin(a)*k*1.05,.5,.2);if(q&&Math.hypot(q[0]-d.at[0],q[1]-d.at[1])<1.8&&dogGo(d.lv,q,()=>{d.face=null;dogStay('look',3+rnd()*4)},1.5))break}break}
    if(!d.path&&d.left<=0&&d.mode!=='heel'&&!d.play&&mode!=='items'){d.bed=null;d.wait=null;const f=d.then;d.then=null;if(f)f();else{d.face=null;dogPlan()}}}
  d.v+=K.clamp(want-d.v,-dt*7,dt*4.5);{const nx=d.at[0]+Math.sin(d.a)*d.v*dt,nz=d.at[1]+Math.cos(d.a)*d.v*dt,free_=d.bed||nx>13.9&&nx<17&&nz<4.95||nz>24.6&&nz<27.4&&nx>9&&nx<13;if(free_||room(d.lv,nx,nz)>.14||room(d.lv,nx,nz)>=room(d.lv,...d.at))d.at=[nx,nz];else if(d.path){const n=d.path[d.i],e=Math.hypot(n[0]-d.at[0],n[1]-d.at[1])||1;d.at=[d.at[0]+(n[0]-d.at[0])/e*d.v*dt,d.at[1]+(n[1]-d.at[1])/e*d.v*dt]}}
  /* 사람과 겹치지 않게 옆으로 밀려남 */if(!d.bed)for(const p of folk){if(p.away||p.sitK>.4||Math.abs(p.g.position.y-Y0-d.y)>.6)continue;const[x,z]=p.where(),ex=d.at[0]-x,ez=d.at[1]-z,e=Math.hypot(ex,ez);if(e>.46||e<.001)continue;const q=Math.min(.46-e,dt*2.4),n=[d.at[0]+ex/e*q,d.at[1]+ez/e*q];if(room(d.lv,...n)>.12)d.at=n}
  const ey=elev(...d.at,d.y),h=.15,fy=elev(d.at[0]+Math.sin(d.a)*h,d.at[1]+Math.cos(d.a)*h,d.y),by=elev(d.at[0]-Math.sin(d.a)*h,d.at[1]-Math.cos(d.a)*h,d.y);d.y+=K.clamp(ey-d.y,-dt*3.2,dt*3.2);{const[x,z]=d.at;d.lv=x<-.05||x>22.05||z<-.05||z>26?4:d.y>2?2:d.y<-1.6?0:1}
  /* 몸짓 */const md=d.path?'walk':d.mode==='heel'?(d.v>.1?'walk':'look'):d.mode,run=smooth(1.5,2.6,d.v),b=Math.min(1,d.v/.45),go=(n,on,sp=4)=>P[n]=(P[n]||0)+((on?1:0)-(P[n]||0))*Math.min(1,dt*sp);d.ph+=d.v*dt*(14-run*5);
  const S=go('s',md==='sit'),L=go('l',md==='lie'||md==='nap',3),N=go('n',md==='nap',2),UPP=go('u',md==='up'&&(d.turn||0)<.5,3.5),SN=go('sn',md==='sniff'),RO=go('ro',md==='roll',3),J=go('j',d.joy>0&&md!=='sit'&&md!=='up',6),PET=go('p',d.by,4),pitch=K.clamp(Math.atan2(by-fy,h*2),-.6,.6);
  d.pit=(d.pit||0)+(pitch-(d.pit||0))*Math.min(1,dt*9);const hop=J*Math.abs(Math.sin(d.t*8.5))*.075*(1-b),snow=d.lv===4?U.snow.value*b*.05*Math.abs(Math.sin(d.ph)):0,sh=md==='shake'?Math.sin(d.t*38)*.32*smooth(0,.3,d.left):0;
  g.position.set(X(d.at[0]),Y0+.012+d.y+hop+snow+(d.bed&&!d.path?.05:0),Z(d.at[1]));g.rotation.set(d.pit,d.a,0,'YXZ');
  d.body.position.set(0,.2-L*.112-S*.035+UPP*.075-RO*.085+Math.abs(Math.sin(d.ph))*(.012+run*.03)*b+Math.sin(d.t*(N>.5?1.5:2.4))*.002,-UPP*.03);
  d.body.rotation.set(-S*.52-UPP*1.0+Math.sin(d.ph)*.16*run,Math.sin(d.t*13)*.1*(J+PET*.6)*(1-L),sh+RO*(2.75+Math.sin(d.t*6)*.35));
  const calm_=(1-b)*(1-L)*(1-PET)*(1-SN);d.head.rotation.set(S*.45+UPP*.62+L*.12+N*.3+SN*(.95+Math.sin(d.t*9)*.08)-PET*.28+J*-.15-run*.1,Math.sin(d.t*.37)*.4*calm_+Math.sin(d.t*.9)*.35*SN,N*.25+Math.sin(d.t*.5)*.16*calm_+PET*Math.sin(d.t*2.1)*.12+sh*.9);d.head.position.y=.135-SN*.075-N*.035-RO*.15;d.head.position.z=.155+SN*.03;
  const wag=1-N*.98;d.tail.rotation.set(-.25-run*.3+PET*.1,0,Math.sin(d.t*(8+J*14+PET*10+b*3))*(.4+J*.35+PET*.3)*wag);
  d.ears.forEach((e,i)=>{const s=i?1:-1;e.rotation.set(run*.5,0,s*(.05+Math.abs(Math.sin(d.ph))*.35*b*(.4+run)+J*Math.abs(Math.sin(d.t*8.5))*.4)+sh*1.6)});
  const shut=N>.5||PET>.6&&Math.sin(d.t*1.1)>-.3||RO>.5||d.t%4.1<.13;d.eyes.visible=!shut;d.lids.visible=shut;d.tongue.visible=(run>.4||J>.5||d.lv===4&&L>.6||UPP>.6)&&!d.mouth;
  d.legs.forEach((q,i)=>{const back=i>1,f=run>.5?(back?Math.PI*.9:0)+(i%2)*.35:i===0||i===3?0:Math.PI,x=i%2?.052:-.052;q.rotation.set(Math.sin(d.ph+f)*(.55+run*.35)*b+L*(back?1.45:-1.5)+S*(back?-1.1:.05)+UPP*(back?-.12:-1.25+Math.sin(d.t*3+i)*.08)+SN*(back?0:-.12)+RO*(-2.75+Math.sin(d.t*8+i)*.35),0,L*(i%2?.12:-.12));q.position.set(x*(1-RO*.2),.17-L*.137-(back?S*.085:0)+(back?0:UPP*.15)-RO*.03,(back?-.1:.095)+(back?S*.02:UPP*-.055))});
  /* 공을 물고 옴 */if(d.mouth){g.updateMatrixWorld(true);d.ball.position.copy(d.head.localToWorld(V(0,-.002,.125)))}
  const happy=d.by&&PET>.7||d.joy>0;d.hearts.forEach((s,i)=>{const e=(d.t*.5+i/3)%1,on=happy&&g.visible;s.visible=on;if(!on)return;const r=.1*(.5+.5*Math.min(1,e*4));s.scale.set(r,r,1);s.position.set(g.position.x+Math.sin(d.t*1.3+i*2.1)*.09,g.position.y+.6+e*.5,g.position.z+Math.cos(i*2.1)*.09);s.material.opacity=Math.min(1,(1-e)*2)});
  g.visible=!(lift>.15&&d.y+Y0>2.6)&&(bas<.5||d.lv===0)&&(d.lv!==0||open>.3);d.under.on(g.position,1,1,g.visible,hop+snow)}
