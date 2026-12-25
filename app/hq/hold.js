/* 새 사옥 — 손에 드는 것.
   물건마다 손바닥에 놓이는 자리가 있음. 물건이 있을 곳과 세운 방향을 정하면 손과 손목, 팔이 거기에 맞춰짐.
   [엄지 쪽, 손가락 쪽, 손바닥 쪽] 으로 적음: y 물건의 위, z 물건의 앞, o 손목에서 물건 가운데까지.
   o 와 손가락 굽힘(poise.js GRIP)은 남녀 손 모두 물건을 뚫지 않고 닿도록 셈으로 찾은 값. 손이 크면 o 도 그만큼 멀어짐 */
'use strict';
const FL=a=>[Math.sin(a),Math.cos(a),0],HELD={cup:{y:[1,0,0],z:[0,1,0],o:[.008,.084,.056]},bottle:{y:[1,0,0],z:[0,1,0],o:[.031,.084,.055],how:'cup'},phone:{y:FL(1.02),z:[0,0,1],o:[.01,.121,.032]},paper:{y:FL(1.3),z:[0,0,1],o:[.059,.176,.033]},book:{y:FL(.75),z:[0,0,1],o:[-.044,.188,.019]},can:{y:[0,-1,0],z:[1,0,0],o:[-.011,.059,.029],how:'grip'},bread:{y:[.3,.2,.93],z:[1,0,0],o:[.013,.136,.06],how:'pinch'},porta:{y:[0,-1,0],z:[1,0,0],o:[0,.062,.03],how:'grip'},tip:{y:[0,1,0],z:[0,0,1],o:[.018,.158,0],how:'point'}};
/* 물건의 모양. 가운데가 원점, 위가 y, 보는 면이 z */
const MADE={
  /* 빈 잔 · 담긴 커피 · 커피 내리는 손잡이 */cup(b){b.tube(.029,.078,0,-.035,0,'#fbf9f3',.036,20);b.tube(.0315,.0006,0,.0431,0,'#e4dccb',.0315,20)},
  joe(b){b.tube(.0315,.0012,0,.0434,0,'#6b4630',.0315,20)},
  porta(b){const o=at(b,0,0,0);o.rod(0,0,-.055,0,0,.06,.0125,'#4a5150');o.tube(.036,.03,0,-.01,.095,'#c3caca')},
  bottle(b){b.tube(.03,.13,0,-.06,0,'#a9c3a0');b.tube(.013,.05,0,.07,0,'#a9c3a0');b.tube(.015,.012,0,.118,0,'#f4f3ee')},
  phone(b){b.box(.073,.151,.0085,0,-.0755,0,'#3c4043');b.box(.066,.142,.001,0,-.071,.0047,'@#dfe9ea',0);for(let i=0;i<5;i++)b.box(i%2?.036:.05,.0065,.0006,i%2?-.008:0,.042-i*.02,.0055,i%2?'#a9bcbf':'#c3d2d3',0);b.box(.022,.024,.003,-.019,.044,-.0055,'#565b5f')},
  paper(b){/* 얇은 종이라 뒷면도 앞면만큼 밝음 */for(let i=0;i<2;i++){const q=new THREE.BoxGeometry(.21,.297,.0016),n=q.attributes.normal;for(let j=0;j<n.count;j++)n.setXYZ(j,0,0,1);b.add(q,new THREE.Matrix4().setPosition(i*.004,-i*.003,-i*.002),i?'#f1f0ea':'#fbfaf5')}b.box(.1,.008,.0006,-.03,.112,.0012,'#6f8791',0);for(let i=0;i<8;i++)b.box(i%3===2?.1:.155,.0045,.0006,i%3===2?-.0275:0,.085-i*.019,.0012,'#b6c1c4',0);b.box(.155,.062,.0006,0,-.128,.0012,'#dfe6e4',0)},
  book(b){for(const s of[-1,1]){const M=(x,y,z,o=0)=>new THREE.Matrix4().makeRotationY(-s*.2).multiply(new THREE.Matrix4().makeTranslation(s*x,y,z+o));b.add(new THREE.BoxGeometry(.148,.21,.004),M(.075,0,-.006),'#8c9a86');b.add(new THREE.BoxGeometry(.138,.198,.011),M(.071,0,.002),'#fbfaf5');for(let i=0;i<9;i++)b.add(new THREE.BoxGeometry(i%4===3?.07:.106,.0035,.0006),M(i%4===3?.053:.071,.072-i*.018,.0082),'#bcc4c1',0)}},
  can(b){b.tube(.082,.15,0,-.232,0,'#a9c3a0',.072,20);b.add(new THREE.CylinderGeometry(.011,.017,.25,10),new THREE.Matrix4().makeRotationX(.92).setPosition(0,-.118,.165),'#a9c3a0',30);b.add(new THREE.CylinderGeometry(.03,.012,.025,14),new THREE.Matrix4().makeRotationX(.92).setPosition(0,-.04,.268),'#a9c3a0',30);b.add(new THREE.TorusGeometry(.066,.0085,8,20,Math.PI),new THREE.Matrix4().makeRotationY(Math.PI/2).setPosition(0,-.078,0),'#8aa583',0)},
  bread(b){b.add(new THREE.SphereGeometry(.05,18,12).scale(1.05,.62,.8),new THREE.Matrix4(),'#c89a62',0);for(const x of[-.02,0,.02])b.add(new THREE.BoxGeometry(.004,.004,.045),new THREE.Matrix4().makeRotationY(.5).setPosition(x,.0295,0),'#e7c795',0)}
};
const EL=new THREE.Quaternion(),HQ=new THREE.Quaternion();
Object.assign(Person.prototype,{
  /* 몸 기준 [앞, 오른쪽, 위] 방향을 세상 방향으로 */
  dir(f,r,u){const a=this.g.rotation.y;return V(Math.sin(a)*f-Math.cos(a)*r,u,Math.cos(a)*f+Math.sin(a)*r)},
  /* 이 사람 손에서 물건 가운데가 놓이는 자리 */
  palmAt(kind){const o=HELD[kind].o,n=this.hn;return[o[0]*n,o[1]*n,o[2]+(n-1)*.014]},
  attach(i,kind){const b=new Batch(),H=HELD[kind],s=this.arm[i][2],v=q=>V(-s*q[0],-q[1],-q[2]),y=v(H.y).normalize(),z=v(H.z),x=V().crossVectors(y,z).normalize();MADE[kind](b);const m=b.build();m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,V().crossVectors(x,y)));m.position.copy(v(this.palmAt(kind)));this.arm[i][3].add(m);return m},
  /* 왼손에 드는 것은 한 장면의 끝에서 한 번만 바꿈 */
  prop(kind){this.pn=kind},
  take(kind){if(this.pk===kind||kind===undefined&&this.mode==='use'&&(this.pk==='bread'||this.pk==='bottle'))return;this.pk=kind;if(this.pm){this.arm[1][3].remove(this.pm);this.pm.traverse(m=>m.geometry?.dispose());this.pm=null}if(kind)this.pm=this.attach(1,kind)},
  /* 손의 방향: F 손가락이 가는 쪽, P 손바닥이 보는 쪽 */
  aim(i,F,P,k){if(k<=.001)return;const y=F.clone().normalize().negate(),z=P.clone().addScaledVector(y,-P.dot(y)).normalize().negate(),[,el,,ha]=this.arm[i];el.updateWorldMatrix(true,false);ha.quaternion.slerp(el.getWorldQuaternion(EL).invert().multiply(HQ.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(y,z),y,z))),k)},
  /* 물건 가운데를 C 에 두고 쥠 */
  wristAt(i,kind,C,F,P){const f=F.clone().normalize(),p=P.clone().addScaledVector(f,-P.dot(f)).normalize(),[a,b,c]=this.palmAt(kind);return C.clone().addScaledVector(V().crossVectors(f,p),a*this.k*this.arm[i][2]).addScaledVector(f,-b*this.k).addScaledVector(p,-c*this.k)},
  grab(i,kind,C,F,P,k,how,pole){if(k<=.001)return;this.hold2(i,this.wristAt(i,kind,C,F,P),k,pole||V(this.arm[i][2]*.55,-1,-.35),how||HELD[kind].how||kind);this.aim(i,F,P,k)},
  /* 세워 쥐는 것(잔 · 병 · 물뿌리개): U 엄지 쪽, F 손가락이 갈 만한 쪽 */
  grip(i,kind,C,U,F,k,how,pole){const u=U.clone().normalize(),f=F.clone().addScaledVector(u,-F.dot(u)).normalize();this.grab(i,kind,C,f,V().crossVectors(u,f).multiplyScalar(-this.arm[i][2]),k,how,pole)},
  /* 펼쳐 드는 것(휴대폰 · 서류 · 책): N 보는 면의 방향, L 물건의 위쪽 */
  spread(i,kind,C,N,L,k,how,pole){const n=N.clone().normalize(),l=L.clone().addScaledVector(n,-L.dot(n)).normalize(),[a,b]=HELD[kind].y;this.grab(i,kind,C,l.clone().multiplyScalar(b).addScaledVector(V().crossVectors(n,l),-this.arm[i][2]*a),n,k,how,pole)},
  /* 오른손의 잔: C 에 들고 있다가 가끔 입으로 가져가 기울임 */
  mug(C,k,sip){if(k<=.01)return;const e=sip*sip*(3-2*sip);this.sup=e*k;const q=.12+.62*smooth(.55,1,e),U=this.dir(-Math.sin(q),0,Math.cos(q)),M=this.headAt(V(0,-.018,.088)).addScaledVector(U,-.043*this.k).addScaledVector(this.dir(-Math.cos(q),0,-Math.sin(q)),-.034*this.k),u=V(0,1,0).lerp(U,e);this.grip(0,'cup',C.clone().lerp(M,e),u,this.dir(.86-.42*e,-.5-.34*e,.05),k,undefined,V(-.55+.33*e,-1,-.35+.5*e));this.head.rotation.x-=.14*e*k},
  /* 두 손의 책과 한 손의 서류 */
  reads(C,k){const N=this.dir(-.7,0,.72),L=this.dir(.72,0,.7);for(const i of[1,0])this.spread(i,'book',C,N,L,k)},
  /* 휴대폰을 얼굴 앞에 듦. u 0 주머니 · 1 눈앞, tap 다른 손가락으로 넘기는 정도 */
  scan(C,k,u=1,tap=0,t=0){if(k<=.01)return;const n=this.headAt(V(0,.05,.06)).sub(C).normalize(),L=this.dir(.42,-.1,1),l=L.addScaledVector(n,-L.dot(n)).normalize(),[a,b]=HELD.phone.y,F=l.clone().multiplyScalar(b).addScaledVector(V().crossVectors(n,l),-a);this.grab(1,'phone',C,this.dir(.12,.05,-1).lerp(F,u),this.dir(0,1,.05).lerp(n,u),k,undefined,V(.42,-1,-.2));
    if(tap>.01){const q=t*1.6+this.seed,w=Math.sin(q)>.2?Math.sin(q*2.2):0,x=V().crossVectors(l,n);this.grab(0,'tip',C.clone().addScaledVector(n,.012+.02*(1-Math.abs(w))).addScaledVector(l,-.02+w*.022).addScaledVector(x,.008),/* 손목은 휴대폰 아래 오른쪽에서 낮게 */n.clone().multiplyScalar(-.46).addScaledVector(x,-.5).addScaledVector(l,.72),n.clone().multiplyScalar(-.85).addScaledVector(l,-.3).addScaledVector(x,-.35),tap*k,undefined,V(-.3,-1,-.2))}},
  /* 귀에 댄 전화 */
  calling(dt,t){const on=!!this.tel&&!this.path,k=this.cl=(this.cl||0)+((on?1:0)-(this.cl||0))*Math.min(1,dt*3);if(k<.02||this.asleep)return;const s=this.arm[1][2],C=this.headAt(V(s*.098,-.03,.032));this.prop(on?'phone':undefined);this.spread(1,'phone',C,this.headAt(V(0,-.034,.036)).sub(C),this.headAt(V(s*.104,.05,-.012)).sub(C),k,undefined,V(s*.42,-1,.3));this.head.rotation.x+=Math.max(0,Math.sin(t*2.3))*.06*k}
});
