/* 새 사옥 — 잔과 마실 것.
   잔 · 받침 · 스푼은 저마다 다른 물건. 커피는 따른 만큼 차고 마신 만큼 줄며, 잔을 기울여도 물낯은 수평을 지킴.
   앞에 탁자가 있으면 내려놓고, 마실 때만 손잡이를 잡아 가장자리를 입에 댐. 다 마시면 개수대에서 헹구어 제자리에 둠.
   책상마다 자기 잔이 하나씩 있고, 쉬는 자리에서는 커피 바의 흰 잔과 받침을 씀.
   vs 쓰고 있는 잔: f 남은 양 · own 자기 잔 · at 놓인 자리(없으면 오른손) · pl 받침(1 왼손, 2 탁자의 잔 밑, 자리면 그 자리) · sp 스푼을 뺀 동안 · go 들고 일어나는 중
   cv 앉은 자리에서 잔을 다루는 동작 · cw 그 자리에서 잔을 두는 곳 · bt 물병(f 남은 양) */
'use strict';
const CUPIN={b:-.0302,h:.0735,r:.0332,top:.0432,lip:.0362},I4=new THREE.Matrix4(),wheel=(L,n=26)=>new THREE.LatheGeometry(L.map(p=>new THREE.Vector2(...p)),n);
HELD.cup={y:[1,0,0],z:[0,1,0],o:[.002,.064,.096],how:'mug'};GRIP.mug=[.5,1.3,.5,1.42,-.1,-.5,.3,.2];
MADE.cup=function(b,c='#fbf9f3',M=I4){for(const[L,k]of[[[[0,-.035],[.0265,-.035]],c],[[[.0265,-.035],[.031,-.0305],[.0345,-.018],[.0362,.006],[.0366,.0425]],c],[[[.0366,.0425],[.0354,.0437],[.0342,.0427]],c],[[[.0342,.0427],[.0336,0],[.032,-.02],[.0275,-.0302],[0,-.0305]],'#efe8da']])b.add(wheel(L),M,k,0);
  b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-.034,.026,0),V(-.052,.0305,0),V(-.0675,.019,0),V(-.0685,-.003,0),V(-.059,-.0215,0),V(-.0335,-.026,0)]),18,.0056,9),M,c,0)};
/* 받침과 스푼. 스푼은 받침의 몸 쪽에 걸쳐 있음 */
MADE.saucer=(b,M=I4)=>{for(const L of[[[0,-.006],[.034,-.006]],[[.034,-.006],[.05,-.002],[.0715,.0085]],[[.0715,.0085],[.0724,.0102],[.0708,.0108]],[[.0708,.0108],[.05,.0012],[.038,0],[0,0]]])b.add(wheel(L,30),M,'#fbf9f3',0)};
MADE.spoon=(b,M=I4)=>{b.add(new THREE.SphereGeometry(.0105,12,8).scale(1,.32,1.45),M,'#b9c1c1',0);b.add(new THREE.BoxGeometry(.0048,.0024,.1),M.clone().multiply(new THREE.Matrix4().makeRotationX(-.06).setPosition(0,.0032,.062)),'#b9c1c1',0)};
MADE.dish=b=>{MADE.saucer(b);MADE.spoon(b,new THREE.Matrix4().makeRotationY(Math.PI/2).setPosition(-.036,.0125,-.052))};
Object.assign(HELD,{saucer:{y:[0,0,1],z:[0,1,0],o:[.01,.128,.024],how:'tray'},dish:{y:[0,0,1],z:[0,1,0],o:[.01,.128,.024],how:'tray'},spoon:{y:[0,0,1],z:[0,-1,0],o:[.012,.19,.03],how:'pinch'}});
/* 마실 것: 물낯보다 위는 그리지 않고, 뒷면이 비치는 자리를 물낯 색으로 칠함. 어느 쪽으로 기울여도 맞음 */
const LIQG=wheel([[0,-.0301],[.0272,-.0298],[.0316,-.02],[.0332,0],[.0338,.0425]]),juice=(c,e,R,o=1)=>new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:o<1,clipping:true,clippingPlanes:CUT,uniforms:{P:{value:V()},N:{value:V(0,1,0)},A:{value:V(0,1,0)},R:{value:R},c:{value:new THREE.Color(c)},e:{value:new THREE.Color(e)},o:{value:o},on:U.on},vertexShader:`#include <clipping_planes_pars_vertex>
varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.),mvPosition=viewMatrix*q;w=q.xyz;
#include <clipping_planes_vertex>
gl_Position=projectionMatrix*mvPosition;}`,fragmentShader:`#include <clipping_planes_pars_fragment>
uniform vec3 P,N,A,c,e;uniform float R,o,on;varying vec3 w;void main(){vec4 diffuseColor=vec4(1.);
#include <clipping_planes_fragment>
if(dot(w-P,N)>0.)discard;vec3 k=c;float a=o;if(!gl_FrontFacing){vec3 d=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]),q=w+d*(dot(P-w,N)/min(dot(d,N),-.05))-P;q-=A*dot(q,A);float r=length(q)/R,f=fwidth(r)+.001;k=mix(c,e,smoothstep(.80-f,.80+f,r));a=min(1.,o*1.25);}
gl_FragColor=vec4(k*mix(1.,.62,on),a);
#include <colorspace_fragment>
}`});
/* 자기 잔의 색. 앉은 차례대로 돌아가며 */
const MUGC=['#c5d3c0','#ebcfb0','#bccfd8','#dfb39d','#a5b8a6','#efdfb8'],WARE='#fbf9f3',CUPG=new Map(),mugOf=p=>p.sp?.mug||MUGC[Math.max(0,folk.indexOf(p))%6];
const cupGeo=c=>{let q=CUPG.get(c);if(!q){const b=new Batch();MADE.cup(b,c);q=b.build().children[0].geometry;CUPG.set(c,q)}return q};
/* 손에 든 것에도 사람과 같은 윤곽선 */
const inkOn=g=>{for(const m of[...g.children])if(m.isMesh&&m.material===flat){const k=new THREE.Mesh(m.geometry,INKP);k.name='ink';g.add(k)}return g};
/* 제 책상에서 자기 잔이 놓이는 자리: 마우스 너머 */
function mugHome(p){const i=byId(p.home);if(!i)return null;let b=null,bd=.8;for(const o of DESKS[i.lv]?.L||[]){if(!o.m)continue;const d=Math.hypot(o.px-i.x,o.pz-i.z);if(d<bd){bd=d;b=o}}if(!b)return null;const c=Math.cos(b.a),s=Math.sin(b.a);return{x:X(b.m.x+.045*c-.165*s),y:floorY(i.lv)+b.m.y+.0352,z:Z(b.m.z-.045*s-.165*c),a:b.a+Math.PI+.35,lv:i.lv,i,home:1}}
/* 커피 바: 흰 잔 여덟 개의 자리, 받침 더미, 스푼 통, 개수대(볼 가운데와 물 떨어지는 높이) */
const slotOf=k=>[.5+(k%4)*.125,1.0055,k<4?.1:-.06],PLATES=[.14,1.075,.1],JAR=[.3,1.085,-.02],SINKB={x:1.71,z:.03,out:1.2},yawAt=i=>i.a+Math.PI+.35;
/* 줄에 남은 흰 잔: 누가 쓰고 있는 만큼 빠짐 */const rackLeft=i=>Math.max(0,8-folk.reduce((n,p)=>n+(p.vs&&!p.vs.own&&(p.vs.bar??i.id)===i.id?1:0),0));
/* 쓰지 않는 잔들: 책상의 자기 잔과 커피 바의 흰 잔 */
const RESTG=new Map();let restK='';
function restRun(){let sig='';const L=[];for(const p of folk){const v=p.vs;if(!p.home||v&&(v.own||p.mode==='sit'&&p.seat?.id===p.home))continue;const h=mugHome(p);if(h&&seen_(h.lv)&&!(held&&held.ids.has(h.i.id))){L.push([mugOf(p),h]);sig+=mugOf(p)+h.x.toFixed(2)+h.z.toFixed(2)+h.a.toFixed(2)+h.lv+';'}}
  for(const i of items)if(i.t==='coffee'&&seen_(i.lv)&&!(held&&held.ids.has(i.id))){const n=rackLeft(i);for(let k=0;k<n;k++){const[x,y,z]=slotOf(k),q=spin({x,z},i.x,i.z,i.a);L.push([WARE,{x:X(q.x),y:floorY(i.lv)+y,z:Z(q.z),a:yawAt(i)}])}sig+=i.id+n+i.x.toFixed(2)+i.z.toFixed(2)+i.a.toFixed(2)+';'}
  if(sig===restK)return;restK=sig;const N=new Map();for(const[c,h]of L){let g=RESTG.get(c);if(!g){g=[flat,INKS].map((mt,n)=>{const m=new THREE.InstancedMesh(cupGeo(c),mt,24);m.frustumCulled=false;if(n)m.name='ink';scene.add(m);return m});RESTG.set(c,g)}const k=N.get(c)||0;if(k>=24)continue;N.set(c,k+1);CM.makeRotationY(h.a);CM.setPosition(h.x,h.y,h.z);for(const m of g)m.setMatrixAt(k,CM)}
  for(const[c,g]of RESTG)for(const m of g){m.count=N.get(c)||0;m.visible=m.count>0;m.instanceMatrix.needsUpdate=true}}
Object.defineProperties(Person.prototype,{
  /* 마실 것이 남은 잔이 있음. 켜면 가득 찬 흰 잔을 받아 듦 */
  coffee:{get(){return!!this.vs&&this.vs.f>.02},set(v){if(v){this.vs??={own:0,at:null,f:1};this.vs.f=Math.max(.95,this.vs.f)}else this.vs=null}},
  /* 지금 오른손에 잔이 있음 · 두 손이 다 참 */
  cupped:{get(){return!!this.vs&&!this.vs.at&&!this.vs.rest}},laden:{get(){return this.cupped&&(this.vs.pl===1||!!this.kitted)}}});
Object.assign(Person.prototype,{
  /* 몸을 새로 지은 뒤 잔을 다시 쥐여 줌 */
  cupUp(){if(this.cup?.parent)this.cup.parent.remove(this.cup);const g=this.cup=new THREE.Group();g.add(new THREE.Mesh(cupGeo(WARE),flat),new THREE.Mesh(cupGeo(WARE),INKP),this.joe=new THREE.Mesh(LIQG,this.joe?.material||juice('#5a3725','#a06f47',CUPIN.r)));g.children[1].name='ink';g.visible=false;this.cupAt()},
  cupAt(w){const m=this.cup;if(w){if(m.parent!==scene)scene.add(m);m.position.set(w.x,w.y,w.z);m.rotation.set(0,w.a,0);m.scale.setScalar(1)}else if(m.parent!==this.arm[0][3]){const H=HELD.cup,s=this.arm[0][2],v=q=>V(-s*q[0],-q[1],-q[2]),y=v(H.y),z=v(H.z);this.arm[0][3].add(m);m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(y,z),y,z));m.position.copy(v(this.palmAt('cup')));m.scale.setScalar(1/this.k)}},
  /* 오른손의 잔: C 에 들고 있다가(sip 0) 가장자리를 입에 대고(1) 남은 만큼 기울임. A 는 놓여 있던 잔의 방향. 손목이 가야 할 자리를 돌려줌 */
  mug(C,k,sip,A){if(k<=.01||!this.vs&&!this.mugged)return null;const v=this.vs,f=v?v.f:1,e=sip*sip*(3-2*sip),R=CUPIN;this.sup=Math.max(this.sup||0,e*k);const q=.08*(A==null?1:e)+(Math.atan((1-f)*2.05)*.92+.1)*smooth(.6,1,e),U_=this.dir(-Math.sin(q),0,Math.cos(q)),B=this.dir(-Math.cos(q),0,-Math.sin(q)),M=this.mouthAt().addScaledVector(U_,-R.top).addScaledVector(B,-R.lip),F0=A==null?this.dir(.95,-.3,0):V(Math.sin(A),0,Math.cos(A)),u=V(0,1,0).lerp(U_,smooth(.35,1,e)).normalize(),P=C.clone().lerp(M,e);P.y+=.03*Math.sin(Math.PI*e);F0.lerp(this.dir(.9,-.43,0),e);F0.addScaledVector(u,-F0.dot(u)).normalize();
    const N=V().crossVectors(u,F0).multiplyScalar(-this.arm[0][2]),W=this.wristAt(0,'cup',P,F0,N);this.hold2(0,W,k,V(-.75-.25*e,-1,-.3+.5*e),'mug');this.aim(0,F0,N,k);this.head.rotation.x-=(.03+.2*(1-f))*smooth(.5,1,e)*k;
    /* 입에 닿아 있는 동안 줄어듦 */if(v){if(e>.93&&k>.8&&v.f>0){v.f=Math.max(0,v.f-(this.dt_||0)*.056);v.sip=1}else if(e<.5)v.sip=0}return W},
  /* 서서 잔을 다룰 때: 손이 모자라면 몸이 더 다가감 */
  cupTo(u,C,k,A){if(k<=.01)return;this.mugged=1;const W=this.mug(C,k,0,A);this.mugged=0;const g=this.g.position,a=this.g.rotation.y;u.go.x+=(((C.x-g.x)*-Math.cos(a)+(C.z-g.z)*Math.sin(a))-u.go.x)*.5*k;u.go.n=1;u.want[0]=W;u.sure[0]=k;if(k>.9)u.need=Math.max(u.need,this.arm[0][3].getWorldPosition(V()).distanceTo(W)-.012)},
  /* 왼손바닥 위의 받침. 스푼이 빠져 있으면 받침만 */
  plate(C,k){if(k<=.01)return;if(k>.5)this.prop(this.vs?.sp?'saucer':'dish');this.grab(1,'dish',C,this.dir(.62,.76,-.06),V(0,1,0),k,'tray',V(.5,-1,-.3))},
  /* 서서 두 손을 모으는 자리 */
  hands_(){const p=this.g.position,l=this.vs?.pl===1;return V(p.x,p.y+(l?1.06:1.09)*this.k,p.z).add(this.dir(.31,l?.02:.1,0))},
  /* 놓인 방향 a 를 앞으로 볼 때의 앞 · 오른쪽 */
  dirAt(a,f,r){return V(Math.sin(a)*f-Math.cos(a)*r,0,Math.cos(a)*f+Math.sin(a)*r)},
  /* 놓인 잔이나 놓을 자리 W 곁으로 가서 k 를 함 */
  byCup(W,k,T_,then){const lv=W.lv,x=W.x+11,z=W.z+13,c=this.where(),S=[];for(let j=0;j<16;j++){const a=j*Math.PI/8;for(const r of[.5,.62,.76]){const p=near(lv,x+Math.sin(a)*r,z+Math.cos(a)*r,.3,.24);if(!p)continue;const d=Math.hypot(p[0]-x,p[1]-z);if(d<.36||d>.83)continue;/* 잔을 쥐는 방향이 몸 앞에 올수록 좋음 */const f=Math.atan2(x-p[0],z-p[1]);S.push([Math.abs(turn_(W.a-f))*1.2+Math.abs(d-.52)*2+(this.lvNow()===lv?Math.hypot(p[0]-c[0],p[1]-c[1])*.12:0),p])}}S.sort((a,b)=>a[0]-b[0]);
    for(const[,p]of S.slice(0,5))if(this.goTo(lv,p,()=>{const w=this.where();this.u={k,i:W.i||byId(this.home)||items[0],t:0,T:T_,W,then,w:0,most:.3};this.stay('use',Math.atan2(x-w[0],z-w[1])-.12,T_)})){this.spot=null;return true}return false},
  /* 놓아 둔 잔을 집음 · 들고 있는 잔을 내려놓음 */
  picks(){const v=this.vs;return!!v?.at&&this.byCup(v.at,'pickup',v.pl?2.2:1.5)},
  lays(W){return!!W&&this.byCup(W,'lay',1.6)},
  /* 다 마신 잔: 개수대에서 헹구고, 흰 잔은 제자리에, 자기 잔은 책상으로 */
  do_sink(){const v=this.vs;if(!v)return false;if(v.at){if(!this.picks()){if((v.no=(v.no||0)+1)>5)this.vs=null;return false}this.todo=[()=>this.do_sink()];return true}const i=this.pick(i=>i.t==='coffee'&&!folk.some(o=>o!==this&&o.spot===i.id&&(/^(rinse|back)$/.test(o.u?.k)||o.path&&o.for_?.[0]==='sink'&&o.for_[1]===o.goal_)));if(!i)return false;this.todo=[v.own?()=>byId(this.home)&&!taken({id:this.home,n:0},this)&&this.toSeat({id:this.home,n:0}):()=>this.useAt(i,'back',.42,v.pl?4.3:1.8)];if(this.useAt(i,'rinse',1.68,5.9))return true;this.todo=null;return false},
  /* 두 손이 비어야 하는 일 앞에서 잔을 치움 */
  rid(){if(!this.cupped)return false;if(this.vs.own&&this.lays(mugHome(this)))return true;if(this.do_sink())return true;if((this.vs.no=(this.vs.no||0)+1)>5)this.vs=null;return false},
  /* 일어서기 앞: 탁자의 잔을 챙김. 참이면 아직 앉아 있음 */
  clears(D){const v=this.vs,hm=this.desk&&this.seat?.id===this.home,hot=D==='meet'||D==='off'||this.sum||this.need||this.tale||this.errand;if(!v)this.cv=null;if(this.cv){this.left=.4;return true}if(this.sitK<1)return false;
    if(hm){/* 빈 자기 잔을 들고 커피를 내리러 */if(hot||this.todo?.length||hungry(this)||v&&!(v.own&&v.at?.home&&v.f<=.02)||rnd()>.24*this.tr.coffee||items.some(i=>i.t==='coffee'&&barBusy(i,this)))return false;const h=mugHome(this);if(!h)return false;this.vs={own:1,f:0,at:h};this.cv={k:'take',t:0};this.todo=[()=>this.do_brew()];this.left=1.7;return true}
    if(!v?.at||!this.byMe(v.at))return false;if(!hot&&v.f>.02&&(v.n=(v.n||0)+1)<14){this.left=9+rnd()*12;return true}
    if(this.sum||this.tale)return false;this.cv={k:'take',t:0};if(!hot)this.todo=[()=>this.do_sink()];this.left=1.7;return true},
  byMe(W){const g=this.g.position;return W.lv===this.lvNow()&&Math.hypot(W.x-g.x,W.z-g.z)<.95},
  /* 서 있을 때: 들고 있거나 두고 온 잔을 먼저 챙김 */
  cupNext(D,tired){const v=this.vs,free=byId(this.home)&&!taken({id:this.home,n:0},this),home=()=>free&&this.toSeat({id:this.home,n:0});if(!v)return false;
    if(v.at){if(v.at.home){if(v.f<=.02)this.vs=null;return false}if(D==='meet'||this.sum||this.box)return false;return this.do_sink()}
    if(D==='meet')return false;if(D==='off'||tired||this.need||hungry(this)||this.pack||this.box)return this.rid();if(v.f<=.02)return this.do_sink();
    const r=rnd();if(v.own&&r<(D==='work'?.92:.62)&&home())return true;if(r>.72&&!v.pl&&this.do_chat())return true;return this.sitBy()||v.own&&home()||this.do_sink()},
  /* 잔을 놓을 탁자가 앞에 있는 자리, 없으면 쉬는 자리 */
  sitBy(){const S=[];if(rnd()<.72)for(const s of items)if(s.t==='stool'&&s.lv===1&&!taken({id:s.id,n:0},this))S.push(s);S.sort((a,b)=>Math.hypot(a.x-this.where()[0],a.z-this.where()[1])-Math.hypot(b.x-this.where()[0],b.z-this.where()[1]));for(const s of S.slice(0,3))if(this.toSeat({id:s.id,n:0}))return true;return this.do_seat(i=>i.lv===1&&!T[i.t].lie&&!T[i.t].chair)},
  /* 앉은 자리에서 잔을 두는 곳 */
  cupSpot(S_){if(this.desk&&this.seat?.id===this.home)return mugHome(this);if(!this.tb||!S_)return null;const a=S_.a,f=.5,r=.21,i=byId(this.seat.id);return{x:S_.x+Math.sin(a)*f-Math.cos(a)*r,y:floorY(i.lv)+this.tb+.0352+(this.vs?.pl?.0065:0),z:S_.z+Math.cos(a)*f+Math.sin(a)*r,a:a+.35,lv:i.lv,i}},
  /* 앉은 자리에서 잔을 다룸. H 손에 들고 있는 자리, go 마실 때 · 탁자가 있으면 내려놓기 set · 한 모금 sip · 젓기 stir · 챙기기 take */
  atTable(dt,S_,go,H){const v=this.vs;let c=this.cv;if(!v||v.at&&!this.byMe(v.at)){this.cv=null;return}if(this.cw?.seat!==this.seat?.id)this.cw={...this.cupSpot(S_),seat:this.seat?.id};const W=v.at||this.cw;
    /* 놓을 탁자가 없는 자리: 손에 든 채로 마심 */if(W.x==null){this.sp_=K_((this.sp_||0)+(go||this.sg>0?dt/.75:-dt/.75),0,1);this.sg=go?3:(this.sg||0)-dt;if(v.pl===1){const D=H.clone();D.y-=.035;this.plate(D,1)}this.mug(H,1,v.f>.02?this.sp_:0);return}
    if(!c){if(!v.at){if(v.go&&this.left>6)v.go=0;c=v.go?null:{k:'set',t:0}}else if(v.pl&&!v.mix&&v.f>.8)c={k:'stir',t:0};else if(go&&v.f>.02)c={k:'sip',t:0};if(!c){if(!v.at){if(v.pl===1){const D=H.clone();D.y-=.035;this.plate(D,1)}this.mug(H,1,0)}return}this.cv=c}
    c.t+=dt;const q=c.t,C=V(W.x,W.y,W.z);
    if(c.k==='set'||c.k==='take'){const T_=c.k==='take',g=T_?1-smooth(.6,1.4,q):smooth(.1,1,q),L=H.clone().lerp(C,g);L.y+=.06*Math.sin(Math.PI*g);if(T_?q>.55&&v.at:q>1.1&&!v.at){v.at=T_?null:W;if(v.pl)v.pl=T_?1:2;if(T_)v.go=1}const h=T_?smooth(0,.5,q):1-smooth(1.15,1.6,q);this.mug(L,h,0,W.a);if(v.pl){const D=L.clone();D.y-=.035;this.plate(D,h)}this.chest.rotation.x+=.12*g*h;if(q>1.6)this.cv=null}
    else if(c.k==='sip'){const s=smooth(.62,1.5,q)*(1-smooth(3,3.85,q));if(q>.55&&q<3.95&&v.at)v.at=null;if(q>=3.95&&!v.at)v.at=W;this.mug(C,smooth(0,.5,q)*(1-smooth(4,4.45,q)),s,W.a);this.chest.rotation.x+=.13*(smooth(0,.5,q)*(1-smooth(.7,1.4,q))+smooth(3.1,3.8,q)*(1-smooth(4,4.4,q)));if(q>4.45)this.cv=null}
    else{/* 스푼: 받침에서 집어 두 바퀴 젓고, 다시 걸쳐 놓음 */const g=smooth(.55,1.05,q)*(1-smooth(3.05,3.55,q)),a=(q-1.2)*8.2,r=.013*smooth(1.1,1.4,q)*(1-smooth(2.8,3,q)),D=V(W.x,W.y-.018,W.z).add(this.dirAt(W.a,-.052,.036)),I=V(W.x+Math.sin(a)*r,W.y+.012+.075*(1-smooth(1,1.25,q)+smooth(2.85,3.1,q)),W.z+Math.cos(a)*r);v.sp=q>.5&&q<3.6?1:0;this.grab(0,'spoon',D.lerp(I,g),this.dir(.42,-.3,-.86).normalize(),this.dir(-.1,-.86,-.2),smooth(0,.45,q)*(1-smooth(3.65,4.1,q)));this.head.rotation.x+=.12*g;this.chest.rotation.x+=.1*smooth(0,.5,q)*(1-smooth(3.6,4.1,q));if(q>4.15){v.mix=1;v.sp=0;this.cv=null}}}
});
/* 서서 하는 일 */
Object.assign(HOWS,{pickup:['mug','tray'],lay:['mug','tray'],dish:['mug','tray'],rinse:['mug','tray'],back:['mug','tray'],park:['mug','rest'],cup:['mug','rest'],pull:['mug','grip']});
Object.assign(USING,{pickup:'잔 챙기는 중',lay:'잔 내려놓는 중',dish:'받침과 스푼 챙기는 중',rinse:'잔 씻는 중',back:'잔 정리하는 중',park:'커피 준비하는 중'});
const under_=(C,y=.035)=>C.clone().setY(C.y-y),SPOONF=(p,f=0)=>[p.dir(.45-.05*f,-.25,-.82),p.dir(-.1,-.86,-.2)];
Object.assign(EXTRA,{
  pickup({u,q,w,on}){const v=this.vs,W=u.W;if(!v){if(on)this.left=Math.min(this.left,.1);return}const C=V(W.x,W.y,W.z),g=smooth(.75,1.4,q);if(on&&q>.7&&v.at){v.at=null;if(v.pl)v.pl=1}const L=C.lerp(this.hands_(),g),k=smooth(.05,.6,q)*w;this.cupTo(u,L,k,W.a);if(v.pl)this.plate(under_(L),k);this.chest.rotation.x+=.16*(1-g)*smooth(0,.5,q)*w},
  lay({u,q,w,on}){const v=this.vs,W=u.W;if(!v){if(on)this.left=Math.min(this.left,.1);return}const g=smooth(.1,.95,q),k=(1-smooth(1.05,1.5,q))*w,L=this.hands_().lerp(V(W.x,W.y,W.z),g);if(on&&q>1&&!v.at)v.at=W;this.cupTo(u,L,k,W.a);this.chest.rotation.x+=.16*g*(1-smooth(1.05,1.5,q))*w},
  /* 자기 잔을 기계 옆에 잠깐 놓음 */
  park({u,q,w,P,on,i}){const v=this.vs,C=P(-.655,1.0055,.19),g=smooth(.1,.75,q);if(!v)return;if(on&&q>.85&&!v.at)v.at={x:C.x,y:C.y,z:C.z,a:yawAt(i),lv:i.lv,i};this.cupTo(u,this.hands_().lerp(C,g),(1-smooth(.9,1.3,q))*w,yawAt(i));this.chest.rotation.x+=.1*g*(1-smooth(1,1.4,q))*w},
  /* 줄에서 흰 잔을 집거나, 놓아 둔 자기 잔을 다시 듦 */
  cup({u,q,w,P,on,i,lean}){const v=this.vs;if(!u.W){if(v?.own&&v.at)u.W=v.at;else{const n=Math.max(0,rackLeft(i)-1),c=P(...slotOf(n));u.W={x:c.x,y:c.y,z:c.z,a:yawAt(i)}}}const W=u.W,g=smooth(.95,1.65,q),L=V(W.x,W.y,W.z).lerp(this.hands_(),g);L.y+=.07*Math.sin(Math.PI*smooth(.85,1.25,q));lean(.14*(1-g));if(on&&q>.82){if(!v)this.vs={own:0,f:0,at:null,bar:i.id};else if(v.at&&v.own)v.at=null}this.cupTo(u,L,smooth(.1,.75,q)*w,W.a)},
  /* 받침을 왼손에 얹고, 잔을 올리고, 스푼을 걸침 */
  dish({u,q,w,P,on,G,lean}){const v=this.vs;if(!v)return;const H=this.hands_(),S=P(...PLATES);lean(.06);if(on&&q>.72&&!v.pl){v.pl=1;v.sp=1}if(!v.pl)G(1,S,smooth(0,.55,q),'tray',undefined,this.dir(.7,.35,-.1),V(0,1,0));else this.plate(under_(S,0).lerp(under_(H),smooth(.78,1.4,q)),w);
    const e=smooth(1.3,1.75,q),k=q<2.2?1-smooth(1.9,2.2,q):smooth(3.75,4.15,q);this.cupTo(u,H.clone().add(this.dir(0,.12*(1-smooth(.9,1.4,q)),.08*(1-e))),k*w,null);
    if(q>1.9&&q<3.8){const g=smooth(2.55,3.2,q),J=P(...JAR);this.grab(0,'spoon',J.lerp(under_(H,.02).add(this.dir(-.052,.036,0)),g).add(V(0,.05*Math.sin(Math.PI*g),0)),...SPOONF(this,g),smooth(1.95,2.4,q)*(1-smooth(3.35,3.75,q))*w)}if(on){v.jar=q>2.45&&q<3.3?1:0;if(q>3.3)v.sp=0;/* 스푼을 집는 동안 잔은 받침 위에 */v.rest=q>1.88&&q<4.05?1:0}},
  /* 개수대: 받침을 옆에 놓고, 남은 것을 쏟고, 물에 돌려 헹구고, 털고, 받침을 다시 듦 */
  rinse({u,q,w,P,on,i,G,lean}){const v=this.vs;if(!v)return;const H=this.hands_(),dn=P(1.43,.9765,.17),S=P(SINKB.x,1.072,SINKB.z);lean(.1*smooth(.2,.8,q)*(1-smooth(4.8,5.4,q)));if(v.pl){const g=smooth(.1,.7,q)*(1-smooth(4.95,5.5,q));if(q<.8||q>4.5)this.plate(under_(H).lerp(dn,g),w*(q<.8?1-smooth(.74,.8,q)*.5:smooth(4.5,4.9,q)));if(on)v.pl=q>.75&&q<4.9?{x:dn.x,y:dn.y,z:dn.z,a:i.a+Math.PI,lv:i.lv}:1}
    if(on)u.wet=q>1.45&&q<3.95;/* 물꼭지 */const tp=smooth(.85,1.3,q)*(1-smooth(1.5,1.75,q))+smooth(3.5,3.9,q)*(1-smooth(4.1,4.4,q));if(tp>.01)G(1,P(SINKB.x-.12,1.012,-.17),tp,'point');
    const g=smooth(.8,1.3,q)*(1-smooth(4.75,5.3,q)),tip=smooth(1.3,1.75,q)*(1-smooth(2,2.3,q))+.55*smooth(3,3.3,q)*(1-smooth(3.6,3.9,q)),wr=smooth(2.1,2.4,q)*(1-smooth(3,3.3,q)),a=q*7,sh=q>4.1&&q<4.75?Math.sin((q-4.1)*2*Math.PI/.32)*.02:0,C=H.lerp(S,g);C.y+=sh+.02*tip;const U_=V(0,1,0).add(this.dir(1.6*tip+.22*wr*Math.sin(a),.2*wr*Math.cos(a),0)).normalize();if(on&&tip>.6)v.f=Math.max(0,v.f-(this.dt_||0)*3);this.grip(0,'cup',C,U_,this.dir(.95,-.3,0),w,undefined,V(-.75,-1,-.3));this.head.rotation.x+=.14*g*w;u.cupPos=g>.9?C.clone():null},
  /* 잔은 줄에, 스푼은 통에, 받침은 더미에 */
  back({u,q,w,P,on,i,lean}){const v=this.vs;if(!v&&!u.done)return;u.slot??=Math.min(7,rackLeft(i));const C=P(...slotOf(u.slot)),H=this.hands_(),g=smooth(.1,.85,q);if(u.pl)H.copy(u.H||H);lean(.12*g*(1-smooth(1.1,1.6,q)));if(!u.done){const L=H.clone().lerp(C,g);L.y+=.07*Math.sin(Math.PI*g);this.cupTo(u,L,w,yawAt(i));if(on&&q>.95){u.done=1;u.pl=v.pl?1:0;u.H=H.clone();this.vs=null}}else if(q<1.4)this.cupTo(u,C,(1-smooth(1,1.35,q))*w,yawAt(i));
    if(u.pl||v?.pl){const S=P(...PLATES);if(q<3.9){this.prop(u.sp?'saucer':'dish');this.grab(1,'dish',under_(H).lerp(S,smooth(3,3.65,q)),this.dir(.62,.76,-.06),V(0,1,0),w*(1-smooth(3.75,4,q)),'tray',V(.5,-1,-.3));if(q>3.72)this.prop()}else this.prop();if(on&&u.done){u.sp=q>1.95;if(q>1.4&&q<3)this.grab(0,'spoon',under_(H,.02).add(this.dir(-.052,.036,0)).lerp(P(...JAR),smooth(1.95,2.6,q)),...SPOONF(this),smooth(1.45,1.85,q)*(1-smooth(2.65,2.95,q))*w)}}}
});
/* 물낯: 잔이 빨라지고 느려지는 만큼 쏠렸다가 가라앉음 */
const CQ_=V(),CU_=V(),CN_=V(),CW_=V();
function brimOf(m,L,f,R,sl,dt,k=1){L.visible=f>.012;if(!L.visible)return;m.updateWorldMatrix(true,true);const C=CQ_.setFromMatrixPosition(m.matrixWorld),A=CU_.set(0,1,0).transformDirection(m.matrixWorld);if(sl.x==null||Math.abs(C.x-sl.px)+Math.abs(C.z-sl.pz)>.3)Object.assign(sl,{x:C.x,z:C.z,vx:0,vz:0,px:C.x,pz:C.z});else if(dt>0){const h=Math.min(dt,.05)/3,cx=(C.x-sl.px)/dt,cz=(C.z-sl.pz)/dt;for(let n=0;n<3;n++){sl.vx+=((C.x-sl.x)*529-(sl.vx-cx)*5)*h;sl.vz+=((C.z-sl.z)*529-(sl.vz-cz)*5)*h;sl.x+=sl.vx*h;sl.z+=sl.vz*h}sl.px=C.x;sl.pz=C.z}
  const N=CN_.set(K_((C.x-sl.x)*70,-.3,.3),1,K_((C.z-sl.z)*70,-.3,.3)).normalize(),u=L.material.uniforms,s=Math.sqrt(Math.max(0,1-A.dot(N)**2)),P=m.localToWorld(CW_.set(0,R.b+f*R.h*.93,0));/* 눕힌 병: 가운데에서 남은 양만큼 위아래로 */if(R.lie)P.lerp(m.localToWorld(u.P.value.set(0,R.lie,0)),s*s).addScaledVector(N,s*(2*f-1)*R.r*k*.9);
  /* 가장자리의 가장 낮은 곳을 넘지 못함 */const low=m.localToWorld(u.P.value.set(0,R.top,0)).dot(N)-(R.rim||R.r)*k*s,o=P.dot(N)-low+.0014*k;if(o>0)P.addScaledVector(N,-o);u.P.value.copy(P);u.N.value.copy(N);u.A.value.copy(A);u.R.value=R.r*k}
/* 유리병과 물 */
const BOTL={b:-.0565,h:.155,r:.0288,top:.116,rim:.0118,lie:0},BOTG=wheel([[0,-.06],[.027,-.06],[.031,-.055],[.031,.045],[.028,.062],[.0165,.085],[.0135,.095],[.0135,.118]],20),BOTW=wheel([[0,-.0565],[.026,-.0562],[.0288,-.052],[.0288,.044],[.026,.06],[.0148,.083],[.0118,.094],[.0118,.116]],20),glazeM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec3 n;void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 n;void main(){vec3 m=normalize(n);float z=abs(m.z),e=smoothstep(.40,.47,z),h=smoothstep(.05,.0,abs(m.x+.55)-.07);gl_FragColor=vec4(mix(vec3(.071,.042,.032),mix(vec3(.62,.80,.78),vec3(1.),h),e),mix(1.,mix(.20,.85,h),e));
#include <colorspace_fragment>
}`});
MADE.bottle=b=>{b.tube(.0145,.013,0,.112,0,'#f4f3ee');b.add(wheel([[.0314,-.03],[.0314,.018]],20),I4,'#b9cdb2',0)};
const bottled=(m,p)=>{const w=new THREE.Mesh(BOTW,p?(p.ju??=juice('#8fbfc9','#c9e4e8',BOTL.r,.72)):juice("#8fbfc9","#c9e4e8",BOTL.r,.72)),g=new THREE.Mesh(BOTG,glazeM);w.renderOrder=2;g.renderOrder=3;m.add(w,g);m.water=w;return m};
MADE.bottle.more=bottled;
function cupsRun(dt,t){restRun();for(const p of folk){const v=p.vs,m=p.cup;/* 잔이 사라졌으면 잔을 다루던 손도 거기서 끝 */if(p.away&&v||p.cv&&!v)p.vs=p.cv=null;if(!m)continue;if(!p.vs||p.away){m.visible=false;continue}/* 커피가 잔에 차오르고 식음. 다른 층을 보고 있어도 그대로 흐름 */{const u=p.u;if(p.mode==='use'&&u?.k==='pull'&&v.at&&u.t>3.12&&u.t<4.9){v.f=Math.max(v.f,K_((u.t-3.15)/1.65,0,.97));v.hot=1;v.mix=0}v.hot=Math.max(0,(v.hot??1)-dt/200)}const c=v.own?mugOf(p):WARE;if(m.hue!==c){m.hue=c;m.children[0].geometry=m.children[1].geometry=cupGeo(c)}
    /* 왼손의 받침 위에 놓인 잔 */const on_=v.rest&&p.pm&&/dish|saucer/.test(p.pk)&&p.mode==='use',C_=on_&&p.pm.localToWorld(V(0,.0352,0));p.cupAt(on_?{x:C_.x,y:C_.y,z:C_.z,a:p.g.rotation.y+.35}:v.at);const lv=v.at?v.at.lv:p.lvNow(),on=seen_(lv);m.visible=on&&(!!v.at||p.g.visible&&!(p.sitK>0&&T[byId(p.seat?.id)?.t]?.lie));if(!m.visible)continue;
    if(cam.h<34)brimOf(m,p.joe,v.f,CUPIN,p.sl_??={},dt);else p.joe.visible=false;
    /* 김 */if(cam.h<7&&v.f>.2&&v.hot>.05&&p.mode!=='use'&&!(p.sup>.3)){const C=m.localToWorld(V(0,.05,0));for(let k=0;k<2;k++){const n='h'+p.id+k,s=wisp(n),x=(t*.34+k/2+p.seed)%1;s.visible=true;s.material.opacity=.6*v.hot*Math.sin(x*Math.PI);s.scale.set(k?.8:-.8,.8,.8);s.rotation.y=Math.atan2(camera.position.x-ctl.target.x,camera.position.z-ctl.target.z);s.position.set(C.x+(k?.012:-.01),C.y+x*.13,C.z);used.add(n)}}
    /* 놓인 받침 */const D=v.pl===2?v.at||p.cw:v.pl&&v.pl!==1?v.pl:null;if(D?.x!=null&&seen_(D.lv)){const d=elem((v.sp?'sc':'ds')+p.id,()=>{const b=new Batch();MADE[v.sp?'saucer':'dish'](b);return inkOn(b.build())});d.position.set(D.x,D.y-(v.pl===2?.0352:0),D.z);d.rotation.y=D.a}}
  for(const p of folk){const u=p.mode==='use'?p.u:null,/* 오른손의 스푼 */on=p.g.visible&&!p.away&&(p.cv?.k==='stir'&&p.vs?.sp||u?.k==='dish'&&p.vs?.jar||u?.k==='back'&&u.pl&&u.t>1.85&&u.t<2.6);if(p.sm_&&p.sm_.parent!==p.arm[0][3])p.sm_=null;if(on&&!p.sm_)p.sm_=inkOn(p.attach(0,'spoon'));if(p.sm_)p.sm_.visible=!!on;
    /* 병 속의 물 */if(p.pk==='bottle'&&p.pm?.water&&p.g.visible&&cam.h<34)brimOf(p.pm,p.pm.water,p.bt?.f??.92,BOTL,p.sb_l??={},dt,p.k);
    /* 개수대의 물 */const i=u?.i;if(u?.k!=='rinse'||!i||!seen_(i.lv)||!u.wet)continue;const W=(x,y,z)=>{const s=spin({x,z},i.x,i.z,i.a);return V(X(s.x),floorY(i.lv)+y,Z(s.z))},A=W(SINKB.x,SINKB.out,SINKB.z),low=W(SINKB.x,.862,SINKB.z),H=u.cupPos;if(H){rill('sk'+p.id,A,V(A.x,H.y+.02,A.z),.0075,t);rill('sl'+p.id,V(A.x,H.y-.03,A.z),low,.006,t*1.1)}else rill('sk'+p.id,A,low,.0075,t);if(Math.random()<dt*22)spray(A.x,(H?.y||low.y)+.02,A.z,1,.3,.4,.005,i,low.y)}}
