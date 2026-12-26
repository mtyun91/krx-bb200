/* 새 사옥 1/7 — 화면, 붓(Batch), 숲과 땅. 나무 그림은 trees.webp */
'use strict';
const $=i=>document.getElementById(i), V=(x,y,z)=>new THREE.Vector3(x,y,z), rnd=(s=>()=>((s=Math.imul(s^s>>>15,2246822519)+0x6D2B79F5|0)>>>0)/4294967296)(77);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const WHITE='#ffffff',CONC='#eceeea',FLOOR='#dfe2de',LINE='#454b48',WOOD='#dccbb0',DARK='#4a5150';

/* 화면 */
const renderer=new THREE.WebGLRenderer({canvas:$('view'),antialias:true,powerPreference:'high-performance'});
/* 선명도: 보통 모니터에서도 두 배로 그려 줄임. 느린 기기는 main.js 의 pace 가 낮춤 */const FINE={k:1},touch_=matchMedia('(pointer:coarse)').matches,/* 그래픽 장치 없이 셈만으로 그리는 PC */soft=(()=>{try{const g=renderer.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return/swiftshader|llvmpipe|basic render|software/i.test(g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER))}catch{return false}})()&&parent!==window,crisp=()=>Math.max(.8,Math.min(soft?1:Math.max(devicePixelRatio,2),2.5,Math.sqrt(8.3e6/Math.max(1,innerWidth*innerHeight)))*FINE.k);renderer.setPixelRatio(crisp());const ANISO=Math.min(16,renderer.capabilities.getMaxAnisotropy()); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate=false;
renderer.localClippingEnabled=true;const scene=new THREE.Scene(); scene.background=new THREE.Color('#dfe8da');
const camera=new THREE.OrthographicCamera(-1,1,1,-1,1,1400), FAR=300;
const ctl=new THREE.OrbitControls(camera,renderer.domElement); ctl.enableDamping=true; ctl.maxPolarAngle=1.545; ctl.minZoom=1.1; ctl.maxZoom=28; ctl.zoomToCursor=true; ctl.rotateSpeed=.8;
/* 마우스: 왼쪽 끌기는 이동, 오른쪽 끌기는 돌리기. 옮긴 뒤 도는 중심을 바닥 높이로 되돌림(보이는 그림은 그대로) */
ctl.mouseButtons={LEFT:THREE.MOUSE.PAN,MIDDLE:THREE.MOUSE.DOLLY,RIGHT:THREE.MOUSE.ROTATE};let ground=null;ctl.addEventListener('start',()=>{ground=ctl.target.y});ctl.addEventListener('end',()=>{const d=ctl.target.clone().sub(camera.position).normalize();if(ground===null||Math.abs(d.y)<.12)return;const k=(ground-ctl.target.y)/d.y;ctl.target.addScaledVector(d,k);camera.position.addScaledVector(d,k)});
/* 끌거나 확대하는 동안과 그 뒤 미끄러지는 동안은 매 장 그림 */const MOVED={on:false,at:-1e9};ctl.addEventListener('start',()=>{MOVED.on=true});ctl.addEventListener('end',()=>{MOVED.on=false;MOVED.at=performance.now()});renderer.domElement.addEventListener('wheel',()=>{MOVED.at=performance.now()},{passive:true});const moving=()=>MOVED.on||performance.now()-MOVED.at<900;
const hemi=new THREE.HemisphereLight('#ffffff','#dfe3dd',1.86);scene.add(hemi);
const sun=new THREE.DirectionalLight('#fffdf8',1.5); sun.position.set(-30,72,50); sun.castShadow=true; sun.shadow.mapSize.set(4096,4096); sun.shadow.bias=-.0002; sun.shadow.normalBias=.03;
Object.assign(sun.shadow.camera,{left:-62,right:62,top:62,bottom:-62,near:1,far:260}); scene.add(sun,sun.target);
/* 그림자: 보고 있는 만큼만 비추어 가까이 볼수록 또렷하게 */
const sunDir=new THREE.Vector3(-.4,.8,.5),FIT={e:0,x:0,z:0,t:0};
function shadeFit(h,x,z,force){const w=Math.min(62,Math.max(9,h*Math.max(1,innerWidth/innerHeight)*.72+5)),e=[9,13,19,28,42,62].find(v=>v>=w-.01)||62,/* 끄는 동안은 덜 자주 고치고, 멈추면 맞춤 */step=e>=62?1e9:e*(!force&&moving()?.42:.22);let X=Math.round(x/step)*step||0,Z_=Math.round(z/step)*step||0;if(e>=62)X=Z_=0;if(!force&&(e===FIT.e||moving()&&e<FIT.e)&&Math.abs(x-FIT.x)<step&&Math.abs(z-FIT.z)<step)return;Object.assign(FIT,{e,x:X,z:Z_});
  sun.target.position.set(X,0,Z_);sun.position.copy(sunDir).multiplyScalar(110).add(sun.target.position);const c=sun.shadow.camera;c.left=c.bottom=-e;c.right=c.top=e;c.updateProjectionMatrix();const tx=2*e/4096;sun.shadow.bias=-(tx*2.2+.004)/260;sun.shadow.normalBias=tx*1.6+.006;renderer.shadowMap.needsUpdate=true}

/* 색 두 단계로 끊어 그림처럼 보이게 */
/* 단의 경계는 붓이 번진 만큼만 부드럽게 */const steps=(()=>{const n=96,a=new Uint8Array(n),e=(p,w,x)=>{const t=Math.max(0,Math.min(1,(x-p+w)/(2*w)));return t*t*(3-2*t)};for(let i=0;i<n;i++){const x=(i+.5)/n;a[i]=150+55*e(1/3,.055,x)+50*e(2/3,.055,x)}const t=new THREE.DataTexture(a,n,1,THREE.RedFormat);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t})();
/* 빛: 층마다 위에서 본 램프 불빛 그림(lm) 한 장. 켜진 램프 둘레는 물감처럼 번지고, 눈과 비는 바깥에만 닿음.
   색 값에 2를 더해 둔 조각('@#…')은 스스로 빛나는 등갓과 화면 */
const U={lm0:{value:null},lm1:{value:null},lm2:{value:null},on:{value:0},snow:{value:0},wet:{value:0},tone:{value:new THREE.Color(1,1,1)},haze:{value:new THREE.Color('#dfe8da')},hazeK:{value:.16},shade:{value:0},drift:{value:new THREE.Vector2()},hole:{value:0},deep:{value:0},clouds:{value:null},leafA:{value:new THREE.Color()},leafB:{value:new THREE.Color()},leafK:{value:0},leafN:{value:0}};
const LAMP=`uniform sampler2D lm0,lm1,lm2;uniform float on,deep;
vec3 lamp(vec3 w){vec2 q=vec2((w.x+28.)/56.,1.-(w.z+22.)/56.);bool room=abs(w.x)<11.3&&w.z>-13.3&&w.z<13.3;vec3 c=w.y>7.1?vec3(0.):w.y>3.58&&room?texture2D(lm2,q).rgb*on:w.y<-.15?texture2D(lm0,q).rgb:texture2D(lm1,q).rgb*on*(1.-deep);float m=max(c.r,max(c.g,c.b));if(m<.004)return vec3(0.);float l=m*m;l=mix(l,smoothstep(0.,1.,l),.35);l=.8*(1.-exp(-l*1.7));return c/m*vec3(1.04,.97,.86)*mix(l,floor(l*7.+.5)/7.,.03);}`;
const CUT=[new THREE.Plane(new THREE.Vector3(0,-1,0),40)];
const bound=s=>{for(const k in U)s.uniforms[k]=U[k]};
/* 둥근 면의 그늘을 손그림처럼 단으로 나눔. 평평한 면(결이 바뀌지 않는 면)은 그대로 */const BANDS='{float bend_=dot(fwidth(vNormal),vec3(1.));if(bend_>2e-5||soft_>.5){vec3 b_=diffuseColor.rgb+1e-4;float l_=dot(outgoingLight/b_,vec3(.333)),q_=l_*4.6,f_=fract(q_),w_=clamp(fwidth(q_),.001,.5);outgoingLight*=(floor(q_)+smoothstep(.5-w_,.5+w_,f_))/max(q_,.001);}}\n';
function paint(m,cut=true){
  if(cut){m.clippingPlanes=CUT;m.clipShadows=true}
  m.onBeforeCompile=s=>{bound(s);s.vertexShader='varying vec3 wp;varying float up,soft_;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n#ifdef USE_INSTANCING\nwp=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\nwp=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif\nup=normalize(mat3(modelMatrix)*objectNormal).y;soft_=step(length(objectNormal),.99);');
    s.fragmentShader='varying vec3 wp;varying float up,soft_;uniform float snow,wet;uniform vec3 tone;float em=0.;\n'+LAMP+'\n'+s.fragmentShader.replace('#include <color_fragment>',`#ifdef USE_COLOR
 vec3 vc=vColor;em=step(1.5,vc.r);vc-=2.*em;diffuseColor.rgb*=vc;
#endif
 bool outer=abs(wp.x)>11.02||abs(wp.z)>13.02||wp.y>7.45;if(outer){diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.955,.98),snow*smoothstep(.55,.85,up));diffuseColor.rgb*=1.-wet*.13*step(.5,up);}`)
    .replace('#include <opaque_fragment>',(m.isMeshLambertMaterial&&!m.transparent?BANDS:'')+`bool cave=wp.y<-.15&&wp.x>-9.7&&wp.x<6.6&&wp.z<8.4&&wp.z>-13.1;if(cave)outgoingLight=diffuseColor.rgb*mix(vec3(.3,.25,.215),vec3(.42,.355,.31),clamp(up,0.,1.));outgoingLight+=diffuseColor.rgb*lamp(wp)*1.15;outgoingLight=mix(outgoingLight,diffuseColor.rgb*1.12,em*(cave?1.:on));
#include <opaque_fragment>`)};
  m.customProgramCacheKey=()=>'hq';return m}
const dup=m=>{if(m.userData.c){const c=m.clone();c.clippingPlanes=m.clippingPlanes;c.userData.c=m.userData.c;return inked(c)}const c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;c.clippingPlanes=m.clippingPlanes;c.clipShadows=m.clipShadows;return c};
const toon=(o={})=>paint(new THREE.MeshToonMaterial({gradientMap:steps,...o}));
const flat=paint(new THREE.MeshLambertMaterial({vertexColors:true})), glassM=paint(new THREE.MeshLambertMaterial({color:'#cfe0de',transparent:true,opacity:.27,depthWrite:false,side:THREE.DoubleSide}));
/* 모서리 선: 화면에서 늘 같은 굵기로 그리는 얇은 띠. 면 속으로 파묻혀 끊기지 않게 조금 앞으로 당김 */
const INK={value:new THREE.Vector2(.002,.002)},/* 그림에서 잰 윤곽선 굵기(6.6mm). H 화면 높이(점), h 보이는 높이(m) */inkW=(H,h)=>.0132*H/h;
const lineOf=(color,opacity,cut=true)=>{const m=new THREE.ShaderMaterial({transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide,clipping:cut,clippingPlanes:cut?CUT:null,uniforms:{},vertexShader:`#include <clipping_planes_pars_vertex>
attribute vec3 to;attribute float sd;uniform vec2 px;void main(){vec4 A=vec4(position,1.),B=vec4(to,1.);
#ifdef USE_INSTANCING
A=instanceMatrix*A;B=instanceMatrix*B;
#endif
vec4 mvPosition=modelViewMatrix*A;
#include <clipping_planes_vertex>
vec4 p=projectionMatrix*mvPosition,q=projectionMatrix*modelViewMatrix*B;vec2 d=(q.xy-p.xy)/px;d/=max(length(d),.0001);if(sd<0.)d=-d;float s=abs(sd)-2.;p.xy+=(vec2(-d.y,d.x)*s-d*.5)*px*.33;p.z-=.00002;gl_Position=p;}`,fragmentShader:`#include <clipping_planes_pars_fragment>
uniform vec3 c;uniform float op;void main(){vec4 diffuseColor=vec4(1.);
#include <clipping_planes_fragment>
gl_FragColor=vec4(c,op);
#include <colorspace_fragment>
}`});m.userData.c=new THREE.Color(color);return inked(m)};
const inked=m=>{m.uniforms={px:INK,c:{value:m.userData.c.isColor?m.userData.c:new THREE.Color(m.userData.c)},op:{get value(){return m.opacity}}};return m};
const stroke=(P,m)=>{const n=P.length/6,A=new Float32Array(n*12),B=new Float32Array(n*12),S=new Float32Array(n*4),I=new Uint32Array(n*6);for(let i=0;i<n;i++){for(let k=0;k<4;k++){const e=k>1?3:0;for(let j=0;j<3;j++){A[i*12+k*3+j]=P[i*6+e+j];B[i*12+k*3+j]=P[i*6+3-e+j]}/* 부호: 어느 끝점, 크기 1·3: 어느 쪽 */S[i*4+k]=(k>1?-1:1)*(k%2?3:1)}const v=i*4;I.set([v,v+1,v+2,v+2,v+1,v+3],i*6)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(A,3));g.setAttribute('to',new THREE.BufferAttribute(B,3));g.setAttribute('sd',new THREE.BufferAttribute(S,1));g.setIndex(new THREE.BufferAttribute(I,1));const o=new THREE.Mesh(g,m);o.renderOrder=3;o.name='line';return o};

const LINEM=lineOf(LINE,.6);
/* 여러 조각을 한 덩어리로 묶는 그릇 */
class Batch{
  p=[];n=[];c=[];l=[];g=[];
  /* soft: 쿠션처럼 통째로 둥근 물건. 결의 길이를 조금 줄여 적어, 평평한 가운데도 둘레와 같은 단으로 그늘지게 함 */add(geo,m,color,edge=25,soft=0){
    const e=edge?new THREE.EdgesGeometry(geo,edge).applyMatrix4(m).attributes.position.array:[]; const q=geo.index?geo.toNonIndexed():geo.clone(); q.applyMatrix4(m);
    const a=q.attributes.position.array,b=q.attributes.normal.array;
    if(color==='glass')for(const v of a)this.g.push(v); else{const hot=color[0]==='@',k=new THREE.Color(hot?color.slice(1):color);if(hot){k.r+=2;k.g+=2;k.b+=2}for(let i=0;i<a.length;i++){this.p.push(a[i]);this.n.push(soft?b[i]*.98:b[i])}for(let i=0;i<a.length/3;i++)this.c.push(k.r,k.g,k.b)}
    for(const v of e)this.l.push(v);
  }
  box(w,h,d,x,y,z,color=WHITE,edge=25,ry=0){this.add(new THREE.BoxGeometry(w,h,d),new THREE.Matrix4().makeRotationY(ry).setPosition(x,y+h/2,z),color,edge)}
  tube(r,h,x,y,z,color=WHITE,r2=r,n=20){this.add(new THREE.CylinderGeometry(r2,r,h,n),new THREE.Matrix4().setPosition(x,y+h/2,z),color,40)}
  build(fade){
    const G=new THREE.Group(),f=(a,k=3)=>new THREE.Float32BufferAttribute(a,k), mk=m=>{if(!fade)return m;m=dup(m);m.transparent=true;m.userData.base=m.opacity;fade.push(m);return m};
    if(this.p.length){const g=new THREE.BufferGeometry();g.setAttribute('position',f(this.p));g.setAttribute('normal',f(this.n));g.setAttribute('color',f(this.c));const m=new THREE.Mesh(g,mk(flat));m.castShadow=m.receiveShadow=true;G.add(m)}
    if(this.g.length){const g=new THREE.BufferGeometry();g.setAttribute('position',f(this.g));g.computeVertexNormals();const m=new THREE.Mesh(g,mk(glassM));m.renderOrder=2;G.add(m)}
    if(this.l.length){G.add(stroke(this.l,mk(LINEM)))}
    return G;
  }
}

/* 숲: 먹선으로 그린 나무 그림(trees.webp, 4×4 칸)을 늘 보는 쪽으로 세움. 화분 그림(plants.webp, 4×2 칸)도 같은 방법 */
const R2=(s=>()=>((s=Math.imul(s^s>>>15,2246822519)+0x6D2B79F5|0)>>>0)/4294967296)(4242), mixC=(a,b,k)=>'#'+new THREE.Color(a).lerp(new THREE.Color(b),k).getHexString();
const load=(u,f)=>new THREE.TextureLoader().load(u,t=>{f?.(t)}),pic=t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=ANISO;t.premultiplyAlpha=true;return t},atlas=pic(load('trees.webp')),WOODS=[],plants=pic(load('plants.webp')),things=pic(load('things.webp'));
const SHEET={trees:{map:atlas,nx:4,ny:4,k:.8,foot:.012},plants:{map:plants,nx:4,ny:2,k:.8,foot:.014},things:{map:things,nx:8,ny:5,k:1,foot:.017},party:{map:pic(load('party.webp')),nx:4,ny:4,k:1,foot:.016}};
const clearing={value:0},toward={value:new THREE.Vector2(0,1)},wind={value:0},SHADE=(()=>{const cv=document.createElement('canvas');cv.width=cv.height=256;const c=cv.getContext('2d');for(let i=0;i<520;i++){const t=R2()*6.283,e=Math.sqrt(R2())*100;c.fillStyle='rgba(0,0,0,.5)';c.beginPath();c.ellipse(128+Math.cos(t)*e,128+Math.sin(t)*e,9+R2()*9,5+R2()*5,R2()*3,0,7);c.fill()}return new THREE.CanvasTexture(cv)})();
const blobM=new THREE.MeshBasicMaterial({map:SHADE,color:'#1e3324',transparent:true,opacity:.36,depthWrite:false});blobM.onBeforeCompile=s=>{s.uniforms.clearing=clearing;s.uniforms.toward=toward;s.vertexShader='uniform float clearing;uniform vec2 toward;varying float gone;\n'+s.vertexShader.replace('#include <project_vertex>','vec2 o=instanceMatrix[3].xz;gone=1.-clearing*smoothstep(12.,19.,dot(o,toward))*(1.-smoothstep(60.,75.,abs(dot(o,vec2(-toward.y,toward.x)))));\n#include <project_vertex>');s.fragmentShader='varying float gone;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.a*=gone;')};
/* list=[x,z,높이,칸 번호,바닥 높이,앞으로 당기는 길이]. o: sheet 그림판, still 흔들리지 않음(실내), near 건물 앞을 비우는 정도, shadow 그림자, top 이 높이까지만 보임 */
const gustRef={value:.8};
function wood(list,o={}){
  const sh=o.sheet||SHEET.trees,g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(1,1).translate(0,.5,0);g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);const n=list.length,A=new Float32Array(n*4),B=new Float32Array(n*4);
  list.forEach(([x,z,h,k,y,r],i)=>{A.set([x,y||0,z,h],i*4);B.set([k%sh.nx,k/sh.nx|0,(o.still?!o.keep&&Math.sin(x*7+z*3)<0:R2()<.5)?-1:1,(r||0)+(o.still?0:Math.floor(1+R2()*8)*10)],i*4)});g.setAttribute('ia',new THREE.InstancedBufferAttribute(A,4));g.setAttribute('ib',new THREE.InstancedBufferAttribute(B,4));g.instanceCount=n;
  /* 고른 색: 바탕의 색감인 곳만 물들임(tint.js) */const H_=o.hue,hv=H_?'varying vec3 vt,vm;':'';if(H_){const T_=new Float32Array(n*3).fill(1),M_=new Float32Array(n*3).fill(9);H_.forEach((h,i)=>{if(h){T_.set(h.slice(0,3),i*3);M_.set(h.slice(3),i*3)}});g.setAttribute('it',new THREE.InstancedBufferAttribute(T_,3));g.setAttribute('im',new THREE.InstancedBufferAttribute(M_,3))}
  const mat=new THREE.ShaderMaterial({uniforms:{...U,map:{value:sh.map},wind,sway:{value:o.still?0:1},gust:gustRef,clearing:o.near||{value:0},toward,alpha:{value:1}},alphaToCoverage:true,transparent:false,clipping:!!o.cut,clippingPlanes:o.cut?CUT:null,vertexShader:`#include <clipping_planes_pars_vertex>
attribute vec4 ia,ib;uniform float wind,sway,gust,clearing;uniform vec2 toward;varying vec2 u;varying float k,hi;varying vec3 wp;${H_?'attribute vec3 it,im;'+hv:''}void main(){${H_?'vt=it;vm=im;':''}u=vec2((ib.x+.5+(uv.x-.5)*ib.z)/${sh.nx}.,1.-(ib.y+1.-uv.y)/${sh.ny}.);float t=floor(ib.w/10.),r=ib.w-t*10.;k=t>0.?.86+t*.026:1.;hi=uv.y;wp=(modelMatrix*vec4(ia.xyz,1.)).xyz;vec4 mvPosition=modelViewMatrix*vec4(ia.xyz,1.);float q=dot(ia.xz,toward),w=abs(dot(ia.xz,vec2(-toward.y,toward.x)));float h=ia.w*(1.-clearing*smoothstep(11.,18.,q)*(1.-smoothstep(60.,75.,w))),s=sway*gust*(sin(wind*.9+ia.x*.35+ia.z*.2)*.012+sin(wind*2.3+ia.x)*.004);mvPosition.x+=(position.x*${sh.k.toFixed(3)}+s*position.y*position.y)*h;mvPosition.y+=(position.y-${sh.foot})*h;mvPosition.z+=r;
#include <clipping_planes_vertex>
gl_Position=projectionMatrix*mvPosition;}`,
    fragmentShader:`#include <clipping_planes_pars_fragment>
uniform sampler2D map;uniform float snow,wet,hazeK,alpha,sway,leafK,leafN;uniform vec3 tone,haze,leafA,leafB;varying vec2 u;varying float k,hi;varying vec3 wp;${hv}
${LAMP}
void main(){vec4 diffuseColor=vec4(1.);
#include <clipping_planes_fragment>
vec4 c=texture2D(map,u);float a=(c.a-.42)/max(fwidth(c.a),.001)+.5;if(a<.05)discard;vec3 q=c.rgb/max(c.a,.02);${H_?'float s_=q.r+q.g+q.b;q=mix(q,min(q*vt,vec3(1.)),smoothstep(vm.z*1.15,vm.z*.8,length(q.rg/max(s_,.02)-vm.xy))*smoothstep(.2,.5,s_));':''}bool outer=abs(wp.x)>11.||abs(wp.z)>13.;
float l=dot(q,vec3(.3,.59,.11));bool cave=wp.y<-.15&&!outer;if(sway>.5&&leafK>.01){float f=fract((k-.86)*38.4615*.618+.07),g=smoothstep(.0,.09,q.g-max(q.b,q.r*.93));vec3 w=mix(leafA,leafB,step(.5,fract(f*7.3)));q=mix(q,w*(.42+l*1.25),g*leafK*step(f,leafN));}if(outer)q=mix(q,vec3(.92,.95,.98),snow*smoothstep(.13,.36,l)*smoothstep(-.1,.5,hi+l*.5));vec3 d=q*k*tone*(1.-wet*.08);if(cave)d=q*k*vec3(.5,.44,.39);d+=q*lamp(vec3(wp.x,outer?max(wp.y,0.)+.4:cave?wp.y:wp.y+.4,wp.z))*(outer?1.3*(1.-hi*.55):.95);
if(outer)d=mix(d,haze,hazeK*smoothstep(24.,120.,length(wp.xz)));gl_FragColor=vec4(d,clamp(a,0.,1.)*alpha);
#include <colorspace_fragment>
}`});
  const m=new THREE.Mesh(g,mat);m.frustumCulled=false;if(o.still)return m;WOODS.push(mat);land.add(m);
  if(o.shadow!==false){const M=new THREE.Matrix4(),sd=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),blobM,n);
  list.forEach(([x,z,h,k],i)=>{const low=LOWS.has(k),w=low?h*.56:h*.6,d=low?.03:.3;M.compose(V(x+h*d*.55,.012,z-h*d*.9),new THREE.Quaternion(),V(w,1,w*(low?.6:1)));sd.setMatrixAt(i,k===11||k===15?M.makeScale(0,0,0):M)});sd.frustumCulled=false;sd.renderOrder=1;land.add(sd)}return m;
}
const land=new THREE.Group();scene.add(land);
const LOWS=new Set([8,9,10,11,14,15]);
/* 땅: 붓으로 칠한 숲 바닥과 잔디, 자갈과 화단 */
const BEDS=[[-10.6,16.9,-3.1,24.6],[3.1,16.9,10.6,22.6],[-14.2,-12,-12.2,12],[12.2,-12,14.2,12],[-9,-17.6,9,-15]], HEDGE=[[-15.2,0,.8,24,.8],[15.2,0,.8,24,.8],[-6,-18.6,9,.8,1],[6,-18.6,9,.8,1]];
{
  const N=2048,W=280,cv=document.createElement('canvas');cv.width=cv.height=N;const c=cv.getContext('2d'),px=v=>(v+W/2)/W*N;c.fillStyle='#7d9468';c.fillRect(0,0,N,N);
  const dab=(n,cols,inside)=>{for(let i=0;i<n;i++){const x=(R2()-.5)*W,z=(R2()-.5)*W,e=Math.max(Math.abs(x),Math.abs(z));if(inside!==(e<29.5+R2()*3))continue;c.globalAlpha=.1+R2()*.2;c.fillStyle=cols[R2()*cols.length|0];c.beginPath();c.ellipse(px(x),px(z),6+R2()*26,3+R2()*10,R2()*3.1,0,7);c.fill()}c.globalAlpha=1};
  dab(9000,['#6b8459','#8ca173','#5e774f','#94a579','#7a8a5e'],false);
  /* 가까운 땅은 따로 곱게: 가로세로 72미터 */
  const M=2048,Q=72,near=document.createElement('canvas'),fine=touch_||renderer.capabilities.maxTextureSize<4096?1:2;near.width=near.height=M*fine;const g=near.getContext('2d');g.scale(fine,fine);const nx=v=>(v+Q/2)/Q*M;g.drawImage(cv,px(-Q/2),px(-Q/2),Q/W*N,Q/W*N,0,0,M,M);
  const lawn=(c,px)=>{c.fillStyle='#a9bf8c';c.beginPath();for(let i=0;i<=900;i++){const t=i/900*6.2832,co=Math.cos(t),s=Math.sin(t),k=30.5/(Math.abs(co)**5+Math.abs(s)**5)**.2+Math.sin(t*37)*.16+Math.sin(t*21+1)*.3+Math.sin(t*9)*.45;c.lineTo(px(co*k),px(s*k))}c.fill()};lawn(c,px);lawn(g,nx);
  for(let i=0;i<30000;i++){const x=(R2()-.5)*62,z=(R2()-.5)*62;if(Math.max(Math.abs(x),Math.abs(z))>29.6)continue;g.globalAlpha=.2+R2()*.3;g.strokeStyle=['#93ad76','#bccf9f','#9db883','#c7d7a9'][R2()*4|0];g.lineWidth=1+R2()*1.2;g.beginPath();g.moveTo(nx(x),nx(z));g.lineTo(nx(x)+(R2()-.5)*5,nx(z)-4-R2()*8);g.stroke()}g.globalAlpha=1;
  const blob=(x1,z1,x2,z2,grow,col)=>{g.fillStyle=col;g.beginPath();const w=(x2-x1)/2+grow,h=(z2-z1)/2+grow,cx=(x1+x2)/2,cz=(z1+z2)/2;for(let i=0;i<=320;i++){const t=i/320*6.2832,co=Math.cos(t),s=Math.sin(t),k=1/(Math.abs(co)**6+Math.abs(s)**6)**(1/6)+Math.sin(t*11+x1)*.018;g.lineTo(nx(cx+co*k*w),nx(cz+s*k*h))}g.fill()};
  for(const[a,b,d,e]of BEDS){blob(a,b,d,e,.32,'#8f927f');blob(a,b,d,e,.28,'#dcdacf');for(let i=0;i<(d-a)*(e-b)*26;i++){const x=a-.2+R2()*(d-a+.4),z=b-.2+R2()*(e-b+.4);g.fillStyle=['#c6c4b8','#eeece4','#b1b0a4'][R2()*3|0];g.beginPath();g.ellipse(nx(x),nx(z),1.3+R2()*1.4,1+R2(),R2()*3,0,7);g.fill()}
    blob(a+.45,b+.45,d-.45,e-.45,0,'#6f8a55');for(let i=0;i<(d-a)*(e-b)*60;i++){const x=a+.5+R2()*(d-a-1),z=b+.5+R2()*(e-b-1);g.globalAlpha=.7;g.strokeStyle=['#5b7645','#87a268','#9cb67a','#4e683d'][R2()*4|0];g.lineWidth=1.3;g.beginPath();g.moveTo(nx(x),nx(z));g.lineTo(nx(x)+(R2()-.5)*5,nx(z)-3-R2()*5);g.stroke()}g.globalAlpha=1}
  const tex=v=>{const t=new THREE.CanvasTexture(v);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=ANISO;return t};
  {const v=document.createElement('canvas');v.width=v.height=256;const k=v.getContext('2d');k.fillStyle='#000';k.fillRect(0,0,256,256);k.fillStyle='#fff';for(let i=0;i<9;i++){const x=R2()*256,y=R2()*256;for(let j=0;j<7;j++)for(const ox of[-256,0,256])for(const oy of[-256,0,256]){k.beginPath();k.ellipse(x+(j-3)*13+ox,y+Math.sin(j*2+i)*8+oy,13+j%3*6,11+j%2*5,0,0,7);k.fill()}}const t=new THREE.CanvasTexture(v);t.wrapS=t.wrapT=THREE.RepeatWrapping;U.clouds.value=t}
  const earth=new THREE.MeshLambertMaterial({map:tex(cv)}),near_={value:tex(near)};
  earth.onBeforeCompile=s=>{bound(s);s.uniforms.near=near_;s.vertexShader='varying vec3 wp;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nwp=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader='varying vec3 wp;uniform sampler2D near,clouds;uniform float snow,wet,shade,hole,hazeK;uniform vec2 drift;uniform vec3 haze;\n'+LAMP+'\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 if(hole>.5&&(wp.x>-9.4&&wp.x<6.25&&wp.z>-13.&&wp.z<.55&&(wp.x>2.7||wp.z>-8.35)||wp.x>-9.4&&wp.x<6.25&&wp.z>.1&&wp.z<8.05))discard;
 vec2 nq=wp.xz/72.+.5;if(abs(wp.x)<35.5&&abs(wp.z)<35.5)diffuseColor=vec4(texture2D(near,vec2(nq.x,1.-nq.y)).rgb,1.);
 float g=dot(diffuseColor.rgb,vec3(.3,.59,.11)),n=texture2D(clouds,wp.xz*.031).r*.5+texture2D(clouds,wp.zx*.083).r*.3;diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.8,.86,.93),vec3(.95,.97,.99),smoothstep(.1,.5,g+n*.12)),clamp(snow*1.7-n*(1.-snow)*1.1,0.,1.));
 diffuseColor.rgb*=1.-wet*.2;diffuseColor.rgb*=1.-shade*smoothstep(.35,.65,texture2D(clouds,wp.xz*.009+drift).r);`).replace('#include <opaque_fragment>',`outgoingLight+=diffuseColor.rgb*lamp(vec3(wp.x,.3,wp.z))*1.2;outgoingLight=mix(outgoingLight,haze,hazeK*smoothstep(24.,125.,length(wp.xz)));
#include <opaque_fragment>`)};
  const G=new THREE.Mesh(new THREE.CircleGeometry(140,64),earth);const u=G.geometry.attributes.uv,p=G.geometry.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,p.getX(i)/W+.5,p.getY(i)/W+.5);G.rotation.x=-Math.PI/2;G.receiveShadow=true;land.add(G);
}
const underM=new THREE.MeshBasicMaterial({color:'#748a60',side:THREE.DoubleSide});{const under=new THREE.Mesh(new THREE.CylinderGeometry(140,140,240,64,1,true),underM);under.position.y=-120.08;land.add(under)}
/* 낮은 생울타리: 잎을 한 장씩 그린 무늬를 네모로 다듬은 덩어리에 입힘 */
{
  const S=512,cv=document.createElement('canvas');cv.width=cv.height=S;const c=cv.getContext('2d');c.fillStyle='#3f6234';c.fillRect(0,0,S,S);for(let i=0;i<1500;i++){const x=R2()*S,y=R2()*S,a=R2()*6.28,l=15+R2()*8;c.fillStyle=['#4d7440','#668f47','#668f47','#82aa56','#96b963'][R2()*5|0];c.strokeStyle='#2c3a28';c.lineWidth=1.5;for(const ox of[-S,0,S])for(const oy of[-S,0,S]){if(x+ox<-30||x+ox>S+30||y+oy<-30||y+oy>S+30)continue;c.save();c.translate(x+ox,y+oy);c.rotate(a);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(l*.4,-l*.42,l,0);c.quadraticCurveTo(l*.4,l*.42,0,0);c.fill();c.stroke();c.restore()}}
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=ANISO;const m=paint(new THREE.MeshLambertMaterial({map:t}),false),k=lineOf('#2c3a28',.7);m.customProgramCacheKey=()=>'hedge';
  for(const[x,z,w,d,h]of HEDGE){const g=new THREE.BoxGeometry(w,h,d),u=g.attributes.uv,n=g.attributes.normal,p=g.attributes.position;for(let i=0;i<u.count;i++){const X_=Math.abs(n.getX(i))>.5?p.getZ(i):p.getX(i),Y_=Math.abs(n.getY(i))>.5?p.getZ(i):p.getY(i);u.setXY(i,(X_+x)/1.5,(Y_+z)/1.5)}const q=new THREE.Mesh(g,m);q.position.set(x,h/2,z);q.castShadow=q.receiveShadow=true;const e=stroke(new THREE.EdgesGeometry(g).attributes.position.array,k);e.position.copy(q.position);land.add(q,e)}
}
const gardenNear={value:0},GARDEN=[ /* 정원: 여러 줄기 단풍, 돌, 회양목, 잎 넓은 풀 */
  [-7.9,20.9,8.2,0],[7.7,19.9,8.4,3],[-18.6,17.5,9.6,1],[18.8,9.5,9.8,2],[-19.5,-6,9.2,6],[19.6,-9,8.6,7],[-20,-19,9.6,2],[7.4,-16.4,7.4,7],[-6.8,-16.3,7.6,0],[21,22.5,9.4,0],[-24,5.5,9,3],[13.2,25.4,7,7],
  [-4.4,23.2,4.4,10],[8.9,21.6,3.8,10],[-13.1,8.4,3,10],[13.3,-7.2,3.2,10],[-17,-13.6,4,10],
  [-5.2,19.9,3.7,8],[-9.7,18.2,3,9],[-6.3,23.7,2.6,9],[4.6,18.5,2.8,9],[5.9,21.6,3.4,8],[9.6,18.1,2.6,9],[-13.2,3.6,3,8],[-13.2,-4.4,3.2,8],[-13.2,-10.2,2.6,9],[13.2,4.4,3.2,8],[13.2,9.8,2.7,9],[13.2,-2,3,8],[-2.6,-16.3,3.2,8],[2.4,-16.3,3,14],
  [-3.7,18.2,2.6,11],[-9.6,22.6,3,11],[-6.4,18.1,2.2,11],[4,21.4,2.8,11],[6.9,17.8,2.2,11],[-13.2,6.2,2.5,11],[-13.2,-7.4,2.7,11],[13.2,1.2,2.5,11],[13.2,-10.6,2.6,11],[5,-16.4,2.6,11],[-4.8,-16.4,2.5,11],
  [-3.9,21.4,2.4,15],[-8.1,24,2.2,15],[9.8,19.8,2.6,15],[3.8,19.9,2.1,15],[-13.1,.8,2.6,15],[-13.2,11.2,2.3,15],[13.2,7.2,2.5,15],[13.1,-4.8,2.4,15],[0,-16.4,2.3,15]];
{
  const L=[],far=(l,x,z,g)=>l.every(o=>(o[0]-x)**2+(o[1]-z)**2>g*g),path=(x,z,w)=>Math.abs(x)<w&&z>0&&z<50;
  for(let i=0;i<30000&&L.length<2100;i++){const x=(R2()-.5)*262,z=(R2()-.5)*262,e=Math.max(Math.abs(x),Math.abs(z)),d=Math.hypot(x,z);if(d>134||e<33||path(x,z,4.2)||(e<37&&d<39))continue;if(far(L,x,z,d<75?4.0:4.7)){const k=R2();L.push([x,z,0,k<.12?0:k<.32?1:k<.55?2:k<.68?3:k<.75?4:k<.84?5:k<.88?6:k<.92?7:12]);const o=L[L.length-1];o[2]=(o[3]===4||o[3]===5?10.5:9.6)*(.8+R2()*.42)}}
  const B=[];for(let i=0;i<9000&&B.length<560;i++){const x=(R2()-.5)*150,z=(R2()-.5)*150,e=Math.max(Math.abs(x),Math.abs(z));if(e<30.5||path(x,z,2.6)||!far(B,x,z,1.7)||(e<33&&Math.hypot(x,z)>41))continue;const k=R2();B.push([x,z,2.1+R2()*1.6,k<.3?14:k<.4?10:k<.7?11:15])}
  const yard=(x,z)=>BEDS.some(([a,b,c,d])=>x>a-1&&x<c+1&&z>b-1&&z<d+1);
  for(let i=0;i<9000&&B.length<760;i++){const x=(R2()-.5)*60,z=(R2()-.5)*60,e=Math.max(Math.abs(x),Math.abs(z));if((Math.abs(x)<12&&Math.abs(z)<16.5)||path(x,z,3)||yard(x,z)||e<25)continue;B.push([x,z,.6+R2()*.6,15])}
  wood([...L,...B],{near:clearing});wood(GARDEN,{near:gardenNear});
}
/* 앞마당: 엇갈려 놓은 넓은 디딤 판석 */
{const b=new Batch();for(let i=0;i<6;i++)b.box(4.6,.1,1.9,[.35,-.4,.45,-.3,.4,-.2][i],-.045,17.45+i*2.04,'#efeee9');for(let i=0;i<9;i++)b.box(3,.08,2.1,(i%2-.5)*.3,-.05,29.75+i*2.24,'#e9e8e1');land.add(b.build())}
