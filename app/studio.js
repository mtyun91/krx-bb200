/* 사옥 화면(새 건물). app/hq 의 입체 건물을 한 칸에 띄우고, 예전 사옥(house.js)과 같은 이름으로 다룸.
   예전 사옥은 지우지 않음: 이 기기에서 localStorage 'partisan.building' 을 'old' 로 두면 예전 사옥이 나옴 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanStudio=api;})(globalThis,function(){
'use strict';
const KEYS=['partisan.hq.items','partisan.hq.people','partisan.hq.mine','partisan.hq.homes','partisan.hq.faces','partisan.hq.skin'];
let yes=null;
function on(){if(yes!==null)return yes;try{yes=localStorage.getItem('partisan.building')!=='old'&&/^http/.test(location.protocol)&&!!document.createElement('canvas').getContext('webgl2');}catch(_){yes=false;}return yes;}
// 직원 얼굴: 인물 꾸미기에서 고른 얼굴 그림(app/hq/face/s번호.webp, 왼쪽 눈 뜬 것 · 오른쪽 눈 감은 것). 차례와 기본 번호는 app/hq/people.js 의 STAFF · PICK 과 같아야 함
const FACE={hunt:1,chart:3,past:4,value:0,flow:20,scout:23,trend:27,lead:41,trade:31,risk:21,audit:18,tester:13,sec:6,chief:28,boss:15},IDS=Object.keys(FACE),made={};
let world=null,plan0={},hall=null;
function photo(id){if(!(id in FACE)||!on())return '';const S=world?.stage();let sp=S?.people[IDS.indexOf(id)];if(!sp)try{sp=JSON.parse(localStorage.getItem('partisan.hq.people')||'{}')?.[id];}catch(_){}
 if(!sp||!('pic' in sp))return `app/hq/face/s${String(FACE[id]).padStart(2,'0')}.webp`;if(typeof sp.pic==='number'&&!sp.fs)return `app/hq/face/s${String(+sp.pic|0).padStart(2,'0')}.webp`;
 const k=JSON.stringify([sp.pic??sp,sp.fs,sp.top,sp.tc]);if(made[id]?.k!==k){if(!S)return '';made[id]={k,src:S.picMan(sp,'head',180,198)};if(!made[id].src){delete made[id];return typeof sp.pic==='number'?`app/hq/face/s${String(+sp.pic|0).padStart(2,'0')}.webp`:'';}}return made[id].src;}
// 회의 자리. office.js 의 계획(누가 회의에 있는지)을 그대로 받음
function lobby(h,plan){plan0=plan({waiting:{}});hall=h;h.canvas.look=()=>{const l=world?.look()||{};return Object.fromEntries(Object.keys(plan0).filter(id=>l[id]).map(id=>[id,{...l[id],at:plan0[id].at,bubble:plan0[id].bubble||''}]));};return {set(n){plan0=plan(n);world?.wake();},looks(){}};}
// o: {host, build, esc, open(id), dj(), market():장중, shown():사옥이 보이는지, first():처음 들어왔는지}
function create(o){
 const box=document.createElement('div');box.className='studio';box.innerHTML='<iframe title="사옥"></iframe><p role="status">사옥을 여는 중</p>';o.host.append(box);const fr=box.firstChild,note=box.lastChild;
 let S=null,people=[],ties=null,music=false,last=0,cost=0,want=false,sent='',told='',editing=false;const films=new Map();
 function load(){if(want)return;want=true;fr.src=`app/hq/index.html?v=${o.build}`;const t0=Date.now(),t=setInterval(()=>{let s=null;try{s=fr.contentWindow.stage;}catch(_){}if(s){clearInterval(t);ready(s);}else if(Date.now()-t0>45000){clearInterval(t);note.innerHTML='이 기기에서 새 사옥을 그리지 못했습니다 <button type="button" class="button">이전 사옥으로</button>';note.lastChild.onclick=()=>{localStorage.setItem('partisan.building','old');location.reload();};}},120);}
 function ready(s){S=s;note.hidden=true;fr.contentWindow.hqTell=(k,v)=>{if(k==='open')o.open(v);else if(k==='dj')o.dj?.();else if(k==='late')o.late?.(v.id,v.on);else if(k==='chat')o.chat?.(v.a,v.b);else if(k==='spot')o.spot?.(v);else if(k==='away')o.spot?.('');else if(k==='edit')editing=v;else if(k==='items'||k==='people'){o.save?.();if(k==='people')o.faces?.();}};S.music(music);sent=told='';if(ties)S.bonds(ties);give();tell();for(const [c,f] of films)S.film(c,f.id,f.tell);S.begin(o.first());roll();o.faces?.();}
 function give(){if(!S||!people.length)return;const m=o.market(),k=JSON.stringify([people,plan0,m]);if(k===sent)return;sent=k;S.staff(people,plan0,m);}
 // 회의 화면에 띄울 것과 이름표에 붙는 건수. 바뀔 때만 건넴
 function tell(){if(!S)return;const b=o.board?.()||null,n=o.counts?.()||{},k=JSON.stringify([b,n]);if(k===told)return;told=k;S.board(b);S.marks(n);S.index(n.index||null);}
 setInterval(()=>{if(S&&!document.hidden&&o.shown())tell();},1000);
 const high=()=>box.style.setProperty('--y',Math.max(0,Math.round(box.getBoundingClientRect().top+scrollY))+'px');new ResizeObserver(high).observe(document.body);high();
 // 한 곳에서만 돌림: 사옥이 보이면 전체, 아니면 직원 카드 화면만. 가만히 볼 때는 1초에 30장. 느린 기기에서는 그리는 데 걸린 시간의 두 배를 쉬어 주문과 차트가 밀리지 않게 함
 let start=0;
 function roll(now){requestAnimationFrame(roll);const t=performance.now();if(start){cost+=(Math.max(0,(t-start)/1000-.017)-cost)*.4;start=0;}if(!S||document.hidden)return;now??=t;const dt=(now-last)/1000,all=o.shown()&&fr.clientWidth>0;if(!all&&!films.size||dt<Math.max(all&&(S.busy()||cost<.006&&S.stir())?.012:.031,cost>.02?Math.min(3,cost*3):0))return;last=now;start=t;if(all)S.frame(dt,cost);else S.only(dt);}
 const api={studio:true,load,set(n){if(n.people)people=n.people;give();},wake:give,ready:()=>!!S,
  zones:()=>[],trips:()=>({}),bring:(id,to,text)=>!!S?.bring(id,to,text),look:()=>S?.walks()||{},editing:()=>editing,edit(){load();const go=()=>S?S.openItems():setTimeout(go,200);go();},people(id){load();const n=IDS.indexOf(id),go=()=>S?S.openPeople(n<0?0:n):setTimeout(go,200);go();},reload(){if(S&&!editing){S=null;want=false;note.hidden=false;load();}},relay(){},save(){},cheer:id=>S?.cheer(id),bonds(m){ties=m;S?.bonds(m);},five:(a,b,hit)=>!!S?.five(a,b,hit),buzz:id=>S?.buzz(id),come:(id,on)=>S?S.come(id,on):'',music(x){music=!!x;S?.music(music);},inside(){S?.inside();},visit(k,r,b){S?.visit(k,r,b);},tell,
  cam(c,id,tell){if(id){if(films.get(c)?.id===id){films.get(c).tell=tell;return;}const f={id,tell};films.set(c,f);load();S?.film(c,id,x=>films.get(c)?.tell?.(x));}else{films.delete(c);S?.film(c,'');}},
  seats:()=>S?.seats()||[],sit:(chair,id)=>S?.sit(chair,id)||'',where:id=>S?.where(id),stage:()=>S};
 return o.host.house=world=api;}
return {KEYS,FACE,on,photo,lobby,create};
});
