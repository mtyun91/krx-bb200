/* 새 사옥 3/7 — 건물 뼈대, 계단, 문 */
'use strict';
/* 안벽. 위에서 볼 때는 낮아져 안이 보임 */
let wallLv=0;const wx=(b,x1,x2,pz,h,t=.15,c=WHITE)=>{b.box(x2-x1,h,t,X((x1+x2)/2),0,Z(pz),c);wallLv&&solids[wallLv].push([x1,pz-t/2,x2,pz+t/2]);if(wallLv&&t>.11){const lv=wallLv,r=()=>lv===2?house.w2:house.walls;for(const s of[-1,1])wallF[lv].push([(x1+x2)/2,pz+s*t/2,s>0?0:Math.PI,x2-x1,h,r])}},wz=(b,px,z1,z2,h,t=.15,c=WHITE)=>{b.box(t,h,z2-z1,X(px),0,Z((z1+z2)/2),c);wallLv&&solids[wallLv].push([px-t/2,z1,px+t/2,z2]);if(wallLv&&t>.11){const lv=wallLv,r=()=>lv===2?house.w2:house.walls;for(const s of[-1,1])wallF[lv].push([px+s*t/2,(z1+z2)/2,s*Math.PI/2,z2-z1,h,r])}};
const leaf=(b,px,pz,w,a,h=2.1)=>{b.box(.045,h,w,X(px)+Math.sin(a)*w/2,0,Z(pz)+Math.cos(a)*w/2,'#e2ddd2',25,a)};
const stall=(b,px,z0,z1,h=2)=>wz(b,px,Math.min(z0,z1),Math.max(z0,z1),h,.04,'#f0f2f1'), sdoor=(b,px,pz,s)=>{b.box(.2,2,.04,X(px+.14),0,Z(pz),'#f0f2f1');b.box(.2,2,.04,X(px+1.02),0,Z(pz),'#f0f2f1');b.box(.03,1.85,.6,X(px+.3)+.16,.1,Z(pz)+s*.24,'#e2ddd2',25,s*.6)};
const tiles=(b,x1,z1,x2,z2,y)=>{b.box(x2-x1,.015,z2-z1,X((x1+x2)/2),y,Z((z1+z2)/2),'#eef3f2',0);for(let q=x1+.6;q<x2;q+=.6)b.box(.015,.004,z2-z1,X(q),y+.015,Z((z1+z2)/2),'#d5dddb',0);for(let q=z1+.6;q<z2;q+=.6)b.box(x2-x1,.004,.015,X((x1+x2)/2),y+.015,Z(q),'#d5dddb',0)};
function first(){
  const b=new Batch(),y=Y0;
  tiles(b,17.03,.3,21.7,4.6,y);tiles(b,17.03,6.3,21.7,10.1,y);
  /* 계단: 열 칸씩 꺾어 오름. 내려가는 계단 위로는 얇게 비워 머리가 닿지 않음 */ for(let i=0;i<10;i++){const h=.17*(i+1),t=i<6?h:.34;b.box(1.28,t,.28,X(14.69),y+h-t,Z(4.31-i*.28),WHITE)}b.box(2.8,.22,1.2,X(15.4),y+1.48,Z(.95),WHITE);for(let i=0;i<10;i++)b.box(1.28,.17,.3,X(16.11),y+1.7+.17*i,Z(1.69+i*.28),WHITE);b.box(.1,1.0,2.8,X(15.4),y+1.7,Z(2.95),'glass');b.box(.04,1,2.7,X(15.42),y,Z(3.05),'glass');
  const w=new Batch(),A=3;wallLv=1;
  wz(w,13.85,.3,4.62,A,.2);wz(w,13.85,6.2,10.15,A,.2);wx(w,13.75,21.75,10.15,A,.2);wz(w,16.95,.3,4.62,A,.2);wz(w,16.95,6.2,10.1,A,.15);
  wx(w,16.95,17.35,4.65,A);wx(w,18.35,21.75,4.65,A);wx(w,13.85,14.5,6.25,A);wx(w,15.4,17.35,6.25,A);wx(w,18.35,21.75,6.25,A);
  for(let i=1;i<4;i++)stall(w,17.1+i*1.15,.3,1.95);for(let i=0;i<4;i++)sdoor(w,17.05+i*1.15,1.95,1);for(let i=0;i<2;i++){stall(w,18.25+i*1.15,8.4,10.05);sdoor(w,17.08+i*1.15,8.4,-1)}wz(w,18.6,3.6,4.6,2,.06);wz(w,18.7,6.3,7.3,2,.06);for(let i=0;i<2;i++)w.box(.45,1.3,.03,X(21.4),0,Z(8.15+i*.8),'#e9efee');
  wallLv=0;return[b,w];
}
function second(fade){ // 바닥이 y=0 인 자리
  const b=new Batch(),y=0,D='#eee6d9';
  const slab=(x1,z1,x2,z2,c=WHITE)=>{b.box(x2-x1,.45,z2-z1,X((x1+x2)/2),-.47,Z((z1+z2)/2),WHITE);b.box(x2-x1,.02,z2-z1,X((x1+x2)/2),-.02,Z((z1+z2)/2),c,0)};
  slab(.3,.3,13.85,8.1,D);slab(13.85,4.55,21.7,10.2,D);slab(16.9,.3,21.7,4.55,D);
  for(let q=.6;q<8.1;q+=.3)b.box(13.4,.004,.012,X(7.07),.001,Z(q),'#d8cdbb',0);for(let q=6.4;q<10.1;q+=.3)b.box(7.7,.004,.012,X(17.8),.001,Z(q),'#d8cdbb',0);b.box(7.8,.012,1.55,X(17.8),0,Z(5.45),'#eceeec',0);
  /* 난간 */ b.box(13.5,1.0,.03,X(7.05),.02,Z(8.03),'glass',0);b.box(13.5,.05,.07,X(7.05),1.02,Z(8.03),WHITE);b.box(.05,1.0,4.2,X(14.02),0,Z(2.5),'glass');b.box(.06,1,.06,X(15.4),0,Z(4.6),'#cfd4d1');b.box(1.3,1,.04,X(14.7),0,Z(4.6),'glass');
  tiles(b,17.03,.3,21.7,4.6,.001);
  const w=new Batch(),A=3.66;wallLv=2;
  wz(w,13.85,.3,4.62,A,.2);wz(w,16.95,.3,4.62,A,.2);wz(w,19.4,.3,4.6,A,.12);
  wx(w,16.95,17.3,4.65,A);wx(w,18.15,19.65,4.65,A);wx(w,20.5,21.75,4.65,A);
  /* 대표실은 유리벽: 잘리지 않게 바닥 쪽에 둠 */ {const G=A-.06,al='#dfe4e1';for(const[x1,x2]of[[13.85,14.97],[15.98,21.7]]){b.box(x2-x1,G,.03,X((x1+x2)/2),0,Z(6.25),'glass',0);solids[2].push([x1,6.2,x2,6.3])}b.box(1.01,G-2.21,.03,X(15.475),2.21,Z(6.25),'glass',0);b.box(.03,G,3.9,X(13.85),0,Z(8.2),'glass',0);solids[2].push([13.8,6.2,13.9,10.15]);
    for(const y of[0,G]){for(const[x1,x2]of y?[[13.82,21.7]]:[[13.82,14.97],[15.98,21.7]])b.box(x2-x1,.06,.07,X((x1+x2)/2),y,Z(6.25),al);b.box(.07,.06,3.9,X(13.85),y,Z(8.2),al)}
    for(const x of[17.9,19.8])b.box(.04,G,.05,X(x),0,Z(6.25),al);b.box(.06,G,.06,X(13.85),0,Z(6.25),al);b.box(.04,G,.04,X(13.85),0,Z(8.2),al)}
  /* 회의실과 비서실 사이도 같은 유리벽. 문은 계단에서 오는 길 쪽 */ {const G=A-.06,al='#dfe4e1',x=9.5;for(const[z1,z2]of[[.3,5.82],[6.88,8]]){b.box(.03,G,z2-z1,X(x),0,Z((z1+z2)/2),'glass',0);solids[2].push([x-.05,z1,x+.05,z2]);b.box(.07,.06,z2-z1,X(x),0,Z((z1+z2)/2),al)}b.box(.03,G-2.21,1.06,X(x),2.21,Z(6.35),'glass',0);b.box(.07,.06,7.7,X(x),G,Z(4.15),al);for(const z of[2.14,3.98,8])b.box(.05,G,.04,X(x),0,Z(z),al)}
  stall(w,18.2,.3,1.95);sdoor(w,17.05,1.95,1);sdoor(w,18.2,1.95,1);sdoor(w,19.42,1.95,1);stall(w,20.6,.3,1.95);
  w.box(7.7,A,.04,X(17.8),0,Z(10.12),'glass',0);for(let i=0;i<3;i++)w.box(.06,A,.09,X(14+i*3.83),0,Z(10.12),MUL);
  wallLv=0;return[b.build(fade),w.build(fade)];
}
/* 지하: 계단을 한 층 더 내려가 책장 문을 밀면 나오는 방. 바닥이 y=0 인 자리 */
function below(){
  const b=new Batch(),W='#efe9de',D='#cfb392',H0=2.92,part=(f)=>{const q=new Batch();f(q);return q.build()},wall=(q,x1,z1,x2,z2)=>q.box(x2-x1,H0,z2-z1,X((x1+x2)/2),0,Z((z1+z2)/2),W);
  b.box(11.6,.3,8.6,X(11.25),-.3,Z(9.05),D);for(let q=5.2;q<13.2;q+=.28)b.box(11.3,.004,.012,X(11.25),.001,Z(q),'#b3946f',0);b.box(3.2,.3,4.6,X(15.4),-.3,Z(2.4),'#e4ded1');
  for(let i=0;i<10;i++)b.box(1.28,.18,.29,X(14.69),1.65-.165*(i+1)-.18,Z(1.69+i*.28),'#f1ece2');for(let i=0;i<10;i++)b.box(1.28,.18,.29,X(16.11),3.3-.165*(i+1)-.18,Z(4.31-i*.28),'#f1ece2');b.box(2.8,.2,1.25,X(15.4),1.45,Z(.93),'#f1ece2');b.box(.05,.9,2.7,X(15.4),1.6,Z(3.05),'glass');
  /* 복도와 객실. 칸막이는 위를 잘라 안이 보이게 */
  b.box(15.6,.3,7.9,X(9.4),-.3,Z(16.9),'#e3d2b8');b.box(15,.006,1.52,X(9.4),0,Z(14.13),'#d8d5cb',0);wallLv=0;
  const low=(x1,z1,x2,z2,h=1.25)=>{b.box(x2-x1,h,z2-z1,X((x1+x2)/2),0,Z((z1+z2)/2),'#f1ede4');solids[0].push([x1,z1,x2,z2])};low(5.3,4.9,5.45,13.2);low(1.9,13.05,2.9,13.2);low(4.1,13.05,5.45,13.2);b.box(3.5,.3,8.5,X(3.6),-.3,Z(9.05),'#d9d6cc');for(let q=5.3;q<13;q+=.62)b.box(3.4,.004,.014,X(3.6),.001,Z(q),'#bdb9ae',0);for(let q=2.4;q<5.3;q+=.62)b.box(.014,.004,8,X(q),.001,Z(9),'#bdb9ae',0);low(5.6,13.2,9.2,13.32);low(10.8,13.2,16.9,13.32);
  for(let k=0;k<4;k++){const x0=1.9+k*3.75,x1=x0+3.7;if(k<3)low(x1,15,x1+.05+.05,20.7);low(x0,14.9,x0+.12,15);low(x0+1.13,14.9,x1,15);low(x0+1.32,15,x0+1.4,15.85);low(x0+1.32,16.7,x0+1.4,17);low(x0+1.4,16.92,x1,17);b.box(2.3,.006,1.92,X(x0+2.55),0,Z(15.96),'#dfe3e0',0);for(let q=17.2;q<20.7;q+=.3)b.box(3.68,.004,.01,X(x0+1.85),.001,Z(q),'#c9b595',0)
    b.box(.012,.02,3.6,X(x1-.012),1.0,Z(18.8),'@#ffe2b0',0)}
  wallLv=0;solids[0].push([1.6,4.6,14.05,4.9],[15.4,4.6,17.2,4.9],/* 두 계단 사이 유리 */[15.35,1.65,15.45,4.45]);
  const g=new THREE.Group();g.add(b.build());const sides=[[V(0,0,1),q=>wall(q,1.6,20.7,17.2,21)],[V(-1,0,0),q=>{wall(q,1.6,4.6,1.9,20.7);}],[V(1,0,0),q=>{wall(q,16.9,4.9,17.2,20.7);wall(q,17,.1,17.2,4.6)}],[V(0,0,-1),q=>{wall(q,1.6,4.6,14.05,4.9);for(let x=2.1;x<5.2;x+=.16)q.box(.06,H0-.5,.03,X(x),.2,Z(4.92),'#c6a377',0);wall(q,15.4,4.6,17.2,4.9);q.box(1.35,H0-2.2,.3,X(14.725),2.2,Z(4.75),W);
    for(const[x,w,h,c1,c2]of[[10.95,.62,.8,'#8fa693','#d9b98d'],[8.35,.5,.66,'#c9a274','#7f9a94']]){const y=1.5;q.box(w,h,.04,X(x),y,Z(4.93),'#5d5148');q.box(w-.08,h-.08,.02,X(x),y+.04,Z(4.955),'#f6f1e4',0);q.box(w*.5,h*.34,.01,X(x)-.05,y+.16,Z(4.972),c1,0);q.box(w*.3,h*.42,.01,X(x)+.1,y+h*.4,Z(4.972),c2,0)}}],[V(0,0,-1),q=>{wall(q,13.75,.1,17,.3);wall(q,13.75,.3,13.95,4.6)}]].map(([n,f])=>{const h=part(f);g.add(h);return{h,n,k:1}});
  g.position.y=floorY(0);return{g,sides};
}
/* 겉벽 네 면. n 은 바깥쪽. 보는 쪽은 땅으로 내려감 */
const MUL='#e9ecea',bar=(b,x,z,y=0,h=H)=>b.box(.07,h,.1,x,y,z,MUL);
function south(b){
  for(const s of[-1,1]){b.box(9.25,H,.05,s*5.775,0,12.85,'glass',0);bar(b,s*5.775,12.85);b.box(.7,H,.4,s*10.75,0,12.8,WHITE)}
  b.box(2.3,H-2.5,.05,0,2.5,12.85,'glass',0);for(const s of[-1,1])bar(b,s*1.15,12.85,2.5,H-2.5);
}
function west(b){b.box(.05,H,24.4,-10.85,0,0,'glass',0);for(let i=1;i<5;i++)bar(b,-10.85,-12.2+i*4.88);for(const s of[-1,1])b.box(.4,H,.7,-10.8,0,s*12.65,WHITE)}
function east(b){
  const g=(z1,z2,y,h)=>b.box(.05,h,z2-z1,10.85,y,(z1+z2)/2,'glass',0),c=(z1,z2,y=0,h=H)=>b.box(.32,h,z2-z1,10.84,y,(z1+z2)/2,WHITE);
  c(-13,-8.4);g(-8.4,-6.8,0,H);c(-6.8,-2.7,0,3.47);g(-6.8,-2.7,3.47,H-3.47);g(-2.7,12.3,0,H);for(const z of[-2.7,2.3,7.3])bar(b,10.85,z);b.box(.4,H,.7,10.8,0,12.65,WHITE);
}
function north(b){const c=(x1,x2)=>b.box(x2-x1,H,.32,(x1+x2)/2,0,-12.84,WHITE);c(-11,-6.4);c(-1.6,11);b.box(4.8,H,.05,-4,0,-12.86,'glass',0)}
/* 문: 유리문이 기본, 화장실은 벽과 같은 흰 문. 지나갈 사람 반대쪽으로 열림. d 는 닫힌 문이 뻗는 쪽 */
let gates=[];
const GATES=[[17.35,4.65,1,1,1,1,1],[17.35,6.25,1,1,-1,1,1],[14.5,6.25,.9,1,-1,1,4],[17.3,4.65,.85,1,1,2,1],[19.65,4.65,.85,1,1,2,1],[15,6.25,.95,1,-1,2,4],[9.5,5.88,.94,1,1,2,4,1],[9.87,25.85,1.12,1,1,0],[12.13,25.85,1.12,-1,1,0],[14.1,4.75,1.24,1,1,3,2],...[0,1,2,3].map(k=>[2.05+k*3.75,14.95,.95,1,1,3,3])];
/* 끝의 turn 은 벽이 세로로 선 문(회의실). 회의실 · 서버실 · 대표실은 옆으로 미는 유리문 */function gate(root,[px,pz,w,d,o,lv,kind,turn],fade){
  const book=kind===2,room_=kind===3,/* 옆으로 미는 유리문 */side_=kind===4,wc=kind===1||room_,b=new Batch(),y=lv===2||book||room_?0:Y0,AL='#dfe4e1',HT=room_?1.36:lv?2.15:2.42,q=d*w/2,k=new Batch();
  if(book){b.box(w-.03,HT-.02,.05,q,.01,0,'#b08d63');for(const e of[-1,1]){for(const x of[.03,w-.06])b.box(.04,HT-.02,.13,d*x,.01,e*.09,'#c6a377');for(let j=0;j<6;j++){b.box(w-.06,.03,.13,q,.05+j*.4,e*.09,'#d9b98d');if(j<5)for(let i=0;i<13;i++)if((i*7+j*3+(e>0?1:0))%9)b.box(.045+(i%3)*.012,.25+((i*5+j)%4)*.025,.1,.13+i*.08,.08+j*.4,e*.09,['#9a5f45','#e6dcc6','#6f7f52','#5f7f7a','#d9a95c','#c9b89f'][(i+j*2)%6],0,0,0)}}}
  else if(wc)b.box(w-.03,HT-.02,.05,q,.01,0,room_?'#cfae82':WHITE);
  else{for(const x of[.035,w-.045])b.box(.05,HT-.02,.05,d*x,.01,0,AL);for(const e of[.01,HT-.06])b.box(w-.03,.05,.05,q,e,0,AL);b.box(w-.12,HT-.1,.02,q,.06,0,'glass',0)}
  const hx=side_?.13:d*(w-(wc?.12:.13));if(wc){k.box(.13,.026,.03,-d*.05,-.013,.055,'#8d9693');k.box(.13,.026,.03,-d*.05,-.013,-.055,'#8d9693');k.box(.03,.03,.12,0,-.015,0,'#8d9693',0)}else if(side_)k.box(.04,.3,.012,0,-.15,-.018,'#8d9693');if(!wc&&!book)for(const s of side_?[1]:[-1,1]){k.box(.028,.8,.028,0,-.4,s*.075,'#8d9693');for(const e of[-.32,.3])k.box(.022,.022,.06,0,e,s*.045,'#8d9693',0)}
  const h=new THREE.Group(),kn=k.build(fade);kn.position.set(hx,1.05,0);h.add(b.build(fade),kn);h.traverse(m=>m.castShadow=false);h.position.set(X(px)-(side_&&turn?.11:0),y,Z(pz)+(side_&&!turn?.11:0));if(turn)h.rotation.y=-Math.PI/2;root.add(h);
  const f=new Batch(),t=book?.32:wc?.24:.12,c=book?'#c6a377':room_?'#e9e2d4':wc?WHITE:AL;const fb=(a,l,h_,e)=>turn?f.box(t,h_,l,X(px),e,Z(pz+a),c):f.box(l,h_,t,X(px+a),e,Z(pz),c);fb(-d*.03,.06,HT+.06,y);if(lv)fb(d*(w+.03),.06,HT+.06,y);if(!room_)fb(q,w+(lv?.12:.03),.06,y+HT);if(side_)turn?f.box(.07,.06,w*2+.06,X(px-.115),y+HT-.01,Z(pz+w),AL):f.box(w*2+.06,.06,.07,X(px+w),y+HT-.01,Z(pz+.115),AL);
  root.add(f.build(fade));gates.push({h,kn:wc?kn:null,turn:!!turn,r0:turn?-Math.PI/2:0,x:X(turn?px:px+q),z:Z(turn?pz+q:pz),w,y:lv===2?Y0+UP:book||room_?floorY(0):Y0,lv:book||room_?0:lv===2?2:1,hx,d,s:d*o,k:0,v:0,main:!lv,hold:0,t:book?.15:.025,ht:HT-.02,/* 좁은 복도로 난 문은 늘 방 안쪽으로만 열림. 현관은 미는 쪽으로 */slide:side_?w-.05:0,x0:turn?Z(pz):X(px),one:!lv||turn||side_?0:book||room_?-1:d*o,side:!lv||turn||side_?0:-d*(book||room_?-1:d*o)});
}
const across=(g,x,z)=>g.turn?[z-g.z,g.x-x]:[x-g.x,z-g.z],/* 남은 길이 이 문을 지나가는지(3m 안) */through=(p,g)=>{if(p.mode!=='walk'||!p.path)return false;let[x,z]=across(g,p.g.position.x,p.g.position.z),l=0;for(let i=p.i;i<p.path.length&&l<3.2;i++){const[u,v]=across(g,X(p.path[i][0]),Z(p.path[i][1]));if(z<0!==v<0&&Math.abs(x-(u-x)*z/(v-z))<g.w/2+.2)return true;l+=Math.hypot(u-x,v-z);x=u;z=v}return false},
  passes=(p,g)=>{const a=p.g.position,[dx,dz]=across(g,a.x,a.z);if(p.mode!=='walk'||!p.path||Math.abs(a.y-g.y)>1||Math.hypot(dx,dz)>(g.one?2.9:1.9))return false;/* 닫히는 문짝이 닿지 않는 곳까지 간 뒤에 놓음 */return g.k>.25&&Math.abs(dz)<(g.slide?.95:g.w+.46)&&Math.abs(dx)<g.w/2+(Math.abs(dz)>.9?.6:.25)||through(p,g)},
  /* 문짝(경첩에서 뻗은 판)에서 가장 가까운 곳: [떨어진 거리, 바깥 방향 x, z] */leafTo=(g,x,z,r=g.h.rotation.y)=>{const c=g.d*Math.cos(r),s=-g.d*Math.sin(r),u=x-g.h.position.x,v=z-g.h.position.z,t=Math.max(0,Math.min(g.w,u*c+v*s)),a=u-c*t,b=v-s*t,l=Math.hypot(a,b)||1e-6;return[l-g.t,a/l,b/l]};
/* 문 앞에서: 내 쪽으로 열리는 문은 다 열릴 때까지, 마주 나오는 사람이 있으면 나올 때까지 문짝이 닿지 않는 곳에서 기다림(0). 비면 지나감(1) */
function doorWait(p,dt){const a=p.g.position;let m=1,most=7;for(const g of gates){if(!g.who||Math.abs(a.y-g.y)>1)continue;const mine=across(g,a.x,a.z)[1],/* 지하 책장 문은 계단 위에서, 두 줄로 비켜설 수 있는 곳에서 기다림 */stair=g.t>.1&&mine<0,e=g.slide?Math.abs(mine)-.8:stair?-mine-1.5:Math.hypot(a.x-g.h.position.x,a.z-g.h.position.z)-g.w-.36;if(e>1.2||!through(p,g))continue;const r=g.r0+g.s*1.5,to=g.slide?0:across(g,g.h.position.x+g.d*g.w*Math.cos(r),g.h.position.z-g.d*g.w*Math.sin(r))[1],q=across(g,g.who.g.position.x,g.who.g.position.z)[1];const b=g.who.a??g.who.g.rotation.y,yield_=e>-.12&&g.who!==p&&(g.turn?-Math.sin(b):Math.cos(b))*mine>.2&&(q*mine<0||Math.abs(q)<(stair?.1-mine:to*mine>0?g.w+.3:.6));if(stair)most=15;if(yield_||to*mine>0&&g.k<.9)m=Math.min(m,Math.max(0,Math.min(1,e/.5)));/* 나오는 사람에게 길을 내주려고 문 옆으로 비켜섬 */if(yield_&&e<.7){/* 문짝이 내 쪽으로 열려 있으면 경첩 반대쪽으로 */const u=across(g,a.x,a.z)[0],s=p.as_??=to*mine>0?g.d:u<0?-1:1,left=.66-u*s;if(left>0){const n=Math.min(left,dt*.5)*s,x=a.x+(g.turn?0:n),z=a.z+(g.turn?n:0);if(room(g.lv,x+11,z+13)>=RAD-.035)p.ws=[x-a.x,z-a.z];else if(left>.3)p.as_=-s}}else if(e>1)p.as_=null}
  p.dw=m<.3?(p.dw||0)+dt:Math.max(0,(p.dw||0)-dt*.5);if(p.dw>most){p.dw=0;p.dx_=4}if(p.dx_>0){p.dx_-=dt;return 1}if(m<.3)p.far=0;return m}
/* 벽에 어깨가 닿지 않게: 몸 가운데가 벽에서 .24 m 안으로 더 들어가려 하면 벽을 따라 미끄러짐 */
function offWall(lv,x0,z0,x,z){for(const[a,b,c,d]of solids[lv]){const n=(x,z)=>{const u=x-Math.max(a,Math.min(c,x)),v=z-Math.max(b,Math.min(d,z));return[Math.hypot(u,v),u,v]},[l,u,v]=n(x+11,z+13);if(l>=.24||l<1e-4)continue;const l0=n(x0+11,z0+13)[0],to=Math.min(.24,Math.max(l0,l)+.004);if(to>l){x+=u/l*(to-l);z+=v/l*(to-l)}}return[x,z]}
/* 문짝에 몸이 묻히지 않게 겉을 따라 비켜 감 */
function offDoor(p,x,z,dt){const y=p.g.position.y;for(const g of gates){if(Math.abs(y-g.y)>1||Math.hypot(x-g.h.position.x,z-g.h.position.z)>g.w+.4)continue;const[a,nx,nz]=leafTo(g,x,z);if(a>=.22)continue;const q=Math.min(.22-a,dt*1.5),x1=x+nx*q,z1=z+nz*q,L_=p.lvNow?.()??g.lv,st=x+11>13.9&&x+11<17&&z+13<4.6,r1=st?1:room(L_,x1+11,z1+13);if(r1>=.24||r1>=room(L_,x+11,z+13)-1e-4){x=x1;z=z1}/* 열린 문짝이 앞을 막으면 끝을 돌아서 감 */if(g.k>.4&&Math.abs(nx*Math.cos(g.h.rotation.y)-nz*Math.sin(g.h.rotation.y))<.5&&(p.lf=(p.lf||0)+dt)>.45&&p.path){p.lf=-2;const r=g.h.rotation.y,w=g.w+.42,X_=g.h.position.x+g.d*Math.cos(r)*w+nx*.12+11,Z_=g.h.position.z-g.d*Math.sin(r)*w+nz*.12+13;if(room(p.lvNow?.()??g.lv,X_,Z_)>=.24)p.path.splice(p.i,0,[X_,Z_])}}if(p.lf<0)p.lf=Math.min(0,p.lf+dt*.5);return[x,z]}
function swing(dt){dt=Math.min(dt,.1);for(const g of gates){/* 먼저 온 사람이 다 지나갈 때까지 그 사람의 문 */let who=g.who&&passes(g.who,g)?g.who:null;if(!who){let d=9;for(const p of folk)if(passes(p,g)){const e=Math.hypot(p.g.position.x-g.x,p.g.position.z-g.z);if(e<d){d=e;who=p}}if(!who&&dog.g&&passes(dog,g))who=dog}g.who=who;g.hold=Math.max(0,g.hold-dt);const on=who||g.hold>0||g.main&&tw&&VIEWS[view].open&&tw.b.open>tw.a.open;if(who&&g.k<.02)g.s=g.one||g.d*(across(g,who.g.position.x,who.g.position.z)[1]>0?1:-1);const k0=g.k;
  /* 손잡이를 누르고, 밀려 열리고, 천천히 닫힘 */
  const w=on?6.4:3.2;for(let n=0;n<4;n++){const e=dt/4;g.v+=(((on?1:0)-g.k)*w*w-2*w*(on?.86:1)*g.v)*e;g.k+=g.v*e}if(!on&&g.k<.001&&Math.abs(g.v)<.01){g.k=0;g.v=0}
  /* 문짝이 사람에 닿으면 멈추고, 여는 사람이 있으면 앞에 선 사람이 물러남 */const r_=g.r0+g.s*g.k*1.5;if(g.slide){if(!on&&folk.some(o=>{if(o.away||Math.abs(o.g.position.y-g.y)>1)return false;const[u,v]=across(g,o.g.position.x,o.g.position.z);return Math.abs(v)<.4&&Math.abs(u)<g.w/2+.2})){g.k=k0;g.v=0}g.h.position[g.turn?'z':'x']=g.x0+Math.min(1,g.k)*g.slide;continue}if(Math.abs(r_-g.h.rotation.y)>1e-5)for(const o of[...folk,dog]){if(!o.g||o.away||Math.abs(o.g.position.y-g.y)>1)continue;const p=o.g.position;if(Math.hypot(p.x-g.h.position.x,p.z-g.h.position.z)>g.w+.4)continue;const[a,nx,nz]=leafTo(g,p.x,p.z,r_);if(a>.23||a>=leafTo(g,p.x,p.z)[0]-1e-4)continue;g.k=k0;g.v=0;if(on&&o===dog&&!o.bed){const q=[o.at[0]+nx*dt*.8,o.at[1]+nz*dt*.8];if(room(o.lv,...q)>.12)o.at=q}else if(on&&!(o.sitK>0)){const x=p.x+nx*dt*.7,z=p.z+nz*dt*.7;if(room(g.lv,x+11,z+13)>=RAD-.035){p.x=x;p.z=z}}break}
  g.h.rotation.y=g.r0+g.s*g.k*1.5;if(g.kn)g.kn.rotation.z=g.d*.6*(on?Math.max(0,1-g.k*2.2):0)}}
function knock(e){let b=null,bd=1e9;for(const g of gates){if(!g.main&&!VIEWS[view].open||VIEWS[view].lv!=null&&VIEWS[view].lv!==g.lv||VIEWS[view].lv==null&&!g.lv)continue;const P=y=>{const v=V(g.x,g.y+y,g.z).project(camera);return[(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]},[x1,y1]=P(0),[x2,y2]=P(2.2),t=THREE.MathUtils.clamp((e.clientY-y1)/((y2-y1)||1),0,1),r=Math.max(16,Math.abs(y2-y1)*.28),d=Math.hypot(e.clientX-x1-(x2-x1)*t,e.clientY-y1-(y2-y1)*t);if(d<r&&d<bd){b=g;bd=d}}if(!b)return;for(const g of b.main?gates.filter(g=>g.main):[b])g.hold=g.hold>0?0:4}
function slab(b){b.box(23.4,.6,27.4,0,0,0)}
let house=null,open=0,lift=0,bas=0,kind=0;
function raise(){
  const g=new THREE.Group(),b=new Batch(),fade=[],fade2=[];
  /* 바닥. 내려가는 계단 자리는 뚫림 */ for(const[x1,z1,x2,z2]of[[0,0,13.9,26],[16.95,0,22,26],[13.9,0,16.95,.3],[13.9,4.45,16.95,26],[13.9,2.6,15.45,4.45]])b.box(x2-x1,Y0+.1,z2-z1,X((x1+x2)/2),-.1,Z((z1+z2)/2),'#f3f2ee',0);b.box(22.01,.01,26.01,0,-.1,0,'#f3f2ee');
  b.box(22,Y0+.1,2.6,0,-.1,14.3,'#f3f2ee');b.box(6,.2,.6,0,-.08,15.9,WHITE);
  for(let q=-8;q<11;q+=3)b.box(.02,.006,25.4,q,Y0,0,'#d9dad5',0);for(let q=-10;q<13;q+=3)b.box(21.4,.006,.02,0,Y0,q,'#d9dad5',0);
  g.add(b.build()); const[f1,w1]=first(); g.add(f1.build()); const walls=w1.build();walls.position.y=Y0;g.add(walls);
  const g2=new THREE.Group(),[s2,w2]=second(fade2);g2.add(s2,w2);g.add(g2);const under=below();scene.add(under.g);gates=[];for(const a of GATES)gate(a[5]===2?g2:a[6]>=2?under.g:g,a,a[5]===2?fade2:null);
  const sides=[[south,V(0,0,1)],[west,V(-1,0,0)],[east,V(1,0,0)],[north,V(0,0,-1)]].map(([f,n])=>{const q=new Batch();f(q);const h=q.build();h.position.y=Y0;g.add(h);return{h,n,k:1}});
  const q=new Batch();slab(q);const roof=q.build(fade);g.add(roof);
  const deep=new THREE.Group();scene.add(deep);house={g,roof,fade,fade2,sides,walls,g2,w2,cellar:under,under:deep,K:{y0:Y0,H}};scene.add(g);/* 겉벽 안쪽과 지하 벽 */{const S=k=>()=>house.sides[k].h,B=k=>()=>house.cellar.sides[k].h,P=Math.PI/2;for(const[x1,x2]of[[.36,4.6],[9.4,21.68]]){wallF[1].push([(x1+x2)/2,.32,0,x2-x1,3,S(3)]);wallF[2].push([(x1+x2)/2,.32,0,x2-x1,H-.02,S(3),UP+.02])}wallF[1].push([21.68,2.46,-P,4.28,3,S(2)],[21.68,8.25,-P,4.1,3,S(2)]);wallF[2].push([21.68,2.46,-P,4.28,H-.02,S(2),UP+.02]);
    wallF[0].push([9.4,20.7,Math.PI,15,2.9,B(0)],[1.9,12.65,P,16.1,2.9,B(1)],[16.9,12.8,-P,15.8,2.9,B(2)],[7.98,4.9,0,12.15,2.9,B(3)],[16.15,4.9,0,1.5,2.9,B(3)])}loadItems();for(const l of LVS)furnish(l);lay();crowd();renderer.shadowMap.needsUpdate=true;
}

