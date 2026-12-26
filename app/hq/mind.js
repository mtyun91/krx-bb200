/* 새 사옥 — 속마음과 잡담, 직원 사이. 글은 talks.js, 사이의 셈은 app/bond.js(바깥 프로그램이 건네고, 혼자 열면 처음 사이로 시작).
   생각은 지금 하는 일, 곁에 있는 사람, 날씨와 시각, 실제 채점 결과에서만 떠오름. 다음에 할 일을 정한 순간의 생각을 가장 먼저 보여 줌.
   이야기는 두 사람이 마주 섰거나 나란히 앉았을 때 한 줄씩 번갈아 함. 이야기를 마치면 조금 가까워짐 */
'use strict';
const BD=globalThis.PartisanBond,RANKS_={hunt:'문 차장님',chart:'박 과장님',past:'윤 주임님',value:'백 부장님',flow:'이 대리님',scout:'김 대리님',trend:'송 주임님',lead:'한 본부장님',trade:'최 대리님',risk:'강 부장님',audit:'조 차장님',tester:'오 대리님',sec:'정 대리님',chief:'비서실장님',boss:'대표님'};
const HELLO={hunt:'오늘도 천천히.',chart:'…네.',past:'좋은 날이네요.',value:'든든하게 드셨어요?',flow:'새 소식 있어요?',scout:'Hi!',trend:'안녕하세요!',lead:'수고 많습니다.',trade:'이상 없습니까.',risk:'계단 조심하십시오.',audit:'안녕하세요.',tester:'안녕하세요!',sec:'좋은 하루 보내세요.',any:'안녕하세요.'};
let bonds=null,mindT=3,nearT=6,openDay=-1,indexMove=null;const TALKING=[],LAST_CHAT=[],HEARD=[];
const bondOf=(a,b)=>a===b?0:bonds?.[BD.pair(a.id,b.id)]??BD.first(a.id,b.id),callOf=p=>p.info?.title||RANKS_[p.id]||'옆자리 분';
const kstNow=()=>new Date((SKY.ms||Date.now())+324e5);
/* 가까운 동료가 많을수록 조금 더 힘차게 움직임 */
function setBonds(m){bonds=m||bonds;const l=[];for(let i=0;i<folk.length;i++)for(let j=i+1;j<folk.length;j++)if(folk[i].id!=='boss'&&folk[j].id!=='boss')l.push({a:folk[i].id,b:folk[j].id,v:bondOf(folk[i],folk[j])});for(const p of folk)p.zest=p.id==='boss'?0:BD.eager(p.id,l)}
/* 가까운 사람일수록 자주 고름 */
function closer(me,L){const w=L.map(o=>Math.max(.12,(bondOf(me,o)/58)**2.4));let u=rnd()*w.reduce((a,x)=>a+x,0),n=0;while(n<L.length-1&&(u-=w[n])>0)n++;return L[n]}
function nowIs(){const d=kstNow(),h=d.getUTCHours()+d.getUTCMinutes()/60,w=d.getUTCDay();return{rain:SKY.rain>.1,snow:SKY.snow>.1,fine:SKY.code!=null&&dayK>.55&&SKY.cloud<.5&&SKY.rain<.05&&SKY.snow<.05,night:h>=21||h<5,dawn:h>=6&&h<9,lunch:h>=11.2&&h<13,fri:w===5&&h>=14&&h<18.5,close:h>=15.6&&h<17.5&&openDay===d.getUTCDate()}}
const DOES={brew:'brew',water:'water',read:'read',stretch:'stretch',wash:'wash',pet:'pet',fetch:'pet',groove:'music',phone:'phone'},IDEA={brew:'brew',wash:'wash',stretch:'stretch',phone:'phone',fridge:'food',seat:'rest',water:'water',read:'read',sun:'sun',spa:'spa',pet:'pet',fetch:'pet',cellar:'music'},USEFEEL={cup:'brew',porta:'brew',grind:'brew',pull:'brew',bread:'food',fridge:'food',sipc:'rest',book:'read',leaf:'water',stand:'desk',disc:'music'};
/* 지금 떠오를 만한 것 [때, 무게] */
function feels(p,S){if(p.sum)return[['called',4]];const L=[],i=byId(p.seat?.id),t=i&&T[i.t],f=p.info;
  if(p.idea&&NOW-p.idea[1]<7&&IDEA[p.idea[0]])L.push([IDEA[p.idea[0]],7]);
  if(DOES[p.mode])L.push([DOES[p.mode],4]);else if(p.mode==='use'&&USEFEEL[p.u?.k])L.push([USEFEEL[p.u.k],4]);else if(p.mode==='sit'){if(p.duty==='meet')return[];if(p.wet)L.push(['spa',3]);else if(t?.lie)L.push([t.lie.bed?'rest':'sun',2]);else if(p.seat?.id===p.home)L.push(['desk',3]);else L.push([i?.lv===0?'music':'rest',2.4])}
  if(S.rain)L.push(['rain',.7]);if(S.snow)L.push(['snow',.8]);if(S.night)L.push(['night',.8]);
  if(f?.last)L.push([f.last.ok?'right':'wrong',.9]);if(f?.busy)L.push(['busy',.8]);if(indexMove&&p.duty==='work')L.push([indexMove.q>0?'up':'down',.8]);return L}
/* 곁에 있는 사람을 보고 드는 생각 */
function about(p){const o=folk.filter(o=>o!==p&&!o.away&&o.id!=='boss'&&Math.abs(o.g.position.y-p.g.position.y)<1&&Math.hypot(o.g.position.x-p.g.position.x,o.g.position.z-p.g.position.z)<3.4);if(!o.length||p.id==='chief')return'';const q=closer(p,o),v=bondOf(p,q),own=NEARBY[p.id+'>'+q.id];if(own)return own[v>=60?1:0];const to=NEARBY['*>'+q.id];if(to&&rnd()<.5)return to[v>=52?1:0];return v>=76?NEARBY['*>*'][1]:v<40?NEARBY['*>*'][0]:''}
function wordFor(p,k){const own=THINK[p.id]?.[k];if(!own&&p.id==='chief')return'';const L=(own||THINK.any[k]||'').split('|').filter(x=>x&&!(p.said??=[]).includes(x)&&!HEARD.includes(x));return L[rnd()*L.length|0]||''}
const long_=s=>1.5+[...s].length*.078;
function utter(p,text,mind,say){text=text.replace('{q}',indexMove?`${indexMove.n} ${indexMove.q>0?'+':''}${indexMove.q.toFixed(1)}`:'');p.word={text,mind,t:long_(text)+(mind?1.3:.25)};(p.said??=[]).push(text);if(p.said.length>5)p.said.shift();if(mind){HEARD.push(text);if(HEARD.length>14)HEARD.shift()}else aloud(p,say||text)}
const seen1=p=>p.g.visible&&!p.away&&mode==='view'&&!tw&&VIEWS[view].open&&(()=>{const v=p.g.position.clone().project(camera);return Math.abs(v.x)<.92&&Math.abs(v.y)<.86})();
/* 이야기 고르기: 두 사람만의 이야기가 있으면 먼저, 최근에 한 이야기는 뒤로 */
function pickChat(a,b){const v=bondOf(a,b),S={...nowIs(),low:v<44,high:v>=68,cup:a.coffee||b.coffee,dog:!!dog?.g&&[a,b].some(p=>Math.hypot(dog.g.position.x-p.g.position.x,dog.g.position.z-p.g.position.z)<3.2&&Math.abs(dog.g.position.y-p.g.position.y)<1)},O=[];
  const boss=a.id==='boss'?a:b.id==='boss'?b:null;if(boss){const p=boss===a?b:a,L=TOBOSS.filter(([c,t])=>(!c||S[c])&&!(p.said||[]).includes(t));return L.length&&p.id!=='chief'?{a:p,b:boss,L:[L[rnd()*L.length|0][1]]}:null}
  CHAT.forEach((s,n)=>{let c=null;if(s.c.startsWith('c:')){c=manOf(s.c.slice(2));if(!c||c===a||c===b||c.away||[a,b].some(p=>p.lvNow()===c.lvNow()&&Math.hypot(c.g.position.x-p.g.position.x,c.g.position.z-p.g.position.z)<4))return}else if(s.c&&!S[s.c])return;
    for(const[x,y]of[[a,b],[b,a]]){if(s.a!=='*'&&s.a!==x.id||s.b!=='*'&&s.b!==y.id||x.id==='chief'&&!SKYTALK.includes(s.c)||y.id==='chief'&&!SKYTALK.includes(s.c)&&(s.c||!['lead','hunt','sec','trend','risk'].includes(s.a)||s.b!=='*'))continue;O.push([s,x,y,c,(s.b!=='*'?7:s.a!=='*'?2.4:c?1.1:s.c?1.7:.9)*(LAST_CHAT.includes(n)?.03:1),n])}});
  if(!O.length)return null;let u=rnd()*O.reduce((q,o)=>q+o[4],0),k=0;while(k<O.length-1&&(u-=O[k][4])>0)k++;const[s,x,y,c,,n]=O[k];LAST_CHAT.push(n);if(LAST_CHAT.length>26)LAST_CHAT.shift();return{a:x,b:y,L:s.L.map(l=>c?l.replaceAll('{c}',callOf(c)):l)}}
const openTalk=(c,t)=>{Object.assign(c,{i:0,t,now:null});c.a.tk=c.b.tk=c;c.a.word=c.b.word=null;TALKING.push(c);return true};
function startChat(a,b){if(a.tk||b.tk)return false;if(rnd()<.5&&sceneOf(a,b))return true;const c=pickChat(a,b);return!!c&&openTalk(c,.9+rnd()*.7)}
function endChat(c,done){TALKING.splice(TALKING.indexOf(c),1);for(const p of[c.a,c.b]){p.tk=null;p.idle_=done?9+rnd()*16:4;p.mute=Math.max(p.mute||0,8)}if(done&&c.a.id!=='boss'&&c.b.id!=='boss'){const k=BD.pair(c.a.id,c.b.id);if(!HOST)setBonds({...bonds,[k]:Math.min(100,bondOf(c.a,c.b)+.4)});outward('chat',{a:c.a.id,b:c.b.id})}}
/* 비서실장은 눈앞의 날씨 이야기와 가벼운 첫말에만 답함 */const SKYTALK=['rain','snow','fine','night'];
const apart=p=>p.away||p.asleep||p.path||p.sum||p.fn_&&!p.fn_.own||p.chg||p.cs||p.tel;
function mindRun(dt){stageRun(dt);passRun(dt);for(const p of folk){/* 소리 내어 읽는 동안에는 말풍선이 남음 */if(p.word&&(p.word.t-=dt)<=0&&(p.word.mind||!voicing(p)))p.word=null;p.mute=Math.max(0,(p.mute??2+rnd()*20)-dt);p.idle_=Math.max(0,(p.idle_??rnd()*8)-dt);
    /* 마주 선 두 사람. 실제 소식을 전하러 왔으면 끼어들지 않음 */if(!p.tk&&!p.idle_&&p.mode==='talk'&&!p.path){const o=p.pal||p.host;if(o&&!o.tk&&!apart(o)&&!(p.errand?.told&&p.errand.text)&&(p.host?o.guest===p:o.mode==='talk'))startChat(p,o)||(p.idle_=5)}}
  for(const c of[...TALKING]){if(apart(c.a)||apart(c.b)||Math.hypot(c.a.g.position.x-c.b.g.position.x,c.a.g.position.z-c.b.g.position.z)>2.9){endChat(c);continue}c.t-=dt;if(c.t>0||c.now&&voicing(c.now))continue;if(c.i>=c.L.length){endChat(c,true);continue}const s=c.now=c.i%2?c.b:c.a;for(const p of[c.a,c.b])p.word=null;utter(s,c.L[c.i++],false);c.t=s.word.t+.18}
  /* 나란히 앉은 사람끼리 */for(const p of folk)if(p.hi5?.here&&(p.host===p.hi5.o||p.pal===p.hi5.o)&&!p.tk&&!p.hi5.o.tk&&p.mode==='talk')slap(p,p.hi5.o);
  if((nearT-=dt)<=0){nearT=5+rnd()*5;fives();const L=[];for(let i=0;i<folk.length;i++)for(let j=i+1;j<folk.length;j++){const a=folk[i],b=folk[j];if([a,b].some(p=>p.tk||p.idle_||apart(p)||p.mode!=='sit'||p.sitK<1||p.duty==='meet'||p.guest||p.info?.on||p.wet&&!0||T[byId(p.seat?.id)?.t]?.lie?.bed)||Math.abs(a.g.position.y-b.g.position.y)>.7)continue;const d=Math.hypot(a.g.position.x-b.g.position.x,a.g.position.z-b.g.position.z),work=a.seat?.id===a.home||b.seat?.id===b.home;if(d<(work?2.2:2.4))L.push([a,b,(work?.25:1)*bondOf(a,b)/50])}if(L.length){/* 밖에서 막 들어와 앉은 사람은 날씨 이야기부터 */const n=L.find(([a,b])=>skyFresh(a,600)||skyFresh(b,600)),s=n&&skyTalk(n[0],n[1],600),q=L[rnd()*L.length|0];if(s)openTalk(s,.6);else if(rnd()<.55*q[2])startChat(q[0],q[1])}}
  if((mindT-=dt)<=0){mindT=2.4+rnd()*2.8;if(folk.filter(p=>p.word&&p.g.visible).length>2)return;const film=new Set([...cams.values()].map(o=>o.id)),L=folk.filter(p=>!p.word&&!p.tk&&!p.mute&&!p.asleep&&!p.away&&p.id!=='boss'&&!p.info?.on&&!p.chg&&!p.tel&&(film.has(p.id)||seen1(p)));if(!L.length)return;
    const p=L.find(p=>p.sum)||L.filter(p=>p.idea&&NOW-p.idea[1]<4)[0]||L[rnd()*L.length|0],W=feels(p,nowIs());let text='';const hot=p.sum||p.idea&&NOW-p.idea[1]<4;if(!hot&&rnd()<.22)text=about(p);
    if(!text&&W.length){let u=rnd()*W.reduce((a,x)=>a+x[1],0),n=0;while(n<W.length-1&&(u-=W[n][1])>0)n++;const k=W[n][0];text=wordFor(p,k);if(text&&(k==='right'||k==='wrong')&&p.info.last.name)text=`${p.info.last.name}. ${text}`}
    if(text){utter(p,text,true);p.mute=16+rnd()*26;p.idea=null}}}
/* 의견이 같이 맞았거나 한 단계 가까워진 두 사람: 붙임성 있는 쪽이 찾아가 손뼉을 마주치고 한마디 나눔 */
const FIVES=[[['우리 둘 다 맞았어요!','다음에도 같이 봐요.'],['이번 의견, 같이 맞았네요.','손발이 맞네요.'],['맞았어요!','봤어요. 잘했어요.']],[['요즘 손발이 잘 맞아요.','그러게요.'],['같이 하면 편해요.','저도요.']]];
const FIVEQ=[],meetable=h=>!h.away&&h.duty!=='meet'&&!h.path&&!h.guest&&!h.pal&&!h.host&&!h.asleep&&!h.wet&&!tied(h)&&!h.cs&&(h.mode==='sit'&&h.sitK===1&&h.desk||h.mode==='idle'&&h.sitK<=0);
function five(a,b,hit){if(a===b||!manOf(a)||!manOf(b)||a==='boss'||b==='boss')return false;FIVEQ.push({a,b,hit,till:NOW+900});return true}
function fives(){const c=FIVEQ[0];if(!c)return;const p=manOf(c.a),q=manOf(c.b);if(!p||!q||NOW>c.till){FIVEQ.shift();return}if([p,q].some(o=>o.away||o.duty==='meet'||o.duty==='off'||o.asleep||o.wet||tied(o)||o.sum||o.hi5||o.path||o.errand))return;const[m,h]=p.tr.social*p.tr.lively>=q.tr.social*q.tr.lively?[p,q]:[q,p];if(!meetable(h))return;FIVEQ.shift();m.hi5={o:h,hit:c.hit,till:NOW+240};m.left=Math.min(m.left,1.5);/* 찾아가는 동안 자리를 뜨지 않음 */h.left=Math.max(h.left,h.mode==='sit'?70:25)}
function slap(p,o){/* 다른 말을 하던 중이면 끝난 뒤에 */if(p.tk||o.tk){p.hi5.here=1;return}const L=FIVES[p.hi5.hit?0:1],c=L[rnd()*L.length|0];p.hi5=null;if(p.laden||o.laden)return;p.clap={o,t:0};o.clap={o:p,t:0};if(o.id!=='chief')openTalk({a:p,b:o,L:c},.75)}
/* 손뼉 마주치기: 손을 뒤로 들었다가 두 사람 가운데에서 만남. 앉은 사람과는 낮게 */
Person.prototype.claps=function(dt){const c=this.clap;if(!c)return;c.t+=dt;const o=c.o,g=this.g.position,h=o.g.position;if(c.t>1.9||o.away||this.path||o.path){this.clap=null;return}
  const low=this.sitK>.5||o.sitK>.5,D=V(h.x-g.x,0,h.z-g.z).normalize(),a=this.g.rotation.y,i=-D.x*Math.cos(a)+D.z*Math.sin(a)>=(this.sitK>.5?0:-.5)&&!this.cupped?0:1,k=smooth(0,.36,c.t)*(1-smooth(1.15,1.75,c.t)),u=smooth(.5,.7,c.t)*(1-.55*smooth(.86,1.2,c.t)),C=V((g.x+h.x)/2,Math.min(g.y,h.y)+(low?1.3:1.56*(this.k+o.k)/2),(g.z+h.z)/2);
  const P=C.addScaledVector(D,-.026-.17*(1-u));P.y+=-.092+.05*(1-u);this.hold2(i,P,k,V(this.arm[i][2]*.8,-.8,-.2),'open');this.aim(i,V(0,1,0).addScaledVector(D,.12-.4*(1-u)),D.clone(),k)};
{const f=Person.prototype.speaks;Person.prototype.speaks=function(t){return this.tk?this.tk.now===this&&!!this.word:f.call(this,t)}}
