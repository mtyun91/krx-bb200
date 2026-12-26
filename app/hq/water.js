/* 새 사옥 — 물의 움직임.
   수면을 2.5 cm 칸으로 나누고 칸마다 높이와 빠르기를 두어 물결 식(높이의 가속도 = 빠르기² × 굽은 정도)을 풂. 몸이 들어오거나 움직이면 그만큼 물이 밀려나 물결이 일고,
   벽에 닿으면 되돌아오고, 잠긴 몸의 부피만큼 수위가 오름. 빠르게 스치면 물방울이 튀고, 나온 사람은 물을 뚝뚝 흘리며 젖은 발자국을 남기고 발자국은 마르며 사라짐 */
'use strict';
class Pond{
  constructor(w,d,n,m,mat){Object.assign(this,{w,d,n,m,h:new Float32Array(n*m),v:new Float32Array(n*m),on:new Map(),acc:0,lift:0,jet:0});const P=new Float32Array(n*m*3),I=[];for(let j=0;j<m;j++)for(let i=0;i<n;i++){const k=j*n+i;P.set([(i/(n-1)-.5)*w,0,(j/(m-1)-.5)*d],k*3);if(i<n-1&&j<m-1)I.push(k,k+n,k+1,k+1,k+n,k+n+1)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));this.a=new THREE.BufferAttribute(new Float32Array(n*m*4),4);this.a.setUsage(THREE.DynamicDrawUsage);g.setAttribute('wave',this.a);g.setIndex(I);this.mesh=new THREE.Mesh(g,mat);this.mesh.frustumCulled=false;this.mesh.renderOrder=4}
  /* 공 하나가 물에 잠긴 만큼: s=-1 밀어냄, +1 되돌림 */
  sink(b,s){if(b.y>=b.r)return;/* 가장자리가 부드러운 봉우리로 바꿔 넣음(부피는 공과 거의 같음) */const{n,m,w,d,h}=this,r=b.r*1.35+.01,ex=w/(n-1),ez=d/(m-1),i0=Math.max(0,Math.ceil((b.x-r+w/2)/ex)),i1=Math.min(n-1,(b.x+r+w/2)/ex|0),j0=Math.max(0,Math.ceil((b.z-r+d/2)/ez)),j1=Math.min(m-1,(b.z+r+d/2)/ez|0),u=s*.3*(Math.min(b.y+b.r,0)-b.y+b.r);for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=i*ex-w/2-b.x,z=j*ez-d/2-b.z,q=1-(x*x+z*z)/(r*r);if(q>0)h[j*n+i]+=u*q*q}}
  /* 몸의 한 부분. 처음 보는 것은 물결 없이 자리만 잡음(quiet) */
  body(k,x,y,z,r,quiet){const o=this.on.get(k),b={x,y,z,r};if(o)this.sink(o,1);else if(quiet)this.sink(b,1);this.sink(b,-1);this.on.set(k,b);return o}
  leave(k){const o=this.on.get(k);if(o){this.sink(o,1);this.on.delete(k)}}
  /* 한 점을 툭 침 */
  poke(x,z,p,r=.05){const{n,m,w,d,v}=this;for(let j=0;j<m;j++){const ez=j/(m-1)*d-d/2-z;if(Math.abs(ez)>r*2)continue;for(let i=0;i<n;i++){const ex=i/(n-1)*w-w/2-x,q=(ex*ex+ez*ez)/(r*r);if(q<4)v[j*n+i]+=p*Math.exp(-q)}}}
  step(dt){const{n,m,h,v}=this,e=this.w/(n-1),c=1.4*1.4*dt/(e*e),q=Math.exp(-1.15*dt),L=this.l??=new Float32Array(n*m);for(let j=0,k=0;j<m;j++)for(let i=0;i<n;i++,k++){const a=h[k];L[k]=(i?h[k-1]:a)+(i<n-1?h[k+1]:a)+(j?h[k-n]:a)+(j<m-1?h[k+n]:a)-4*a}for(let k=0;k<h.length;k++){v[k]=(v[k]+L[k]*c)*q;/* 잔떨림은 금방 가라앉음 */h[k]+=v[k]*dt+L[k]*.02}}
  run(dt,calm_){const{n,m,h,v,a}=this,H=1/120;this.acc=Math.min(this.acc+dt,.06);while(this.acc>=H){this.acc-=H;if(this.jet>.02)for(const x of[-.55,0,.55])this.poke(x+(Math.random()-.5)*.12,-this.d/2+.13,(Math.random()-.5)*.4*this.jet,.06);this.step(H)}
    let s=0;for(let k=0;k<h.length;k++)s+=h[k];s/=h.length;const ex=2*this.w/(n-1),ez=2*this.d/(m-1),A=a.array,e2=ex*ex/4;for(let k=0;k<h.length;k++)h[k]-=s;/* 높이, 두 쪽 기울기, 솟은 정도(물마루 +, 골 −) */for(let j=0,k=0;j<m;j++)for(let i=0;i<n;i++,k++){const y=h[k],l=i?h[k-1]:y,r=i<n-1?h[k+1]:y,u=j?h[k-n]:y,b=j<m-1?h[k+n]:y;A[k*4]=K_(y,-.05,.07);A[k*4+1]=(r-l)/ex;A[k*4+2]=(b-u)/ez;A[k*4+3]=(4*y-l-r-u-b)/e2}a.needsUpdate=true}
  still(){this.h.fill(0);this.v.fill(0)}
}
/* 그림: 결이 고운 옥색 물에, 기울기에 따라 밝은 띠와 어두운 띠를 두 단계로 나눠 칠함. 몸 둘레에는 가는 흰 테 */
const WATER=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},jet:{value:0},ring:{value:Array.from({length:28},()=>new THREE.Vector3(9,9,0))}},vertexShader:`attribute vec4 wave;varying vec2 p,s;varying float y;void main(){p=position.xz;s=wave.yz;y=wave.w;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x,position.y+wave.x,position.z,1.);}`,
fragmentShader:`varying vec2 p,s;varying float y;uniform float t,jet;uniform vec3 ring[28];vec2 h(vec2 c){return fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3))))*43758.5);}
float cell(vec2 q){vec2 i=floor(q),f=fract(q);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=.5+.42*sin(t*.7+6.28*h(i+g));float d=length(g+o-f);if(d<a){b=a;a=d;}else b=min(b,d);}return b-a;}
void main(){vec2 b=p+s*.55;float w=cell(b*3.1+vec2(sin(t*.3+p.y*2.),cos(t*.25+p.x*2.))*.12),e=fwidth(w)*1.2;vec3 c=mix(vec3(.42,.68,.67),vec3(.55,.78,.75),smoothstep(-.9,.9,p.y+p.x*.4));float a=.62,l=1.-smoothstep(.035-e,.035+e,w);c=mix(c,vec3(.86,.97,.94),l*.42);
float k=dot(s,normalize(vec2(.55,.83))),f=fwidth(k)+.004;c=mix(c,vec3(.74,.91,.88),smoothstep(.026-f,.026+f,k)*.6);c=mix(c,vec3(.95,1.,.98),smoothstep(.11-f,.11+f,k)*.7);c=mix(c,vec3(.33,.58,.60),smoothstep(.028-f,.028+f,-k)*.42);
/* 물마루는 흰 선, 골은 짙은 선으로: 손으로 그린 물결처럼 */float g_=length(s)*10.+.15,q_=y/g_,n_=min(fwidth(q_)*.9,2.)+.12;c=mix(c,vec3(.30,.55,.57),smoothstep(3.4-n_,3.4+n_,-q_)*.4);c=mix(c,vec3(.97,1.,.99),smoothstep(3.1-n_,3.1+n_,q_)*.85);
float r=9.;for(int i=0;i<28;i++)if(ring[i].z>.0)r=min(r,length(p-ring[i].xy)-ring[i].z);float u=fwidth(r);c=mix(c,vec3(.95,1.,.99),(1.-smoothstep(.007,.007+u*1.4,abs(r-.012)))*.9);
for(int j=0;j<3;j++){vec2 J=vec2(float(j)*.55-.55,-.78);vec2 q=(p-J+s*.05)*11.;q.y-=t*1.6;vec2 i=floor(q),g=fract(q)-.5;float n=h(i+float(j)).x,d=length(g-(h(i)-.5)*.5),m=smoothstep(.34,.05,length(p-J))*jet,z=fwidth(d);c=mix(c,vec3(1.),(1.-smoothstep(.13+n*.15,.13+n*.15+z,d))*m*step(.35,n));}
c*=.8;gl_FragColor=vec4(c,a+l*.1);
#include <colorspace_fragment>
}`});
/* 물방울 */
const DRIP={L:[],m:null},DM=new THREE.Matrix4(),DQ=new THREE.Quaternion(),DU=new THREE.Vector3(0,1,0);
/* i 를 주면 그 물건 위에 떨어진 방울은 거기서 멎고, 밖으로 튄 것만 바닥을 적심 */function spray(x,y,z,n,out,up,r=.009,i,h){for(let k=0;k<n&&DRIP.L.length<110;k++){const a=Math.random()*6.283,o=out*(.4+Math.random()*.8);DRIP.L.push({p:V(x+Math.sin(a)*.02,y,z+Math.cos(a)*.02),v:V(Math.sin(a)*o,up*(.45+Math.random()*.75),Math.cos(a)*o),r:r*(.6+Math.random()*.8),i,h})}}
/* 바닥의 젖은 자국: 발자국(k=0,1 오른발·왼발)과 물방울(2). 마르면서 옅어짐 */
const SOLE={n:0,L:[],m:null,N:90};
function damp(x,y,z,a,k,s,T_=70){const j=SOLE.n++%SOLE.N;SOLE.L[j]={t:NOW,T:T_,x,y,z,a,k,s}}
function wetInit(){DRIP.m=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshBasicMaterial({color:'#dff1ee'}),110);DRIP.m.frustumCulled=false;DRIP.m.renderOrder=5;scene.add(DRIP.m);
  const g=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),N=SOLE.N;g.setAttribute('q',new THREE.InstancedBufferAttribute(new Float32Array(N*2),2));SOLE.m=new THREE.InstancedMesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,vertexShader:`attribute vec2 q;varying vec2 u,k;void main(){u=uv-.5;k=q;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 u,k;float o(vec2 c,vec2 r){vec2 q=(u*vec2(k.y>.5&&k.y<1.5?-1.:1.,1.)-c)/r;return(length(q)-1.)*min(r.x,r.y);}
void main(){float d;if(k.y>1.5)d=length(u)-.42;else{/* 뒤꿈치, 발 바깥 날, 앞꿈치, 발가락 */d=min(min(o(vec2(.02,-.33),vec2(.2,.14)),o(vec2(.12,-.08),vec2(.13,.22))),o(vec2(.0,.16),vec2(.29,.13)));d=min(d,min(o(vec2(-.2,.39),vec2(.11,.075)),min(o(vec2(-.02,.42),vec2(.075,.055)),min(o(vec2(.12,.39),vec2(.065,.05)),o(vec2(.24,.33),vec2(.06,.045))))));}
float f=fwidth(d);gl_FragColor=vec4(.24,.29,.28,(1.-smoothstep(-f,f,d))*k.x);
#include <colorspace_fragment>
}`}),N);SOLE.m.frustumCulled=false;SOLE.m.renderOrder=1;for(let j=0;j<N;j++)SOLE.m.setMatrixAt(j,DM.makeScale(1e-6,1e-6,1e-6).setPosition(0,-500,0));scene.add(SOLE.m)}
/* 몸을 이루는 공: [뼈, 다음 뼈, 그 사이 어디, 반지름] */
const BLOB=[['hip',0,0,.15],['hip','chest',.55,.14],['chest',0,0,.14],['th0','kn0',.5,.085],['th1','kn1',.5,.085],['kn0',0,0,.066],['kn1',0,0,.066],['kn0','ft0',.5,.052],['kn1','ft1',.5,.052],['ft0',0,0,.05],['ft1',0,0,.05],['el0',0,0,.045],['el1',0,0,.045],['ha0',0,0,.045],['ha1',0,0,.045]],bw_=new THREE.Vector3(),bv_=new THREE.Vector3();
const boneAt=(p,n,v)=>v.setFromMatrixPosition(p.skin.bones[tailor.BN.indexOf(n)].matrixWorld);
let bath=null;
function tubRun(dt,t,on,i){if(!DRIP.m)wetInit();if(!bath){bath=new THREE.Group();bath.name='bath';bath.pond=new Pond(1.74,1.84,70,74,WATER);bath.add(bath.pond.mesh);bath.fog=[];for(let k=0;k<8;k++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:UNDER.spot,color:'#f4faf8',transparent:true,opacity:0,depthWrite:false}));s.renderOrder=6;bath.fog.push(s);bath.add(s)}scene.add(bath)}
  const W=bath.pond,was=bath.visible;bath.visible=on&&!!i;if(bath.visible){const ox=X(i.x),oy=floorY(i.lv),oz=Z(i.z),C=Math.cos(i.a),S=Math.sin(i.a);bath.position.set(ox,oy,oz);bath.rotation.y=i.a;if(!was){W.still();W.on.clear()}WATER.uniforms.t.value=calm?0:t;
    const lv=.43+W.lift,R=WATER.uniforms.ring.value;let vol=0,n=0,any=false;for(const p of folk){const in_=p.wet&&!p.away&&p.g.visible&&p.skin&&Math.hypot(p.g.position.x-ox,p.g.position.z-oz)<1.75&&Math.abs(p.g.position.y-oy)<.8;let under=0;
      for(const[j,[a,b,u,r]]of BLOB.entries()){const key=p.id+j;if(!in_){W.leave(key);continue}boneAt(p,a,bw_);if(b)bw_.lerp(boneAt(p,b,bv_),u);const dx=bw_.x-ox,dz=bw_.z-oz,x=dx*C-dz*S,z=dx*S+dz*C,y=bw_.y-oy-lv;if(Math.abs(x)>.9||Math.abs(z)>.95){W.leave(key);continue}const o=calm?null:W.body(key,x,y,z,r,!was);if(y<r)under+=(j<3?.3:.02)*K_((r-y)/(2*r),0,1);const q=r*r-y*y;if(q>0&&n<28)R[n++].set(x,z,Math.sqrt(q));
        /* 수면을 빠르게 지나는 손발에서 물방울 */if(o&&was&&dt>0&&Math.abs(y)<r*1.3){const vy=(y-o.y)/dt,vh=Math.hypot(x-o.x,z-o.z)/dt,sp=Math.abs(vy)+vh*.5;if(sp>.42&&Math.random()<dt*Math.min(30,sp*22))spray(bw_.x,oy+lv+.01,bw_.z,1+(Math.random()*sp*2|0),.22+sp*.22,.5+Math.min(1.1,sp*.55))}}
      if(under>.02){p.soak=1;vol+=under}if(in_&&p.mode==='sit'&&p.sitK===1)any=true}
    for(;n<28;n++)R[n].set(9,9,0);W.lift+=(K_(vol*.0195,0,.085)-W.lift)*Math.min(1,dt*2.2);W.jet+=((any?1:0)-W.jet)*Math.min(1,dt*.9);WATER.uniforms.jet.value=W.jet;W.mesh.position.y=.43+W.lift;if(!calm)W.run(dt);
    bath.fog.forEach((s,k)=>{const u=(t*.13+k*.137)%1;s.position.set(Math.sin(k*2.4+u*1.5)*.7,.5+u*1.1,Math.cos(k*1.7)*.7);s.scale.setScalar(.45+u*.9);s.material.opacity=Math.sin(Math.PI*u)*.2})}
  /* 나온 사람: 물이 떨어지고 발자국이 남음 */for(const p of folk){if(!(p.soak>0))continue;if(!p.wet){p.soak=0;continue}if(p.sitK>.02||p.away||!p.skin||!seen_(p.lvNow()))continue;const y=floorY(p.lvNow())+.012;p.soak=Math.max(0,p.soak-dt*.012);if(Math.random()<dt*7*p.soak*p.soak){boneAt(p,['ha0','ha1','el0','el1','hip','kn0','kn1'][Math.random()*7|0],bw_);DRIP.L.push({p:bw_.clone().add(V((Math.random()-.5)*.08,-.05,(Math.random()-.5)*.08)),v:V(0,-.1,0),r:.0065})}
    const F=p.tread_??=[null,null];for(const k of[0,1]){boneAt(p,'ft'+k,bw_);boneAt(p,'to'+k,bv_);/* 앞꿈치가 바닥에 멈춘 동안이 디딘 때 */const f=F[k]??={x:bv_.x,z:bv_.z,s:9,px:9,pz:9},v=Math.hypot(bv_.x-f.x,bv_.z-f.z)/Math.max(dt,.001);f.x=bv_.x;f.z=bv_.z;f.s=v<.3?(f.s||0)+dt:0;if(f.s>.06&&bw_.y-y<.13&&Math.hypot(bv_.x-f.px,bv_.z-f.pz)>.17){f.px=bv_.x;f.pz=bv_.z;const a=Math.atan2(bv_.x-bw_.x,bv_.z-bw_.z);damp(bw_.x+Math.sin(a)*.055,y,bw_.z+Math.cos(a)*.055,a,k,.24*(p.k||1),40+60*p.soak);SOLE.L[(SOLE.n-1)%SOLE.N].o=.35+.65*p.soak;p.soak=Math.max(0,p.soak-.05)}}}
  /* 물방울이 날아가 떨어짐 */const M=DRIP.m;let c=0;DRIP.L=DRIP.L.filter(d=>{d.v.y-=9.8*dt;d.p.addScaledVector(d.v,dt);if(bath.visible&&d.v.y<0){const dx=d.p.x-bath.position.x,dz=d.p.z-bath.position.z,C=Math.cos(bath.rotation.y),S=Math.sin(bath.rotation.y),x=dx*C-dz*S,z=dx*S+dz*C;if(Math.abs(x)<.86&&Math.abs(z)<.91&&d.p.y<bath.position.y+.43+W.lift&&d.p.y>bath.position.y){W.poke(x,z,-.22,.045);return false}}
    if(d.lo!=null&&d.p.y<d.lo)return false;if(d.i&&d.v.y<0&&d.p.y<d.h){const s=spin({x:d.p.x+11-d.i.x,z:d.p.z+13-d.i.z},0,0,-d.i.a),q=T[d.i.t];if(Math.abs(s.x)<q.w/2&&Math.abs(s.z)<q.d/2)return false}const l=d.p.y>UP+Y0-.2?2:d.p.y<-.6?0:1,y=floorY(l)+.012;if(d.p.y<y){if(d.lo==null)damp(d.p.x,y,d.p.z,Math.random()*6,2,.03+d.r*3.2,30+Math.random()*25);return false}return d.p.y>-8});
  for(const d of DRIP.L){if(c>=110)break;const s=d.v.length();DQ.setFromUnitVectors(DU,bv_.copy(d.v).multiplyScalar(1/(s||1)));DM.compose(d.p,DQ,bw_.set(d.r,d.r*(1+Math.min(1.6,s*.45)),d.r));M.setMatrixAt(c++,DM)}M.count=c;M.visible=c>0;M.instanceMatrix.needsUpdate=true;
  if(SOLE.n){const A=SOLE.m.geometry.attributes.q;SOLE.m.visible=false;for(let j=0;j<SOLE.N;j++){const s=SOLE.L[j];if(!s)continue;const k=1-(NOW-s.t)/s.T;if(k<=0){SOLE.L[j]=null;SOLE.m.setMatrixAt(j,DM.makeScale(1e-6,1e-6,1e-6).setPosition(0,-500,0));A.setXY(j,0,0);continue}SOLE.m.visible=true;const lv=s.y>UP?2:s.y<-.6?0:1;DM.makeRotationY(s.a+Math.PI).scale(bw_.set(s.k===2?s.s:s.s*.42,1,s.s)).setPosition(s.x,seen_(lv)?s.y+.004:-500,s.z);SOLE.m.setMatrixAt(j,DM);A.setXY(j,.5*(s.o??1)*smooth(0,.6,k),s.k)}A.needsUpdate=true;SOLE.m.instanceMatrix.needsUpdate=true}}
