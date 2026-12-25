/* 하루 24시간: 자고 일어나는 때, 저녁 시간, 자쿠지와 탈의실, 야근 */
'use strict';
const minuteNow=()=>((SKY.ms||Date.now())/6e4+540)%1440,hashOf=id=>{let h=7;for(const c of String(id))h=(h*31+c.charCodeAt(0))>>>0;return h};
/* 사람마다 자는 때가 다름. 해외 담당은 미국 장이 열리기 전에 눈을 붙임. [잠드는 때, 일어나는 때](분) */
function nightOf(p){const n=hashOf(p.id);return['scout','trend'].includes(p.id)?[1135+n%25,1290+n%12]:[1350+n%9*13,345+n%8*9]}
function drowsy(p){if(p.duty||p.away)return false;const[a,b]=nightOf(p),m=minuteNow();return a<b?m>=a&&m<b:m>=a%1440&&a<1440||m<b||a>=1440&&m>=a-1440&&m<b}
/* 그 시간에 더 끌리는 일 */
function mood(L){const m=minuteNow(),k=m>=1110&&m<1200?{brew:1.5,seat:1.7,chat:1.5}:m>=1200?{spa:2.6,cellar:1.7,read:1.5,water:.4,print:.2,board:.4,tel:.3}:m<450?{stretch:2,wash:2,brew:1.5,spa:.4,print:.2,board:.3,tel:.1}:{};return L.map(([w,n])=>[w*(k[n]??1),n])}
const SWIM_=['#2f3f57','#3f5548','#a65f4c','#474a50','#4f7f86'];
const swimOf=(sp,id)=>{const c=SWIM_[hashOf(id)%SWIM_.length];return{...sp,top:sp.f?'tank':'tee',tc:c,bot:'shorts',bc:c,ic:c,shoe:'bare',hat:'-'}};
const spaSeat=me=>{const S=[];for(const i of items)if(i.t==='spa')T.spa.sit.forEach((_,n)=>{const s={id:i.id,n};if(!taken(s,me))S.push(s)});return S[rnd()*S.length|0]};
Object.assign(Person.prototype,{
  booth(){const S=items.filter(i=>i.t==='booth'&&!folk.some(o=>o!==this&&o.spot===i.id));let best=null,bd=1e9;const w=this.where();for(const i of S){const f=spin({x:0,z:T.booth.d/2+.42},i.x,i.z,i.a),q=near(i.lv,f.x,f.z,.5);if(!q)continue;const d=Math.hypot(q[0]-w[0],q[1]-w[1])+rnd();if(d<bd){bd=d;best={i,q}}}return best},
  /* 자쿠지: 탈의실에서 갈아입고, 물에 들어갔다가, 다시 갈아입고 나옴 */
  do_spa(){if(folk.filter(p=>p!==this&&(p.wet||p.chg||p.bathing&&p.path)).length>=4||!spaSeat(this))return false;const b=this.booth();if(!b||!this.goTo(b.i.lv,b.q,()=>this.change(b.i,true,()=>{const s=!this.duty&&spaSeat(this);if(!s||!this.toSeat(s))this.stay('idle',null,.5)})))return false;this.spot=b.i.id;this.bathing=true;return true},
  change(i,wet,then){this.chg={i,wet,then,n:0,u:0,v:0,k:0,q:0,w:0,a:[this.g.position.x,this.g.position.z]};this.bathing=false;this.stay('dress',null,99);this.spot=i.id},
  suit(wet){const k=folk.indexOf(this),sp=people[k]||this.sp;this.wet=wet;this.coat=false;this.quilt=null;this.pm=null;this.pk=undefined;this.dress(wet?swimOf(sp,this.id):sp)},
  dryOff(){const b=this.booth();if(b&&this.goTo(b.i.lv,b.q,()=>this.change(b.i,false,()=>{this.out=null;this.stay('idle',null,.4)}))){this.spot=b.i.id;this.wait_=0;return true}if((this.wait_=(this.wait_||0)+1)<8&&items.some(i=>i.t==='booth')){this.stay('idle',null,2.5);return true}this.wait_=0;this.suit(false);return false},
  /* 침대가 모자라면 소파에 앉아 눈을 붙임 */
  do_nap(){return this.do_seat(i=>i.lv!==4&&['togo','togo2','lc3','lc2','barcelona','puff','puffc'].includes(i.t))}
});
const curtains=new Map();let bath=null;
/* 탈의실: 걸어 들어가(0) 커튼을 치고 돌아서고(1) 팔을 들어 갈아입고(2) 커튼을 걷고(3) 걸어 나옴(4). k 커튼, q 팔을 든 정도, w 손의 몫 */
function changing(p,dt){const c=p.chg;if(!c||c.wc)return;const g=p.g.position,a=c.i.a,C=Math.cos(a),S=Math.sin(a),ox=X(c.i.x),oz=Z(c.i.z),lx=(g.x-ox)*C-(g.z-oz)*S,lz=(g.x-ox)*S+(g.z-oz)*C,at_=(x,z)=>[ox+x*C+z*S,oz-x*S+z*C],k=(s,e)=>smooth(s,e,c.u),next=()=>{c.n++;c.u=c.v=0};c.u+=dt;p.left=99;
  const go=([x,z])=>{const ex=x-g.x,ez=z-g.z,d=Math.hypot(ex,ez);if(d<.02||c.u>8)return true;if(d>.12||p.face0==null)p.face0=Math.atan2(ex,ez);const off=Math.abs(turn_(p.face0-p.g.rotation.y));c.v+=K_((off>.8?0:Math.min(.85,.12+d*2.2)*Math.cos(off))-c.v,-3*dt,1.6*dt);const m=Math.min(d,c.v*dt)/d;g.x+=ex*m;g.z+=ez*m;p.v=Math.max(p.v,c.v);return false};
  if(!c.n){/* 칸 앞 가운데에 선 뒤 곧게 들어감 */c.in||=Math.abs(lx)<.05||lz<.78;if(go(at_(0,c.in?.09:.76)))c.in?next():c.in=true}
  else if(c.n===1){p.face0=a;c.k=k(0,.6);if(c.u>.6&&Math.abs(turn_(a-p.g.rotation.y))<.12||c.u>4)next()}
  else if(c.n===2){c.w=k(0,.5)*(1-k(2.6,3.1));c.q=k(.4,1.25)*(1-k(1.75,2.6));if(!c.done&&c.u>1.5){c.done=true;p.suit(c.wet)}if(c.u>3.1)next()}
  else if(c.n===3){c.w=c.q=0;c.k=1-k(0,.6);if(c.u>.6)next()}
  else if(go(lz<.78?at_(0,.8):c.a)&&lz>=.78){p.chg=null;p.spot=null;p.mode='idle';p.left=0;c.then()}}
/* 물, 물결, 김, 커튼 */
const WATER=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},who:{value:Array.from({length:4},()=>new THREE.Vector3(9,9,0))}},vertexShader:`varying vec2 p;void main(){p=vec2(position.x,-position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
fragmentShader:`varying vec2 p;uniform float t;uniform vec3 who[4];vec2 h(vec2 c){return fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3))))*43758.5);}
float cell(vec2 q){vec2 i=floor(q),f=fract(q);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=.5+.42*sin(t*.9+6.28*h(i+g));float d=length(g+o-f);if(d<a){b=a;a=d;}else b=min(b,d);}return b-a;}
void main(){float w=cell(p*3.1+vec2(sin(t*.3+p.y*2.),cos(t*.25+p.x*2.))*.18),e=fwidth(w)*1.2;vec3 c=mix(vec3(.42,.68,.67),vec3(.55,.78,.75),smoothstep(-.9,.9,p.y+p.x*.4));float a=.62,l=1.-smoothstep(.035-e,.035+e,w);c=mix(c,vec3(.86,.97,.94),l*.6);
for(int i=0;i<4;i++)if(who[i].z>.01){float d=length(p-who[i].xy),r=fract(t*.32+float(i)*.27),q=.2+r*.55,s=fwidth(d);c=mix(c,vec3(.93,1.,.98),(1.-smoothstep(.012,.012+s*1.5,abs(d-q)))*(1.-r)*who[i].z);}
for(int j=0;j<3;j++){vec2 J=vec2(float(j)*.55-.55,-.78);vec2 q=(p-J)*11.;q.y-=t*1.6;vec2 i=floor(q),f=fract(q)-.5;float n=h(i+float(j)).x,d=length(f-(h(i)-.5)*.5),m=smoothstep(.34,.05,length(p-J)),s=fwidth(d);c=mix(c,vec3(1.),(1.-smoothstep(.13+n*.15,.13+n*.15+s,d))*m*step(.35,n));}
c*=.8;gl_FragColor=vec4(c,a+l*.12);
#include <colorspace_fragment>
}`});
function lifeRun(dt,t){cheerRun(dt,t);useRun(dt,t);officeRun(dt,t);dayRun(dt);season(dt,t);party(dt,t);
  for(const p of folk){changing(p,dt);if(p.mode==='sit'&&p.sitK===1&&p.seat){const i=byId(p.seat.id);if(i&&!T[i.t].lie)p.asleep=!p.desk&&!p.wet&&!p.path&&drowsy(p)}}
  const on=bas>.4,i=items.find(i=>i.t==='spa');
  if(!bath){bath=new THREE.Group();bath.name='bath';const w=new THREE.Mesh(new THREE.PlaneGeometry(1.74,1.84),WATER);w.rotation.x=-Math.PI/2;w.position.y=.43;w.renderOrder=4;bath.add(w);bath.fog=[];for(let k=0;k<8;k++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:UNDER.spot,color:'#f4faf8',transparent:true,opacity:0,depthWrite:false}));s.renderOrder=6;bath.fog.push(s);bath.add(s)}scene.add(bath)}
  bath.visible=on&&!!i;if(bath.visible){bath.position.set(X(i.x),floorY(i.lv),Z(i.z));bath.rotation.y=i.a;WATER.uniforms.t.value=calm?0:t;const W=WATER.uniforms.who.value;T.spa.sit.forEach((s,n)=>{const p=folk.find(p=>p.seat?.id===i.id&&p.seat.n===n);W[n].set(s.x,s.z,p?p.sitK:0)});bath.children[0].position.y=.43+Math.sin(t*1.3)*.004;
    bath.fog.forEach((s,k)=>{const u=(t*.13+k*.137)%1;s.position.set(Math.sin(k*2.4+u*1.5)*.7,.5+u*1.1,Math.cos(k*1.7)*.7);s.scale.setScalar(.45+u*.9);s.material.opacity=Math.sin(Math.PI*u)*.2})}
  for(const b of items.filter(i=>i.t==='booth')){let c=curtains.get(b.id);if(!c){const q=new Batch(),o=at(q,0,0,0);for(let k=0;k<9;k++)o.pad(.115,1.66,.05,.055+k*.105,.2,k%2*.02,k%2?'#e9e2d5':'#f3eee4',0,0,.02);c=q.build();curtains.set(b.id,c);scene.add(c)}
    const p=folk.find(p=>p.chg?.i===b||p.chg?.i.id===b.id),k=p?p.chg.k||0:0,q=spin({x:-.48,z:T.booth.d/2-.05},b.x,b.z,b.a);c.visible=b.lv===0?on:true;c.position.set(X(q.x),floorY(b.lv),Z(q.z));c.rotation.y=b.a;c.scale.x=.2+.8*k}
  for(const[id,c]of curtains)if(!items.some(i=>i.id===id&&i.t==='booth')){scene.remove(c);drop(c);curtains.delete(id)}}
/* 물속에서 나누는 이야기, 소파에서 조는 고개 */
function resting(p,t){if(p.mode!=='sit'||p.sitK<1||!p.seat)return;const i=byId(p.seat.id);if(!i)return;if(p.asleep&&!T[i.t].lie){p.head.rotation.x+=.42+Math.sin(t*1.1+p.seed)*.03;p.chest.rotation.x+=.07;return}
  if(i.t!=='spa')return;const o=folk.find(q=>q!==p&&q.seat?.id===i.id&&q.sitK===1);p.chest.rotation.x-=.1;p.head.rotation.x-=.05;if(!o)return;const a=Math.atan2(o.g.position.x-p.g.position.x,o.g.position.z-p.g.position.z)-p.g.rotation.y,r=THREE.MathUtils.clamp(Math.atan2(Math.sin(a),Math.cos(a)),-1.1,1.1),n=folk.indexOf(p),m=folk.indexOf(o),me=(Math.sin(t*.5+Math.min(n,m))>0)===(n<m),k=K01(Math.sin(t*.21+Math.min(n,m))*2+1.2);p.head.rotation.y+=(r*.85-p.head.rotation.y)*k;p.head.rotation.x+=k*(me?Math.sin(t*3+p.seed)*.05:Math.max(0,Math.sin(t*2.2))*.1);if(me)p.hold(1,V(p.g.position.x,0,p.g.position.z).add(V(Math.sin(p.g.rotation.y)*.34,p.g.position.y+.62+Math.sin(t*2.4)*.05,Math.cos(p.g.rotation.y)*.34)),k*.8,.5)}
