/* 구간 말하기 — 차트에서 끌어 고른 구간의 누적 수익률을 보이고, 구간 그림을 비서실장(Claude 대화)에게, 설명을 직원에게 보냄.
   마이크는 대표가 구간을 끌었을 때만 켜짐. 계좌와 잔고는 넣지 않음 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanRegion=api;})(globalThis,function(){
'use strict';
const day=t=>`${t.slice(0,4)}.${t.slice(4,6)}.${t.slice(6,8)}${t.length>8?` ${t.slice(8,10)}:${t.slice(10,12)}`:''}`,pc=v=>`${v>0?'+':''}${v.toFixed(1)}%`,won=v=>Math.round(v).toLocaleString('ko-KR'),avg=a=>a.reduce((s,x)=>s+x,0)/a.length;
// bars 의 a~b 봉. 앞쪽 거래량은 바로 앞 같은 길이와 견줌. 뒤 결과는 구간이 끝난 다음 봉부터
function read(bars,a,b){[a,b]=[Math.max(0,Math.min(a,b)),Math.min(bars.length-1,Math.max(a,b))];const L=bars.slice(a,b+1);if(L.length<2)return null;const f=L[0],e=L.at(-1),high=Math.max(...L.map(x=>x.h)),low=Math.min(...L.map(x=>x.l)),was=bars.slice(Math.max(0,a-L.length),a),next=bars.slice(b+1,b+21),v0=was.length>=Math.min(5,L.length)?avg(was.map(x=>x.v)):0;
 return {from:f.t,to:e.t,n:L.length,chg:(e.c/f.o-1)*100,high,low,best:(high/f.o-1)*100,worst:(low/f.o-1)*100,wide:(high/low-1)*100,up:L.filter(x=>x.c>x.o).length,down:L.filter(x=>x.c<x.o).length,vol:v0>0?avg(L.map(x=>x.v))/v0:null,top:e.upper>0?(e.c/e.upper-1)*100:null,ma20:e.ma20>0?(e.c/e.ma20-1)*100:null,after:next.length?{n:next.length,high:(Math.max(...next.map(x=>x.h))/e.c-1)*100,low:(Math.min(...next.map(x=>x.l))/e.c-1)*100}:null};}
function line(r,tf='일봉'){return `${day(r.from)}부터 ${day(r.to)}까지 ${tf} ${r.n}개, 누적 수익률 ${pc(r.chg)}. 고가 ${won(r.high)}원, 저가 ${won(r.low)}원 (폭 ${r.wide.toFixed(1)}%)${r.vol?`. 거래량은 앞 구간의 ${r.vol.toFixed(1)}배`:''}${r.top==null?'':`. 끝에서 상단선까지 ${pc(r.top)}`}${r.ma20==null?'':`, 20일선까지 ${pc(r.ma20)}`}${r.after?`. 그 뒤 봉 ${r.after.n}개에서 가장 높게 ${pc(r.after.high)}, 가장 낮게 ${pc(r.after.low)}`:''}`;}
// 말 끝에 붙인 "직원들한테 전달해 줘", "비서실장한테 보내 줘"를 알아듣고 떼어 냄
function order(text){const m=/\s*(직원들?|서진\S*|재혁\S*|비서실장\S{0,2}|다[은온]\S{0,2})\s*(에게|한테|께)\s*(좀\s*)?(전달|보내|말해|전해|알려)\S*(\s*(줘|주세요|해|해\s*줘))?[.!]?\s*$/.exec(text);return m?{text:text.slice(0,m.index).trim(),to:/비서실장|다[은온]/.test(m[1])?'chief':'staff'}:{text:String(text).trim(),to:''};}
// 고른 구간 위에 누적 수익률. 첫 봉 시가에서 마지막 봉 종가까지
function badge(g,r,x0,x1,top,left,right){if(!r)return;const big=pc(r.chg),sub=`봉 ${r.n}개 · 최고 ${pc(r.best)} · 최저 ${pc(r.worst)}`,F='px Noto Sans KR, Malgun Gothic, sans-serif';g.save();g.textAlign='left';g.font='bold 22'+F;const a=g.measureText(big).width;g.font='12'+F;const w=Math.max(a,g.measureText(sub).width)+20,x=Math.max(left,Math.min(right-w,(x0+x1-w)/2));
 g.fillStyle='#0b0b0bee';g.fillRect(x,top+6,w,50);g.strokeStyle='#19c3a0';g.lineWidth=1;g.strokeRect(x+.5,top+6.5,w-1,49);g.fillStyle=r.chg>0?'#ff6b6b':r.chg<0?'#6fa8ff':'#e6ebf1';g.font='bold 22'+F;g.fillText(big,x+10,top+30);g.fillStyle='#c3ccd6';g.font='12'+F;g.fillText(sub,x+10,top+48);g.restore();}
// 비서실장에게 보낼 그림: 차트 위에 종목과 구간 값, 말한 설명을 적음
function sheet(chart,title,text){const c=document.createElement('canvas'),k=Math.min(1,1600/chart.width),w=Math.max(700,Math.round(chart.width*k)),h=Math.round(chart.height*k),g=c.getContext('2d'),F='px Noto Sans KR, Malgun Gothic, sans-serif',rows=[];g.font='18'+F;for(const t of text.filter(Boolean)){let s='';for(const ch of t){if(g.measureText(s+ch).width>w-40){rows.push(s);s='';}s+=ch;}rows.push(s);}
 const head=58+rows.length*27;c.width=w;c.height=head+h;g.fillStyle='#000';g.fillRect(0,0,w,c.height);g.fillStyle='#fff';g.font='bold 24'+F;g.fillText(title,20,36);g.fillStyle='#d5dbe2';g.font='18'+F;rows.forEach((t,i)=>g.fillText(t,20,68+i*27));g.drawImage(chart,0,head,Math.round(chart.width*k),h);return c;}
return {read,line,order,badge,sheet};
});
