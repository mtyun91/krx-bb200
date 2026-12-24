/* 장중 포착 — 1단계 준비 종목이 상단선을 넘는 순간과 장중의 2단계를 잡아 두고, 지금 흐름의 위험을 셈함(2026-12-24 대표 지시).
   한 번 잡은 종목은 그날 신호가 꺼졌다 켜져도 다시 알리지 않음. 조회만 하며 AI를 부르지 않음.
   아래 비율은 425종목의 한 시간봉 3년에서 상단선을 처음 넘은 6,321번을 센 것(docs/STRATEGY.md) */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanIntraday=api;})(globalThis,function(){
'use strict';
const KEY='partisan.caught',SHARE=[[540,0],[600,.3],[660,.49],[720,.63],[780,.75],[840,.88],[930,1]],HOUR={9:43,10:40,11:39,12:42,13:35,14:44},LEVEL=['낮음','보통','높음'];
// 하루 거래량 가운데 그 시각까지 보통 얼마나 거래되는지
function share(min){if(min>=930)return 1;for(let i=1;i<SHARE.length;i++)if(min<=SHARE[i][0]){const [a,x]=SHARE[i-1],[b,y]=SHARE[i];return Math.max(.02,x+(y-x)*(min-a)/(b-a));}return 1;}
const mm=t=>+t.slice(0,2)*60+ +t.slice(3,5),pc=v=>`${v>0?'+':''}${v.toFixed(1)}%`;
// x: {min, at:'10:32', rise:넘을 때 상승 %, gap:시작부터 위, line, price, vol, vol20, index:{name,chg}|null}
function risk(x){const L=[],add=(k,v,s,tone)=>L.push({k,v,s,tone}),off=(x.price/x.line-1)*100,past=Math.max(0,Math.min(x.min,930)-mm(x.at)),pace=x.vol20>0?x.vol/share(x.min)/x.vol20:0;
 if(off<0)add('지금 자리',`선 아래 ${pc(off)}`,past>=60?'한 시간 뒤에도 아래면 종가에 되찾은 것은 22%':`넘은 지 ${past}분 만에 밀렸습니다`,'bad');else add('지금 자리',`선 위 ${pc(off)}`,past>=60?'한 시간을 지킨 것은 63%가 종가까지 남음':`넘은 지 ${past}분`,past>=60?'good':'mid');
 if(x.gap)add('넘은 때','시작부터 위','종가까지 남은 것 19%, 평균 -2.3%','bad');else{const h=Math.min(14,Math.floor(mm(x.at)/60));add('넘은 때',x.at,`이 시간대에 넘은 것은 ${HOUR[h]||40}%가 종가까지 남음`,'mid');}
 const [v,t]=x.rise>=10?[38,'bad']:x.rise>=6?[31,'bad']:x.rise>=3?[10,'mid']:[4,'good'];add('넘을 때 상승',pc(x.rise),`종가까지 5% 넘게 밀린 것 ${v}%`,t);
 if(pace)add('거래량',`평균의 ${pace.toFixed(1)}배 속도`,pace>=1?'20일 평균을 넘는 속도':'20일 평균에 못 미침',pace>=1?'good':'bad');
 if(x.index&&Number.isFinite(x.index.chg))add(x.index.name,pc(x.index.chg),x.index.chg<=-1?'시장이 밀리는 날':'시장 흐름',x.index.chg<=-1?'bad':x.index.chg>=0?'good':'mid');
 if(x.min<930)add('남은 시간',`${Math.floor((930-x.min)/60)}시간 ${(930-x.min)%60}분`,x.min>=870?'종가를 보고 정할 수 있는 시간':'종가까지 바뀔 수 있음','mid');
 const bad=L.filter(q=>q.tone==='bad').length;return {level:LEVEL[Math.min(2,bad)],bad,list:L,off};}
const view=(r,esc)=>`<h3>지금 흐름 <em class="kpi-state ${r.bad?r.bad>1?'no':'':'ok'}">위험 ${r.level}</em></h3><div class="risk-tiles">${r.list.map(q=>`<div class="${q.tone}"><span>${esc(q.k)}</span><b>${esc(q.v)}</b><small>${esc(q.s)}</small></div>`).join('')}</div>`;
function create(h){let d={day:'',rows:{}};try{const x=JSON.parse(h.store.getItem(KEY)||'null');if(x?.rows)d=x;}catch(_){}const today=()=>{const day=h.day();if(d.day!==day)d={day,rows:{}};return d.rows;},save=()=>{try{h.store.setItem(KEY,JSON.stringify(d));}catch(_){}};
 // 처음 잡았으면 true. 다시 넘어도 false
 return {put(code,x){const R=today(),was=R[code];if(was){Object.assign(was,{price:x.price,vol:x.vol});if(was.kind==='now'||x.kind!=='now')return false;}R[code]={...x,at:was?.at||x.at};save();return !was;},update(code,x){const r=today()[code];if(r)Object.assign(r,x);},get:code=>today()[code]||null,list:()=>Object.entries(today()).map(([code,x])=>({code,...x})).sort((a,b)=>(b.kind==='now')-(a.kind==='now')||(a.at<b.at?1:-1))};}
return {KEY,share,risk,view,create};
});
