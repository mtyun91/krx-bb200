/* 새 사옥 — 계절과 생일: 봄 벚꽃, 가을 단풍, 겨울 숲 빛깔과 흩날리는 잎, 생일 케이크와 풍선, 강아지 간식 */
'use strict';
const dayNow=()=>{const d=new Date((SKY.ms||Date.now())+324e5);return[d.getUTCMonth()+1,d.getUTCDate()]};
/* 철마다 바깥 나무 그림이 바뀜(trees_spring·autumn·winter.webp, 받은 그림). 실내 화분의 나무는 그대로. 그림이 오기 전에는 물들인 빛깔로 보임 */
const SEASONS={4:'spring',10:'autumn',11:'autumn',12:'winter',1:'winter',2:'winter'},LEAFY={};
function dressWoods(m){const n=SEASONS[m],go=t=>{for(const w of WOODS)w.uniforms.map.value=t};if(!n){go(atlas);for(const k in LEAFY){LEAFY[k].t.dispose();delete LEAFY[k]}return}
  const put_=()=>{go(LEAFY[n].t);U.leafK.value=0;for(const k in LEAFY)if(k!==n){LEAFY[k].t.dispose();delete LEAFY[k]}};if(LEAFY[n]?.ok)return put_();const o=LEAFY[n]={ok:false};o.t=pic(load(`trees_${n}.webp`,()=>{o.ok=true;if(SEASONS[seasonOf]===n)put_()}))}
/* 달마다 나무 빛깔: [첫째 색, 둘째 색, 세기, 물드는 나무의 몫, 날리는 것의 색] */
const YEAR={3:['#f3cdd2','#dfe6b0',.5,.3,0],4:['#f4c4cd','#f9dde0',.86,.42,['#f6ccd4','#fbe4e7']],10:['#dfa04c','#cf7a45',.72,.6,['#d99a4a','#c9713f']],11:['#c98246','#a9583c',.84,.74,['#c98246','#a9583c','#d9a95c']],12:['#a7a585','#b3a88a',.36,.8,0],1:['#a7a585','#b3a88a',.44,.8,0],2:['#a7a585','#b3a88a',.4,.8,0]};
let seasonOf=0;const LEAF={g:null,L:[]};
function season(dt,t){const[m]=dayNow(),S=YEAR[m];if(m!==seasonOf){seasonOf=m;U.leafK.value=S?S[2]:0;U.leafN.value=S?S[3]:0;if(S){U.leafA.value.set(S[0]);U.leafB.value.set(S[1])}dressWoods(m);
    if(LEAF.g){scene.remove(LEAF.g);LEAF.g.geometry.dispose();LEAF.g=null}
    if(S?.[4]){const s=new THREE.Shape();s.moveTo(0,-.09);s.quadraticCurveTo(.075,-.02,0,.1);s.quadraticCurveTo(-.075,-.02,0,-.09);const n=130,g=LEAF.g=new THREE.InstancedMesh(new THREE.ShapeGeometry(s,5),new THREE.MeshLambertMaterial({side:THREE.DoubleSide}),n);g.frustumCulled=false;LEAF.L=[];for(let i=0;i<n;i++){LEAF.L.push({x:(rnd()-.5)*56,z:(rnd()-.5)*56,y:rnd()*11,s:rnd()*9,v:.45+rnd()*.5,lie:0});g.setColorAt(i,new THREE.Color(S[4][i%S[4].length]))}scene.add(g)}}
  if(!LEAF.g)return;LEAF.g.visible=bas<.4;if(!LEAF.g.visible)return;const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),wind_=.25+NOWSKY.gust*.5;
  LEAF.L.forEach((p,i)=>{if(p.lie>0){p.lie-=dt;if(p.lie<=0){p.y=9+rnd()*4;p.x=(rnd()-.5)*56;p.z=(rnd()-.5)*56}}else{p.y-=p.v*dt;p.x+=(wind_+Math.sin(t*1.3+p.s)*.7)*dt;p.z+=Math.cos(t*1.1+p.s*2)*.5*dt;const in_=Math.abs(p.x)<11.6&&Math.abs(p.z)<13.6,f=in_?8:.05;if(p.y<f){if(in_)p.y=-1;p.lie=in_?.01:14+rnd()*20;p.y=in_?-9:.05}}
    const c=p.lie>0;E.set(c?-1.5:t*1.7+p.s,p.s,c?0:Math.sin(t*1.9+p.s)*1.2);M.compose(V(p.x,p.y+Y0*0,p.z),Q.setFromEuler(E),V(1,1,1));LEAF.g.setMatrixAt(i,M)});LEAF.g.instanceMatrix.needsUpdate=true}
/* 생일: 정하지 않은 사람은 이름표에서 정해진 날 */
const bdayOf=id=>{const k=folk.findIndex(p=>p.id===id),b=people[k]?.bd;if(/^\d\d-\d\d$/.test(b||''))return b;const h=hashOf(id);return String(1+h%12).padStart(2,'0')+'-'+String(1+(h>>4)%28).padStart(2,'0')};
const isBday=p=>{const[m,d]=dayNow();return bdayOf(p.id)===String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0')};
const PARTY=new Map();let partyAt=-9;
/* 생일상: 책상 위 케이크와 카드, 책상 옆 풍선과 선물(party.webp) */
function partyMake(i,cake){const at_=(x,z)=>{const c=spin({x,z},i.x,i.z,i.a);return[X(c.x),Z(c.z)]},y=floorY(i.lv),g=new THREE.Group(),q=wood([[...at_(-.74,.62),.24,6,y+.75,.2],[...at_(.62,-.42),1.5,2,y+.06,.25],[...at_(.5,-.62),.46,3,y,.3]],{sheet:SHEET.party,still:1,cut:1,keep:1});q.name='leaves';g.add(q);if(cake){const c=cakeCard(SNUFF,...at_(-.44,.6),y+.75,.2);g.add(c)}scene.add(g);return g}
function party(dt,t){if(t-partyAt>2||t<partyAt){partyAt=t;const on=new Map(folk.filter(p=>isBday(p)&&byId(p.home)).map(p=>{const i=byId(p.home);/* 케이크는 축하를 받은 뒤부터 */const c=fed(p.id)||minuteNow()>1170;return[p.id,[i,[i.x,i.z,i.a,i.lv,c].join(),c]]}));for(const[id,g]of PARTY)if(on.get(id)?.[1]!==g.key){scene.remove(g);drop(g);PARTY.delete(id)}for(const[id,[i,key,c]]of on)if(!PARTY.has(id)){const g=partyMake(i,c);g.key=key;g.lv=i.lv;PARTY.set(id,g)}}
  for(const g of PARTY.values())g.visible=g.lv===1&&bas<.5||g.lv===2&&lift<.5&&bas<.5}
/* 간식: 쓰다듬던 사람이 작은 과자를 내밀면 받아먹음 */
let bite=null;
function treatOn(){const d=dog;d.treat=rnd()<.45?{t:0}:null}
function treats(dt){const d=dog;if(!bite){const b=new Batch(),o=at(b,0,0,0);o.pad(.05,.014,.026,0,-.007,0,'#d8a45f',0,0,.007);for(const q of[-1,1])o.ball(.013,.009,.016,q*.024,0,0,'#d8a45f');bite=b.build();bite.traverse(m=>{m.castShadow=false});scene.add(bite)}
  const T_=d.treat;bite.visible=false;if(!T_)return;if(!d.by){d.treat=null;return}T_.t+=dt;if(T_.t<1.9){const p=d.by,H=d.head.getWorldPosition(V()),r=-Math.cos(p.g.rotation.y)*(H.x-p.g.position.x)+Math.sin(p.g.rotation.y)*(H.z-p.g.position.z);p.arm[r>=0?0:1][3].getWorldPosition(bite.position);bite.position.lerp(d.head.localToWorld(V(0,.0,.15)),smooth(.9,1.8,T_.t));bite.visible=(p.petK||0)>.6}else if(T_.t<4){d.head.rotation.x+=Math.sin(T_.t*17)*.07;d.tongue.visible=T_.t%.7<.2;d.joy=Math.max(d.joy,.3)}else d.treat=null}
const treating=()=>dog.treat&&dog.treat.t<1.9;
