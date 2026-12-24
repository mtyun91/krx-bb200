/* 사옥 — 처음 열면 보이는 건물 바깥. 모락모락 타운과 같은 평행 투영·적갈색 잉크 선으로 코드가 그림(에셋이 오면 그림으로 바꿈).
   밤에는 실제로 일하는 부서의 창에만 불이 켜짐. 구름·나무·새의 움직임은 장식 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanHQ=api;})(globalThis,function(){
'use strict';
// 층마다 방 세 개. 1층은 로비와 회의실
const FLOORS=[['4F',['boss','fund','risk']],['3F',['research','tech','find','world']],['2F',['trade','review','it','sec']]],INK='#6b2427',C=25,FH=62,Z0=10;
const P=(x,y,z=0)=>[360+(x-y)*C,196+(x+y)*C/2-z],pts=a=>a.map(p=>p.map(v=>v.toFixed(1)).join()).join(' ');
const poly=(a,f,w=1.6,x='')=>`<polygon points="${pts(a)}" fill="${f}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" ${x}/>`;
const box=(x,y,w,d,h,[t,l,r],z=0,sw=1.4)=>poly([P(x,y+d,z),P(x+w,y+d,z),P(x+w,y+d,z+h),P(x,y+d,z+h)],l,sw)+poly([P(x+w,y,z),P(x+w,y+d,z),P(x+w,y+d,z+h),P(x+w,y,z+h)],r,sw)+poly([P(x,y,z+h),P(x+w,y,z+h),P(x+w,y+d,z+h),P(x,y+d,z+h)],t,sw);
// 왼쪽 앞면(A: y 고정)과 오른쪽 앞면(B: x 고정)에 붙는 네모
const fa=(y,a,b,z,h)=>[P(a,y,z),P(b,y,z),P(b,y,z+h),P(a,y,z+h)],fb=(x,a,b,z,h)=>[P(x,a,z),P(x,b,z),P(x,b,z+h),P(x,a,z+h)];
const season=m=>m>2&&m<6?'spring':m>5&&m<9?'summer':m>8&&m<12?'autumn':'winter',LEAF={spring:['#f3b6b4','#e79a9c'],summer:['#9aa866','#7f8f52'],autumn:['#e2a04c','#cf7f3f'],winter:['#f7f3ea','#dfe3dd']};
function tree(x,y,s,[a,b],i){const [X,Y]=P(x,y);return `<g transform="translate(${X} ${Y}) scale(${s})"><ellipse cx="4" cy="1" rx="17" ry="7" fill="#6b242722"/><path d="M-3 0 -2-26 3-26 4 0Z" fill="#a9764f" stroke="${INK}" stroke-width="1.6"/><g class="hq-sway" style="animation-delay:-${i*1.3}s"><path d="M-20-32C-26-46-14-56-9-54-6-68 10-68 13-55 24-55 26-40 18-33 12-24-12-24-20-32Z" fill="${a}" stroke="${INK}" stroke-width="1.8"/><path d="M2-28C12-30 18-36 17-45 21-38 20-34 16-31 11-27 6-27 2-28Z" fill="${b}"/></g></g>`;}
// o: {night, month, working:[부서], sign}
function svg(o){const n=o.night,S=season(o.month),leaf=n?LEAF[S].map(c=>mix(c)):LEAF[S],sh=c=>n?mix(c):c,on=new Set(o.working||[]);let g='';
 const glass=id=>n?on.has(id)?'#ffe08a':'#3b4a63':'#bfd9dc',lit=id=>`data-lit="${id}" ${n&&on.has(id)?'class="hq-lit"':''}`;
 const win=(q,q2,id)=>poly(q,sh('#fffaf0'),1.6)+poly(q2,glass(id),1.1,lit(id));
 // 땅
 g+=poly([P(-1,-1),P(12,-1),P(12,12),P(-1,12)],sh(S==='winter'?'#f4f1e8':'#c3cf8b'),2)+poly([P(-1,12,-9),P(12,12,-9),P(12,12),P(-1,12)],sh('#b98d62'),2)+poly([P(12,-1,-9),P(12,12,-9),P(12,12),P(12,-1)],sh('#9c7450'),2)+poly([P(-1,10),P(10,10),P(10,-1),P(12,-1),P(12,12),P(-1,12)],sh('#f2e2cf'),1.4);
 for(let i=0;i<13;i+=1.6)if(i<11)g+=`<polyline points="${pts([P(i,10),P(i,12)])}" stroke="${INK}" stroke-opacity=".25" fill="none"/>`;
 g+=tree(0,1,1.15,leaf,0)+tree(-.2,4.6,1,leaf,1)+tree(5,-.2,1.05,leaf,2);
 // 본관
 const X=9,Y=8.6,x0=1.4,y0=1.6,top=Z0+FH*4,w=X-x0,d=Y-y0;
 g+=box(x0-.3,y0-.3,w+.6,d+.6,Z0,[sh('#e8dcc4'),sh('#d9c9ab'),sh('#c4b08e')])+box(x0,y0,w,d,FH*4,[sh('#efe3cb'),sh('#d9795f'),sh('#b95e4b')],Z0,2.2);
 for(let f=1;f<4;f++){const z=Z0+FH*f;g+=poly(fa(Y,x0-.08,X+.08,z-4,7),sh('#f7ebd3'),1.3)+poly(fb(X,y0-.08,Y+.08,z-4,7),sh('#e6d4b3'),1.3);}
 FLOORS.forEach(([,ids],r)=>{const z=Z0+FH*(3-r);ids.forEach((id,i)=>{const n4=3/ids.length,a=x0+.28+i*2.48*n4,b=a+2.1*n4;g+=win(fa(Y,a,b,z+12,40),fa(Y,a+.12,b-.12,z+15,34),id);for(const k of [1,2])g+=`<polyline points="${pts([P(a+k*.7*n4,Y,z+13),P(a+k*.7*n4,Y,z+51)])}" stroke="${INK}" fill="none"/>`;g+=`<polyline points="${pts([P(a,Y,z+37),P(b,Y,z+37)])}" stroke="${INK}" fill="none"/>`;
   if((i+r)%2===0)g+=poly(fa(Y+.25,a,b,z+4,7),sh('#a9764f'),1.2)+[0,.5,1,1.5,2].map(k=>{const [px,py]=P(a+.08+k*.95*n4,Y+.25,z+13);return `<circle cx="${px}" cy="${py}" r="4.4" fill="${leaf[k%1?1:0]}" stroke="${INK}" stroke-width="1"/>`;}).join('');});
  for(let i=0;i<2;i++){const a=y0+.5+i*3.3,b=a+2.7;g+=win(fb(X,a,b,z+12,40),fb(X,a+.12,b-.12,z+15,34),ids[ids.length-1-i]);for(const k of [1,2])g+=`<polyline points="${pts([P(X,a+k*.9,z+13),P(X,a+k*.9,z+51)])}" stroke="${INK}" fill="none"/>`;}});
 // 1층: 유리문과 차양, 쇼윈도
 const lobby=n?'#ffe9ae':'#cfe3e0';g+=poly(fa(Y,x0+.3,x0+2.6,Z0+4,44),sh('#fffaf0'),1.6)+poly(fa(Y,x0+.45,x0+2.45,Z0+7,38),lobby,1.1)+poly(fa(Y,X-2.7,X-.3,Z0+4,44),sh('#fffaf0'),1.6)+poly(fa(Y,X-2.55,X-.45,Z0+7,38),lobby,1.1)+poly(fa(Y,x0+2.95,X-3.05,Z0,46),sh('#8a5a3c'),1.8)+poly(fa(Y,x0+3.08,X-3.87+.08,Z0+2,40),lobby,1.2)+poly(fa(Y,X-3.87+.2,X-3.18,Z0+2,40),lobby,1.2);
 g+=poly(fb(X,y0+.5,Y-.5,Z0+6,40),sh('#fffaf0'),1.6)+poly(fb(X,y0+.65,Y-.65,Z0+9,34),lobby,1.1);for(const k of [1,2,3,4])g+=`<polyline points="${pts([P(X,y0+.5+k*1.2,Z0+7),P(X,y0+.5+k*1.2,Z0+45)])}" stroke="${INK}" fill="none"/>`;
 for(let i=0;i<8;i++){const a=x0+2.7+i*(w-5.5)/8,b=x0+2.7+(i+1)*(w-5.5)/8;g+=poly([P(a,Y,Z0+57),P(b,Y,Z0+57),P(b,Y+1.1,Z0+45),P(a,Y+1.1,Z0+45)],sh(i%2?'#fff4df':'#e0685a'),1.2);}
 // 옥상
 g+=poly([P(x0,y0,top),P(X,y0,top),P(X,Y,top),P(x0,Y,top)],sh(S==='winter'?'#f7f5ee':'#dfcfae'),2)+poly([P(x0+.35,y0+.35,top),P(X-.35,y0+.35,top),P(X-.35,Y-.35,top),P(x0+.35,Y-.35,top)],sh(S==='winter'?'#ffffff':'#b9c47f'),1.2);
 g+=box(x0+.7,y0+.8,2.2,1.8,30,[sh('#f2e6d0'),sh('#e6d4b3'),sh('#d2bd97')],top)+box(X-2.2,y0+1.1,.9,.9,16,['#fff','#dfe6e6','#c7d1d2'].map(sh),top);
 {const [u,v]=P(X-1.9,Y-2.3,top);g+=`<path d="M${u} ${v}v-34" stroke="${INK}" stroke-width="2.4"/><path d="M${u-26} ${v-30}Q${u} ${v-56} ${u+26} ${v-30}Q${u+13} ${v-24} ${u} ${v-28}Q${u-13} ${v-24} ${u-26} ${v-30}Z" fill="${sh('#e0685a')}" stroke="${INK}" stroke-width="1.8"/><path d="M${u-9} ${v-28}Q${u-6} ${v-42} ${u} ${v-43}Q${u+6} ${v-42} ${u+9} ${v-28}Q${u} ${v-25} ${u-9} ${v-28}Z" fill="${sh('#fff4df')}"/>`;}
 // 간판: 앞면을 따라 기울인 글자
 {const [u,v]=P(x0+.55,Y-.15,top+13),q=[P(x0+.4,Y-.15,top+6),P(X-.6,Y-.15,top+6),P(X-.6,Y-.15,top+46),P(x0+.4,Y-.15,top+46)];for(const k of [.9,3.7,6.4])g+=`<polyline points="${pts([P(x0+k,Y-.15,top),P(x0+k,Y-.15,top+8)])}" stroke="${INK}" stroke-width="3"/>`;g+=poly(q,INK,2)+`<text transform="matrix(1 .5 0 1 ${u.toFixed(1)} ${v.toFixed(1)})" font-family="Chewy,Jua,sans-serif" font-size="30" letter-spacing=".8" textLength="154" lengthAdjust="spacingAndGlyphs" fill="${n?'#ffe9ae':'#fff8ea'}">${o.sign||'PARTISANS'}</text>`;}
 // 앞마당
 const lamp=(x,y)=>{const [u,v]=P(x,y);return `<path d="M${u} ${v}v-52" stroke="${INK}" stroke-width="3"/><rect x="${u-5}" y="${v-65}" width="10" height="14" rx="3" fill="${n?'#ffe08a':'#fff4df'}" stroke="${INK}" stroke-width="1.6"/>`;};
 g+=box(.3,9.4,1.9,.5,7,['#d9a566','#c48a4c','#a9723c'].map(sh))+lamp(2.7,10.4)+lamp(9.7,10.2)+tree(10.9,3,.95,leaf,3)+tree(10.9,6.6,.95,leaf,4)+box(9.75,.4,.8,.8,9,['#a9764f','#8f5f3d','#7a4f32'].map(sh))+tree(.2,11.3,.8,leaf,5);
 const cloud=(x,y,s,t)=>`<g class="hq-cloud" style="animation-duration:${t}s"><path transform="translate(${x} ${y}) scale(${s})" d="M0 0C-14 0-14-18 0-18 2-32 24-32 27-19 42-22 48 0 32 0Z" fill="${n?'#3c4a68':'#fff'}" opacity=".9"/></g>`;
 return `<svg viewBox="-10 -36 720 650" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><rect x="-800" y="-400" width="2400" height="1500" fill="${n?'#24304a':S==='winter'?'#cfdfe6':'#bfe0e2'}"/>${n?Array.from({length:26},(_,i)=>`<circle cx="${(i*197)%1500-390}" cy="${(i*61)%230-40}" r="1.3" fill="#fff4cf"/>`).join('')+'<circle cx="600" cy="60" r="20" fill="#ffefc0"/>':'<circle cx="612" cy="62" r="24" fill="#ffe08a"/>'}${cloud(70,90,1.2,90)}${cloud(520,140,.9,120)}${cloud(-190,150,1.4,140)}${cloud(860,90,1.3,110)}${n?'':'<g class="hq-bird"><path d="M0 0q5-6 9 0q5-6 9 0" fill="none" stroke="#6b2427" stroke-width="2"/><path d="M26 11q4-5 8 0q4-5 8 0" fill="none" stroke="#6b2427" stroke-width="2"/></g>'}<g transform="translate(-28 36)">${g}</g>${S==='winter'?Array.from({length:36},(_,i)=>`<circle class="hq-snow" style="animation-delay:-${(i*.7)%9}s" cx="${(i*89)%1300-290}" cy="-20" r="${2+i%3}" fill="#fff"/>`).join(''):''}</svg>`;}
// 밤 색: 어두운 남보라 쪽으로 섞음
function mix(c){const t=[36,42,74];return '#'+[1,3,5].map((i,k)=>{let v=c.length===4?parseInt(c[(i+1)/2]+c[(i+1)/2],16):parseInt(c.slice(i,i+2),16);return Math.round(v*.55+t[k]*.45).toString(16).padStart(2,'0');}).join('');}
return {FLOORS,season,svg};
});
