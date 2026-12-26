/* 새 사옥 — 불과 떨어지는 물, 김.
   벽난로 불꽃, 세면대와 샤워의 물줄기, 사우나와 욕실의 김. 모두 색이 단으로 나뉘는 납작한 그림을 움직임. 색과 굵기는 사람과 가구를 그린 법을 따름 */
'use strict';
const FLAT_V='varying vec2 u;varying vec3 n_;void main(){u=uv;n_=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',ELS=new Map(),elsOn=new Set();
/* 한 장면에서 부른 것만 보이고, 부르지 않으면 숨김 */
const elem=(key,make)=>{let m=ELS.get(key);if(!m){m=make();scene.add(m);ELS.set(key,m)}m.visible=true;elsOn.add(key);return m};
/* 불꽃: 혀 여러 개를 겉·속·심지 세 색으로. s 는 불길마다 다른 흔들림 */
const flameM=(s,k)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},s:{value:s},k:{value:k}},vertexShader:FLAT_V,fragmentShader:`uniform float t,s,k;varying vec2 u;
float tongues(vec2 p,float z){float f=-1.;for(int i=0;i<5;i++){float j=float(i),q=j*1.7+s,c=(j-2.)*.33+.05*sin(q*3.1),h=(.62+.34*cos(j-2.+s*.7))*(.84+.13*sin(t*(3.7+j*.6)+q)+.07*sin(t*(9.1+j)+q*2.))*z,v=clamp(p.y/h,0.,1.),
x=p.x-c+(.10*sin(t*3.3+p.y*4.2+q)+.05*sin(t*6.1+p.y*8.+q*1.3))*p.y,w=(.27*sqrt(v+.10)*(1.-v)+.05*(1.-v))*z*1.5;if(p.y<h)f=max(f,w-abs(x));}
/* 떨어져 나가는 불씨 조각 */for(int i=0;i<3;i++){float j=float(i),m=fract(t*(.55+.1*j)+j*.37+s),y=p.y-(.62+m*.5),x=p.x-(sin(j*4.+s)*.42+.08*sin(t*4.+j));f=max(f,(.075*(1.-m)*z-length(vec2(x,y*.55)))*.9);}return f;}
void main(){vec2 p=vec2((u.x-.5)*2.15,u.y*1.18);float a=tongues(p,1.),e=fwidth(a)+.0005;if(a<-e)discard;float b=tongues(p+vec2(0.,.0),.66),c=tongues(p,.36);
vec3 q=vec3(.90,.37,.16);q=mix(q,vec3(.98,.63,.20),smoothstep(-e,e,b));q=mix(q,vec3(1.,.90,.58),smoothstep(-e,e,c));q=mix(vec3(.55,.20,.10),q,smoothstep(.010,.010+e*1.5,a));
gl_FragColor=vec4(pow(q,vec3(2.))*k,smoothstep(-e,e*.5,a)*smoothstep(0.,.05,u.y+.02));
#include <colorspace_fragment>
}`});
const ember=()=>{const m=new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),new THREE.MeshBasicMaterial({color:'#ffb45a'}),7);m.frustumCulled=false;return m};
function hearth(i,dt,t){const G=elem('fire'+i.id,()=>{const g=new THREE.Group();g.L=[[-.1,.98,.66,.86],[-.01,.86,.6,1],[.075,.62,.4,1.06]].map(([z,w,h,k],j)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h).translate(0,h/2,0),flameM(j*2.3+hashOf(i.id)%7,k));m.position.set(j===2?.08:0,.335,z);m.renderOrder=4+j;g.add(m);return m});g.e=ember();g.add(g.e);
    /* 바닥과 벽에 일렁이는 빛 */g.w=new THREE.Mesh(new THREE.PlaneGeometry(2.9,2.3).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:UNDER.spot,color:'#ff9a4a',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));g.w.position.set(0,.02,1.05);g.w.renderOrder=1;g.add(g.w);return g});
  G.position.set(X(i.x),floorY(i.lv),Z(i.z));G.rotation.y=i.a;const f=.5+.22*Math.sin(t*5.1)+.16*Math.sin(t*11.7+1)+.12*Math.sin(t*23.3);G.w.material.opacity=.2+.09*f;for(const m of G.L)m.material.uniforms.t.value=t;
  for(let k=0;k<7;k++){const u=(t*(.32+k*.045)+k*.413)%1,x=Math.sin(k*4.7)*.24+Math.sin(t*2.1+k)*.05*u;EM_.compose(EV_.set(x,.42+u*.62,.1),EQ_,ES_.setScalar(.0085*(1-u)*(k%3?1:.6)));G.e.setMatrixAt(k,EM_)}G.e.instanceMatrix.needsUpdate=true}
const EM_=new THREE.Matrix4(),EV_=new THREE.Vector3(),EQ_=new THREE.Quaternion(),ES_=new THREE.Vector3(),EU_=new THREE.Vector3(0,1,0);
/* 물줄기 하나: 가운데가 밝고 가장자리가 짙으며, 흰 결이 아래로 흐름 */
const rillM=()=>new THREE.ShaderMaterial({transparent:true,uniforms:{t:{value:0},L:{value:1}},vertexShader:`uniform float t,L;varying vec2 u;varying vec3 n_;void main(){u=uv;n_=normalMatrix*normal;vec3 p=position;p.xz*=1.+.16*sin((1.-uv.y)*L*60.+t*-31.)*(1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,fragmentShader:`uniform float t,L;varying vec2 u;varying vec3 n_;void main(){float e=abs(normalize(n_).x);vec3 c=mix(vec3(.86,.95,.96),vec3(.53,.76,.80),smoothstep(.45,.8,e));float d=sin(u.y*L*46.+t*34.+sin(u.x*12.6)*1.4);c=mix(c,vec3(1.),smoothstep(.62,.74,d)*.9);gl_FragColor=vec4(pow(c,vec3(2.)),.95);
#include <colorspace_fragment>
}`});
/* A 에서 B 까지, 굵기 r */
function rill(key,A,B,r,t){const m=elem(key,()=>new THREE.Mesh(new THREE.CylinderGeometry(1,.72,1,10,8,true),rillM())),d=EV_.copy(A).sub(B),l=d.length();if(l<.004){m.visible=false;return}m.position.copy(A).add(B).multiplyScalar(.5);m.quaternion.setFromUnitVectors(EU_,d.multiplyScalar(1/l));m.scale.set(r,l,r);m.material.uniforms.t.value=t;m.material.uniforms.L.value=l}
/* 물이 떨어진 자리에 퍼지는 고리 */
const ringG=new THREE.RingGeometry(.86,1,28).rotateX(-Math.PI/2);
function rings(key,P,r,t,n=2){for(let k=0;k<n;k++){const u=(t*2.1+k/n)%1,m=elem(key+k,()=>new THREE.Mesh(ringG,new THREE.MeshBasicMaterial({color:'#f6fcfb',transparent:true,depthWrite:false})));m.position.copy(P);m.scale.setScalar(r*(.25+.75*u));m.material.opacity=.95*(1-u)}}
/* 샤워: 빗줄기처럼 떨어지는 발 두 겹. 몸에 가려지는 쪽은 저절로 가려짐 */
const veilM=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{t:{value:0},H:{value:2},N:{value:30}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform float t,H,N;varying vec2 u;float h(float x){return fract(sin(x*91.7)*4375.5);}
void main(){float x=u.x*N,i=floor(x),r=h(i),y=(1.-u.y)*H,q=y*(1.15+r*.5)-t*(4.2+r*1.4)+r*9.,d=fract(q),w=fwidth(x);float s=abs(fract(x)-.5);float a=(1.-smoothstep(.20,.20+w,s))*smoothstep(0.,.06,d)*(1.-smoothstep(.55+.3*r,.62+.3*r,d))*step(.12,h(i+floor(q)*.37));vec3 c=mix(vec3(.62,.82,.86),vec3(.97,1.,1.),step(s,.11));gl_FragColor=vec4(pow(c,vec3(2.)),a*.92);
#include <colorspace_fragment>
}`});
function showers(key,x,y,z,lo,t,k=1){const H=y-lo;[[.1,.128,30],[.05,.075,16]].forEach(([a,b,n],j)=>{const m=elem(key+j,()=>new THREE.Mesh(new THREE.CylinderGeometry(a,b,1,n,1,true),veilM()));m.renderOrder=5;m.position.set(x,(y+lo)/2,z);m.scale.set(1,H*k,1);m.position.y=y-H*k/2;const U_=m.material.uniforms;U_.t.value=t;U_.H.value=H;U_.N.value=n});if(k>.95){rings(key+'r',EV_.set(x,lo+.004,z).clone(),.2,t,3);if(Math.random()<.5)spray(x+(Math.random()-.5)*.2,lo+.01,z+(Math.random()-.5)*.2,1,.4,.8,.006)}}
/* 김: 천천히 피어올라 옅어지는 덩이 */
function mist(key,x,y,z,t,n=5,w=.3,h=1.1,k=.2){for(let j=0;j<n;j++){const s=elem(key+'~'+j,()=>{const q=new THREE.Sprite(new THREE.SpriteMaterial({map:UNDER.spot,color:'#f7fbfa',transparent:true,depthWrite:false}));q.renderOrder=6;return q}),u=(t*.16+j/n+j*.09)%1;s.position.set(x+Math.sin(j*2.4+u*1.7)*w,y+u*h,z+Math.cos(j*1.9)*w);s.scale.setScalar(.3+u*.75);s.material.opacity=Math.sin(Math.PI*u)*k}}
function elementsRun(dt,t){for(const i of items)if(i.t==='basin'&&seen_(i.lv)&&!(held&&held.ids.has(i.id))){const dx=camera.position.x-ctl.target.x,dz=camera.position.z-ctl.target.z;if(dx*Math.sin(i.a)+dz*Math.cos(i.a)<-.4)continue;const m=elem('mir'+i.id+(i.c||''),()=>{const b=new Batch();mirror(at(b,0,0,0),hueAt(i,'#cfae86'));return b.build()});m.position.set(X(i.x),floorY(i.lv),Z(i.z));m.rotation.y=i.a}
  for(const i of items){if(i.t==='fire'&&seen_(i.lv)&&!(held&&held.ids.has(i.id)))hearth(i,dt,t)}
  for(const p of folk){const w=p.rin;if(!w||p.mode!=='wash'||p.path||!p.g.visible)continue;const i=byId(p.spot);if(!i||!T[i.t].wash||!seen_(i.lv))continue;if(w.on){const A=w.W(...SINK.out),low=w.W(SINK.bowl[0],.867,SINK.bowl[1]),H=w.hand;if(H){rill('tap'+p.id,A,H,.0078,t);rill('tapb'+p.id,H.clone().add(V(0,-.02,0)),low,.0055,t*1.1);if(Math.random()<dt*26)spray(H.x,H.y-.02,H.z,1,.3,.35,.0055,i,low.y)}else rill('tap'+p.id,A,low,.0078,t);rings('tapr'+p.id,low,.085,t);if(Math.random()<dt*14)spray(low.x,low.y+.01,low.z,1,.22,.5,.004,i,low.y)}}
  for(const[k,m]of ELS)if(!elsOn.has(k))m.visible=false;elsOn.clear()}
/* 손 씻기: 두 손을 물꼭지 아래로 넣으면 물이 나오고, 비비고, 빼면 멎고, 두 번 털고, 앞에 걸린 수건에 닦음 */
const WASH_T=7.6;
Object.assign(Person.prototype,{rinse(dt,t,w){const on=this.mode==='wash'&&!this.path,i=byId(this.spot);if(on&&i&&T[i.t].wash){this.rin??={t:0,i};this.rin.t+=dt}const R=this.rin;if(!R)return;if(!on&&w<.02){this.rin=null;return}const j=R.i,q=R.t,W=R.W=(x,y,z)=>{const s=spin({x,z},j.x,j.z,j.a);return V(X(s.x),floorY(j.lv)+y,Z(s.z))};
  const under=smooth(.1,.75,q)*(1-smooth(4.3,4.75,q)),dry=smooth(5.5,6,q)*(1-smooth(7.2,7.6,q)),flick=q>4.7&&q<5.6?Math.max(0,Math.sin((q-4.7)*2*Math.PI/.45)):0;R.on=q>.7&&q<4.45;const was=R.fl;R.fl=flick>.8;if(R.fl&&!was)for(const n of[0,1]){const P=this.arm[n][3].getWorldPosition(V());spray(P.x,P.y-.1,P.z,4,.5,.1,.006,j,floorY(j.lv)+.87)}
  this.chest.rotation.x+=(.2*under+.1*dry+.08)*w;this.head.rotation.x+=(.24+.02*dry)*w;const a=j.a,rub=Math.sin(q*10.4),slow=Math.sin(q*1.7);let mid=null;
  for(const n of[0,1]){const s=n?-1:1,/* 물 아래 */A=W(s*.026+rub*.013*s,.985+(n?0:.036)+Math.cos(q*10.4)*.006*s,.185+rub*.022*s),/* 털 때 */B=W(s*.1,1.0-.075*flick,.21),/* 수건 */C=W(s*.052+.12,.80+Math.sin(q*9+n*Math.PI)*.022,.365),P=B.lerp(A,under).lerp(C,dry);this.hold2(n,P,w,V(this.arm[n][2]*.7,-1,-.3),dry>.4?'open':'talk');
    const F=W(-s*.2*under,-.18-.35*flick,-1).sub(W(0,0,0)),N=W(-s*.35,n?.9:-.9,.1).sub(W(0,0,0)),Fd=W(-s*.1,-.75,-.65).sub(W(0,0,0)),Nd=W(-s*.1,-.5,-.86).sub(W(0,0,0));this.aim(n,F.lerp(Fd,dry),N.lerp(Nd,dry),w);if(n)mid=P}
  R.hand=under>.55?W(slow*.006,1.0,SINK.out[2]):null}});
