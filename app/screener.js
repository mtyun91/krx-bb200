/* 전 종목 조건검색. 목록에는 돌파 6/7 이상만 올림(2026-12-24 대표 지시). 걸린 종목은 검토 자료이며 주문과 무관 */
(function(root,factory){const node=typeof module==='object'&&module.exports,api=factory(node?require('./rule.js'):root.PartisanRule,node?require('./flow.js'):root.PartisanFlow);if(node)module.exports=api;else root.PartisanScreener=api;})(globalThis,function(R,F){
'use strict';
function marketKey(value){const m=String(value||'').toUpperCase();return /KOSDAQ|코스닥/.test(m)?'KOSDAQ':/KOSPI|코스피|유가증권/.test(m)?'KOSPI':m;}
// 회사 보통주만 남김. ETF·ETN은 시장 칸과 이름으로, 스팩·리츠는 이름 끝으로, 우선주는 코드 끝자리(보통주는 0)와 이름으로 가림. 이름에 글자만 겹치는 회사는 남음. nh_bridge_core.py duty_universe 와 같음
const NOT=/ETF|ETN|스팩(\d+호)?$|기업인수목적|리츠$|^이리츠코크렙$/;
function universe(items){return items.filter(x=>/^[0-9A-Z]{6}$/.test(x.code)&&!/ETF|ETN/i.test(x.market||'')&&!NOT.test(x.name)&&!(/우/.test(x.name)&&!/0$/.test(x.code)));}
function inspect(E,item,response,settings,day,minute){
 const bars=E.indicators(response.bars).filter(b=>b.t<=day),last=bars.at(-1);
 if(!last)return null;
 const a=E.analyze(bars,bars.length-1,settings);
 if(!a.signal)return null; // WAIT is not a buy candidate.
 return {code:item.code,name:item.name,market:item.market||'',date:last.t,price:last.c,
  change:bars.length>1?(last.c/bars.at(-2).c-1)*100:0,
  kind:a.buy.kind,vol:a.buy.vol,risk:last.c>a.buy.stop?(last.c-a.buy.stop)/last.c*100:null,stop:a.buy.stop,
  value:last.value20||0,provisional:last.t===day&&minute<930};
}
// 돌파 6/7: 그 봉이 상단선을 넘었고 매매 기준에서 하나까지만 모자란 것. 차트의 `돌파 6/7`과 같은 식이고, 급등과 거래 적음으로 거른 것은 뺌
function six(bars,item,rule,day,minute){
 const i=bars.length-1,b=bars[i];if(!b?.ready||!R.crossed(bars,i))return null;
 const c=R.check(bars,i,rule),miss=c?c.n-c.met:9;if(miss>1||miss&&(F.rushed(bars,i)||F.thinned(bars,i,c)))return null;
 const x=c.conds.find(q=>q.ok===false),stop=b.l;
 return {code:item.code,name:item.name,market:item.market||'',date:b.t,price:b.c,change:(b.c/bars[i-1].c-1)*100,kind:miss?'six':'breakout',met:c.met,n:c.n,miss:x?`${x.label} (${x.value})`:'',
  vol:bars[i-1].vol20>0?b.v/bars[i-1].vol20:0,risk:b.c>stop?(b.c-stop)/b.c*100:null,stop,value:b.value20||0,provisional:b.t===day&&minute<930};
}
function filter(rows,{query='',market='all',kind='all',sort='vol'}={}){
 const q=query.trim().toLowerCase();
 return rows.filter(r=>(!q||r.name.toLowerCase().includes(q)||r.code.includes(q))&&
  (market==='all'||marketKey(r.market)===market)&&(kind==='all'||r.kind===kind))
 .sort((a,b)=>sort==='risk'?(a.risk??Infinity)-(b.risk??Infinity):sort==='value'?b.value-a.value:b.vol-a.vol);
}
const KIND={breakout:'상단 돌파',retest:'지지 확인'},LIST={six:'돌파 6/7',breakout:'돌파 7/7'};   // KIND: 매매 기준의 신호 이름(중계기 RULE_KIND와 같음), LIST: 조건검색 목록에 보이는 이름
return {universe,inspect,six,filter,KIND,LIST};
});
