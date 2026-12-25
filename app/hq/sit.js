/* 새 사옥 — 앉고 일어서기.
   의자마다 앞턱을 재어 두고, 그 앞에 발을 디딘 채 엉덩이를 뒤로 빼며 내려앉음. 일어설 때는 몸을 먼저 숙이고 디딘 자리에서 그대로 일어섬.
   디딘 발은 미끄러지지 않고, 옮길 때는 들어서 옮김. 손은 허벅지나 팔걸이를 따라가고, 치맛자락은 방석 위나 앞에 얹힘 */
'use strict';
const EDGE={};
/* 물건 o 의 네모까지 거리, 그 둘레의 물건들 */const gapOf=(o,x,z)=>{const c=Math.cos(o.a),s=Math.sin(o.a),u=x-o.x,v=z-o.z;return Math.hypot(Math.max(0,Math.abs(u*c-v*s)-T[o.t].w/2),Math.max(0,Math.abs(u*s+v*c)-T[o.t].d/2))},nigh=(lv,x,z,f)=>items.filter(o=>o.lv===lv&&!T[o.t].flat&&Math.hypot(o.x-x,o.z-z)<3.6&&!(T[o.t].top&&perch(o))&&f(o));
/* 자리의 앞턱. A 발목과 Q 무릎을 둘 거리(앉는 점에서 앞으로), F 높이마다 앞으로 나온 끝, T 앞뒤마다 윗면 높이 */
function edgeOf(t,n=0){const K=t+'.'+n;if(EDGE[K])return EDGE[K];const d=T[t].sit[n],s=shape(t).p,c=Math.cos(d.a||0),e=Math.sin(d.a||0),q=.03,N=Math.ceil((d.h+.03)/q),M=32,F=new Float32Array(N).fill(-9),U_=new Float32Array(M).fill(-9),/* 앉은 넓적다리 양옆의 빈 너비 [오른쪽, 왼쪽] */S_=[9,9],cut=(P,k,v,g)=>{const o=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],x=(a[k]-v)*g,y=(b[k]-v)*g;if(x>=0)o.push(a);if(x>=0!==y>=0){const w=x/(x-y);o.push(a.map((m,j)=>m+(b[j]-m)*w))}}return o};
  for(let i=0;i<s.length;i+=9){let P=[0,3,6].map(k=>{const x=s[i+k]-d.x,z=s[i+k+2]-d.z;return[x*c-z*e,s[i+k+1],x*e+z*c]});for(const p of cut(cut(cut(cut(P,2,0,1),2,.42,-1),1,d.h-.05,1),1,d.h+.08,-1))if(Math.abs(p[0])>.16)S_[p[0]<0?0:1]=Math.min(S_[p[0]<0?0:1],Math.abs(p[0]));P=cut(cut(P,0,-.2,1),0,.2,-1);if(!P.length)continue;const lo=Math.min(...P.map(p=>p[1])),hi=Math.max(...P.map(p=>p[1]));for(let j=Math.max(0,lo/q|0);j<N&&j*q<=hi;j++)for(const p of cut(cut(P,1,j*q,1),1,(j+1)*q,-1))F[j]=Math.max(F[j],p[2]);
    P=cut(P,1,d.h,-1);for(let j=0;j<M&&P.length;j++)for(const p of cut(cut(P,2,j*.04-.64,1),2,j*.04-.6,-1))U_[j]=Math.max(U_[j],p[1])}
  const m=(a,b)=>{let v=-9;for(let j=0;j<N;j++)if((j+.5)*q>=a&&(j+.5)*q<b)v=Math.max(v,F[j]);return v},A=Math.max(d.far||0,.36,m(0,.11)+.085,m(.11,d.h-.14)+.062,m(d.h-.14,d.h-.02)+.075);/* 앞턱에 걸린 천은 그 아래로도 앞에 늘어짐 */for(let j=N-2;j>=0;j--)F[j]=Math.max(F[j],F[j+1]);
  return EDGE[K]={A,Q:Math.max(m(.11,d.h-.14)+.06,m(d.h-.14,d.h-.02)+.062),F,T:U_,S:S_,h:d.h}}
/* 윗면 높이 h, 앞으로 b 뒤로 a 만큼 나온 턱 */const ledge=(h,a,b)=>({h:h+.1,T:Array.from({length:32},(_,j)=>{const f=j*.04-.62;return f>-a&&f<b?h:-9}),F:Array(24).fill(b)});
Object.assign(Person.prototype,{
  /* 넓적다리가 짧은 사람은 오금이 앞턱에 닿지 않게 그만큼 앞에 걸터앉음(w) */
  edge_(t,n){const h=T[t].sit[n].h,E=edgeOf(t,n),fat=Math.max(0,this.lap-.105)*.7*this.k,w=K_(E.Q+fat-this.l1*this.k,0,.14);return{A:Math.max(E.A+fat-w,.3),E,w,h:h+fat*.5}},
  /* 서 있을 만한 자리인지: 다른 물건에서 .2 넘게 떨어짐 */clear_(i,x,z){return!nigh(i.lv,x,z,o=>o!==i&&gapOf(o,x,z)<.2).length&&room(i.lv,x,z)>.1},
  /* 앉은 모습. e 내려앉은 만큼, L 숙인 만큼, B 앉은 자세가 잡힌 만큼 */
  settle(S_,e,dt,t,L=0,B=e){
    const K=THREE.MathUtils,g=this.g,s=this.seed,kk=this.k,u=this.sitK,fy=g.position.y,a=g.rotation.y,fx=Math.sin(a),fz=Math.cos(a),rx=-fz,rz=fx; /* 오른쪽 = (rx,rz) */
    const at_=(f,r,y)=>V(g.position.x+fx*f+rx*r,fy+y,g.position.z+fz*f+rz*r);
    const c_=Math.sin(S_.a),d_=Math.cos(S_.a),foot_=(f,r)=>[S_.x+c_*f-d_*r,S_.z+d_*f+c_*r];/* 발은 의자를 기준으로 놓음 */
    const desk=this.desk,ac=this.act;ac.t-=dt;
    if(ac.t<=0){const u=rnd();if(!desk){ac.k=['rest','phone','look'][u*3|0];ac.t=5+rnd()*8}else if(ac.k==='type'){ac.k=u<.6?'mouse':u<.8?'think':u<.92?'lean':'sip';ac.t={mouse:3+rnd()*4,think:3+rnd()*2.5,lean:2.6+rnd()*2,sip:3}[ac.k]}else{ac.k='type';ac.t=5+rnd()*9}}
    const W=ac.w,go=(n,v)=>W[n]=(W[n]||0)+((ac.k===n?1:0)-(W[n]||0))*Math.min(1,dt*3.6);for(const n of['type','mouse','think','lean','sip','rest','phone','look'])go(n);
    const LS=this.lounge(S_,dt),le=LS.e||0,fw=LS.s==='fwd'?le:0,sl_=desk?0:(S_.rec||0)*(LS.s==='fwd'||LS.s==='apart'?1-le:1)*B;/* 의자를 밀고 당기는 동안은 팔걸이를 짚고, 다 들어간 뒤에 손을 올림 */const rk=this.cs?u<1?0:E3(S_.ring?this.cs.r*2.2-.1:this.cs.r*1.6-.6):1,armX=(ROLL[byId(this.seat?.id)?.t]?.arm||0)*kk,up_=this.cs?rk:smooth(.72,1,u),roll=this.cs&&!S_.ring&&this.cs.r>0&&this.cs.r<1?Math.sin(Math.PI*this.cs.r)+1e-4:0;const lean=W.lean||0,th=(W.think||0)*up_,ty=(W.type||0)*up_,mo=(W.mouse||0)*up_;
    this.hip.position.set(this.hx||0,K.lerp(this.hy??this.up,(S_.h+.012)/kk,e),0);this.hip.rotation.set(-sl_*.45+L*.16,Math.sin(t*.23+s)*.03*B,this.hr||0);
    this.chest.rotation.x=K.lerp(this.chest.rotation.x,(desk?.09-lean*.24+th*.03:-.06-sl_*.6+fw*.62+(LS.s==='apart'?le*.12:0))+Math.sin(t*1.35+s)*.014,B)+L*.5;this.chest.rotation.y=((this.ne?.y||0)*.13+Math.sin(t*.31+s)*.02-mo*.06)*B;this.chest.rotation.z=Math.sin(t*.19+s)*.018*B;
    /* 숙여도 팔은 아래로 늘어짐 */if(u<1)for(const[sh]of this.arm)sh.rotation.x-=(this.chest.rotation.x+this.hip.rotation.x)*.85;
    {const h=this.head.rotation,f=desk||this.guest?0:(W.phone||0)*B;h.set(h.x*(1-f)+f*.44-lean*.06*B-L*.12+(this.guest?Math.max(0,Math.sin(t*2.1+s))*.05:0),K.lerp(h.y+gcOf(this),h.y*(1-f)-this.chest.rotation.y,B),0)}
    this.head.rotation.x-=(this.chest.rotation.x+this.hip.rotation.x)*Math.max(desk?0:.85*B*(1-(W.phone||0)*.5),Math.min(.7,L));
    /* 발은 바닥(또는 발받이)에 닿음 */
    this.hip.updateWorldMatrix(true,false);const A=S_.A,F_=S_.ft,tap=Math.max(0,Math.sin(t*5+s))*(Math.sin(t*.17+s)>.8?.02:0),habit=Math.sin(s*7)>.35&&!S_.ring?(s%2<1?0:1):-1,/* 높은 의자: 두 발을 들고(1.5) 몸을 돌린 뒤 발받이에 올림(3). 일어설 때는 거꾸로 */rt=!S_.ring||u<=.94?0:this.cs?(this.mode==='sit'||this.cs.r>0?1.5:0):this.mode==='sit'?3:1.5,rg=this.rg=S_.ring?K.clamp(rt,(this.rg||0)-dt*2,(this.rg||0)+dt*2):0;
    this.leg.forEach(([a1,b1,ft,q],i)=>{const C_=le>0&&this.crossed(i,S_),air=C_&&C_[2]!=null,P=C_&&!air?foot_(C_[0]*kk,C_[1]*kk):foot_(A+(i===habit?.05:0),-q*(this.side+.02)*kk),o=this.plant(i,P[0],P[1],S_.a+(C_&&!air?C_[5]:q*.08),dt,F_?-1e-4:u<1?.24:roll>0?-roll*(.012+Math.max(0,Math.sin(this.cs.r*13+i*Math.PI))*.03):.03),T_=V(o.x,o.y+this.ank*kk,o.z),po=V(q*K.lerp(.05,.12,e),K.lerp(.05,.25,e),1);
      if(C_){if(air)T_.lerp(at_((C_[0]+.12*Math.sin(Math.PI*le))*kk,C_[1]*kk,C_[2]>.1?C_[2]:C_[2]+this.ank*kk),le);po.lerp(V(...C_[3]),le)}
      if(rg>0){const w=E3(rg-i*.5),v=E3(rg-1.5-i*.5);T_.lerp(at_(.37*kk,-q*.09*kk,.2+this.ank*kk),w);T_.lerp(at_(.24*kk,-q*.1*kk,S_.ring+(.02+this.ank)*kk),v)}
      if(F_){const[f,y,w]=F_(i);T_.lerp(at_(f*kk,-q*.1*kk,y+this.ank*kk),w);/* 든 다리의 무릎은 옆으로 벌어지지 않고 위로 */po.lerp(V(q*.05,1,.25),w)}const T0=this.hip.worldToLocal(T_);this.reach(a1,b1,this.l1,this.l2,T0,po,1);a1.updateMatrixWorld(true);/* 팔걸이가 있는 자리에서는 무릎을 그 안쪽까지만 벌림 */if(le>0&&S_.E?.S?.[i]<.5)for(let n=0,w=S_.E.S[i]-this.lap*.86*kk;n<6;n++){const v=b1.getWorldPosition(V());if(q*((v.x-S_.x)*d_-(v.z-S_.z)*c_)<=w)break;po.x*=.6;this.reach(a1,b1,this.l1,this.l2,T0,po,1);a1.updateMatrixWorld(true)}const pq=b1.getWorldQuaternion(new THREE.Quaternion()).invert(),Q_=pq.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(i&&tap&&!le&&u>=1?-tap*8:0,o.r,0,'YXZ')));if(C_&&C_[4])Q_.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(C_[4]+Math.sin(t*1.1+s)*.05,0,0)),le);ft.quaternion.copy(Q_);this.toe[i].rotation.x=0});
    /* 손 */
    if(!desk||up_<1)for(const i of[0,1])this.brace(i,S_,armX,1-rk);
    if(desk){const n=t*1.0+s*10,burst=K.smoothstep(Math.sin(n*.9)+Math.sin(n*.37)*.6,-.55,-.1)*ty,ed=.36,/* 책상 높이. 손목은 손끝이 자판 위에, 손바닥이 마우스 위에 닿는 자리 */tp=this.pane?.who===this&&this.pane.m?.y||.76,/* 사람은 바닥에서 .012 떠 있음 */hn=this.hn*kk;/* 마우스: 손을 떼면 그 자리에 놓여 있고, 다시 쥐면 거기서부터 움직임 */{const M_=this.mus??=[0,0,0,s*3];M_[2]=mo;if(mo>.9)M_[3]+=dt*(.35+1.1*Math.max(0,Math.sin(t*.8+s*7)));M_[0]=Math.sin(M_[3]*1.3)*.035+Math.sin(M_[3]*.7)*.02;M_[1]=Math.sin(M_[3]*1.05+1)*.028;M_[4]=mo>.5?Math.max(0,Math.sin(n*2.1)-.94)*4:0}this.keyn=burst*up_;
      for(const i of[0,1]){const q=this.arm[i][2],r=-q; /* s=+1 은 왼쪽(+x) */ let f=ed-.133*hn,x=r*(.085+Math.sin(n*(1.7+i*.4)+i*2)*.028*burst),y=tp+.005+.053*hn+Math.max(0,Math.sin(n*3.1+i*3))*.005*burst;
        if(i===0){const[mx,mf]=this.mus;x=K.lerp(x,.31+mx+(.003+.094*Math.sin(this.mus[5]||0))*hn,mo);f=K.lerp(f,ed-.005+mf-.094*hn,mo);y=K.lerp(y,tp+.04+(hn-1)*.014,mo)+Math.sin(mo*Math.PI)*.03}
        let P=at_(f*1,x,y),fl=1;if(i===1&&th>.01){const c=this.headAt(V(.02,-.055,.125));P.lerp(c,th);fl=1-th}if(lean>.01){P.lerp(at_(.13,r*.17,.71),lean)}if(up_<1)P=this.over_(this.arm[i][3].getWorldPosition(V()),P,up_,fy+tp);
        /* 자판: 손가락을 들었다가 눌러 닿음 */(this.tap??=[])[i]=i===0&&mo>.5?[this.mus[4]*.25,0]:[-Math.max(0,Math.sin(n*(9.5+i*1.3)+i*1.7))*.24*burst,-Math.max(0,Math.sin(n*(8.1+i*1.1)+i*2.3+1.9))*.24*burst];this.hold(i,P,smooth(0,.2,up_),fl,up_<.4?'arm':lean>.5?'lap':i===1&&th>.5?'chin':i===0&&mo>.5?'mouse':'type')}
      const sp_=(W.sip||0)*up_;this.cup.visible=sp_>.3;if(!this.tel)this.prop();if(sp_>.01)this.mug(at_(.34,.3,tp+.062),K.smoothstep(sp_,0,.3),K.smoothstep(sp_,.3,1));
    }else{const ph=W.phone||0,kh=smooth(.45,.95,u)*rk;this.cup.visible=!!this.coffee;if(!this.tel)this.prop(ph>.3&&!this.asleep?'phone':undefined);/* 탁자 앞에서는 두 팔을 그 위에 얹음 */const tb=this.tb,tw=tb?this.cs?rk:smooth(.8,1,u):0;if(tw>0)for(const i of[0,1]){const P=at_(.36,-this.arm[i][2]*(.13+Math.sin(t*.2+s+i)*.02),tb+.05*this.hn*kk-.012);this.hold(i,tw<1?this.over_(this.arm[i][3].getWorldPosition(V()),P,tw,fy+tb):P,smooth(0,.2,tw),1,'desk')}else if(le>0)for(const i of[0,1]){const[f_,r_,y_]=this.resthand(i,S_);this.hold(i,at_(f_*kk,r_*kk,S_.h+y_),le,1,y_<0?'desk':'lap')}if(this.coffee)this.mug(at_((.31+fw*.12-sl_*.2)*kk,.13,S_.h+.33),Math.max(kh,1-smooth(0,.5,u)),ph>.2?0:K01(Math.sin(t*.55+s)*3-1.9));if(ph>.01&&!this.fn_)this.scan(this.facing(),kh*ph,1,this.coffee?0:this.thumbs(t),t)}
  },
  /* 자리 S_ 앞 A 만큼 떨어진 곳으로 잔걸음을 옮기며 a 쪽을 봄. 다 서면 true */
  slip(S_,A,dt,a=S_.a){const g=this.g,c=Math.sin(S_.a),d=Math.cos(S_.a),x=g.position.x-S_.x,z=g.position.z-S_.z,f=x*c+z*d,r=z*c-x*d,yw=a!==S_.a&&f<A-.14?(this.w*=Math.exp(-dt*6),3):this.veer(turn_(a-g.rotation.y),dt,3.6,2.1),wide=a===S_.a&&(Math.abs(r)>.07||yw>.9),F=wide?Math.max(A+.17,Math.min(f,A+.5)):A,ef=F-f,er=wide&&f<A+.1?0:-r,D=Math.hypot(ef,er),h=Math.min(dt,.05);
    this.sb=(this.sb||0)+(Math.min(.5,D*4)-(this.sb||0))*Math.min(1,h*7);if(D>1e-4){const m=Math.min(D,this.sb*h)/D;g.position.x+=(c*ef-d*er)*m;g.position.z+=(d*ef+c*er)*m}this.sb_=(this.sb_||0)+h;
    const ok=!wide&&D<.012&&yw<.05&&(!this.soles||this.soles.every(o=>o.u>=1))||this.sb_>5;if(ok){this.sb=this.sb_=0;this.of=[g.position.x-S_.x-c*A,g.position.z-S_.z-d*A]}return ok},
  /* 앉는 만큼(sitK)에 맞춰 엉덩이를 한 줄기 곡선으로 옮김. 앉을 때는 엉덩이가 먼저 뒤로, 일어설 때는 윗몸이 먼저 앞으로 */
  seated(S_,dt,t){const u=this.sitK,g=this.g;if(u>=1)this.up_=true;else if(u<.03)this.up_=false;const o=this.up_,H=o?smooth(.1,.9,u):smooth(0,.8,u),D=o?smooth(.02,.82,u):smooth(.1,1,u),L=o?(1-smooth(.78,1,u))*smooth(0,.7,u):smooth(0,.4,u)*(1-smooth(.6,1,u)),c=Math.sin(S_.a),d=Math.cos(S_.a),w=o?0:1-smooth(0,.4,u),of=this.of||[0,0];
    g.position.set(S_.x+c*S_.A*(1-H)+of[0]*w,floorY(S_.lv)+.012,S_.z+d*S_.A*(1-H)+of[1]*w);g.rotation.y=S_.a+turn_(this.a0-S_.a)*(o?0:1-smooth(0,.35,u));this.dn=D;for(const k of['hx','hr','ht'])this[k]=(this[k]||0)*Math.exp(-dt*5);this.settle(S_,D,dt,t,L,smooth(.6,1,u))},
  /* 눕는 자리: 서 있던 쪽 가장자리(rim)에 걸터앉았다가 들어감. 넓은 침대에서는 그쪽 베개를 벰. 돗자리는 그 자리에 바로 앉음 */
  lieAt(i,D){const L=D.lie,W=D.w/2,c=Math.cos(i.a),s=Math.sin(i.a);if(this.fk?.id!==i.id||this.sitK<=0){const[x,z]=this.where(),u=(x-i.x)*c-(z-i.z)*s;let sd=u<0?-1:1;if(!this.solo&&Math.hypot(x-i.x,z-i.z)>2.4)sd=[1,-1].find(q=>{const p=spin({x:q*(W+.2),z:-.12},i.x,i.z,i.a);return this.clear_(i,p.x,p.z)})||1;this.fk={id:i.id,sd}}
    const sd=this.fk.sd,off=W>.7&&!D.flat?.36*sd:0,p=spin({x:off,z:L.bed?-.03:-.12},i.x,i.z,i.a),B={lie:1,lv:i.lv,w:0},r=D.flat?p:spin({x:sd*(W-(W>.4?.2:.16)),z:-.12},i.x,i.z,i.a);
    return{...B,x:X(p.x),z:Z(p.z),a:i.a,h:L.h,back:L.back,bed:L.bed,w:L.w,off,flat:D.flat,top:L.h,turn:D.flat?0:-sd*Math.PI/2,rim:{...B,x:X(r.x),z:Z(r.z),a:D.flat?i.a:i.a+sd*Math.PI/2,h:D.flat?L.h:L.h+.1+Math.max(0,this.lap-.105)*.45*this.k,A:D.flat?.4:.37,E:D.flat?null:ledge(L.h,.64,.2)}}},
  /* 드나들기: 걸터앉기 → 두 다리를 차례로 들어 몸을 돌려 넣기 → 눕거나 물속으로 내려앉기 */
  laid(S_,dt,t){const R=S_.rim,u=this.sitK,g=this.g,K=THREE.MathUtils,q1=S_.flat?.5:.31;if(u>=1)this.up_=true;else if(u<.01)this.up_=false;
    if(u<q1){this.sn=R;this.sitK=u/q1;this.seated(R,dt,t);this.sitK=u;if(S_.lie)this.cover(S_,0);return}
    const v=(u-q1)/(1-q1),spa=!S_.lie;this.tight=spa;const sl=spa?smooth(.54,.8,v):smooth(.18,.52,v),tw=S_.flat?1:spa?smooth(.05,.54,v):smooth(.07,.46,v),dn=spa?smooth(.62,1,v):0,x=K.lerp(R.x,S_.x,sl),z=K.lerp(R.z,S_.z,sl),a=R.a+S_.turn*tw,c=Math.sin(S_.a),d=Math.cos(S_.a),first=S_.turn<0?0:1,up=S_.top+.1;
    g.position.set(x,floorY(S_.lv)+.012,z);g.rotation.y=a;this.dn=1;
    /* 발: 턱을 넘도록 든 다음, 침대에서는 그대로 두고 물에서는 바닥에 내려 디딤 */const fall=spa?smooth(.52,.7,v):0,sit_=(x-S_.x)*c+(z-S_.z)*d,ft=i=>{if(S_.flat)return[.4,0,0];const w=smooth(i===first?0:.05,i===first?.17:.22,v),f=K.lerp(.42,.5,smooth(.2,.5,v)),fw=K.lerp(.16,.45,smooth(.7,1,v))-sit_;return[K.lerp(f,fw,fall),K.lerp(up,.03,fall),w]};
    const P={...R,x,z,a,h:K.lerp(R.h,S_.h,dn),E:null,ft:S_.flat?null:ft},L=S_.flat?0:-.55*smooth(0,.16,v)*(1-smooth(.36,.6,v))+(spa?.55*smooth(.56,.72,v)*(1-smooth(.8,1,v)):0);
    this.sn=spa&&v>.5?P:{...P,E:R.E&&ledge(S_.top,.64,9)};this.sitK=1;this.settle(P,1,dt,t,L,1);this.sitK=u;
    /* 다리를 넘기는 동안 두 손은 몸 옆을 짚음 */if(!spa&&!S_.flat){const w=smooth(.02,.16,v)*(1-smooth(.42,.62,v)),fx=Math.sin(a),fz=Math.cos(a),kk=this.k;if(w>0)for(const i of[0,1]){const q=this.arm[i][2],r=-q*(S_.w?.26:.24)*kk;this.hold(i,V(x-fx*.1-fz*r,g.position.y+S_.top+.045*this.hn*kk,z-fz*.1+fx*r),w,1,'desk')}}
    if(S_.lie){const k=smooth(S_.flat?0:.42,S_.flat?1:.86,v);if(k>0)this.recline(S_,k,dt,t);this.cover(S_,S_.bed&&v>.78?.55+.45*(v-.78)/.22:0)}},
  /* 앉은 동안의 발: 디딘 발은 그대로 두고, 놓을 자리가 lim 보다 멀어지면 들어서 옮김. 음수면 의자와 함께 그만큼 들려 감 */
  plant(i,x,z,a,dt,lim){const y=this.solo?this.g.position.y:floorY(this.sn.lv)+.004,L=this.soles??=[{x:1e9,z:0,u:1},{x:1e9,z:0,u:1}],o=L[i],w=L[1-i],d=Math.hypot(x-o.x,z-o.z);if(d>.9||lim<0){Object.assign(o,{x,z,y:y+Math.max(0,-lim),r:a,u:1,h:0});return o}
    if(o.u>=1&&(d>lim||Math.abs(turn_(a-o.r))>.35)&&(w.u>=1||d>lim*2.6)){o.u=0;o.x0=o.x;o.z0=o.z;o.y0=o.y;o.T=.3;o.tr=null}if(o.u<1){o.u=Math.min(1,o.u+dt/(o.T||.3));const q=o.u*o.u*(3-2*o.u);o.x=o.x0+(x-o.x0)*q;o.z=o.z0+(z-o.z0)*q;o.r+=turn_(a-o.r)*Math.min(1,dt*12);o.y=y+Math.sin(Math.PI*o.u)*.035}else o.y=y;return o},
  /* 자리 앞에 놓인 탁자의 높이(없으면 0) */
  board_(S_){const x=S_.x+11+Math.sin(S_.a)*.46,z=S_.z+13+Math.cos(S_.a)*.46;for(const i of items){if(i.lv!==S_.lv||T[i.t].sit||T[i.t].flat||T[i.t].top)continue;const h=topOf(i),d=T[i.t],c=Math.cos(i.a),s=Math.sin(i.a),u=x-i.x,v=z-i.z;if(h>.62&&h<1.12&&h>S_.h+.05&&Math.abs(u*c-v*s)<d.w/2&&Math.abs(u*s+v*c)<d.d/2)return h}return 0},
  /* 걸어온 곳 b 에서 자리 p 앞까지 다른 물건이나 앉은 사람이 없는지 */
  opens(i,p,b,A){const x1=p.x+Math.sin(p.a)*(A+.14),z1=p.z+Math.cos(p.a)*(A+.14),n=Math.ceil(Math.hypot(x1-b[0],z1-b[1])/.1)+1,L=nigh(i.lv,x1,z1,o=>o!==i),F_=folk.filter(o=>o!==this&&!o.away&&o.sitK>0&&o.lvNow()===i.lv).map(o=>{const[x,z]=o.where(),a=o.g.rotation.y;return[x+Math.sin(a)*.32,z+Math.cos(a)*.32]});
    for(let k=0;k<=n;k++){const x=b[0]+(x1-b[0])*k/n,z=b[1]+(z1-b[1])*k/n;if(F_.some(q=>Math.hypot(q[0]-x,q[1]-z)<.46))return false;if(L.some(o=>gapOf(o,x,z)<.18))return false}return true},
  /* 의자나 물건에 바짝 붙어 선 자리에서 떠날 때 먼저 나올 곳: 보고 있던 쪽부터, 다른 물건을 지나지 않는 가까운 빈 곳 */
  off_(l){const w=this.where(),a=this.g.rotation.y;if(room(l,...w)>=RAD-.02)return null;const L=nigh(l,...w,o=>gapOf(o,...w)>.16);let b=null,bd=9;for(const e of[0,.5,-.5,1,-1,1.5,-1.5,2,-2])for(let d=.18;d<1.7;d+=.12){const c=d+Math.abs(e)*.16,x=w[0]+Math.sin(a+e)*d,z=w[1]+Math.cos(a+e)*d;if(L.some(o=>gapOf(o,x,z)<.18))break;if(room(l,x,z)<RAD+.01)continue;if(c<bd){bd=c;b=[x,z]}break}return b},
  /* 두 발이 일어설 자리에 놓였는지 */
  planted(S_){return(this.ls?.k||0)<=.02&&!(this.rg>0)&&(!this.soles||this.soles.every(o=>o.u>=1&&Math.abs((o.x-S_.x)*Math.sin(S_.a)+(o.z-S_.z)*Math.cos(S_.a)-S_.A)<.1))},
  /* 손이 A 에서 B 로 넘어가는 길: 먼저 들고, 모서리(높이 y)를 넘은 뒤에 내려놓음 */
  over_(A,B,u,y){const w=smooth(.24,.84,u),H=Math.max(A.y,B.y+.03,y+.11);return V(A.x+(B.x-A.x)*w,u<.5?A.y+(H-A.y)*smooth(0,.4,u):B.y+(H-B.y)*(1-smooth(.6,1,u)),A.z+(B.z-A.z)*w)},
  /* 손을 허벅지에: s 허벅지를 따라 내려간 거리, f 옆(90°)에서 위(0)까지 */
  onLap(i,s,f,k,how='lap'){if(k<=.001)return;const[th,kn]=this.leg[i],q=this.arm[i][2],P=th.getWorldPosition(V()),d=kn.getWorldPosition(V()).sub(P).normalize(),F=this.dir(1,0,0),n=F.clone().multiplyScalar(-d.y);n.y+=d.dot(F);n.normalize();const N=n.multiplyScalar(Math.cos(f)).addScaledVector(this.dir(0,-q,0),Math.sin(f)),R=(this.lap+.03*this.hn)*this.k+(this.skirt?.014:0);this.hold2(i,P.addScaledVector(d,s*this.k).addScaledVector(N,R),k,this.tight?V(q*.2,-1,-.22):V(q*.6,-.8,-.7),how);this.aim(i,d.addScaledVector(this.dir(0,q,0),.12),N.negate(),k)},
  /* 앉고 일어서는 손: 팔걸이가 있으면 짚고(w), 없으면 허벅지를 따라감 */
  brace(i,S_,arm,w){const u=this.sitK,q=this.arm[i][2],c=Math.sin(S_.a),d=Math.cos(S_.a);if(!arm||w<1)/* 물속에서는 손을 무릎 가까이 두어 팔꿈치가 뒤쪽 테두리에 닿지 않게 */this.onLap(i,S_.ring?.06:this.tight?this.l1*.72:.12+.09*smooth(.1,.6,u),(90-72*smooth(.06,.62,u))*deg,arm?1:smooth(0,.14,u));if(!arm||w<=0)return;
    const f=.085,P=V(S_.x+c*f+d*q*arm,floorY(S_.lv)+ROLL[byId(this.seat?.id)?.t].top+.03*this.hn*this.k,S_.z+d*f-c*q*arm),W=this.arm[i][3].getWorldPosition(V()).lerp(P,smooth(.04,.55,u)),z=smooth(.5,1,u);this.hold2(i,W,smooth(0,.2,u)*w,V(q*.55,-.45-.55*z,-1+.65*z),'arm');this.aim(i,this.dir(1,0,-.04),this.dir(0,0,-1),smooth(.12,.5,u)*w)},
  /* 천은 방석을 뚫지 않음 */
  onSeat(P,from,n){const S_=this.sn,E=S_&&S_.E;if(!E||Math.hypot(this.g.position.x-S_.x,this.g.position.z-S_.z)>.8)return;const M=this.hip.matrixWorld.elements,k=this.k,c=Math.sin(S_.a),d=Math.cos(S_.a),y0=floorY(S_.lv),G=(e,x)=>{const i=x<0?0:x|0;return i>=e.length?-9:e[i]};
    for(let o=from*3;o<n*3;o+=3){const x=P[o],y=P[o+1],z=P[o+2],wx=M[0]*x+M[4]*y+M[8]*z+M[12]-S_.x,wy=M[1]*x+M[5]*y+M[9]*z+M[13]-y0,wz=M[2]*x+M[6]*y+M[10]*z+M[14]-S_.z,f=wx*c+wz*d;if(wy>E.h||f<-.5||Math.abs(wz*c-wx*d)>.45)continue;const f_=f+S_.w,a=G(E.T,(f_+.64)/.04)+.006-wy,b=G(E.F,wy/.03)+.008-f_;if(a<=0||b<=0)continue;let ux=0,uy=0,uz=0;if(b<a){ux=c*b;uz=d*b}else uy=a;/* 세상의 옮김을 골반 좌표로 */const K=k*k;P[o]+=(M[0]*ux+M[1]*uy+M[2]*uz)/K;P[o+1]+=(M[4]*ux+M[5]*uy+M[6]*uz)/K;P[o+2]+=(M[8]*ux+M[9]*uy+M[10]*uz)/K}}
});
