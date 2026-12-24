/* 들어갈 값과 나올 값. 파르티잔 차트 아래, 해외 차트, 지수 창, 보고 그림이 함께 씀.
   판정은 매매 기준(app/rule.js)과 보류·돌파 관심(app/core.js careful, solid) 그대로. 여기서 새 기준을 만들지 않음. 그림은 그리지 않음 */
(function(root,factory){const node=typeof module==='object'&&module.exports,api=factory(node?require('./rule.js'):root.PartisanRule,node?require('./core.js'):root.PartisanCore);if(node)module.exports=api;else root.PartisanEntry=api;})(globalThis,function(R,C){
'use strict';
const LOOK={wait:['기다림','#4a5058'],ready:['준비','#e0b04a'],hold:['들고 가기','#19c3a0'],buy:['사는 날','#19c3a0'],sell:['파는 날','#ff8a5c'],skip:['보류','#b9a7e0'],see:['관심','#46b5c4']},won=v=>(DG?v:Math.round(v)).toLocaleString('ko-KR',{minimumFractionDigits:DG,maximumFractionDigits:DG});
// 해외 값의 소수 자리와 단위 (world.js가 bars.digits, bars.unit에 적음). 국내는 0자리, 원
let DG=0;const scale=bars=>{DG=bars?.digits||0;return bars?.unit??'원';};
const kept=new WeakMap();
/* 봉마다 상태와 표시. 보류를 뺀 매수 신호에서 사고, 넘은 날 저가나 매도선을 종가로 깨면 끝냄 */
function read(bars,analysis,rule){const z=bars.at(-1),key=`${bars.length}|${z?.c}|${z?.l}|${JSON.stringify(rule||null)}|${!!analysis?.at(-1)?.buy}`,had=kept.get(bars);if(had?.key===key)return had.out;
 const n=R.local(rule).ma,done=[],U=scale(bars);let S=R.sums(bars),state=Array(bars.length).fill(null),marks=[],on=null;for(let i=251;i<bars.length;i++){const b=bars[i],q=analysis?.[i]?.buy;if(!b.ready||b.dataBreak){on=null;continue;}
  if(on){const line=R.avgAt(S,n,i);if(b.c<on.stop||b.c<line){done.push((b.c/on.c-1)*100);marks.push({i,k:'sell',text:`파는 날 ${b.c>=on.c?'+':''}${((b.c/on.c-1)*100).toFixed(1)}%`,why:b.c<on.stop?`넘은 날 저가 ${won(on.stop)}${U} 아래로 마감`:`${n}일선 ${won(line)}${U} 아래로 마감`});state[i]='hold';on=null;continue;}state[i]='hold';continue;}
  if(q){const why=C.careful(bars,i).why;if(why.length){marks.push({i,k:'skip',text:'보류',why:why.join(', ')});state[i]='wait';continue;}marks.push({i,k:'buy',text:'사는 날',why:'조건이 모두 맞은 채 200일 상단선을 넘음'});on={i,c:b.c,stop:q.stop};state[i]='hold';continue;}
  if(C.solid(bars,i))marks.push({i,k:'see',text:'관심',why:'자리를 지키다가 200일 상단선을 넘음. 매매 기준은 다 채우지 못함'});
  state[i]=b.c<=b.upper&&(b.upper-b.c)/b.atr<R.PREP&&R.ready(bars,i,rule)?.near?'ready':'wait';}
 const out={state,marks,on,done,ma:n,sums:S};kept.set(bars,{key,out});return out;}
function stage(X){const n=X.state.length-1,m=X.marks.at(-1);return m?.i===n&&['buy','sell'].includes(m.k)?m.k:X.state[n]||'wait';}
/* 지금 들어갈 값과 나올 값. 준비가 덜 됐으면 무엇이 모자란지 한 가지로. live: 마지막 봉이 아직 끝나지 않음 */
function prices(bars,X,rule,live){const n=bars.length-1,b=bars[n],r=R.local(rule),i=live?n-1:n;if(!b?.ready||i<R.LOOK)return null;scale(bars);const U=bars.unit??'원',W=v=>won(v)+U,line=R.avgAt(X.sums,X.ma,n),stop=X.on?Math.max(X.on.stop,line):null,out=X.on?`${W(stop)} 아래로 마감`:b.c>=line?`이미 들고 있다면 ${X.ma}일선 ${W(line)} 아래로 마감`:`이미 들고 있다면 ${X.ma}일선 ${W(line)} 아래에 있음`;
 let into='';if(X.on)into='없음. 이미 산 자리';else if(b.c>b.upper)into='없음. 200일 상단선 아래로 내려왔다가 다시 넘을 때';else{const q=R.ready(bars,i,rule,live?b:null),v=bars.quiet?0:(r.vol||0)*(bars[i].vol20||0);into=`${W(R.crossAt(bars,i))} 위로 마감${v>0?`, 거래량 ${v>=1e4?Math.round(v/1e4).toLocaleString('ko-KR')+'만':Math.round(v).toLocaleString('ko-KR')}주 이상`:''}`;const no=q?.conds.filter(c=>!c.ok)||[];if(no.length)into+=`. 지금은 ${no[0].label}이 안 맞음${no.length>1?` (모두 ${no.length}가지)`:''}`;}
 return {into,out};}
// 차트 아래 한 줄. 값이 없으면 빈 글
const line=(P,esc)=>P?`<dl><div><dt>들어갈 값</dt><dd>${esc(P.into)}</dd></div><div><dt>나올 값</dt><dd>${esc(P.out)}</dd></div></dl>`:'';
return {LOOK,read,stage,prices,line};
});
