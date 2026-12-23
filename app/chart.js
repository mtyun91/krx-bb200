(function(root){'use strict';
const IN=root.PartisanIndicators;
class FlowChart{
 constructor(canvas,options={}){this.el=canvas;this.ctx=canvas.getContext('2d');this.options=options;this.bars=[];this.analysis=[];this.count=160;this.end=0;this.selected=null;this.zones=true;this.markMode=false;this.drag=null;this.annotations=[];this.cfg=IN.defaults();this.layers=[];this.key='';this.tf='D';
 this.observer=new ResizeObserver(()=>this.schedule());this.observer.observe(canvas.parentElement);
 canvas.addEventListener('wheel',e=>{e.preventDefault();this.zoom(e.deltaY<0?-.15:.15);},{passive:false});
 canvas.addEventListener('pointerdown',e=>{if(!this.bars.length)return;canvas.setPointerCapture(e.pointerId);const i=this.index(e);this.drag={x:e.clientX,end:this.end,a:i,b:i,mark:e.shiftKey||this.markMode,moved:false};});
 canvas.addEventListener('pointermove',e=>{if(this.drag){const d=this.drag;d.moved=d.moved||Math.abs(e.clientX-d.x)>4;if(d.mark)d.b=this.index(e);else this.end=Math.max(Math.min(this.count,this.bars.length),Math.min(this.bars.length,d.end-Math.round((e.clientX-d.x)/this.geom.step)));this.schedule();}else this.options.hover?.(this.index(e),e);});
 canvas.addEventListener('pointerup',e=>{const d=this.drag;this.drag=null;if(!d)return;if(d.mark&&Math.abs(d.b-d.a)>=1)this.options.range?.(Math.min(d.a,d.b),Math.max(d.a,d.b));else if(!d.moved){this.selected=this.index(e);this.options.select?.(this.selected);}this.schedule();});
 canvas.addEventListener('pointerleave',()=>this.options.hover?.(null));canvas.addEventListener('pointercancel',()=>{this.drag=null;this.schedule();});
 canvas.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();this.selected=Math.max(0,Math.min(this.bars.length-1,(this.selected??this.bars.length-1)+(e.key==='ArrowLeft'?-1:1)));if(this.selected>=this.end)this.end=this.selected+1;if(this.selected<this.end-this.count)this.end=Math.min(this.bars.length,this.selected+this.count);this.options.select?.(this.selected);this.schedule();});
 }
 setConfig(cfg){this.cfg=cfg;this.compute();this.schedule();}
 compute(){this.layers=this.bars.length?this.cfg.ind.filter(x=>x.on).map(x=>({x,def:IN.DEFS[x.k],lines:IN.compute(this.bars,x)})):[];}
 // 같은 종목·주기면 보던 위치와 고른 봉을 유지 (실시간 갱신)
 setData(bars,analysis=[],opts={}){const same=!!opts.key&&opts.key===this.key,follow=this.end>=this.bars.length;this.bars=bars;this.analysis=analysis;this.annotations=opts.annotations||[];this.tf=opts.tf||'D';this.minute=this.tf!=='D';this.intraday=IN.isMinute(this.tf);this.key=opts.key||'';
  if(!same){this.end=bars.length;this.selected=null;}else{if(follow)this.end=bars.length;this.end=Math.min(this.end,bars.length);if(this.selected>=bars.length)this.selected=null;}this.compute();this.schedule();}
 focus(from,to){const a=this.bars.findIndex(b=>b.t>=from),b=this.bars.findIndex(b=>b.t>to);if(a<0)return;const end=b<0?this.bars.length:b;this.count=Math.max(50,Math.min(700,end-a+35));this.end=Math.min(this.bars.length,end+12);this.selected=a;this.schedule();this.options.select?.(a);}
 latest(){this.end=this.bars.length;this.selected=null;this.schedule();this.options.select?.(null);}
 zoom(delta){this.count=Math.round(Math.max(35,Math.min(700,this.count*(1+delta))));this.schedule();}
 index(e){if(!this.geom)return 0;const r=this.el.getBoundingClientRect();return Math.max(0,Math.min(this.bars.length-1,Math.floor((e.clientX-r.left-this.geom.left)/this.geom.step)+this.geom.start));}
 schedule(){if(this.frame)return;this.frame=requestAnimationFrame(()=>{this.frame=null;this.draw();});}
 draw(){
 const rect=this.el.getBoundingClientRect(),w=rect.width,h=rect.height;if(!w||!h)return;
 const dpr=devicePixelRatio||1;this.el.width=Math.round(w*dpr);this.el.height=Math.round(h*dpr);const g=this.ctx;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);if(!this.bars.length)return;
 const subs=this.layers.filter(l=>l.def.pane!=='price'),room=Math.min(76,(h-34-23-110)/Math.max(1,subs.length)),{up:UPC,down:DOWNC,grid,log}=this.cfg.style;
 const end=Math.min(this.end||this.bars.length,this.bars.length),start=Math.max(0,end-this.count),visible=this.bars.slice(start,end),left=6,right=w<500?49:62,top=34,bottom=h-23-subs.length*room,plot=w-left-right,step=plot/visible.length;
 const low=Math.min(...visible.map(b=>b.l)),high=Math.max(...visible.map(b=>b.h)),padding=Math.max((high-low)*.11,high*.015),ymin=low-padding,ymax=high+padding;
 const lg=log&&ymin>0?Math.log:v=>v,x=i=>left+(i-start+.5)*step,y=p=>p<=0&&lg!==Math.log?top+(ymax-p)/(ymax-ymin)*(bottom-top):top+(lg(ymax)-lg(Math.max(p,1e-9)))/(lg(ymax)-lg(ymin))*(bottom-top);this.geom={start,end,left,step,x,y,bottom};g.font='10px Partisan Mono, Malgun Gothic';
 const E=root.PartisanEngine;
 if(this.zones&&!this.minute){
  const segs=E.segments(this.analysis,start).filter(s=>s.start<end);
  for(const s of segs){const def=E.PHASES[s.phase],a=Math.max(start,s.start),b=Math.min(end-1,s.end),xx=x(a)-step/2,ww=(b-a+1)*step;g.fillStyle=def.color+'0c';g.fillRect(xx,top,ww,bottom-top);g.fillStyle=def.color+'90';g.fillRect(xx,top-12,ww,3);
   if(ww>85){g.fillStyle=def.color;g.font='9px Partisan Mono, Malgun Gothic';g.fillText(def.name,xx+5,top-17,ww-8);}
  }
 }
 g.font='10px Partisan Mono, Malgun Gothic';g.strokeStyle='#242424';g.lineWidth=1;g.textAlign='left';
 for(let k=0;k<5;k++){const price=ymin+(ymax-ymin)*k/4,yy=y(price);if(grid){g.beginPath();g.moveTo(left,yy);g.lineTo(w-right,yy);g.stroke();}g.fillStyle='#7d8794';g.fillText(Math.round(price).toLocaleString(),w-right+7,yy+3);}
 const path=(l,yOf)=>{g.strokeStyle=l.c;g.lineWidth=l.w;g.setLineDash(l.dash?[5,4]:[]);g.beginPath();let begun=false;for(let i=start;i<end;i++){const v=l.v[i];if(v==null){begun=false;continue;}const yy=yOf(v);if(begun)g.lineTo(x(i),yy);else{g.moveTo(x(i),yy);begun=true;}}g.stroke();g.setLineDash([]);};
 // Clip indicator paths so long-period bands cannot overdraw volume and legends.
 g.save();g.beginPath();g.rect(left,top,plot,bottom-top);g.clip();
 for(const layer of this.layers)if(layer.def.pane==='price')for(const l of layer.lines)path(l,y);
 const candleWidth=Math.max(1,Math.min(8,step*.64));visible.forEach((b,j)=>{g.strokeStyle=g.fillStyle=b.c>=b.o?UPC:DOWNC;const xx=x(start+j);g.beginPath();g.moveTo(xx,y(b.h));g.lineTo(xx,y(b.l));g.stroke();g.fillRect(xx-candleWidth/2,Math.min(y(b.o),y(b.c)),candleWidth,Math.max(1,Math.abs(y(b.o)-y(b.c))));
  if(!this.minute&&this.analysis[start+j]?.signal){g.fillStyle='#19c3a0';g.beginPath();g.moveTo(xx,y(b.l)+6);g.lineTo(xx-4,y(b.l)+13);g.lineTo(xx+4,y(b.l)+13);g.closePath();g.fill();}
 });
 const selected=this.selected??end-1,a=this.analysis[selected];
 if(!this.minute&&selected>=start&&selected<end&&a?.support){g.strokeStyle='#d79b4a';g.setLineDash([3,4]);g.beginPath();g.moveTo(x(Math.max(start,selected-15)),y(a.support));g.lineTo(x(selected),y(a.support));g.stroke();g.setLineDash([]);g.fillStyle='#d79b4a';g.font='9px Partisan Mono, Malgun Gothic';g.fillText('구조 지지',x(Math.max(start,selected-15)),y(a.support)-5);}
 g.restore();
 // Sparse action labels explain the chart without covering every candle.
 if(!this.minute){const signals=[];for(let i=start;i<end;i++)if(this.analysis[i]?.signal)signals.push(i);
  for(const i of signals.slice(-3)){const label=this.analysis[i].buy.kind==='retest'?'매매 기준 · 지지 확인':'매매 기준 · 상단 돌파';g.font='10px Partisan Mono, Malgun Gothic';const width=g.measureText(label).width+16,xx=Math.min(w-right-width,Math.max(left,x(i)-width/2)),yy=Math.max(top+12,y(this.bars[i].h)-38);
   g.fillStyle='#19c3a0';g.fillRect(xx,yy,width,21);g.fillStyle='#0c0c0c';g.fillText(label,xx+8,yy+14);g.strokeStyle='#19c3a0';g.beginPath();g.moveTo(x(i),yy+21);g.lineTo(x(i),y(this.bars[i].h)-4);g.stroke();
  }
 }
 // User ranges are references, never strategy labels.
 for(const note of this.annotations){const a=this.bars.findIndex(b=>b.t>=note.from),b=this.bars.findIndex(b=>b.t>=note.to);if(a<0||b<start||a>=end)continue;const xx=x(Math.max(a,start))-step/2,ww=(Math.min(end-1,b)-Math.max(a,start)+1)*step;g.fillStyle='#9b7be018';g.fillRect(xx,top,ww,bottom-top);g.strokeStyle='#a08bd6';g.setLineDash([3,3]);g.strokeRect(xx,top,ww,bottom-top);g.setLineDash([]);}
 // 아래 칸: 거래량·RSI·MACD 등 켜 둔 순서대로
 const volumeBottom=h-23;subs.forEach((layer,k)=>{const t=bottom+k*room+16,bt=bottom+(k+1)*room-3,vals=[];for(const l of layer.lines)for(let i=start;i<end;i++)if(l.v[i]!=null)vals.push(l.v[i]);
  g.strokeStyle='#262626';g.beginPath();g.moveTo(left,t-13);g.lineTo(w-right,t-13);g.stroke();g.fillStyle='#7d8794';g.font='9px Partisan Mono, Malgun Gothic';g.fillText(IN.label(layer.x),left,t-3);if(!vals.length)return;
  let lo=vals.reduce((a,b)=>Math.min(a,b)),hi=vals.reduce((a,b)=>Math.max(a,b));if(layer.lines.some(l=>l.bar)){lo=Math.min(lo,0);hi=Math.max(hi,0);}if(hi===lo)hi=lo+1;const yy=v=>bt-(v-lo)/(hi-lo)*(bt-t);
  g.save();g.beginPath();g.rect(left,t-1,plot,bt-t+2);g.clip();for(const v of layer.def.guide||[])if(v>lo&&v<hi){g.strokeStyle='#3a3a3a';g.lineWidth=1;g.setLineDash([3,3]);g.beginPath();g.moveTo(left,yy(v));g.lineTo(w-right,yy(v));g.stroke();g.setLineDash([]);}
  for(const l of layer.lines){if(!l.bar){path(l,yy);continue;}for(let i=start;i<end;i++){const v=l.v[i],b=this.bars[i];if(v==null)continue;g.fillStyle=((l.bar==='dir'?b.c>=b.o:v>=0)?UPC:DOWNC)+'80';g.fillRect(x(i)-candleWidth/2,Math.min(yy(v),yy(0)),candleWidth,Math.max(.5,Math.abs(yy(v)-yy(0))));}}g.restore();
  const last=layer.lines.find(l=>!l.bar)?.v[end-1]??layer.lines[0].v[end-1];if(last!=null){g.fillStyle='#aab3be';g.fillText(Math.abs(last)>=1000?(Math.abs(last)>=1e6?(last/1e6).toFixed(1)+'M':Math.round(last).toLocaleString()):last.toFixed(1),w-right+7,Math.max(t+4,Math.min(bt,yy(last)+3)));}});
 // 현재가 선
 {const p=this.bars.at(-1),yy=y(p.c);if(yy>=top&&yy<=bottom){const col=p.c>=p.o?UPC:DOWNC;g.strokeStyle=col;g.setLineDash([2,3]);g.beginPath();g.moveTo(left,yy);g.lineTo(w-right,yy);g.stroke();g.setLineDash([]);g.fillStyle=col;g.fillRect(w-right+2,yy-8,right-2,16);g.fillStyle='#fff';g.font='10px Partisan Mono, Malgun Gothic';g.fillText(Math.round(p.c).toLocaleString(),w-right+7,yy+4);}}
 g.fillStyle='#7d8794';g.font='9px Partisan Mono, Malgun Gothic';for(let j=0;j<visible.length;j+=Math.ceil(visible.length/6)){const t=visible[j].t,txt=this.intraday?t.slice(4,6)+'/'+t.slice(6,8)+' '+t.slice(8,10)+':'+t.slice(10,12):t.slice(2,4)+'.'+t.slice(4,6)+'.'+t.slice(6,8);g.fillText(txt,Math.max(left,x(start+j)-(this.intraday?28:16)),h-5);}
 if(this.selected!=null&&this.selected>=start&&this.selected<end){g.strokeStyle='#6b7a8c';g.setLineDash([3,4]);g.beginPath();g.moveTo(x(this.selected),top);g.lineTo(x(this.selected),volumeBottom);g.stroke();g.setLineDash([]);g.fillStyle='#e6ebf1';g.beginPath();g.arc(x(this.selected),y(this.bars[this.selected].c),3,0,Math.PI*2);g.fill();}
 if(this.drag?.mark){const a=Math.min(this.drag.a,this.drag.b),b=Math.max(this.drag.a,this.drag.b);g.fillStyle='#19c3a025';g.fillRect(x(a)-step/2,top,(b-a+1)*step,bottom-top);}
 }
}
root.FlowChart=FlowChart;
})(globalThis);
