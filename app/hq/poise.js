/* 새 사옥 — 사람의 눈길, 고개, 몸 돌리기, 손.
   눈길이 먼저 가고 고개와 가슴이 따라가며, 몸은 조금 뒤에 천천히 돎. 고개는 옆으로 꺾이지 않음.
   손은 하는 일마다 정해진 모양이 있고, 모양 사이를 부드럽게 옮겨 감 */
'use strict';
/* 검지 첫마디 · 끝마디, 나머지 첫마디 · 끝마디, 엄지 굽힘 · 벌림 · 모음, 엄지 끝 */
const GRIP={rest:[.2,.32,.27,.38,-.3,0,.36,.15],walk:[.26,.42,.35,.5,-.32,0,.36,.2],type:[-.1,.6,-.1,.55,-.35,.15,.1,.1],mouse:[-.23,.21,-.18,.16,-.13,.71,.64,-.01],cup:[-.07,.84,.03,.72,.42,-.6,-.01,.08],phone:[-.22,-.01,-.3,.15,-.5,.27,.7,.54],paper:[-.21,.01,-.27,.18,-.29,-.28,-.01,.15],book:[-.23,-.05,-.33,.09,0,-.21,.3,.31],open:[.05,.12,.07,.14,-.1,0,.12,.05],tray:[-.16,.02,-.14,.04,.3,-.25,.1,.25],talk:[.12,.26,.2,.34,-.18,0,.18,.1],grip:[.41,1.44,.34,1.64,-.06,-.58,.23,.19],pinch:[.73,.71,.67,.68,-.2,-.43,.12,.38],write:[.37,.44,.45,.83,-.37,-.01,.51,.31],point:[.05,.08,1.15,1.3,-.5,0,.4,.4],lap:[.1,.22,.15,.27,-.24,0,.3,.1],chin:[.85,1.1,.95,1.15,-.3,0,.3,.3],arm:[.5,.42,.6,.5,-.55,.5,.2,0],edge:[.2,.85,.25,.95,-.55,.5,.2,0],desk:[-.05,.12,-.05,.12,-.55,.5,.2,0]};
Object.assign(Person.prototype,{
  /* 몸 돌리기: a 는 남은 각도. 처음과 끝이 느리고, 뒤로 돌 때는 돌던 쪽으로 마저 돎 */
  veer(a,dt,w=3.4,max=2){if(Math.abs(a)>2.6&&Math.abs(this.w)>.08)a=Math.abs(a)*Math.sign(this.w);const h=Math.min(dt,.05);this.w=K_(this.w+(a*w*w-2*w*this.w)*h,-max,max);this.g.rotation.y+=this.w*h;return Math.abs(a)},
  /* 보려는 곳 [몸 기준 좌우, 위아래]. 한 곳을 잠깐 보다가 다른 곳으로 옮김 */
  gaze(dt,t){const g=this.g,p=g.position,A=g.rotation.y,G=this.ey??={t:0,y:0,x:0,s:0},c=this.cs,to=(x,z)=>turn_(Math.atan2(x-p.x,z-p.z)-A),o=this.greet?.o||(this.tale?this.eyeOn():this.host||(this.mode==='talk'?this.pal:null)||this.guest||this.eyeOn?.());G.t-=dt;
    /* 같이 보는 화면 · 칠판 · 창밖 */if(o?.at)return[K_(to(o.at[0],o.at[2]),-1.1,1.1),K_(Math.atan2(p.y+(this.sitK>.5?1.2:1.52)*this.k-o.at[1],Math.max(.5,Math.hypot(o.at[0]-p.x,o.at[2]-p.z))),-.3,.34)];
    if(o&&o!==this&&o.g){const d=Math.hypot(o.g.position.x-p.x,o.g.position.z-p.z),/* 강아지는 무릎 높이 */eye=q=>q.g.position.y+(q.k?(q.sitK>.5?1.2:1.52)*q.k:.34);return[K_(to(o.g.position.x,o.g.position.z),-1.15,1.15),K_(Math.atan2(eye(this)-eye(o),Math.max(.6,d)),-.3,.34)]}
    if(c&&this.sitK<1)return this.mode==='sit'?c.k<1?[K_(turn_(c.out.a+Math.PI-A),-1.1,1.1),.34]:[K_(turn_(c.out.a-A)*.6,-.9,.9),.16]:c.r>0||this.sitK>0?[K_(turn_(c.out.a-A),-1.1,1.1),.06]:[K_(turn_(c.out.a+Math.PI-A),-1.1,1.1),c.k<1?.34:0];
    if(c&&this.mode==='sit')return[K_(turn_(c.i.a-A),-1,1),.1];
    if(c&&c.up)return[K_(turn_(c.out.a-A),-1.1,1.1),.04];
    if(this.path){/* 가려는 길의 한 걸음 반 앞. 똑바로 걸을 때는 가끔 옆도 봄 */let x=p.x,z=p.z,L=1.5;for(let i=this.i;i<this.path.length&&L>0;i++){const q=this.path[i],a=this.solo?q[0]:X(q[0]),b=this.solo?q[1]:Z(q[1]),d=Math.hypot(a-x,b-z);if(d<=L){x=a;z=b;L-=d}else{x+=(a-x)*L/d;z+=(b-z)*L/d;L=0}}
      const far=Math.hypot(x-p.x,z-p.z),y=far>.35?to(x,z):0;if(G.t<=0){G.s=G.s?0:(rnd()<.5?-1:1)*(.18+rnd()*.26);G.t=G.s?.8+rnd()*.8:4+rnd()*6}return[K_(y+(Math.abs(y)<.25?G.s:0),-1.15,1.15),this.ris<0?.24:.03]}
    if(this.face0!=null&&this.sitK<=0){const a=turn_(this.face0-A);if(Math.abs(a)>.3)return[K_(a,-1.1,1.1),.03]}
    if(this.desk&&this.sitK>.6){const k=this.act.k,o=this.pane;/* 마우스를 쥐고 있을 때는 화살표를 따라 봄 */if(k==='mouse'&&o?.who===this){G.k=k;return[(.5-o.cx)*.3,.2-(o.cy-.5)*.17]}if(G.t<=0||G.k!==k){G.k=k;const u=rnd();G.t=k==='type'?1+rnd()*2.8:1.8+rnd()*3.4;if(k==='think'){G.y=(rnd()-.5)*.2;G.x=.06+rnd()*.08}else if(k==='type'&&u<.26){G.y=(rnd()-.5)*.08;G.x=.38}else{G.y=(rnd()-.5)*.14;G.x=.16+rnd()*.07}}return[G.y,G.x]}
    if(G.t<=0){const W=this.mode==='sit'?.4:.46;G.t=1.6+rnd()*4;if(rnd()<.45){G.y=(rnd()-.5)*.14;G.x=.03}else{G.y=(rnd()-.5)*2*W;G.x=-.08+rnd()*.2}}return[G.y,G.x]},
  /* 장면의 끝에서: 정해진 고개로 목이 천천히 따라감. 몸이 돌아도 보던 곳은 그대로 봄 */
  /* 골반부터 고개까지의 돌림(옆으로 누운 만큼은 뺌) */yaw_(){return this.chest.rotation.y+this.hip.rotation.y-(this.lay_?.y||0)},
  nod(dt){const h=this.head.rotation,q=this.yaw_(),b=this.g.rotation.y,/* 값이 하나라도 깨지면 머리가 통째로 사라지므로 0 으로 봄 */y=K_(q+h.y||0,-1.2,1.2),x=K_(h.x||0,-.5,.62),n=this.ne,s=Math.min(dt,.05);if(!n)this.ne={y,x,vy:0,vx:0,b,k:0};else{const d=turn_(b-n.b);n.b=b;if(Math.abs(d)<.5)n.y=K_(n.y-d,-1.3,1.3);if(Math.abs(y-n.y)>.4&&n.k<=0){this.wink=.13;n.k=2.4}n.k-=dt;const W=4.3,U=5.2;n.vy=K_(n.vy+((y-n.y)*W*W-2*W*n.vy)*s,-1.7,1.7);n.y+=n.vy*s;n.vx=K_(n.vx+((x-n.x)*U*U-2*U*n.vx)*s,-1.5,1.5);n.x+=n.vx*s}h.set(this.ne.x,this.ne.y-q,this.upright())},
  /* 몸통이 옆으로 기울어도 고개는 곧게 */upright(){return this.asleep||this.sitK>=1&&this.flat?0:-(this.chest.rotation.z+this.hip.rotation.z)},
  /* 지금 고개에서 본 자리(입 · 턱 · 귀)를 세상 좌표로 */
  headAt(v){const h=this.head.rotation,n=this.ne,x=h.x,y=h.y,z=h.z;if(n)h.set(n.x,n.y-this.yaw_(),this.upright());const w=this.head.localToWorld(v);h.set(x,y,z);return w},
  /* 그려진 입의 자리. 얼굴은 보는 쪽을 향한 그림이라 위나 옆에서 보면 뼈대의 입과 몇 cm 어긋남. 지금 보는 방향에서 입이 그려지는 곳을 되짚어, 잔과 빵이 거기에 닿게 함. v 는 입에서 떨어진 만큼(고개 기준 오른쪽 · 위 · 앞) */
  /* 턱 끝과 귀(s 는 왼쪽 +1 · 오른쪽 −1). 입체 머리는 그 얼굴에서 잰 자리, 그림 카드는 입에서 잰 만큼과 보통 사람의 자리 */
  chinAt(x,y,z){if(!solidHead(this.sp?.pic))return this.mouthAt(V(x,y-.055,z-.015));const c=headRaw(this.sp.pic).chin,m=this.faceM;return this.headAt(V(x,c[1]*m.scale.y+m.position.y+y,c[2]*m.scale.z+m.position.z+z))},
  earAt(s,x,y,z){const o=solidHead(this.sp?.pic)&&this.faceM,c=o&&headRaw(this.sp.pic),k=o?o.scale.x:1;return this.headAt(V(s*((o?c.hw*k:.085)+x),(o?c.ey*k+o.position.y:this.sp?.f?.053:.072)-.027+y,(o?c.zx*k+o.position.z:0)+z))},
  /* 귀에 댄 휴대폰이 놓이는 면 [가운데, 위 끝]: 그 아래에 있는 볼 · 귀 · 머리카락을 모두 바깥에서 덮음. 볼 너비에서 잰 만큼 */
  sideOf(s){const o=solidHead(this.sp?.pic)&&this.faceM;if(!o)return[.005,.018];const D=o.userData;if(!D.side){const c=headRaw(this.sp.pic),{position:p,hk:h}=o.geometry.attributes,k=o.scale.x,Q=[[],[]];for(let i=0;i<p.count;i++){if(h.getX(i)>3.5)continue;const y=(p.getY(i)-c.ey)*k+.059,z=(p.getZ(i)-c.zx)*k-.05,u=y*.616-z*.788,v=y*.788+z*.616,x=p.getX(i);if(Math.abs(u)<.08&&Math.abs(v)<.043)Q[x>0?1:0].push([u/.08,(Math.abs(x)-c.hw)*k])}D.side=Q.map(L=>{const m=f=>L.reduce((a,q)=>f(q[0])?Math.max(a,q[1]):a,-.03),b=m(u=>u<-.2),t=m(u=>u>.2),g=(t-b)/1.2,e=(t+b)/2;return[e+L.reduce((a,q)=>Math.max(a,q[1]-e-g*q[0]),0)+.006,g]}).map(([e,g])=>[e,e+g])}return D.side[s>0?1:0]},
  mouthAt(v){if(solidHead(this.sp?.pic)){const l=lipOf(this);return this.headAt(V(v?.x||0,l[0]+(v?.y||0),l[1]+(v?.z||0)))}
    const M=marksOf(this.sp?.pic),dy=this.faceM?.userData.dy||0,my=.3005-M[5]*.0010205+dy,h=this.head.rotation,n=this.ne,x=h.x,y=h.y,z=h.z;if(n)h.set(n.x,n.y-this.yaw_(),this.upright());const T_=this.head.localToWorld(V(0,my,.0935)),D=v?this.head.localToWorld(V(v.x,my+v.y,.0935+v.z)):T_.clone(),e=[...this.head.matrixWorld.elements];h.set(x,y,z);if(this.solo||this.asleep)return D;
    const c=camera.matrixWorld.elements,k=Math.hypot(e[4],e[5],e[6])||1,dot=i=>(e[8]*c[i]+e[9]*c[i+1]+e[10]*c[i+2])/k,fx=dot(0),fz=dot(8),w=smooth(-.3,-.05,fz);if(w<=0)return D;const f=this.fc?.[filming?1:0]?.flip||(fx<0?-1:1),mx=205+(M[4]-211)*(1+.17*(this.sp.fs?.w||0)/50),hz=K_(54-104*fx*f,-16,34),hw=K_((-dot(4)-.2)*38,-12,26);let o=mx;for(let i=0;i<4;i++)o=mx-hz*Math.max(0,1-((o-205)/142)**2);
    const a=(o-200)*.00102*f*k,b=(.3005-(M[5]+hw*(1-.5*smooth(M[1],M[6],M[5])))*.0010205+.034*Math.max(0,c[9])*Math.max(0,e[5]/k)-.1+dy)*k,O=V(e[12]+e[4]*.1+c[0]*a+c[4]*b,e[13]+e[5]*.1+c[1]*a+c[5]*b,e[14]+e[6]*.1+c[2]*a+c[6]*b).sub(T_),B=V(c[8],c[9],c[10]);/* 그림 앞으로 나오게 보는 쪽으로 당김. 원근이 없는 화면이라 자리는 그대로 보임 */return D.addScaledVector(O.addScaledVector(B,Math.max(0,O.dot(B)+.055*k)-O.dot(B)),w)},
  /* 편한 자리에 앉는 모양: 보내 준 앉은 사람 그림에 있는 자세 가운데 하나를 골라 한동안 그대로 있다가 바꿈.
     prim 무릎 모으기 · cross 다리 꼬기 · ankle 발목 겹치기 · apart 편히 벌리기 · four 발목을 무릎에 · fwd 팔꿈치를 무릎에 */
  lounge(S_,dt){const q=this.ls??={s:'prim',t:0,k:0,d:0,v:0},on=S_&&this.sitK>=1&&this.mode==='sit'&&!this.desk&&!this.cs&&!S_.ring&&!S_.lie&&!this.asleep&&!this.tb;q.t-=dt;if(on&&q.t<=0&&q.k<=0){const L=S_.chair?this.sp.f?['prim','ankle']:['apart','ankle']:this.sp.f?['prim','cross','ankle','cross']:/skirt/.test(this.sp.bot)?['prim','cross']:['apart','four','fwd','cross','apart'];q.s=L[rnd()*L.length|0];/* 좁은 팔걸이 사이에서는 발목을 무릎에 올리지 않음 */if(q.s==='four'&&S_.E?.S&&Math.min(...S_.E.S)<.45)q.s='cross';q.d=rnd()<.5?0:1;q.v=rnd();q.t=28+rnd()*50}
    q.k=K_(q.k+((on&&q.t>0)-(q.k>0&&!(on&&q.t>0)))*dt/(on?1:.6),0,1);q.e=q.k*q.k*(3-2*q.k);return q},
  /* 앉은 다리: [앞으로, 오른쪽으로, 높이(null 이면 바닥), 무릎 방향, 발목을 정강이에 맞출지, 발끝 벌림] */
  crossed(i,S_){const{s,d}=this.ls,q=i?1:-1,top=i===d,h=S_.h,b=S_.A/this.k-.36;return s==='cross'?top?[.54,q*.08,Math.max(.2,h-.3),[-q*.3,1,.6],.42,0]:[.37+b,-q*.045,null,[-q*.05,.25,1],0,0]:s==='four'?top?[.36,q*.12,h+.115,[q*1.5,.35,.55],.12,0]:[.38+b,-q*.14,null,[q*.12,.25,1],0,q*.15]:s==='ankle'?top?[.5+b,q*.03,.035,[q*.18,.25,1],0,-q*.2]:[.43+b,-q*.02,null,[q*.18,.25,1],0,q*.25]:s==='prim'?[.35+b,-q*.055+(d?-.03:.03),null,[0,.25,1],0,0]:[(s==='fwd'?.39:.41)+b+(top?.06:0),-q*.19,null,[q*.42,.25,1],0,q*.32]},
  /* 앉은 손: [앞으로, 오른쪽으로, 자리에서 위로] */
  resthand(i,S_){const{s,d,v}=this.ls,r=i?-1:1,top=i===d;return s==='cross'?!top&&v<.45&&S_.wide?[-.12,r*.235,-.09+.045*this.hn]:[top?.33:.27,(d?-1:1)*(top?.03:-.02),top?.2:.215]:s==='four'?top?[.33,(d?-1:1)*-.02,.2]:[.22,r*.14,.125]:s==='ankle'?[.25,r*.045,.125]:s==='prim'?[.29,r*.03,i?.13:.15]:s==='fwd'?[.46,r*.03,i?.0:.025]:[.31,r*.085,.09]},
  /* 손 모양: i 0 오른손, 1 왼손 */
  shape(i,how){(this.gp??=[])[i]=how},
  hands(dt){const r=Math.min(1,dt*9);this.fin.forEach((F,i)=>{const s=this.arm[i][2],P=GRIP[this.gp?.[i]]||GRIP[this.v>.5?'walk':'rest'],c=(this.fg??=[])[i]??=[...P],[a=0,b=0,m=0]=this.tap?.[i]||[];for(let j=0;j<8;j++)c[j]+=(P[j]-c[j])*r;F.ip.rotation.x=c[0]+a;F.iq.rotation.x=c[1]+a*.4;F.op.rotation.x=c[2]+b;F.oq.rotation.x=c[3]+b*.4;F.tp.rotation.set(c[4]+m,s*c[5],s*c[6]);F.tq.rotation.x=c[7];
      /* 손목이 돌면 아래팔도 반쯤 따라 돎 */const q=this.arm[i][3].quaternion;F.tw.rotation.y=turn_(2*Math.atan2(q.y,q.w))*.5});this.gp=this.tap=null}
});
