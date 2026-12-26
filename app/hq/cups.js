/* 새 사옥 — 잔과 마실 것.
   잔 · 받침 · 스푼은 저마다 다른 물건. 커피는 따른 만큼 차고 마신 만큼 줄며, 잔을 기울여도 물낯은 수평을 지킴.
   앞에 탁자가 있으면 내려놓고, 마실 때만 손잡이를 잡아 가장자리를 입에 댐. 다 마시면 개수대에서 헹구어 제자리에.
   책상마다 자기 잔이 하나씩 있고, 쉬는 자리에서는 커피 바의 흰 잔을 씀.
   vs 들고 있거나 내려놓은 잔: f 남은 양 · own 자기 잔 · at 놓인 자리(없으면 오른손) · pl 받침(1 왼손, 자리면 탁자) · sp 스푼을 뺀 동안 */
'use strict';
const CUPIN={b:-.0302,h:.0735,r:.0332,top:.0432,lip:.0362},I4=new THREE.Matrix4(),wheel=(L,n=26)=>new THREE.LatheGeometry(L.map(p=>new THREE.Vector2(...p)),n);
HELD.cup={y:[1,0,0],z:[0,1,0],o:[.002,.064,.096],how:'mug'};GRIP.mug=[.5,1.3,.5,1.42,-.1,-.5,.3,.2];
MADE.cup=function(b,c='#fbf9f3'){for(const[L,k]of[[[[0,-.035],[.0265,-.035]],c],[[[.0265,-.035],[.031,-.0305],[.0345,-.018],[.0362,.006],[.0366,.0425]],c],[[[.0366,.0425],[.0354,.0437],[.0342,.0427]],c],[[[.0342,.0427],[.0336,0],[.032,-.02],[.0275,-.0302],[0,-.0305]],'#efe8da']])b.add(wheel(L),I4,k,0);
  b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-.034,.026,0),V(-.052,.0305,0),V(-.0675,.019,0),V(-.0685,-.003,0),V(-.059,-.0215,0),V(-.0335,-.026,0)]),18,.0056,9),I4,c,0)};
/* 받침과 스푼. 스푼은 받침의 몸 쪽에 걸쳐 있음 */
MADE.saucer=b=>{for(const L of[[[0,-.006],[.034,-.006]],[[.034,-.006],[.05,-.002],[.0715,.0085]],[[.0715,.0085],[.0724,.0102],[.0708,.0108]],[[.0708,.0108],[.05,.0012],[.038,0],[0,0]]])b.add(wheel(L,30),I4,'#fbf9f3',0)};
MADE.spoon=b=>{b.add(new THREE.SphereGeometry(.0105,12,8).scale(1,.32,1.45),I4,'#b9c1c1',0);b.add(new THREE.BoxGeometry(.0048,.0024,.1),new THREE.Matrix4().makeRotationX(-.06).setPosition(0,.0032,.062),'#b9c1c1',0)};
MADE.dish=b=>{MADE.saucer(b);b.add(new THREE.SphereGeometry(.0105,12,8).scale(1.45,.32,1),new THREE.Matrix4().setPosition(-.034,.011,-.052),'#b9c1c1',0);b.add(new THREE.BoxGeometry(.1,.0024,.0048),new THREE.Matrix4().makeRotationZ(.06).setPosition(.028,.0135,-.052),'#b9c1c1',0)};
Object.assign(HELD,{saucer:{y:[0,0,1],z:[0,1,0],o:[.01,.128,.024],how:'open'},dish:{y:[0,0,1],z:[0,1,0],o:[.01,.128,.024],how:'open'},spoon:{y:[0,0,1],z:[0,-1,0],o:[.012,.19,.03],how:'pinch'}});
/* 마실 것: 물낯보다 위는 그리지 않고, 뒷면이 비치는 자리를 물낯 색으로 칠함. 어느 쪽으로 기울여도 맞음 */
const LIQG=wheel([[0,-.0301],[.0272,-.0298],[.0316,-.02],[.0332,0],[.0338,.0425]],24),juice=(c,e,R,o=1)=>new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:o<1,clipping:true,clippingPlanes:CUT,uniforms:{P:{value:V()},N:{value:V(0,1,0)},A:{value:V(0,1,0)},R:{value:R},c:{value:new THREE.Color(c)},e:{value:new THREE.Color(e)},o:{value:o},on:U.on},vertexShader:`#include <clipping_planes_pars_vertex>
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
const MUGC=['#c5d3c0','#ebcfb0','#bccfd8','#dfb39d','#a5b8a6','#efdfb8'],CUPG=new Map(),mugOf=p=>p.sp?.mug||MUGC[Math.max(0,folk.indexOf(p))%6];
const cupGeo=c=>{let q=CUPG.get(c);if(!q){const b=new Batch();MADE.cup(b,c);q=b.build().children[0].geometry;CUPG.set(c,q)}return q};
/* 손에 든 것에도 사람과 같은 윤곽선 */
const inkOn=g=>{for(const m of[...g.children])if(m.isMesh&&m.material===flat){const k=new THREE.Mesh(m.geometry,INKP);k.name='ink';g.add(k)}return g};
/* 제 책상에서 자기 잔이 놓이는 자리: 마우스 너머 */
function mugHome(p){const i=byId(p.home);if(!i)return null;let b=null,bd=.8;for(const o of DESKS[i.lv]?.L||[]){if(!o.m)continue;const d=Math.hypot(o.px-i.x,o.pz-i.z);if(d<bd){bd=d;b=o}}if(!b)return null;const c=Math.cos(b.a),s=Math.sin(b.a);return{x:X(b.m.x+.045*c-.165*s),y:floorY(i.lv)+b.m.y+.035,z:Z(b.m.z-.045*s-.165*c),a:b.a+Math.PI+.35,lv:i.lv,i}}
/* 커피 바의 흰 잔 여덟 개 */
const RACK=new Map(),slotOf=k=>[.56+(k%4)*.125,.9705+.035,k<4?.1:-.06],rackOf=i=>{let r=RACK.get(i.id);if(!r)RACK.set(i.id,r={n:8,g:null,was:-1});return r};
const rested={sig:'',g:new Map()};
/* 쓰지 않는 잔들: 책상의 자기 잔과 커피 바의 흰 잔 */
function restRun(){let sig='';const L=[];for(const p of folk){const h=p.home&&!(p.vs&&(p.vs.own||p.vs.at?.lv!=null&&p.vs.at.home))&&mugHome(p);if(h&&seen_(h.lv)){L.push([mugOf(p),h]);sig+=p.id+mugOf(p)+h.x.toFixed(2)+h.z.toFixed(2)+h.lv+';'}}
  for(const i of items)if(i.t==='coffee'&&seen_(i.lv)&&!(held&&held.ids.has(i.id))){const r=rackOf(i);for(let k=0;k<r.n;k++){const[x,y,z]=slotOf(k),q=spin({x,z},i.x,i.z,i.a);L.push(['#fbf9f3',{x:X(q.x),y:floorY(i.lv)+y,z:Z(q.z),a:i.a+Math.PI+.35,lv:i.lv}])}sig+=i.id+r.n+i.x.toFixed(2)+i.z.toFixed(2)+i.a.toFixed(2)+';'}
  if(sig===rested.sig)return;rested.sig=sig;for(const g of rested.g.values())g.count=0;const N=new Map();for(const[c,h]of L){let g=rested.g.get(c);if(!g){g={m:[flat,INKS].map((mt,n)=>{const m=new THREE.InstancedMesh(cupGeo(c),mt,24);m.frustumCulled=false;if(n)m.name='ink';scene.add(m);return m})};rested.g.set(c,g)}const k=N.get(c)||0;if(k>=24)continue;N.set(c,k+1);CM.makeRotationY(h.a);CM.setPosition(h.x,h.y,h.z);for(const m of g.m)m.setMatrixAt(k,CM)}
  for(const[c,g]of rested.g)for(const m of g.m){m.count=N.get(c)||0;m.visible=m.count>0;m.instanceMatrix.needsUpdate=true}}
Object.defineProperties(Person.prototype,{
  /* 마실 것이 남은 잔이 있음. 켜면 가득 찬 흰 잔을 받아 듦 */
  coffee:{get(){return!!this.vs&&this.vs.f>.02},set(v){if(v){this.vs??={own:0,at:null,f:1};this.vs.f=Math.max(.9,this.vs.f)}else this.vs=null}},
  /* 지금 오른손에 잔이 있음 */
  cupped:{get(){return!!this.vs&&!this.vs.at}}});
Object.assign(Person.prototype,{
  /* 몸을 새로 지은 뒤 잔을 다시 쥐여 줌 */
  cupUp(){if(this.cup?.parent)this.cup.parent.remove(this.cup);const g=this.cup=new THREE.Group();g.add(new THREE.Mesh(cupGeo('#fbf9f3'),flat),new THREE.Mesh(cupGeo('#fbf9f3'),INKP),this.joe=new THREE.Mesh(LIQG,this.joe?.material||juice('#5a3725','#a06f47',CUPIN.r)));g.children[1].name='ink';g.visible=false;this.cupAt()},
  cupAt(w){const m=this.cup;if(w){if(m.parent!==scene)scene.add(m);m.position.set(w.x,w.y,w.z);m.rotation.set(0,w.a,0);m.scale.setScalar(1)}else if(m.parent!==this.arm[0][3]){const H=HELD.cup,s=this.arm[0][2],v=q=>V(-s*q[0],-q[1],-q[2]),y=v(H.y),z=v(H.z);this.arm[0][3].add(m);m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(y,z),y,z));m.position.copy(v(this.palmAt('cup')));m.scale.setScalar(1/this.k)}},
  /* 오른손의 잔: C 에 들고 있다가(sip 0) 가장자리를 입에 대고(1) 남은 만큼 기울임. A 는 놓여 있던 잔의 방향 */
  mug(C,k,sip,A){if(k<=.01||!this.vs&&!this.mugged)return;const v=this.vs,f=v?v.f:1,e=sip*sip*(3-2*sip),R=CUPIN;this.sup=Math.max(this.sup||0,e*k);const q=.08*(A==null?1:e)+(Math.atan((1-f)*2.05)*.92+.1)*smooth(.6,1,e),U=this.dir(-Math.sin(q),0,Math.cos(q)),B=this.dir(-Math.cos(q),0,-Math.sin(q)),M=this.headAt(V(0,-.0215,.0935)).addScaledVector(U,-R.top).addScaledVector(B,-R.lip),F0=A==null?this.dir(.95,-.3,0):V(Math.sin(A),0,Math.cos(A)),u=V(0,1,0).lerp(U,smooth(.35,1,e));const P=C.clone().lerp(M,e);P.y+=.03*Math.sin(Math.PI*e);this.grip(0,'cup',P,u,F0.lerp(this.dir(.76,-.65,0),e),k,undefined,V(-.75-.25*e,-1,-.3+.5*e));this.head.rotation.x-=(.03+.2*(1-f))*smooth(.5,1,e)*k;
    /* 입에 닿아 있는 동안 줄어듦 */if(v&&e>.93&&k>.8&&v.f>0){v.f=Math.max(0,v.f-(this.dt_||0)*.115);if(!v.sip){v.sip=1;v.n=(v.n||0)+1}}else if(e<.5&&v)v.sip=0},
  /* 놓인 잔이나 놓을 자리 곁으로. W 자리, then 그다음 */
  byCup(W,k,T_,then){const lv=W.lv,x=W.x+11,z=W.z+13,c=this.where(),S=[];for(let j=0;j<16;j++){const a=j*Math.PI/8;for(const r of[.5,.62]){const p=near(lv,x+Math.sin(a)*r,z+Math.cos(a)*r,.3,.24);if(!p)continue;const d=Math.hypot(p[0]-x,p[1]-z);if(d<.36||d>.74)continue;/* 잔을 쥐는 방향이 몸 앞에 올수록 좋음 */const f=Math.atan2(x-p[0],z-p[1]);S.push([Math.abs(turn_(W.a-f))*1.2+Math.abs(d-.52)*2+(this.lvNow()===lv?Math.hypot(p[0]-c[0],p[1]-c[1])*.12:0),p,f])}}S.sort((a,b)=>a[0]-b[0]);
    for(const[,p,f]of S.slice(0,5))if(this.goTo(lv,p,()=>{const w=this.where();this.u={k,i:W.i||byId(this.home)||items[0],t:0,T:T_,W,then,w:0,most:.3};this.stay('use',Math.atan2(x-w[0],z-w[1])-.12,T_)})){this.spot=null;return true}return false},
  /* 놓아 둔 잔을 집음 · 들고 있는 잔을 내려놓음 */
  picks(){const v=this.vs,W=v?.at;return!!W&&this.byCup(W,'pick',v.pl?2.2:1.5)},
  lays(W){return!!W&&this.byCup(W,'lay',1.6)},
  /* 다 마신 잔: 개수대에서 헹구고, 흰 잔은 제자리에 */
  do_sink(){const v=this.vs;if(!v)return false;if(v.at){if(!this.picks())return false;this.todo=[()=>this.do_sink()];return true}const i=this.pick(i=>i.t==='coffee'&&!folk.some(o=>o!==this&&o.spot===i.id&&o.u?.k==='rinse'));if(!i)return false;this.todo=v.own?[]:[()=>this.useAt(i,'back',.62,v.pl?4.4:1.8)];if(this.useAt(i,'rinse',1.7,5.8))return true;this.todo=null;return false},
  /* 두 손이 비어야 하는 일 앞에서 잔을 치움 */
  rid(){if(!this.cupped)return false;const v=this.vs,h=v.own&&mugHome(this);if(h&&this.lays({...h,home:1}))return true;return this.do_sink()},
  /* 자리마다 잔을 두는 곳 */
  cupSpot(S_){if(this.desk&&this.seat?.id===this.home){const h=mugHome(this);return h&&{...h,home:1}}if(!this.tb||!S_)return null;const a=S_.a,f=.455,r=.225,i=byId(this.seat.id);return{x:S_.x+Math.sin(a)*f-Math.cos(a)*r,y:floorY(i.lv)+this.tb+.0355+(this.vs?.pl?.006:0),z:S_.z+Math.cos(a)*f+Math.sin(a)*r,a:a+.35,lv:i.lv,i}},
  /* 앉은 앞에 탁자가 있을 때: 내려놓기 set · 한 모금 sip · 젓기 stir */
  atTable(dt,t,S_,go,hold_){const v=this.vs;let c=this.cv;if(!v){this.cv=null;return}const W=v.at||(this.cw=this.cw&&this.cw.seat===this.seat?.id?this.cw:{...this.cupSpot(S_),seat:this.seat?.id});if(W.x==null)return;
    if(!c){if(!v.at)c={k:'set',t:0};else if(v.pl&&!v.mix&&v.f>.8)c={k:'stir',t:0};else if(go&&v.f>.02)c={k:'sip',t:0};if(!c)return;this.cv=c}
    c.t+=dt;const q=c.t,C=V(W.x,W.y,W.z);
    if(c.k==='set'){const g=smooth(.1,1,q),L=C.clone();L.y+=.1*Math.sin(Math.PI*smooth(.1,1,q))+.012*(1-smooth(.85,1.05,q));if(!v.at)this.mug(hold_.clone().lerp(L,g),1,0,W.a);else this.mug(C.clone().addScaledVector(this.dir(-.03,.05,.0),smooth(1.15,1.5,q)),1-smooth(1.15,1.6,q),0,W.a);if(v.pl===1){const D=hold_.clone().lerp(L,g);D.y-=.035;this.plate(D,1-smooth(1.1,1.5,q))}if(q>1.1&&!v.at){v.at=W;if(v.pl)v.pl=2}if(q>1.6)this.cv=null}
    else if(c.k==='sip'){const s=smooth(.62,1.5,q)*(1-smooth(3,3.85,q));if(q>.55&&q<3.95&&v.at)v.at=null;if(q>=3.95&&!v.at)v.at=W;this.mug(C,smooth(0,.5,q)*(1-smooth(4,4.45,q)),s,W.a);this.chest.rotation.x+=.05*(smooth(0,.5,q)*(1-smooth(1,1.5,q))+smooth(3.1,3.7,q)*(1-smooth(4,4.4,q)));if(q>4.45)this.cv=null}
    else{/* 스푼: 받침에서 집어 두어 바퀴 반 젓고, 다시 걸쳐 놓음 */const g=smooth(.55,1.05,q)*(1-smooth(3.05,3.55,q)),a=(q-1.2)*8.2,r=.013*smooth(1.1,1.4,q)*(1-smooth(2.8,3,q)),D=V(W.x,W.y-.018,W.z).add(this.dirAt(W.a,-.052,.03)),I=V(W.x+Math.sin(a)*r,W.y+.012+.075*(1-smooth(1,1.25,q)+smooth(2.85,3.1,q)),W.z+Math.cos(a)*r),T_=D.lerp(I,g);v.sp=q>.5&&q<3.6?1:0;const F=this.dir(.42,-.3,-.86).normalize(),P=this.dir(-.1,-.86,-.2);this.grab(0,'spoon',T_,F,P,smooth(0,.45,q)*(1-smooth(3.65,4.1,q)));this.head.rotation.x+=.12*g;if(q>4.15){v.mix=1;v.sp=0;this.cv=null}}},
  /* 놓인 방향 a 를 앞으로 볼 때의 앞 · 오른쪽 */
  dirAt(a,f,r){return V(Math.sin(a)*f-Math.cos(a)*r,0,Math.cos(a)*f+Math.sin(a)*r)},
  /* 왼손바닥 위의 받침 */
  plate(C,k){if(k<=.01)return;this.prop(this.vs?.sp?'saucer':'dish');this.grab(1,'dish',C,this.dir(.62,.76,-.06),V(0,1,0).add(this.dir(.0,.1,0)),k,'open',V(.5,-1,-.3))}
});
/* 서서 하는 일 */
Object.assign(HOWS,{pick:['mug','open'],lay:['mug','open'],dish:['mug','open'],rinse:['mug','open'],back:['mug','open'],park:['mug','rest']});HOWS.cup=['mug','rest'];HOWS.pull=['mug','grip'];
Object.assign(USING,{pick:'잔 챙기는 중',lay:'잔 내려놓는 중',dish:'받침과 스푼 챙기는 중',rinse:'잔 씻는 중',back:'잔 정리하는 중',park:'커피 준비하는 중'});
const cupHand=(p,C,k,A)=>{if(k>0)p.mug(C,k,0,A)};
Object.assign(EXTRA,{
  pick({u,q,w,on}){const v=this.vs,W=u.W;if(!v){if(on)this.left=Math.min(this.left,.1);return}const C=V(W.x,W.y,W.z),H=this.hands_(),g=smooth(.75,1.4,q);if(on&&q>.7&&v.at){v.at=null;if(v.pl)v.pl=1}cupHand(this,C.lerp(H,g),smooth(.05,.6,q)*w,W.a);if(v.pl){const D=V(W.x,W.y-.035,W.z).lerp(H.clone().setY(H.y-.035),g);this.plate(D,smooth(.05,.6,q)*w)}this.chest.rotation.x+=.16*(1-g)*smooth(0,.5,q)*w},
  lay({u,q,w,on}){const v=this.vs,W=u.W;if(!v){if(on)this.left=Math.min(this.left,.1);return}const C=V(W.x,W.y,W.z),H=this.hands_(),g=smooth(.1,.95,q);if(on&&q>1&&!v.at){if(v.own&&v.f<.02&&W.home){this.vs=null;return}v.at=W}cupHand(this,H.lerp(C,g),(1-smooth(1.05,1.5,q))*w,W.a);this.chest.rotation.x+=.16*g*(1-smooth(1.05,1.5,q))*w},
  /* 자기 잔을 기계 옆에 잠깐 놓음 */
  park({q,w,P,on,i}){const v=this.vs,C=P(-.68,1.0055,.17),g=smooth(.1,.75,q);if(!v)return;if(on&&q>.85&&!v.at)v.at={x:C.x,y:C.y,z:C.z,a:i.a+Math.PI+.35,lv:i.lv,i};cupHand(this,this.hands_().lerp(C,g),(1-smooth(.9,1.3,q))*w,i.a+Math.PI+.35);this.chest.rotation.x+=.1*g*(1-smooth(1,1.4,q))*w},
  /* 받침을 왼손에 얹고, 잔을 올리고, 스푼을 걸침 */
  dish({q,w,P,on,i,G,lean}){const v=this.vs;if(!v)return;const H=this.hands_(),D=H.clone();D.y-=.035;lean(.06);if(q<.75)G(1,P(.3,1.0,.12),smooth(0,.5,q)*(1-smooth(.75,1,q)),'open');if(on&&q>.7&&!v.pl){v.pl=1;v.sp=1}if(v.pl)this.plate(P(.3,1.0,.12).lerp(D,smooth(.75,1.4,q)),w);const e=smooth(1.35,1.75,q);cupHand(this,H.clone().add(V(0,.07*(1-e),0)).add(this.dir(0,.12*(1-smooth(1,1.5,q)),0)),(1-smooth(1.9,2.2,q)+smooth(3.7,4.1,q))*w,null);if(q>1.9&&q<3.8){const g=smooth(2.55,3.2,q),T_=P(.44,1.06,.05).lerp(D.clone().add(this.dir(-.052,.03,.02)),g);this.grab(0,'spoon',T_,this.dir(.5-.1*g,-.25,-.8),this.dir(-.1,-.86,-.2),smooth(1.95,2.4,q)*(1-smooth(3.35,3.75,q))*w)}if(on){v.jar=q>2.45&&q<3.3?1:0;if(q>3.3)v.sp=0}},
  /* 개수대: 받침을 옆에 놓고, 남은 것을 쏟고, 물에 돌려 헹구고, 털고, 받침을 다시 듦 */
  rinse({u,q,w,P,on,i,G,lean,t}){const v=this.vs;if(!v)return;const H=this.hands_(),dn=P(1.355,.977,.15),S_=P(SINKB.x,1.075,SINKB.z);lean(.1*smooth(.2,.8,q)*(1-smooth(4.8,5.4,q)));if(v.pl){const g=smooth(.1,.7,q)*(1-smooth(4.9,5.5,q));if(q<.8||q>4.85)this.plate(H.clone().setY(H.y-.035).lerp(dn,g),w*(q<.8?1:smooth(4.5,4.9,q)));if(on)v.pl=q>.75&&q<4.9?{x:dn.x,y:dn.y,z:dn.z,a:i.a+Math.PI,lv:i.lv}:1}
    u.wet=q>1.45&&q<3.95;if((q>.85&&q<1.75)||(q>3.5&&q<4.4))G(1,P(SINKB.x-.12,1.012,-.17),q<2?smooth(.85,1.3,q)*(1-smooth(1.5,1.75,q)):smooth(3.5,3.9,q)*(1-smooth(4.1,4.4,q)),'point');u.open_=smooth(1.35,1.5,q)*(1-smooth(3.92,4.05,q));
    const g=smooth(.8,1.3,q)*(1-smooth(4.75,5.3,q)),tip=smooth(1.3,1.75,q)*(1-smooth(2,2.3,q))+.55*smooth(3,3.3,q)*(1-smooth(3.6,3.9,q)),wr=smooth(2.1,2.4,q)*(1-smooth(3,3.3,q)),a=q*7,sh=q>4.1&&q<4.75?Math.sin((q-4.1)*2*Math.PI/.32)*.02:0,C=H.lerp(S_,g);C.y+=sh+.02*tip;const U_=V(0,1,0).add(this.dir(1.6*tip+.22*wr*Math.sin(a),.2*wr*Math.cos(a),0)).normalize();if(on&&tip>.6)v.f=Math.max(0,v.f-(this.dt_||0)*3);this.grip(0,'cup',C,U_,this.dir(.95,-.3,0),w,undefined,V(-.75,-1,-.3));this.head.rotation.x+=.14*g*w;u.cupPos=g>.9?C.clone():null},
  /* 잔은 줄에, 스푼은 통에, 받침은 더미에 */
  back({q,w,P,on,i,G,lean}){const v=this.vs,r=rackOf(i);if(!v&&!this.u.done)return;const n=this.u.slot??=Math.min(7,r.n),[x,y,z]=slotOf(n),C=P(x,y,z),H=this.hands_(),D=H.clone().setY(H.y-.035),A=i.a+Math.PI+.35,g=smooth(.1,.85,q);lean(.12*g);if(!this.u.done){cupHand(this,H.lerp(C,g),w,A);if(on&&q>.95){this.u.done=1;this.u.pl=v.pl?1:0;r.n=Math.min(8,r.n+1);this.vs=null}}else if(q<1.4){this.mugged=1;this.mug(C,(1-smooth(1,1.35,q))*w,0,A);this.mugged=0}
    if(this.u.pl||v?.pl){const g2=smooth(3,3.7,q);if(q<3.75)this.plate(D.lerp(P(.3,1.0,.12),g2),w);if(on){this.u.sp=q>2.0;if(q>1.4&&q<3){const e=smooth(1.9,2.6,q);this.grab(0,'spoon',D.clone().add(this.dir(-.052,.03,.02)).lerp(P(.44,1.06,.05),e),this.dir(.45,-.25,-.8),this.dir(-.1,-.86,-.2),smooth(1.45,1.85,q)*(1-smooth(2.65,2.95,q))*w)}}}}
});
/* 서서 두 손을 모으는 자리 */Person.prototype.hands_=function(){const p=this.g.position;return V(p.x,p.y+1.09*this.k,p.z).add(this.dir(.31,.1,0))};
/* 개수대: 볼 가운데와 물 떨어지는 자리 */const SINKB={x:1.71,z:.03,out:1.2};
/* 물낯: 잔이 빨라지고 느려지는 만큼 쏠렸다가 가라앉음 */
const cq_=V(),cu_=V(),cn_=V(),cw_=V();
function brimOf(m,L,f,R,sl,dt,k=1){L.visible=f>.012;if(!L.visible)return;m.updateWorldMatrix(true,false);const C=cq_.setFromMatrixPosition(m.matrixWorld),A=cu_.set(0,1,0).transformDirection(m.matrixWorld);if(sl.x==null||Math.abs(C.x-sl.px)+Math.abs(C.z-sl.pz)>.3)Object.assign(sl,{x:C.x,z:C.z,vx:0,vz:0,px:C.x,pz:C.z});else if(dt>0){const h=Math.min(dt,.05)/3,cx=(C.x-sl.px)/dt,cz=(C.z-sl.pz)/dt;for(let n=0;n<3;n++){sl.vx+=((C.x-sl.x)*529-(sl.vx-cx)*5)*h;sl.vz+=((C.z-sl.z)*529-(sl.vz-cz)*5)*h;sl.x+=sl.vx*h;sl.z+=sl.vz*h}sl.px=C.x;sl.pz=C.z}
  const N=cn_.set(K_((C.x-sl.x)*70,-.3,.3),1,K_((C.z-sl.z)*70,-.3,.3)).normalize(),P=m.localToWorld(cw_.set(0,R.b+f*R.h*.93,0)),u=L.material.uniforms;/* 가장자리의 가장 낮은 곳을 넘지 못함 */u.P.value.set(0,R.top,0);const low=m.localToWorld(u.P.value).dot(N)-R.r*k*Math.sqrt(Math.max(0,1-A.dot(N)**2)),o=P.dot(N)-low+.0014*k;if(o>0)P.addScaledVector(N,-o);u.P.value.copy(P);u.N.value.copy(N);u.A.value.copy(A);u.R.value=R.r*k}
function cupsRun(dt,t){restRun();for(const p of folk){const v=p.vs,m=p.cup;if(!m)continue;if(!v||p.away){m.visible=false;continue}const c=v.own?mugOf(p):'#fbf9f3';if(m.hue!==c){m.hue=c;const q=cupGeo(c);m.children[0].geometry=m.children[1].geometry=q}
    p.cupAt(v.at);const lv=v.at?v.at.lv:p.lvNow();m.visible=v.at?seen_(lv):p.sitK<=0||!T[byId(p.seat?.id)?.t]?.lie;if(!m.visible)continue;/* 커피가 잔에 차오름 */const u=p.u;if(p.mode==='use'&&u?.k==='pull'&&v.at&&u.t>3.12&&u.t<4.9)v.f=K_((u.t-3.15)/1.65,v.f,1);
    if(seen_(lv)&&cam.h<34)brimOf(m,p.joe,v.f,CUPIN,p.sl_??={},dt,v.at?1:p.k);else p.joe.visible=false;
    /* 김 */v.hot=Math.max(0,(v.hot??1)-dt/200);if(cam.h<7&&seen_(lv)&&v.f>.2&&v.hot>.05&&p.mode!=='use'){const C=m.localToWorld(V(0,.05,0));for(let k=0;k<2;k++){const s=wisp('h'+p.id+k),x=(t*.34+k/2+p.seed)%1;s.visible=true;s.material.opacity=.6*v.hot*Math.sin(x*Math.PI);s.scale.set(k?.8:-.8,.8,.8);s.rotation.y=Math.atan2(camera.position.x-ctl.target.x,camera.position.z-ctl.target.z);s.position.set(C.x+(k?.012:-.01),C.y+x*.13,C.z);used.add('h'+p.id+k)}}
    /* 탁자에 놓인 받침 */const D=v.pl===2?v.at||p.cw:v.pl&&v.pl!==1?v.pl:null;if(D&&seen_(D.lv)){const d=elem((v.sp?'sc':'ds')+p.id,()=>inkOn((b=>(MADE[v.sp?'saucer':'dish'](b),b.build()))(new Batch())));d.position.set(D.x,D.y-(v.pl===2?.035:0),D.z);d.rotation.y=D.a}}
  /* 오른손의 스푼 */for(const p of folk){const on=!!p.vs&&p.g.visible&&(p.cv?.k==='stir'&&p.vs.sp||p.mode==='use'&&(p.u?.k==='dish'&&p.vs.jar))||p.mode==='use'&&p.u?.k==='back'&&p.u.pl&&p.u.t>1.85&&p.u.t<2.65;if(on&&!p.sm_)p.sm_=p.attach(0,'spoon');if(p.sm_){if(p.sm_.parent!==p.arm[0][3])p.sm_=null;else p.sm_.visible=!!on}}
  /* 커피 바의 받침 더미와 스푼 통, 개수대의 물 */for(const p of folk){const u=p.u,i=u?.i;if(p.mode!=='use'||u.k!=='rinse'||!i||!seen_(i.lv)||!u.wet)continue;const W=(x,y,z)=>{const s=spin({x,z},i.x,i.z,i.a);return V(X(s.x),floorY(i.lv)+y,Z(s.z))},A=W(SINKB.x,SINKB.out,SINKB.z),low=W(SINKB.x,.935,SINKB.z);const H=u.cupPos;rill('sk'+p.id,A,H?V(A.x,H.y+.02,A.z):low,.0075,t);if(H)rill('sl'+p.id,V(A.x,H.y-.03,A.z),low,.006,t*1.1);if(Math.random()<dt*22)spray(A.x,(H?.y||low.y)+.02,A.z,1,.3,.4,.005)}}
