// 조경과 건축의 지금 모습 — tools/order_sheet.cjs 가 부름
// 여기에는 이름과 자리(평면도 미터)만 적음. 크기는 사옥이 그려 둔 상자에서 재므로 build.js · world.js 를 고치면 저절로 따라옴

/* world.js 를 내줄 때 붓(Batch)이 받은 상자를 적어 두게 함. 저장소의 파일은 그대로 */
const tap=src=>{const s=src.indexOf('class Batch{'),e=src.indexOf('\n}\n',s)+3;if(s<0||e<3)throw Error('world.js 에서 Batch 를 찾지 못함');return src.slice(0,e)+`{const{box,build}=Batch.prototype;Batch.prototype.box=function(w,h,d,x,y,z,c=WHITE,e=25,ry=0){(this.log??=[]).push({w,h,d,x,y,z,c,e,ry});box.call(this,w,h,d,x,y,z,c,e,ry)};Batch.prototype.build=function(f){const g=build.call(this,f);g.userData.log=this.log||[];return g}}\n`+src.slice(e)};

/* 아래 두 함수는 사옥 페이지 안에서 돎 */
/* 물건의 실제 크기(cm). 입체는 그려진 모양을 재고(T 의 너비와 깊이는 놓는 자리라 모양과 다름) 화분은 그림에서 빈 곳을 빼고 잼.
   그림 한 장으로 세운 작은 물건은 T 에 그림 틀 크기만 있으므로 order/real_cm.json 에 적은 실제 크기를 씀. 적지 않은 것은 0(모름) */
const sizes=REAL=>{const cm=v=>Math.round(v*100),
  /* 빈 곳을 뺀 그림의 자리 */ink=(im,x,y,w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(im,x,y,w,h,0,0,w,h);const d=g.getImageData(0,0,w,h).data;let a=w,b=h,e=0,f=0;for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(d[(j*w+i)*4+3]>40){if(i<a)a=i;if(i>e)e=i;if(j<b)b=j;if(j>f)f=j}return{c,x:a,y:b,w:e-a+1,h:f-b+1}},
  size=t=>{const d=T[t],r=REAL[t];if(r){if(r[0]!==d.n)throw Error(`tools/order/real_cm.json 의 ${t} 이름이 사옥과 다름: ${r[0]}, ${d.n}`);return{w:r[1],d:r[2],h:r[3]}}
    const m=bake([{t,x:11,z:13,a:0}]),b=new THREE.Box3();m.updateMatrixWorld(true);m.traverse(o=>{if(o.isMesh&&!/^(line|ink|leaves)$/.test(o.name)){o.geometry.computeBoundingBox();b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld))}});drop(m);
    const solid=!b.isEmpty(),s=solid?b.getSize(V()):V();let wide=0,top=s.y;for(const[k,i,h,y]of d.leaf||[]){if(!solid&&k!=='plants')return{w:0,d:0,h:0};const S=SHEET[k],im=S.map.image,w=im.width/S.nx,l=im.height/S.ny,a=ink(im,i%S.nx*w,(i/S.nx|0)*l,w,l);wide=Math.max(wide,a.w/l*h);top=Math.max(top,y+a.h/l*h)}
    return solid?{w:cm(s.x),d:cm(s.z),h:cm(top)}:{w:cm(Math.max(d.w,wide)),d:cm(Math.max(d.d,wide)),h:cm(top)}};
  window.order={ink,size}};
const inPage=async()=>{
  const{ink}=order,cm=v=>Math.round(v*100),out={land:[],build:[],more:[]},wait=f=>new Promise((ok,no)=>{const t=Date.now(),k=()=>f()?ok():Date.now()-t>90000?no(Error('그림이 오지 않음')):setTimeout(k,100);k()});
  /* ── 칸에 그리기 ── */
  const sheet=async(kind,name,cells,{cols=Math.min(4,Math.ceil(Math.sqrt(cells.length))),rows=Math.ceil(cells.length/cols),W=360,H=315,bg='#fff'}={})=>{
    const c=document.createElement('canvas');c.width=W*cols;c.height=H*rows;const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);const items=[];
    for(const[i,f]of cells.entries()){const o=await f(W,H);if(o.im)g.drawImage(o.im,i%cols*W,(i/cols|0)*H,W,H);const{im,...r}=o;items.push(r)}
    out[kind].push({name,cols,rows,cw:W,ch:H,items,img:c.toDataURL('image/jpeg',.86)})};
  /* 덩어리를 가운데로 옮기고 칸에 꼭 맞춰 찍음. turn 은 정면을 앞으로 돌리는 90도 수 */
  const snap=(o,W,H,{turn=0,az=38,el=28,pad=1.14}={})=>{
    const box=new THREE.Box3(),v=V();o.updateMatrixWorld(true);o.traverse(m=>{if(m.isMesh&&m.name!=='line'&&m.name!=='ink'&&m.name!=='leaves'){m.geometry.computeBoundingBox();box.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld))}});
    const c=box.getCenter(V()),s=box.getSize(V()),g=new THREE.Group();o.position.sub(V(c.x,box.min.y,c.z));g.add(o);g.rotation.y=turn*Math.PI/2;
    const[w,d]=turn%2?[s.z,s.x]:[s.x,s.z],e=el*Math.PI/180,p=Math.abs(Math.cos(az*Math.PI/180)),q=Math.abs(Math.sin(az*Math.PI/180)),R=w*p+d*q,U_=s.y*Math.cos(e)+(w*q+d*p)*Math.sin(e);
    const cv=document.createElement('canvas');cv.width=W*2;cv.height=H*2;cv.getContext('2d').drawImage(shoot(g,W,H,{cy:s.y/2,size:Math.max(U_*pad,R*pad*H/W),az,el}),0,0);drop(g);return{im:cv,w,d,h:s.y}};
  /* ── 사옥의 상자 ── */
  const B=(g,y)=>{if(!g?.userData.log)throw Error('건물 조각의 자리가 바뀜: tools/order_parts.cjs 를 build.js 에 맞출 것');return g.userData.log.map(q=>({...q,y:q.y+y}))},S=house.sides.map(s=>B(s.h,Y0)),low=floorY(0);
  const FROM={floor:B(house.g.children[0],0),first:B(house.g.children[1],0),walls:B(house.walls,Y0),two:B(house.g2.children[0],Y0+UP),two_:B(house.w2,Y0+UP),south:S[0],west:S[1],east:S[2],north:S[3],roof:B(house.roof,Y0+house.K.H),cellar:[...B(house.cellar.g.children[0],low),...house.cellar.sides.flatMap(s=>B(s.h,low))]};
  /* 상자를 네모 자리로 자름. at=[x1,z1,x2,z2,아래,위], 앞 넷은 평면도, 뒤 둘은 땅에서 잰 높이 */
  const cut=(from,[x1,z1,x2,z2,y1=-9,y2=99],keep=()=>true)=>{let long=0,high=0;const L=[];for(const k of from.split(' '))for(const q of FROM[k]){if(!keep(q))continue;const a=Math.max(q.x-q.w/2,X(x1)),b=Math.min(q.x+q.w/2,X(x2)),c=Math.max(q.z-q.d/2,Z(z1)),d=Math.min(q.z+q.d/2,Z(z2)),e=Math.max(q.y,y1),f=Math.min(q.y+q.h,y2);if(b-a<.001||d-c<.001||f-e<.0005)continue;if(q.ry){if(q.x>X(x1)&&q.x<X(x2)&&q.z>Z(z1)&&q.z<Z(z2))L.push(q);continue}
      const n=Math.max(q.w,q.d);if(n-Math.max(b-a,d-c)>.02&&q.h>.02)long=Math.max(long,n);if(q.h-(f-e)>.02)high=Math.max(high,q.h);L.push({...q,w:b-a,h:f-e,d:d-c,x:(a+b)/2,y:e,z:(c+d)/2})}
    if(!L.length)throw Error('빈 자리: '+from);return{L,long,high}};
  const mass=L=>{const b=new Batch();for(const q of L)b.box(q.w,q.h,q.d,q.x,q.y,q.z,q.c,q.e,q.ry);return b.build()};
  /* 건물 조각 한 칸. o: turn 돌리기, keep 고르기, lv·t 함께 놓인 물건 */
  const part=(n,en,use,from,at,o={})=>async(W,H)=>{const{L,long,high}=cut(from,at,o.keep),g=new THREE.Group();g.add(mass(L));if(o.t){const M=bake(items.filter(i=>i.lv===o.lv&&o.t.split(' ').includes(i.t)&&i.x>at[0]&&i.x<at[2]&&i.z>at[1]&&i.z<at[3]));M.position.y=floorY(o.lv);g.add(M)}if(o.door){const R=new THREE.Group(),z=gates.length;gate(R,GATES[G(o.door)]);gates.splice(z);R.position.y=low;g.add(R)}const r=snap(g,W,H,o);return{n,en,w:cm(r.w),d:cm(r.d),h:cm(r.h),use,...(o.run?{long:cm(long)}:o.tall?{long:cm(high)}:{}),im:r.im}};
  /* 문. k 0 닫힘, 1 다 열림 */
  /* away: 안쪽으로 밀어 연 모습 */const door=(n,en,use,ids,k,{turn=0,az,away}={})=>async(W,H)=>{const size=g=>{const b=new THREE.Box3();g.updateMatrixWorld(true);g.traverse(m=>{if(m.isMesh&&m.name!=='line'){m.geometry.computeBoundingBox();b.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld))}});return b.getSize(V())},R=new THREE.Group(),z=gates.length;for(const i of ids)gate(R,GATES[i]);const mine=gates.splice(z),s=size(R);for(const g of mine)if(g.slide)g.h.position[g.turn?'z':'x']=g.x0+k*g.slide;else g.h.rotation.y=g.r0+(away?g.d:g.s)*k*1.5;const r=snap(R,W,H,{turn,az});return{n,en,w:cm(turn%2?s.z:s.x),d:cm(turn%2?s.x:s.z),h:cm(s.y),use,im:r.im}};

  /* ── 건축 ── */
  const G=k=>GATES.findIndex(g=>k==='main'?!g[5]:k==='book'?g[6]===2:k==='room'?g[6]===3:k==='wc'?g[6]===1:g[5]===2&&g[6]===4&&!g[7]),glass=q=>q.c==='glass',thick=q=>q.h>.02,one=q=>q.x<X(18.3);
  const main=GATES.map((g,i)=>g[5]?-1:i).filter(i=>i>=0);
  await sheet('build','건물에 붙은 것',[
    door('정문','double glass entrance door with a thin aluminium frame, half open','밀고 들어오는 문',main,.55,{az:10,away:1}),
    door('방 유리문','single sliding glass room door with a thin aluminium frame, hanging from a top rail, half open','옆으로 밀어 여는 문',[G('glass')],.55),
    door('화장실 흰 문','plain white restroom door with a small lever handle, half open','레버를 눌러 여는 문',[G('wc')],.55),
    door('책장 문','light oak bookshelf full of books that is a hidden door, half open','밀면 열리는 책장',[G('book')],.55),
    part('계단 열 칸','straight flight of ten white steps','딛고 오르는 자리','first',[14,1.6,15.34,4.5,.3,2.1]),
    part('유리벽','frameless glass wall panel between thin aluminium rails','기대거나 두드리는 자리','two',[16,6.1,19.3,6.4,3.77,8],{keep:thick,run:1}),
    part('발코니 난간','low glass balcony railing with a white top rail','손으로 짚는 자리','two',[4,7.9,7,8.12,3.78,5],{run:1}),
    part('화장실 칸','white restroom stall with a door that swings in','들어가는 자리','walls',[17.06,.3,18.29,2.4,.3,2.4],{keep:one,az:-38}),
  ],{cols:4});
  await sheet('build','문, 닫힌 것과 열린 것',[
    ['정문','double glass entrance door with a thin aluminium frame',main],['방 유리문','single glass room door with a thin aluminium frame and a vertical bar handle',[G('glass')]],['화장실 흰 문','plain white restroom door with a small lever handle',[G('wc')]],['책장 문','light oak bookshelf full of books that is a hidden door',[G('book')]],['객실 나무 문','light oak guest room door, upper part cut away so we can look inside',[G('room')]],
  ].flatMap(([n,en,ids])=>[door(n+' 닫힘',en+', closed','닫힌 모습',ids,0),door(n+' 열림','the same door fully open','다 열린 모습',ids,1)]).concat([0,1].map(k=>async(W,H)=>{
    /* 화장실 칸 문은 사옥에서 늘 반쯤 열려 있음. 닫힌 모습은 같은 치수로 문짝만 돌려 놓음 */const{L}=cut('walls',[17.06,1.9,18.29,2.4,.3,2.4],q=>one(q)&&(q.ry||Math.abs(q.w-.2)<.01&&q.d<.05)),q=L.map(b=>b.ry&&!k?{...b,ry:0,w:b.d,d:b.w,x:(L[0].x+L[1].x)/2,z:L[0].z}:b),r=snap(mass(q),W,H,{az:-38});return{n:'화장실 칸 문 '+(k?'열림':'닫힘'),en:k?'the same stall door half open':'white restroom stall door between two narrow fixed panels, closed',w:cm(r.w),d:cm(L[0].d),h:cm(r.h),use:k?'반쯤 열린 모습':'닫힌 모습',im:r.im}})),{cols:4});
  await sheet('build','바깥벽과 지붕',[
    part('정면 통유리와 모서리 기둥','front facade: corner pillar in white plaster and floor to roof glass with one slim white mullion','밖이 비쳐 보임','south',[-.2,25.5,5.6,26.1],{run:1}),
    part('정문 위 유리','tall glass above the entrance between two slim white mullions','밖이 비쳐 보임','south',[9.815,25.5,12.185,26.1,2.8]),
    part('옆면 통유리 한 칸','side facade: one bay of floor to roof glass between two slim white mullions','밖이 비쳐 보임','west',[-.2,10.4,1,15.6],{turn:1,run:1}),
    part('옆면 흰 벽과 높은 창','side facade: white plaster wall, one narrow full height window, then a lower white wall with glass above it','밖이 비쳐 보임','east',[21,3.2,22.2,10.5],{turn:3}),
    part('뒷면 흰 벽과 통유리','rear facade: white plaster walls on both sides of floor to roof glass','밖이 비쳐 보임','north',[3.2,-.2,10.9,.6],{turn:2}),
    part('창틀 토막','short piece of the glass wall showing how the slim white mullion holds the glass','유리를 잡는 자리','south',[4.85,25.5,5.6,26.1,1,1.8],{tall:1}),
    part('지붕 모서리와 처마','corner of the flat white roof slab projecting over the top of the glass wall','눈과 비가 쌓이는 자리','roof south east',[18.6,23.4,22.8,26.8,6.4,9],{run:1}),
    part('앞 데크와 디딤단','pale stone front deck with one low white step','딛고 오르는 자리','floor',[7,25.95,15,29.3,0,.31],{keep:q=>q.z>13,run:1}),
  ],{cols:4});
  await sheet('build','안쪽 벽과 유리벽',[
    part('안벽','plain white interior wall','등을 기대거나 선반을 다는 자리','walls',[13.7,6.4,14,8.8,.3,3.4],{turn:1,run:1}),
    part('벽 모서리','corner where two white interior walls meet','등을 기대는 자리','walls',[13.7,8.6,15.6,10.3,.3,3.4],{turn:0}),
    part('2층 높은 벽','tall plain white interior wall of the upper floor','그림이나 화면을 거는 자리','two_',[13.7,.5,14,2.9,3.77,7.5],{turn:1,run:1}),
    part('얇은 벽','thin white partition wall of the upper floor','등을 기대는 자리','two_',[19.3,.5,19.5,2.9,3.77,7.5],{turn:1,keep:q=>q.d>1,run:1}),
    part('대표실 유리벽','glass wall with slim aluminium rails and posts and an open doorway','안이 비쳐 보임','two',[13.75,6.1,18.1,6.286,3.77,7.5],{keep:thick,run:1}),
    part('유리벽 모서리','corner of the glass wall with a slim aluminium post','안이 비쳐 보임','two',[13.75,6.15,14.95,8.3,3.77,7.5],{keep:q=>thick(q)&&q.w<13}),
    part('회의실 유리벽','glass wall with slim aluminium rails and posts and an open doorway','안이 비쳐 보임','two',[9.4,3.8,9.6,8.05,3.77,7.5],{turn:1,keep:q=>thick(q)&&q.w<.2,run:1}),
    part('대표실 바깥쪽 유리','floor to ceiling glass with two slim white mullions','밖이 비쳐 보임','two_',[13.9,10,17.861,10.25,3.77,7.5],{run:1}),
    part('2층 바닥판 앞턱(보)','edge of the upper floor: thick white slab like a wide beam, topped with pale planks','위를 걷고 아래에서 올려다봄','two',[10,6.2,13,8.16,3.2,3.775],{keep:q=>!glass(q)&&Math.abs(q.h-.06)>.001,run:1}),
    part('지하 벽','plain warm white basement wall','등을 기대거나 액자를 거는 자리','cellar',[2.6,4.5,5,5,-3,.2],{keep:q=>q.d>.2,run:1}),
    part('안이 보이게 낮춘 벽','low wall cut at chest height so we can look into the rooms','안을 들여다보는 자리','cellar',[5.6,13.1,8,13.4,-3,-1],{keep:thick,run:1}),
    part('1층 바닥 토막','piece of the ground floor: large pale slabs with very thin joints','딛고 걷는 자리','floor',[4.6,11.6,8,15,.006,.32],{run:1}),
  ],{cols:4});
  await sheet('build','계단과 난간',[
    part('1층에서 2층 계단','complete white staircase: ten steps up, a landing, ten steps back up, with thin glass railings','딛고 오르는 자리','first',[13.9,.3,16.9,4.5,.3,3.8]),
    part('아래 열 칸','lower flight of ten white steps, the first six solid to the floor','딛고 오르는 자리','first',[14,1.6,15.34,4.5,.3,2.1]),
    part('계단참','white landing slab between the two flights','돌아서는 자리','first',[13.9,.3,16.9,1.56,1.7,2.05],{keep:q=>q.w>2}),
    part('위 열 칸','upper flight of ten thin floating white steps','딛고 오르는 자리','first',[15.47,1.52,16.8,4.6,1.95,3.8],{turn:2,keep:q=>q.w<2&&!glass(q)}),
    part('계단 유리 난간','clear glass balustrade running beside the steps','손으로 짚는 자리','first',[15.3,1.5,15.5,4.5,1.95,3.1],{keep:glass,turn:1}),
    part('계단 아래 유리판','clear glass panel beside the lower steps','손으로 짚는 자리','first',[15.3,1.5,15.5,4.5,.3,1.35],{keep:glass,turn:1}),
    part('2층 계단가 난간','L shaped clear glass balustrade around the stair opening with one slim steel post','손으로 짚는 자리','two',[13.95,.35,15.5,4.7,3.77,4.8],{keep:thick}),
    part('발코니 난간','low glass balcony railing with a white top rail','손으로 짚는 자리','two',[4,7.9,7,8.12,3.78,5],{run:1}),
    part('지하 계단','complete warm white staircase down to the basement: two flights, a landing and a glass railing','딛고 내려가는 자리','cellar',[13.98,.31,16.8,4.5,-2.99,.32],{keep:q=>q.w<2.9&&!(q.h>2.5)}),
  ],{cols:3});
  await sheet('build','화장실',[
    part('칸막이','thin white partition between two stalls','칸 사이를 막음','walls',[18.2,.3,18.3,1.96,.3,2.4],{turn:1,keep:q=>q.d>1}),
    part('화장실 칸','white stall with a partition, a door and a toilet with a tank','앉는 자리','walls',[17.06,.3,18.29,2.4,.3,2.4],{lv:1,t:'wc',keep:one,az:-38}),
    part('입구 가림벽','thin white screen wall that hides the room from the door','안을 가림','walls',[18.5,3.5,18.7,4.61,.3,2.4],{turn:1,keep:q=>q.w<.1}),
    part('소변기와 칸막이','two urinals with low white dividers on a white wall','서는 자리','walls east',[21,7.35,22.1,9.35,.3,3.3],{lv:1,t:'urinal',turn:1}),
    part('세면대 벽','white wall with two wash basins','손 씻는 자리','walls',[18.75,3.85,20.8,4.75,.3,3.4],{lv:1,t:'basin',turn:2}),
    part('타일 바닥','floor of pale square tiles with thin joints','딛고 걷는 자리','first',[17.03,2.1,19.43,4.5,.29,.33]),
  ],{cols:3});
  const k0=1.9,k1=k0+3.7;
  await sheet('build','지하와 객실',[
    part('벽난로 벽','warm white basement wall with a fireplace and two framed prints','손을 쬐는 자리','cellar',[7.7,4.5,11.7,5.6,-3,.2],{lv:0,t:'fire',keep:thick}),
    part('나무 살 벽','warm white wall covered with slim vertical light oak battens with even gaps','등을 기대는 자리','cellar',[1.95,4.55,5.25,5,-3,.2],{keep:q=>q.h>1}),
    part('책장 문이 있는 벽','warm white wall with a light oak bookshelf door set into it','밀면 열리는 책장','cellar',[13.4,4.55,16.4,4.95,-3,.2],{keep:q=>q.h>.6,door:'book'}),
    part('객실 한 칸','one guest room seen from above: low walls, a small bathroom with a tiled floor, an oak plank bedroom floor and a warm light line on the wall','자고 씻는 방','cellar',[k0-.05,14.85,k1+.1,20.7,-3.1,-1.6],{keep:q=>q.h<2.5,door:'room'}),
    part('객실 욕실 벽','low L shaped walls around the small bathroom with a pale tiled floor','씻는 자리','cellar',[k0+1.28,14.85,k1+.05,17.04,-3.02,-1.6],{keep:q=>q.h<2.5}),
    part('벽 간접등','low wall with one thin warm light line','밤에 켜짐','cellar',[k1-.1,17.6,k1+.1,19.6,-3,-1.6],{turn:1,keep:q=>q.h>.01&&q.h<2&&q.w<1,run:1}),
    part('큰 액자','large framed print in a dark wood frame: two plain rectangles with clean straight edges, a sage one in front of a sand one','벽에 거는 그림','cellar',[10.5,4.9,11.4,5,-2,-.4]),
    part('작은 액자','framed print in a dark wood frame: two plain rectangles with clean straight edges, an ochre one in front of a dusty teal one','벽에 거는 그림','cellar',[8,4.9,8.7,5,-2,-.4]),
    part('복도 바닥 띠','pale stone runner in the oak floor of the corridor','딛고 걷는 자리','cellar',[7.4,13.36,9.9,14.88,-3.05,-2.98]),
    part('자쿠지 방 바닥','floor of large grey beige stone tiles','맨발로 걷는 자리','cellar',[2.4,8.2,4.9,10.3,-3.05,-2.98]),
    part('지하 마루','oak plank floor','딛고 걷는 자리','cellar',[7.4,8.2,9.9,10.3,-3.05,-2.98]),
    part('객실 바닥','light oak plank floor of the guest room','맨발로 걷는 자리','cellar',[2,17.1,4.5,19.2,-3.05,-2.98]),
  ],{cols:4});
  /* 직원의 집. 좌표는 방의 왼쪽 뒤가 0,0 */
  {const h=new Homey(folk.find(p=>homeNo(p.id)===0)||folk[0]),q=h.g.children[0].userData.log;if(!q)throw Error('집의 조각을 찾지 못함: home.js');FROM.home=q.map(b=>({...b,x:b.x+X(0)-X(11-HW/2),z:b.z+Z(0)-Z(13-HD/2),y:b.y-Y0}));const[a,e,y]=HOMES[homeNo(h.id)].win,cloth=b=>Math.abs(b.h-2.33)<.01,rod=b=>b.h<.03&&b.y>2.4&&b.w>1,frame=FROM.home.find(b=>Math.abs(b.w-.03)<.001&&b.h>.5);
    await sheet('build','집의 창과 벽',[
      part('창과 커튼','window in a painted wall with a white frame, a wooden rod and linen curtains at both sides','커튼을 여닫는 자리','home',[a-.6,-.13,Math.min(HW,e+.6),.12,0,2.78],{keep:b=>b.h>.01}),
      part('창틀','white window frame with slim bars','밖이 비쳐 보임','home',[a-.03,-.13,e+.03,.02,y,2.38],{keep:b=>b.c==='#fbfaf5'}),
      part('커튼 한쪽','one side of a plain linen curtain with soft folds','손으로 잡아 여닫음','home',[a-.6,.01,a+.35,.12,0,2.5],{keep:b=>cloth(b)||rod(b)}),
      part('천장 몰딩 토막','piece of painted wall with a simple white crown moulding on top','벽과 천장이 만나는 자리','home',[a+.1,-.14,a+1,.02,2.4,2.78],{keep:b=>!cloth(b)&&!rod(b),run:1}),
      part('걸레받이 토막','piece of painted wall with a low white skirting board and oak floor','벽과 바닥이 만나는 자리','home',[a+.1,-.12,a+1,.35,-.02,.4],{keep:b=>!cloth(b),run:1}),
      part('벽 액자','small framed print in a light oak frame','벽에 거는 그림','home',[HW-.06,frame.z+13-.3,HW+.01,frame.z+13+.3,1.3,2.2],{turn:1,keep:b=>b.w<.04}),
    ],{cols:3})}
  /* 바닥과 벽에 지금 깔린 것: 바탕색, 줄 색, 줄 사이 */
  out.floors=[['two','2층 마루','pale oiled oak planks',[2,1,12,7.5]],['floor','1층 바닥','large pale stone slabs',[2,2,13,24]],['cellar','지하 마루','warm oak planks',[6,5.5,16,12.5]],['cellar','객실 바닥','light oak planks',[2,17.1,5.5,20.6]],['cellar','자쿠지 방 바닥','grey beige stone tiles',[2,5,5.2,12.9]],['first','화장실 타일','pale square tiles',[17.1,.4,21.6,4.5]],['home','집 마루','honey oak planks',[.3,.3,5,4.4]]].map(([k,n,en,at])=>{const all=cut(k,at).L.filter(q=>q.c!=='glass'),L=all.filter(q=>q.h<.01&&Math.min(q.w,q.d)<.03),run=L.filter(q=>q.w>q.d),up=L.filter(q=>q.d>q.w),gap=(l,a)=>{const v=[...new Set(l.map(q=>+q[a].toFixed(3)))].sort((m,o)=>m-o),d=v.slice(1).map((p,i)=>p-v[i]).filter(p=>p>.05).sort((m,o)=>m-o);return d.length?cm(d[d.length>>1]):0},base=all.filter(q=>q.w>1&&q.d>1).sort((p,q)=>q.y+q.h-p.y-p.h)[0];return{n,en,c:base.c,line:L[0].c,dz:gap(run,'z'),dx:gap(up,'x')}});

  /* ── 조경 ── 그림판에서 온 것은 칸을 오리고, 키는 실제로 심은 나무에서 잼 */
  const pics={summer:atlas.image};for(const n of['spring','autumn','winter']){const im=pics[n]=new Image();im.src=`trees_${n}.webp`;await wait(()=>im.complete&&im.naturalWidth)}
  const views=new Image();views.src='views.webp';await wait(()=>views.complete&&views.naturalWidth);
  const tall={};for(const m of land.children){const a=m.geometry?.attributes?.ia,b=m.geometry?.attributes?.ib;if(a&&b)for(let i=0;i<a.count;i++)(tall[b.getX(i)+b.getY(i)*4]??=[]).push(a.getW(i))}for(const i of items)for(const[s,k,h]of T[i.t].leaf||[])if(s==='trees'&&!tall[k])(tall[k]=[]).push(h);
  const mid=l=>{const s=[...l].sort((a,b)=>a-b);return s[s.length>>1]};
  const cell=(im,k,n,en,use,fit)=>async(W,H)=>{const w=im.width/4,h=im.height/4,r=ink(im,k%4*w,(k>>2)*h,w,h),m=mid(tall[k]),s=Math.min(W*.9/w,H*.94/h)*2,c=document.createElement('canvas');c.width=W*2;c.height=H*2;const g=c.getContext('2d');g.imageSmoothingQuality='high';if(fit){const z=Math.min(W*.82/r.w,H*.82/r.h)*2;g.drawImage(r.c,r.x,r.y,r.w,r.h,W-r.w*z/2,H*1.9-r.h*z,r.w*z,r.h*z)}else g.drawImage(r.c,W-w*s/2,H*2*.97-h*s,w*s,h*s);const q=v=>Math.round(v*m*10)*10,x=q(r.w/h);return{n,en,w:x,d:0,h:q(r.h/h),use,im:c}};
  const TREE=[[0,'여러 줄기 나무','slender multi-stem broadleaf tree with a light layered crown'],[1,'외줄기 층진 나무','single-stem broadleaf tree with leaves in flat airy layers'],[2,'둥근 수관 나무','single-stem broadleaf tree with a loose natural oval crown'],[3,'두 줄기 회녹색 나무','two-stem broadleaf tree in soft grey green'],[4,'키 큰 연두 나무','tall slim broadleaf tree in light green'],[5,'두 줄기 짙은 나무','two-stem broadleaf tree in deeper green'],[6,'올리브빛 나무','two-stem broadleaf tree in olive green'],[7,'네 줄기 연두 나무','four-stem broadleaf tree in light green'],[12,'두 줄기 청록 나무','two-stem broadleaf tree in blue green'],[13,'성긴 회녹색 나무','single-stem broadleaf tree with a sparse grey green crown']],LOW=[[8,'회양목 셋','three clipped boxwood shrubs side by side'],[9,'회양목 하나','one loosely clipped boxwood shrub'],[14,'낮은 떨기나무','three low natural shrubs in blue green'],[11,'잎 넓은 풀','clump of broad leaved plants like hosta'],[15,'풀 포기','tuft of fine ornamental grass'],[10,'바위','one large and one small natural granite rock']];
  const N={cols:4,W:360,H:384};for(const[k,n]of[['summer','여름'],['spring','봄'],['autumn','가을'],['winter','겨울']])await sheet('land',`나무 10그루, ${n}`,TREE.map(([i,a,b])=>cell(pics[k],i,a,b,'')),N);
  /* 생울타리 토막, 판석, 화단 */
  const hedgeM=land.children.find(o=>o.material?.customProgramCacheKey?.()==='hedge').material,hedge=(i,n,long)=>async(W,H)=>{const[,,w,d,h]=HEDGE[i],l=2.4,g=new THREE.BoxGeometry(l,h,Math.min(w,d)),u=g.attributes.uv,N_=g.attributes.normal,p=g.attributes.position;for(let j=0;j<u.count;j++)u.setXY(j,(Math.abs(N_.getX(j))>.5?p.getZ(j):p.getX(j))/1.5,(Math.abs(N_.getY(j))>.5?p.getZ(j):p.getY(j))/1.5);const o=new THREE.Group(),m=new THREE.Mesh(g,hedgeM);m.position.y=h/2;const e=stroke(new THREE.EdgesGeometry(g).attributes.position.array,LINEM);e.position.y=h/2;o.add(m,e);const r=snap(o,W,H);return{n,en:'section of a low clipped hedge with small visible leaves, straight cut ends so sections join',w:cm(l),d:cm(Math.min(w,d)),h:cm(h),use:'',long:cm(Math.max(w,d)),im:r.im}};
  const path=land.children.map(o=>o.userData.log).filter(Boolean).pop();if(!path)throw Error('디딤 판석을 찾지 못함: world.js');const stones=[...new Map(path.map(q=>[q.w+'x'+q.d,q])).values()],stone=(q,n)=>async(W,H)=>{const r=snap(mass([q]),W,H);return{n,en:'large flat stepping slab of pale natural stone, softly worn edges',w:cm(q.w),d:cm(q.d),h:cm(q.h),use:'딛고 걷는 자리',im:r.im}};
  await sheet('land','낮은 나무 · 풀 · 돌, 여름',[...LOW.map(([i,a,b])=>cell(atlas.image,i,a,b,'',1)),hedge(0,'낮은 생울타리'),hedge(2,'높은 생울타리'),stone(stones[0],'앞마당 디딤 판석'),stone(stones[1],'길 디딤 판석')],{cols:4});
  /* 하늘에 있는 것: 구름, 눈, 비, 날리는 잎 */
  const crop=(im,x,y,w,h,n,en,use,size)=>async(W,H)=>{const r=ink(im,x,y,w,h),s=Math.min(W*.8/r.w,H*.72/r.h)*2,c=document.createElement('canvas');c.width=W*2;c.height=H*2;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(r.c,r.x,r.y,r.w,r.h,W-r.w*s/2,H-r.h*s/2,r.w*s,r.h*s);const z=typeof size==='function'?size(r):size;return{n,en,w:z[0],d:0,h:z[1],use,im:c}};
  const sky=CLOUDS[0].material.map.image,cw=mid(CLOUDS.map(m=>m.userData.w)),cloud=i=>crop(sky,i*512,0,512,256,`구름 ${i+1}`,'calm low cloud with a flat base','천천히 흘러감',r=>[cm(cw*r.w/512),cm(cw*r.h/512)].map(v=>Math.round(v/10)*10));
  const leafy=(c,n,en,use,w,h)=>async(W,H)=>{const v=document.createElement('canvas');v.width=W*2;v.height=H*2;const g=v.getContext('2d'),s=H*1.2/.19;g.translate(W,H*1.02);g.rotate(.5);g.fillStyle=c;g.beginPath();g.moveTo(0,.09*s);g.quadraticCurveTo(.075*s,.02*s,0,-.1*s);g.quadraticCurveTo(-.075*s,.02*s,0,.09*s);g.fill();return{n,en,w,d:0,h,use,im:v}},fallen=[YEAR[4][4],[...new Set([...YEAR[10][4],...YEAR[11][4]])]];
  const rain=async(W,H)=>{const v=document.createElement('canvas');v.width=W*2;v.height=H*2;const g=v.getContext('2d');g.translate(W,H);g.rotate(.08);const f=g.createLinearGradient(0,-H*.72,0,H*.72);f.addColorStop(0,'rgba(237,247,252,0)');f.addColorStop(.3,'rgba(237,247,252,.95)');f.addColorStop(.7,'rgba(237,247,252,.95)');f.addColorStop(1,'rgba(237,247,252,0)');g.fillStyle=f;g.fillRect(-7,-H*.72,14,H*1.44);return{n:'빗줄기',en:'one thin falling streak of rain',w:1,d:0,h:80,use:'비 오는 날',im:v}};
  await sheet('land','구름 · 눈 · 비 · 날리는 잎',[cloud(0),cloud(1),crop(DROP.image,0,0,128,128,'눈송이 큰 것','soft round snowflake clump','눈 오는 날',[3,3]),crop(DROP.image,128,0,128,128,'눈송이 작은 것','small soft round snowflake','눈 오는 날',[2,2]),crop(DROP.image,256,0,128,128,'여섯 갈래 눈송이','delicate six branched snow crystal','눈 오는 날',[3,3]),rain,crop(DROP.image,384,0,128,128,'물 튀김','thin oval ring where a raindrop hits the ground','비 오는 날 바닥',[12,6]),
    ...fallen[0].map((c,i)=>leafy(c,`꽃잎 ${i+1}`,`single cherry blossom petal, colour ${c}`,'4월에 날림',2,2)),...fallen[1].map((c,i)=>leafy(c,`낙엽 ${i+1}`,`single fallen broadleaf leaf, colour ${c}`,'10월과 11월에 날림',7,10))],{cols:4,bg:'#c3cfc0'});
  /* 집 창밖 */
  await sheet('land','집 창밖 풍경',[['바다','quiet east coast sea with a low horizon'],['산과 언덕','soft layered green hills with a few houses'],['도시','low rise city with trees between the buildings and a distant mountain'],['숲','deep broadleaf forest in morning light']].map(([n,en],i)=>async(W,H)=>{const w=views.width/2,h=views.height/2,c=document.createElement('canvas');c.width=W*2;c.height=H*2;c.getContext('2d').drawImage(views,i%2*w,(i>>1)*h,w,h,W*.06,H*.06,W*1.88,H*1.88);return{n,en,w:cm(Math.max(...HOMES.map(o=>o.win[1]-o.win[0]))),d:0,h:cm(Math.max(...HOMES.map(o=>2.38-o.win[2]))),use:'직원 집의 창',im:c}}),{cols:2,W:480,H:320});
  /* 땅에 깔린 것: 위에서 곧게 내려다본 모습 */
  {const G_=land.children.find(o=>o.material?.map&&o.geometry.type==='CircleGeometry').material,s={uniforms:{},vertexShader:'',fragmentShader:''};G_.onBeforeCompile(s);const near=s.uniforms.near.value.image,far=G_.map.image,top=(im,span,x,z,w,n,en)=>async(W,H)=>{const k=im.width/span,l=w*H/W,c=document.createElement('canvas');c.width=W*2;c.height=H*2;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,(x+span/2)*k,(z+span/2)*k,w*k,l*k,W*.04,H*.04,W*1.92,H*1.92);return{n,en,w:cm(w),d:cm(l),h:0,use:'위에서 본 모습',im:c}},[a,b]=BEDS[0],leaf=hedgeM.map.image,flatOf=(c,n,en,w,d)=>async(W,H)=>{const v=document.createElement('canvas');v.width=W*2;v.height=H*2;const g=v.getContext('2d');g.fillStyle=c;g.fillRect(W*.04,H*.04,W*1.92,H*1.92);return{n,en,w,d,h:0,use:'위에서 본 모습',im:v}};
    await sheet('land','땅에 까는 것',[top(near,72,-20,2,4,'잔디','lawn'),top(near,72,-35.4,-33,5,'숲 바닥','forest floor'),top(near,72,a-.5,b-.5,2.6,'화단 자갈과 낮은 풀','bed with a band of pale gravel around low ground cover'),async(W,H)=>{const c=document.createElement('canvas');c.width=W*2;c.height=H*2;const g=c.getContext('2d'),k=W*1.92/1.5;g.beginPath();g.rect(W*.04,H*.04,W*1.92,H*1.92);g.clip();g.drawImage(leaf,W*.04,H*.04,k*1.5,k*1.5);return{n:'생울타리 잎',en:'small hedge leaves',w:150,d:cm(1.5*H/W),h:0,use:'겉에 두름',im:c}},flatOf(stones[0].c,'판석','pale stepping stone',200,175),flatOf(FROM.floor.find(q=>q.z>14&&q.w>20).c,'앞 데크','pale front deck',200,175)],{cols:3})}

  /* ── 물건의 다른 모습 ── 지금 모습을 붙이고 바뀐 모습을 부탁함 */
  const thing=(t,n,en,now)=>async(W,H)=>{const d=T[t];if(!d)throw Error('없는 물건: '+t);const m=bake([{t,x:11,z:13,a:0}]),R=Math.hypot(d.w,d.d),s=Math.max((R*.5+d.h*.88)*1.14,R*H/W*1.14,.2),c=document.createElement('canvas');c.width=W*2;c.height=H*2;c.getContext('2d').drawImage(shoot(m,W,H,{cy:d.h/2,size:s}),0,0);drop(m);return{id:t,n:`${d.n}, ${n}`,en,...order.size(t),...now,use:n,im:c}};
  await sheet('more','물건의 다른 모습',[['fridge','문 열림','refrigerator (its two doors are missing in image 1, draw them): upper door swung open, lower door closed, a few bottles, fruit and small boxes on lit shelves'],['usm2','서랍 열림','cabinet with one drawer pulled out, neat hanging files inside'],['night','서랍 열림','bedside table with its drawer pulled out, empty'],['board','문 열림','low cabinet with one door open, folded linen inside'],['th13','커피 내리는 중','espresso machine pouring a thin stream of coffee into a small white cup'],['th10','판 도는 중','turntable with a black record on it and the tone arm down'],['basin','물 나옴','wash basin with a thin stream of water from the tap'],['shower','물 나옴','shower with soft falling water and light steam behind the glass'],['wc','뚜껑 올림','toilet with its lid raised and its seat down'],['spa','거품','warm pool with gentle bubbles and light steam'],['fire','큰 불','fireplace with a full calm fire'],['bowl','작은 불','outdoor fire bowl with small flames and glowing wood'],['single','이불 젖힘','single bed with the blanket folded back, pillow slightly pressed'],['parasol','접힘','the same garden parasol folded and tied',{w:48,d:48,h:250}],['paper','켜짐','paper floor lamp switched on, the whole shade glowing softly'],['rack','문 열림','server cabinet with its door open and tidy cables']].map(a=>thing(...a)),{cols:4});
  /* 손에 드는 것 */
  {const p=new Person(people[0]),hold=(k,n,en,use)=>async(W,H)=>{let g;if(k==='mug'){g=p.cup.clone();g.visible=true}else{p.take(k);g=p.pm.clone()}g.position.set(0,0,0);g.rotation.set(0,0,0);const r=snap(g,W,H);return{n,en,w:Math.max(1,cm(r.w)),d:Math.max(1,cm(r.d)),h:Math.max(1,cm(r.h)),use,im:r.im}};
    await sheet('more','손에 드는 것',[hold('paper','종이 한 장','one sheet of A4 paper with a few faint lines','들고 다니며 건넴'),hold('book','책','open hardcover book, the lines on its pages plain strokes','두 손으로 들고 읽음'),hold('phone','휴대폰','slim smartphone, its pale screen showing only a few plain lines','들고 봄'),hold('mug','커피잔','small white cup without a handle, filled with coffee','들고 마심'),hold('bread','작은 빵','small bread roll','집어서 먹음'),hold('bottle','물병','small reusable water bottle','꺼내 마심'),hold('can','물뿌리개','small watering can with a long spout','화분에 물 줌')],{cols:4,rows:4})}
  return out;
};
module.exports={tap,sizes,parts:async(p,save)=>{const r=await p.evaluate(inPage),all={};for(const kind of['land','build','more']){all[kind]=r[kind].map(({img,...s},i)=>{s.file=`${kind}-${String(i+1).padStart(2,'0')}.jpg`;save(s.file,Buffer.from(img.split(',')[1],'base64'));return s})}return{...all,floors:r.floors}}};
