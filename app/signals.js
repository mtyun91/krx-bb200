// 정밀 신호: 숫자 조건으로만 판정하는 진입·이탈 신호와 신호별 성적표 (2026-12-21)
// 입력 bars는 PartisanEngine.indicators 결과(ma20·ma60·atr·vol20·value20 포함). 판정은 i봉 종가까지의 정보만 쓴다.
(function(root){
'use strict';
const VERSION='sig-3',stuck=(...a)=>(root.PartisanRule||require('./rule.js')).stuck(...a);// sig-3: 못 사고 못 파는 날을 셈
// 기본값은 사용자 습관 기준(2026-12-21): 신용 3~10일 스윙 → 최대 12거래일 · 손절은 지지가 깨질 때 → 넓은 손절(2.5 ATR, 눌림 저점 −0.3 ATR) · 돌파·눌림 같은 비중 · 신용 이자 연 9%
const P=Object.freeze({brkLook:20,brkVol:1.5,brkClv:.6,brkExt:3,stopAtr:2.5,pbLook:5,pbTouch:.5,pbStopAtr:.3,exitLook:10,exitVol:1.2,maxHold:12,targetR:2,creditRate:9,minTrades:30,minOos:15});
// 사용자가 조정하는 수치: [이름, 최소, 최대, 단위]
const FIELDS=Object.freeze({
 brkLook:['돌파 기준 고가 기간',5,120,'일'],brkVol:['돌파 거래량 배수',1,10,'배'],brkClv:['돌파 종가 위치 하한',0,1,'(0~1)'],brkExt:['20일선 과열 한도',.5,10,'ATR'],stopAtr:['돌파 손절 폭',.5,6,'ATR'],
 pbLook:['눌림 확인 기간',2,20,'일'],pbTouch:['20일선 근접 허용',0,3,'ATR'],pbStopAtr:['눌림 손절 여유',0,2,'ATR'],
 exitLook:['이탈 기준 저가 기간',3,60,'일'],exitVol:['이탈 거래량 배수',.5,5,'배'],
 maxHold:['최대 보유',3,120,'거래일'],targetR:['목표',.5,10,'R'],creditRate:['신용 이자',0,20,'연 %']});
function params(settings){const q={...P},x=settings&&settings.signal;if(x&&typeof x==='object')for(const k of Object.keys(FIELDS)){const v=+x[k],[,lo,hi]=FIELDS[k];if(Number.isFinite(v)&&v>=lo&&v<=hi)q[k]=['brkLook','pbLook','exitLook','maxHold'].includes(k)?Math.round(v):v;}return q;}
function clean(x){const q=params({signal:x}),out={};for(const k of Object.keys(FIELDS))if(q[k]!==P[k])out[k]=q[k];return out;}
const key=q=>Object.keys(FIELDS).map(k=>q[k]).join(',');
const RULES=Object.freeze({
 BRK:{name:'거래량 돌파',kind:'entry',color:'#19c3a0',mark:'돌파',desc:'20일 고가를 거래량과 함께 종가로 넘음'},
 PB:{name:'추세 눌림 재개',kind:'entry',color:'#4aa3ff',mark:'눌림',desc:'상승 추세에서 20일선까지 눌린 뒤 전일 고가 회복'},
 EXIT:{name:'추세 이탈',kind:'exit',color:'#f0a83a',mark:'이탈',desc:'10일 저가 종가 이탈 또는 매도량 동반 20일선 이탈'}
});
const NF=new Intl.NumberFormat('ko-KR'),won=v=>NF.format(Math.round(v)); // toLocaleString은 부를 때마다 새로 준비해 느림. 종목 하나에 수만 번 씀;
const fx=(v,d=2)=>Number.isFinite(v)?+v.toFixed(d):null;
const hiOf=(bars,a,b)=>{let m=-Infinity;for(let k=Math.max(0,a);k<=b;k++)m=Math.max(m,bars[k].h);return m;};
const loOf=(bars,a,b)=>{let m=Infinity;for(let k=Math.max(0,a);k<=b;k++)m=Math.min(m,bars[k].l);return m;};
function ready(bars,i){/* 기간이 길어도 70봉 이후만 판정 */const b=bars[i],p=bars[i-1];return i>=70&&b&&p&&b.ma20!=null&&b.ma60!=null&&b.atr>0&&p.vol20>0&&bars[i-10].ma60!=null;}
const cond=(label,ok,value)=>({label,ok:!!ok,value});

// i봉 기준 세 신호의 조건별 충족 여부와 수치
function check(bars,i,settings={}){
 if(!ready(bars,i))return null;const P=params(settings);
 const b=bars[i],p=bars[i-1],atr=b.atr,minValue=settings.minValue??10,liquid=b.value20>=minValue;
 const hi20=hiOf(bars,i-P.brkLook,i-1),volx=b.v/p.vol20,clv=b.h>b.l?(b.c-b.l)/(b.h-b.l):1,ext=(b.c-b.ma20)/atr;
 const brkStop=b.c-P.stopAtr*atr;
 const brk={id:'BRK',conds:[
  cond('종가가 20일 고가 위',b.c>hi20,`${won(b.c)} / ${won(hi20)}`),
  cond(`거래량 20일 평균 ${P.brkVol}배 이상`,volx>=P.brkVol,`${fx(volx)}배`),
  cond(`종가가 당일 범위 상단 ${P.brkClv*100}% 이상`,clv>=P.brkClv,`${Math.round(clv*100)}%`),
  cond('20일선 > 60일선, 20일선 상승',b.ma20>b.ma60&&b.ma20>bars[i-5].ma20,`${won(b.ma20)} / ${won(b.ma60)}`),
  cond(`20일선과 거리 ${P.brkExt} ATR 이하`,ext<=P.brkExt,`${fx(ext,1)} ATR`),
  cond(`평균 거래대금 ${minValue}억 이상`,liquid,`${fx(b.value20,0)}억`)],
  entry:b.c,stop:brkStop};
 const low5=loOf(bars,i-P.pbLook,i-1),touch=low5<=p.ma20+P.pbTouch*atr,pbVol=(bars[i-1].v+bars[i-2].v+bars[i-3].v)/3/p.vol20;
 const pbStop=Math.min(low5,b.l)-P.pbStopAtr*atr;
 const pb={id:'PB',conds:[
  cond('20일선 > 60일선, 60일선 상승',b.ma20>b.ma60&&b.ma60>bars[i-10].ma60,`${won(b.ma20)} / ${won(b.ma60)}`),
  cond(`최근 ${P.pbLook}일 저가가 20일선 ${P.pbTouch} ATR 안까지 눌림`,touch,`저가 ${won(low5)} / 20일선 ${won(p.ma20)}`),
  cond('눌림 중 60일선 위 유지',low5>p.ma60,`${won(low5)} / ${won(p.ma60)}`),
  cond('눌림 3일 거래량이 20일 평균 이하',pbVol<=1,`${fx(pbVol)}배`),
  cond('양봉으로 전일 고가 회복',b.c>p.h&&b.c>b.o,`${won(b.c)} / ${won(p.h)}`),
  cond(`평균 거래대금 ${minValue}억 이상`,liquid,`${fx(b.value20,0)}억`)],
  entry:b.c,stop:pbStop};
 const low10=loOf(bars,i-P.exitLook,i-1),selx=volx;
 const exA=b.c<low10,exB=b.c<b.ma20&&selx>=P.exitVol&&b.c<b.o;
 const ex={id:'EXIT',any:true,conds:[
  cond('종가가 10일 저가 아래',exA,`${won(b.c)} / ${won(low10)}`),
  cond(`20일선 아래 음봉 + 거래량 ${P.exitVol}배 이상`,exB,`${b.c<b.ma20?'20일선 아래':'20일선 위'} · ${fx(selx)}배`)],
  level:Math.max(low10,b.ma20)};
 for(const s of [brk,pb,ex]){s.met=s.conds.filter(c=>c.ok).length;s.hit=s.any?s.met>0:s.met===s.conds.length;s.name=RULES[s.id].name;
  if(s.entry!=null){s.valid=s.stop<s.entry;s.target=s.entry+P.targetR*(s.entry-s.stop);s.riskPct=(s.entry-s.stop)/s.entry*100;if(!s.valid)s.hit=false;}}
 return {t:b.t,i,atr,items:[brk,pb,ex]};
}

// 차트 표시용: 각 봉의 신호 (같은 신호가 연속되면 첫 봉만)
const scanCache=new WeakMap();
function scan(bars,settings={}){
 const k=key(params(settings)),hit=scanCache.get(bars);if(hit&&hit.n===bars.length&&hit.mv===settings.minValue&&hit.k===k)return hit.out;
 const out=[],last={};
 for(let i=70;i<bars.length;i++){const c=check(bars,i,settings);if(!c)continue;for(const s of c.items){if(s.hit&&last[s.id]!==i-1)out.push({i,t:bars[i].t,id:s.id,stop:s.stop,entry:s.entry});if(s.hit)last[s.id]=i;}}
 scanCache.set(bars,{n:bars.length,mv:settings.minValue,k,out});return out;
}

function days(a,b){const d=s=>Date.UTC(+s.slice(0,4),+s.slice(4,6)-1,+s.slice(6,8));return Math.max(1,Math.round((d(b)-d(a))/864e5));}

// 진입 신호 백테스트: 다음 날 시가 진입, 손절(갭은 시가), +1R 도달 뒤 본전 손절, 이탈 신호면 다음 날 시가, 최대 20거래일
function tradesFor(code,bars,settings={}){
 const P=params(settings);
 const buy=((settings.feePct??.01)+(settings.slipPct??.05))/100,sell=((settings.feePct??.01)+(settings.taxPct??.2)+(settings.slipPct??.05))/100,rate=(settings.creditRate??P.creditRate)/100;
 const trades=[],exits=[],busy={BRK:-1,PB:-1};let lastExit=-99;
 const checks=new Array(bars.length);for(let i=70;i<bars.length;i++)checks[i]=check(bars,i,settings);
 for(let i=70;i<bars.length-1;i++){const c=checks[i];if(!c)continue;
  const ex=c.items[2];
  if(ex.hit&&i-lastExit>=5&&i+10<bars.length){lastExit=i;const r10=bars[i+10].c/bars[i].c-1,low=loOf(bars,i+1,i+10)/bars[i].c-1;exits.push({code,t:bars[i].t,r10:r10*100,worst:low*100});}
  for(const s of c.items.slice(0,2)){if(!s.hit||i<=busy[s.id])continue;
   const entry=bars[i+1].o,stop0=s.stop;if(!(entry>stop0)||stuck(bars,i+1,true))continue;const risk=entry-stop0;let stop=stop0,exitPx=null,exitI=null,why='';
   let want='';for(let j=i+1;j<bars.length;j++){const b=bars[j];if(stuck(bars,j,false)){if(b.l<=stop)want||=stop>=entry?'본전 손절':'손절';continue;}// 하한가·거래정지면 풀린 날 시가에
    if(want){exitPx=b.o;exitI=j;why=want;break;}
    if(b.l<=stop){exitPx=j>i+1&&b.o<stop?b.o:stop;exitI=j;why=stop>=entry?'본전 손절':'손절';break;}
    if(b.h>=entry+risk)stop=Math.max(stop,entry);
    if(j-(i+1)>=P.maxHold){exitPx=b.c;exitI=j;why='기간 만료';break;}
    const cj=checks[j];if(cj&&cj.items[2].hit){if(j+1<bars.length){want='추세 이탈';continue;}exitPx=b.c;exitI=j;why='추세 이탈';break;}
   }
   if(exitPx==null)continue;busy[s.id]=exitI;
   const pnl=exitPx*(1-sell)-entry*(1+buy),interest=entry*rate*days(bars[i+1].t,bars[exitI].t)/365;
   trades.push({code,rule:s.id,t:bars[i+1].t,exitT:bars[exitI].t,entry,exit:exitPx,stop:stop0,R:pnl/risk,Rc:(pnl-interest)/risk,hold:exitI-i-1,why});
  }
 }
 return {trades,exits};
}
function stats(list){
 const n=list.length;if(!n)return {n:0};
 const R=list.map(x=>x.R),Rc=list.map(x=>x.Rc),sum=a=>a.reduce((s,x)=>s+x,0),pos=sum(Rc.filter(x=>x>0)),neg=-sum(Rc.filter(x=>x<0));
 let eq=0,peak=0,dd=0;for(const t of list.slice().sort((a,b)=>a.t.localeCompare(b.t))){eq+=t.Rc;peak=Math.max(peak,eq);dd=Math.max(dd,peak-eq);}
 return {n,win:list.filter(x=>x.Rc>0).length/n*100,avgR:sum(R)/n,avgRc:sum(Rc)/n,pf:neg?pos/neg:null,mdd:dd,hold:sum(list.map(x=>x.hold))/n};
}
function report(series,settings={}){
 const P=params(settings);
 const all=[],exits=[];let codes=0,base=0,baseN=0;
 for(const s of series){if(!s?.bars||s.bars.length<90)continue;codes++;const r=tradesFor(s.code,s.bars,settings);all.push(...r.trades);exits.push(...r.exits);
  for(let i=70;i+10<s.bars.length;i+=5){base+=(s.bars[i+10].c/s.bars[i].c-1)*100;baseN++;}}
 const dates=all.map(t=>t.t).sort(),cut=dates.length?dates[Math.floor(dates.length*.7)]:null;
 const rules={};
 for(const id of ['BRK','PB']){const list=all.filter(t=>t.rule===id),is=list.filter(t=>t.t<cut),oos=list.filter(t=>t.t>=cut),st=stats(list),a=stats(is),b=stats(oos);
  const verdict=st.n<P.minTrades?'표본 부족':b.n<P.minOos?'검증 기간 표본 부족':a.avgRc>0&&b.avgRc>0?'검증 통과':'검증 실패';
  rules[id]={...st,is:a,oos:b,verdict};}
 const ex=exits.length?{n:exits.length,r10:exits.reduce((s,x)=>s+x.r10,0)/exits.length,down:exits.filter(x=>x.r10<0).length/exits.length*100,worst:exits.reduce((s,x)=>s+x.worst,0)/exits.length,base:baseN?base/baseN:null}:{n:0};
 return {version:VERSION,at:Date.now(),codes,cut,rules,exit:ex,params:P,key:key(P),minValue:settings.minValue,
  limits:['일봉 종가 신호 → 다음 거래일 시가 진입','손절은 장중 저가 기준, 갭 하락은 시가 체결','앞 70% 기간과 뒤 30% 기간을 따로 계산 · 뒤 기간은 규칙을 맞추는 데 쓰지 않음',`신용 이자 연 ${P.creditRate}% 가정(실제 금리는 계좌별로 다름)`,'불러온 종목만 사용 · 상장폐지 종목 없음(생존 편향)']};
}
const api={VERSION,P,FIELDS,RULES,params,clean,key:s=>key(params(s)),check,scan,tradesFor,stats,report};
if(typeof module!=='undefined'&&module.exports)module.exports=api;root.PartisanSignals=api;
})(typeof self!=='undefined'?self:this);
