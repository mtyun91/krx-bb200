(function(root){'use strict';
// TradingView Lightweight Charts 로 그리는 기본 차트. 시세·지표·신호는 우리 엔진(app/engine.js) 계산을 그대로 씀.
// 기간(분·일·주·월), 보조지표(RSI·MACD), 그리기(수평선·추세선)를 프로그램 안에서 처리함.
// 상승 빨강 · 하락 파랑. 시간은 한국 시각을 그대로 축에 표시하려고 UTC 로 취급함.
const LW=root.LightweightCharts;
const UP='#f04452',DOWN='#3d8bfd';
const IND_KEY='partisan.v2.indicators',DRAW_KEY='partisan.v2.drawings';
const DEFAULT_IND={bb:true,ma:true,volume:true,rsi:false,macd:false};
const ts=t=>Date.UTC(+t.slice(0,4),+t.slice(4,6)-1,+t.slice(6,8),+(t.slice(8,10)||0),+(t.slice(10,12)||0))/1000;
const two=n=>String(n).padStart(2,'0');
const label=(sec,intraday)=>{const d=new Date(sec*1000);const day=`${d.getUTCFullYear()}.${two(d.getUTCMonth()+1)}.${two(d.getUTCDate())}`;return intraday?`${day} ${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`:day;};
const fmt=v=>v==null||!Number.isFinite(v)?'—':Math.round(v).toLocaleString('ko-KR');
const load=(k,d)=>{try{return {...d,...JSON.parse(localStorage.getItem(k)||'{}')};}catch(_){return {...d};}};
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(_){}};
// 일봉 → 주봉·월봉
function aggregate(bars,unit){
 const out=[];let cur=null,key=null;
 for(const b of bars){
  const d=new Date(ts(b.t)*1000);
  const k=unit==='M'?`${d.getUTCFullYear()}-${d.getUTCMonth()}`:String(Math.floor((d.getTime()/864e5+3)/7));
  if(k!==key){cur={t:b.t,o:b.o,h:b.h,l:b.l,c:b.c,v:b.v};out.push(cur);key=k;}
  else{cur.h=Math.max(cur.h,b.h);cur.l=Math.min(cur.l,b.l);cur.c=b.c;cur.v+=b.v;}
 }
 return out;
}
const sma=(vals,n)=>vals.map((_,i)=>i<n-1?null:vals.slice(i-n+1,i+1).reduce((a,b)=>a+b,0)/n);
function ema(vals,n){const k=2/(n+1);let e=null;return vals.map((v,i)=>{e=e==null?v:v*k+e*(1-k);return i<n-1?null:e;});}
function rsi(closes,n=14){const out=closes.map(()=>null);let g=0,l=0;
 for(let i=1;i<closes.length;i++){const d=closes[i]-closes[i-1],up=Math.max(d,0),dn=Math.max(-d,0);
  if(i<=n){g+=up/n;l+=dn/n;if(i===n)out[i]=l===0?100:100-100/(1+g/l);}
  else{g=(g*(n-1)+up)/n;l=(l*(n-1)+dn)/n;out[i]=l===0?100:100-100/(1+g/l);}}
 return out;}
class TVChart{
 constructor(el,options={}){this.el=el;this.options=options;this.chart=null;this.key='';this.times=new Map();this.lines=[];this.drawn=[];this.intraday=false;
  this.ind=load(IND_KEY,DEFAULT_IND);this.mode=null;this.pending=null;this.args=null;this.trade=[];this.tradeLines=[];
  this.legend=document.createElement('div');this.legend.className='tv-legend';el.appendChild(this.legend);}
 ready(){return !!LW;}
 indicators(){return {...this.ind};}
 setIndicator(name,on){this.ind[name]=!!on;store(IND_KEY,this.ind);this.rebuild();}
 setMode(mode){this.mode=this.mode===mode?null:mode;this.pending=null;this.el.classList.toggle('drawing',!!this.mode);return this.mode;}
 rebuild(){if(this.chart){this.chart.remove();this.chart=null;this.candle=null;this.tradeLines=[];}if(this.args){const key=this.key;this.key='';this.setData(...this.args);this.key=key;}}
 ensure(){
  if(this.chart||!LW)return !!this.chart;
  const c=LW.createChart(this.el,{autoSize:true,
   layout:{background:{type:'solid',color:'#000000'},textColor:'#8a94a0',fontSize:11,fontFamily:"'Partisan Mono','D2Coding',Consolas,'Malgun Gothic',monospace",panes:{separatorColor:'#2b2b2b',separatorHoverColor:'#383838'}},
   grid:{vertLines:{color:'#191919'},horzLines:{color:'#191919'}},
   crosshair:{mode:LW.CrosshairMode.Normal,vertLine:{color:'#5b6573',labelBackgroundColor:'#333333'},horzLine:{color:'#5b6573',labelBackgroundColor:'#333333'}},
   rightPriceScale:{borderColor:'#2b2b2b',scaleMargins:{top:.08,bottom:.08}},
   timeScale:{borderColor:'#2b2b2b',rightOffset:6,barSpacing:7,minBarSpacing:1},
   localization:{locale:'ko-KR',priceFormatter:p=>Math.abs(p)>=1000?Math.round(p).toLocaleString('ko-KR'):String(Math.round(p*100)/100),timeFormatter:t=>label(t,this.intraday)}});
  const line=(color,style=0,width=1,pane=0)=>c.addSeries(LW.LineSeries,{color,lineWidth:width,lineStyle:style,priceLineVisible:false,lastValueVisible:false,crosshairMarkerVisible:false},pane);
  this.upper=line('#c7686c',2);this.lower=line('#5d87bd',2);this.mid=line('#8a95a3');this.ma20=line('#e3b04b');this.ma5=line('#b48cf2');
  this.candle=c.addSeries(LW.CandlestickSeries,{upColor:UP,downColor:DOWN,borderUpColor:UP,borderDownColor:DOWN,wickUpColor:UP,wickDownColor:DOWN,priceLineColor:'#6b7a8c'});
  let pane=1;const heights=[];
  this.volume=this.ind.volume?c.addSeries(LW.HistogramSeries,{priceFormat:{type:'volume'},priceLineVisible:false,lastValueVisible:false},pane++):null;if(this.volume)heights.push(80);
  if(this.ind.rsi){const p=pane++;this.rsi=line('#b48cf2',0,1,p);this.rsi.applyOptions({lastValueVisible:true});this.rsi.createPriceLine({price:70,color:'#5a2128',lineStyle:2,axisLabelVisible:false});this.rsi.createPriceLine({price:30,color:'#1f3a5a',lineStyle:2,axisLabelVisible:false});heights.push(90);}else this.rsi=null;
  if(this.ind.macd){const p=pane++;this.macdHist=c.addSeries(LW.HistogramSeries,{priceLineVisible:false,lastValueVisible:false},p);this.macd=line('#3d8bfd',0,1,p);this.macdSig=line('#f0a83a',0,1,p);heights.push(100);}else this.macd=this.macdSig=this.macdHist=null;
  try{heights.forEach((h,i)=>c.panes()[i+1].setHeight(h));}catch(_){}
  this.markers=LW.createSeriesMarkers(this.candle,[]);
  c.subscribeCrosshairMove(p=>this.showLegend(p.time!=null?this.times.get(p.time):null));
  c.subscribeClick(p=>this.click(p));
  c.subscribeDblClick?.(p=>{if(this.mode==='trend'&&this.pending)this.click(p);});
  this.chart=c;this.lines=[];this.drawn=[];return true;
 }
 click(p){
  if(p.time==null||!p.point)return;
  const i=this.times.get(p.time);
  if(!this.mode){if(i!=null)this.options.select?.(i);return;}
  const price=this.candle.coordinateToPrice(p.point.y);if(price==null)return;
  const all=load(DRAW_KEY,{}),mine=all[this.code]||{h:[],t:[]};
  if(this.mode==='hline'){mine.h.push(Math.round(price));this.mode=null;}
  else if(this.mode==='trend'){
   if(this.intraday){this.options.notify?.('추세선은 일·주·월봉에서 긋습니다.');return;}
   if(!this.pending){this.pending={time:p.time,price};this.options.notify?.('추세선 끝점을 누르세요');return;}
   if(this.pending.time===p.time){return;}
   mine.t.push([this.pending,{time:p.time,price}].sort((a,b)=>a.time-b.time));this.pending=null;this.mode=null;
  }
  all[this.code]=mine;store(DRAW_KEY,all);this.el.classList.remove('drawing');this.options.modeChanged?.(null);this.drawings();
 }
 clearDrawings(){const all=load(DRAW_KEY,{});delete all[this.code];store(DRAW_KEY,all);this.drawings();}
 drawings(){
  if(!this.chart)return;
  for(const d of this.drawn){if(d.series)this.chart.removeSeries(d.series);else this.candle.removePriceLine(d.line);}this.drawn=[];
  const mine=load(DRAW_KEY,{})[this.code];if(!mine)return;
  for(const price of mine.h||[])this.drawn.push({line:this.candle.createPriceLine({price,color:'#e6ebf1',lineWidth:1,lineStyle:0,axisLabelVisible:true,title:''})});
  if(this.intraday)return;
  const first=this.times.size?Math.min(...this.times.keys()):0;
  for(const [a,b] of mine.t||[]){if(b.time<first)continue;const s=this.chart.addSeries(LW.LineSeries,{color:'#e6ebf1',lineWidth:1,priceLineVisible:false,lastValueVisible:false,crosshairMarkerVisible:false});
   // 추세선을 오늘 쪽으로 연장
   const last=Math.max(...this.times.keys()),slope=(b.price-a.price)/(b.time-a.time);
   s.setData([{time:a.time,value:a.price},{time:b.time,value:b.price},...(last>b.time?[{time:last,value:b.price+slope*(last-b.time)}]:[])]);this.drawn.push({series:s});}
 }
 showLegend(i){
  const b=this.bars?.[i??this.bars.length-1];if(!b){this.legend.textContent='';return;}
  const p=this.bars[(i??this.bars.length-1)-1],chg=p?(b.c/p.c-1)*100:null;
  const cls=b.c>=b.o?'up':'down';
  this.legend.innerHTML=`<b>${label(ts(b.t),this.intraday)}</b> 시 <i class="${cls}">${fmt(b.o)}</i> 고 <i class="${cls}">${fmt(b.h)}</i> 저 <i class="${cls}">${fmt(b.l)}</i> 종 <i class="${cls}">${fmt(b.c)}</i>${chg==null?'':` <i class="${chg>=0?'up':'down'}">${chg>=0?'+':''}${chg.toFixed(2)}%</i>`} · 거래량 ${fmt(b.v)}`;
 }
 setData(bars,analysis=[],opts={}){
  const {tf='D',key='',code=''}=opts;this.args=[bars,analysis,opts];
  if(!this.ensure())return;
  this.code=code;
  if(tf==='W'||tf==='M'){bars=aggregate(bars,tf);analysis=[];}
  this.bars=bars;this.intraday=/^\d+$/.test(tf);this.times=new Map();
  const daily=tf==='D',candles=[],vol=[],up=[],lo=[],mid=[],m5=[],m20=[],marks=[];
  const closes=bars.map(b=>b.c),ma5=daily?null:sma(closes,5),ma20=daily?null:sma(closes,20);
  bars.forEach((b,i)=>{const time=ts(b.t);this.times.set(time,i);
   candles.push({time,open:b.o,high:b.h,low:b.l,close:b.c});
   vol.push({time,value:b.v,color:b.c>=b.o?'#f0445266':'#3d8bfd66'});
   const pt=(arr,v)=>arr.push(v==null||!Number.isFinite(v)?{time}:{time,value:v});
   pt(up,daily&&b.ready?b.upper:null);pt(lo,daily&&b.ready?b.lower:null);pt(mid,daily&&b.ready?b.mid:null);pt(m5,daily?b.ma5:ma5[i]);pt(m20,daily?b.ma20:ma20[i]);
   const a=analysis[i];if(a?.signal)marks.push({time,position:'belowBar',shape:'arrowUp',color:'#19c3a0',text:a.recovery?'회복':'돌파'});
   else if(a?.phase==='FAIL'&&analysis[i-1]?.phase!=='FAIL')marks.push({time,position:'aboveBar',shape:'arrowDown',color:'#f0a83a',text:'지지 이탈'});
  });
  this.candle.setData(candles);this.volume?.setData(vol);
  for(const [s,d,on] of [[this.upper,up,this.ind.bb],[this.lower,lo,this.ind.bb],[this.mid,mid,this.ind.bb],[this.ma5,m5,this.ind.ma],[this.ma20,m20,this.ind.ma]]){s.setData(d);s.applyOptions({visible:on});}
  if(this.rsi){const r=rsi(closes);this.rsi.setData(bars.map((b,i)=>r[i]==null?{time:ts(b.t)}:{time:ts(b.t),value:r[i]}));}
  if(this.macd){const f=ema(closes,12),s=ema(closes,26),m=closes.map((_,i)=>f[i]==null||s[i]==null?null:f[i]-s[i]);
   const start=m.findIndex(v=>v!=null),se=start<0?[]:ema(m.slice(start),9);
   const sig=m.map((v,i)=>start<0||i<start?null:se[i-start]);
   this.macd.setData(bars.map((b,i)=>m[i]==null?{time:ts(b.t)}:{time:ts(b.t),value:m[i]}));
   this.macdSig.setData(bars.map((b,i)=>sig[i]==null?{time:ts(b.t)}:{time:ts(b.t),value:sig[i]}));
   this.macdHist.setData(bars.map((b,i)=>m[i]==null||sig[i]==null?{time:ts(b.t)}:{time:ts(b.t),value:m[i]-sig[i],color:m[i]-sig[i]>=0?'#f0445288':'#3d8bfd88'}));}
  // 정밀 신호(숫자 조건) 표시 — 있으면 엔진 단계 표시 대신 씀
  const SG=typeof window!=='undefined'&&window.PartisanSignals;
  if(daily&&SG&&bars.length&&bars[bars.length-1].ma60!==undefined){marks.length=0;for(const x of SG.scan(bars,opts.settings||{})){const r=SG.RULES[x.id];marks.push({time:ts(x.t),position:r.kind==='exit'?'aboveBar':'belowBar',shape:r.kind==='exit'?'arrowDown':'arrowUp',color:r.color,text:r.mark});}}
  this.markers.setMarkers(marks);
  for(const l of this.lines)this.candle.removePriceLine(l);this.lines=[];
  const last=analysis.at(-1);
  if(daily&&last?.support)this.lines.push(this.candle.createPriceLine({price:last.support,color:'#d79b4a',lineWidth:1,lineStyle:2,axisLabelVisible:true,title:'구조 지지'}));
  if(daily&&last?.resistance)this.lines.push(this.candle.createPriceLine({price:last.resistance,color:'#6b7a8c',lineWidth:1,lineStyle:3,axisLabelVisible:true,title:'이전 저항'}));
  this.chart.applyOptions({timeScale:{timeVisible:this.intraday,secondsVisible:false}});
  this.drawings();this.trades();this.showLegend(null);
  if(key!==this.key){this.key=key;this.latest();}
 }
 // 증권사 계좌 연동: 보유 평균가·미체결 주문을 가격선으로 표시 (주문은 주문창에서만)
 setTrades(list){this.trade=Array.isArray(list)?list:[];this.trades();}
 trades(){if(!this.candle)return;for(const l of this.tradeLines){try{this.candle.removePriceLine(l);}catch(_){}}this.tradeLines=[];
  for(const t of this.trade)if(t.price>0)this.tradeLines.push(this.candle.createPriceLine({price:t.price,color:t.color||'#f0a83a',lineWidth:t.width||1,lineStyle:t.style??0,axisLabelVisible:true,title:t.title||''}));}
 latest(){if(!this.chart)return;const n=this.times.size;this.chart.timeScale().setVisibleLogicalRange({from:Math.max(0,n-(this.intraday?120:180)),to:n+5});}
}
TVChart.aggregate=aggregate;
root.TVChart=TVChart;
})(typeof window!=='undefined'?window:globalThis);
