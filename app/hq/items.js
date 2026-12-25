/* 새 사옥 2/7 — 물건 목록과 처음 배치, 길 찾기 */
'use strict';
/* 가구: 자리를 옮기고 돌릴 수 있는 틀(at) 안에서 조각을 놓는다 */
const CHROME='#c3caca',BLACK='#aab3b0',ECRU='#ece8de',CORK='#c9a274',SLAB='#f2f2ef';
function at(b,x,y,z,ry=0){
  const M=new THREE.Matrix4().makeRotationY(ry).setPosition(x,y,z),mul=m=>M.clone().multiply(m),E=(rx=0,rz=0,a=0)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,a,rz)),one=V(1,1,1);
  return{b,/* 뺐다 꽂을 수 있는 책 한 권 */tome(w,h,d,x,y,z,c){const n=b.p.length;this.box(w,h,d,x,y,z,c,0,0,0);(b.tomes??=[]).push({n,m:b.p.length,w,h,d,c})},
    box(w,h,d,x,y,z,c=WHITE,rx=0,rz=0,e=25){b.add(new THREE.BoxGeometry(w,h,d),mul(new THREE.Matrix4().compose(V(x,y+h/2,z),E(rx,rz),one)),c,e)},
    pad(w,h,d,x,y,z,c=ECRU,rx=0,rz=0,k=.08){b.add(new THREE.RoundedBoxGeometry(w,h,d,2,Math.min(k,w/2.05,h/2.05,d/2.05)),mul(new THREE.Matrix4().compose(V(x,y+h/2,z),E(rx,rz),one)),c,0)},
    rod(x1,y1,z1,x2,y2,z2,q=.016,c=CHROME){const A=V(x1,y1,z1),B=V(x2,y2,z2),d=B.clone().sub(A),l=d.length();b.add(new THREE.CylinderGeometry(q,q,l,6),mul(new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),one)),c,0)},
    ball(sx,sy,sz,x,y,z,c,rx=0){b.add(new THREE.SphereGeometry(1,14,9),mul(new THREE.Matrix4().compose(V(x,y,z),E(rx),V(sx,sy,sz))),c,0)},
    tube(q,h,x,y,z,c=CHROME,q2=q){b.add(new THREE.CylinderGeometry(q2,q,h,18),mul(new THREE.Matrix4().setPosition(x,y+h/2,z)),c,40)},
    geo(g,c){b.add(g,M,c,0)}
  };
}
const star=(o,n,c)=>{for(let i=0;i<n;i++){const a=i*2*Math.PI/n;o.rod(0,.09,0,Math.sin(a)*.3,.05,Math.cos(a)*.3,.018,c)}o.rod(0,.08,0,0,.42,0,.024,c)};
/* 허먼밀러 에어론: 앞으로 조금 감싸는 넓은 테와 그물, 뒤의 Y 자 받침과 허리 받침, 안으로 휜 팔걸이, 끝이 가는 다섯 발. 보내 준 그림의 모양을 따름 */
const AER=(()=>{const RIM='#f3f1e9',NET='#d9d9d0',ALU='#c6ccce',DARK='#6d7377',PAD='#efede4',FIT_='#b7b9b1',L=[],B=new THREE.Matrix4().makeRotationX(-.17).setPosition(0,.52,-.22),S=new THREE.Matrix4().makeRotationX(-Math.PI/2).setPosition(0,0,.02),O=new THREE.Matrix4(),put=(g,c,m=O,e=0)=>L.push([g,c,m,e]),seams=[],
  geo=(p,i)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(i);g.computeVertexNormals();return g},pw=v=>Math.sign(v)*Math.abs(v)**.7,
  loop=(P,n)=>new THREE.CatmullRomCurve3(P.map(p=>V(p[0],p[1],0)),true,'catmullrom',.5).getSpacedPoints(n).slice(0,n),
  side=(P,i)=>{const n=P.length,a=P[(i+n-1)%n],b=P[(i+1)%n],d=Math.hypot(b.x-a.x,b.y-a.y);return[(b.y-a.y)/d,(a.x-b.x)/d]},inset=(P,w)=>P.map((p,i)=>{const[u,v]=side(P,i);return V(p.x-u*w,p.y-v*w,0)}),
  /* 둘레를 따라 도는 너비 w, 두께 h 의 테. f 는 그 자리의 깊이 */
  rim=(P,f,w,h)=>{const n=P.length,Q=[],I=[];for(let i=0;i<n;i++){const[u,v]=side(P,i),j=(i+1)%n;for(let k=0;k<8;k++){const t=(k+.5)*Math.PI/4,c=(pw(Math.cos(t))-1)*w/2,x=P[i].x+u*c,y=P[i].y+v*c,m=(k+1)%8;Q.push(x,y,f(x,y)+pw(Math.sin(t))*h/2);I.push(i*8+k,j*8+k,j*8+m,i*8+k,j*8+m,i*8+m)}}return geo(Q,I)},
  /* 테 안의 그물: 앞뒤 두 겹의 굽은 면 */
  net=(P,f,h,D=[1,-1])=>{const n=P.length,Q=[],I=[],R=[1,.7,.36],c=P.reduce((a,p)=>a.add(p),V()).divideScalar(n);for(const s of D){const o=Q.length/3,e=o+3*n;for(const r of R)for(const p of P){const x=c.x+(p.x-c.x)*r,y=c.y+(p.y-c.y)*r;Q.push(x,y,f(x,y)+s*h/2)}Q.push(c.x,c.y,f(c.x,c.y)+s*h/2);for(let i=0;i<n;i++)for(let k=0;k<3;k++){const j=(i+1)%n,a=o+k*n+i,b=o+k*n+j,q=k<2?a+n:e,r=k<2?b+n:e;s>0?I.push(a,b,r,a,r,q):I.push(b,a,r,r,a,q)}}return geo(Q,I)},
  seam=(P,f,d,m)=>{for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];seams.push(...[a,b].flatMap(p=>V(p.x,p.y,f(p.x,p.y)+d).applyMatrix4(m).toArray()))}},
  /* 둘레를 쌓아 올린 통통한 덩어리 */
  loft=R=>{const n=R[0].length,m=R.length,Q=R.flat(2),I=[];for(let k=0;k<m-1;k++)for(let i=0;i<n;i++){const j=(i+1)%n,a=k*n+i,b=k*n+j;I.push(a,a+n,b,b,a+n,b+n)}for(const k of[0,m-1]){const c=Q.length/3,z=[0,1,2].map(q=>R[k].reduce((s,p)=>s+p[q]/n,0));Q.push(...z);for(let i=0;i<n;i++){const a=k*n+i,b=k*n+(i+1)%n;k?I.push(c,b,a):I.push(c,a,b)}}return geo(Q,I)},
  tube=(P,r,n=7)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p=>V(...p))),n,r,6),rod=(x,y,z,r,h,n=14,q=r)=>new THREE.CylinderGeometry(q,r,h,n).translate(x,y+h/2,z),
  /* 등은 양옆이 앞으로 나오고 허리가 조금 나옴. 앉는 판은 양옆이 조금 높고 앞이 둥글게 내려감 */
  fb=(x,y)=>.034+.6*x*x+.012*Math.exp(-(((y-.17)/.13)**2)),fs=(x,y)=>.482+.2*x*x-(y<-.09?1.7*(y+.09)**2:0),
  pb=loop([[-.12,0],[.12,0],[.18,.045],[.202,.16],[.248,.31],[.274,.45],[.246,.553],[.13,.592],[-.13,.592],[-.246,.553],[-.274,.45],[-.248,.31],[-.202,.16],[-.18,.045]],36),ps=loop([[-.13,-.25],[.13,-.25],[.222,-.2],[.262,-.06],[.255,.08],[.215,.19],[.1,.215],[-.1,.215],[-.215,.19],[-.255,.08],[-.262,-.06],[-.222,-.2]],36),
  ib=inset(pb,.03),is=inset(ps,.03);
  put(rim(pb,fb,.034,.026),RIM,B);put(net(inset(pb,.022),(x,y)=>fb(x,y)+.002,.006),NET,B);seam(ib,fb,.0085,B);seam(ib,fb,-.0085,B);
  put(rim(ps,fs,.034,.026),RIM,S);put(net(inset(ps,.022),(x,y)=>fs(x,y)+.002,.006),NET,S);seam(is,fs,.0085,S);
  /* 등 뒤 */put(tube([[0,.03,.012],[0,.13,-.004],[0,.2,-.006]],.015,4),ALU,B);for(const s of[-1,1]){put(tube([[0,.185,-.006],[s*.05,.25,-.002],[s*.14,.335,.014],[s*.245,.41,.066]],.0125,6),ALU,B);
    put(loft([[.014,.012,-.09],[.019,.015,-.06],[.019,.015,.2],[.013,.01,.235]].map(([u,v,y])=>Array.from({length:10},(_,i)=>{const t=i*Math.PI/5;return[s*.2+Math.cos(t)*u,y,Math.sin(t)*v-.004+y*.07]}))),ALU,B)}{const W=loop([[0,.03],[.055,.018],[.082,.06],[.058,.115],[.03,.155],[.036,.2],[.05,.25],[.038,.3],[-.038,.3],[-.05,.25],[-.036,.2],[-.03,.155],[-.058,.115],[-.082,.06],[-.055,.018]],26);put(loft([[.026,.86],[.014,1],[.004,.9]].map(([z,k])=>W.map(p=>[p.x*k,.16+(p.y-.16)*(.5+.5*k),z]))),FIT_,B)}
  /* 팔걸이 */for(const s of[-1,1]){put(new THREE.BoxGeometry(.036,.07,.044).translate(s*.224,.6,-.257),ALU,O,25);put(tube([[s*.224,.592,-.255],[s*.262,.588,-.205],[s*.29,.615,-.12],[s*.294,.665,-.075]],.0165,7),ALU);
    {const ring=(y,k)=>Array.from({length:20},(_,i)=>{const t=i*Math.PI/10,z=pw(Math.sin(t))*.14*(.6+.4*k),e=Math.max(0,z/.14)**2;return[s*(.298-.022*e)+pw(Math.cos(t))*.05*k*(1-.14*z/.14),.676+y-.008*e,z-.012]}),R=[[-.019,.78],[-.013,.97],[.008,1],[.015,.95],[.018,.8]].map(q=>ring(...q));put(loft(R),PAD);for(let i=0;i<20;i++)seams.push(...R[3][i],...R[3][(i+1)%20])}
    /* 앉는 판 아래 */put(tube([[s*.2,.445,-.212],[s*.224,.432,-.14],[s*.19,.402,-.04],[s*.1,.386,.04]],.0125,6),ALU);put(new THREE.CylinderGeometry(.027,.027,.02,10).rotateZ(Math.PI/2).translate(s*.24,.458,-.135),ALU);put(new THREE.CylinderGeometry(.006,.006,.12,6).rotateZ(Math.PI/2).translate(s*.15,.402,.075),DARK);put(new THREE.CylinderGeometry(.0135,.0135,.05,10).rotateZ(Math.PI/2).translate(s*.215,.402,.075),FIT_)}
  put(loft([[.06,.09,.352],[.1,.135,.375],[.115,.15,.41],[.12,.15,.45]].map(([u,v,y])=>Array.from({length:16},(_,i)=>{const t=i*Math.PI/8;return[pw(Math.cos(t))*u,y,pw(Math.sin(t))*v]}))),RIM);
  /* 기둥과 다섯 발 */put(rod(0,.16,0,.02,.21),ALU);put(rod(0,.146,0,.036,.026),DARK);put(rod(0,.072,0,.036,.076,14,.046),ALU);put(rod(0,.04,0,.02,.035,10),DARK);
  for(let i=0;i<5;i++){const a=i*2*Math.PI/5+.3,R=new THREE.Matrix4().makeRotationY(a),g=new THREE.BoxGeometry(1,1,1),q=g.attributes.position;for(let k=0;k<q.count;k++){const t=q.getZ(k)+.5,u=q.getY(k)+.5;q.setXYZ(k,q.getX(k)*(.054-.022*t),u>.5?.14-.046*t:.082-.014*t,.02+.298*t)}g.computeVertexNormals();put(g,ALU,R,25);put(rod(0,.045,.306,.011,.03,8),ALU,R);for(const s of[-1,1])put(new THREE.CylinderGeometry(.031,.031,.018,11).rotateZ(Math.PI/2).translate(s*.0145,.031,.312),DARK,R)}
  return{L,seams}})();
const F={ /* 모두 앞쪽이 +z */
  mesh(b,x,y,z,a){const M=new THREE.Matrix4().makeRotationY(a).setPosition(x,y,z),v=V();for(const[g,c,m,e]of AER.L)b.add(g,M.clone().multiply(m),c,e);const s=AER.seams;for(let i=0;i<s.length;i+=3)b.l?.push(...v.set(s[i],s[i+1],s[i+2]).applyMatrix4(M).toArray())},
  alu(b,x,y,z,a){const o=at(b,x,y,z,a);star(o,4,CHROME);o.pad(.46,.05,.44,0,.43,.02,BLACK,-.06,0,.02);o.pad(.46,.52,.045,0,.47,-.23,BLACK,-.2,0,.02);for(const s of[-1,1]){o.rod(s*.24,.45,.23,s*.24,.46,-.2);o.rod(s*.24,.46,-.2,s*.24,.98,-.31);o.rod(s*.25,.45,.12,s*.27,.66,.08);o.rod(s*.27,.66,.08,s*.25,.68,-.24)}},
  tubeChair(b,x,y,z,a){const o=at(b,x,y,z,a);for(const s of[-1,1]){o.rod(s*.23,.02,-.22,s*.23,.02,.24);o.rod(s*.23,.02,.24,s*.23,.45,.24);o.rod(s*.23,.45,.24,s*.23,.45,-.2);o.rod(s*.23,.45,-.2,s*.23,.86,-.28)}o.rod(-.23,.02,-.22,.23,.02,-.22);o.box(.44,.025,.4,0,.45,.02,BLACK);o.box(.44,.26,.025,0,.6,-.26,BLACK,-.18)},
  cross(b,x,y,z,a){const o=at(b,x,y,z,a);for(const s of[-1,1]){const q=s*.33;o.rod(q,.02,.34,q,.42,-.22,.02);o.rod(q,.42,-.22,q,.86,-.42,.02);o.rod(q,.02,-.38,q,.24,-.02,.02);o.rod(q,.24,-.02,q,.36,.36,.02)}o.rod(-.33,.357,.34,.33,.357,.34);o.rod(-.33,.84,-.41,.33,.84,-.41);for(let i=0;i<4;i++){o.pad(.185,.1,.66,-.28+i*.187,.357,.04,'#e4d9c6',-.05,0,.03);o.pad(.185,.56,.09,-.28+i*.187,.42,-.34,'#e4d9c6',-.38,0,.03)}},
  cage(b,x,y,z,a,n=1){const o=at(b,x,y,z,a),w=.62*n+.3,h=.6;for(const s of[-1,1]){const q=s*w/2;for(const d of[-.38,.38])o.rod(q,0,d,q,h,d,.02);o.rod(q,h,-.38,q,h,.38,.02);o.rod(q,.14,-.38,q,.14,.38,.02);o.pad(.15,.42,.7,q-s*.1,.15,0,BLACK,0,0,.05)}for(const d of[-.38,.38])o.rod(-w/2,.14,d,w/2,.14,d,.02);o.rod(-w/2,h,-.38,w/2,h,-.38,.02);for(let i=0;i<n;i++){const q=(i-(n-1)/2)*.62;o.pad(.6,.17,.62,q,.15,.04,BLACK,0,0,.05);o.pad(.6,.15,.6,q,.31,.05,BLACK,0,0,.05);o.pad(.6,.42,.17,q,.38,-.26,BLACK,-.1,0,.06)}},
  puff(b,x,y,z,a,back=1,side=0){const o=at(b,x,y,z,a);for(const i of[-1,1])for(const j of[-1,1])o.pad(.48,.36,.48,i*.235,.06,j*.235,ECRU,0,0,.13);if(back)for(const i of[-1,1])o.pad(.48,.36,.27,i*.235,.36,-.37,ECRU,-.12,0,.12);if(side)for(const j of[-1,1])o.pad(.27,.3,.48,side*.37,.36,j*.235,ECRU,0,0,.12)},
  low(b,x,y,z,a,w=1.5,d=.9){const o=at(b,x,y,z,a);o.box(w,.11,d,0,.25,0,SLAB);for(const s of[-1,1])o.box(.14,.25,d*.6,s*w*.3,0,0,'#b9beba')},
  long(b,x,y,z,a,w,seat){const o=at(b,x,y,z,a);o.box(w,.09,1.15,0,.66,0,SLAB);for(const s of[-1,1]){const q=s*(w/2-.35);o.rod(q,0,-.45,q,.66,-.45,.022,BLACK);o.rod(q,0,.45,q,.66,.45,.022,BLACK);o.rod(q,.03,-.45,q,.03,.45,.022,BLACK)}const n=Math.round(w/.85),m=(k,z,r)=>{const c=Math.cos(a),s=Math.sin(a);seat(b,x+k*c+z*s,y,z*c-k*s+zz,a+r)},zz=z;for(let i=0;i<n;i++){const k=(i-(n-1)/2)*w/(n+.1);m(k,.85,Math.PI);m(k,-.85,0)}},
  cork(b,x,y,z,k=0){const o=at(b,x,y,z);const p=[[[.15,.12],[.1,.09],[.155,.12]],[[.155,.11],[.13,.11],[.15,.11]],[[.12,.11],[.155,.1],[.12,.12]]][k%3];let h=0;p.forEach(([q,d],i)=>{o.tube(q,d,0,h,0,CORK,i<2?p[i+1][0]:q);h+=d})},
  haller(b,x,y,z,a,n=3,m=2){const o=at(b,x,y,z,a),w=.75,h=.35,d=.36,y0=.06;for(let i=0;i<=n;i++)for(const s of[-1,1]){const q=(i-n/2)*w;o.rod(q,0,s*d/2,q,y0+m*h,s*d/2,.013);for(let j=0;j<=m;j++)o.ball(.022,.022,.022,q,y0+j*h,s*d/2,'#aab2b2')}for(let j=0;j<=m;j++){for(const s of[-1,1])o.rod(-n*w/2,y0+j*h,s*d/2,n*w/2,y0+j*h,s*d/2,.013);o.box(n*w,.015,d,0,y0+j*h-.007,0,WHITE,0,0,0)}for(let i=0;i<n;i++)for(let j=0;j<m;j++)o.box(w-.05,h-.05,d-.03,(i-(n-1)/2)*w,y0+j*h+.025,0,(i*2+j)%5===1?'#dcd3c2':WHITE)},
  track(b,x,y,z,a,n=4){const o=at(b,x,y,z,a),w=.9;for(let i=0;i<=n;i++)o.box(.045,2.7,.05,(i-n/2)*w,0,-.185,'#b4bbba');for(let i=0;i<n;i++){const q=(i-(n-1)/2)*w;for(let j=0;j<6;j++){const yy=.5+j*.38;if(j===1&&i%2===0){o.box(w-.06,.34,.36,q,yy,.02,WHITE);continue}if(j===0){o.box(w-.06,.3,.36,q,.18,.02,WHITE);continue}o.box(w-.05,.02,.27,q,yy,-.025,'#eef0ee');for(const e of[-1,1])o.box(.01,.09,.27,q+e*(w/2-.03),yy,-.025,'#cfd5d3',0,0,0);if((i+j)%4!==3)for(let k=0;k<10;k++)if(rnd()>.25){const h=.2+rnd()*.1;o.tome(.03+rnd()*.035,h,.17,q-.36+k*.075,yy+.02,.005,['#d8d2c4','#c4ccc8','#a9b3ae','#e6e4dc','#c9b89f'][rnd()*5|0])}}}},
  desk(b,x,y,z,a){const o=at(b,x,y,z,a);o.tube(.07,.02,0,0,0,'#b9c0bf');o.rod(0,.02,0,-.1,.34,0,.009);o.rod(-.1,.34,0,.2,.5,0,.009);o.ball(.075,.045,.075,.23,.48,0,'@#ffe2ad')},
  arc(b,x,y,z,a){const o=at(b,x,y,z,a);o.tube(.15,.02,0,0,0,BLACK);o.rod(0,0,0,0,1.25,0,.012,BLACK);o.rod(0,1.25,0,0,1.33,.12,.012,BLACK);b.add(new THREE.ConeGeometry(.12,.2,16),new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().compose(V(0,0,.16),new THREE.Quaternion().setFromEuler(new THREE.Euler(-.5,0,0)),V(1,1,1))).setPosition(x+Math.sin(a)*.16,y+1.27,z+Math.cos(a)*.16),BLACK,0);o.ball(.07,.05,.07,0,1.2,.2,'@#ffe2ad')},
  globe(b,x,y,z){const o=at(b,x,y,z);o.tube(.16,.02,0,0,0,CHROME);o.rod(0,0,0,0,1.45,0,.011);o.ball(.14,.14,.14,.1,1.5,0,'#fffdf4')}
};
/* 평면도 좌표(왼쪽 위가 0,0, 미터)를 그대로 씀. 가로 22, 세로 26 */
const X=p=>p-11,Z=p=>p-13,Y0=.3,H=7.2,UP=3.47;
/* ── 가구: 하나하나 옮길 수 있는 물건 ── */
/* 안쪽 겹을 물리는 깊이. 목과 깃(1 이상)은 보는 쪽을 향한 만큼만 물려, 옆선에서 뒤쪽 깃이 비치지 않음: 1 살, 2 깃, 4 겉옷 안의 깃. 향한 만큼은 천의 결이 아니라 목 축에서 바깥을 보는 방향으로 재므로(소수 자리에 깊이와 각을 함께 적음, closet.js 의 aimed) 같은 자리의 살과 깃은 늘 똑같이 물러남. 건너편(보는 쪽을 등진 쪽)은 물리지 않아 제자리 그대로 어깨 천 앞에 보임. 겹마다 더 물리는 몫도 옆선에서는 거의 없애, 목의 윤곽선이 건너편 깃에 묻히지 않음. 10 을 더하면 천은 그대로이고 윤곽선만 3cm 뒤로(팔을 내리면 접히는 겨드랑이), 20 이면 1cm 뒤로(손가락 사이), 30 이면 8cm 뒤로(가장자리를 펜 선으로 따로 그린 깃), 40 이면 팔을 높이 들어 천이 접힌 만큼만 뒤로(어깨 위) */
const SINK_='float sinkOf(float s,float v){if(s>=10.)s-=floor(s*.1)*10.;if(s<1.)return s;float q=floor(s);float k=q<1.5?.018:q<3.5?0.:.012;return (floor((s-q)*200.)*.0005+k)*v+k*.15;}vec3 sinkTo(float s,vec3 n){if(s>=10.)s-=floor(s*.1)*10.;if(s<1.)return n;float a=((fract(fract(s)*200.)-.01)/.98-.5)*6.2831853;return vec3(sin(a),-.405*cos(a),.914*cos(a));}';
/* 겹 깊이(sink)가 없는 물건은 0. 정해 주지 않으면 다른 그림이 남긴 값이 들어가 윤곽선이 사라질 때가 있음 */const NOSINK=m=>{m.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0],sink:[0]};return m};
const inkMat=(c,back='.00006',wide='1.')=>NOSINK(new THREE.ShaderMaterial({side:THREE.BackSide,clipping:true,clippingPlanes:CUT,uniforms:{px:INK,c:{value:new THREE.Color(c)}},vertexShader:`#include <clipping_planes_pars_vertex>
#include <skinning_pars_vertex>
attribute float sink;uniform vec2 px;${SINK_}void main(){vec3 transformed=position,objectNormal=normal,to_=sinkTo(sink,normal);
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
#ifdef USE_SKINNING
to_=(skinMatrix*vec4(to_,0.)).xyz;
#endif
#ifdef USE_INSTANCING
transformed=(instanceMatrix*vec4(transformed,1.)).xyz;objectNormal=mat3(instanceMatrix)*objectNormal;
#endif
vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);
#include <clipping_planes_vertex>
vec4 p=projectionMatrix*mvPosition;vec3 n=normalMatrix*objectNormal;p.xy+=n.xy/max(length(n.xy),.0001)*px*${wide}*p.w;p.z+=${back}*p.w-projectionMatrix[2][2]*(sinkOf(sink,max(normalize(normalMatrix*to_).z,0.))+(sink>=40.?.07*smoothstep(.1,.22,1.-length(objectNormal)):sink>=30.?.08:sink>=20.?.01:sink>=10.?.03:0.));gl_Position=p;}`,fragmentShader:`#include <clipping_planes_pars_fragment>
uniform vec3 c;void main(){vec4 diffuseColor=vec4(1.);
#include <clipping_planes_fragment>
gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`}));
const INKM=inkMat('#45433f'),/* 사람: 4mm 만 물려, 몸통 앞에 놓인 팔과 소매 밑단에도 그림처럼 선이 이어짐. 정면을 보는 면은 넓히지 않아야 작은 세모가 뒤집혀 점으로 비치지 않음 */INKP=inkMat('#4a3732','(-projectionMatrix[2][2]*.004)','min(1.,length(n.xy)*2.)'),/* 책상에 붙은 납작한 물건은 선을 조금만 물려야 책상 면에 묻히지 않음 */INKS=inkMat('#45433f','.000004');
Object.assign(F,{
  imac(b,x,y,z,a){const o=at(b,x,y,z,a);o.box(.19,.012,.17,0,0,-.03,'#dfe3e5');o.box(.17,.17,.014,0,.01,-.075,'#d3d9dc',.12);/* 뒤: 받침 구멍으로 지나는 전선 */{const M=new THREE.Matrix4().makeRotationY(a).setPosition(x,y,z);b.add(new THREE.CylinderGeometry(.023,.023,.003,14).rotateX(Math.PI/2+.12).translate(0,.112,-.0797),M,'#6a7174',0);b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-.13,.25,-.01),V(-.14,.215,-.036),V(-.085,.14,-.045),V(-.012,.113,-.066),V(.012,.1,-.098),V(.036,.045,-.12),V(.03,.005,-.16)]),14,.004,5),M,'#f6f6f2',0)}o.box(.62,.43,.024,0,.12,0,'#e6eaec');o.box(.575,.315,.004,0,.216,.013,'@#f4f3ea',0,0,0);
    /* 사옥 안에서는 desk.js 가 움직이는 화면을 얹으므로 그림과 마우스를 뺌 */if(F.live)return;let v=.36;for(let i=0;i<9;i++){const up=[1,1,0,1,0,1,1,0,1][i],h=.03+((i*7)%5)*.009;v+=up?.014:-.012;o.box(.02,h,.002,-.2+i*.05,v-h/2,.0155,up?'#d98b7c':'#8fa9c4',0,0,0);o.box(.003,h+.03,.0015,-.2+i*.05,v-h/2-.015,.0155,up?'#d98b7c':'#8fa9c4',0,0,0)}o.box(.5,.003,.002,0,.25,.0155,'#d9d6ca',0,0,0)},
  keys(b,x,y,z,a){const o=at(b,x,y,z,a);o.box(.42,.012,.135,0,0,0,'#dfe3e4');for(let j=0;j<5;j++)for(let i=0;i<13;i++){if(j===4&&i>3&&i<9){if(i===6)o.box(.15,.005,.019,-.001,.012,-.052+j*.026,WHITE,0,0,0);continue}o.box(.0255,.005,.019,-.186+i*.031,.012,-.052+j*.026,WHITE,0,0,0)}if(!F.live)o.pad(.06,.024,.1,.31,0,.005,WHITE,0,0,.012)},
  set(b,x,z,a,cup){const o=at(b,x,.76,z,a),c=Math.cos(a),s=Math.sin(a),q=(dx,dz)=>[x+dx*c+dz*s,z-dx*s+dz*c];F.imac(b,...ins(q(0,-.44),.76),a);F.keys(b,...ins(q(0,0),.76),a);if(cup&1)o.tube(.036,.085,-.42,0,-.16,'#eee6d8',.042);if(cup&2)o.box(.21,.012,.29,.56,0,-.1,'#f1ece0',0,0,25);if(cup&4){o.box(.2,.03,.26,-.5,0,-.24,'#d9d2c3');o.box(.19,.025,.25,-.495,.03,-.235,'#b9c1bd')}},
  work(b,n,two,D){const o=at(b,0,0,0),W=n*1.6;o.box(W,.045,D,0,.715,0,'#fefefe');for(const s of[-1,1]){const q=s*(W/2-.09),e=D/2-.07;for(const d of[-1,1])o.box(.05,.715,.05,q,0,d*e,'#c9cfd0');o.box(.05,.05,D-.1,q,0,0,'#c9cfd0')}if(two){for(let i=0;i<n;i++){o.box(1.36,.34,.025,(i-(n-1)/2)*1.6,.79,0,'#e3e8e7')}}else o.box(W-.3,.36,.02,0,.34,-D/2+.06,'#e9edec');
    for(let i=0;i<n;i++)for(const k of two?[1,-1]:[1]){const dx=(i-(n-1)/2)*1.6;F.set(b,dx,k*(D/2-.14),k>0?0:Math.PI,(i*5+(k>0?1:3)+n)%8)}F.desk(b,W/2-.16,.76,two?.2:-D/2+.2,2.2)},
  stool(b){const o=at(b,0,0,0);o.pad(.36,.05,.36,0,.68,0,CORK,0,0,.05);for(const i of[-1,1])for(const j of[-1,1])o.rod(i*.19,0,j*.19,i*.13,.68,j*.13,.013,'#8f989a');for(const i of[-1,1]){o.rod(-.17,.26,i*.17,.17,.26,i*.17,.009,'#8f989a');o.rod(i*.17,.26,-.17,i*.17,.26,.17,.009,'#8f989a')}},
  togo(b,n=1){const o=at(b,0,0,0),W=n*.87;for(let i=0;i<n;i++){const x=(i-(n-1)/2)*.87;for(let k=0;k<4;k++)o.pad(.86,.2,.3,x,.12+(k===0?.05:0),.36-k*.2,'#d8c7ae',0,0,.1);for(let k=0;k<3;k++)o.pad(.86,.2,.26,x,.34+k*.13,-.34-k*.05,'#d8c7ae',-.35,0,.1);o.pad(.84,.16,.7,x,.02,0,'#c9b69a',0,0,.08)}},
  chaise(b){const o=at(b,0,0,0);for(const s of[-1,1]){o.rod(s*.24,.3,.8,s*.24,.42,.2,.014);o.rod(s*.24,.42,.2,s*.24,.3,-.15,.014);o.rod(s*.24,.3,-.15,s*.24,.72,-.78,.014);o.rod(s*.24,.02,.55,s*.24,.3,.3,.018,'#8f989a');o.rod(s*.24,.02,-.5,s*.24,.34,-.2,.018,'#8f989a');o.rod(s*.24,.02,-.5,s*.24,.02,.55,.018,'#8f989a')}o.pad(.52,.06,.66,0,.33,.5,BLACK,.19,0,.03);o.pad(.52,.06,.4,0,.34,.03,BLACK,-.33,0,.03);o.pad(.52,.06,.78,0,.5,-.47,BLACK,.59,0,.03);const m=at(b,0,0,0);m.rod(-.24,.78,-.7,.24,.78,-.7,.055,'#8f989a')},
  bench(b){const o=at(b,0,0,0);for(let i=0;i<4;i++)o.box(1.8,.035,.085,0,.42,-.15+i*.1,'#d9b98d');for(const s of[-1,1]){for(const d of[-1,1])o.rod(s*.8,0,d*.17,s*.76,.42,d*.12,.02,'#c6a377');o.rod(s*.78,.3,-.13,s*.78,.3,.13,.014,'#c6a377')}},
  montana(b){const o=at(b,0,0,0),C=['#f4f3ee','#cfdad2','#e9ddc9','#f4f3ee','#b8c6c4','#f4f3ee'];for(let j=0;j<3;j++)for(let i=0;i<3;i++){const x=(i-1)*.7,y=.06+j*.47,c=C[(i*2+j)%6];o.box(.69,.46,.36,x,y,0,c);if((i+j)%2)o.box(.63,.4,.01,x,y+.03,.176,mixC(c,'#6b716d',.3),0,0,25);else o.box(.02,.02,.02,x+.27,y+.22,.19,'#8d9693',0,0,0);if((i+j)%2)for(let k=0;k<5;k++)o.tome(.045,.24+((k*3+i)%4)*.025,.17,x-.24+k*.052,y+.035,.11,['#d8d2c4','#a9b3ae','#e6e4dc','#c9b89f'][(k+i)%4])}o.box(2,.06,.3,0,0,0,'#c9cecb')},
  ic(b){const o=at(b,0,0,0);o.tube(.15,.02,0,0,0,'#c9a96a');o.rod(0,0,0,0,1.5,0,.009,'#c9a96a');o.rod(0,1.42,0,.1,1.42,0,.008,'#c9a96a');o.ball(.14,.14,.14,.13,1.57,0,'@#fff0cf')},
  paren(b){const o=at(b,0,0,0);o.tube(.09,.07,0,0,0,'#8f989a');o.rod(0,0,0,0,2.55,0,.006,'#8f989a');o.rod(0,1.2,0,.05,1.28,0,.014,WHITE);o.rod(.05,1.28,0,.05,1.5,0,.014,WHITE);o.rod(.05,1.5,0,0,1.58,0,.014,WHITE);o.ball(.07,.07,.07,.13,1.39,0,'@#fff0cf');o.tube(.035,.05,.07,1.36,0,WHITE)},
  pot(b,k,s){const o=at(b,0,0,0);if(s===1){o.tube(.27*k,.3*k,0,0,0,'#eae7de',.34*k);o.tube(.3*k,.01,0,.295*k,0,'#8c7a66')}else if(s===2){o.box(.5*k,.5*k,.5*k,0,0,0,'#e7e4db');o.box(.44*k,.01,.44*k,0,.495*k,0,'#8c7a66')}else{o.tube(.25*k,.46*k,0,0,0,'#f0ede5',.29*k);o.tube(.265*k,.01,0,.455*k,0,'#8c7a66')}}
});
function ins(q,y){return[q[0],y,q[1]]}
const T={},def=(id,n,g,w,d,h,make,o={})=>{T[id]={id,n,g,w,d,h,make,...o}},S1=(h,z=0,a=0,x=0,o)=>[{x,z,a,h,...o}];
for(const[n,t]of[[1,'둘이 쓰는 책상'],[2,'넷이 쓰는 책상'],[3,'여섯이 쓰는 책상'],[4,'여덟이 쓰는 책상']])def('desk'+n*2,t,0,n*1.6,1.6,1.2,b=>F.work(b,n,1,1.6),{desk:n,two:1,D:1.6});
def('solo','혼자 쓰는 책상',0,1.6,.8,1.2,b=>F.work(b,1,0,.8),{desk:1,D:.8});
def('screen','회의 화면',0,2.6,.5,2.1,b=>{const o=at(b,0,0,0),c='#2f3432';o.box(2.58,1.48,.07,0,.62,0,c);for(const s of[-1,1]){o.box(.05,.66,.05,s*.8,0,0,c);o.box(.05,.04,.5,s*.8,0,0,c)}});
def('exec','대표 책상',0,2.3,1,1.2,b=>{const o=at(b,0,0,0);o.box(2.3,.06,1,0,.7,0,SLAB);for(const s of[-1,1])o.box(.06,.7,.86,s*1.08,0,0,SLAB);F.set(b,0,.36,0,7);F.desk(b,.95,.76,-.2,2.3)},{desk:1,D:1});
def('aeron','허먼밀러 에어론',0,.62,.42,1.1,b=>F.mesh(b,0,0,0,0),{sit:S1(.6),chair:1});
def('alu','임스 소프트패드',0,.55,.5,1,b=>F.alu(b,0,0,0,0),{sit:S1(.59,.02)});
def('tonet','토넷 의자',0,.5,.55,.9,b=>F.tubeChair(b,0,0,0,0),{sit:S1(.58)});
def('stool','높은 의자',0,.4,.4,.73,b=>F.stool(b),{sit:[{x:0,z:0,a:0,h:.84,ring:.27,far:.4}]});
def('meet','긴 회의 탁자',0,5,1.15,.75,b=>{const o=at(b,0,0,0);o.box(5,.09,1.15,0,.66,0,SLAB);for(const s of[-1,1])for(const d of[-1,1])o.box(.09,.66,.36,s*2.05,0,d*.28,'#6f7674')});
def('table','석재 탁자',0,2,1,.75,b=>{const o=at(b,0,0,0);o.box(2,.08,1,0,.67,0,'#e9e6df');for(const s of[-1,1])o.box(.1,.67,.7,s*.7,0,0,'#6f7674')});
def('island','커피 탁자',0,2.75,.95,.96,b=>{const o=at(b,0,0,0);/* 앉는 쪽은 무릎이 들어가게 상판만 나옴 */o.box(2.6,.9,.6,0,0,-.1,SLAB);o.box(2.75,.06,.95,0,.9,0,WHITE)});
def('barcelona','바르셀로나 의자',1,.76,.8,.85,b=>F.cross(b,0,0,0,0),{sit:S1(.53,.02,0,0,{rec:.22,arm:1})});
def('lc2','르코르뷔지에 1인',1,.92,.8,.7,b=>F.cage(b,0,0,0,0,1),{sit:S1(.57,.06)});
def('lc3','르코르뷔지에 3인',1,2.16,.8,.7,b=>F.cage(b,0,0,0,0,3),{sit:[-.62,0,.62].map(x=>({x,z:.06,a:0,h:.57,rec:.16,arm:1}))});
def('lc4','르코르뷔지에 긴 의자',1,.58,1.7,.8,b=>F.chaise(b));
def('puff','카멜레온다',1,.95,.95,.72,b=>F.puff(b,0,0,0,0,1,0),{sit:S1(.54,.12,0,0,{far:.42,rec:.24})});
def('puffc','카멜레온다 모서리',1,.95,.95,.72,b=>F.puff(b,0,0,0,0,1,-1),{sit:S1(.54,.12,0,0,{far:.42,rec:.24})});
def('togo','토고 1인',1,.87,1.05,.7,b=>F.togo(b,1),{sit:S1(.5,.15,0,0,{far:.43,rec:.3})});
def('togo2','토고 2인',1,1.74,1.05,.7,b=>F.togo(b,2),{sit:[-.435,.435].map(x=>({x,z:.15,a:0,h:.5,far:.43,rec:.3}))});
def('low','낮은 석재 탁자',1,1.5,.9,.36,b=>F.low(b,0,0,0,0,1.5,.9));
def('cork','코르크 스툴',1,.32,.32,.36,b=>F.cork(b,0,0,0,0));def('cork2','코르크 스툴 둘째',1,.32,.32,.36,b=>F.cork(b,0,0,0,1));
def('bench','모겐센 벤치',1,1.8,.42,.46,b=>F.bench(b),{sit:[-.45,.45].map(x=>({x,z:.02,a:0,h:.55}))});
def('dogbed','강아지 방석',1,.86,.7,.14,b=>{const o=at(b,0,0,0);o.pad(.86,.07,.7,0,0,0,'#efe9dc',0,0,.06);for(const[w,d,x,z]of[[.86,.13,0,-.285],[.13,.7,-.365,0],[.13,.7,.365,0],[.3,.12,-.28,.29],[.3,.12,.28,.29]])o.pad(w,.13,d,x,.01,z,'#d9d2c2',0,0,.055)});
def('rug','깔개',1,5,4.6,.02,b=>b.box(5,.012,4.6,0,.002,0,'#ebe5d8',0),{flat:1});
def('usm2','USM 할러 2칸',2,1.52,.4,.78,b=>F.haller(b,0,0,0,0,2,2));def('usm3','USM 할러 3칸',2,2.28,.4,.78,b=>F.haller(b,0,0,0,0,3,2));def('usm33','USM 할러 3단',2,2.28,.4,1.13,b=>F.haller(b,0,0,0,0,3,3));
def('vitsoe','비초에 606',2,3.7,.42,2.7,b=>F.track(b,0,0,0,0,4));def('vitsoe2','비초에 606 2칸',2,1.9,.42,2.7,b=>F.track(b,0,0,0,0,2));def('montana','몬타나 선반',2,2.1,.4,1.5,b=>F.montana(b));
def('aj','AJ 조명',3,.36,.36,1.5,b=>F.arc(b,0,0,0,0),{over:[0,.2,.26,.28]});def('ic','IC 조명',3,.34,.34,1.75,b=>F.ic(b));def('paren','파렌테시',3,.24,.24,2.6,b=>F.paren(b));
/* 식물: 보내 준 화분 그림 그대로(plants.webp). leaf=[그림판, 칸, 높이, 바닥에서, 앞으로 당기기, x, z] */
for(const[id,n,k,h,w]of[['olive','올리브 나무',0,1.75,.6],['olive2','가는 올리브',4,1.4,.42],['olive3','둥근 화분 올리브',5,1.55,.6],['bonsai','분재 올리브',1,1.5,.8],['big','여인초',7,1.45,.55],['big2','큰잎 고무나무',3,1.3,.52],['agave','용설란',6,1.15,.52],['agave2','긴 화분 용설란',2,1.15,.95]])def(id,n,3,w,id==='agave2'?.6:w,h,b=>{},{leaf:[['plants',k,h*1.04,0,w*.55]]});
const planter=(b,w,d,h=.55)=>{const o=at(b,0,0,0);o.box(w,h,d,0,0,0,WHITE);o.box(w-.09,.012,d-.09,0,h-.006,0,'#6d5c48')};
def('grove','나무 화분대',3,1.7,.62,4.1,b=>planter(b,1.7,.62),{leaf:[['trees',13,4.4,.5,.1,0,0],['trees',11,1.5,.5,.2,-.45,.05],['trees',11,1.3,.5,.22,.48,.08],['trees',15,1.1,.5,.24,.1,.1]]});
def('grove2','작은 나무 화분대',3,.8,.8,3,b=>planter(b,.8,.8,.5),{leaf:[['trees',3,3.2,.46,.1],['trees',11,1.2,.46,.25,.05,.1]]});
def('herb','풀 화분대',3,1.5,.42,1.05,b=>planter(b,1.5,.42,.5),{leaf:[['trees',11,1.45,.46,.1,-.38,0],['trees',15,1.2,.46,.14,.1,.02],['trees',11,1.3,.46,.18,.48,.02]]});
/* 등 */
def('mush','버섯 등',3,.44,.44,.62,b=>{const o=at(b,0,0,0);o.tube(.13,.03,0,0,0,'#e9e2d2');o.tube(.045,.36,0,.03,0,'#e9e2d2',.06);b.add(new THREE.SphereGeometry(.22,20,9,0,Math.PI*2,0,Math.PI/2).scale(1,.92,1),new THREE.Matrix4().setPosition(0,.38,0),'@#ffd9a0',0);o.tube(.21,.012,0,.372,0,'#e9d7b8')},{lamp:[[0,0,.5,3.2,'#ffb766',1]]});
def('paper','한지 등',3,.5,.5,1.25,b=>{const o=at(b,0,0,0);for(let i=0;i<7;i++)o.ball(.2+Math.sin((i+.5)/7*Math.PI)*.05,.1,.2+Math.sin((i+.5)/7*Math.PI)*.05,0,.16+i*.155,0,'@#ffe9c4');for(const q of[-1,1])for(const e of[-1,1])o.rod(q*.13,0,e*.13,q*.1,.16,e*.1,.012,'#5d5148')},{lamp:[[0,0,.7,3.4,'#ffc27a',1]]});
def('post','정원 등',4,.22,.22,.8,b=>{const o=at(b,0,0,0);o.tube(.05,.62,0,0,0,'#50584f');o.tube(.085,.12,0,.62,0,'@#ffe2ad');o.tube(.11,.03,0,.74,0,'#50584f')},{lamp:[[0,0,.6,2.9,'#ffb45e',.8]]});
def('bowl','모닥불',4,1,1,.7,b=>{const o=at(b,0,0,0);o.tube(.3,.12,0,0,0,'#5d5f58');o.tube(.3,.22,0,.12,0,'#8b8d84',.48);for(let i=0;i<4;i++){const a=i*.8;o.rod(Math.cos(a)*.3,.33,Math.sin(a)*.3,-Math.cos(a)*.3,.4,-Math.sin(a)*.3,.045,'#6b4f3a')}for(const[x,z,h]of[[0,0,.42],[.13,.06,.28],[-.12,.05,.3],[.02,-.13,.26]])b.add(new THREE.ConeGeometry(.1,h,7),new THREE.Matrix4().setPosition(x,.38+h/2,z),'@#ff9a3c',0);b.add(new THREE.ConeGeometry(.06,.26,7),new THREE.Matrix4().setPosition(.01,.52,.06),'@#ffe08a',0)},{lamp:[[0,0,.6,5.2,'#ff9440',1.25]]});
/* 커피, 서버, 화장실: 건물에 붙어 있던 것도 모두 옮길 수 있는 물건 */
/* 보내 준 그림의 에스프레소 머신을 두 잔 뽑는 것으로: 흰 몸, 어두운 밑판, 앞으로 나온 머리, 구멍 난 받침, 잔을 데우는 윗판. 오른쪽 손잡이와 잔은 쓰는 사람이 옮기므로 use.js 에서 그림 */
function espresso(b,x,y,z){const o=at(b,x,y,z),M=new THREE.Matrix4().setPosition(x,y,z),DARK='#5c6367',STEEL='#c6cccd',dial=(r,l,x,y,z,c,n=12)=>b.add(new THREE.CylinderGeometry(r,r,l,n).rotateX(Math.PI/2).translate(x,y,z),M,c,40),g=new THREE.BoxGeometry(1,.152,1),q=g.attributes.position;
  for(let i=0;i<q.count;i++){const u=q.getY(i)>0;q.setXYZ(i,q.getX(i)*(u?.63:.56),q.getY(i)+.154,q.getZ(i)*(u?.29:.25)-.1)}g.computeVertexNormals();b.add(g,M,WHITE,25);
  for(const s of[-1,1])for(const d of[-.2,.24])o.tube(.02,.016,s*.25,0,d,DARK,.014);o.box(.6,.062,.3,0,.016,-.1,DARK);o.box(.66,.17,.31,0,.228,-.1,WHITE);o.box(.6,.145,.225,0,.245,.1625,WHITE);o.box(.54,.19,.012,0,.06,.045,STEEL);for(const s of[-1,1])o.box(.014,.19,.022,s*.324,.212,.064,STEEL);
  /* 압력계 · 받침 */dial(.03,.006,0,.165,.053,DARK,16);dial(.025,.008,0,.165,.055,WHITE,16);o.rod(-.006,.156,.0605,.008,.178,.0605,.0016,'#c9524a');o.box(.6,.036,.25,0,.012,.18,WHITE);o.box(.61,.008,.26,0,.048,.18,STEEL);o.box(.54,.002,.2,0,.056,.18,DARK,0,0,0);for(let i=0;i<13;i++)o.box(.012,.0025,.2,-.252+i*.042,.0565,.18,STEEL,0,0,0);for(let i=0;i<5;i++)o.box(.54,.0025,.012,0,.0565,.1+i*.04,STEEL,0,0,0);
  for(const s of[-1,1]){/* 뽑는 머리 · 누르는 손잡이 · 김 나오는 관 */o.tube(.045,.03,s*.16,.236,.21,STEEL);o.pad(.13,.034,.05,s*.16-.01,.3,.285,DARK,0,0,.014);o.box(.026,.05,.045,s*.16+.062,.292,.294,DARK);dial(.021,.04,s*.268,.318,.292,DARK);dial(.014,.004,s*.268,.318,.313,'#eceeec');o.rod(s*.286,.25,.2,s*.294,.222,.24,.007,STEEL);o.rod(s*.294,.222,.24,s*.3,.085,.275,.0055,STEEL);o.rod(s*.295,.2,.246,s*.297,.155,.257,.009,DARK)}
  dial(.005,.004,0,.35,.277,'#d9665c',8);o.tube(.036,.03,-.16,.205,.21,CHROME);o.rod(-.16,.215,.25,-.16,.215,.36,.0125,'#4a5150');
  /* 윗판과 잔 */o.box(.58,.006,.25,0,.398,-.1,STEEL);for(let i=0;i<6;i++)o.box(.42,.002,.009,0,.4035,-.18+i*.032,'#8f9799',0,0,0);const R=[[-.315,.398,.04],[-.315,.436,.04],[-.315,.436,-.24],[.315,.436,-.24],[.315,.436,.04],[.315,.398,.04]];for(let i=0;i<5;i++)o.rod(...R[i],...R[i+1],.006,STEEL);for(const[u,v]of[[-.22,-.17],[-.14,-.17],[-.06,-.17],[-.21,-.08],[-.12,-.08]])o.tube(.031,.052,u,.404,v,'#fbfaf5',.022)}
def('coffee','커피 바',5,4.16,.68,1.4,b=>{const o=at(b,0,0,0);/* 발끝이 들어가게 밑을 들여놓음 */o.box(4.02,.1,.5,0,0,-.07,'#cfcac0');o.box(4.1,.82,.62,0,.1,-.02,'#fefefe');o.box(4.16,.05,.68,0,.92,0,'#eae4d8');for(let i=0;i<5;i++)o.box(.78,.77,.01,-1.64+i*.82,.12,.295,'#f6f5f1',0,0,25);espresso(b,-1.2,.97,0);/* 원두 가는 기계 */o.box(.2,.03,.3,-.35,.97,-.01,'#5c6367');o.box(.18,.22,.18,-.35,1,-.07,WHITE);o.box(.19,.1,.26,-.35,1.2,-.03,WHITE);o.box(.05,.06,.06,-.35,1.15,.13,'#c6cccd');o.box(.1,.01,.07,-.35,1.055,.05,'#5c6367');o.tube(.062,.17,-.35,1.3,-.04,'#b4bcbc',.1);o.tube(.103,.014,-.35,1.47,-.04,'#5c6367');for(let i=0;i<9;i++)o.tube(.04,.085,i>7?.54:.4+(i%4)*.14,i>7?1:.97,i<4||i>7?.1:-.06,'#f3efe6',.046);o.tube(.13,.02,1.3,.97,0,'#d9b98d');for(let i=0;i<4;i++)o.ball(.05,.035,.05,1.24+(i%2)*.11,1.02,-.05+(i>>1)*.1,'#c89a62')},{brew:[-1.35,-.45,.45,1.35].map(x=>({x,z:.76,a:Math.PI})),lamp:[[-1,.2,1.5,2.4,'#ffcf94',.6],[1,.2,1.5,2.4,'#ffcf94',.6]]});
def('rack','서버',5,.78,.75,1.9,b=>{const o=at(b,0,0,0);o.box(.78,1.9,.75,0,0,0,'#dfe3e2');for(let k=0;k<9;k++){o.box(.64,.12,.01,0,.16+k*.185,.376,'#c2cbc9',0,0,25);o.box(.05,.02,.006,.24,.21+k*.185,.384,k%3?'@#a7efc3':'@#ffd38a',0,0,0)}},{lamp:[[0,.5,1,1.4,'#8fdcc0',.45]]});
def('wc','변기',5,.42,.72,.86,b=>{const o=at(b,0,0,0);o.box(.38,.42,.18,0,.38,-.25);o.box(.4,.05,.2,0,.8,-.25);o.tube(.13,.38,0,0,.04,WHITE,.19);o.tube(.2,.05,0,.38,.05,'#eef1f0',.2)});
def('urinal','소변기',5,.4,.3,1.1,b=>{const o=at(b,0,0,0);o.pad(.36,.62,.26,0,.42,0,WHITE,0,0,.06);o.box(.24,.4,.02,0,.52,.125,'#dfe6e5')});
def('basin','세면대',5,.94,.52,1.05,b=>{const o=at(b,0,0,0);o.box(.94,.14,.52,0,.72,0);o.tube(.12,.02,0,.861,.02,'#dfe8e7',.17);o.rod(0,.86,-.18,0,1.02,-.18,.013,CHROME);o.rod(0,1.02,-.18,0,1.02,-.06,.011,CHROME)},{wash:[{x:0,z:.66,a:Math.PI}]});
/* 지하 객실: 흰 침구와 밝은 나무만 */
def('bed','침대',5,1.55,2.1,.95,b=>{const o=at(b,0,0,0),C='#dcc3a0';o.box(1.55,.2,2.06,0,.1,.02,C);for(const q of[-1,1])for(const e of[-1,1])o.box(.05,.1,.05,q*.68,0,e*.9,'#b99a72',0);o.box(1.55,.84,.06,0,.1,-1.02,C);o.pad(1.46,.22,1.98,0,.3,.03,'#fbfaf6',0,0,.06);for(const q of[-1,1])o.pad(.62,.13,.4,q*.36,.52,-.72,'#ffffff',.18,0,.06);o.pad(1.5,.07,.5,0,.505,.66,'#d5ddd0',0,0,.03)},{lie:{h:.52,back:.1,bed:1}});
def('night','협탁',5,.44,.4,.46,b=>{const o=at(b,0,0,0);o.box(.44,.2,.4,0,.26,0,'#dcc3a0');o.box(.4,.004,.01,0,.35,.201,'#b99a72',0,0,0);for(const q of[-1,1])for(const e of[-1,1])o.box(.03,.26,.03,q*.19,0,e*.17,'#b99a72',0)});
def('desk1','작은 책상',5,1.2,.5,.74,b=>{const o=at(b,0,0,0);o.box(1.2,.04,.5,0,.7,0,'#dcc3a0');for(const q of[-1,1])o.box(.04,.7,.46,q*.57,0,0,'#dcc3a0');o.box(1.1,.1,.02,0,.6,-.2,'#cdb18a')});
def('rail','옷걸이',5,1.0,.42,1.62,b=>{const o=at(b,0,0,0),C='#5d5f58';for(const q of[-1,1]){o.rod(q*.47,0,0,q*.47,1.6,0,.013,C);o.rod(q*.47,.01,-.18,q*.47,.01,.18,.013,C)}o.rod(-.47,1.6,0,.47,1.6,0,.013,C);o.box(.94,.03,.36,0,.16,0,'#dcc3a0');for(const[x,c]of[[-.24,'#fbfaf6'],[-.12,'#fbfaf6'],[.16,'#c9d2c4']]){o.pad(.05,.82,.36,x,.68,0,c,0,0,.02);o.rod(x,1.5,0,x,1.6,0,.006,C)}});
def('shower','샤워실',5,.95,.95,2.05,b=>{const o=at(b,0,0,0);o.box(.95,.06,.95,0,0,0,'#eef1f0');o.box(.02,1.95,.95,-.465,.06,0,'glass');o.box(.5,1.95,.02,-.215,.06,.465,'glass');o.rod(.4,.9,-.42,.4,2,-.42,.013,CHROME);o.rod(.4,2,-.42,.4,2,-.12,.013,CHROME);o.tube(.11,.02,.4,1.97,-.1,CHROME);o.tube(.03,.01,0,.061,0,'#8d9693')});
def('board','낮은 장',5,2.2,.42,.52,b=>{const o=at(b,0,0,0);o.box(2.2,.4,.42,0,.12,0,'#dcc3a0');for(let i=1;i<4;i++)o.box(.006,.36,.004,-1.1+i*.55,.14,.211,'#b99a72',0,0,0);for(const q of[-1,1])o.box(.04,.12,.34,q*.9,0,0,'#b99a72',0)});
def('single','1인 침대',5,.98,2.08,.9,b=>{const o=at(b,0,0,0),C='#dcc3a0';o.box(.98,.2,2.04,0,.1,.02,C);for(const q of[-1,1])for(const e of[-1,1])o.box(.05,.1,.05,q*.42,0,e*.9,'#b99a72',0);o.box(.98,.78,.05,0,.1,-1.01,C);o.pad(.9,.22,1.96,0,.3,.03,'#fbfaf6',0,0,.06);o.pad(.6,.13,.38,0,.52,-.72,'#ffffff',.18,0,.06);o.pad(.94,.07,.46,0,.505,.68,'#d5ddd0',0,0,.03)},{lie:{h:.52,back:.1,bed:1,w:.68}});
def('cook','작은 주방',5,1.9,.6,.94,b=>{const o=at(b,0,0,0),C='#f1ece0';o.box(1.9,.06,.54,0,0,-.02,'#b9b2a4');o.box(1.9,.82,.58,0,.06,0,C);o.box(1.94,.05,.62,0,.88,0,'#dcc3a0');for(let i=1;i<4;i++)o.box(.006,.74,.004,-.95+i*.475,.1,.291,'#c9c0ae',0,0,0);for(let i=0;i<4;i++)o.box(.1,.014,.014,-.71+i*.475,.8,.298,CHROME);o.box(.52,.01,.36,.5,.93,0,'#4a4d50',0);for(const q of[-1,1])o.tube(.075,.006,.5+q*.13,.94,0,'#7c8083');o.tube(.1,.11,.37,.945,0,'#d9836a');o.tube(.105,.012,.37,1.055,0,'#c96f57');o.box(.42,.012,.3,-.5,.93,0,'#c3caca');o.rod(-.5,.93,-.2,-.5,1.2,-.2,.012,CHROME);o.rod(-.5,1.2,-.2,-.5,1.2,-.04,.012,CHROME);o.box(.24,.02,.17,.02,.93,.05,'#c6a377');o.ball(.035,.035,.035,.0,.975,.05,'#d96f55');o.ball(.03,.03,.03,.07,.97,.02,'#8fae6a')},{brew:[{x:.4,z:.72,a:Math.PI}]});
/* 자쿠지와 탈의실 */
def('spa','자쿠지',5,2.1,2.2,.54,b=>{const o=at(b,0,0,0),S='#e4ded1';o.box(2.1,.03,2.2,0,.0,0,'#a9cfca',0);for(const q of[-1,1]){o.box(.19,.5,2.2,q*.955,0,0,S);o.box(1.72,.5,.19,0,0,q*1.005,S);o.box(.25,.05,2.3,q*.955,.49,0,'#c6a377');o.box(1.7,.05,.25,0,.49,q*1.005,'#c6a377')}for(const q of[-1,1])o.box(.02,.44,1.8,q*.86,.03,0,'#b7dad5',0);o.box(1.7,.44,.02,0,.03,-.9,'#b7dad5',0);for(const q of[-.12,.12])o.tube(.045,.2,.88+q*.5,.54,-.98,q<0?'#fbfaf6':'#d9e3dc');o.rod(0,.54,1.0,0,.98,.98,.016,CHROME);o.rod(0,.98,.98,0,.98,.72,.016,CHROME);o.rod(0,.98,.72,0,.45,.7,.016,CHROME)},
  /* 네 사람이 앞뒤 두 턱으로 드나들며 마주 앉음. rim 걸터앉는 턱, turn 다리를 넘기는 쪽(손잡이와 병을 피해서) */{sit:[[-.44,1,-1],[.44,1,1],[-.44,-1,1],[.44,-1,1]].map(([x,e,q])=>({x,z:e*.6,a:e>0?Math.PI:0,h:.13,far:.45,long:1,enter:{x,z:e*1.52},rim:{x,z:e,h:.672},turn:q*Math.PI}))});
def('booth','탈의실',5,1.06,1.05,2.05,b=>{const o=at(b,0,0,0),C='#e9dcc3';for(const q of[-1,1])o.box(.05,2.05,1.05,q*.505,0,0,C);o.box(.96,2.05,.05,0,0,-.5,C);o.rod(-.5,1.92,.47,.5,1.92,.47,.013,CHROME);o.box(.96,.04,.2,0,.45,-.375,'#c6a377');o.rod(-.3,1.55,-.47,-.3,1.55,-.38,.012,CHROME);o.rod(.3,1.55,-.47,.3,1.55,-.38,.012,CHROME);o.box(1.06,.01,1.05,0,0,0,'#d6cdbb')});
def('towel','수건 선반',5,.9,.36,1.5,b=>{const o=at(b,0,0,0),C='#d9b98d';for(const q of[-1,1])o.box(.04,1.5,.36,q*.43,0,0,C);for(let j=0;j<4;j++)o.box(.84,.03,.34,0,.12+j*.4,0,C);for(let j=0;j<3;j++)for(let i=0;i<3;i++)for(let k=0;k<2;k++){o.pad(.24,.085,.28,-.27+i*.27,.155+j*.4+k*.09,0,['#fbfaf6','#dfe7e0','#f1e7d6'][(i+j)%3],0,0,.035)}});
/* 지하 라운지 */
def('fire','벽난로',5,2.2,.55,2.2,b=>{const o=at(b,0,0,0),C='#e4dfd4';for(const q of[-1,1])o.box(.42,2.2,.5,q*.89,0,0,C);o.box(1.36,1.15,.5,0,1.05,0,C);o.box(1.36,.24,.5,0,0,0,C);o.box(2.2,.07,.56,0,1.18,.02,'#c8bba4');o.box(1.36,.81,.05,0,.24,-.21,'#4a413b');for(const[x,q]of[[-.18,.35],[.2,-.3],[0,.1]])o.rod(x-.3,.32,.05+q*.1,x+.3,.34,-.02-q*.1,.055,'#6b4f3a');for(const[x,h]of[[0,.5],[-.2,.34],[.21,.38],[.08,.3]])b.add(new THREE.ConeGeometry(.1,h,7),new THREE.Matrix4().setPosition(x,.38+h/2,-.02),'@#ff9a3c',0);b.add(new THREE.ConeGeometry(.06,.3,7),new THREE.Matrix4().setPosition(.02,.53,.05),'@#ffe08a',0)},{lamp:[[0,.6,.6,5,'#ff9a4a',1.15]]});
def('lp','엘피와 턴테이블',5,2.1,.46,1.05,b=>{const o=at(b,0,0,0);o.box(2.1,.72,.44,0,.06,0,'#d9b98d');for(let i=0;i<4;i++){o.box(.48,.6,.01,-.78+i*.52,.12,.221,'#7d6750',0,0,25);for(let k=0;k<11;k++)o.box(.03,.5+(k*7%3)*.02,.3,-.98+i*.52+k*.038,.13,.08,['#c97b5f','#e6dcc6','#5f7f7a','#d9a95c','#4a4d55','#b7c2b0'][(k+i*2)%6],0,0,0)}o.box(.5,.1,.38,-.3,.78,0,'#efe9dc');o.tube(.16,.014,-.34,.88,0,'#33312f');o.tube(.05,.016,-.34,.894,0,'#d9a95c');o.rod(-.12,.9,-.12,-.2,.91,.1,.008,CHROME);for(const q of[.35,.86])o.box(.26,.42,.28,q,.78,0,'#6d5c48');for(const q of[.35,.86]){const M=new THREE.Matrix4().makeRotationX(Math.PI/2);b.add(new THREE.CylinderGeometry(.09,.09,.02,18),M.setPosition(q,.95,.145),'#c9bda6',30)}},{lamp:[[-.6,.2,1,2,'#ffb766',.5]]});
def('saloon','목재 바',5,2.8,.62,1.1,b=>{const o=at(b,0,0,0);o.box(2.7,1,.5,0,0,0,'#c6a377');for(let i=0;i<9;i++)o.box(.02,.92,.01,-1.2+i*.3,.04,.253,'#a78358',0,0,0);o.box(2.8,.06,.62,0,1,0,'#e9dcc3');for(let i=0;i<3;i++)o.tube(.03,.12,-.7+i*.13,1.06,.05,'#dfeae8',.04);o.tube(.045,.24,.6,1.06,-.05,'#6f7f52');o.tube(.016,.08,.6,1.3,-.05,'#6f7f52');o.tube(.045,.22,.76,1.06,-.02,'#9a5f45');o.tube(.016,.08,.76,1.28,-.02,'#9a5f45')},{lamp:[[0,.1,1.3,2.8,'#ffb766',.8]]});
def('bottles','술장',2,2.4,.34,2.1,b=>{const o=at(b,0,0,0);o.box(2.4,.8,.34,0,0,0,'#c6a377');o.box(2.4,1.3,.03,0,.8,-.155,'#b08d63');for(let j=0;j<3;j++){o.box(2.4,.03,.26,0,.82+j*.42,-.02,'#d9b98d');o.box(2.3,.012,.02,0,1.18+j*.42,-.12,'@#ffd9a0',0,0,0);for(let i=0;i<13;i++)if((i*5+j*3)%7){const c=['#6f7f52','#9a5f45','#d9a95c','#8fa9a2','#e6dcc6'][(i*3+j)%5];o.tube(.036,.17+(i%3)*.03,-1.08+i*.18,.85+j*.42,-.02,c);o.tube(.013,.07,-1.08+i*.18,1.02+(i%3)*.03+j*.42,-.02,c)}}},{lamp:[[0,.3,1.4,2.6,'#ffb766',.9]]});
/* 바깥 */
def('sunbed','선베드',4,.72,1.95,.9,b=>{const o=at(b,0,0,0),C='#d9b98d';for(const q of[-1,1]){o.box(.05,.06,1.9,q*.33,.26,0,C);for(const e of[-.75,.75])o.box(.05,.28,.06,q*.33,0,e,C)}o.pad(.62,.09,1.24,0,.31,.33,'#faf8f1',0,0,.04);o.pad(.62,.09,.74,0,.44,-.58,'#faf8f1',.52,0,.04);o.pad(.4,.09,.2,0,.68,-.83,'#e6dcc6',.52,0,.04)},{lie:{h:.41,back:.52}});
def('mat','돗자리',4,1.9,1.7,.03,b=>{const o=at(b,0,0,0);o.box(1.9,.02,1.7,0,0,0,'#f0ebdc');for(let i=0;i<6;i++)o.box(.1,.004,1.7,-.8+i*.32,.02,0,'#b9c7a4',0,0,0);const q=at(b,0,0,0);q.tube(.17,.16,.68,.02,-.55,'#c9a274',.2);q.rod(.52,.18,-.55,.84,.18,-.55,.014,'#a78358')},{lie:{h:.13,back:0},flat:1,bump:[.68,-.55,.42,.42]});
def('parasol','파라솔',4,.5,.5,2.5,b=>{const o=at(b,0,0,0);o.tube(.24,.06,0,0,0,'#8b8d84');o.rod(0,0,0,0,2.4,0,.025,'#c6a377');/* 천은 속이 찬 고깔 하나: 안쪽 면을 따로 두면 멀리서 볼 때 그 윤곽선이 천을 뚫고 검게 나옴 */b.add(new THREE.ConeGeometry(1.35,.42,8),new THREE.Matrix4().setPosition(0,2.22,0),'#f6f1e4',20)});
def('deckt','야외 탁자',4,1.5,.8,.74,b=>{const o=at(b,0,0,0);for(let i=0;i<6;i++)o.box(1.5,.035,.12,0,.7,-.33+i*.132,'#d9b98d');for(const q of[-1,1])for(const e of[-1,1])o.rod(q*.66,0,e*.32,q*.6,.7,e*.28,.025,'#c6a377')});
/* 소품: 보내 준 그림(things.webp). [이름, 칸 높이, 너비, 키, 바닥에 두나, 등인가]. 작은 것은 탁자나 책상 위에 올라감 */
[["긴 스탠드",1.29,0.53,1.24,1,1],["위로 비추는 등",1.52,0.4,1.47,1,1],["저울대 등",1.38,0.85,1.33,1,1],["활 스탠드",1.5,0.72,1.45,1,1],["집게팔 등",0.69,0.36,0.67,0,1],["버섯 램프",0.56,0.38,0.54,0,1],["관절 램프",0.58,0.42,0.56,0,1],["탁상 램프",0.53,0.36,0.51,0,1],["디제이 책상",2.31,2.1,2.23,1],["높은 스피커",1.14,0.5,1.11,1],["턴테이블",0.6,0.57,0.41,0],["디제이 플레이어",0.52,0.51,0.39,0],["믹서",0.52,0.51,0.39,0],["에스프레소 머신",0.69,0.6,0.67,0],["책상 스피커",0.52,0.5,0.48,0],["헤드폰",0.37,0.29,0.35,0],["신시사이저",0.64,0.62,0.53,0],["마이크",0.52,0.5,0.45,0],["건반",0.78,0.75,0.47,0],["큰 파라솔",3.1,3,2.64,1],["금속 탁자",0.83,0.6,0.8,1],["나무 선반",2.05,1.05,1.98,1],["높은 탁자와 의자",1.88,1.7,1.82,1],["손등",0.43,0.2,0.41,0,1],["쌓은 책",0.41,0.4,0.31,0],["펼친 책",0.48,0.47,0.27,0],["쟁반",0.51,0.48,0.33,0],["물병",0.46,0.44,0.43,0],["수건",0.47,0.46,0.37,0],["칵테일",0.24,0.14,0.23,0],["얼음잔",0.21,0.16,0.2,0],["담요",0.48,0.46,0.39,0],["도자기 주전자",0.31,0.23,0.3,0],["천 가방",0.56,0.4,0.55,0],["커피잔",0.23,0.22,0.17,0],["선글라스",0.21,0.2,0.13,0],["다육이",0.24,0.17,0.23,0],["작은 용설란",0.29,0.24,0.28,0],["돗자리 묶음",0.46,0.44,0.31,0],["작은 스피커",0.28,0.27,0.26,0]].forEach(([n,H,w,h,floor,lamp],k)=>def('th'+k,n,6,w,floor?Math.min(w*.7,1):w*.7,h,b=>{},{leaf:[['things',k,H,0,floor?w*.45:w*.4]],...(floor?{}:{top:1}),...(lamp?{lamp:[[0,0,h*.8,floor?3.2:1.9,'#ffc07a',floor?1:.8]]}:{})}));
/* 생일과 강아지 물건(party.webp). [이름, 너비, 키, 바닥에 두나] */
[['생일 케이크',.34,.42],['조각 케이크',.24,.18],['풍선',.76,1.03,1],['선물 상자',.36,.4,1],['고깔모자',.16,.25],['꽃다발',.4,.47],['카드와 봉투',.25,.18],['쿠키 접시',.32,.2],['뼈 과자',.1,.08],['강아지 과자 병',.15,.24],['물그릇',.29,.21,1],['밥그릇',.29,.21,1],['로프 장난감',.23,.2,1],['오리 인형',.28,.27,1],['푸들 방석',.86,.69,1],['목줄',.28,.27]].forEach(([n,w,h,floor],k)=>def('pt'+k,n,7,w,Math.min(.6,w*.7),h,b=>{},{leaf:[['party',k,Math.max(w,h)/.95,0,w*.42]],...(floor?{}:{top:1})}));
const GROUPS=['책상 · 의자','라운지','선반','조명 · 식물','정원','커피 · 욕실 · 침실','소품','생일 · 강아지','내 물건'];
/* 등이 비추는 자리: [x, z, 높이, 반지름, 빛깔, 세기] */
for(const[id,L]of Object.entries({aj:[[0,.25,1.2,3,'#ffc07a',.9]],ic:[[.13,0,1.57,3.6,'#ffcb8c',1]],paren:[[.13,0,1.4,2.8,'#ffcb8c',.85]]}))T[id].lamp=L;
for(const d of Object.values(T))if(d.desk){const n=d.desk,L=d.lamp=[];for(let i=0;i<n;i++)for(const k of d.two?[1,-1]:[1])L.push([(i-(n-1)/2)*1.6,k*(d.D/2-.1),1,1.15,'#cfe0ee',.2]);if(d.id==='exec')L.push([.95,-.2,1.2,3,'#ffc07a',.95]);else L.push([n*.8-.36,d.two?.2:-d.D/2+.2,1.2,2.7,'#ffc07a',.9]);if(n>2)L.push([-n*.4,0,1.2,2.4,'#ffc88a',.6])}

/* 처음 배치. 평면도 좌표(미터), 각도, 층 */
const deg=Math.PI/180;
/* 자쿠지 방 */
function bathing(put){put('spa',3.12,7.35,0,0);put('booth',2.44,11.75,90,0);put('booth',2.44,10.62,90,0);put('towel',5.08,10.7,-90,0);put('bench',4.9,12.0,-90,0);put('big2',2.35,5.35,0,0);put('olive3',4.85,5.35,0,0);put('mush',3.6,5.2,0,0);put('paper',5,9.6,0,0)}
/* 예전에 저장한 배치에 새 방을 더함. 손댄 침대는 그대로 둠 */
function grow(L){let n=0;const id=()=>'up2_'+n++,put=(t,x,z,a=0,lv=0)=>L.push({t,x,z,a:a*deg,lv,id:id()});for(let k=0;k<4;k++){const x1=1.9+k*3.75+3.7,at_=(t,x,z)=>L.find(i=>i.t===t&&i.lv===0&&Math.abs(i.x-x)<.02&&Math.abs(i.z-z)<.02),b=at_('bed',x1-1.12,18.75),a=at_('night',x1-.28,17.68),c=at_('night',x1-.28,19.82);if(!b||!a||!c)continue;const l=at_('th5',x1-.28,17.68),m=at_('th5',x1-.28,19.82)||at_('th23',x1-.28,19.82);b.t='single';b.z=17.58;put('single',x1-1.12,19.5,-90);a.z=18.54;if(l)l.z=18.54;for(const o of[c,m])if(o)L.splice(L.indexOf(o),1)}bathing(put);return L}
/* 2.93: 회의실에 화면을 놓고, 새 유리벽에 닿는 등을 비켜 둠 */
function grow3(L){if(!L.some(i=>i.t==='screen'))L.push({t:'screen',x:5.67,z:.95,a:0,lv:2,id:'up3_0'});const p=L.find(i=>i.t==='paper'&&i.lv===2&&Math.abs(i.x-9.2)<.02&&Math.abs(i.z-.75)<.02);if(p)p.x=8.7;return L}
function layout0(){
  const L=[],put=(t,x,z,a=0,lv=1,id)=>L.push({t,x,z,a:a*deg,lv,id:id||'i'+L.length}),desk=(t,x,z,a,lv,id)=>{put(t,x,z,a,lv,id);for(const[i,c]of chairsOf(t).entries()){const q=spin(c,x,z,a*deg);L.push({t:'aeron',x:q.x,z:q.z,a:q.a,lv,id:id+'_'+i})}};
  /* 1층 */
  desk('desk8',5.3,14.2,90,1,'quant');desk('desk6',11,13.7,90,1,'plan');desk('desk6',16.7,15,90,1,'world');desk('desk4',5.3,21.9,0,1,'run');desk('desk4',16.7,21.9,0,1,'risk');desk('desk4',10.4,7.6,0,1,'it');
  put('usm3',20.95,14,-90);put('usm2',1.1,18.2,90);put('usm33',16.55,8.35,-90);
  put('grove',5.3,18.45,0);put('grove',11,17.65,0);put('grove',16.7,18.45,0);
  put('barcelona',1.45,9.2,60);put('barcelona',1.45,11.3,120);put('cork',1.05,10.25);put('barcelona',8.75,23.6,125);put('barcelona',13.25,23.6,-125);
  put('rug',3.25,3.05);put('puffc',.85,.85,0);for(let i=1;i<4;i++)put('puff',.85+i*.96,.85,0);for(let i=1;i<4;i++)put('puff',.85,.85+i*.96,90);put('low',3.3,3.2);put('togo',5.6,2.4,-90);put('togo',5.6,3.75,-90);put('aj',4.5,.7,0);put('mush',1.0,4.75);
  put('coffee',11.65,.66);put('island',11.65,3.05);for(let i=0;i<4;i++)put('stool',10.7+i*.63,3.9,180);
  for(const[t,x,z,a]of[['olive',.8,13.2],['big',.8,16.2],['olive3',.8,21.2],['bonsai',1,24.9],['big2',21.1,11.2],['olive',21.1,16.9],['olive2',21.1,20],['big',21,24.9],['agave',8.6,25.1],['agave',13.4,25.1],['olive2',7.4,.85],['big',.85,6.9]])put(t,x,z,a||0);
  for(let i=0;i<3;i++)put('rack',14.45,7.4+i*.85,90);
  for(let i=0;i<4;i++)put('wc',17.67+i*1.15,.82);for(let i=0;i<2;i++)put('wc',17.67+i*1.15,9.61,180);for(let i=0;i<3;i++)put('basin',19.3+i*.96,4.28,180);for(let i=0;i<2;i++)put('basin',19.5+i*1.1,6.6,0);for(let i=0;i<3;i++)put('urinal',21.53,7.75+i*.8,-90);
  put('th26',3.1,3.2);put('th25',3.65,3.25);put('th34',12.3,3.05);put('th32',11.1,3.0);put('th36',20.95,13.5,0);put('th38',20.95,14.5,0);put('th24',1.1,18.5,0);put('th37',1.1,17.9);put('th23',1.05,10.25);
  /* 2층 */
  put('meet',5.67,4.3,0,2);for(let i=0;i<5;i++){put('alu',3.95+i*.86,5.15,180,2);put('alu',3.95+i*.86,3.45,0,2)}
  put('vitsoe',2.6,.52,0,2);put('vitsoe',11.6,.52,0,2);desk('desk2',11.7,3.8,0,2,'sec');for(let i=0;i<3;i++)put('puff',4.7+i*.96,7.4,180,2);put('screen',5.67,.95,0,2);
  put('big2',.85,2.3,0,2);put('olive2',7.6,.85,0,2);put('olive3',.9,7.2,0,2);put('agave',12.9,7.5,0,2);put('paper',8.7,.75,0,2);put('ic',8.4,7.5,0,2);
  desk('exec',19.5,8.66,90,2,'boss');put('lc3',16.3,9.5,180,2);put('low',16.3,8.05,0,2);put('usm3',19.9,6.52,0,2);put('olive',21.2,9.6,0,2);put('bonsai',14.45,9.5,0,2);put('ic',17.95,9.6,0,2);
  for(let i=0;i<3;i++)put('wc',[17.62,18.75,20][i],.82,0,2);put('urinal',21.15,.46,0,2);put('basin',19.02,3.45,-90,2);put('basin',21.42,3.45,-90,2);
  put('th24',5.1,4.25,0,2);put('th34',6.4,4.4,0,2);put('th26',16.3,8.05,0,2);put('th36',20.5,6.52,0,2);
  /* 지하 */
  put('rug',9.6,8.9,0,0);put('fire',9.6,5.22,0,0);put('togo2',9.6,11.35,180,0);put('togo2',7.0,8.7,90,0);put('barcelona',12.1,8.2,-75,0);put('low',9.7,8.7,0,0);put('mush',7.05,10.35,0,0);put('paper',11.5,11.6,0,0);
  put('board',7.05,5.15,0,0);put('board',12.3,5.15,0,0);put('lp',5.88,11.95,90,0);put('saloon',14.9,11.2,180,0);put('bottles',14.9,12.95,180,0);for(let i=0;i<3;i++)put('stool',14.15+i*.72,10.35,0,0);put('big',16.4,6.6,0,0);put('olive2',5.95,6.9,0,0);put('big2',12.7,12.7,0,0);put('aj',8,12.75,180,0);put('th8',15.5,8.3,0,0);put('th24',9.4,8.75,0,0);put('th27',10.05,8.7,0,0);put('th29',14.3,11.15,0,0);put('th30',15.75,11.2,0,0);put('th28',7.0,5.15,0,0);put('th39',12.6,5.15,0,0);
  /* 객실 넷 */
  for(let k=0;k<4;k++){const x0=1.9+k*3.75,x1=x0+3.7;put('single',x1-1.12,17.58,-90,0);put('single',x1-1.12,19.5,-90,0);put('night',x1-.28,18.54,-90,0);put('th5',x1-.28,18.54,0,0);put('desk1',x0+.95,20.42,180,0);put('tonet',x0+.95,19.85,0,0);put(['th6','th7','th6','th7'][k],x0+.6,20.45,0,0);put(['th24','th34','th25','th36'][k],x0+1.2,20.4,0,0);put('rail',x0+.3,17.75,90,0);put('wc',x0+1.95,15.42,0,0);put('shower',x1-.52,15.52,0,0);put('basin',x0+2.75,16.62,180,0);put('th28',x0+3.45,16.65,0,0)}
  put('agave',4.7,13.64,0,0);bathing(put);
  /* 마당: 판 위 좌표 = 건물 왼쪽 위가 0,0 */
  const Q=(t,x,z,a=0)=>put(t,x+11,z+13,a,4);
  Q('sunbed',-21.2,8.2,90);Q('sunbed',-21.2,10.8,90);Q('sunbed',-21.2,13.4,90);Q('parasol',-21.6,9.5);Q('mat',-15.8,21.2,20);Q('mat',-13.3,26.3,-15);
  Q('deckt',16.6,15.4,0);Q('tonet',16.2,16.35,180);Q('tonet',17,16.35,180);Q('tonet',16.2,14.45,0);Q('tonet',17,14.45,0);Q('th27',16.5,15.4);Q('th23',-16.4,21.9);Q('bowl',16.8,21.4);Q('bench',16.8,23.2,180);Q('bench',18.8,21.4,-90);Q('bench',13.3,17.2,90);
  for(const z of[17.5,21.6,25.6])for(const s of[-1,1])Q('post',s*2.9,z);for(const z of[-8,0,8])for(const s of[-1,1])Q('post',s*16.2,z);
  return L;
}
function chairsOf(t){const d=T[t],o=[];if(!d.desk)return o;for(const k of d.two?[1,-1]:[1])for(let i=0;i<d.desk;i++)o.push({x:(i-(d.desk-1)/2)*1.6,z:k*(d.D/2+.22),a:k>0?Math.PI:0});return o}
function spin(p,x,z,a){const c=Math.cos(a),s=Math.sin(a);return{x:x+p.x*c+p.z*s,z:z-p.x*s+p.z*c,a:(p.a||0)+a}}
const store={get(k){try{return JSON.parse(localStorage.getItem('partisan.hq.'+k))}catch{return null}},set(k,v){try{localStorage.setItem('partisan.hq.'+k,JSON.stringify(v));return true}catch{return false}}};
/* 보내 준 그림으로 만든 물건: {id,n,img,w,d,h} */
let mine=store.get('mine')||[];const mineTex={};
function defMine(m){const k='my'+m.id;mineTex[k]??=(()=>{const t=pic(load(m.img,()=>{if(house){furnish(0);furnish(1);furnish(2);furnish(4);delete itemPic[k]}}));return{map:t,nx:1,ny:1,k:m.r,foot:.012}})();def(k,m.n,8,m.w,m.d,m.h,b=>{},{leaf:[[mineTex[k],0,m.h*1.02,0,m.d*.5]],mine:m,...(m.lamp?{lamp:[[0,0,m.h*.8,3,'#ffc07a',.95]]}:{})})}
let items=null;const LAY=5;function loadItems(){for(const m of mine)defMine(m);const v=store.get('items');items=(v&&v.v===LAY?v.up>=3?v.list:grow3(v.up===2?v.list:grow(v.list)):layout0()).filter(i=>T[i.t]);if(!v||v.v!==LAY||!(v.up>=4))more();if(!v||v.v!==LAY||!(v.up>=5))more5();if(!v||!(v.up>=6))grow6();if(!v||!(v.up>=7))more7()}
/* 2.95: 대표 책상과 선반 사이로 사람이 드나들게, 처음 자리에 그대로 둔 책상을 벽 쪽으로 조금 옮김 */function grow6(){const e=items.find(i=>i.t==='exec'&&Math.hypot(i.x-19.5,i.z-8.3)<.02),c=items.find(i=>i.id==='boss_0'&&Math.hypot(i.x-20.22,i.z-8.3)<.03);if(e&&c){for(const i of items)if(i===e||i===c||i.lv===2&&T[i.t].top&&Math.abs(i.x-e.x)<.5&&Math.abs(i.z-8.3)<1.15)i.z+=.36}
  /* 자쿠지 뒤쪽으로도 돌아갈 수 있게 한쪽 벽에 붙임 */const s=items.find(i=>i.t==='spa'&&Math.hypot(i.x-3.6,i.z-7.35)<.02);if(s)s.x=3.12}
/* 새로 나온 물건을 빈 자리에 */function more(){NEW4.forEach(([t,x,z,a],n)=>{if(items.some(i=>i.t===t))return;const i={t,x,z,a:a*deg,lv:1,id:'up4_'+n};if(free(i))items.push(i)})}
const byId=id=>items.find(i=>i.id===id);

/* 종류마다 한 번 만들고, 층마다 한 덩어리로 묶음 */
const cache={};
function shape(t){return cache[F.live?t+'*':t]??=(()=>{const b=new Batch();T[t].make(b);return{p:new Float32Array(b.p),n:new Float32Array(b.n),c:new Float32Array(b.c),l:new Float32Array(b.l),g:new Float32Array(b.g),b:(b.tomes||[]).map(k=>{const lo=[9,9,9],hi=[-9,-9,-9];for(let j=k.n;j<k.m;j++){const a=(j-k.n)%3;lo[a]=Math.min(lo[a],b.p[j]);hi[a]=Math.max(hi[a],b.p[j])}return{...k,x:(lo[0]+hi[0])/2,y:(lo[1]+hi[1])/2,z:(lo[2]+hi[2])/2}})}})()}
const lineM=lineOf('#45433f',.62);
function bake(list,fade){
  const G=new THREE.Group(),sum=k=>list.reduce((a,i)=>a+shape(i.t)[k].length,0),P=new Float32Array(sum('p')),N=new Float32Array(P.length),C=new Float32Array(P.length),L=new Float32Array(sum('l')),Q=new Float32Array(sum('g'));let p=0,l=0,g=0;
  for(const i of list){const s=shape(i.t),c=Math.cos(i.a),d=Math.sin(i.a),x=X(i.x),z=Z(i.z),up=T[i.t].top?perch(i):0,mv=(A,B,o,x,z,y=0)=>{for(let k=0;k<A.length;k+=3){const u=A[k],w=A[k+2];B[o+k]=x+u*c+w*d;B[o+k+1]=A[k+1]+y;B[o+k+2]=z-u*d+w*c}};mv(s.p,P,p,x,z,up);mv(s.n,N,p,0,0);C.set(hued(i),p);if(s.b.length)(G.userData.tomes??=[]).push({id:i.id,p,x,z,up,c,d});p+=s.p.length;mv(s.l,L,l,x,z,up);l+=s.l.length;mv(s.g,Q,g,x,z,up);g+=s.g.length}
  const f=a=>new THREE.BufferAttribute(a,3),mk=m=>{if(!fade)return m;m=dup(m);m.transparent=true;m.userData.base=m.opacity;fade.push(m);return m};
  if(P.length){const q=new THREE.BufferGeometry();q.setAttribute('position',f(P));q.setAttribute('normal',f(N));q.setAttribute('color',f(C));G.userData.body=q;const m=new THREE.Mesh(q,mk(flat));m.castShadow=m.receiveShadow=true;const k=new THREE.Mesh(q,INKM);k.name='ink';G.add(m,k);G.add(stroke(L,mk(lineM)))}
  const by=new Map();for(const i of list)for(const[sh,k,h,y,r,x=0,z=0]of T[i.t].leaf||[]){const q=spin({x,z},i.x,i.z,i.a),S=typeof sh==='string'?SHEET[sh]:sh;(by.get(S)||by.set(S,[]).get(S)).push([X(q.x),Z(q.z),h,k,y+perch(i),r,cardHue(i)])}
  for(const[sheet,L]of by){const m=wood(L,{sheet,still:1,cut:1,keep:!Object.values(SHEET).includes(sheet),hue:L.some(a=>a[6])&&L.map(a=>a[6])});m.name='leaves';G.add(m)}
  return G;
}
const drop=g=>g.traverse(m=>{m.geometry?.dispose();if(m.name==='leaves')m.material.dispose()});
let baked=[],held=null,fadeI=[];const LVS=[0,1,2,4],LY={0:-3.3,1:0,2:UP,4:-Y0},floorY=lv=>Y0+LY[lv];
function furnish(lv){ // 들고 있는 것만 따로
  if(!house)return;const root=lv===2?house.g2:lv===0?house.under:lv===4?scene:house.g;if(baked[lv]){root.remove(baked[lv]);drop(baked[lv])}
  if(lv===2)fadeI=[];const here=items.filter(i=>i.lv===lv&&!(held&&held.ids.has(i.id))),g=(()=>{F.live=true;try{return bake(here.filter(i=>!ROLL[i.t]),lv===2?fadeI:null)}finally{F.live=false}})();g.add(chairs(lv,here.filter(i=>ROLL[i.t]),lv===2?fadeI:null),deskScreens(lv,here,lv===2?fadeI:null));g.position.y=lv===2?0:floorY(lv);root.add(g);baked[lv]=g;reTome(lv);lampMap(lv);renderer.shadowMap.needsUpdate=true;
}

/* 작은 물건이 올라앉는 높이 */
const TOP={coffee:.97,island:.95,saloon:1.06,fire:1.25,night:.46,desk1:.74,board:.52,lp:.78,meet:.74,deckt:.735,low:.35,rug:.012,mat:.03,exec:.74};
const topOf=i=>T[i.t].hi??TOP[i.t]??(T[i.t].desk?.74:/^usm|^montana/.test(i.t)?T[i.t].h:/^puff/.test(i.t)?.44:/^cork/.test(i.t)?.36:0);
function perch(i){if(!T[i.t].top)return 0;let y=0;for(const o of items||[]){if(o===i||o.lv!==i.lv||T[o.t].top)continue;const d=T[o.t],c=Math.cos(o.a),s=Math.sin(o.a),x=i.x-o.x,z=i.z-o.z;if(Math.abs(x*c-z*s)<d.w/2&&Math.abs(x*s+z*c)<d.d/2)y=Math.max(y,topOf(o))}return y}
/* 막힌 곳. 넷: 0 지하, 1 1층, 2 2층, 4 마당 */
const solids={0:[],1:[],2:[],4:[]};
const ROOM={0:[[1.9,4.9,5.28,12.95],[5.6,4.9,16.9,13.2],[1.9,13.32,16.9,20.7]],1:[[.3,.3,21.7,25.7]],2:[[.3,.3,13.85,8],[13.85,4.55,21.7,10.05],[16.9,.3,21.7,4.6]],4:[[-15,-7,-.4,43],[22.4,-7,37,43],[-15,29.4,37,43],[.2,26.3,21.8,28.5],[-15,-7,37,-.4]]};
/* 물건을 두지 않는 통로 */
const CLEAR={0:[[2.9,12.5,4.1,13.6],[13.9,4.9,15.7,6.6],[2,13.92,16.9,14.85],[9.2,12.3,10.8,13.6]],1:[[9.6,24.2,12.4,25.7],[13.9,.3,16.95,6.2],[9.75,25.6,9.95,26]],2:[[13.85,.3,16.95,5.9],[8.7,5.88,10.3,6.84]],4:[[8.4,26.2,13.6,43]]};
/* 사람이 못 가는 곳 */
const NOGO={0:[[-1,-1,1.9,27],[16.9,-1,23,27],[-1,20.7,23,27],[-1,-1,14.05,4.9],[15.4,-1,23,4.9],[14.05,-1,15.4,4.55]],
 1:[[-1,-1,.3,27],[21.7,-1,23,27],[-1,-1,23,.3],[-1,25.7,9.75,27],[12.25,25.7,23,27],[13.9,.3,16.95,4.45],[17,.3,21.7,2.05],[17,8.35,19.4,10.1]],
 2:[[-1,-1,.3,27],[21.7,-1,23,27],[-1,-1,23,.3],[-1,8,13.85,27],[13.85,10.05,23,27],[13.9,.3,16.95,4.55],[17,.3,21.7,2.05],[13.85,4.55,15.45,4.7]],
 4:[[-.2,-.2,22.2,26.1],[-.1,28.55,8,28.7],[14,28.55,22.1,28.7],[-.15,26,0,28.6],[22,26,22.15,28.6]]};
for(const[a,b,c,d]of BEDS)NOGO[4].push([a+11,b+13,c+11,d+13]);for(const[x,z,w,d]of HEDGE)NOGO[4].push([x+11-w/2,z+13-d/2,x+11+w/2,z+13+d/2]);for(const[x,z,h,k]of GARDEN)if(!LOWS.has(k)||k===10)NOGO[4].push([x+11-.45,z+13-.35,x+11+.45,z+13+.35]);
const box4=(x,z,a,w,d)=>{const c=Math.cos(a),s=Math.sin(a);return[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+i*w/2*c+j*d/2*s,z-i*w/2*s+j*d/2*c])};
const rect4=([a,b,c,d])=>[[a,b],[c,b],[c,d],[a,d]];
function hits(A,B){for(const P of[A,B])for(let i=0;i<4;i++){const[x1,y1]=P[i],[x2,y2]=P[(i+1)%4],nx=y2-y1,ny=x1-x2,r=Q=>{let a=1e9,b=-1e9;for(const[x,y]of Q){const v=x*nx+y*ny;a=Math.min(a,v);b=Math.max(b,v)}return[a,b]},[a,b]=r(A),[c,d]=r(B);if(b<=c||d<=a)return false}return true}
function free(i,skip=new Set([i.id]),gap=-.05){
  const d=T[i.t],q=box4(i.x,i.z,i.a,d.w+gap,d.d+gap);
  if(!q.every(([x,z])=>ROOM[i.lv].some(r=>x>=r[0]-.02&&x<=r[2]+.02&&z>=r[1]-.02&&z<=r[3]+.02)))return false;
  if(i.lv===4&&NOGO[4].some(r=>hits(q,rect4(r))))return false;if(d.flat||d.top&&perch(i))return true;
  if([...solids[i.lv],...CLEAR[i.lv]].some(r=>hits(q,rect4(r)))&&d.id!=='post')return false;
  return !items.some(o=>o.lv===i.lv&&!skip.has(o.id)&&!T[o.t].flat&&!(T[o.t].top&&perch(o))&&hits(q,box4(o.x,o.z,o.a,T[o.t].w-.05,T[o.t].d-.05)));
}
/* 길 찾기. 칸마다 가장 가까운 물건까지의 거리를 재어, 가까울수록 비싸게 매김: 사람은 넉넉히 떨어져 걷고 정말 좁은 곳만 붙어 지나감 */
const AREA={0:[0,0,22,26.1,.15],1:[0,0,22,26.1,.15],2:[0,0,22,26.1,.15],4:[-15,-7,37,43,.25]},RAD=.3;let grid={};
/* 길을 막는 네모: 물건의 자리와, 몸 높이에서 그 밖으로 나온 것(over). 깔개는 지나다니되 그 위의 바구니(bump)는 피함 */const blocks=i=>{const d=T[i.t],part=([x,z,w,e])=>{const q=spin({x,z},i.x,i.z,i.a);return{x:q.x,z:q.z,a:i.a,w,d:e}};if(d.flat)return d.bump?[part(d.bump)]:[];return d.top&&perch(i)?[]:[{x:i.x,z:i.z,a:i.a,w:d.w,d:d.d},...(d.over?[part(d.over)]:[])]};
const toll=d=>d<.4?4:d<.55?2.4:d<.75?1.45:d<1?1.12:1;
function regrid(only){for(const lv of only==null?LVS:[only]){const[x0,z0,x1,z1,s]=AREA[lv],nx=Math.ceil((x1-x0)/s),nz=Math.ceil((z1-z0)/s),D=new Float32Array(nx*nz).fill(2);
  const mark=q=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const[x,z]of q){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,z);d=Math.max(d,z)}const R=1.05,e=q.map((p,i)=>{const n=q[(i+1)%4],l=Math.hypot(n[0]-p[0],n[1]-p[1])||1;return[p[0],p[1],(n[0]-p[0])/l,(n[1]-p[1])/l,l]});
    for(let j=Math.max(0,(c-R-z0)/s|0);j<=Math.min(nz-1,(d+R-z0)/s|0);j++)for(let i=Math.max(0,(a-R-x0)/s|0);i<=Math.min(nx-1,(b+R-x0)/s|0);i++){const x=x0+(i+.5)*s,z=z0+(j+.5)*s;let m=9,ins_=true;for(const[px,pz,ux,uz,l]of e){const dx=x-px,dz=z-pz;if(dx*uz-dz*ux>0)ins_=false;const t=Math.max(0,Math.min(l,dx*ux+dz*uz));m=Math.min(m,Math.hypot(dx-ux*t,dz-uz*t))}const k=j*nx+i;D[k]=Math.min(D[k],ins_?0:m)}};
  for(const r of[...solids[lv],...NOGO[lv]])mark(rect4(r));for(const i of items)if(i.lv===lv)for(const o of blocks(i))mark(box4(o.x,o.z,o.a,o.w,o.d));
  /* 한쪽으로만 열리는 문은 열린 문짝이 놓일 자리도 비워 둠. 정문은 안팎 두 쪽 */for(const g of gates){const k=g.main?lv===4?-g.d:lv===1?g.d:0:g.lv===lv?g.one:0;if(!k)continue;const r=g.r0+k*1.5,c=g.d*g.w/2;mark(box4(g.h.position.x+11+c*Math.cos(r),g.h.position.z+13-c*Math.sin(r),r,g.w-.12,.05))}
  const C=new Float32Array(nx*nz);for(let k=0;k<C.length;k++)C[k]=D[k]<RAD?0:toll(D[k]);grid[lv]={x0,z0,s,nx,nz,D,C}}}
const cellOf=(g,x,z)=>[THREE.MathUtils.clamp((x-g.x0)/g.s|0,0,g.nx-1),THREE.MathUtils.clamp((z-g.z0)/g.s|0,0,g.nz-1)];
const room=(lv,x,z)=>{const g=grid[lv],[i,j]=cellOf(g,x,z);return g.D[j*g.nx+i]};
function near(lv,x,z,reach=2.4,want=.3){const g=grid[lv],[a,b]=cellOf(g,x,z);let best=null,bd=1e9;const R=Math.ceil(reach/g.s);for(let j=Math.max(0,b-R);j<=Math.min(g.nz-1,b+R);j++)for(let i=Math.max(0,a-R);i<=Math.min(g.nx-1,a+R);i++){const k=j*g.nx+i;if(!g.C[k]||g.D[k]<want)continue;const px=g.x0+(i+.5)*g.s,pz=g.z0+(j+.5)*g.s,d=(px-x)**2+(pz-z)**2+Math.max(0,.5-g.D[k])*.25;if(d<bd){bd=d;best=[px,pz]}}return best}
function along(g,a,b){const d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(d/.07));let c=0;for(let k=0;k<=n;k++){const[i,j]=cellOf(g,a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n),v=g.C[j*g.nx+i];if(!v)return 1e9;c+=v}return c/(n+1)*d}
const sees=(lv,a,b)=>along(grid[lv],a,b)<1e8;
/* 사람이 서 있는 곳은 지나는 값을 잠깐 올려 돌아가게 함(막지는 않음). 누가 어디 있는지는 yield.js */
let STILL=null;
function route(lv,a,b){const g=grid[lv],old=[];for(const[x,z,r,w]of STILL?.(lv,a)||[]){const n=Math.ceil(r/g.s),[ci,cj]=cellOf(g,x,z);for(let j=Math.max(0,cj-n);j<=Math.min(g.nz-1,cj+n);j++)for(let i=Math.max(0,ci-n);i<=Math.min(g.nx-1,ci+n);i++){const k=j*g.nx+i,d=Math.hypot(g.x0+(i+.5)*g.s-x,g.z0+(j+.5)*g.s-z);if(!g.C[k]||d>r)continue;old.push(k,g.C[k]);g.C[k]+=w*(1-d/r*.7)}}
  const out=route_(lv,a,b);for(let i=old.length-2;i>=0;i-=2)g.C[old[i]]=old[i+1];return out}
function route_(lv,from,to){const s=near(lv,...from),e=near(lv,...to);if(!s||!e)return null;const g=grid[lv],GX=g.nx,GZ=g.nz,C=g.C,[si,sj]=cellOf(g,...s),[ei,ej]=cellOf(g,...e),S=sj*GX+si,E=ej*GX+ei,D=new Float32Array(GX*GZ).fill(1e9),par=new Int32Array(GX*GZ).fill(-1),H=[],h=k=>{const x=Math.abs(k%GX-ei),y=Math.abs((k/GX|0)-ej);return Math.max(x,y)+.414*Math.min(x,y)},push=(k,f)=>{let i=H.length;H.push([k,f]);while(i){const p=(i-1)>>1;if(H[p][1]<=f)break;H[i]=H[p];i=p}H[i]=[k,f]},pop=()=>{const r=H[0],l=H.pop();if(H.length){let i=0;for(;;){let c=i*2+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1][1]<H[c][1])c++;if(H[c][1]>=l[1])break;H[i]=H[c];i=c}H[i]=l}return r[0]},shut=new Uint8Array(GX*GZ);
  D[S]=0;push(S,h(S));let ok=S===E;while(H.length&&!ok){const k=pop();if(k===E){ok=true;break}if(shut[k])continue;shut[k]=1;const d0=D[k],x=k%GX,y=k/GX|0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){if(!i&&!j)continue;const u=x+i,v=y+j;if(u<0||v<0||u>=GX||v>=GZ)continue;const q=v*GX+u;if(!C[q]||(i&&j&&(!C[y*GX+u]||!C[v*GX+x])))continue;const nd=d0+(i&&j?1.414:1)*C[q];if(nd<D[q]-1e-4){D[q]=nd;par[q]=k;push(q,nd+h(q))}}}
  if(!ok)return null;const P=[];for(let k=E;k>=0;k=par[k])P.push([g.x0+(k%GX+.5)*g.s,g.z0+((k/GX|0)+.5)*g.s]);P.reverse();const cost=[0];for(let i=1;i<P.length;i++)cost.push(cost[i-1]+along(g,P[i-1],P[i]));
  const out=[P[0]];let i=0;while(i<P.length-1){let j=Math.min(P.length-1,i+44);while(j>i+1&&along(g,P[i],P[j])>(cost[j]-cost[i])*1.015+.02)j--;out.push(P[j]);i=j}return viaDoor(lv,round_(g,out))}
/* 문은 한가운데로 곧게 지남 */
function viaDoor(lv,P){for(const g of gates){if(g.lv!==lv)continue;const at=q=>across(g,X(q[0]),Z(q[1])),m=g.d*.03,pt=n=>g.turn?[g.x-n+11,g.z+m+13]:[g.x+m+11,g.z+n+13];for(let i=1;i<P.length;i++){const a=at(P[i-1]),b=at(P[i]);if(a[1]<0===b[1]<0||Math.abs(a[0]+(b[0]-a[0])*a[1]/(a[1]-b[1]))>g.w/2+.12)continue;/* 문짝이 열리는 쪽에서는 문짝 끝을 지난 곳까지 곧게 */const s=a[1]<0?-1:1;for(const long of g.slide?[.5]:[g.w+.32,g.w,.5]){const n1=g.side*s>0?long:.5,n2=g.side*s>0?.5:long,by=(k,n)=>Math.hypot(...at(P[k]))<n+.12;let p=i-1,q=i;while(p>0&&by(p,n1))p--;while(q<P.length-1&&by(q,n2))q++;const M=[...(at(P[p])[1]*s>.2?[pt(s*Math.min(at(P[p])[1]*s,n1))]:[]),...(at(P[q])[1]*s<-.2?[pt(-s*Math.min(-at(P[q])[1]*s,n2))]:[])],L=[P[p],...M,P[q]];if(L.every((o,k)=>!k||sees(lv,L[k-1],o))){/* 문을 향해 돌 때 모난 귀를 둥글게: 지나쳐서 문짝 쪽으로 밀리지 않게 */const ok=(a,o,b)=>sees(lv,a,o)&&sees(lv,o,b),R_=[];M.forEach((c,k)=>R_.push(...bend_(R_[R_.length-1]||P[p],c,M[k+1]||P[q],ok,Math.abs(at(c)[1])<.6?.3:.42)));P.splice(p+1,q-p-1,...R_);break}}break}}return P}
/* 모퉁이를 둥글게 */
function round_(g,P){if(P.length<3)return P;const o=[P[0]];for(let i=1;i<P.length-1;i++){const[a,b,c]=[P[i-1],P[i],P[i+1]],l1=Math.hypot(b[0]-a[0],b[1]-a[1]),l2=Math.hypot(c[0]-b[0],c[1]-b[1]),r=Math.min(.55,l1*.45,l2*.45),p=[b[0]+(a[0]-b[0])/l1*r,b[1]+(a[1]-b[1])/l1*r],q=[b[0]+(c[0]-b[0])/l2*r,b[1]+(c[1]-b[1])/l2*r],m=[(p[0]+q[0]+2*b[0])/4,(p[1]+q[1]+2*b[1])/4];if(r>.12&&along(g,p,m)<1e8&&along(g,m,q)<1e8)o.push(p,m,q);else o.push(b)}o.push(P[P.length-1]);return o}
/* 층을 잇는 길 */
const LINK={2:[[14.69,5.35],[14.69,4.45],[14.69,1.6],[14.75,.95],[16.05,.95],[16.11,1.6],[16.11,4.4],[16.05,5.35]],0:[[16.11,5.3],[16.11,4.45],[16.11,1.6],[16.05,.95],[14.75,.95],[14.69,1.6],[14.69,4.2],[14.84,4.75],[14.84,6.35]]},OUT=[[10.44,24.9],[10.44,27.2]],IN=[[11.56,24.9],[11.56,27.2]];
const link=(lv,go)=>lv===4?(go?OUT:[...IN].reverse()):go?LINK[lv]:[...LINK[lv]].reverse();
function hop(l1,a,l2,b){if(l1===l2)return route(l1,a,b);if(l1!==1&&l2!==1){const A=hop(l1,a,1,l1===4?[11.56,24]:[15.4,5.6]);if(!A)return null;const e=A[A.length-1],B=hop(1,e,l2,b);return B?[...A,...B]:null}
  const go=l1===1,L=link(go?l2:l1,go),A=route(l1,a,L[0]),B=route(l2,L[L.length-1],b);return A&&B?knit(l1,A,L,l2,B):null}
/* 층을 잇는 자리에서 멈칫하지 않게 이음매를 둥글게 */
const bend_=(p,c,q,ok,most=.42)=>{const l=Math.hypot(p[0]-c[0],p[1]-c[1]),m=Math.hypot(q[0]-c[0],q[1]-c[1]),r=Math.min(most,l*.45,m*.45);if(r<.1)return[c];const a=[c[0]+(p[0]-c[0])/l*r,c[1]+(p[1]-c[1])/l*r],b=[c[0]+(q[0]-c[0])/m*r,c[1]+(q[1]-c[1])/m*r],o=[(a[0]+b[0]+2*c[0])/4,(a[1]+b[1]+2*c[1])/4];return ok(a,o,b)?[a,o,b]:[c]};
function knit(l1,A,L,l2,B){const n=L.length-1,off=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);if(A.length>1&&off(A[A.length-1],L[0])<.3)A.pop();if(B.length>1&&off(B[0],L[n])<.3)B.shift();return[...A,...bend_(A[A.length-1],L[0],L[1],(a,o)=>sees(l1,a,o)),...L.slice(1,n),...bend_(L[n-1],L[n],B[0],(a,o,b)=>sees(l2,o,b)),...B]}
const trip=hop;
/* 그 자리에서 디딜 수 있는 높이. step 이면 계단 한 칸씩 */
function elev(px,pz,y,step){const C=[],k=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  if(px<0||px>22||pz<0||pz>26)C.push(px>=0&&px<=22&&pz>=26&&pz<28.6?0:px>8&&px<14&&pz>=28.6&&pz<29.2?-.18:-Y0);
  else if(px>13.9&&px<17&&pz<4.62){if(step){if(px<15.4){C.push(pz<1.55?1.7:.17*k(Math.floor((4.45-pz)/.28)+1,0,10),pz<1.55?-1.65:-1.65-.165*k(Math.floor((pz-1.55)/.28)+1,0,10))}else C.push(pz<1.55?1.7:1.7+.177*k(Math.floor((pz-1.55)/.28)+1,0,10),pz<1.55?-1.65:-.165*k(Math.floor((4.45-pz)/.28)+1,0,10))}
    else{const u=k((4.5-pz)/2.85),d=1-u;if(px<15.4)C.push(1.7*u,-1.65-1.65*d);else C.push(1.7+1.77*d,-1.65*u)}}
  else{C.push(0);if(ROOM[2].some(r=>px>r[0]-.4&&px<r[2]+.4&&pz>r[1]-.4&&pz<r[3]+.4))C.push(UP);if(px>1.6&&px<17&&pz>4.4&&pz<21)C.push(-3.3)}
  let b=C[0];for(const c of C)if(Math.abs(c-y)<Math.abs(b-y))b=c;return b}
