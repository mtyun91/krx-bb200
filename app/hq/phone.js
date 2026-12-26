/* 새 사옥 — 휴대폰과 대표의 호출.
   누르거나 일을 보내면 알림이 온 것처럼 하던 일을 멈추고 휴대폰을 꺼내 봄. 걷던 사람은 서서 보고 다시 걷고, 앉은 사람은 책상에 둔 것을 집어 듦.
   대표가 부르면 휴대폰을 보고, 일어나 2층 대표실로 와서 책상 앞에 섬. 돌려보내거나 오래되면 인사하고 자리로 감 */
'use strict';
const CALLS=[[18.15,8.3],[18.15,9.1],[18.15,7.5],[17.4,8.7],[17.4,7.9]];
Object.assign(Person.prototype,{
  buzz(T=4.4){if(this.away||this.dv||this.kitted||this.ppr||this.rcv||this.hov||this.laden||this.bt||this.hk&&this.hi_||this.tome||this.giv||this.mode==='use'&&this.u?.k==='tv'||this.food||this.asleep||this.chg||this.wet||this.flat||this.tel||this.box||this.bathing&&this.path)return false;const f=this.fn_;if(f){if(f.T<1e8)f.T=Math.max(f.T,f.t+T*.7);return true}this.fn_={t:0,T:this.ph_?T+1.3:T,u:0};return true},
  /* 꺼내기 → 들여다보기 → 넣기. 장면의 끝에서 불러 다른 동작 위에 얹음 */
  peek(dt,t){let f=this.fn_;const own=this.mode==='phone'&&!this.path;if(own&&!f)f=this.fn_={t:0,T:1e9,u:0,own:1};if(!f)return;
    /* 계단에서는 다 오르내린 뒤에 봄 */if(f.t===0&&this.path&&this.stair)return;if(f.own&&!own&&f.T>1e8)f.T=f.t+1.05;f.t+=dt;const a=f.t,b=f.T-f.t;if(b<=0){this.fn_=null;if(this.fd)this.fd.free=0;return}
    if(this.path)this.hush=Math.max(this.hush||0,.12);else if(this.mode!=='sit'&&!own)this.left=Math.max(this.left||0,.3);
    const w=smooth(0,.32,a)*smooth(0,.32,b),u=f.u=smooth(.3,1,a)*smooth(.3,1,b),g=this.g,k=this.k,A=g.rotation.y,sit=this.sitK>.5,S_=sit&&this.seatAt(),at_=(f,r,y)=>V(g.position.x+Math.sin(A)*f-Math.cos(A)*r,g.position.y+y,g.position.z+Math.cos(A)*f+Math.sin(A)*r);
    /* 책상에 놓아 둔 휴대폰은 집어 들었다가 그 자리에 도로 놓음 */if(this.ph_&&sit){const s=Math.min(a,b),d=this.fd??={o:'ph'};d.free=0;if(s<1.3){this.liftPh(d,this.ph_,s,this.faceP_());f.u=smooth(.58,1.3,s)}else{this.prop('phone');this.scan(this.facing(),1,1,0,t);f.u=1}this.head.rotation.x+=(.42-this.head.rotation.x)*f.u;this.head.rotation.y+=(.09-this.chest.rotation.y*.5-this.head.rotation.y)*f.u;this.chest.rotation.x+=.03*f.u;return}if(this.fd)this.fd.free=0;
    /* 바지 주머니, 앉은 무릎 옆 */const from=sit?this.desk?at_(.27,-.2,.8):at_(.16,-.16,(S_?.h||.5)+.12):at_(.05,-.2*k,.86*k);
    const P=from.lerp(this.facing(),u);P.x+=Math.sin(A)*.07*Math.sin(Math.PI*u);P.z+=Math.cos(A)*.07*Math.sin(Math.PI*u);this.prop(a>.3&&b>.3?'phone':undefined);this.scan(P,w,u,f.own&&!this.cupped&&!this.hk?this.thumbs(t):0,t);
    this.head.rotation.x+=(.42-this.head.rotation.x)*u;this.head.rotation.y+=(.09-this.chest.rotation.y*.5-this.head.rotation.y)*u;this.chest.rotation.x+=.03*u},
  /* 한 손으로 보다가 가끔 다른 손으로 넘김 */
  thumbs(t){return smooth(.36,.62,Math.sin(t*.33+this.seed*2))},
  /* 명치 앞. 팔꿈치는 옆구리에 붙고 고개만 조금 숙임 */
  facing(){this.chest.updateWorldMatrix(true,true);const n=this.chest.worldToLocal(this.head.getWorldPosition(V()));return this.chest.localToWorld(V(.045,n.y-(this.sitK>.5?.3:.33),.27))},
  /* 서서 휴대폰 보기: 창가나 기둥 옆에서 잠깐 */
  do_phone(){if(rnd()<.45){this.stay('phone',null,7+rnd()*8);return true}const S=[[1.5,22.6,-1],[1.5,15.4,-1],[20.4,16.6,1],[6.4,24.6,0],[16.2,24.6,0],[8.4,12,0]],q=S[rnd()*S.length|0],p=near(1,q[0],q[1]);return p&&this.goTo(1,p,()=>this.stay('phone',q[2]?q[2]*Math.PI/2:0,9+rnd()*10))},
  /* 대표가 부름 */
  come(){if(this.id==='boss')return'';if(this.away||this.duty==='off')return'지금은 회사에 없습니다';if(this.duty==='meet')return'회의가 끝난 뒤에 부를 수 있습니다';if(this.asleep||this.wet||this.chg)return'지금은 쉬는 중입니다';if(this.sum&&!this.sum.end)return'';const N=folk.filter(o=>o!==this&&o.sum).map(o=>o.sum.n);let n=0;while(N.includes(n))n++;this.sum={n:Math.min(n,CALLS.length-1),at:0,try:0};this.todo=null;this.errand=null;if(this.mode==='phone'&&!this.path)this.stay('idle',null,2);this.buzz(2.9);this.left=Math.min(this.left,3);if(this.path){/* 계단에 있으면 다 오르내린 곳까지만 가서 휴대폰을 봄 */const j=this.midway()==null?-1:this.path.findIndex((q,n)=>n>=this.i&&(q[1]>5.2||q[0]<13.9||q[0]>17));this.want=null;this.unpair();if(j<0){this.path=null;this.then=null;this.stay('idle',null,3)}else{this.path=this.path.slice(0,j+1);this.then=()=>this.stay('idle',null,.3)}}
    /* 대표도 제자리로 */const b=manOf('boss');if(b&&!b.away&&!b.sum&&!(b.mode==='sit'&&b.seat?.id===b.home)&&!b.wet&&!b.chg){b.todo=null;b.back=1;b.left=Math.min(b.left,1)}return''},
  go(){if(this.sum){if(this.sum.at)this.sum.end=1;else this.sum=null;this.left=Math.min(this.left,.4)}},
  /* 다음 할 일을 정할 때 가장 먼저 봄 */
  summon(){const S=this.sum,boss=manOf('boss');if(this.duty==='off'||this.asleep){this.sum=null;return false}if(this.fn_){this.left=.25;return true}
    if(S.at){if(!S.end&&(S.left=(S.left||0)-1)>0){this.left=6;return true}if(!S.bow){S.bow=1;this.unpair();this.greet=boss&&{o:boss,t:1.2,wave:false};this.stay('attend',Math.PI/2,1.5);return true}this.sum=null;this.hurry=false;this.out='x';return false}
    if(this.mode==='sit'){this.unpair();this.guest?.unpair?.();this.guest=null;if(this.packs('sum'))return true;this.rise();this.mode='up';this.left=.05;return true}
    this.seat=null;if(this.mat_&&this.matOff()||(this.wet||this.nite)&&this.dryOff())return true;const c=CALLS[S.n],p=near(2,c[0],c[1],.9);this.hurry=true;
    if(p&&this.goTo(2,p,()=>{this.hurry=false;S.at=1;S.left=12;this.greet=boss&&{o:boss,t:1.5,wave:false};this.stay('attend',Math.PI/2,3)}))return true;this.hurry=false;if(++S.try>4){this.sum=null;return false}this.stay('idle',null,1);return true},
  /* 대표 앞에 섬: 두 손을 모으고, 이야기할 때만 손을 씀 */
  attend(dt,t,at_){const on=this.mode==='attend',w=this.aw=(this.aw||0)+((on?1:0)-(this.aw||0))*Math.min(1,dt*3);if(w<.01)return;const boss=manOf('boss'),me=Math.sin(t*.55+this.seed)>-.1,y=this.ay=(this.ay||0)+((me&&!this.greet?1:0)-(this.ay||0))*Math.min(1,dt*3);for(const i of[0,1]){const r=i?-1:1,P=at_(.155+(i?.03:0),r*.088,.965+(i?.014:0)).lerp(at_(.27+Math.sin(t*1.9+i)*.03,r*(.13+Math.sin(t*1.3+i*2)*.03),1.06+Math.sin(t*2.3+i*2)*.04),y*(i?.35:.8));this.hold(i,P,w,0,y>.4&&!i?'talk':'lap');const o=i?1:-1;this.aim(i,this.dir(.12+.7*y,o*(.85-.5*y),-.5+.75*y),this.dir(-1+1.05*y,o*.7*y,.1+.6*y),w)}if(boss&&!boss.away&&boss.lvNow()===2)this.head.rotation.x+=(me?Math.sin(t*2.9+this.seed)*.04:Math.max(0,Math.sin(t*2.1))*.12)*w},
  eyeOn(){if(this.tale)return regard(this);const c=this.tk;if(c)return c.a===this?c.b:c.a;return this.mode==='attend'?manOf('boss')||null:this.id==='boss'&&this.sitK===1?folk.find(o=>o.sum?.at&&!o.path&&o.mode==='attend')||null:/* 곁에 와 앉은 강아지 */dog.see===this&&NOW%7<3.4?dog:null}
});
