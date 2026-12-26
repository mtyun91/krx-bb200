/* 새 사옥 — 표정과 눈동자, 말하는 입.
   얼굴 그림을 새로 그리지 않고, 그려 둔 눈썹 · 눈 · 입을 조금씩 옮겨(shape.js 의 ex) 웃고 놀라고 걱정함. 그래서 어떤 표정도 보내 준 그림체 안에 있음.
   표정은 지금 하고 있는 일, 방금 한 말, 마주한 사람에게서만 나옴. 번지는 것은 빠르고 가시는 것은 느림 */
'use strict';
/* br 눈썹 높이 · bt 눈썹 안쪽 올림(걱정)/내림(단호) · ey 눈 뜸 · sm 눈웃음 · mc 입꼬리 · mw 입 너비 · mo 벌림(mm) · rd 동그란 입 · arc 웃는 눈 · bl 볼 · th 이 · lid 처진 눈꺼풀. shut 은 지그시 감은 눈, up 은 위를 보는 눈동자 */
const MKEY=['br','bt','ey','sm','mc','mw','mo','rd','arc','bl','th','lid'];
const MIEN=(o=>{for(const k in o){const v=MKEY.map(q=>o[k][q]||0);v.shut=o[k].shut;v.up=o[k].up;v.fast=o[k].fast;o[k]=v}return o})({
  calm:{},kind:{br:.08,sm:.25,mc:.5,mw:.15},smile:{br:.2,bt:.1,sm:.7,mc:1,mw:.6,bl:.25},grin:{br:.3,bt:.1,sm:.85,mc:1.05,mw:.75,mo:8,th:1,bl:.35},laugh:{br:.45,bt:.15,sm:1,mc:1.1,mw:.85,mo:14,arc:1,th:1,bl:.5},shy:{br:.2,bt:.5,sm:.6,mc:.75,mw:-.1,ey:-.15,bl:.95},
  wow:{br:1,bt:.1,ey:.9,mw:-.95,mo:15,rd:1,fast:1},oh:{br:.7,ey:.55,mw:-.55,mo:5,rd:.9,fast:1},ask:{br:.6,bt:.1,ey:.3,mc:.15},keen:{br:.3,ey:.22,mc:.22},
  think:{br:.12,bt:-.25,ey:-.12,mc:-.12,mw:-.3,up:1},focus:{br:-.3,bt:-.4,ey:-.22,mw:-.1},firm:{br:-.32,bt:-.75,ey:-.12,mc:-.25},
  worry:{br:.3,bt:1,mc:-.65,mw:-.15},sad:{br:.2,bt:.95,ey:-.3,mc:-.85,mw:-.1,lid:.45},press:{br:.2,bt:.3,mc:-.1,mw:.3},tired:{br:-.12,bt:.3,ey:-.25,mc:-.25,lid:.95},yawn:{br:.5,bt:.5,mc:-.2,mw:-.7,mo:30,rd:.9,shut:1},
  bliss:{br:.25,bt:.2,sm:.3,mc:.75,mw:.25,bl:.2,shut:1},blow:{br:.2,ey:-.1,mw:-1,mo:4,rd:1,fast:1},sip:{br:.08,ey:-.25,mw:-.75,lid:.5},bite:{br:.15,mw:-.2,mo:13,rd:.4,fast:1},squint:{br:-.25,bt:-.2,ey:-.5,sm:.45,mc:.05}});
/* 말에 담긴 기분. 위에서부터 먼저 맞는 것 */
const FEEL=[['laugh',/ㅎㅎ|ㅋㅋ|하하|호호/],['worry',/죄송|미안|걱정(?!했대|이 있)|아쉽|틀렸|틀린(?! 건 아)|틀림|빗나|놓쳤|놓친|어떡|큰일|졸려|졸리|힘들|아파|아프|무섭|불안|모자라|잃|추워|추우|미끄|밀렸|밀린|목말|못 잤|한숨|다쳤|뒤집|허전|답답/],
  ['smile',/고마|고맙|감사|축하|덕분|든든|반가|맛있|예쁘|귀엽|멋|잘했|잘됐|신나|기대|즐거|행복|편해|편합|맞았|재미|재밌|웃|선물(?! 회사)|최고|설레|따뜻|뿌듯|마음에 드|마음에 들|좋(?!은지|을지|지 않|은 소식은 아)|수고|와,|와!|괜찮/],['oh',/^(어|아|앗|엇|어머|정말요|진짜|벌써|설마|갑자기)[,.!?… ]/],['ask',/\?$/],['firm',/반대|안 됩니다|조심|위험|금지|확인합니다|확실히|분명/],['press',/^…|…\.?$/],['grin',/!$/]];
const feelOf=s=>{for(const[k,r]of FEEL)if(r.test(s))return k;return'calm'};
const LINGER=/^(smile|grin|laugh|shy|worry|sad|ask|oh|firm|press)$/,FAINT=/^(calm|kind|keen|focus|tired)$/;
/* 듣는 사람의 낯: 상대의 기분을 조금 덜하게 따라감 */
const REACT={laugh:['smile',1],grin:['smile',.8],smile:['smile',.55],shy:['smile',.6],worry:['worry',.5],sad:['worry',.6],ask:['keen',1],oh:['keen',.8],firm:['keen',.7],press:['kind',.7],calm:['kind',.55],kind:['kind',.7]};
/* 눈짓과 하품이 나올 때. 건물의 하루를 정하는 순서(rnd)와 섞이지 않게 따로 뽑음 */
const luck=()=>Math.random();
/* 지금 소리 내어 하는 말 */
const linesOf=p=>p.word&&!p.word.mind?p.word.text:p.errand?.told&&p.errand.text||p.info?.on&&p.info.text||'';
/* 하품: 졸린 때와 이른 아침, 점심 뒤에 가끔. 말하는 중이거나 회의 중이면 참음 */
function yawny(p){const m=minuteNow();return!p.solo&&(drowsy(p)||m>=390&&m<520||m>=785&&m<900)&&!p.tk&&!p.word&&!p.tel&&!p.food&&!p.fn_&&!p.greet&&!p.asleep&&p.duty!=='meet'&&!p.giv&&!tied(p)&&!p.path&&(p.mode==='sit'&&p.sitK>=1||p.mode==='idle'&&p.sitK<=0)&&p.id!=='boss'}
/* 지금의 낯 [표정, 세기] */
function moodOf(p){const n=NOW,M=p.mien,w=p.word,k=p.tk,c=k?.now,low=k&&c&&bonds&&bondOf(k.a||p,k.b||p)<44;
  if(p.asleep)return['calm',0];if(p.wow_>n)return['wow',1];if(p.blow_>n)return['blow',1];if(M.yw>0)return['yawn',1];
  const R=p.tale;if(R?.star===p&&R.P.a.cake_?.up>0&&R.P.a.cake_.lit)/* 소원 */return['bliss',.9];if((p.sup||0)>.55)return['sip',1];if(p.food&&M.bite>.45)return['bite',M.bite];
  if(p.clap)return[p.clap.t>.6&&p.clap.t<1.4?'laugh':'grin',1];if(p.yay>n)return[(p.yay+hashOf(p.id))%3<1.7?'laugh':'grin',1];
  if(M.say)/* 이야기의 끝마디는 웃으며 */return k?.L&&k.L.length&&k.i>=k.L.length&&M.w==='calm'?[low?'press':'smile',.8]:[M.w,M.w==='calm'?0:1];
  if(c&&c!==p&&c.mien.say){if(n-c.mien.s<.35)return['kind',.4];const r=REACT[c.mien.w]||REACT.calm;return low&&r[0]==='smile'?['press',.8]:r}
  if(p.yay+1.4>n||p.wow_+3>n)return['smile',.9];if(R?.star||R?.crowd)return['smile',R.star===p?.8:R.star?.6:.4];
  if(w?.mind)return[M.w,M.w==='calm'?0:.75];if(p.greet)return['smile',p.greet.o?.k?.8:1];if(p.tale||k)return['kind',.45];
  const A=p.mode,a=p.act?.k;
  if(A==='pet'||A==='fetch')return['smile',1];if(A==='groove')return[(n*.08+p.seed)%1<.45?'bliss':'smile',.75];
  if(A==='read')return(n*.07+p.seed)%1<.3?['kind',.6]:['focus',.45];if(A==='stretch')return['squint',.8];if(p.sum)return['ask',.5];if(p.duty==='meet')return['keen',.55];
  if(A==='use'){const u=p.u?.k;return u==='cup'?['kind',.8]:u==='fire'?['bliss',.5]:/^(grind|porta|pull|sipc|bread|fridge)$/.test(u)?['kind',.4]:['focus',.4]}
  if(A==='sit'){const i=byId(p.seat?.id),t=i&&T[i.t];if(p.wet||t?.lie&&!t.lie.bed)return[(n*.05+p.seed)%1<.55?'bliss':'kind',.8];
    if(p.desk){if(drowsy(p))return['tired',.55];return a==='think'?['think',.9]:a==='type'||a==='mouse'?['focus',.5*p.tr.focus]:['calm',0]}
    if(p.pn==='book'||p.pn==='paper')return['focus',.45]}
  if(p.tel)return['keen',.5];if(drowsy(p))return['tired',.6];return['calm',0]}
/* 말풍선 글자를 한 자씩 읽는 입: 모음이 입 모양을, ㅁ ㅂ ㅍ 가 다문 입을 정함 [벌림, 너비, 동그람] */
const VOWEL=[[10,.05,.05],[7,.35,0],[10,0,.05],[7,.35,0],[8,-.2,.25],[6,.35,0],[8,-.2,.25],[6,.35,0],[6.5,-.7,1],[8.5,-.3,.5],[6.5,-.45,.7],[6,-.5,.8],[6.5,-.7,1],[4,-.85,1],[6.5,-.5,.7],[5.5,-.45,.7],[4,-.6,.8],[4,-.85,1],[3,.35,0],[3.5,.45,0],[3.6,.5,0]],LIPSHUT=new Set([6,7,8,17]),LIPEND=new Set([16,17,18,26]);
function lipsFor(text){const L=[];let t=0;for(const c of text){const q=c.charCodeAt(0)-0xAC00;if(q>=0&&q<11172){const v=VOWEL[(q%588)/28|0];if(LIPSHUT.has(q/588|0)){L.push([t,0,v[1]*.5,0]);t+=.045}L.push([t,...v]);t+=.105;if(LIPEND.has(q%28)){L.push([t,0,0,0]);t+=.05}}else if(/[0-9A-Za-z%]/.test(c)){L.push([t,6,0,.2]);t+=.13;L.push([t,2.5,0,0]);t+=.05}else{L.push([t,c==='…'?0:c===' '?2:0,0,0]);t+=c===' '?.05:c==='…'?.4:c===','?.17:.26}}L.push([t,0,0,0]);L.T=t;return L}
Object.assign(Person.prototype,{
  /* 표정은 다른 동작이 다 정해진 뒤에 */
  emote(dt,t){const M=this.mien,v=M.v,text=linesOf(this),n=NOW,W_=this.word;
    /* 새로 꺼낸 말 */if(text!==M.text){M.text=text;if(text){M.L=lipsFor(text);M.s=n;M.j=0;M.w=feelOf(text)}}if(W_?.mind&&W_!==M.W){M.W=W_;M.w=feelOf(W_.text)}
    /* 소리가 나는 동안에는 소리에 맞춤 */const V=text&&voxAt(this);if(V&&M.V!==V.v){M.V=V.v;M.L=lipsFor(V.v.text);M.j=0}
    const q=text?n-M.s:0,heard=text&&voicing(this),say=M.say=!!text&&(V?V.q<1:q<M.L.T||heard&&q<M.L.T*1.7);
    let O=0,wd=0,rd=0;if(say){const L=M.L,u=V?V.q*L.T:q%(L.T+.01);if(!(L[M.j]?.[0]<=u))M.j=0;while(M.j<L.length-1&&L[M.j+1][0]<=u)M.j++;const s=L[M.j],loud=.82+.24*this.tr.lively;O=s[1]*loud*(.86+.14*Math.sin(n*3.1+this.seed))*(V?V.e<.08?0:.35+.8*V.e:1);wd=s[2];rd=s[3]}
    else if(this.tel&&Math.sin(n*.55+this.seed)>-.1){/* 전화: 말소리는 들리지 않음 */O=Math.max(0,Math.sin(n*17)+Math.sin(n*11.3))*3.4;wd=Math.sin(n*5.1)*.4;rd=wd<0?.5:0}
    /* 먹는 입 */M.bite=0;if(this.food?.t>0){const f=this.food,e=(f.t*.62+this.seed)%4.4,b=f.k==='lunch'?1.25:.95,c=!(this.tk&&this.word);M.bite=c?smooth(b,b+.3,e)*(1-smooth(b+.55,b+.95,e)):0;if(c&&e>b+1&&e<4.3){O=Math.max(0,Math.sin(f.t*9))*1.6;wd=-.18+Math.sin(f.t*4.5)*.16}}
    /* 하품 */if(M.yw>0)M.yw-=dt;else if((M.yt=(M.yt??50+luck()*260)-dt)<=0){M.yt=170+luck()*330;if(yawny(this)){M.yw=3.1;M.yh=!this.pm&&!this.desk||this.act?.k!=='sip'}else M.yt=30+luck()*60}
    let[nm,k]=M.fix||moodOf(this);/* 지은 낯은 조금 남았다가 가심. 하품이나 놀람처럼 지나가는 것은 남지 않음 */if(k>=.5&&LINGER.test(nm)){M.h=nm;M.k=k;M.till=n+1+this.seed*.08}else if(M.till>n&&FAINT.test(nm)){nm=M.h;k=M.k*.6}if(nm!==M.n){M.n=nm;M.t0=n}const F=MIEN[nm];
    const lv=/^(smile|grin|laugh|worry|wow|oh|ask)$/.test(nm)?K_(.7+.3*this.tr.lively,.75,1.12):1;k*=lv;
    /* 사람마다 다른 평소 낯 */const soc=this.solo?0:(this.tr.social-1)*.34+(this.tr.lively-1)*.16,rest=[K_((this.tr.lively-1)*.12,-.08,.08),0,0,0,K_(soc,-.16,.34),0,0,0,0,0,0,0];
    /* 가끔 입을 다물거나 눈썹을 움직임 */if((M.mt=(M.mt??luck()*8)-dt)<=0){M.mt=6+luck()*11;M.mi=luck()*3|0;M.mk=1}M.mk=Math.max(0,(M.mk||0)-dt/.9);if(M.mk>0&&k<.6&&!say){const m=Math.sin(Math.PI*M.mk);if(M.mi===0)rest[0]+=.4*m;else if(M.mi===1){rest[5]+=.35*m;rest[4]-=.12*m}else{rest[4]+=.22*m;rest[3]+=.2*m}}
    const talk=O>0||say,yw=nm==='yawn'&&M.yw>0?Math.min(1,3.1-M.yw)*Math.min(1,M.yw/.7):1,fast=F.fast?15:0;
    for(let i=0;i<12;i++){if(i===8)continue;let a=F[i]*(nm==='yawn'?yw:k)+rest[i],r=i===6||i===7?(talk?20:nm==='yawn'?9:fast||8):i===5&&talk?16:fast||(Math.abs(a)>=Math.abs(v[i])?6.5:2.6);
      if(talk){if(i===6)a=nm==='laugh'||nm==='grin'?Math.max(a*.55,O):O;else if(i===5)a=a*.45+wd*.8;else if(i===7)a=rd;else if(i===10)a=O>4&&rd<.4?.9:0}
      v[i]+=(a-v[i])*Math.min(1,dt*r)}
    /* 활짝 웃을 때 감기는 눈 */v[8]=nm==='laugh'&&k>.6&&n-M.t0>.16&&v[4]>.5&&(n-M.t0)%2.6<1.9?1:0;if(v[8])this.shut=true;
    if(!this.asleep&&F.shut&&(nm==='yawn'?yw>.45:k>.35&&n-M.t0>.3))this.shut=true;
    /* 눈동자가 먼저 가고 고개가 따라감. 생각할 때는 위를 봄 */if((M.gt=(M.gt||0)-dt)<=0){M.gt=.7+luck()*2.4;M.gx=(luck()-.5)*(say?.5:.26);M.gy=(luck()-.5)*.16}
    const z=this.gz||[0,0],h=this.ne,free=h&&!this.asleep&&!this.path&&!this.pn&&this.sitK*(1-this.sitK)===0,dx=free?K_((z[0]-h.y)*1.1,-.8,.8):0,dy=free&&!this.desk?K_((z[1]-h.x)*1.3,-.6,.6):0,up=F.up?k:0,r=Math.min(1,dt*13);
    M.x+=(dx+(M.gx||0)*(1-up)+up*(this.seed%2<1?.45:-.45)-M.x)*r;M.y+=(dy+(M.gy||0)*(1-up)-up*.9-M.y)*r;
    /* 빈 손으로 입을 가림 */this.yawns(dt,M.yw>0&&M.yh&&!this.pm?yw:0)},
  yawns(dt,w){const k=this.yh_=K_((this.yh_||0)+(w>.15?dt*2.2:-dt*2),0,1);if(k<.01)return;const e=smooth(0,1,k),H=this.mouthAt(V(-.030,.014,.042)),F=this.dir(.02,.6,.8).normalize();this.hold2(1,H.addScaledVector(F,-.092*this.hn),e,V(this.arm[1][2]*.7,-1,.1),'rest');this.aim(1,F,this.dir(-.95,-.05,.1),e)}
});
