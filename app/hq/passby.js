/* 새 사옥 — 지나가다 마주쳤을 때.
   편한 사이는 걸음을 늦추고 어디 가는지 묻고, 더 가까우면 잠깐 멈춰 서서 이야기함. 서먹하면 걸으면서 목례만 함. 밖에서 막 들어온 사람은 날씨 이야기부터 꺼냄.
   가는 곳은 그 사람이 정말로 가고 있는 곳, 날씨는 받아 온 예보에서만 옴. 글은 talks.js 의 MEET. AI 를 부르지 않음 */
'use strict';
const PASSING=[],SEEN_=new Map(),BYE_={brew:'brew',seat:'rest',spa:'rest',sun:'rest',cellar:'rest',stroll:'rest',sleep:'sleep',lunch:'meal',meal:'meal',off:'off',called:'called',meet:'meet',wc:'wc',box:'box',water:'water',print:'work',board:'work',hand:'work',visit:'work',errand:'work',neat:'work',sink:'work',bag:'work'},
  WHY_={book:'read',nap:'sleep',toss:'bin',tidy:'neat',use:'any',phone:'any',lock:'any',kit:'any',cake:''},SPOT_={'라운지':'라운지','커피 바':'커피 바','바':'바','자쿠지':'자쿠지','탈의실':'탈의실','대표실':'대표실','비서실':'비서실','회의':'회의실','서버':'서버실'};
/* 무엇을 하러 나섰는지 적어 둠: [하려는 일, 그때 정한 갈 곳] */
for(const k of Object.getOwnPropertyNames(Person.prototype))if(k.startsWith('do_')){const f=Person.prototype[k];Person.prototype[k]=function(...a){const r=f.apply(this,a);if(r&&this.path)this.for_=[k.slice(3),this.goal_];return r}}
/* 만나러 가는 사람 */
function towhom(p){if(p.pal)return p.pal;const h=p.errand&&!p.errand.told&&manOf(p.errand.to);if(h)return h;const G=p.goal_;let b=null,d=1.35;if(G)for(const o of folk){if(o===p||o.away||o.mode!=='sit'||o.lvNow()!==G[0])continue;const e=gap_(o.where(),G[1]);if(e<d){d=e;b=o}}return b}
/* 지금 정말로 가고 있는 곳. 모르거나 말하지 않을 일이면 '' */
function whither(p){const G=p.goal_,q=p.for_?.[1],f=q&&G&&(q===G||q[0]===G[0]&&gap_(q[1],G[1])<.3)?p.for_[0]:'';if(!p.path||!G||p.tale||p.cake_)return'';
  if(p.sum&&!p.sum.at)return'called';if(p.duty==='meet')return'meet';if(p.duty==='off')return'off';if(p.box||p.pack)return'box';if(p.hk==='bag')return'bag';
  if(p.going)return p.coat||!p.lk?p.going==='lunch'?'lunch':f==='lock'||!f?'any':f:'out';if(p.coat&&p.lk)return'coat';
  if(p.errand&&!p.errand.told)return'errand';if(p.want)return p.want.id===p.home?'home':T[byId(p.want.id)?.t]?.lie?.bed?'sleep':p.food?'meal':byId(p.want.id)?.lv===0?f==='spa'?'spa':'cellar':f==='sun'?'sun':'seat';
  const k=f in WHY_?WHY_[f]:f;return k&&MEET.to[k]?k:f?'any':''}
/* 가는 곳의 이름. 층이 다르면 층, 같은 층이면 가까운 구역 */
function spotName(p){const[l,q]=p.goal_;if(l!==p.lvNow())return{0:'지하',1:'1층',2:'2층',4:'마당'}[l];let b=null,d=2.8;for(const t of TAGS)if(t.lv===l){const e=Math.hypot(t.p.x+11-q[0],t.p.z+13-q[1]);if(e<d){d=e;b=t}}return b?SPOT_[b.e.textContent]||'':''}

/* ── 날씨 ── 시간별 예보(SKY.hr)는 어제 0시부터. 없으면 견주는 말을 하지 않음 */
const hourNow=()=>SKY.hr?Math.floor(((SKY.ms||Date.now())-SKY.hr.at)/36e5+.5):-1,hourName=h=>h===0?'밤 12':h<6?`새벽 ${h}`:h<12?`오전 ${h}`:h===12?'낮 12':h<18?`오후 ${h-12}`:h<21?`저녁 ${h-12}`:`밤 ${h-12}`,
  degrees=t=>`${t<=-.5?'영하 ':''}${Math.abs(Math.round(t))}도`,sinceYest=()=>{const t=SKY.hr?.T[hourNow()-24];return SKY.temp!=null&&Number.isFinite(t)?SKY.temp-t:null};
/* 일곱 시간 안에 올 비나 눈 */
function soonFall(){const h=SKY.hr,i=hourNow();if(!h||i<0||SKY.rain>.1||SKY.snow>.1)return null;for(let k=1;k<8;k++){const c=h.C[i+k];if(h.P[i+k]>=60&&c>=51)return{k:c>=71&&c<=77||c===85||c===86?'white':'soon',h:hourName((i+k)%24)}}return null}
/* 지금 날씨에서 말할 만한 것 하나 */
function skyKind(){if(SKY.code==null)return'';const t=SKY.temp,n=NORM_[kstNow().getUTCMonth()],d=sinceYest();if(SKY.snow>.1)return'snow';if(SKY.rain>.1)return'rain';
  if(t!=null){if(t>=30)return'hot';if(d!=null&&d<=-4&&t<16)return'colder';if(t<=-6||t<=n-4&&t<12)return'cold';if(d!=null&&d>=4&&t<24)return'warmer';if(t>=n+4&&t<22)return'warm'}
  if(SKY.wind>=9)return'wind';const s=soonFall();if(s)return s.k;return t!=null&&t>=12&&t<27&&dayK>.55&&SKY.cloud<.4?'nice':t!=null&&t<=0?'cold':''}

/* 밖에서 들어온 지 sec 초가 안 됐고 아직 날씨 이야기를 하지 않은 사람 */
const skyFresh=(p,sec)=>p.in_&&NOW-p.in_<sec&&p.skyd!==p.in_;
function skyTalk(p,o,sec){const a=skyFresh(p,sec)?p:skyFresh(o,sec)?o:null,b=a===p?o:p,S=a&&b.id!=='boss'&&a.id!=='boss'&&MEET.sky[skyKind()];if(!S)return null;a.skyd=a.in_;const F=skyFill();return{a,b,L:[lineOf_(S[0],a,F),lineOf_(S[1],b,F)]}}

/* ── 말 고르기 ── */
const fillLine=(r,F)=>r.replace(/\{w\}로/,()=>F.w+(/[지하바]$/.test(F.w)||!((([...F.w].at(-1)).charCodeAt(0)-0xac00)%28)||(([...F.w].at(-1)).charCodeAt(0)-0xac00)%28===8?'로':'으로')).replace(/\{(\w)\}/g,(_,k)=>F[k]??'');
function lineOf_(s,p,F={}){const L=s.split('|'),a=(L[MEET.manner[p.id]||0]||L[0]).split('/').filter(x=>!(p.said_||[]).includes(x)),t=a.length?a:(L[MEET.manner[p.id]||0]||L[0]).split('/'),r=t[rnd()*t.length|0];/* 방금 한 말은 다시 하지 않음 */(p.said_??=[]).push(r);if(p.said_.length>7)p.said_.shift();return fillLine(r,F)}
const skyFill=()=>({t:SKY.temp==null?'':degrees(SKY.temp),d:Math.abs(Math.round(sinceYest()||0)),h:soonFall()?.h||''}),
  timeKey=()=>{const h=minuteNow()/60;return h>=5&&h<10?'am':h>=18&&h<22?'pm':h>=22||h<5?'late':''},hello_=p=>{const k=timeKey();return k&&rnd()<.7?lineOf_(MEET.time[k],p):HELLO[p.id]||HELLO.any};
/* 어디 가는지 묻고, 대답하고, 보냄 */
function askLines(p,o,stop){const wp=whither(p),wo=whither(o);if(!wp&&!wo)return null;let a,b;if(wp&&wo)[a,b]=p.tr.social*p.tr.lively*(.6+rnd()*.8)>o.tr.social*o.tr.lively?[p,o]:[o,p];else[a,b]=wo?[p,o]:[o,p];
  let w=whither(b);const c=['visit','hand','errand','chat'].includes(w)?towhom(b):null;if(c===a)return null;if(['visit','hand','errand','chat'].includes(w)&&!c)w='any';
  const n=['any','seat','cellar','home','brew'].includes(w)&&rnd()<(w==='any'?1:.3)?spotName(b):'',F={b:callOf(b),c:c?callOf(c):'',w:n,...skyFill()},out=['stroll','lunch','off','sun','fetch','out'].includes(w)?soonFall()?.k==='soon'?'wet':SKY.temp!=null&&SKY.temp<=3?'cold':'':'';
  /* 보이는 것은 짐작해서: 외투, 가방, 손에 든 잔과 상자 */const g=w==='coat'?SKY.temp==null?'':SKY.temp<=5?'chill':'mild':(w==='brew'?b.vs?.own:w==='stroll'?b.coat:w==='box'?b.box:w in MEET.guess)?w:'',G=g&&rnd()<(w==='coat'?.75:.6)&&MEET.guess[g];
  const L=[lineOf_(G?G[0]:bondOf(a,b)>=70&&rnd()<.5?MEET.call:MEET.ask,a,F),lineOf_(G?G[1]:n?MEET.go:MEET.to[w],b,F),lineOf_(MEET.bye[G&&g==='chill'?'thaw':out&&rnd()<.7?out:BYE_[w]||'any'],a,F)];if(stop&&rnd()<.6)L.push(lineOf_(MEET.back,b,F));return{a,b,L}}

/* ── 마주침 ── */
const chatty=(p,g)=>!p.tk&&!p.tale&&!p.tel&&!p.fn_&&!p.food&&!p.asleep&&!p.chg&&(g||!p.give_)&&!p.push_&&!p.cake_&&!p.wet&&!p.clap&&!p.giv&&!(p.word&&!p.word.mind),
  onStep=p=>{const[x,z]=p.where();return x>13.8&&x<17.1&&z<4.7&&p.lvNow()!==4};
/* 멈춰 서도 되는 곳: 넓고, 문이나 계단에서 떨어진 곳. 불려 가거나 회의에 가는 사람은 서지 않음 */
/* 멈춰 서서 이야기할 만한 데인지. 가방을 든 채로는, 또 캐비닛이나 커피 기계를 쓰려는 사람이 있는 앞에서는 걸으면서만 말함 */
const haltable=p=>{const[x,z]=p.where(),l=p.lvNow();return!onStep(p)&&!p.hk&&!items.some(i=>(i.t==='locker'||i.t==='coffee')&&i.lv===l&&Math.hypot(i.x-x,i.z-z)<3.4&&(lineAt(i).length||folk.some(o=>(o.lk||o.nr_)?.i===i)))&&room(l,x,z)>.5&&!p.sum&&p.duty!=='meet'&&p.duty!=='off'&&!p.hurry&&!p.box&&!gates.some(g=>g.lv===l&&Math.hypot(g.x+11-x,g.z+13-z)<1.6)};
function kindOf(p,o,ago){if(p.id==='boss'||o.id==='boss')return ago>600&&chatty(p)&&chatty(o)?'boss':'nod';if(!chatty(p)||!chatty(o))return'nod';
  const W=bondOf(p,o)+16*(Math.sqrt(p.tr.social*o.tr.social)-1),u=rnd(),q=NOW-Math.max(p.askd??-1e9,o.askd??-1e9)>100;if(ago<300)return W>=42&&u<.35?'again':'nod';
  /* 밖에서 막 들어온 사람 */if(W>=36&&u<.85&&skyKind()&&(skyFresh(p,150)||skyFresh(o,150)))return'sky';
  if(W<42)return u<.25?'hi':'nod';if(!whither(p)&&!whither(o))return u<.5?'hi':'wave';
  /* 방금 누구와 이야기한 사람은 짧게 */if(!q)return u<.35?'hi':u<.6&&W>=58?'wave':'nod';if(W<58)return u<.42?'ask':u<.48?'stop':u<.74?'hi':'nod';if(W<74)return u<.42?'ask':u<.72?'stop':u<.86?'hi':'wave';return u<.3?'ask':u<.88?'stop':'wave'}
/* 한 번 마주친 동안에는 처음 정한 대로 */
function meets(p,o,d){const k=BD.pair(p.id,o.id);let m=SEEN_.get(k);if(!m||NOW-m.at>9)SEEN_.set(k,m={at:NOW,kind:kindOf(p,o,m?NOW-m.at:1e9)});m.at=NOW;if(m.done)return false;let K=m.kind;const talk=['ask','stop','sky'].includes(K);if(d>(talk?3.5:2.7))return false;m.done=1;p.hi=o.hi=22;
  const nod=(q,r,x={})=>q.greet={o:r,t:1.5,wave:false,...x},plain=()=>{nod(p,o);nod(o,p,{t:1.6});return true};
  if(K==='boss'){const s=p.id==='boss'?o:p,b=s===p?o:p,t=timeKey();nod(s,b,{t:1.7,deep:1});nod(b,s,{t:1.3});utter(s,lineOf_(MEET.boss[t==='am'||t==='late'?t:'day'],s),false);return true}
  if(K==='wave'){const v=bondOf(p,o),w=q=>q.tr.social*q.tr.lively*(v>=70?1.6:v<42?.7:1)>1.1;nod(p,o,{wave:w(p)});nod(o,p,{t:1.6,wave:w(o)});return true}
  if(K==='hi'||K==='again'){const[a,b]=p.tr.social*p.tr.lively>=o.tr.social*o.tr.lively?[p,o]:[o,p];nod(a,b);nod(b,a,{t:1.9});openPass({a,b,L:K==='again'?[lineOf_(MEET.again,a)]:rnd()<.55?[hello_(a),hello_(b)]:[hello_(a)],slow:.86});return true}
  if(K==='sky'){const s=skyTalk(p,o,150);if(!s)return plain();openPass({...s,stop:haltable(p)&&haltable(o)&&rnd()<.4});return true}
  if(K==='stop'&&!(haltable(p)&&haltable(o)))K='ask';if(K==='ask'||K==='stop'){const c=askLines(p,o,K==='stop');if(!c)return plain();p.askd=o.askd=NOW;openPass({...c,stop:K==='stop'});return true}
  return plain()}
/* 마주 선 두 사람 c = {a, b, L 말, stop 멈춰 섬, here 멈춘 뒤, slow 걸음} */
function openPass(c){Object.assign(c,{i:0,t:.1,now:null,pass:true,slow:c.slow||(c.stop?.8:onStep(c.a)||onStep(c.b)?.8:.55)});for(const p of[c.a,c.b]){const o=p===c.a?c.b:c.a;p.tk=p.pass_=c;p.word=null;if(!p.greet||p.greet.o!==o)p.greet={o,t:14,soft:1};if(!p.path&&p.mode!=='sit'&&/* 캐비닛 차례를 기다리는 사람은 제 차례가 오면 바로 감 */!(p.hk||p.coat&&p.lvNow()!==4)){p.left=Math.max(p.left,c.stop?10:5);if(p.mode==='idle')p.face0=p.toward(o)}}PASSING.push(c)}
/* 헤어질 때 오른쪽으로 비켜 감 */
function sideStep(p,o){const l=p.lvNow(),w=p.where(),a=p.toward(o),q=[w[0]+Math.sin(a)*.62-Math.cos(a)*.37,w[1]+Math.cos(a)*.62+Math.sin(a)*.37];if(!p.path||room(l,...q)<.3||!sees(l,w,q))return;while(p.i<p.path.length-1&&gap_(p.path[p.i],w)<1.15)p.i++;p.path.splice(p.i,0,q)}
function closePass(c,done){PASSING.splice(PASSING.indexOf(c),1);for(const p of[c.a,c.b]){const o=p===c.a?c.b:c.a;if(p.tk===c)p.tk=null;p.pass_=null;p.greet=done&&!p.away&&farOf(p,o)<3?{o,t:.55,wave:false}:null;p.hi=Math.max(p.hi||0,20);p.idle_=Math.max(p.idle_||0,6+rnd()*8);p.mute=Math.max(p.mute||0,9);if(c.here)sideStep(p,o)}
  if(done&&c.stop&&c.a.id!=='boss'&&c.b.id!=='boss'){if(!HOST)setBonds({...bonds,[BD.pair(c.a.id,c.b.id)]:Math.min(100,bondOf(c.a,c.b)+.2)});outward('chat',{a:c.a.id,b:c.b.id})}}
function passRun(dt){for(const p of folk){/* 밖에서 들어온 때 */const o=p.lvNow()===4;if(!p.away&&p.out4&&!o)p.in_=NOW;p.out4=!p.away&&o}
  for(const c of[...PASSING]){const{a,b}=c,d=farOf(a,b);if([a,b].some(p=>p.away||p.asleep||p.chg||p.tale||p.tel||p.tk!==c||p.sum&&!c.sum&&(c.sum=whither(p)!=='called'))||d>5.5||Math.abs(a.g.position.y-b.g.position.y)>1.6){closePass(c);continue}
    if(c.stop&&!c.here){c.near=Math.min(c.near??9,d);if(d<1.5)c.here=NOW;else if(d>c.near+.4){c.stop=false;c.slow=.8}}
    if((c.t-=dt)>0||c.now&&voicing(c.now))continue;if(c.i>=c.L.length){closePass(c,true);continue}
    const s=c.now=c.i%2?b:a,t=c.L[c.i++];if(c.stop){const o=s===a?b:a;if(o.word&&!o.word.mind)o.word=null}utter(s,t,false);/* 걸으면서는 말하는 빠르기로 이어 감 */c.t=c.stop?s.word.t+.12:c.i<c.L.length?.5+[...t].length*.072:.9}}
