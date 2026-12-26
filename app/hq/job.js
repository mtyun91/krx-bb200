/* 새 사옥 — 일하는 손과 화면.
   화면에 떠 있는 창은 그 사람이 지금 하는 일에서 정해지고, 화면에서 벌어지는 일은 모두 손에서 나옴: 글자는 손끝이 자판을 칠 때만 늘고, 화살표는 마우스를 쥔 손을 따라가고,
   창은 이름을 눌러야 바뀜. 하던 창으로 돌아오면 하던 데까지 그대로 있음. 실제 종목 · 이름 · 숫자는 화면에 넣지 않음 */
'use strict';
const jr=(a=1,b)=>b==null?Math.random()*a:a+Math.random()*(b-a);
/* ── 자판 ── 한글 두벌식의 박자. 닿소리는 왼손, 홀소리는 오른손이 번갈아 치고, 낱말 끝에 사이띄개, 가끔 틀려서 지우고, 문장이 끝나면 쉼.
   PACE_ 한 번 치는 데 걸리는 때(초) */
const PACE_={hunt:.158,chart:.142,past:.165,value:.205,flow:.138,scout:.132,trend:.118,lead:.15,trade:.126,risk:.195,audit:.16,tester:.108,sec:.124,chief:.126,boss:.225},
  gs_=()=>{let u=-3;for(let i=0;i<6;i++)u+=Math.random();return u*1.41},fin_=w=>{let u=Math.random();for(let i=0;i<3;i++)if((u-=w[i])<0)return i;return 3},LF=[.42,.27,.19,.12],RF=[.46,.33,.16,.05],row_=()=>{const u=Math.random();return u<.5?1:u<.83?0:2},
  /* 손끝: 닿기 .1초 앞에서 들었다가 내려쳐 누르고(d 만큼) 뗌 */
  dips=(q,d)=>q<-.1?0:q<0?-.25*Math.sin(Math.PI*Math.pow((q+.1)/.1,.62)):q<d?.055:q<d+.06?.055*(1-(q-d)/.06):0;
/* 글쇠 하나: n 손(0 오른손 1 왼손), f 손가락(0 검지 … 3 새끼), row 윗줄부터. 두 손이 번갈면 빠르고 같은 손가락이 이어지면 느림 */
function stroke_(T,k,n,f,row=1,w=1){const a=T.z,iv=T.iv*w*(a?.n===n?a.f===f?1.34:1.08:.88)*Math.exp(.24*gs_());T.at+=Math.max(.062,iv);const s={t:T.at,k,n,f,row,d:.07+jr(.05)+(k==='bar'?.015:0),v:K_(1+.17*gs_(),.55,1.4)};T.z=s;T.q.push(s);T.c+=k==='back'?-1:k==='enter'?0:1}
const ko_=T=>{stroke_(T,'key',1,fin_(LF),row_());stroke_(T,'key',0,fin_(RF),row_(),.96);if(jr()<.16)stroke_(T,'key',0,fin_(RF),row_(),.95);if(jr()<.42)stroke_(T,'key',1,fin_(LF),row_(),.98)},
  en_=T=>{const h=jr()<.56?1:0;stroke_(T,'key',h,fin_(h?LF:RF),row_(),1.1)};
function word_(T){const code=T.how==='code',rest=22-T.c%22,n=code?rest<=10?rest:3+jr(5)|0:1+jr(3.4)|0;for(let i=0;i<n;i++)code?en_(T):ko_(T);
  /* 틀리면 멈칫했다가 지우고 다시 */if(jr()<.055){const m=1+jr(3)|0;T.at+=jr(.16,.36);for(let i=0;i<m;i++)stroke_(T,'back',0,3,0,i?.92:1.3);T.at+=.05;for(let i=0;i<m;i++)en_(T)}}
/* 글 화면의 줄: 0 글 · 1 빈 줄 · 2 그림. 문단의 마지막 줄은 끝까지 차지 않음. 셰이더의 page() 와 같은 식 */
const pageRow=(r,s)=>{const f=(r+Math.floor(s*9))%13;return f>7&&f<12?2:(r+Math.floor(s*5))%6?0:1},lastW=(r,s)=>pageRow(r+1,s)?.4+.45*((r*.37+s)%1):1,
  /* 글자 c 뒤에 글을 쓸 수 있는 자리. next 면 다음 줄로 */onRow=(c,s,next)=>{let r=Math.floor(c/30)+(next?1:0),k=next;while(pageRow(r,s)){r++;k=1}return k||c/30%1>lastW(r,s)+.12?(k?r*30:onRow(c,s,1)):c},
  /* 대화창의 다음 말이 몇 글자인지 */chatW=o=>{const id=(o.n||0)+1;return Math.min(38,((.16+.3*((id*.618+o.seed)%1))-.05)*((id*.381+o.seed*1.7)%1>.6?1.6:1)/.0145)};
/* 칠 거리: page 글 · code 식 · chat 한마디 · label 짧은 이름 · find 종목 찾기. c 지금까지 친 글자 */
const typing=(p,how,o)=>{const T={how,q:[],at:NOW+.12,z:null,s:o?.seed||0,c:how==='page'||how==='code'?o?.typed||0:0,iv:PACE_[p.id]||.15,left:how==='page'?jr(7,19)|0:how==='code'?jr(6,15)|0:how==='chat'?chatW(o||{seed:.3}):how==='find'?1:jr(1,3)|0,w:jr(4,9)|0,f:[[0,0,0],[0,0,0]],h:[[0,0],[0,0]],on:0};
  /* 문단이 끝난 데서 이어 쓰면 엔터부터 */if(how==='page'&&onRow(T.c,T.s)!==T.c){stroke_(T,'enter',0,3,1,1.5);T.c=onRow(T.c,T.s,1);T.at+=jr(.2,.7)}return T};
/* 글쇠를 .7초 앞까지 채우고, 닿는 때마다 소리와 글자를 냄. 다 치면 거짓 */
function typeRun(p,T,o,ok,dt){
  if(ok)while(T.left>0&&T.at<NOW+.7){if(T.at<NOW+.1)T.at=NOW+.1;word_(T);const h=T.how;if(h==='chat')T.left=T.c>chatW(o||{seed:.3})-3?0:1;else T.left--;const th=p.seed>7?1:0,end=T.left<=0,r=Math.floor(T.c/30);
      if(h==='chat'||h==='find'||h==='label'){if(end)stroke_(T,'enter',0,3,1,1.5);else stroke_(T,'bar',th,4,1,.95)}
      /* 식은 줄이 차면, 글은 문단이 끝나면 엔터 */else if(h==='code'?T.c%22===0:T.c/30%1>lastW(r,T.s)-.06&&pageRow(r+1,T.s)){stroke_(T,'enter',0,3,1,1.5);if(h==='page')T.c=onRow(T.c,T.s,1);T.w=jr(4,9)|0;if(!end)T.at+=jr(h==='code'?.15:.7,h==='code'?1.4:2.4)}
      else{stroke_(T,'bar',th,4,1,.95);if(h==='page')T.c=onRow(T.c,T.s);/* 문장 끝에서 쉼 */if(--T.w<=0){T.w=jr(4,9)|0;if(!end)T.at+=jr(.5,1.7)}else if(jr()<.14)T.at+=jr(.25,.9)}}
  let on=0;const F=T.f,G=[null,null],E_=Math.max(.05,dt*1.2);for(const f of F)f[0]=f[1]=f[2]=0;
  for(const s of T.q){const q=NOW-s.t;/* 소리는 다음 장면이 오기 전에 미리 맡겨, 화면이 느려도 박자가 흔들리지 않음 */if(!s.on&&q>-E_){s.on=1;if(!p.solo&&ok)(p.hits??=[]).push([s.n,s.k,s.v,Math.max(0,-q),s.row])}if(!s.up&&q>s.d-E_){s.up=1;if(!p.solo&&ok)(p.hits??=[]).push([s.n,s.k==='key'?'up':'upb',s.v,Math.max(0,s.d-q),s.row])}
    if(!s.hit&&q>=0){s.hit=1;if(o)keyIn(p,o,T,s.k)}if(q>-.32&&q<.32)on=1;const a=dips(q,s.d);F[s.n][s.f===4?2:s.f?1:0]+=s.f===4?a*.5:a;if(q<.03&&q>-.26)G[s.n]??=s}
  while(T.q.length&&NOW-T.q[0].t>.3)T.q.shift();
  /* 손은 누를 글쇠 쪽으로 조금씩 옮김: [앞뒤, 바깥] */for(const n of[0,1]){const s=G[n],h=T.h[n],r=Math.min(1,dt*15),X=!s?0:s.k==='back'?.05:s.k==='enter'?.042:s.k==='bar'?0:[-.013,0,.004,.013][s.f],Y=!s?0:s.k==='back'?.026:s.k==='bar'?-.004:(1-s.row)*.014;h[0]+=(Y-h[0])*r;h[1]+=(X-h[1])*r}
  T.on+=(on-T.on)*Math.min(1,dt*8);return T.left>0||T.q.some(s=>NOW-s.t<s.d+.05)}
/* 글쇠가 화면에 하는 일 */
function keyIn(p,o,T,k){const h=T.how;if(k==='enter'){if(h==='chat'){said_(o,1);o.typed=0;o.wait=jr(1.4,4.2)}else if(h==='find')anew(o,{typed:0,seed:jr(),sel:-9,line:null,scroll:0});else if(h==='label'){if(o.line)o.line[3]=1;o.typed=0}else if(h==='page')o.typed=onRow(o.typed,o.seed,1)}
  else{o.typed=Math.max(0,o.typed+(k==='back'?-1:1));if(h==='page')o.typed=onRow(o.typed,o.seed)}if(h==='label'&&o.line)o.line[3]=Math.min(1,o.typed*.07)}
/* 대화창에 말 하나: 내가 한 말이면 1 */
const said_=(o,me)=>{o.mask=(o.mask<<1|me)&127;o.n=(o.n||0)+1;o.born=0};

/* ── 창 ── 0 차트 · 1 차트와 표 · 2 표 · 3 비교 선 · 4 글 · 5 식 · 6 대화 · 7 일정 · 8 기사 · 9 영상.
   창마다 하던 데를 기억함(o.K) */
const WINS=['seed','typed','scroll','sel','line','mask','n'],tabOf=k=>[.1875+k%4*.15,.957],fresh=k=>({seed:jr(),typed:k===4?jr(40,200)|0:k===5?jr(60,220)|0:0,scroll:k===2||k===1?jr(9)|0:0,sel:k===8?0:-9,line:null,mask:jr(128)|0,n:jr(40)|0}),
  ownWin=o=>{o.K??={};if(!o.K[o.kind]){Object.assign(o,fresh(o.kind));o.K[o.kind]={}}return o},
  /* 같은 창에서 다른 것을 엶: 보던 것이 새것으로 넘어감 */anew=(o,f)=>{o.old=[o.seed,o.typed,o.scroll,o.sel??-9];o.was=o.kind;o.age=0;Object.assign(o,f);o.to=o.scroll};
function flip(o,to){ownWin(o);const S=o.K[o.kind]={};for(const k of WINS)S[k]=o[k];o.old=[o.seed,o.typed,o.scroll,o.sel??-9];o.was=o.kind;o.kind=to;Object.assign(o,o.K[to]||fresh(to));o.K[to]??={};o.to=o.scroll;o.age=0;o.born=9}
/* 화살표를 (x,y) 로: 멀수록 오래 걸리고, 멈출 때 느려짐. q 는 창 안 자리(제목 줄을 뺀 0..1) */
const inWin=(x,y)=>[x,y*.935],
  /* 봉이 가장 낮은 두 곳: 셰이더의 base() 와 같은 식 */
  lowsOf=(o,n)=>{const f=i=>.52+.17*Math.sin(i*.17+o.seed*6)+.1*Math.sin(i*.41+o.seed*17),b=Math.floor(o.seed*40)+o.scroll,L=[1e9,1e9],at=[0,0];for(let k=2;k<n-2;k+=.5){const h=k<n*.5?0:1;if(f(b+k)<L[h]){L[h]=f(b+k);at[h]=k}}if(at[1]-at[0]<n*.22)at[1]=n-3;return at.map(k=>[k,f(b+k)-.075])};
const BOUT={
  /* 봉을 따라 짚으며 살피고, 휠로 앞뒤를 봄 */
  look(o){const L=[],w=o.kind===1?.62:1;let x=jr(.4,.92);for(let i=0,n=3+jr(3)|0;i<n;i++){x=K_(x+jr(-.32,.2),.06,.95);L.push({to:inWin(x*w,jr(.32,.74))},{wait:jr(.5,1.8)});if(jr()<.42){const d=o.scroll>-26&&jr()<.62?-1:1;for(let m=1+jr(3)|0;m--;)L.push({wheel:d*(2+jr(3)|0)},{wait:jr(.16,.34)});L.push({wait:jr(.5,1.3)})}}return L},
  /* 옛날 자리로 멀리 넘겨 봄 */
  back(o){const L=[{to:inWin(jr(.35,.7),jr(.4,.65))}];const d=o.scroll<-40?1:-1;for(let i=0,n=5+jr(6)|0;i<n;i++)L.push({wheel:d*(4+jr(5)|0)},{wait:i%3===2?jr(.8,1.9):jr(.16,.3)});return[...L,...BOUT.look(o)]},
  /* 낮은 두 곳을 이어 선을 그음 */
  draw(o){const n=o.kind===1?20:30,w=o.kind===1?.64:1,[A,B]=lowsOf(o,n),at_=q=>inWin(q[0]/n*w,q[1]),s=o.scroll;return[{to:at_(A)},{wait:.35},{down:1,fn:o=>{o.line=[A[0]+s,A[1],A[0]+s,A[1]]}},{to:at_(B),T:1.15,go:(o,x,y)=>{if(o.line){o.line[2]=x/w*n+s;o.line[3]=y/.935}}},{up:1},{wait:jr(.8,1.8)},{to:inWin(jr(.5,.9)*w,jr(.4,.7))},{wait:jr(.8,2)}]},
  /* 표에서 하나를 골라 그 차트를 봄 */
  pick(o){const L=[],n=15;for(let i=0,m=2+jr(2)|0;i<m;i++){const r=2+jr(10)|0;if(jr()<.5)L.push({to:inWin(jr(.72,.92),.5)},{wheel:jr()<.7?2:-2},{wait:.3},{wheel:1},{wait:jr(.4,1)});L.push({to:inWin(jr(.69,.84),1-(r+.5)/n)},{wait:jr(.12,.4)},{hit:1,fn:o=>{o.sel=r+Math.floor(o.scroll)-1;o.line=null}},{wait:jr(.5,1.1)},{to:inWin(jr(.2,.58),jr(.4,.7))},{wait:jr(1.1,2.8)})}return L},
  /* 표를 훑음: 휠로 내리다 멈추고, 줄을 짚고, 눌러 둠 */
  scan(o){const L=[{to:inWin(jr(.2,.8),jr(.35,.65))}],n=14;for(let i=0,m=3+jr(3)|0;i<m;i++){for(let k=1+jr(4)|0;k--;)L.push({wheel:o.scroll>30?-3:jr()<.86?3:-3},{wait:jr(.14,.3)});L.push({wait:jr(.5,1.5)});if(jr()<.6){const r=2+jr(10)|0;L.push({to:inWin(jr(.08,.5),1-(r+.5)/n)},{wait:jr(.2,.7)});if(jr()<.6)L.push({hit:1,fn:o=>{o.sel=r+Math.floor(o.scroll)-1}},{wait:jr(.7,2)})}}return L},
  /* 비교 선을 따라 짚고, 기간을 바꿔 다시 그림 */
  trace(o){const L=[];let x=jr(.1,.3);for(let i=0;i<3;i++){x=K_(x+jr(.12,.3),.05,.96);L.push({to:inWin(x,jr(.35,.75)),T:jr(.7,1.4)},{wait:jr(.5,1.5)})}if(jr()<.6)L.push({to:inWin(.05+(jr(3)|0)*.16,.968)},{wait:.15},{hit:1,fn:o=>anew(o,{seed:jr()})},{wait:jr(1.6,3)});return L},
  /* 쓴 글을 되짚어 읽음 */
  skim(o){const L=[{to:inWin(jr(.55,.9),jr(.3,.7))}];for(let i=0,m=3+jr(3)|0;i<m;i++)L.push({wheel:i<m/2?1:-1},{wait:jr(.7,2.2)});L.push({fn:o=>{o.to=0}},{wait:jr(.5,1.5)});return L},
  /* 기사: 조금씩 내리며 읽고, 다음 기사를 누름 */
  read(o){const L=[];if(o.scroll>6||jr()<.4){const k=jr(6)|0;L.push({to:inWin(jr(.1,.24),.9-k*.165)},{wait:jr(.2,.5)},{hit:1,fn:o=>anew(o,{sel:k,scroll:0})},{wait:.4})}L.push({to:inWin(jr(.72,.94),jr(.35,.65))});for(let i=0,m=4+jr(4)|0;i<m;i++)L.push({wait:jr(1,2.6)},{wheel:1+jr(2)|0});return L},
  /* 일정: 빈 칸을 끌어 자리를 만듦. 이름은 이어서 자판으로 */
  place(o){const d=jr(5)|0,y=jr(.2,.62),h=jr(.1,.2),x=(d+.5)/5;return[{to:inWin(x-.06,y+h)},{wait:jr(.3,.8)},{down:1,fn:o=>{o.line=[d/5,y+h,.01,0]}},{to:inWin(x+.05,y),T:.7,go:(o,_,v)=>{if(o.line)o.line[2]=Math.max(.02,y+h-v/.935)}},{up:1},{wait:.3}]},
  /* 식을 돌려 봄 */
  run(o){return[{to:inWin(.93,.93)},{wait:.2},{hit:1,fn:o=>{o.sel=0;o.n=(o.n||0)+1}},{wait:jr(.8,1.6)},{to:inWin(jr(.72,.92),jr(.45,.8))},{wait:jr(4,8)}]},
  /* 영상: 틀어 두고 봄. 가끔 앞뒤로 넘김 */
  watch(o){return[{to:inWin(jr(.2,.8),.075)},{wait:.2},{hit:1,fn:o=>anew(o,{seed:jr()})},{wait:.3},{to:inWin(jr(.93,.97),jr(.3,.5))},{wait:jr(6,14)}]}
};
/* 마우스 손: 적어 둔 차례대로. 다 하면 거짓 */
function mouseRun(p,o,dt){const a=o.run?.[0];if(!a)return false;const t=a.t=(a.t||0)+dt,put=(k,w)=>{if(!p.solo)(p.hits??=[]).push([0,k,1,w])};
  if(a.to){if(t<=dt){a.x=o.cx;a.y=o.cy;const D=Math.hypot(a.to[0]-o.cx,(a.to[1]-o.cy)*.6);a.T??=.16+.23*Math.log2(1+D/.035);a.b=(jr()-.5)*D*.16}const q=Math.min(1,t/a.T),e=q*q*q*(10-15*q+6*q*q),w=a.b*Math.sin(Math.PI*e);o.cx=pin_(.015,.985,a.x+(a.to[0]-a.x)*e);o.cy=pin_(.02,.985,a.y+(a.to[1]-a.y)*e+w);a.go?.(o,o.cx,o.cy);if(q<1)return true}
  else if(a.wait){if(t<a.wait)return true}
  else if(a.hit){if(!a.at){a.at=1;o.dn=1;o.click=1;put('click',0);put('clack',.085);a.fn?.(o)}if(t<.085)return true;o.dn=0}
  else{if(a.down){o.dn=1;put('click',0)}if(a.up){o.dn=0;put('clack',0)}if(a.wheel)o.to=(o.to??o.scroll)+a.wheel;a.fn?.(o)}
  o.run.shift();return true}

/* ── 일감 ── [창, 손이 하는 일] 을 차례로 되풀이 */
const JOBS={scan:[[2,'scan'],[1,'pick'],[0,'look'],[1,'pick'],[4,'type']],chart:[[0,'look'],[0,'draw'],[1,'pick'],[0,'look'],[4,'type']],past:[[0,'back'],[3,'trace'],[2,'scan'],[4,'type']],value:[[2,'scan'],[4,'type'],[3,'trace'],[4,'type']],
  flow:[[8,'read'],[2,'scan'],[3,'trace'],[4,'type']],world:[[8,'read'],[3,'trace'],[0,'look'],[4,'type']],video:[[9,'watch'],[4,'type']],desk:[[1,'pick'],[2,'scan'],[6,'type']],risk:[[3,'trace'],[2,'scan'],[4,'type'],[0,'look']],
  grade:[[2,'scan'],[4,'type'],[0,'look'],[4,'type']],lab:[[5,'type'],[5,'run'],[3,'trace'],[5,'type'],[6,'type']],plan:[[7,'place'],[6,'type'],[4,'type'],[7,'place']],write:[[4,'type'],[0,'look'],[4,'type'],[4,'skim']],talk:[[6,'type'],[6,'skim']],read:[[4,'skim'],[1,'pick'],[3,'trace'],[6,'type']]},
  ROLE={hunt:'scan',chart:'chart',past:'past',value:'value',flow:'flow',scout:'world',trend:'flow',lead:'write',trade:'desk',risk:'risk',audit:'grade',tester:'lab',sec:'plan',chief:'write',boss:'read'},
  /* 직원 카드에 나오는 '지금 하는 일' 에서 일감을 고름. 앞에 있는 것부터 */
  TASK_=[[/이야기하는|답하는|묻는|전화/,'talk'],[/영상|영어/,'video'],[/채점|복기/,'grade'],[/일정|챙기는/,'plan'],[/체결|주문/,'desk'],[/비교 시험|버전|허점|후보 찾|시험 중|제안을/,'lab'],[/과거|다음 자료|계산하는|기준 확인/,'past'],[/해외|미국/,'world'],[/뉴스|수급|동향/,'flow'],[/PER|재무|자금/,'value'],[/검색|포착|찾은|찾는/,'scan'],[/지지|저항|차트|신호|종목 확인/,'chart'],[/분석 중|정리/,'write']],
  taskOf=p=>{const o=p.info,t=o?.on||o?.work?o.text||'':'';if(t)for(const[r,k]of TASK_)if(r.test(t))return k;return ROLE[p.id]||ROLE[o?.mate]||'write'};
/* 손을 한 차례 놀린 뒤 다음에 할 일: 이어서 하거나, 창을 바꾸거나, 잠깐 생각하거나 기댐. 맡은 일이 없을 때는 쉬엄쉬엄 */
function nextBout(p,o){const ac=p.act,k=taskOf(p);let J=p.job;if(!J||J.k!==k||J.o!==o)J=p.job={k,o,i:-1,n:0,q:[],tired:0};
  if(!J.q.length){const easy=p.info&&!p.info.on&&!p.info.work;
    if(J.tired&&jr()<(easy?.7:.36)){J.tired=0;const u=jr();ac.k=p.vs?.at?.home&&p.coffee&&u<.42?'sip':p.kit?.at?.home&&!p.vs?.go&&!p.guest&&!p.kitted&&jr()<.3?'own':u<(easy?.6:.74)?'think':'lean';/* 제 일감을 들고 봄 */ac.t=ac.k==='own'?10+jr(9):ac.k==='sip'?4.7:ac.k==='think'?3+jr(easy?7:2.6):2.6+jr(easy?6:2);return}
    J.tired=1;if(--J.n<0){J.i=(J.i+1)%JOBS[k].length;J.n=jr(2)|0}const[s,h]=JOBS[k][J.i];
    if(o.kind!==s)J.q.push(['mouse',()=>[{to:tabOf(s)},{wait:.13},{hit:1,fn:o=>flip(o,s)},{wait:jr(.35,.8)}]]);
    /* 가끔은 표를 뒤지는 대신 이름을 쳐서 찾음 */if((s===0||s===1)&&h!=='draw'&&jr()<.3)J.q.push(['type','find']);
    J.q.push(h==='type'?['type',s===6?'chat':s===5?'code':'page']:['mouse',()=>BOUT[h](o)]);if(h==='place')J.q.push(['type','label'])}
  const[a,w]=J.q.shift();ac.k=a;ac.t=99;if(a==='mouse')o.run=w();else p.ty=typing(p,w,o)}
/* 앉아서 일하는 동안 장면마다. up 손이 책상에 올라온 만큼 */
function jobRun(p,dt,up){const ac=p.act,o=ownWin(p.pane?.who===p?p.pane:p.desk0??={kind:4,cx:.5,cy:.5,click:0});p.win=o;
  /* 잔을 들었거나 손을 흔드는 동안에는 글자도 화살표도 멈춤 */const[R,L]=up<.98||p.cupped||p.cv?[0,0]:p.kon&&o===p.pane?p.kon:[1,1];
  if(ac.k==='mouse'){if(!o.run)ac.t=0;else if(R&&(ac.w.mouse||0)>.93&&!mouseRun(p,o,dt)){o.run=null;ac.t=0}}else if(o.dn)o.dn=0;
  const T=p.ty;if(ac.k==='type'&&(!T||T.end))ac.t=0;if(T&&!typeRun(p,T,o,ac.k==='type'&&R&&L&&(ac.w.type||0)>.93,dt)&&ac.k==='type'&&T.left<=0){T.end=1;ac.t=0}
  const M=p.mus??=[0,0,0,0,0,0];M[0]=(o.cx-.5)*.078;M[1]=(o.cy-.5)*.052;M[4]=o.dn?1:0;M[2]=ac.w.mouse||0;return T}
/* 두 손이 정말 자판과 마우스 위에 있는지: 자세가 다 잡힌 뒤에 봄 */
function onKeys(p,dt){if((p.kt_=(p.kt_||0)-dt)>0)return;p.kt_=.1;const at=p.kon??=[1,1];for(const i of[0,1])at[i]=!!p.kp?.[i]&&handAt(p,i).distanceTo(p.kp[i])<.05}
/* 장이 열려 있을 때만 마지막 봉이 움직임 */
const trading=()=>{const d=kstNow(),w=d.getUTCDay(),m=minuteNow();return HOST?trade_:w>0&&w<6&&m>=540&&m<930};
