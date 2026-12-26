/* 새 사옥 — 이어지는 장면을 돌리는 곳. 글은 tales.js.
   말과 같이 하는 일이 번갈아 나옴: 찾아가서 말을 걺 → 커피를 내려 건넴 → 이어서 말함 → 각자 할 일로.
   때는 실제 상태(오늘 회의 기록 · 남은 할 일 · 사람이 있는 곳 · 날씨 · 시각 · 사이)에서만 맞춤. AI 를 부르지 않음.
   회의 · 퇴근 · 대표의 부름 · 실제 소식이 오면 하던 이야기를 바로 그만둠 */
'use strict';
const SCENES=TALES.trim().split(/\n\s*\n/).map(s=>{const L=s.split('\n'),[id,when,a,b,c='']=L[0].slice(1).split('|');return{id,when:when?when.split('&'):[],a,b,c,q:L.slice(1).map(l=>{if(l[0]!=='@')return{w:l[0],t:l.slice(2)};const[k,...x]=l.slice(1).split(' ');return{k,x}})}});
const STAGES=[],TOLD=new Map();
/* 받침에 맞는 토씨 */
const josa=(w,a,b)=>{const c=[...w].at(-1)||'',n=c.charCodeAt(0);return w+(n>=0xac00&&n<=0xd7a3?(n-0xac00)%28:/[013678LMNR]/i.test(c)?1:0?a:b)};
const oneOf=L=>L[rnd()*L.length|0],farOf=(a,b)=>Math.hypot(a.g.position.x-b.g.position.x,a.g.position.z-b.g.position.z),atHome=p=>p.mode==='sit'&&p.sitK===1&&p.seat?.id===p.home;
/* 지금 다른 일이 없는 사람 */
const easy_=p=>!p.tale&&!STAGES.includes(p.kept)&&!p.tk&&!p.away&&!p.hid&&!p.path&&!p.asleep&&!p.wet&&!p.chg&&!p.cs&&!p.sum&&!p.fn_&&!p.tel&&!p.box&&!p.errand&&!p.hi5&&!p.clap&&!tied(p)&&!p.need&&!p.info?.on&&p.duty!=='meet'&&p.duty!=='off'&&(p.mode==='sit'?p.sitK===1&&!T[byId(p.seat?.id)?.t]?.lie:p.sitK<=0&&['idle','talk','phone','stretch'].includes(p.mode)),alone=p=>easy_(p)&&!p.todo?.length&&!p.host&&!p.guest&&!p.pal&&!hungry(p);
/* 그 사람이 지금 있는 곳을 사람 말로 */
function whereIs(c){if(c.away)return c.trip?'점심 드시러 나가셨어요.':'';if(c.hid||c.chg)return'잠깐 자리 비우셨어요.';if(c.path)return'방금 저쪽으로 가셨어요.';if(c.lvNow()===4)return'마당에 계시던데요.';if(atHome(c))return c.id==='boss'?'대표실에 계세요.':'자리에 계시던데요.';return`${placeOf(c)} 쪽에 계시던데요.`}
/* 때가 맞는지. S 는 nowIs() 와 둘 사이 */
function timely(k,a,b,S){const A=a.info||{},B=b.info||{},m=minuteNow(),t=SKY.temp,o=manOf('boss');
  if(k.startsWith('after:')){const q=TOLD.get(k.slice(6));return!!q&&!q.next&&NOW-q.at>420&&NOW-q.at<21600&&[q.a,q.b].sort().join()===[a.id,b.id].sort().join()}
  switch(k){case'met':return!!A.met&&A.met.id===B.met?.id;case'split':return timely('met',a,b,S)&&[A.met.s,B.met.s].sort().join()==='반대,찬성';case'met1':return!!B.met&&A.met?.id!==B.met.id;
    case'pre':return!!B.pre;case'todo':return!!B.job;case'busy':return!!B.busy;case'right':return B.last?.ok===true&&!!B.last.name;case'wrong':return B.last?.ok===false&&!!B.last.name;
    case'bossout':return!!o&&!atHome(o)&&!o.path&&!o.sum&&o.duty!=='meet'&&!!whereIs(o)&&(o.away||a.lvNow()!==o.lvNow()||farOf(a,o)>6);case'bossask':return A.asks>0&&!!o&&!o.away&&atHome(o);
    case'where':return true;case'noon0':return m>=718&&m<742&&dry()&&[a,b].every(p=>!p.duty&&!mealOf(p).done&&!p.pack);case'ateout':case'atein':return m>=752&&m<850&&b.meal?.was===(k==='ateout'?'out':'in')&&(k==='atein'||a.meal?.was==='out');
    case'camein':return NOW-(b.came??-1e9)<200&&NOW-(a.came??-1e9)>400;case'pack':return b.pack?.st==='porch';case'up':return!!indexMove&&indexMove.q>0;case'down':return!!indexMove&&indexMove.q<0;
    case'mon':{const d=kstNow();return d.getUTCDay()===1&&m>=450&&m<690}case'warm':return t!=null&&t>=13;case'cold':return t!=null&&t<8;default:return!!S[k]}}
/* 셋째 사람: 찾아가거나 끼어들 사람은 한가해야 하고, 말에만 나오는 사람은 어디 있는지만 알면 됨 */
function third(s,a,b){const go=s.q.some(q=>q.k==='tell'),in_=s.q.some(q=>q.k==='join'),far=o=>o.lvNow()!==a.lvNow()||farOf(a,o)>6,L=folk.filter(o=>o!==a&&o!==b&&(s.c==='*'?!['boss','chief'].includes(o.id):o.id===s.c)&&(o.id==='boss'?!go||atHome(o)&&!o.guest:go?alone(o)&&far(o):in_?alone(o)&&o.lvNow()===a.lvNow()&&farOf(a,o)<15:!!whereIs(o)&&(o.away||far(o))));return L.length?oneOf(L):null}
/* 업무 중이면 하던 일에서 멀리 떠나는 장면은 고르지 않음(장중에는 짧은 휴식만) */
const LEISURE=['out','walk','lunch','sit','window'],CAN={brew:(a,b)=>!a.vs&&!b.vs&&!!barFor(a,b),desk:(a,b)=>!!byId(a.home)&&!taken({id:a.home,n:0},a),board:a=>!!boardFor(a),window:(a,b)=>!!paneFor(a,b),sit:(a,b)=>!!pairSeats(a,b),out:()=>mild(),shelf:a=>!!shelfFor(a)};
function suits(s,a,b,S){if(s.a==='*'?['boss','chief'].includes(a.id):s.a!==a.id)return null;if(s.b==='*'?['boss','chief'].includes(b.id):s.b!==b.id)return null;if(!s.when.every(k=>timely(k,a,b,S)))return null;
  const P={a,b},work=a.duty==='work'||b.duty==='work';for(const q of s.q)if(q.k&&(work&&LEISURE.includes(q.k)||CAN[q.k]&&['a','b'].includes(q.x[0]||'a')&&!CAN[q.k](P[q.x[0]||'a'],P[(q.x[0]||'a')==='a'?'b':'a'])))return null;
  if(s.c){P.c=third(s,a,b);if(!P.c)return null}return P}
/* 장면 고르기: 때가 딱 맞는 것과 그 두 사람만의 것을 먼저, 최근에 한 것은 하지 않음 */
function cast1(pairs){const S0=nowIs(),O=[];for(const[a,b]of pairs){const v=bondOf(a,b),S={...S0,low:v<44,high:v>=68,dog:!!dog?.g&&[a,b].some(p=>Math.hypot(dog.g.position.x-p.g.position.x,dog.g.position.z-p.g.position.z)<3.2&&Math.abs(dog.g.position.y-p.g.position.y)<1)};
    for(const s of SCENES){const last=TOLD.get(s.id);if(last&&NOW-last.at<5400)continue;const P=suits(s,a,b,S);if(P)O.push([s,P,(s.b!=='*'?3.4:s.a!=='*'?1.6:1)*(s.when.some(k=>k.startsWith('after'))?7:s.when.some(k=>['met','split','met1','pre','noon0','ateout','bossask'].includes(k))?3.6:s.when.length?1.8:1)])}}
  if(!O.length)return null;let u=rnd()*O.reduce((q,o)=>q+o[2],0),n=0;while(n<O.length-1&&(u-=O[n][2])>0)n++;return O[n]}
/* 장면 시작. near_ 는 두 사람이 이미 마주 서 있거나 나란히 앉아 있을 때 */
function begin(s,P,near_){const R={s,P,live:[],q:near_?s.q:[{k:'come',x:['a','b']},...s.q],n:0,t:.7+rnd()*.7,out:[],v:{},eye:null,g:null,bad:false,said:0,tk:null};if(s.when.includes('ateout'))R.v.dish=oneOf(DISH[(SKY.temp??15)<8?0:SKY.temp>25?2:1]);bind_(R,P.a,P.b);/* 뒤에 찾아갈 사람은 그때까지 자리에 있음 */if(P.c&&s.q.some(q=>q.k==='tell'||q.k==='join'))P.c.kept=R;TOLD.set(s.id,{a:P.a.id,b:P.b.id,at:NOW});for(const k of s.when)if(k.startsWith('after:')){const q=TOLD.get(k.slice(6));if(q)q.next=1}STAGES.push(R);return true}
/* 이야기하는 두 사람 정하기 */
function bind_(R,a,b,c){R.live=[a,b,...(c?[c]:[])];R.tk={a,b,now:null,L:[],i:0,t:9};for(const p of R.live){p.tale=R;p.tk=R.tk;p.word=null}}
function free_(R,p){if(p.tale===R)p.tale=null;if(p.tk===R.tk)p.tk=null;p.along=null;p.giv=null;p.idle_=14+rnd()*20;p.mute=Math.max(p.mute||0,8);p.calm_=NOW+(p.duty==='work'?420:240)+rnd()*240}
/* 하던 이야기를 조용히 그만둠 */
function quit(R){const i=STAGES.indexOf(R);if(i>=0)STAGES.splice(i,1);for(const p of R.live){if(p.tale!==R)continue;free_(R,p);if(p.mode!=='use')p.todo=null;p.bar=null;p.left=Math.min(p.left,.6+rnd()*2)}}
/* 다 마침: 조금 가까워지고, 정해 둔 다음 일로 감 */
const NEXT={home:p=>!!byId(p.home)&&!taken({id:p.home,n:0},p)&&p.toSeat({id:p.home,n:0}),print:p=>p.do_print(),tel:p=>p.do_tel(),water:p=>p.do_water(),bin:p=>p.do_bin(),fridge:p=>p.do_fridge(),pet:p=>p.do_pet?.(),sleep:p=>p.do_sleep()};
const nearer=(a,b)=>{if(a.id==='boss'||b.id==='boss')return;const k=BD.pair(a.id,b.id);if(!HOST)setBonds({...bonds,[k]:Math.min(100,bondOf(a,b)+.6)});outward('chat',{a:a.id,b:b.id})};
function close_(R){STAGES.splice(STAGES.indexOf(R),1);const L=R.live;for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)nearer(L[i],L[j]);
  for(const p of R.live){free_(R,p);p.left=.4+rnd()*1.6}for(const[w,k]of R.out){const p=R.P[w];if(!p||p.tale||p.away)continue;if(k==='home'&&atHome(p)){p.left=p.spell();continue}p.todo=[()=>!!NEXT[k](p)];p.left=.2+rnd()*.9}for(const p of R.live)if(atHome(p)&&!R.out.some(([w])=>R.P[w]===p))p.left=p.spell()}
/* 글의 { } 를 실제 값으로. say 면 소리로 읽을 말: 종목 이름, 할 일, 지수처럼 그때그때 다른 값은 뜻이 같은 말로 바꿔 읽음 */
const SPOKE={m:()=>'그',ln:()=>'그',todo:()=>'적어 둔 그거',ask:()=>'결재하실 게',q:()=>indexMove.q>0?'지수가 올랐':'지수가 내렸어요',cw:x=>x.replace(/객실 \d/,'객실').replace(' · ',' ')};
function fillIn(R,t,say){const{a,b,c}=R.P,A=a.info||{},B=b.info||{},me=SELF[b.id]||SELF.any,my=SELF[a.id]||SELF.any,his=SELF[c?.id]||SELF.any,M=B.met||A.met,v=R.v,q=indexMove?.q,
    F={a:()=>callOf(a),b:()=>callOf(b),c:()=>c?callOf(c):'',m:()=>M?.name,bs:()=>oneOf(SIDES[B.met?.s]||SIDES.중립),as:()=>oneOf(A.met&&A.met.s===B.met?.s?SIDEA.same:SIDEA[A.met?.s]||SIDEA.중립),end:()=>ENDS[M?.r||''],todo:()=>B.job,ask:()=>A.asks?`결재하실 게 ${A.asks}건`:'',cw:()=>c?whereIs(c):'',q:()=>q==null?'':`${indexMove.n} ${q>0?'+':''}${q.toFixed(1)}%`,temp:()=>SKY.temp==null?'':`${SKY.temp<0?'영하 ':''}${Math.abs(Math.round(SKY.temp))}도`,ln:()=>B.last?.name,aim:()=>me.aim,how:()=>me.how,aima:()=>my.aim,bel:()=>me.bel,bela:()=>my.bel,off:()=>me.off[0],offa:()=>my.off[0],offd:()=>me.off[1],yes:()=>his.yes,q1:()=>his.ask[0],q2:()=>his.ask[1],q3:()=>his.ask[2],dish:()=>v.dish};
  let ok=true;const s=t.replace(/\{([a-z0-9]+)(은|이|을)?\}/g,(_,k,j)=>{const x=k==='cw'?F.cw():v[k]??=F[k]?.();if(!x){ok=false;return''}if(say&&SPOKE[k])return j?'그건':SPOKE[k](x);return j?josa(x,j,{은:'는',이:'가',을:'를'}[j]):x});return ok?s:''}

/* ── 같이 하는 일 ── 한 가지를 마칠 때까지 여러 순간에 걸쳐 이어짐. false 면 장면을 그만둠 */
const walk_=(R,p,f)=>{p.unpair();p.todo=[()=>{if(p.tale!==R||!f()){R.bad=true;p.stay('idle',null,1)}return true}];p.left=Math.min(p.left,.1+rnd()*.6)};
function*till(R,f,s=45){const t=NOW+s;while(!f()){if(R.bad||NOW>t)return false;yield}return true}
/* 가서 서 있기. 다 가면 ok() */
const stand=(R,p,lv,q,face,ok,mode='talk')=>()=>p.goTo(lv,q,()=>{if(p.tale!==R)return p.stay('idle',null,.5);p.stay(mode,typeof face==='function'?face():face,99);ok()});
/* 자리가 다른 사람과 겹치지 않는지 */
const airy=(lv,q,me,d=.62)=>folk.every(o=>me.includes(o)||o.away||o.hid||o.lvNow()!==lv||Math.hypot(o.g.position.x+11-q[0],o.g.position.z+13-q[1])>d);
/* 곁에 설 자리: 책상에 앉은 사람은 비스듬히 뒤, 편한 자리에 앉은 사람은 앞이나 옆, 선 사람은 마주 봄 */
function besideOf(b,a,right){const l=b.lvNow(),w=b.where(),A=b.g.rotation.y,s=Math.sin(A),c=Math.cos(A),C=b.sitK>.5?b.desk?[[-.5,-.75],[-.5,.75],[-.1,-.95],[-.1,.95]]:b.tb?[[-.3,-.72],[-.3,.72],[-.6,-.5],[-.6,.5]]:[[1.15,-.4],[1.15,.4],[.6,-1],[.6,1],[0,-1],[0,1]]:[[1,0],[.8,-.6],[.8,.6],[.1,-1],[.1,1]];let best=null,bd=1e9;
  C.forEach(([f,r],n)=>{const q=near(l,w[0]+s*f-c*r,w[1]+c*f+s*r,.42);if(!q||Math.hypot(q[0]-w[0],q[1]-w[1])<.6||!airy(l,q,[a,b])||l===2&&q[0]>10.5&&q[0]<13&&q[1]<2)return;const e=(n>>1)*.8+(right&&r<0?.7:0)+(a.lvNow()===l?Math.hypot(q[0]-a.where()[0],q[1]-a.where()[1])*.2:0);if(e<bd){bd=e;best=q}});return best}
function*comeBy(R,a,b){let ok=0;a.unpair();
  if(b.id==='boss'&&atHome(b)){const q=CALLS.map(c=>near(2,c[0],c[1],.6)).find(q=>q&&airy(2,q,[a,b]));if(!q)return false;walk_(R,a,stand(R,a,2,q,Math.PI/2,()=>ok=1,'attend'));return yield*till(R,()=>ok,70)}
  const q=besideOf(b,a);if(!q)return false;const w=a.where();
  if(a.sitK<=0&&a.lvNow()===b.lvNow()&&Math.hypot(q[0]-w[0],q[1]-w[1])<.4)a.stay('talk',a.toward(b),99);else{walk_(R,a,stand(R,a,b.lvNow(),q,()=>a.toward(b),()=>ok=1));if(!(yield*till(R,()=>ok,100)))return false}
  if(farOf(a,b)>2.2)return false;if(b.sitK>.5){a.host=b;b.guest=a}else{a.pal=b;b.pal=a;b.stay('talk',b.toward(a),99)}
  yield*till(R,()=>Math.abs(turn_(a.toward(b)-a.g.rotation.y))<.5&&(b.sitK>.5||Math.abs(turn_(b.toward(a)-b.g.rotation.y))<.5),2.5);return true}
/* 커피 바와, 거기 앉을 자리 */
function barFor(a,b){const i=items.find(i=>i.t==='coffee'&&!folk.some(o=>o!==a&&(o.bar===i.id&&(o.mode==='use'||o.path)||o.mode==='use'&&o.u?.i===i)));if(!i)return null;const L=items.filter(s=>s.t==='stool'&&s.lv===i.lv&&Math.hypot(s.x-i.x,s.z-i.z)<4.6&&!taken({id:s.id,n:0},b)).sort((p,q)=>q.x-p.x);return L.length?{i,s:L[0]}:null}
/* 화면: 앉은 자리 앞의 모니터쯤 */
const screenOf=b=>[b.g.position.x+Math.sin(b.g.rotation.y)*.82,b.g.position.y+1.12,b.g.position.z+Math.cos(b.g.rotation.y)*.82];
const boardFor=a=>items.filter(i=>i.t==='wboard'&&!folk.some(o=>o!==a&&o.spot===i.id)).sort((p,q)=>(p.lv!==a.lvNow())-(q.lv!==a.lvNow()))[0];
const shelfFor=a=>items.filter(i=>bookcase(i)&&tomesOf(i).length&&a.front(i,.8)).sort((p,q)=>Math.hypot(p.x-a.where()[0],p.z-a.where()[1])-Math.hypot(q.x-a.where()[0],q.z-a.where()[1]))[0];
/* 창가: [가운데 x, z, 보는 쪽] */
const PANES=[[1.5,22.6,-1],[1.5,15.4,-1],[1.5,12.4,-1],[20.4,18.2,1],[20.4,12.6,1],[6.4,24.6,0],[8,24.6,0],[14,24.6,0],[16.2,24.6,0]];
function paneFor(a,b){let best=null,bd=1e9;const w=a.where();for(const[x,z,d]of PANES){const s=d?[0,.43]:[.43,0],p=near(1,x-s[0],z-s[1],.35),q=near(1,x+s[0],z+s[1],.35);if(!p||!q||Math.hypot(p[0]-q[0],p[1]-q[1])<.68||!airy(1,p,[a,b],1)||!airy(1,q,[a,b],1))continue;const e=Math.hypot(x-w[0],z-w[1])+rnd()*4;if(e<bd){bd=e;best={p,q,a:d?d*Math.PI/2:0,eye:[X(x+d*9),1.2,Z(z+(d?0:9))]}}}return best}
/* 나란히 앉을 두 자리 */
function pairSeats(a,b){const S=[],lv=a.lvNow()===2&&b.lvNow()===2?2:1,w=a.where();for(const i of items)if(i.lv===lv&&T[i.t].sit&&!T[i.t].chair&&!T[i.t].lie&&!['alu','spa','stool'].includes(i.t))T[i.t].sit.forEach((s,n)=>{const q={id:i.id,n};if(!taken(q,a)&&!taken(q,b)){const p=spin(s,i.x,i.z,i.a);S.push({q,x:p.x,z:p.z,a:p.a})}});let best=null,bd=1e9;
  for(let i=0;i<S.length;i++)for(let j=i+1;j<S.length;j++){const d=Math.hypot(S[i].x-S[j].x,S[i].z-S[j].z);if(d<.6||d>2.25)continue;const e=Math.hypot(S[i].x-w[0],S[i].z-w[1])+rnd()*5;if(e<bd){bd=e;best=[S[i].q,S[j].q]}}return best}
const sits=(R,p,s)=>walk_(R,p,()=>p.toSeat(s)),sat=(p,s)=>()=>p.mode==='sit'&&p.sitK===1&&p.seat?.id===s.id;
const DO={
  *come(R,[x,y]){return yield*comeBy(R,R.P[x],R.P[y])},
  /* 셋째 사람을 찾아감. 듣던 사람은 제 일로 돌아감 */
  *tell(R,[x,y]){const a=R.P[x],c=R.P[y],b=R.live.find(p=>p!==a);c.kept=null;if(c.id!=='boss'&&!alone(c)||c.id==='boss'&&!atHome(c))return false;a.unpair();nearer(a,b);free_(R,b);b.left=.5+rnd()*1.5;b.todo=null;if(atHome(b))b.left=b.spell();bind_(R,a,c);return yield*comeBy(R,a,c)},
  *join(R,[y]){const c=R.P[y],[a,b]=R.live;c.kept=null;if(!alone(c))return false;bind_(R,a,b,c);const m=[(a.g.position.x+b.g.position.x)/2+11,(a.g.position.z+b.g.position.z)/2+13],f=Math.atan2(b.g.position.x-a.g.position.x,b.g.position.z-a.g.position.z),l=a.lvNow();let q=null,ok=0;for(const[e,d]of[[1,.95],[-1,.95],[1,1.2],[-1,1.2]]){const k=near(l,m[0]+Math.cos(f)*e*d,m[1]-Math.sin(f)*e*d,.4);if(k&&airy(l,k,[c],.7)){q=k;break}}if(!q)return false;
    walk_(R,c,stand(R,c,l,q,()=>Math.atan2(X(m[0])-c.g.position.x,Z(m[1])-c.g.position.z),()=>ok=1));return yield*till(R,()=>ok,40)},
  /* 한 사람이 커피를 내려 앉아 있는 사람에게 건네줌 */
  *brew(R,[x]){const a=R.P[x],b=R.live.find(p=>p!==a);/* 다른 사람이 내리는 중이면 조금 기다림 */if(!(yield*till(R,()=>barFor(a,b),30)))return false;const B=barFor(a,b);if(a.vs||b.vs)return false;a.unpair();b.unpair();const s={id:B.s.id,n:0};let ok=0;if(!sat(b,s)())sits(R,b,s);
    walk_(R,a,()=>{if(!a.do_brew(B.i))return false;a.todo.push(()=>{const q=besideOf(b,a,true);if(!q||b.sitK<1){R.bad=true;a.stay('idle',null,1);return true}if(!stand(R,a,b.lvNow(),q,()=>a.toward(b),()=>ok=1)())R.bad=true;return true});return true});
    if(!(yield*till(R,()=>ok&&b.sitK===1,110)))return false;a.host=b;b.guest=a;yield*till(R,()=>Math.abs(turn_(a.toward(b)-a.g.rotation.y))<.35,2);if(!a.coffee)return false;a.giv={o:b,t:0,mine:true};b.giv={o:a,t:0};yield*till(R,()=>!a.giv&&!b.giv,4);return true},
  *desk(R,[x]){const b=R.P[x],a=R.live.find(p=>p!==b),s={id:b.home,n:0},i=byId(b.home);if(!i)return false;a.unpair();b.unpair();if(!sat(b,s)()){let ok=0;sits(R,b,s);const q=near(i.lv,i.x-Math.sin(i.a)*1.35+Math.cos(i.a)*.9,i.z-Math.cos(i.a)*1.35-Math.sin(i.a)*.9,1);if(q)walk_(R,a,stand(R,a,i.lv,q,()=>a.toward(b),()=>ok=1,'idle'));if(!(yield*till(R,()=>sat(b,s)()&&(ok||!q),60)))return false}
    if(!(yield*comeBy(R,a,b)))return false;R.eye=screenOf(b);a.face0=Math.atan2(R.eye[0]-a.g.position.x,R.eye[2]-a.g.position.z);return true},
  /* 칠판에 그리는 동안 곁에서 봄 */
  *board(R,[x]){const a=R.P[x],b=R.live.find(p=>p!==a),i=boardFor(a);if(!i)return false;a.unpair();b.unpair();const q=spin({x:.95,z:T[i.t].d/2+1.3},i.x,i.z,i.a),p=near(i.lv,q.x,q.z,.6);let ok=0;if(!p)return false;walk_(R,a,()=>a.do_board(i));walk_(R,b,stand(R,b,i.lv,p,()=>Math.atan2(X(i.x)-b.g.position.x,Z(i.z)-b.g.position.z),()=>ok=1));if(!(yield*till(R,()=>ok&&a.mode==='use'&&a.u?.k==='write'&&a.u.t>1.5,80)))return false;R.eye=[X(i.x),floorY(i.lv)+1.4,Z(i.z)];return true},
  *window(R){const[a,b]=R.live,W=paneFor(a,b);if(!W)return false;a.unpair();b.unpair();const near_=Math.hypot(a.where()[0]-W.p[0],a.where()[1]-W.p[1])+Math.hypot(b.where()[0]-W.q[0],b.where()[1]-W.q[1])<Math.hypot(a.where()[0]-W.q[0],a.where()[1]-W.q[1])+Math.hypot(b.where()[0]-W.p[0],b.where()[1]-W.p[1]),[p,q]=near_?[W.p,W.q]:[W.q,W.p];let n=0;for(const[o,k]of[[a,p],[b,q]])walk_(R,o,stand(R,o,1,k,W.a,()=>n++));if(!(yield*till(R,()=>n>1,60)))return false;R.eye=W.eye;return true},
  *sit(R){const[a,b]=R.live,S=pairSeats(a,b);if(!S)return false;a.unpair();b.unpair();sits(R,a,S[0]);sits(R,b,S[1]);return yield*till(R,()=>sat(a,S[0])()&&sat(b,S[1])(),70)},
  /* 마당: 문 앞에서 만나, 숲 쪽으로 난 돌길을 나란히 걸음 */
  *out(R){const[a,b]=R.live,p=near(4,10.3,28.35,.8),q=near(4,11.35,28.35,.8);let n=0;if(!p||!q)return false;a.unpair();b.unpair();walk_(R,a,stand(R,a,4,p,.35,()=>n++));walk_(R,b,stand(R,b,4,q,-.35,()=>n++));if(!(yield*till(R,()=>n>1,90)))return false;R.eye=[X(10.8),1.6,Z(44)];return true},
  *walk(R){const[a,b]=R.live,[s,o]=a.where()[0]<b.where()[0]?[10.45,11.4]:[11.4,10.45],p=near(4,s,41.4,.8),q=near(4,o,41.4,.8);if(!p||!q)return false;const end=(m,h)=>()=>{if(m.tale!==R)return m.stay('idle',null,.5);m.along=null;m.stay('talk',m.toward(h),99)};walk_(R,a,()=>a.goTo(4,p,end(a,b)));walk_(R,b,()=>b.goTo(4,q,end(b,a)));a.left=b.left=.1;R.eye=null;R.move=true;if(!(yield*till(R,()=>a.path&&b.path,5)))return false;a.along=b;b.along=a;return true},
  *here(R){const[a,b]=R.live;if(!(yield*till(R,()=>!a.path&&!b.path&&!a.todo?.length&&!b.todo?.length,40)))return false;R.move=false;a.pal=b;b.pal=a;a.stay('talk',a.toward(b),99);b.stay('talk',b.toward(a),99);return true},
  /* 책장에서 책을 꺼내 펴 봄 */
  *shelf(R,[x]){const b=R.P[x],a=R.live.find(p=>p!==b),i=shelfFor(b);if(!i)return false;a.unpair();b.unpair();let ok=0,by=0;/* 둘이 같이 책장으로: 한 사람은 책을 빼고, 한 사람은 그 옆에 섬 */walk_(R,b,()=>{if(!b.do_book(i))return false;const k=b.tome,q=[1,-1].map(e=>{const s=spin({x:k.x+.15+e*1.15,z:T[i.t].d/2+.95},i.x,i.z,i.a);return near(i.lv,s.x,s.z,.7)}).find(p=>p&&trip(a.lvNow(),a.where(),i.lv,p));if(!q)return false;walk_(R,a,stand(R,a,i.lv,q,()=>a.toward(b),()=>by=1));b.todo=[()=>{if(!b.tome?.out)R.bad=true;else{b.stay('read',i.a+Math.PI+.9,99);b.spot=i.id;ok=1}return true}];return true});if(!(yield*till(R,()=>ok&&by,90)))return false;a.pal=b.pal=null;b.stay('read',b.toward(a)+.5,99);R.eye=null;return true},
  *lunch(R){for(const p of R.live){const M=mealOf(p);M.out=true;M.done=false;M.at=0;M.back=752}return true},
  *wait(R,[s]){R.eye??=null;yield*till(R,()=>false,+s);return true}
};
/* 이야기하면서 보는 곳: 말하는 사람은 상대를 보다가 같이 보는 것(화면 · 칠판 · 창밖)으로, 듣는 사람은 말이 시작될 때 돌아봄 */
function regard(p){const R=p.tale,c=R.tk.now,k=NOW-R.said,o=c&&c!==p?c:R.tk.a===p?R.tk.b:R.tk.a;if(p.mode==='use'||p.path&&!(R.move&&c&&k<1.6))return null;if(R.star)return p===R.star?c&&c!==p&&k<2.4?c:R.P.a:c&&c!==p&&k<2.2?c:R.star;if(!R.eye)return o;return(c===p?k<1.2||k>2.6&&k<3.8:c&&k>.35&&k<2.2)?o:{at:R.eye}}
/* 잔 건네기: 두 사람 사이에서 손이 만나 옮겨 감 */
Person.prototype.gives=function(dt){const c=this.giv;if(!c)return;c.t+=dt;const o=c.o,g=this.g.position,h=o.g.position;if(c.t>2.1||o.away||this.path||o.path){this.giv=null;return}const low=this.sitK>.5||o.sitK>.5,D=V(h.x-g.x,0,h.z-g.z).normalize(),C=V((g.x+h.x)/2,Math.min(g.y,h.y)+(low?1.2:1.14),(g.z+h.z)/2).addScaledVector(D,c.mine?-.012:.012),k=smooth(0,.85,c.t)*(1-smooth(1.2,1.95,c.t));
  if(c.mine&&c.t>1.02&&!c.did){c.did=1;/* 잔이 그대로 건너감 */o.vs=this.vs;this.vs=null;if(o.vs)o.vs.at=null}this.mugged=1;this.mug(C,k,0);this.mugged=0};
/* 화면이나 칠판을 가리키며 말함 */
Person.prototype.points=function(dt){const R=this.tale,on=R?.eye&&!R.move&&R.tk.now===this&&['desk','board'].includes(R.k)&&this.mode==='talk'&&NOW-R.said>.5&&NOW-R.said<2.6,k=this.pnt=K_((this.pnt||0)+(on?dt*2.2:-dt*2),0,1);if(on)this.pntAt=R.eye;if(k<.01||!this.pntAt)return;const g=this.g.position,a=this.g.rotation.y,D=V(this.pntAt[0]-g.x,0,this.pntAt[2]-g.z).normalize(),r=D.x*-Math.cos(a)+D.z*Math.sin(a),i=this.cupped||r<0?1:0,o=i?-1:1,e=k*k*(3-2*k),P=V(g.x-Math.cos(a)*o*.16,g.y+1.16*this.k,g.z+Math.sin(a)*o*.16).addScaledVector(D,.42*this.k);this.hold2(i,P,e,V(this.arm[i][2]*.5,-1,-.3),'point');this.aim(i,V(D.x,-.08,D.z).normalize(),V(0,-1,0),e)};
/* 매 순간 */
const cut_=p=>p.away||p.asleep||p.sum||p.errand||p.hi5||p.tel||p.chg||p.info?.on||p.duty==='meet'||p.duty==='off';
function stageRun(dt){for(const R of[...STAGES]){thin_(R);const L=R.live;if(L.some(p=>p.tale!==R||cut_(p))||R.bad){quit(R);continue}
    /* 휴대폰을 볼 때는 잠깐 기다림 */if(!R.star&&!R.crowd&&L.some(p=>p.fn_&&!p.fn_.own)){for(const p of L)if(!p.path)p.left=Math.max(p.left,2);if((R.off=(R.off||0)+dt)>14)quit(R);continue}
    for(const p of L)if(!p.todo?.length&&!p.path)p.left=Math.max(p.left,1.5);for(const c of[R.P.b,R.P.c])if(c?.kept===R&&!c.path&&!c.todo?.length&&!c.need)c.left=Math.max(c.left,2);
    if(R.g){const r=R.g.next();if(!r.done)continue;R.g=null;if(r.value===false){quit(R);continue}R.t=.45+rnd()*.5;continue}
    if(R.n&&!R.move&&(R.k!=='board'&&L.some(p=>p.path||p.cs&&p.mode!=='sit')||farOf(R.tk.a,R.tk.b)>3.6)){quit(R);continue}
    const w=R.tk.now;if((R.t-=dt)>0||w&&voicing(w))continue;const q=R.q[R.n++];if(!q){close_(R);continue}
    if(q.k==='do'){R.out.push(q.x);R.t=0;continue}for(const p of L)p.word=null;
    if(q.k){R.tk.now=null;R.eye=null;R.k=q.k;R.g=DO[q.k](R,q.x);continue}
    const p=R.P[q.w],t=fillIn(R,q.t);if(!t||p.tale!==R){quit(R);continue}R.tk.now=p;R.said=NOW;utter(p,t,false,fillIn(R,q.t,1));R.t=p.word.t+.16+rnd()*.4}
  /* 누가 먼저 다가갈지: 저마다 쉬는 시간이 지난 사람 가운데서 */if((castT-=dt)>0)return;castT=26+rnd()*44;if(STAGES.length>=(folk.filter(p=>!p.away&&!p.asleep).length>8?2:1))return;const L=folk.filter(p=>alone(p)&&NOW>(p.calm_||0)),P=[];if(L.length<2)return;for(let n=0;n<3;n++){const a=L[rnd()*L.length|0],O=L.filter(o=>o!==a&&(o.lvNow()===a.lvNow()||a.lvNow()!==4&&o.lvNow()!==4&&rnd()<.4));if(!O.length)continue;const b=closer(a,O);P.push([a,b],[b,a])}const c=cast1(P);if(c)begin(c[0],c[1],false)}
let castT=16;
/* 마주 섰거나 나란히 앉은 두 사람이 이야기를 시작할 때 */
function sceneOf(a,b){if(STAGES.length>1||[a,b].some(p=>!easy_(p)||p.hi5||NOW<(p.calm_||0)))return false;const c=cast1([[a,b],[b,a]]);return!!c&&begin(c[0],c[1],true)}
