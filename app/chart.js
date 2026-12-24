(function(root){'use strict';
const IN=root.PartisanIndicators;
class FlowChart{
 constructor(canvas,options={}){this.el=canvas;this.ctx=canvas.getContext('2d');this.options=options;this.bars=[];this.analysis=[];this.count=globalThis.innerWidth<700?90:160;this.end=0;this.selected=null;this.zones=true;this.markMode=false;this.drag=null;this.annotations=[];this.cfg=IN.defaults();this.layers=[];this.key='';this.tf='D';
 this.observer=new ResizeObserver(()=>this.schedule());this.observer.observe(canvas.parentElement);
 // 좌우로 밀거나 Shift를 누른 채 굴리면 옆으로, 위아래로 굴리면 확대·축소
 canvas.addEventListener('wheel',e=>{e.preventDefault();const side=e.shiftKey?e.deltaX||e.deltaY:Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:0;if(side){this.slip=(this.slip||0)+side*(e.deltaMode?16:1)/(this.geom?.step||8);const n=Math.trunc(this.slip);if(n){this.slip-=n;this.end=Math.max(Math.min(this.count,this.bars.length),Math.min(this.bars.length,this.end+n));this.schedule();}}else if(e.deltaY)this.zoom(e.deltaY<0?-.15:.15);},{passive:false});
 canvas.addEventListener('pointerdown',e=>{if(!this.bars.length)return;canvas.setPointerCapture(e.pointerId);if(this.geom&&e.clientX-canvas.getBoundingClientRect().left>this.geom.right){this.axis={y:e.clientY,tall:this.tall||1};return;}const i=this.index(e);this.drag={x:e.clientX,end:this.end,a:i,b:i,mark:e.shiftKey||this.markMode,moved:false};});
 canvas.addEventListener('pointermove',e=>{if(this.axis){this.tall=Math.max(.3,Math.min(8,this.axis.tall*Math.exp((this.axis.y-e.clientY)/160)));this.schedule();}else if(this.drag){const d=this.drag;d.moved=d.moved||Math.abs(e.clientX-d.x)>4;if(d.mark)d.b=this.index(e);else this.end=Math.max(Math.min(this.count,this.bars.length),Math.min(this.bars.length,d.end-Math.round((e.clientX-d.x)/this.geom.step)));this.schedule();}else {const r=canvas.getBoundingClientRect();this.at={x:e.clientX-r.left,y:e.clientY-r.top};this.options.hover?.(this.inside()?this.index(e):null,this.at);this.schedule();}});
 canvas.addEventListener('dblclick',e=>{if(this.geom&&e.clientX-canvas.getBoundingClientRect().left>this.geom.right){this.tall=1;this.schedule();}});
 canvas.addEventListener('pointerup',e=>{this.axis=null;const d=this.drag;this.drag=null;if(!d)return;if(d.mark&&Math.abs(d.b-d.a)>=1)this.options.range?.(Math.min(d.a,d.b),Math.max(d.a,d.b));else if(!d.moved){this.selected=this.index(e);this.options.select?.(this.selected);}this.schedule();});
 canvas.addEventListener('pointerleave',()=>{this.at=null;this.options.hover?.(null);this.schedule();});canvas.addEventListener('pointercancel',()=>{this.axis=null;this.drag=null;this.schedule();});
 canvas.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();this.selected=Math.max(0,Math.min(this.bars.length-1,(this.selected??this.bars.length-1)+(e.key==='ArrowLeft'?-1:1)));if(this.selected>=this.end)this.end=this.selected+1;if(this.selected<this.end-this.count)this.end=Math.min(this.bars.length,this.selected+this.count);this.options.select?.(this.selected);this.schedule();});
 }
 setConfig(cfg){this.cfg=cfg;this.power=cfg.style.power&&this.bars.length?root.PartisanPower.read(this.bars):null;this.compute();this.schedule();}
 compute(){const P=root.PartisanPower,on=this.power&&this.tf==='D';this.guard=on?P.guard(this.bars,this.power):null;this.hot=on?P.past(this.bars,this.power):null;this.sky=on?P.cloud(this.bars):null;this.layers=this.bars.length?this.cfg.ind.filter(x=>x.on).map(x=>({x,def:IN.DEFS[x.k],lines:IN.compute(this.bars,x)})):[];}
 // 같은 종목·주기면 보던 위치와 고른 봉을 유지 (실시간 갱신)
 setData(bars,analysis=[],opts={}){const same=!!opts.key&&opts.key===this.key,follow=this.end>=this.bars.length;this.bars=bars;this.analysis=analysis;this.annotations=opts.annotations||[];this.wait=opts.wait||'';this.tf=opts.tf||'D';this.prev=opts.prev;this.rule=opts.settings?.rule;this.flow=this.tf==='D'&&this.cfg.style.marks&&bars.length?root.PartisanFlow.join(root.PartisanFlow.read(bars,analysis,opts.settings||{}),bars,opts.cases):null;this.power=this.cfg.style.power&&bars.length?root.PartisanPower.read(bars):null;this.minute=this.tf!=='D';this.intraday=IN.isMinute(this.tf)||IN.isTick(this.tf);this.key=opts.key||'';
  if(!same){this.tall=1;this.end=bars.length;this.selected=null;}else{if(follow)this.end=bars.length;this.end=Math.min(this.end,bars.length);if(this.selected>=bars.length)this.selected=null;}this.compute();this.schedule();}
 focus(from,to){const a=this.bars.findIndex(b=>b.t>=from),b=this.bars.findIndex(b=>b.t>to);if(a<0)return;const end=b<0?this.bars.length:b;this.count=Math.max(50,Math.min(700,end-a+35));this.end=Math.min(this.bars.length,end+12);this.selected=a;this.schedule();this.options.select?.(a);}
 latest(){this.end=this.bars.length;this.selected=null;this.schedule();this.options.select?.(null);}
 zoom(delta){this.count=Math.round(Math.max(35,Math.min(700,this.count*(1+delta))));this.schedule();}
 // 보이는 봉의 값 범위. 거래가 없어 고가·저가가 빈 날은 종가로 봄
 reach(start,end){let lo=Infinity,hi=0;for(let i=start;i<end;i++){const b=this.bars[i];lo=Math.min(lo,b.l>0?b.l:b.c||Infinity);hi=Math.max(hi,b.h,b.c);}return [lo,hi];}
 // 선이나 목표가 멀리 있으면 봉이 눌리지 않게 봉 높이의 0.35배까지만 넓힘
 widen(lo,hi,v){const m=Math.max(hi-lo,hi*.01)*.35;return v>hi?[lo,Math.min(v,hi+m)]:v<lo?[Math.max(v,lo-m),hi]:[lo,hi];}
 // 가격 칸을 위아래로 끌면 세로로 늘이거나 줄임
 stretch(a,z){const k=this.tall||1,m=(a+z)/2,h=(z-a)/2/k;return k===1?[a,z]:[Math.max(m-h,z>0?z*1e-4:m-h),m+h];}
 index(e){if(!this.geom)return 0;const r=this.el.getBoundingClientRect();return this.geom.at(e.clientX-r.left);}
 inside(){const g=this.geom,a=this.at;return !!(g&&a&&a.x>=g.left&&a.x<=g.right&&a.y>=g.top&&a.y<=g.floor);}
 // 커서 높이의 가격. 가격 칸 밖이면 0
 priceAt(){const g=this.geom,a=this.at;return this.inside()&&a.y<=g.bottom?g.priceOf(a.y):0;}
 schedule(){if(this.frame)return;this.frame=requestAnimationFrame(()=>{this.frame=null;this.draw();});}
 draw(){
 const rect=this.el.getBoundingClientRect(),w=rect.width,h=rect.height;if(!w||!h)return;
 const dpr=devicePixelRatio||1;this.el.width=Math.round(w*dpr);this.el.height=Math.round(h*dpr);const g=this.ctx;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);if(!this.bars.length){if(this.wait){g.fillStyle='#9aa4ae';g.font='14px Noto Sans KR, Malgun Gothic, sans-serif';g.textAlign='center';g.fillText(this.wait,w/2,h/2);g.textAlign='left';}return;}
 this.el.dataset.end=this.end;
 if(this.cfg.style.core&&root.PartisanCoreChart?.prepare(this)){root.PartisanCoreChart.draw(this);return;}
 const subs=this.layers.filter(l=>l.def.pane!=='price'),room=Math.min(76,(h-34-23-110)/Math.max(1,subs.length)),{up:UPC,down:DOWNC,grid,log}=this.cfg.style;
 const end=Math.min(this.end||this.bars.length,this.bars.length),start=Math.max(0,end-this.count),visible=this.bars.slice(start,end),left=6,right=w<500?49:62,top=34,bottom=h-23-subs.length*room,plot=w-left-right,step=plot/visible.length;
 const [low,high]=this.reach(start,end),padding=Math.max((high-low)*.07,high*(this.intraday?.0005:.004)),[ymin,ymax]=this.stretch(low-padding,high+padding);
 const Q=this.power,P=root.PartisanPower,edge=P.edges(visible.map((_,j)=>Q?Q[start+j].wide:1),left,plot),L=i=>edge[Math.max(0,Math.min(visible.length,i-start))],wide=i=>L(i+1)-L(i),x=i=>(L(i)+L(i+1))/2,at=px=>{let a=0,b=visible.length-1;while(a<b){const m=(a+b+1)>>1;if(edge[m]<=px)a=m;else b=m-1;}return Math.max(start,Math.min(end-1,start+a));};
 const lg=log&&ymin>0?Math.log:v=>v,y=p=>p<=0&&lg!==Math.log?top+(ymax-p)/(ymax-ymin)*(bottom-top):top+(lg(ymax)-lg(Math.max(p,1e-9)))/(lg(ymax)-lg(ymin))*(bottom-top);this.geom={start,end,left,step,x,at,y,bottom,top,right:w-right,floor:h-23,priceOf:v=>{const k=(v-top)/(bottom-top);return lg===Math.log?Math.exp(Math.log(ymax)-k*(Math.log(ymax)-Math.log(ymin))):ymax-k*(ymax-ymin);}};g.font='10px Noto Sans KR, Malgun Gothic, sans-serif';
 const E=root.PartisanEngine;
 if(this.zones&&!this.minute){
  const segs=E.segments(this.analysis,start).filter(s=>s.start<end);
  for(const s of segs){const def=E.PHASES[s.phase],a=Math.max(start,s.start),b=Math.min(end-1,s.end),xx=L(a),ww=L(b+1)-xx;g.fillStyle=def.color+(Q?'06':'0c');g.fillRect(xx,top,ww,bottom-top);g.fillStyle=def.color+'90';g.fillRect(xx,top-12,ww,3);
   if(ww>85){g.fillStyle=def.color;g.font='9px Noto Sans KR, Malgun Gothic, sans-serif';g.fillText(def.name,xx+5,top-17,ww-8);}
  }
 }
 g.font='10px Noto Sans KR, Malgun Gothic, sans-serif';g.strokeStyle='#242424';g.lineWidth=1;g.textAlign='left';
 for(let k=0;k<5;k++){const price=ymin+(ymax-ymin)*k/4,yy=y(price);if(grid){g.beginPath();g.moveTo(left,yy);g.lineTo(w-right,yy);g.stroke();}g.fillStyle='#7d8794';g.fillText(Math.round(price).toLocaleString(),w-right+7,yy+3);}
 const path=(l,yOf)=>{g.strokeStyle=l.c;g.lineWidth=l.w;g.setLineDash(l.dash?[5,4]:[]);g.beginPath();let begun=false;for(let i=start;i<end;i++){const v=l.v[i];if(v==null){begun=false;continue;}const yy=yOf(v);if(begun)g.lineTo(x(i),yy);else{g.moveTo(x(i),yy);begun=true;}}g.stroke();g.setLineDash([]);};
 // Clip indicator paths so long-period bands cannot overdraw volume and legends.
 g.save();g.beginPath();g.rect(left,top,plot,bottom-top);g.clip();
 if(this.sky){for(let i=start;i<end;i++){const s=this.sky[i];if(s.a==null)continue;const t=y(Math.max(s.a,s.b));g.fillStyle=s.a>=s.b?'#c45a5a24':'#5a7ec424';g.fillRect(L(i),t,wide(i)+.5,Math.max(1,y(Math.min(s.a,s.b))-t));}path({v:this.sky.map(s=>s.base),c:'#b9a7e0',w:1.3,dash:true},y);}
 // 랭코 벽돌: 방향이 이어진 구간마다 마지막 벽돌 높이를 계단으로
 if(Q)for(let i=start;i<end;i++){const q=Q[i];if(!q.dir)continue;const col=q.dir>0?UPC:DOWNC,hi=y(q.dir>0?q.level:q.level+q.brick),lo=y(q.dir>0?q.level-q.brick:q.level);g.fillStyle=col+'1f';g.fillRect(L(i),hi,wide(i)+.5,Math.max(1,lo-hi));g.fillStyle=col+'70';g.fillRect(L(i),q.dir>0?lo-1:hi,wide(i)+.5,1);}
 for(const layer of this.layers)if(layer.def.pane==='price')for(const l of layer.lines){g.globalAlpha=Q&&layer.lines.length>6?.38:1;path(l,y);}g.globalAlpha=1;   // 힘 봉에서는 그물망을 옅게
 // 밴드 상단선을 넘은 만큼은 금색으로 채움
 if(Q&&!this.minute)for(let i=start;i<end;i++){const b=this.bars[i];if(b.ready&&b.c>b.upper){g.fillStyle='#e8b64a38';g.fillRect(L(i),y(b.c),wide(i)+.5,Math.max(1,y(b.upper)-y(b.c)));}}
 const candleWidth=Math.max(1,Math.min(8,step*.64));if(Q)visible.forEach((b,j)=>{const i=start+j,q=Q[i],xx=x(i),ww=Math.max(1,wide(i)*.84),t=Math.min(y(b.o),y(b.c)),hh=Math.max(1,Math.abs(y(b.o)-y(b.c))),with_=!q.dir||(b.c>=b.o)===(q.dir>0),col=q.dir?q.dir>0?UPC:DOWNC:'#8b949e';
  g.globalAlpha=.4+.6*Math.min(1,q.power/70);g.strokeStyle=g.fillStyle=col;g.lineWidth=1;g.beginPath();g.moveTo(xx,y(b.h));g.lineTo(xx,t);g.moveTo(xx,t+hh);g.lineTo(xx,y(b.l));g.stroke();if(with_||ww<3)g.fillRect(xx-ww/2,t,ww,hh);else{g.lineWidth=1.3;g.strokeRect(xx-ww/2+.6,t,Math.max(1,ww-1.2),hh);}g.globalAlpha=1;if(!this.minute&&b.ready&&b.c>b.upper&&ww>=3){g.strokeStyle='#e8b64a';g.lineWidth=1.5;g.strokeRect(xx-ww/2,t,ww,hh);}});
 else visible.forEach((b,j)=>{g.strokeStyle=g.fillStyle=b.c>=b.o?UPC:DOWNC;const xx=x(start+j);g.beginPath();g.moveTo(xx,y(b.h));g.lineTo(xx,y(b.l));g.stroke();g.fillRect(xx-candleWidth/2,Math.min(y(b.o),y(b.c)),candleWidth,Math.max(1,Math.abs(y(b.o)-y(b.c))));
 });
 const selected=this.selected??end-1,a=this.analysis[selected];
 if(this.guard){g.strokeStyle='#ff9d5c';g.lineWidth=1.6;g.beginPath();let on=false;for(let i=start;i<end;i++){const v=this.guard[i];if(v==null){on=false;continue;}if(on)g.lineTo(L(i),y(v));else g.moveTo(L(i),y(v));g.lineTo(L(i+1),y(v));on=true;}g.stroke();g.lineWidth=1;}
 const hold=Q&&!this.minute&&selected>=start&&selected<end?P.supports(this.bars,Q,selected,a?.support||0,this.sky?.[selected]):null;
 if(hold){g.font='10px Noto Sans KR, Malgun Gothic, sans-serif';let foot=-1e9;for(const [k,s] of hold.entries()){const yy=y(s.price),x0=Math.max(left,x(selected)-plot*.3),x1=w-right;if(yy>bottom)continue;g.fillStyle='#d79b4a'+(s.n>1?'2e':'16');g.fillRect(x0,yy-1-s.n*2,x1-x0,2+s.n*4);g.strokeStyle='#d79b4a';g.lineWidth=s.n>1?1.6:1;g.setLineDash(s.n>1?[]:[3,4]);g.beginPath();g.moveTo(x0,yy);g.lineTo(x1,yy);g.stroke();g.setLineDash([]);const ty=Math.max(yy+13,foot+13);if(ty<bottom-30){foot=ty;const t=`${Math.round(s.price).toLocaleString()} (${s.gap.toFixed(1)}%)${plot<520?'':` ${s.names.join(' + ')}${s.hit?` · ${s.hit}번 가운데 ${s.held}번 지킴`:''}`}`;g.fillStyle='#0b0b0bd0';g.fillRect(x0+2,ty-10,g.measureText(t).width+5,13);g.fillStyle='#e3b066';g.fillText(t,x0+4,ty);}}g.lineWidth=1;}
 else if(!this.minute&&selected>=start&&selected<end&&a?.support){g.strokeStyle='#d79b4a';g.setLineDash([3,4]);g.beginPath();g.moveTo(x(Math.max(start,selected-15)),y(a.support));g.lineTo(x(selected),y(a.support));g.stroke();g.setLineDash([]);g.fillStyle='#d79b4a';g.font='9px Noto Sans KR, Malgun Gothic, sans-serif';g.fillText('구조 지지',x(Math.max(start,selected-15)),y(a.support)-5);}
 g.restore();
 // Sparse action labels explain the chart without covering every candle.
 if(this.flow){const K=root.PartisanFlow.KIND;let edge=-1e9;g.font='10px Noto Sans KR, Malgun Gothic, sans-serif';for(const m of this.flow.marks){if(m.i<start||m.i>=end)continue;const s=K[m.k][2],col=m.col||K[m.k][1],xx=x(m.i),b=this.bars[m.i],down=s==='down',yy=down?y(b.h)-9:y(b.l)+9;g.fillStyle=col;g.beginPath();if(s==='dot')g.arc(xx,yy,3,0,7);else{const d=down?1:-1,z=m.k==='buy'?6:4;g.moveTo(xx,yy+d*4);g.lineTo(xx-z,yy-d*3);g.lineTo(xx+z,yy-d*3);}g.fill();const wide=g.measureText(m.text).width;if(m.k==='buy'||xx-wide/2>edge+6){edge=xx+wide/2;g.fillText(m.text,Math.max(left,Math.min(w-right-wide,xx-wide/2)),down?yy-9:yy+15);}}
  g.fillStyle='#aab3be';g.fillText(this.flow.now,left,bottom-6,plot);}
 if(Q){g.fillStyle='#aab3be';g.font='10px Noto Sans KR, Malgun Gothic, sans-serif';const pick=this.inside()?at(this.at.x):this.selected!=null&&this.selected>=start&&this.selected<end?this.selected:end-1,bd=this.minute?null:P.band(this.bars,Q,pick);g.fillText([P.say(Q[pick]),bd?.text,this.sky?.[pick].on&&`일목 ${this.sky[pick].on.filter(Boolean).length}/3${this.sky[pick].on.every(Boolean)?' 삼역호전':''}`].filter(Boolean).join(' · '),left,bottom-(this.flow?20:6),plot);}
 // User ranges are references, never strategy labels.
 for(const note of this.annotations){const a=this.bars.findIndex(b=>b.t>=note.from),b=this.bars.findIndex(b=>b.t>=note.to);if(a<0||b<start||a>=end)continue;const xx=L(Math.max(a,start)),ww=L(Math.min(end-1,b)+1)-xx;g.fillStyle='#9b7be018';g.fillRect(xx,top,ww,bottom-top);g.strokeStyle='#a08bd6';g.setLineDash([3,3]);g.strokeRect(xx,top,ww,bottom-top);g.setLineDash([]);}
 // 아래 칸: 거래량·RSI·MACD 등 켜 둔 순서대로
 const volumeBottom=h-23;subs.forEach((layer,k)=>{const t=bottom+k*room+16,bt=bottom+(k+1)*room-3,vals=[];for(const l of layer.lines)for(let i=start;i<end;i++)if(l.v[i]!=null)vals.push(l.v[i]);
  g.strokeStyle='#262626';g.beginPath();g.moveTo(left,t-13);g.lineTo(w-right,t-13);g.stroke();g.fillStyle='#7d8794';g.font='9px Noto Sans KR, Malgun Gothic, sans-serif';g.fillText(IN.label(layer.x),left,t-3);if(!vals.length)return;
  let lo=vals.reduce((a,b)=>Math.min(a,b)),hi=vals.reduce((a,b)=>Math.max(a,b));if(layer.lines.some(l=>l.bar)){lo=Math.min(lo,0);hi=Math.max(hi,0);}if(hi===lo)hi=lo+1;const yy=v=>bt-(v-lo)/(hi-lo)*(bt-t);
  g.save();g.beginPath();g.rect(left,t-1,plot,bt-t+2);g.clip();for(const v of layer.def.guide||[])if(v>lo&&v<hi){g.strokeStyle='#3a3a3a';g.lineWidth=1;g.setLineDash([3,3]);g.beginPath();g.moveTo(left,yy(v));g.lineTo(w-right,yy(v));g.stroke();g.setLineDash([]);}
  for(const l of layer.lines){if(!l.bar){path(l,yy);continue;}for(let i=start;i<end;i++){const v=l.v[i],b=this.bars[i];if(v==null)continue;g.fillStyle=((l.bar==='dir'?b.c>=b.o:v>=0)?UPC:DOWNC)+'80';const cw=Q?Math.max(1,wide(i)*.84):candleWidth;g.fillRect(x(i)-cw/2,Math.min(yy(v),yy(0)),cw,Math.max(.5,Math.abs(yy(v)-yy(0))));}}g.restore();
  const last=layer.lines.find(l=>!l.bar)?.v[end-1]??layer.lines[0].v[end-1];if(last!=null){g.fillStyle='#aab3be';g.fillText(Math.abs(last)>=1000?(Math.abs(last)>=1e6?(last/1e6).toFixed(1)+'M':Math.round(last).toLocaleString()):last.toFixed(1),w-right+7,Math.max(t+4,Math.min(bt,yy(last)+3)));}});
 // 현재가 선
 {const p=this.bars.at(-1),yy=y(p.c);if(yy>=top&&yy<=bottom){const col=p.c>=p.o?UPC:DOWNC;g.strokeStyle=col;g.setLineDash([2,3]);g.beginPath();g.moveTo(left,yy);g.lineTo(w-right,yy);g.stroke();g.setLineDash([]);g.fillStyle=col;g.fillRect(w-right+2,yy-8,right-2,16);g.fillStyle='#fff';g.font='10px Noto Sans KR, Malgun Gothic, sans-serif';g.fillText(Math.round(p.c).toLocaleString(),w-right+7,yy+4);if(this.prev>0){const v=(p.c/this.prev-1)*100,t=`${v>0?'+':''}${v.toFixed(2)}%`,k=g.measureText(t).width+10;g.fillStyle=v>=0?UPC:DOWNC;g.fillRect(w-right-k,yy-8,k,16);g.fillStyle='#fff';g.fillText(t,w-right-k+5,yy+4);}}}
 g.fillStyle='#7d8794';g.font='9px Noto Sans KR, Malgun Gothic, sans-serif';for(let j=0;j<visible.length;j+=Math.ceil(visible.length/6)){const t=visible[j].t,txt=this.intraday?t.slice(4,6)+'/'+t.slice(6,8)+' '+t.slice(8,10)+':'+t.slice(10,12):t.slice(2,4)+'.'+t.slice(4,6)+'.'+t.slice(6,8);g.fillText(txt,Math.max(left,x(start+j)-(this.intraday?28:16)),h-5);}
 if(this.selected!=null&&this.selected>=start&&this.selected<end){g.strokeStyle='#6b7a8c';g.setLineDash([3,4]);g.beginPath();g.moveTo(x(this.selected),top);g.lineTo(x(this.selected),volumeBottom);g.stroke();g.setLineDash([]);g.fillStyle='#e6ebf1';g.beginPath();g.arc(x(this.selected),y(this.bars[this.selected].c),3,0,Math.PI*2);g.fill();}
 // 고가권 점검: 현재가 선에 글이 가리지 않게 나중에 그림
 if(this.hot){for(const i of this.hot.days)if(i>=start&&i<end){const xx=x(i),yy=y(this.bars[i].h)-7;g.fillStyle='#ff9d5c';g.beginPath();g.arc(xx,yy,3.2,0,7);g.fill();}
  const at0=this.inside()?at(this.at.x):this.selected!=null&&this.selected>=start&&this.selected<end?this.selected:end-1,H=P.high(this.bars,Q,at0);if(H){g.font='10px Noto Sans KR, Malgun Gothic, sans-serif';const G=this.guard[at0],m5=this.bars[at0].ma5,rows=[`${H.n>=P.HOT?'나눠 팔기를 볼 때':H.n?'살피기':'들고 가기'}${H.names.length?` · ${H.names.join(', ')}`:''}`,`줄일 자리 5일선 ${m5?Math.round(m5).toLocaleString():'—'} · 정리할 자리 지키는 선 ${G?Math.round(G).toLocaleString():'없음'}`,this.hot.n?`이 종목에서 셋 넘게 켜진 ${this.hot.n}번 가운데 ${this.hot.down}번은 10거래일 뒤 내림 (평균 ${this.hot.avg>0?'+':''}${this.hot.avg.toFixed(1)}%)`:'이 종목에서 셋 넘게 켜진 적이 아직 없음'].filter((_,k)=>k<2||w>=500);const ww=Math.min(plot-8,Math.max(150,...rows.map(t=>g.measureText(t).width))+16);g.fillStyle='#0f0f0f';g.fillRect(left+2,top+4,ww,18+rows.length*14);g.fillStyle='#aab3be';g.fillText('고가권',left+9,top+17);H.on.forEach((v,k)=>{g.fillStyle=v?'#ff9d5c':'#3a3a3a';g.beginPath();g.arc(left+54+k*13,top+14,4,0,7);g.fill();});rows.forEach((t,k)=>{g.fillStyle=k?'#aab3be':H.n>=P.HOT?'#ff9d5c':'#e6ebf1';g.fillText(t,left+9,top+32+k*14,ww-14);});}}
 // 십자선: 커서를 움직이는 동안 늘 보임
 if(this.inside()&&!this.drag){const i=at(this.at.x),xx=x(i),yy=this.at.y,v=this.priceAt();g.strokeStyle='#c3ccd6';g.lineWidth=1;g.setLineDash([2,3]);g.beginPath();g.moveTo(xx,top);g.lineTo(xx,volumeBottom);g.moveTo(left,yy);g.lineTo(w-right,yy);g.stroke();g.setLineDash([]);if(v){g.fillStyle='#4a4a4a';g.fillRect(w-right+2,yy-8,right-2,16);g.fillStyle='#fff';g.font='10px Noto Sans KR, Malgun Gothic, sans-serif';g.fillText(Math.round(v).toLocaleString(),w-right+7,yy+4);}}
 if(this.drag?.mark){const a=Math.min(this.drag.a,this.drag.b),b=Math.max(this.drag.a,this.drag.b);g.fillStyle='#19c3a025';g.fillRect(L(a),top,L(b+1)-L(a),bottom-top);}
 }
}
root.FlowChart=FlowChart;
})(globalThis);
