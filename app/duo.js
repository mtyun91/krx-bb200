/* 위쪽 비서실 두 사람 — 고다은 비서실장은 중요한 일(팔 때·살 때·답할 회의)을, 정소율 대리는 일정과 진행 상황을 말풍선으로 알림.
   얼굴을 누르면 비서실장은 Claude 대화, 정소율은 직원 카드가 열리고 말풍선을 누르면 그 일로 감. 실제 상태로만 말하고 AI를 부르지 않음. 주문과 무관 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanDuo=api;})(globalThis,function(){
'use strict';
const BIG=['회의','팔기','사기'],cut=(s,n)=>{s=String(s||'').replace(/\s+/g,' ').trim();return s.length>n?s.slice(0,n-1)+'…':s;},span=m=>m>=60?`${Math.floor(m/60)}시간${m%60?` ${m%60}분`:''}`:`${m}분`;
const SAY={회의:s=>`${s.title}에서 대표님 답을 기다립니다`,팔기:s=>`${s.title}, 팔 때를 정해 주세요`,사기:s=>`${s.title}에 매수 신호가 났습니다`};
// 비서실장: 급한 것부터. 없으면 전한 말의 진행과 기다리는 종목
function chief(x){if(!x.on)return [{t:'시세를 연결하면 살 때와 팔 때를 알려 드리겠습니다',go:''}];const out=x.sign.filter(s=>BIG.includes(s.kind)).slice(0,4).map(s=>({t:SAY[s.kind](s),go:s.act==='answer'?'meet':'sign',hot:true}));
 const m=x.mail.find(m=>m.state==='진행 중')||x.mail.find(m=>m.at.slice(0,10)===x.date&&m.text);if(m)out.push({t:m.state==='진행 중'?`${cut(m.name||m.text,24)} 건을 처리하고 있습니다`:cut(m.text,60),go:'chief'});
 if(!out.length)out.push({t:x.wait?`급한 일은 없습니다. 신호를 기다리는 종목은 ${x.wait}개입니다`:'급한 일은 없습니다',go:'sign'});return out;}
// 정소율: 지금 열린 회의, 남은 일정, 장 시간, 정할 것
function sec(x){const out=[];if(x.left>=0)out.push({t:`${cut(x.live,20)} 회의 중입니다${x.left?` · ${x.left}명 준비 중`:''}`,go:'meet',hot:true});else if(x.scan)out.push({t:x.scan,go:'card'});
 const p=x.plans.find(p=>!p.time||+p.time.slice(0,2)*60+ +p.time.slice(3)>=x.min);if(p)out.push({t:`${p.time?p.time+' ':'오늘 '}${cut(p.text,30)}`,go:'card'});
 const n=x.sign.filter(s=>!BIG.includes(s.kind)).length;if(n)out.push({t:`읽고 정하실 것이 ${n}건 있습니다`,go:'sign'});
 out.push({t:!x.weekday?'오늘은 장이 쉽니다':x.min<540?`장 시작까지 ${span(540-x.min)} 남았습니다`:x.min<930?`장 마감까지 ${span(930-x.min)} 남았습니다`:'오늘 장이 끝났습니다',go:'card'});return out;}
/* h: {esc, sprite(id), now, weekday, connected, sign, flow, mail, left, liveName, plans, scan, sec, chief, card, toMeet, toSign} */
function create(h){const el=document.getElementById('duo'),esc=h.esc,last={};let turn=0,lines={chief:[],sec:[]};
 el.innerHTML=[['chief','고다은','비서실장','Claude 대화 이어 가기'],['sec',h.sec(),'비서','직원 카드 열기']].map(([id,n,r,tip])=>`<div class="duo-man" data-duo="${id}"><button type="button" class="duo-face" data-duo-face="${id}" title="${tip}" aria-label="${esc(n)} ${r} · ${tip}"></button><button type="button" class="duo-say" data-duo-say="${id}"><b></b><span></span></button></div>`).join('');
 const q=(id,s)=>el.querySelector(`[data-duo="${id}"] ${s}`);
 function look(){const k=h.now(),sign=h.connected()?h.sign():[],x={on:h.connected(),sign,wait:h.connected()?h.flow().wait.length:0,mail:h.mail(),date:k.day.replace(/(....)(..)(..)/,'$1-$2-$3'),left:h.left(),live:h.liveName(),scan:h.scan(),plans:h.plans(),min:k.min,weekday:h.weekday()};lines={chief:chief(x),sec:sec(x)};}
 function paint(){if(document.hidden)return;look();
  // 좁은 화면에서는 한 사람씩 번갈아 말함. 급한 일이 있으면 비서실장이 더 자주
  const talk=turn%(lines.chief[0].hot?3:2)===1?'sec':'chief';for(const id of ['chief','sec']){el.querySelector(`[data-duo="${id}"]`).classList.toggle('talk',id===talk);const l=lines[id],o=l[turn%l.length],face=h.sprite(id),name=id==='chief'?'고다은 비서실장':`${h.sec()} 비서`,sig=[o.t,o.hot,name,face].join('|');if(last[id]===sig)continue;last[id]=sig;const f=q(id,'.duo-face');if(f.dataset.f!==face){f.dataset.f=face;f.innerHTML=face;}q(id,'b').textContent=name;const s=q(id,'span'),b=q(id,'.duo-say');s.textContent=o.t;b.title=o.t;b.dataset.go=o.go;b.classList.toggle('hot',!!o.hot);s.classList.remove('duo-new');void s.offsetWidth;s.classList.add('duo-new');}}
 el.addEventListener('click',e=>{const f=e.target.closest('[data-duo-face]')?.dataset.duoFace;if(f){f==='chief'?h.chief():h.card();return;}const go=e.target.closest('[data-duo-say]')?.dataset.go;if(go==='meet')h.toMeet();else if(go==='sign')h.toSign();else if(go==='chief')h.chief();else if(go==='card')h.card();});
 let n=0;paint();setInterval(()=>{if(++n%4===0)turn++;paint();},2000);return {paint};}
return {chief,sec,create};
});
