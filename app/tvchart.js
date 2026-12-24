(function(root){'use strict';
// TradingView Lightweight Charts 로 그리는 기본 차트. 시세·지표·신호는 우리 엔진(app/engine.js) 계산을 그대로 씀.
// 봉은 app.js 가 주기에 맞게 묶어서 넘기고, 보조지표는 app/indicators.js 설정을 파르티잔 차트와 같이 씀. 그리기(수평선·추세선)는 여기서 처리함.
// 상승 빨강 · 하락 파랑. 시간은 한국 시각을 그대로 축에 표시하려고 UTC 로 취급함.
const LW=root.LightweightCharts;
const DRAW_KEY='partisan.v2.drawings',IN=root.PartisanIndicators;
const ts=t=>Date.UTC(+t.slice(0,4),+t.slice(4,6)-1,+t.slice(6,8),+(t.slice(8,10)||0),+(t.slice(10,12)||0),+(t.slice(12,14)||0))/1000;
const two=n=>String(n).padStart(2,'0');
const label=(sec,intraday)=>{const d=new Date(sec*1000);const day=`${d.getUTCFullYear()}.${two(d.getUTCMonth()+1)}.${two(d.getUTCDate())}`;return intraday?`${day} ${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`:day;};
const fmt=v=>v==null||!Number.isFinite(v)?'—':Math.round(v).toLocaleString('ko-KR');
const load=(k,d)=>{try{return {...d,...JSON.parse(localStorage.getItem(k)||'{}')};}catch(_){return {...d};}};
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(_){}};
class TVChart{
 constructor(el,options={}){this.el=el;this.options=options;this.chart=null;this.key='';this.times=new Map();this.lines=[];this.drawn=[];this.intraday=false;
  this.cfg=IN.defaults();this.mode=null;this.pending=null;this.args=null;this.trade=[];this.tradeLines=[];
  this.legend=document.createElement('div');this.legend.className='tv-legend';el.appendChild(this.legend);this.card=document.createElement('div');this.card.className='bar-card';this.card.hidden=true;el.appendChild(this.card);}
 ready(){return !!LW;}
 // 지표·모양 설정이 바뀌면 보던 위치를 유지한 채 다시 그림
 setConfig(cfg){this.cfg=cfg;this.rebuild();}
 setMode(mode){this.mode=this.mode===mode?null:mode;this.pending=null;this.el.classList.toggle('drawing',!!this.mode);return this.mode;}
 rebuild(){const view=this.chart?.timeScale().getVisibleLogicalRange();if(this.chart){this.chart.remove();this.chart=null;this.candle=null;this.tradeLines=[];}
  if(this.args){this.setData(...this.args);if(view&&this.chart)this.chart.timeScale().setVisibleLogicalRange(view);else this.latest();}}
 ensure(){
  if(this.chart||!LW)return !!this.chart;
  const c=LW.createChart(this.el,{autoSize:true,
   layout:{background:{type:'solid',color:'#000000'},textColor:'#8a94a0',fontSize:11,fontFamily:"'Noto Sans KR','Malgun Gothic',sans-serif",panes:{separatorColor:'#2b2b2b',separatorHoverColor:'#383838'}},
   grid:{vertLines:{color:'#191919',visible:this.cfg.style.grid},horzLines:{color:'#191919',visible:this.cfg.style.grid}},
   crosshair:{mode:LW.CrosshairMode.Normal,vertLine:{color:'#c3ccd6',width:1,style:3,labelBackgroundColor:'#4a4a4a'},horzLine:{color:'#c3ccd6',width:1,style:3,labelBackgroundColor:'#4a4a4a'}},
   rightPriceScale:{borderColor:'#2b2b2b',mode:this.cfg.style.log?LW.PriceScaleMode.Logarithmic:LW.PriceScaleMode.Normal,scaleMargins:{top:.08,bottom:.08}},
   timeScale:{borderColor:'#2b2b2b',rightOffset:6,barSpacing:7,minBarSpacing:1},
   localization:{locale:'ko-KR',priceFormatter:p=>Math.abs(p)>=1000?Math.round(p).toLocaleString('ko-KR'):String(Math.round(p*100)/100),timeFormatter:t=>label(t,this.intraday)}});
  const {up,down}=this.cfg.style,quiet={priceLineVisible:false,lastValueVisible:false};
  this.candle=c.addSeries(LW.CandlestickSeries,{upColor:up,downColor:down,borderUpColor:up,borderDownColor:down,wickUpColor:up,wickDownColor:down,priceLineColor:'#6b7a8c'});
  // 켜 둔 지표마다 선 묶음을 만듦 — 가격 위(pane 0) 또는 아래 칸
  // 멀리 있는 선이 봉을 납작하게 누르지 않게, 보이는 봉 높이의 0.35배까지만 눈금에 넣음
  const near=ask=>{const r=ask(),v=this.span(),p=r?.priceRange;if(!p||!v)return r;const m=Math.max(v[1]-v[0],v[1]*.01)*.35,a=Math.max(p.minValue,v[0]-m),z=Math.min(p.maxValue,v[1]+m);return a<z?{...r,priceRange:{minValue:a,maxValue:z}}:null;};
  let pane=1;const heights=[];this.layers=[];
  for(const x of this.cfg.ind.filter(x=>x.on)){const d=IN.DEFS[x.k],at=d.pane==='price'?0:pane++;if(at)heights.push(d.pane==='volume'?80:90);
   const series=IN.compute([],x).map(l=>l.bar?c.addSeries(LW.HistogramSeries,{...quiet,...(x.k==='volume'?{priceFormat:{type:'volume'}}:{})},at)
    :c.addSeries(LW.LineSeries,{color:l.c,lineWidth:l.w,lineStyle:l.dash?2:0,...quiet,crosshairMarkerVisible:false,...(at?{}:{autoscaleInfoProvider:near}),...(x.k==='obv'?{priceFormat:{type:'volume'}}:{})},at));
   for(const g of d.guide||[])series.at(-1).createPriceLine({price:g,color:'#4a4a4a',lineStyle:2,axisLabelVisible:false});
   this.layers.push({x,series});}
  try{heights.forEach((h,i)=>c.panes()[i+1].setHeight(h));}catch(_){}
  this.markers=LW.createSeriesMarkers(this.candle,[],{zOrder:'top'});
  c.subscribeCrosshairMove(p=>{this.hover=p.time!=null?this.times.get(p.time):null;this.showLegend(this.hover);this.showCard(p);});
  c.subscribeClick(p=>this.click(p));
  // 지표 선을 두 번 누르면 그 지표 설정이 열림
  c.subscribeDblClick?.(p=>{const hit=p.hoveredSeries&&this.layers.find(l=>l.series.includes(p.hoveredSeries));if(hit)this.options.edit?.(hit.x.id);});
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
   if(!this.pending){this.pending={time:p.time,price};this.options.notify?.('추세선 끝점을 누르세요');return;}
   if(this.pending.time===p.time){return;}
   (mine[this.intraday?'m':'t']||=[]).push([this.pending,{time:p.time,price}].sort((a,b)=>a.time-b.time));this.pending=null;this.mode=null;
  }
  all[this.code]=mine;store(DRAW_KEY,all);this.el.classList.remove('drawing');this.options.modeChanged?.(null);this.drawings();
 }
 drawingList(){const mine=load(DRAW_KEY,{})[this.code]||{};return ['h','t','m'].flatMap(k=>(mine[k]||[]).map((d,i)=>({k,i,text:k==='h'?`수평선 ${fmt(d)}`:`추세선 ${label(d[0].time,k==='m')} → ${label(d[1].time,k==='m')}`})));}
 removeDrawing(k,i){const all=load(DRAW_KEY,{});all[this.code]?.[k]?.splice(i,1);store(DRAW_KEY,all);this.drawings();}
 priceLines(code){return [...(load(DRAW_KEY,{})[code]?.h||[])];}
 setPriceLines(code,list){const all=load(DRAW_KEY,{}),mine=all[code]||{h:[],t:[]};mine.h=[...new Set(list)].slice(-30);all[code]=mine;store(DRAW_KEY,all);if(this.code===code&&this.chart)this.drawings();}
 // hide: 보유 평균가·미체결 선을 빼고 찍음
 shot(hide){if(!this.chart)return null;const keep=this.trade;if(hide){this.trade=[];this.trades();}try{return this.chart.takeScreenshot();}finally{if(hide){this.trade=keep;this.trades();}}}
 clearDrawings(){const all=load(DRAW_KEY,{});delete all[this.code];store(DRAW_KEY,all);this.drawings();}
 drawings(){
  if(!this.chart)return;
  for(const d of this.drawn){if(d.series)this.chart.removeSeries(d.series);else this.candle.removePriceLine(d.line);}this.drawn=[];
  const mine=load(DRAW_KEY,{})[this.code];if(!mine)return;
  for(const price of mine.h||[])this.drawn.push({line:this.candle.createPriceLine({price,color:'#e6ebf1',lineWidth:1,lineStyle:0,axisLabelVisible:true,title:''})});
  const times=[...this.times.keys()];if(!times.length)return;
  // 다른 주기에서 그은 점은 그 시각이 들어 있는 봉에 맞춤
  const snap=t=>{let lo=0,hi=times.length-1;if(t<times[0])return null;while(lo<hi){const m=(lo+hi+1)>>1;if(times[m]<=t)lo=m;else hi=m-1;}return times[lo];};
  for(const [a,b] of mine[this.intraday?'m':'t']||[]){const x=snap(a.time),y=snap(b.time);if(x==null||y==null||x===y)continue;const s=this.chart.addSeries(LW.LineSeries,{color:'#e6ebf1',lineWidth:1,priceLineVisible:false,lastValueVisible:false,crosshairMarkerVisible:false});
   // 추세선을 최근 봉까지 연장 (봉 간격 기준이라 휴장일이 있어도 곧게 이어짐)
   const i=this.times.get(x),j=this.times.get(y),n=times.length-1,slope=(b.price-a.price)/(j-i);
   s.setData([{time:x,value:a.price},{time:y,value:b.price},...(n>j?[{time:times[n],value:b.price+slope*(n-j)}]:[])]);this.drawn.push({series:s});}
 }
 // 십자선이 가리키는 봉의 정보. 봉이 없는 자리에서는 숨김
 showCard(p){const F=root.PartisanFlow,i=this.hover,b=this.bars;if(i==null||!p?.point||this.mode){this.card.hidden=true;return;}const html=F.card({bars:b,i,marks:this.flow?.marks,label:label(ts(b[i].t),this.intraday),price:this.candle.coordinateToPrice(p.point.y)||0,close:b.at(-1).c});if(this.card.dataset.html!==html){this.card.innerHTML=html;this.card.dataset.html=html;}F.place(this.card,p.point.x,p.point.y,this.el.clientWidth,this.el.clientHeight);}
 // 오른쪽 현재가 이름표 옆에 전일 종가와 견준 등락률
 rate(){const c=this.bars?.at(-1)?.c,p=this.args?.[2].prev,v=c>0&&p>0?(c/p-1)*100:null,t=v==null?'':`${v>0?'+':''}${v.toFixed(2)}%`,{up,down}=this.cfg.style,k=t+(v>=0);if(this.candle&&this.rated!==k){this.rated=k;this.candle.applyOptions({title:t,priceLineColor:v==null?'#6b7a8c':v>=0?up:down});}}
 showLegend(i){
  const b=this.bars?.[i??this.bars.length-1];if(!b){this.legend.textContent='';return;}
  const p=this.bars[(i??this.bars.length-1)-1],chg=p?(b.c/p.c-1)*100:null;
  const cls=b.c>=b.o?'up':'down';
  this.legend.innerHTML=`<b>${label(ts(b.t),this.intraday)}</b> 시 <i class="${cls}">${fmt(b.o)}</i> 고 <i class="${cls}">${fmt(b.h)}</i> 저 <i class="${cls}">${fmt(b.l)}</i> 종 <i class="${cls}">${fmt(b.c)}</i>${chg==null?'':` <i class="${chg>=0?'up':'down'}">${chg>=0?'+':''}${chg.toFixed(2)}%</i>`} · 거래량 ${fmt(b.v)}${this.flow?.now?`<span>${this.flow.now}</span>`:''}`;
 }
 point(l,b,i){const v=l.v[i],time=ts(b.t),{up,down}=this.cfg.style;if(v==null||!Number.isFinite(v))return {time};
  return l.bar?{time,value:v,color:(l.bar==='dir'?b.c>=b.o:v>=0)?up+'77':down+'77'}:{time,value:v};}
 setData(bars,analysis=[],opts={}){
  const {tf='D',key='',code=''}=opts;this.args=[bars,analysis,opts];
  if(!this.ensure())return;
  this.code=code;this.bars=bars;this.tf=tf;this.intraday=/^T?\d+$/.test(tf);this.times=new Map(bars.map((b,i)=>[ts(b.t),i]));this.hover=null;
  this.candle.setData(bars.map(b=>({time:ts(b.t),open:b.o,high:b.h,low:b.l,close:b.c})));
  for(const {x,series} of this.layers)IN.compute(bars,x).forEach((l,k)=>series[k].setData(bars.map((b,i)=>this.point(l,b,i))));
  this.chart.applyOptions({timeScale:{timeVisible:this.intraday,secondsVisible:false}});
  this.signs();this.drawings();this.trades();this.rated=null;this.rate();this.card.hidden=true;this.showLegend(null);
  if(key!==this.key){this.key=key;this.latest();}
 }
 // 실시간 체결: 마지막 봉(새 봉이면 하나 추가)과 그 지표값만 갱신 — 확대·이동 상태는 그대로
 tick(bars,analysis,opts){
  const n=bars.length,old=this.bars?.length||0,prev=this.lastT;
  if(!this.chart||opts.key!==this.key||!n||n<old||n>old+1&&this.bars!==bars||(prev&&prev!==bars[n-1].t&&prev!==bars[n-2]?.t)){this.setData(bars,analysis,opts);this.lastT=bars.at(-1)?.t;return;}
  this.args=[bars,analysis,opts];this.bars=bars;const b=bars[n-1];this.lastT=b.t;this.times.set(ts(b.t),n-1);
  this.candle.update({time:ts(b.t),open:b.o,high:b.h,low:b.l,close:b.c});
  for(const {x,series} of this.layers)IN.compute(bars,x).forEach((l,k)=>l.late?series[k].setData(bars.map((q,i)=>this.point(l,q,i))):series[k].update(this.point(l,b,n-1)));
  if(Date.now()-(this.signAt||0)>10000)this.signs();this.rate();
  if(this.hover==null)this.showLegend(null);
 }
 signs(){const [bars,analysis,opts]=this.args,marks=[],daily=opts.tf==='D';this.signAt=Date.now();this.lastT=bars.at(-1)?.t;
  if(daily&&this.cfg.style.marks){
   const F=root.PartisanFlow,q=this.flow=F.join(F.read(bars,analysis,opts.settings||{}),bars,opts.cases);for(const m of q.marks){const s=F.KIND[m.k][2],color=m.col||F.KIND[m.k][1];marks.push({time:ts(m.t),position:s==='down'?'aboveBar':'belowBar',shape:s==='down'?'arrowDown':s==='dot'?'circle':'arrowUp',color,text:m.text,...(m.k==='buy'?{size:2}:{})});}
  }else this.flow=null;
  this.markers.setMarkers(marks.sort((a,b)=>a.time<b.time?-1:a.time>b.time?1:0));
  for(const l of this.lines)this.candle.removePriceLine(l);this.lines=[];
  const last=analysis.at(-1);if(!daily||!this.cfg.style.marks)return;
  if(last?.support)this.lines.push(this.candle.createPriceLine({price:last.support,color:'#d79b4a',lineWidth:1,lineStyle:2,axisLabelVisible:true,title:'구조 지지'}));
  if(last?.resistance)this.lines.push(this.candle.createPriceLine({price:last.resistance,color:'#6b7a8c',lineWidth:1,lineStyle:3,axisLabelVisible:true,title:'이전 저항'}));
 }
 // 증권사 계좌 연동: 보유 평균가·미체결 주문을 가격선으로 표시 (주문은 주문창에서만)
 setTrades(list){this.trade=Array.isArray(list)?list:[];this.trades();}
 trades(){if(!this.candle)return;for(const l of this.tradeLines){try{this.candle.removePriceLine(l);}catch(_){}}this.tradeLines=[];
  for(const t of this.trade)if(t.price>0)this.tradeLines.push(this.candle.createPriceLine({price:t.price,color:t.color||'#f0a83a',lineWidth:t.width||1,lineStyle:t.style??0,axisLabelVisible:true,title:t.title||''}));}
 span(){const r=this.chart?.timeScale().getVisibleLogicalRange(),B=this.bars;if(!r||!B?.length)return null;let lo=Infinity,hi=0;for(let i=Math.max(0,Math.floor(r.from));i<=Math.min(B.length-1,Math.ceil(r.to));i++){const b=B[i];lo=Math.min(lo,b.l>0?b.l:b.c||Infinity);hi=Math.max(hi,b.h,b.c);}return hi>0&&lo<Infinity?[lo,hi]:null;}
 latest(){if(!this.chart)return;const n=this.times.size;this.chart.timeScale().setVisibleLogicalRange({from:Math.max(0,n-(this.intraday?120:180)),to:n+5});}
}
root.TVChart=TVChart;
})(typeof window!=='undefined'?window:globalThis);
