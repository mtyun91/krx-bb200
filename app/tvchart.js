(function(root){'use strict';
// TradingView Lightweight Charts 로 그리는 차트. 시세·지표·신호는 우리 엔진(app/engine.js) 계산을 그대로 씀.
// 상승 빨강 · 하락 파랑. 시간은 한국 시각을 그대로 축에 표시하려고 UTC 로 취급함.
const LW=root.LightweightCharts;
const UP='#f04452',DOWN='#3d8bfd';
const ts=t=>Date.UTC(+t.slice(0,4),+t.slice(4,6)-1,+t.slice(6,8),+(t.slice(8,10)||0),+(t.slice(10,12)||0))/1000;
const two=n=>String(n).padStart(2,'0');
const label=(sec,minute)=>{const d=new Date(sec*1000);const day=`${d.getUTCFullYear()}.${two(d.getUTCMonth()+1)}.${two(d.getUTCDate())}`;return minute?`${day} ${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`:day;};
class TVChart{
 constructor(el,options={}){this.el=el;this.options=options;this.chart=null;this.key='';this.times=new Map();this.lines=[];this.minute=false;}
 ready(){return !!LW;}
 ensure(){
  if(this.chart||!LW)return !!this.chart;
  const c=LW.createChart(this.el,{autoSize:true,
   layout:{background:{type:'solid',color:'#0b0e12'},textColor:'#8a94a0',fontSize:11,fontFamily:"-apple-system,BlinkMacSystemFont,'Segoe UI','Malgun Gothic',sans-serif",panes:{separatorColor:'#252c36'}},
   grid:{vertLines:{color:'#151a21'},horzLines:{color:'#151a21'}},
   crosshair:{mode:LW.CrosshairMode.Normal,vertLine:{color:'#5b6573',labelBackgroundColor:'#2b3440'},horzLine:{color:'#5b6573',labelBackgroundColor:'#2b3440'}},
   rightPriceScale:{borderColor:'#252c36',scaleMargins:{top:.08,bottom:.08}},
   timeScale:{borderColor:'#252c36',rightOffset:6,barSpacing:7,minBarSpacing:1},
   localization:{locale:'ko-KR',priceFormatter:p=>Math.round(p).toLocaleString('ko-KR'),timeFormatter:t=>label(t,this.minute)}});
  const line=(color,style=0,width=1)=>c.addSeries(LW.LineSeries,{color,lineWidth:width,lineStyle:style,priceLineVisible:false,lastValueVisible:false,crosshairMarkerVisible:false});
  this.upper=line('#c7686c',2);this.lower=line('#5d87bd',2);this.mid=line('#8a95a3');this.ma20=line('#e3b04b');this.ma5=line('#b48cf2');
  this.candle=c.addSeries(LW.CandlestickSeries,{upColor:UP,downColor:DOWN,borderUpColor:UP,borderDownColor:DOWN,wickUpColor:UP,wickDownColor:DOWN,priceLineColor:'#6b7a8c'});
  this.volume=c.addSeries(LW.HistogramSeries,{priceFormat:{type:'volume'},priceLineVisible:false,lastValueVisible:false},1);
  try{c.panes()[1].setHeight(90);}catch(_){}
  this.markers=LW.createSeriesMarkers(this.candle,[]);
  c.subscribeCrosshairMove(p=>{const i=p.time!=null?this.times.get(p.time):null;this.options.hover?.(i??null);});
  c.subscribeClick(p=>{const i=p.time!=null?this.times.get(p.time):null;if(i!=null)this.options.select?.(i);});
  this.chart=c;return true;
 }
 setData(bars,analysis=[],{minute=false,key=''}={}){
  if(!this.ensure())return;
  this.minute=minute;this.times=new Map();
  const candles=[],vol=[],up=[],lo=[],mid=[],m5=[],m20=[],marks=[];
  bars.forEach((b,i)=>{const time=ts(b.t);this.times.set(time,i);
   candles.push({time,open:b.o,high:b.h,low:b.l,close:b.c});
   vol.push({time,value:b.v,color:b.c>=b.o?'#f0445266':'#3d8bfd66'});
   const pt=(arr,v)=>arr.push(v==null||!Number.isFinite(v)?{time}:{time,value:v});
   pt(up,b.ready?b.upper:null);pt(lo,b.ready?b.lower:null);pt(mid,b.ready?b.mid:null);pt(m5,b.ma5);pt(m20,b.ma20);
   const a=analysis[i];if(a?.signal)marks.push({time,position:'belowBar',shape:'arrowUp',color:'#19c3a0',text:a.recovery?'회복':'돌파'});
   else if(a?.phase==='FAIL'&&analysis[i-1]?.phase!=='FAIL')marks.push({time,position:'aboveBar',shape:'arrowDown',color:'#f0a83a',text:'지지 이탈'});
  });
  this.candle.setData(candles);this.volume.setData(vol);
  for(const [s,d] of [[this.upper,up],[this.lower,lo],[this.mid,mid],[this.ma5,m5],[this.ma20,m20]]){s.setData(d);s.applyOptions({visible:!minute||s===this.ma5||s===this.ma20});}
  this.markers.setMarkers(marks);
  for(const l of this.lines)this.candle.removePriceLine(l);this.lines=[];
  const last=analysis.at(-1);
  if(!minute&&last?.support)this.lines.push(this.candle.createPriceLine({price:last.support,color:'#d79b4a',lineWidth:1,lineStyle:2,axisLabelVisible:true,title:'구조 지지'}));
  if(!minute&&last?.resistance)this.lines.push(this.candle.createPriceLine({price:last.resistance,color:'#6b7a8c',lineWidth:1,lineStyle:3,axisLabelVisible:true,title:'이전 저항'}));
  this.chart.applyOptions({timeScale:{timeVisible:minute,secondsVisible:false}});
  if(key!==this.key){this.key=key;this.latest();}
 }
 latest(){if(!this.chart)return;const n=this.times.size;this.chart.timeScale().setVisibleLogicalRange({from:Math.max(0,n-(this.minute?120:180)),to:n+5});}
}
root.TVChart=TVChart;
})(typeof window!=='undefined'?window:globalThis);
