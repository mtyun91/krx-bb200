/* 직원의 하루 — 일이 없을 때 하는 일. 커피·간식·화장실·샤워·욕조·수영·태닝·낮잠·책 찾기·화분·바다 보기·음악. 업무나 회의가 생기면 바로 그만둠.
   한 가지 일은 차례(steps)로 이루어지고, 하나는 {to 자리, sec 머무는 시간, text 말풍선, prop 손에 든 것, swim 수영복, shut 눈 감음} */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanLife=api;})(globalThis,function(){
'use strict';
// 직책과 성격에 따라 즐겨 하는 일. 없으면 보통
const LIKE={boss:{view:3,pool:2,coffee:2},chief:{coffee:3,books:2},lead:{coffee:3,view:2,nap:.3,dance:.3},risk:{books:3,garden:2,dance:.3},chart:{coffee:2,phone:2},value:{books:4,view:2},hunt:{snack:2,pool:2,dance:2},scout:{phone:3,snack:2},flow:{phone:4,coffee:2},trend:{phone:4,dj:3,dance:3},trade:{coffee:3,tan:2},audit:{books:3,garden:3,nap:.4},tester:{snack:3,record:3,nap:2},sec:{garden:3,coffee:2,books:2},past:{books:5,record:3,garden:2}};
const TEXT={coffee:'커피 내리는 중',cup:'커피 마시는 중',snack:'간식 고르는 중',eat:'간식 먹는 중',fridge:'냉장고 보는 중',toilet:'화장실',shower:'샤워하는 중',tub:'욕조에서 쉬는 중',pool:'물놀이하는 중',tan:'햇볕 쬐는 중',star:'별 보는 중',nap:'잠깐 눈 붙이는 중',books:'자료 찾는 중',garden:'물 주는 중',view:'바다 보는 중',dj:'음악 고르는 중',dance:'음악 듣는 중',record:'음반 고르는 중',chat:'이야기하는 중'};
// 시간대(분)와 해 높이에 따른 무게. 장중에는 물놀이가 줄고 저녁에 늘어남
const LONG=['bath','pool','tan','star','nap','dj','dance'];   // 평일 장중(09:00~15:30)에는 하지 않는 긴 휴식
const market=({week,min})=>!!week&&min>=540&&min<930;
function weight(k,{min,el,music,week}){if(LONG.includes(k)&&market({week,min}))return 0;const w={phone:5,coffee:4,snack:2.4,fridge:1,toilet:2.6,bath:.8,pool:.8,tan:.9,star:0,nap:1,books:2,garden:1.5,view:1.6,record:1,dj:0,dance:0,chat:2.4}[k]||0,at=(a,b)=>min>=a*60&&min<b*60;
 if(['coffee'].includes(k)&&(at(7,10)||at(12.5,14.5)))return w*2;if(['snack','fridge'].includes(k)&&(at(12,13)||at(15,17)))return w*2;if(['bath','pool'].includes(k))return w*(at(9,15.5)?.4:at(18,23)?2.2:1);if(k==='tan')return el>8?w*(at(9,15.5)?.7:1.4):0;if(k==='star')return el<-6?1.6:0;if(k==='nap')return w*(at(13,16)?2:at(9,12)?.2:1);if(k==='view')return el>-4?w:0;if(['dj','dance'].includes(k))return music?3:0;return w;}
const KINDS=['phone','coffee','snack','fridge','toilet','bath','pool','tan','star','nap','books','garden','view','record','dj','dance','chat'];
/* 한 가지를 골라 차례로 돌려줌. c:{id,seat,min,el,music,open(kind,floor) 빈 자리 하나,rest(floor) 빈 쉬는 자리,friend() 옆에 갈 사람,rnd} */
function pick(c){const like=LIKE[c.id]||{},bag=KINDS.map(k=>[k,weight(k,c)*(like[k]??1)]).filter(x=>x[1]>0);for(let n=0;n<6;n++){let r=c.rnd()*bag.reduce((s,x)=>s+x[1],0),k=bag.at(-1)[0];for(const [q,w] of bag)if((r-=w)<=0){k=q;break;}const s=steps(k,c);if(s)return {kind:k,steps:s};}return null;}
function steps(k,c){const R=(a,b)=>a+c.rnd()*(b-a),go=(kind,sec,o={},floor)=>{const to=c.open(kind,floor);return to?{to,sec,text:TEXT[kind]||'',...o}:null;},all=a=>a.every(Boolean)?a:null,sit=(o,sec,floor)=>{const to=c.rest(floor);return to?{to,sec,...o}:null;};
 switch(k){
  case 'phone':return c.seat&&c.seat.d<2?[{to:c.seat,sec:R(8,15),prop:'phone',text:''}]:all([sit({prop:'phone',text:''},R(12,20))]);
  case 'coffee':return all([go('coffee',R(6,9)),sit({prop:'cup',text:TEXT.cup},R(25,45),c.rnd()<.6?1:0)]);
  case 'snack':return all([go('snack',R(4,6)),sit({prop:'snack',text:TEXT.eat},R(18,30),1)]);
  case 'fridge':return all([go('fridge',R(4,6)),sit({prop:'cup',text:''},R(14,24),1)]);
  case 'toilet':return all([go('toilet',R(16,26))]);
  case 'bath':{const f=c.rnd()<.5?2:3,s=go('shower',R(6,9),{swim:1},f),t=go('tub',R(45,80),{swim:1},f);return s&&t?[s,t,{...s,sec:4,swim:0}]:null;}
  case 'pool':{const s=go('shower',R(6,9),{swim:1},4),a=go('pool',R(16,26),{swim:1}),b=go('pool',R(16,30),{swim:1});return s&&a&&b?[s,a,b,{...s,sec:4,swim:0}]:null;}
  case 'tan':{const s=go('shower',R(4,6),{swim:1},4),b=go('bed',R(50,90),{swim:1,shade:1,text:TEXT.tan});return s&&b?[s,b,{...s,sec:5,swim:0}]:null;}
  case 'star':return all([go('bed',R(40,70),{text:TEXT.star})]);
  case 'nap':return all([go('nap',R(35,60),{shut:1})]);
  case 'books':return all([go('books',R(7,11))]);
  case 'garden':return all([go('garden',R(7,11),{prop:'can'})]);
  case 'view':return all([go('view',R(14,24))]);
  case 'record':return all([go('record',R(7,11))]);
  case 'dj':return all([go('dj',R(25,45))]);
  case 'dance':return all([go('dance',R(18,35),{dance:1})]);
  case 'chat':{const f=c.friend();return f?[{to:f.to,sec:R(10,18),text:TEXT.chat,with:f.id,nod:1}]:null;}}return null;}
return {LIKE,TEXT,KINDS,LONG,market,weight,pick,steps};
});
