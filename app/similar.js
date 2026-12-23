/* 비슷한 차트 모양 — 지금까지 60거래일과 닮은 지난 구간을 받아 둔 일봉에서 찾고, 그 뒤 어떻게 됐는지 셈.
   참고 자료이며 매수 기준이 아님. 지난 구간은 그날까지의 자료로만 견줌. AI 호출 없음 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanSimilar=api;})(globalThis,function(){
'use strict';
const SPAN=60,AFTER=20,CUT=.85,FEW=10;
const norm=a=>{const m=a.reduce((x,y)=>x+y,0)/a.length,s=Math.sqrt(a.reduce((x,y)=>x+(y-m)**2,0)/a.length);return s>1e-9?a.map(x=>(x-m)/s):null;};
// 모양: 60일 종가(로그)와 5일씩 묶은 거래량. 크기는 지우고 모양만 남김
function shape(bars,i){if(i<SPAN-1||!bars[i])return null;const w=bars.slice(i-SPAN+1,i+1);if(w.some(b=>!(b.c>0)))return null;
 const p=norm(w.map(b=>Math.log(b.c))),v=[];for(let k=0;k<SPAN;k+=5)v.push(Math.log(1+w.slice(k,k+5).reduce((s,b)=>s+(b.v||0),0)));const q=norm(v);
 return p&&{p,v:q,wide:Math.max(...w.map(b=>b.h))/Math.min(...w.map(b=>b.l))-1};}
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)/a.length;
function like(a,b){const r=a.wide/b.wide;if(!(r>.5&&r<2))return 0;return a.v&&b.v?dot(a.p,b.p)*.8+dot(a.v,b.v)*.2:dot(a.p,b.p);}
// 닮은 구간. pool: {code: bars}. 같은 때를 두 번 세지 않게 한 종목 안에서는 20거래일 넘게 떨어진 것만
function find(code,pool,n=5){const me=pool[code]||[],now=shape(me,me.length-1),all=[];if(!now)return {rows:[],n:0};
 for(const [c,bars] of Object.entries(pool)){const got=[];for(let i=SPAN-1;i<bars.length-AFTER;i++){if(c===code&&i>me.length-1-SPAN)break;if((i-SPAN)%2)continue;const s=shape(bars,i),k=s?like(now,s):0;if(k>=CUT)got.push({code:c,i,day:bars[i].t,like:k});}
  got.sort((a,b)=>b.like-a.like);const keep=[];for(const g of got)if(keep.every(k=>Math.abs(k.i-g.i)>AFTER))keep.push(g);
  for(const g of keep){const b=pool[g.code],base=b[g.i].c,at=d=>(b[g.i+d].c/base-1)*100,run=b.slice(g.i+1,g.i+AFTER+1);all.push({...g,d5:at(5),d10:at(10),d20:at(20),up:(Math.max(...run.map(x=>x.h))/base-1)*100,down:(Math.min(...run.map(x=>x.l))/base-1)*100});}}
 all.sort((a,b)=>b.like-a.like);const mid=k=>{const a=all.map(x=>x[k]).sort((x,y)=>x-y);return a.length?(a[(a.length-1)>>1]+a[a.length>>1])/2:null;};
 return {rows:all.slice(0,n),n:all.length,enough:all.length>=FEW,win:all.length?all.filter(x=>x.d10>0).length/all.length*100:null,d5:mid('d5'),d10:mid('d10'),d20:mid('d20'),up:mid('up'),down:mid('down')};}
return {SPAN,AFTER,FEW,shape,like,find};
});
