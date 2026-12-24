/* 새 사옥 — 계절과 생일: 봄 벚꽃, 가을 단풍, 겨울 숲 빛깔과 흩날리는 잎, 생일 케이크와 풍선, 강아지 간식 */
'use strict';
const dayNow=()=>{const d=new Date((SKY.ms||Date.now())+324e5);return[d.getUTCMonth()+1,d.getUTCDate()]};
/* 달마다 나무 빛깔: [첫째 색, 둘째 색, 세기, 물드는 나무의 몫, 날리는 것의 색] */
const YEAR={3:['#f3cdd2','#dfe6b0',.5,.3,0],4:['#f4c4cd','#f9dde0',.86,.42,['#f6ccd4','#fbe4e7']],10:['#dfa04c','#cf7a45',.72,.6,['#d99a4a','#c9713f']],11:['#c98246','#a9583c',.84,.74,['#c98246','#a9583c','#d9a95c']],12:['#a7a585','#b3a88a',.36,.8,0],1:['#a7a585','#b3a88a',.44,.8,0],2:['#a7a585','#b3a88a',.4,.8,0]};
let seasonOf=0;const LEAF={g:null,L:[]};
function season(dt,t){const[m]=dayNow(),S=YEAR[m];if(m!==seasonOf){seasonOf=m;U.leafK.value=S?S[2]:0;U.leafN.value=S?S[3]:0;if(S){U.leafA.value.set(S[0]);U.leafB.value.set(S[1])}
    if(LEAF.g){scene.remove(LEAF.g);LEAF.g.geometry.dispose();LEAF.g=null}
    if(S?.[4]){const s=new THREE.Shape();s.moveTo(0,-.09);s.quadraticCurveTo(.075,-.02,0,.1);s.quadraticCurveTo(-.075,-.02,0,-.09);const n=130,g=LEAF.g=new THREE.InstancedMesh(new THREE.ShapeGeometry(s,5),new THREE.MeshLambertMaterial({side:THREE.DoubleSide}),n);g.frustumCulled=false;LEAF.L=[];for(let i=0;i<n;i++){LEAF.L.push({x:(rnd()-.5)*56,z:(rnd()-.5)*56,y:rnd()*11,s:rnd()*9,v:.45+rnd()*.5,lie:0});g.setColorAt(i,new THREE.Color(S[4][i%S[4].length]))}scene.add(g)}}
  if(!LEAF.g)return;LEAF.g.visible=bas<.4;if(!LEAF.g.visible)return;const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),wind_=.25+NOWSKY.gust*.5;
  LEAF.L.forEach((p,i)=>{if(p.lie>0){p.lie-=dt;if(p.lie<=0){p.y=9+rnd()*4;p.x=(rnd()-.5)*56;p.z=(rnd()-.5)*56}}else{p.y-=p.v*dt;p.x+=(wind_+Math.sin(t*1.3+p.s)*.7)*dt;p.z+=Math.cos(t*1.1+p.s*2)*.5*dt;const in_=Math.abs(p.x)<11.6&&Math.abs(p.z)<13.6,f=in_?8:.05;if(p.y<f){if(in_)p.y=-1;p.lie=in_?.01:14+rnd()*20;p.y=in_?-9:.05}}
    const c=p.lie>0;E.set(c?-1.5:t*1.7+p.s,p.s,c?0:Math.sin(t*1.9+p.s)*1.2);M.compose(V(p.x,p.y+Y0*0,p.z),Q.setFromEuler(E),V(1,1,1));LEAF.g.setMatrixAt(i,M)});LEAF.g.instanceMatrix.needsUpdate=true}
/* 생일: 정하지 않은 사람은 이름표에서 정해진 날 */
const bdayOf=id=>{const k=folk.findIndex(p=>p.id===id),b=people[k]?.bd;if(/^\d\d-\d\d$/.test(b||''))return b;const h=hashOf(id);return String(1+h%12).padStart(2,'0')+'-'+String(1+(h>>4)%28).padStart(2,'0')};
const isBday=p=>{const[m,d]=dayNow();return bdayOf(p.id)===String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0')};
const PARTY=new Map();let partyAt=-9;
function partyMake(){const g=new THREE.Group(),b=new Batch(),o=at(b,0,0,0);o.tube(.13,.012,0,0,0,'#ffffff');o.tube(.1,.075,0,.012,0,'#fbf3e6');o.tube(.103,.022,0,.075,0,'#e9a9a4');for(let i=0;i<7;i++){const a=i/7*6.283;o.ball(.014,.014,.014,Math.cos(a)*.078,.106,Math.sin(a)*.078,'#d0564c')}for(const q of[-.03,0,.03]){o.tube(.005,.06,q,.097,Math.abs(q)*.6,'#8fb7c4');o.ball(.007,.012,.007,q,.168,Math.abs(q)*.6,'@#ffc85a')}const cake=b.build();g.add(cake);g.cake=cake;
  g.bal=['#e9a9a4','#f0d08a','#a9c9c4'].map((c,i)=>{const b=new Batch(),o=at(b,0,0,0);o.ball(.12,.145,.12,0,0,0,c);o.ball(.018,.02,.018,0,-.155,0,c);o.rod(0,-.16,0,-(i-1)*.12,-1.05,0,.003,'#6b6660');const m=b.build();g.add(m);return m});g.traverse(m=>{m.castShadow=false});scene.add(g);return g}
function party(dt,t){if(t-partyAt>2||t<partyAt){partyAt=t;const on=new Set(folk.filter(p=>isBday(p)&&byId(p.home)).map(p=>p.id));for(const[id,g]of PARTY)if(!on.has(id)){scene.remove(g);drop(g);PARTY.delete(id)}for(const id of on)if(!PARTY.has(id))PARTY.set(id,partyMake())}
  for(const[id,g]of PARTY){const p=manOf(id),i=p&&byId(p.home);if(!i){g.visible=false;continue}g.visible=i.lv===1&&bas<.5||i.lv===2&&lift<.5&&bas<.5;const c=spin({x:-.44,z:.6},i.x,i.z,i.a),y=floorY(i.lv);g.cake.position.set(X(c.x),y+.757,Z(c.z));g.bal.forEach((m,k)=>{const q=spin({x:.55+(k-1)*.12,z:-.38},i.x,i.z,i.a);m.position.set(X(q.x)+Math.sin(t*.8+k*2)*.03,y+1.75+k%2*.16+Math.sin(t*1.1+k)*.025,Z(q.z));m.rotation.z=Math.sin(t*.7+k)*.06;m.rotation.y=i.a})}}
/* 간식: 쓰다듬던 사람이 작은 과자를 내밀면 받아먹음 */
let bite=null;
function treatOn(){const d=dog;d.treat=rnd()<.45?{t:0}:null}
function treats(dt){const d=dog;if(!bite){const b=new Batch(),o=at(b,0,0,0);o.pad(.05,.014,.026,0,-.007,0,'#d8a45f',0,0,.007);for(const q of[-1,1])o.ball(.013,.009,.016,q*.024,0,0,'#d8a45f');bite=b.build();bite.traverse(m=>{m.castShadow=false});scene.add(bite)}
  const T_=d.treat;bite.visible=false;if(!T_)return;if(!d.by){d.treat=null;return}T_.t+=dt;if(T_.t<1.9){const p=d.by,H=d.head.getWorldPosition(V()),r=-Math.cos(p.g.rotation.y)*(H.x-p.g.position.x)+Math.sin(p.g.rotation.y)*(H.z-p.g.position.z);p.arm[r>=0?0:1][3].getWorldPosition(bite.position);bite.position.lerp(d.head.localToWorld(V(0,.0,.15)),smooth(.9,1.8,T_.t));bite.visible=(p.petK||0)>.6}else if(T_.t<4){d.head.rotation.x+=Math.sin(T_.t*17)*.07;d.tongue.visible=T_.t%.7<.2;d.joy=Math.max(d.joy,.3)}else d.treat=null}
const treating=()=>dog.treat&&dog.treat.t<1.9;
