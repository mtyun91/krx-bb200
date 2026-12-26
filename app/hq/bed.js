/* 새 사옥 — 눕기와 이불. 침대에서는 이불자락을 잡아 끌어올려 덮고, 바로 눕거나 옆으로 돌아누워 잠. 이불은 상자가 아니라 천이라
   그 밑에 있는 몸(뼈의 자리)을 따라 솟고, 매트리스 가장자리에서 아래로 늘어짐. 볕 아래에서는 두 손을 머리 뒤로 하거나 배에 얹음 */
'use strict';
/* 천: 가로 QX 칸(옆으로 늘어진 데까지), 세로 QZ 줄. 높이는 GQ × GQ 눈금에서 잼. 자리는 모두 침대 기준(x 옆, y 매트리스 위, z 발치) */
const QX=22,QZ=24,GQ=27,QR=5+QZ,QC=(QX+1)*2;
class Quilt{
  constructor(a,b,c){const rows=this.rows=[[0,0],[1,0],[2,0],[3,0],[3,2],[4,2],...Array.from({length:QZ+1},(_,i)=>[4+i,1])],n=rows.length*QC,I=[],col=[a,b,c].map(h=>new THREE.Color(h)),C=new Float32Array(n*3);
    this.h=new Float32Array(GQ*GQ);this.b=new Float32Array(GQ*GQ);this.P=new Float32Array(QR*QC*3);this.N=new Float32Array(QR*QC*3);this.z=new Float32Array(QR);
    rows.forEach(([,k],r)=>{for(let q=0;q<QC;q++)col[k].toArray(C,(r*QC+q)*3);if(r+1<rows.length&&rows[r+1][0]!==rows[r][0])for(let q=0;q<QC;q++){const u=r*QC+q,v=r*QC+(q+1)%QC;I.push(u,u+QC,v,v,u+QC,v+QC)}});
    /* 양 끝을 닫음 */for(const[r,s]of[[0,1],[rows.length-1,0]])for(let q=0;q<QX;q++){const u=r*QC+q,v=r*QC+QC-1-q;s?I.push(u,u+1,v,u+1,v-1,v):I.push(u,v,u+1,u+1,v,v-1)}
    const g=this.geo=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setIndex(I);
    this.g=new THREE.Group();this.g.name='quilt';for(const m of[flat,INKP]){const o=new THREE.Mesh(g,m);o.frustumCulled=false;this.g.add(o)}}
  /* 윗면의 높이 */
  at(x,z){const o=this.o,u=K01((x+o.W)/(2*o.W))*(GQ-1),v=K01((z-o.z0)/(o.z1-o.z0))*(GQ-1),i=Math.min(GQ-2,Math.floor(u)),j=Math.min(GQ-2,Math.floor(v)),p=u-i,q=v-j,h=this.h,k=j*GQ+i;return(h[k]*(1-p)+h[k+1]*p)*(1-q)+(h[k+GQ]*(1-p)+h[k+GQ+1]*p)*q+o.t}
  /* o: W 매트리스 반폭, z0 머리 쪽 자락, z1 발치, B 천의 반폭, t 두께, C 몸 [x y z x y z 굵기 굵기] */
  fit(o){this.o=o;const{W,z0,z1,B,t,C}=o,ox=0,h=this.h,b=this.b,dx=2*W/(GQ-1),dz=(z1-z0)/(GQ-1);
    for(let j=0,n=0;j<GQ;j++)for(let i=0;i<GQ;i++,n++){const x=ox-W+i*dx,z=z0+j*dz;let y=0;for(const c of C){const ex=c[3]-c[0],ez=c[5]-c[2],l=ex*ex+ez*ez,u=l>1e-6?K01(((x-c[0])*ex+(z-c[2])*ez)/l):0,px=c[0]+ex*u-x,pz=c[2]+ez*u-z,r=c[6]+(c[7]-c[6])*u,/* 눈금 사이로 빠지는 곳이 없게 반 칸쯤 넓게 잼 */d=Math.max(0,Math.hypot(px,pz)-.026);if(d<r){const q=c[1]+(c[4]-c[1])*u+Math.sqrt(r*r-d*d);if(q>y)y=q}}b[n]=h[n]=y}
    /* 몸과 몸 사이는 팽팽하게 이어지다 매트리스로 내려앉음 */for(let s=0;s<16;s++)for(let j=0,n=0;j<GQ;j++)for(let i=0;i<GQ;i++,n++){const q=(h[i?n-1:n+1]+h[i<GQ-1?n+1:n-1]+h[j?n-GQ:n+GQ]+h[j<GQ-1?n+GQ:n-GQ])*.25-.0012-.012*h[n];h[n]=j===GQ-1?0:Math.max(b[n],q,0)}
    const P=this.P,N=this.N,Zr=this.z,ds=B/(QX/2);for(let r=0;r<QR;r++)Zr[r]=r<4?z0+r*.05:z0+.157+(z1-z0-.157)*(r-4)/QZ;
    for(let r=0;r<QR;r++){const z=Zr[r],lip=t+(r<4?.012:0)*K01((B-W)*8),R=r*QC;for(const s of[-1,1]){let x=ox,y=this.at(x,z)-t,hang=0;for(let c=0;c<=QX/2;c++){if(c){if(!hang){const y1=this.at(x+s*ds,z)-t,f=ds/Math.hypot(ds,y1-y);x+=s*ds*f;const over=Math.abs(x-ox)-W;if(over>0){hang=over;x=ox+s*(W+.006);y=Math.max(0,this.at(ox+s*W,z)-t)-over*.8}else y=this.at(x,z)-t}else{hang+=ds;y-=ds;x=ox+s*(W+.012+Math.min(.03,hang*.16)+.011*Math.sin(z*17+s*2+r*.05)*Math.min(1,hang*7))}}
        const q=(R+QX/2+s*c)*3;P[q]=x;P[q+1]=y;P[q+2]=z}}
      /* 윗면의 결로 두께만큼 밀어 아랫면과 윗면을 만듦 */for(let c=0;c<=QX;c++){const a=(R+Math.max(0,c-1))*3,e=(R+Math.min(QX,c+1))*3;let nx=-(P[e+1]-P[a+1]),ny=P[e]-P[a];const l=Math.hypot(nx,ny)||1;nx/=l;ny/=l;N[(R+c)*3]=nx;N[(R+c)*3+1]=ny}
      for(let c=0;c<=QX;c++){const q=(R+c)*3,m=(R+QC-1-c)*3,nx=N[q],ny=N[q+1],e=lip*(c===0||c===QX?.55:1);P[m]=P[q]+nx*.004;P[m+1]=P[q+1]+ny*.004;P[m+2]=Zr[r];P[q]+=nx*e;P[q+1]+=ny*e}}
    N.fill(0);for(let r=0;r<QR-1;r++)for(let c=0;c<QC;c++){const a=(r*QC+c)*3,b=((r+1)*QC+c)*3,e=(r*QC+(c+1)%QC)*3,d=((r+1)*QC+(c+1)%QC)*3,ux=P[d]-P[a],uy=P[d+1]-P[a+1],uz=P[d+2]-P[a+2],vx=P[e]-P[b],vy=P[e+1]-P[b+1],vz=P[e+2]-P[b+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const n of[a,b,e,d]){N[n]+=x;N[n+1]+=y;N[n+2]+=z}}
    const A=this.geo.attributes.position.array,D=this.geo.attributes.normal.array,/* 자락 끝의 결은 바깥으로 눕혀, 옆에서 볼 때도 윤곽선이 이어짐 */ez=r=>r?r===QR-1?.8:0:-.8;this.rows.forEach(([r],m)=>{for(let c=0;c<QC;c++){const q=(r*QC+c)*3,n=(m*QC+c)*3,e=Math.hypot(N[q],N[q+1],N[q+2])||1,x=N[q]/e,y=N[q+1]/e,z=N[q+2]/e+ez(r),l=.98/(Math.hypot(x,y,z)||1);A[n]=P[q];A[n+1]=P[q+1];A[n+2]=P[q+2];D[n]=x*l;D[n+1]=y*l;D[n+2]=z*l}});
    this.geo.attributes.position.needsUpdate=this.geo.attributes.normal.needsUpdate=true}
}
Object.assign(Person.prototype,{
  /* 누운 모습으로. k 0 앉음 → 1 다 누움 */
  recline(S_,k,dt,t){const e=k*k*(3-2*k),kk=this.k,g=this.g,s=this.seed,a=g.rotation.y,fx=Math.sin(a),fz=Math.cos(a),mix=THREE.MathUtils.lerp,H=this.hip,C=this.chest,h=this.head.rotation,bed=S_.bed,
      /* 침대 기준: x 몸의 왼쪽, y 매트리스 위, z 발 쪽 */at_=(x,y,z)=>V(g.position.x+fx*z+fz*x,g.position.y-.012+S_.h+y,g.position.z+fz*z-fx*x),dir=(x,y,z)=>V(fx*z+fz*x,y,fz*z-fx*x);this.prop();
    /* 돌아눕기: r −1 오른쪽 옆 · 0 바로 · 1 왼쪽 옆. 자는 동안 가끔 뒤척임 */const L=this.lay_??={r:0,v:0,to:0,t:5+Math.random()*8,arm:0,y:0};if(bed&&this.sitK>=1&&this.mode==='sit'){if((L.t-=dt)<=0){L.t=600+Math.random()*1100;const n=hashOf(this.id||'')%10,u=Math.random();L.to=u<(n<3?.6:.24)?0:u<.62+(n%2?.2:-.2)?1:-1;L.arm=Math.random()<.45?1:0}}else L.to=0;
    {const q=Math.min(dt,.05),w=2.3;L.v+=((L.to-L.r)*w*w-2*w*L.v)*q;L.r+=L.v*q}const w=smooth(0,1,Math.abs(L.r)),sg=L.r<0?-1:1,br=Math.sin(t*1.1+s)*.012;
    H.position.set(mix(H.position.x,-sg*w*.1/kk,e),mix(H.position.y,(S_.h+(bed?mix(.108,.146,w)*kk:S_.back?.09:.115))/kk,e),(S_.back?-.1*e:0)/kk);
    L.y=L.r*1.42*e;H.rotation.set(mix(H.rotation.x,bed?-1.555:-1.46,e),H.rotation.y*(1-e)+L.y,H.rotation.z*(1-e));C.rotation.set(mix(C.rotation.x,(bed?mix(this.sp.f?.1:.045,.15,w):S_.back)+br,e)+Math.sin(k*Math.PI)*(bed?.3:.42),C.rotation.y*(1-e),C.rotation.z*(1-e));
    const behind=!bed&&Math.sin(s*5)>0;h.set(mix(h.x,bed?mix(.42,.05,w):S_.back?.02:behind?.3:.12,e),h.y*(1-(bed?1:.3)*e),h.z*(1-e));H.updateWorldMatrix(true,false);
    /* 다리: 바로 누우면 곧게 뻗어 발끝이 바깥으로, 옆으로 누우면 무릎을 접어 포갬. 볕 아래에서는 한쪽 무릎을 세우거나 발목을 꼼 */
    const idle=!bed&&Math.sin(t*.09+s*3),ez=(q,to)=>L[q]=(L[q]||0)+(to-(L[q]||0))*Math.min(1,dt*1.6),kn=ez('kn',idle>.1?1:0),cx=ez('cx',!bed&&idle<-.45?1:0),l1=this.l1,l2=this.l2,hz=H.position.z*kk;
    this.leg.forEach(([th,sn,ft,q],i)=>{const lo=(sg>0)===!!i,up=i?kn:0,A=lo?.72:.98,B=lo?1.25:1.5,flex=at_(H.position.x*kk+sg*(l1*Math.sin(A)-l2*Math.sin(B-A))*kk,lo?.055:.135,hz+(l1*Math.cos(A)+l2*Math.cos(B-A))*kk),T_=at_(q*(.1-cx*(i?.02:.09))*kk,.055+cx*(i?0:.075),hz+(l1+l2-.012-up*.33)*kk);
      if(w>0)T_.lerp(flex,w);if(k<1)T_.lerp(ft.getWorldPosition(V()),1-e);const po=H.worldToLocal(at_(H.position.x*kk+q*.1*(1-w)+sg*w,mix(1,.12,w),hz+.35).add(V(0,0,0))).normalize();this.reach(th,sn,l1,l2,H.worldToLocal(T_),w>0?po:V(q*.1,0,1),e);
      th.updateMatrixWorld(true);const pq=sn.getWorldQuaternion(new THREE.Quaternion()).invert(),Q_=pq.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.12*(1-up),a+q*(.34-cx*.2),0,'YXZ')));if(w>0)Q_.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(.42,0,0)),w);ft.quaternion.slerp(Q_,e)});
    C.updateWorldMatrix(true,true);
    if(!bed){/* 두 손을 머리 뒤에 깍지 끼거나, 배에 얹음 */const hd=(x,y,z)=>this.headAt(V(x,y,z)),o=hd(0,0,0);for(const i of[0,1]){const q=this.arm[i][2];if(behind){this.hold2(i,hd(q*.088,.012+i*.012,-.108),e,V(q*1.5,.45,.25),'rest');this.aim(i,hd(-q*.9,.42,-.05).sub(o),hd(0,-.05,1).sub(o),e)}else{const W=C.localToWorld(V(q*.115,.115+(i?.03:0),this.tum+.035+(i?.018:0)).sub(C.position)),E=C.getWorldQuaternion(new THREE.Quaternion());this.hold2(i,W,e,V(q*.9,-.15,-1),'lap');this.aim(i,V(-q,-.32,-.06).applyQuaternion(E),V(0,-.1,-1).applyQuaternion(E),e)}}return}
    /* 이불 밑의 팔: 바로 누우면 몸 옆에 내려놓고, 옆으로 누우면 아래쪽 손은 볼 앞 베개에, 위쪽 손은 가슴 앞에 */const hx=this.head.getWorldPosition(V()).sub(g.position),nz=hx.x*fx+hx.z*fz,nx=hx.x*fz-hx.z*fx;
    for(const i of[0,1]){const q=this.arm[i][2],lo=(sg>0)===!!i,F0=dir(q*.12,0,1),F1=lo?dir(sg*.35,0,-1):dir(sg,-.05,.25),P0=V(0,-1,0),P1=lo?dir(-sg*.5,.8,0):V(0,-1,0),B=at_(q*.255*kk,.05,.005),Sd=lo?at_(nx+sg*.2,.075,nz+.115):at_(H.position.x*kk+sg*.30,.05,-.235),W=B.lerp(Sd,w),po=C.worldToLocal(C.getWorldPosition(V()).add(dir(q*(1-w)+sg*w*(lo?1:.5),mix(-.25,lo?-.4:.5,w),w*(lo?.1:.8))));this.hold2(i,W,e,po,'rest');this.aim(i,F0.lerp(F1,w),P0.lerp(P1,w).add(V(0,-.001,0)),e)}},
  /* 이불. v 0 걸터앉음 → 1 다 덮음 */
  tuck(S_,v,dt){const bed=byId(this.seat?.id),L=this.lay_;this.asleep=v>.985;if(!bed||v<.24)return;const Q=quiltOf(bed),kk=this.k,k=smooth(.55,.9,v),g=Q.g,ox=X(bed.x),oy=floorY(bed.lv)+T[bed.t].lie.h,oz=Z(bed.z),fx=Math.sin(bed.a),fz=Math.cos(bed.a),w=L?smooth(0,1,Math.abs(L.r)):0,over=L?.arm&&w<.5?1-w*2:0,mix=THREE.MathUtils.lerp,p=V();Q.by=this;/* 발목까지 마저 움직인 뒤의 뼈 자리로 잼 */this.hip.updateMatrixWorld(true);
    const lo=(n,r)=>{boneAt(this,n,p);const x=p.x-ox,z=p.z-oz;return[x*fz-z*fx,p.y-oy,x*fx+z*fz,r*kk]},cap=(m,n,r0,r1,far=1)=>{const A=lo(m,r0),B=lo(n,r1);return[A[0],A[1],A[2],...[0,1,2].map(i=>A[i]+(B[i]-A[i])*far),A[3],B[3]]},z0=mix(.39,mix(over?-.36:-.5,-.48,w),k);
    if(bed.hm||seen_(bed.lv)){const B_=[cap('th0','th1',.118,.118),cap('hip','chest',.125,.128),cap('chest','nk',.13,.118),cap('sh0','sh1',.085,.085)];for(const i of[0,1]){B_.push(cap('th'+i,'kn'+i,.095,.068),cap('kn'+i,'ft'+i,.066,.062),cap('ft'+i,'to'+i,.062,.056,1.4));if(over<.5)B_.push(cap('sh'+i,'el'+i,.075,.066),cap('el'+i,'ha'+i,.06,.044),cap('ha'+i,'op'+i,.04,.034))}
      const sig=B_.reduce((s,c)=>s+c[0]*3+c[1]*7+c[2]*5+c[3]*2+c[4]*11+c[5]*13,z0*17);if(Math.abs(sig-Q.sig)>.012){Q.sig=sig;Q.lay(k,z0,Q.C=B_)}}
    /* 두 손이 자락을 잡고 끌어올림(일어날 때는 거꾸로 걷어 냄) */const px=(this.g.position.x-ox)*fz-(this.g.position.z-oz)*fx,at_=(x,z,u)=>V(ox+fx*z+fz*x,oy+Q.at(x,z)+u,oz+fz*z-fx*x),hw=smooth(.44,.56,v)*(1-smooth(.9,.985,v));
    if(hw>0)for(const i of[0,1]){const q=this.arm[i][2];this.hold2(i,at_(px+q*.2*kk,z0+.035,.02),hw,V(q*.8,-.5,-.3),'grip');this.aim(i,V(fx,-.25,fz),V(0,-1,0),hw)}
    /* 이불 위로 내놓은 손은 배에 얹음 */if(over>0&&v>.9){const e=over*smooth(.93,1,v);for(const i of[0,1]){const q=this.arm[i][2];this.hold2(i,at_(px+q*.13*kk,i?-.15:-.2,.018+(i?.012:0)),e,this.chest.worldToLocal(this.chest.getWorldPosition(V()).add(V(fz*q,-.15,-fx*q))),'lap');this.aim(i,V(-fz*q+fx*.35,0,fx*q+fz*.35),V(0,-1,0),e)}}}
});
/* 침대마다 이불 하나. 쓰는 사람이 없으면 발치에 접혀 있음 */
const QUILTS=new Map();
Quilt.prototype.lay=function(k,z0,C){const m=THREE.MathUtils.lerp;this.k=k;this.fit({W:this.W,z0,z1:m(.91,.97,k),B:this.W+m(0,.2,smooth(0,.5,k)),t:m(.062,.032,k),C})};
function quiltOf(i){let Q=QUILTS.get(i);const hue=i.c||'';if(Q&&Q.hue!==hue){Q.g.removeFromParent();Q.geo.dispose();Q=null}if(!Q){const c=hueAt(i,'#d5ddd0');Q=new Quilt(hueAt(i,'#fbfaf6'),c,mixC(c,'#4a3732',.42));Q.hue=hue;Q.W=i.t==='bed'?.735:.455;Q.sig=9e9;Q.lay(0,.39,[]);QUILTS.set(i,Q);(i.box||scene).add(Q.g)}return Q}
/* 침대가 옮겨지거나 치워지면 이불도 따라감 */
function bedsRun(L=items){for(const i of L){if(!T[i.t].lie?.bed)continue;const on=i.hm||seen_(i.lv)&&!held?.ids.has(i.id),Q=on||QUILTS.has(i)?quiltOf(i):null;if(!Q)continue;Q.g.visible=!!on;if(!on)continue;/* 사람이 빠져나간 자리는 폭 꺼짐 */if(Q.by)Q.air=1;else if(Q.air>0){Q.air=Q.k?0:Math.max(0,Q.air-.045);Q.sig=9e9;Q.lay(0,.39,Q.air?Q.C.map(c=>c.map((v,i)=>i===1||i===4||i>5?v*Q.air:v)):[])}Q.by=null;Q.g.position.set(X(i.x),floorY(i.lv)+T[i.t].lie.h,Z(i.z));Q.g.rotation.y=i.a}
  if(L===items)for(const[i,Q]of QUILTS)if(!i.hm&&!items.includes(i)){Q.g.removeFromParent();Q.geo.dispose();QUILTS.delete(i)}}
/* 잠옷: 부드러운 위아래 한 벌과 실내화 */
const NITE_=['#e4dccd','#c6d1ca','#c9d2dc','#d8cbc2','#b8c3cd','#dfd3c0'];
const sleepOf=(sp,id)=>{const h=hashOf(id+'n'),c=NITE_[h%NITE_.length];return{...sp,top:h%5<3?'shirtL':'tee',tc:c,bot:sp.f?'wide':'slacks',bc:c,ic:c,shoe:'slip',sc:'#f1ebdf',hat:'-',in:0,outer:undefined}};
/* 벗어 둔 신발 한 켤레. at: 발마다 [x, z, 방향]. 몸의 모양에서 신발만 떼어 바닥에 놓음 */
function shoePair(p,lv,at){const[nv,ni,lv_,li]=p.shoeN||[],L=[];p.g.traverse(o=>{if(o.isSkinnedMesh)L.push(o)});if(!nv)return null;const B=tailor.BN,K=p.skin.boneInverses.map(m=>m.clone().invert()),ft=[0,1].map(i=>K[B.indexOf('ft'+i)].elements),g=new THREE.Group();g.name='shoes';g.position.set(X(0),floorY(lv)+.006,Z(0));
  for(const[m,n,k]of[[L[0],nv,ni],[L[2],lv_,li]]){const q=new THREE.BufferGeometry(),A=m.geometry.attributes,P=new Float32Array(n*3),N=new Float32Array(n*3);for(let v=0;v<n;v++){const i=A.position.getX(v)>0?1:0,M=ft[i],w=at[i][2]-Math.atan2(M[8],M[10]),c=Math.cos(w),s=Math.sin(w),x=(A.position.getX(v)-M[12])*p.k,z=(A.position.getZ(v)-M[14])*p.k,a=A.normal.getX(v),b=A.normal.getZ(v);P[v*3]=at[i][0]-X(0)+x*c+z*s;P[v*3+1]=(A.position.getY(v)+p.sole_)*p.k;P[v*3+2]=at[i][1]-Z(0)-x*s+z*c;N[v*3]=a*c+b*s;N[v*3+1]=A.normal.getY(v);N[v*3+2]=-a*s+b*c}
    q.setAttribute('position',new THREE.BufferAttribute(P,3));q.setAttribute('normal',new THREE.BufferAttribute(N,3));q.setAttribute('color',new THREE.BufferAttribute(A.color.array.slice(0,n*3),3));q.setAttribute('sink',new THREE.BufferAttribute(A.sink.array.slice(0,n),1));q.setIndex(new THREE.BufferAttribute(m.geometry.index.array.slice(0,k),1));if(m===L[0])g.add(new THREE.Mesh(q,skirtM),new THREE.Mesh(q,INKP));else g.add(new THREE.Mesh(q,penM))}return g}
/* 안경은 머리맡 협탁에 */
function specsOn(p,bed){const c=solidHead(p.sp.pic)&&FACES[p.sp.pic]?.glass&&headRaw(p.sp.pic);if(!c)return null;const h=spin({x:0,z:-.72},bed.x,bed.z,bed.a),n=items.filter(i=>i.t==='night'&&i.lv===bed.lv&&Math.hypot(i.x-h.x,i.z-h.z)<1.3)[0];if(!n)return null;const q=headTex(p.sp.pic),m=p.faceM.geometry.clone();m.setIndex(new THREE.BufferAttribute(specs_(c).on,1));const g=new THREE.Group(),A=m.attributes.position;let y=9,z=0,k=0;for(const v of new Set(m.index.array)){y=Math.min(y,A.getY(v));z+=A.getZ(v);k++}const M=headMat(q.t,p.sp,c),b=new THREE.Mesh(m,M),e=new THREE.Mesh(m,headInk(q.t,M.userData.u)),s=p.head.scale.x*p.k,o=(h.x-n.x)*Math.cos(n.a)-(h.z-n.z)*Math.sin(n.a),r=spin({x:Math.sign(o)*.1,z:.02},n.x,n.z,n.a);for(const w of[b,e])w.position.set(0,-y,-z/Math.max(1,k));g.add(b,e);g.scale.setScalar(s);g.position.set(X(r.x),floorY(n.lv)+TOP.night+.004,Z(r.z));g.rotation.y=n.a+Math.sign(o)*.3;return g}
/* 안경만 · 안경을 뺀 머리의 면 */
const specs_=c=>c.sp_??=(()=>{const on=[],off=[];for(let i=0;i<c.I.length;i+=3){const T=[c.I[i],c.I[i+1],c.I[i+2]];(T.every(v=>v>=c.r1&&v<c.r2)?on:off).push(...T)}const F=c.I.constructor;return{on:F.from(on),off:F.from(off)}})();
/* 누울 때는 신발을 벗어 옆에 두고, 침대에서는 안경도 벗음. 몸을 새로 짓는 일이라 tick 앞에서만 부름 */
function barefoot(p){const i=p.seat&&p.sitK>0&&byId(p.seat.id),L=i&&T[i.t].lie,on=!!(L&&!L_flat(i)&&p.sitK>(L.bed?.2:.28))||!!p.mat_,bed=!!(L?.bed&&p.sitK>.2),B=p.doff;if(!on&&!B)return;
  if(on&&(p.sp.shoe!=='bare'||bed&&p.sp.spec!==0&&FACES[p.sp.pic]?.glass&&solidHead(p.sp.pic))){const O=p.doff??={shoe:'bare',g:null,e:null,lv:i?.lv??p.lvNow()};if(p.sp.shoe!=='bare'){O.shoe=p.sp.shoe;p.g.updateMatrixWorld(true);const at=O.now||[0,1].map(n=>{const e=p.skin.bones[tailor.BN.indexOf('ft'+n)].matrixWorld.elements;return[e[12],e[14],Math.atan2(e[8],e[10])]});O.now=at;if(O.g)O.g.removeFromParent();O.g=shoePair(p,O.lv,at);if(O.g)(i?.box||scene).add(O.g)}
    if(bed&&!O.e){O.e=specsOn(p,i);if(O.e)(i.box||scene).add(O.e)}p.redress({...p.sp,shoe:'bare',spec:bed?0:p.sp.spec})}
  else if(!on){const own=p.sp.shoe==='bare';pickUp(p);if(own)p.redress({...p.sp,shoe:B.shoe,spec:undefined})}}
const L_flat=i=>T[i.t].flat,pickUp=p=>{const B=p.doff;p.doff=null;if(B)for(const g of[B.g,B.e])if(g){g.removeFromParent();g.traverse(m=>m.geometry?.dispose())}};
/* 자다가 바로 일하는 사람으로 바뀔 때 */const unbed=p=>{const on=p.nite||p.doff;pickUp(p);p.mat_=null;if(on)p.suit(false)};
Object.assign(Person.prototype,{
  redress(sp){this.pm=this.pm0=this.hb_=null;this.pk=undefined;this.dress(sp)},
  /* 꾸미기에서 얼굴이나 옷이 바뀌면, 지금 차림(잠옷 · 수영복 · 외투) 그대로 다시 지음 */
  again(sp){const e=this.doff?.e;if(e){e.removeFromParent();this.doff.e=null}if(this.nite||this.wet)this.suit(this.nite?'bed':true);else if(this.coat)this.outer(true);else this.dress(sp)},
  /* 돗자리: 가장자리에서 신발을 벗어 두고 맨발로 올라가 앉음. 나올 때는 그 자리에서 다시 신음 */
  matOn(i){const D=T[i.t],s={id:i.id,n:0},at_=(x,z)=>{const q=spin({x,z},i.x,i.z,i.a);return[q.x,q.z]},P=at_(-.04,.3),E=[at_(-.04,D.d/2+.24),at_(-D.w/2-.24,.3),at_(D.w/2+.24,.4)].find(q=>this.clear_(i,...q));if(!E)return false;const a=Math.atan2(P[0]-E[0],P[1]-E[1]);
    if(!this.goTo(i.lv,E,()=>{this.want=null;if(taken(s,this)||!pleasant()){this.stay('idle',null,1);return}this.stay('idle',a,.8);this.todo=[()=>{this.mat_={lv:i.lv,at:E};this.stay('idle',a,.6);return true},()=>this.goTo(i.lv,P,()=>{if(taken(s,this)||!this.sitOn(s))this.stay('idle',null,1);else this.left=45+rnd()*50})]}))return false;this.want=s;return true},
  matOff(){const m=this.mat_,go=()=>{this.mat_=null;this.stay('idle',null,.7)};if(this.lvNow()===m.lv&&this.goTo(m.lv,m.at,go))return true;go();return true},
  /* 잠옷으로 갈아입으러. 탈의실이 비지 않으면 조금 기다림 */
  nightly(){const b=this.booth();if(b&&this.goTo(b.i.lv,b.q,()=>this.change(b.i,'bed',()=>{if(!this.do_sleep()&&!this.do_nap())this.stay('idle',null,1)}))){this.spot=b.i.id;this.wait_=0;return true}if((this.wait_=(this.wait_||0)+1)<30&&items.some(i=>i.t==='booth')){this.stay('idle',null,2.5);return true}this.wait_=0;return false}
});
/* 밤에 화면을 켜면 잘 시간인 사람은 이미 침대에 누워 있음 */
function abed(){for(const p of folk){if(p.away||!drowsy(p))continue;const i=items.find(i=>T[i.t].lie?.bed&&!taken({id:i.id,n:0},p));if(!i)break;p.unpair();p.suit('bed');p.sitOn({id:i.id,n:0},true);const S=p.seatAt(),R=S.rim,f=R.A||.37,at=[0,1].map(n=>{const q=n?1:-1,c=Math.cos(R.a),s=Math.sin(R.a);return[R.x+s*f+c*q*.1,R.z+c*f-s*q*.1,R.a+q*.12]});p.doff={shoe:'bare',g:null,e:null,lv:i.lv,now:at};p.slept=true;p.left=60+rnd()*600}}
