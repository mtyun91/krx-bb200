/* 사옥 그림 — 제미나이로 만든 그림(art/*.webp)을 불러와 사람을 조립하고 관절처럼 움직임. 그림이 없으면(index.json 이 빈 값) 예전 도트 사무실을 그대로 씀.
   햇빛은 서울의 지금 시각과 날짜로 해 위치를 계산. 걸음은 정지 그림을 바꿔 끼우지 않고 다리·팔·머리를 따로 움직여 이동 거리와 발이 맞음 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanArt=api;})(globalThis,function(){
'use strict';
const INK='#6b2427',rad=Math.PI/180,lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=t=>t*t*(3-2*t);
// ── 해: 서울(북위 37.57, 동경 126.98)의 고도와 방위(북 0, 동 90)
function sun(ms){const d=ms/864e5+2440587.5-2451545,g=(357.529+.98560028*d)*rad,q=280.459+.98564736*d,l=(q+1.915*Math.sin(g)+.02*Math.sin(2*g))*rad,e=23.439*rad,ra=Math.atan2(Math.cos(e)*Math.sin(l),Math.cos(l)),dec=Math.asin(Math.sin(e)*Math.sin(l)),h=(((18.697374558+24.06570982441908*d)*15+126.98)*rad)-ra,la=37.57*rad;
 return {el:Math.asin(Math.sin(la)*Math.sin(dec)+Math.cos(la)*Math.cos(dec)*Math.cos(h))/rad,az:((Math.atan2(-Math.sin(h),Math.tan(dec)*Math.cos(la)-Math.sin(la)*Math.cos(h))/rad)+360)%360};}
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),css=a=>`rgb(${a.map(Math.round).join()})`;
const ramp=(stops,x)=>{if(x<=stops[0][0])return hex(stops[0][1]);for(let i=1;i<stops.length;i++)if(x<=stops[i][0]){const [a,c]=stops[i-1],[b,d]=stops[i],t=(x-a)/(b-a),C=hex(c),D=hex(d);return C.map((v,k)=>lerp(v,D[k],t));}return hex(stops.at(-1)[1]);};
// 해 높이에 따른 하늘 위·아래, 전체 색, 햇살 색
const TOP=[[-14,'#141a33'],[-7,'#2b3260'],[-2,'#5b5a8c'],[3,'#7f9cc0'],[10,'#93c3dc'],[30,'#8fc9e6']],LOW=[[-14,'#232b4d'],[-7,'#6a5480'],[-2,'#e08a6d'],[3,'#f8bd86'],[10,'#f5dfc2'],[30,'#d8eef0']],TINT=[[-12,'#717cb0'],[-6,'#8d88b8'],[-1,'#d9a49c'],[4,'#ffd3a6'],[12,'#ffecd4'],[25,'#ffffff']],BEAM=[[0,'#ff9a5a'],[8,'#ffc27a'],[20,'#ffe3ab'],[45,'#fff3d2']];
// 지금의 빛. night 0(낮)~1(밤)
function light(ms=Date.now()){const s=sun(ms),night=ease(clamp((2-s.el)/9,0,1));return {...s,ms,night,top:ramp(TOP,s.el),low:ramp(LOW,s.el),tint:ramp(TINT,s.el),beam:ramp(BEAM,s.el),east:Math.sin(s.az*rad),south:-Math.cos(s.az*rad),power:clamp(s.el/7,0,1)};}
// ── 그림 불러오기
let info=null,lookOf=()=>null;const img={},base='art/';
const load=n=>img[n]??=new Promise((ok,no)=>{const i=new Image();i.onload=()=>{load[n]=i;ok(i);};i.onerror=()=>no(Error(n));i.src=base+n;}),pic=n=>load[n]||(load(n).catch(()=>{}),null);
const ready=typeof document==='undefined'?Promise.resolve(null):fetch(base+'index.json').then(r=>r.ok?r.json():null).then(async d=>{if(!d?.people)return null;await Promise.all(['hair.webp','m_hair.png',...Object.keys(d.people.ref).flatMap(w=>[`w_${w}.webp`,`m_${w}.png`]),...Object.keys(d.props).map(p=>`p_${p}.webp`)].map(load));info=d;return d;}).catch(()=>null);
const sheet=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;};
// ── 옷차림: 캐릭터 설정의 이름을 그림 이름으로
const WEAR={셔츠:'shirt',넥타이:'shirttie',정장:'blazer',가디건:'cardigan',후드티:'hoodie',조끼:'vest',점퍼:'workjacket',코트:'coat',트렌치코트:'trench',데님셔츠:'denim',스웨터:'sweater',오버셔츠:'overshirt',줄무늬:'denim',리본블라우스:'shirt',목폴라:'sweater',원피스:'trench',반팔:'overshirt',멜빵:'vest'};
const HAIR={가르마:0,짧은머리:1,스포츠:1,투블럭:1,민머리:1,뾰족머리:2,곱슬:2,앞머리:2,단발:3,긴머리:4,웨이브:4,포니테일:5,양갈래:5,올림머리:5},ITEM={안경:'round',뿔테안경:'square',선글라스:'square',헤드셋:'headset',헤드폰:'headset',모자:'cap',베레모:'beanie',비니:'beanie',사원증:'badge'};
const OUTFITS=Object.keys(WEAR).slice(0,12),HAIRS=['가르마','짧은머리','앞머리','단발','긴머리','포니테일'],ITEMS=['없음','안경','뿔테안경','선글라스','헤드셋','모자','비니','사원증'];
// 틀(빨강 겉옷, 초록 살, 파랑 머리)을 따라 색만 바꿈. 명암은 그대로
function dye(src,mask,x,y,w,h,parts){const c=sheet(w,h),q=c.getContext('2d',{willReadFrequently:true}),m=sheet(w,h),k=m.getContext('2d',{willReadFrequently:true});q.drawImage(src,x,y,w,h,0,0,w,h);k.drawImage(mask,x,y,w,h,0,0,w,h);const D=q.getImageData(0,0,w,h),d=D.data,M=k.getImageData(0,0,w,h).data;
 for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;for(let p=0;p<3;p++){const a=M[i+p]/255,t=parts[p];if(!t||a<.04)continue;const [from,to]=t,lum=(d[i]*.3+d[i+1]*.59+d[i+2]*.11)/(from[0]*.3+from[1]*.59+from[2]*.11),L=lum>1?1+(lum-1)*.6:lum;for(let j=0;j<3;j++)d[i+j]=lerp(d[i+j],Math.min(255,to[j]*L),a);}}
 q.putImageData(D,0,0);return c;}
const closets=new Map();   // 옷차림마다 자세 그림을 한 번만 만듦
function body(look){const key=[look.hair,look.hc,look.skin,look.outfit,look.top,look.item].join();if(closets.has(key))return closets.get(key);const L=globalThis.PartisanLooks,w=WEAR[look.outfit]||'shirt',P=info.people,skin=hex(L.SKIN[look.skin]),top=hex(L.TOP[look.top]),hair=hex(L.HAIRC[look.hc]),H=info.heads,h=HAIR[look.hair]??0,poses={};
 const get=n=>poses[n]??=(p=>dye(load[`w_${w}.webp`],load[`m_${w}.png`],p.x,0,p.w,p.h,[[P.ref[w],top],[P.skin[w],skin],null]))(P.poses[n]);
 const head=[0,1].map(b=>dye(load['hair.webp'],load['m_hair.png'],h*H.w,b*H.h,H.w,H.h,[null,[H.skin,skin],[H.ref,hair]]));
 const o={wear:w,get,head,pos:[H.pos[h],H.pos[h+6]],item:ITEM[look.item]||'',dark:look.item==='선글라스',skin:css(skin),long:[3,4].includes(h),key};if(closets.size>60)closets.clear();closets.set(key,o);return o;}
// ── 관절. 자세 그림 위의 자리(점)로 팔과 다리를 떼어 냄
const RIG={stand:{hip:166,near:[[16,96],[33,86],[47,104],[47,130],[44,152],[43,176],[49,197],[49,225],[16,226]],far:[[99,92],[103,80],[139,80],[139,214],[101,214],[102,186],[100,160]],cut:[[166,81],[192,79],[206,75],[222,73],[350,73]],fill:52},
 back:{hip:168,near:[[16,98],[40,84],[57,104],[56,122],[53,146],[50,163],[42,173],[38,190],[38,222],[14,222]],far:[[107,88],[102,116],[98,140],[99,200],[102,208],[139,210],[139,84]],cut:[[168,76],[200,75],[222,73],[288,74],[304,71],[350,71]]}};
const path=(q,p)=>{q.beginPath();p.forEach(([x,y],i)=>i?q.lineTo(x,y):q.moveTo(x,y));q.closePath();};
function limbs(b,n){const k='rig_'+n;if(b[k])return b[k];const src=b.get(n),R=RIG[n],w=src.width,h=src.height,cut=(poly,not=[])=>{const c=sheet(w,h),q=c.getContext('2d');q.save();path(q,poly);q.clip();q.drawImage(src,0,0);q.restore();q.globalCompositeOperation='destination-out';for(const p of not){path(q,p);q.fill();}return c;};
 const L=[[0,R.hip],...R.cut.map(([y,x])=>[x,y]),[0,h]],Rr=[[w,R.hip],...R.cut.map(([y,x])=>[x,y]),[w,h]],near=cut(R.near),long=/^(coat|trench)$/.test(b.wear),farP=long?[]:R.far,far=cut(farP),legN=cut(L,[R.near]),legF=cut(Rr,long?[]:[R.far]),torso=cut([[0,0],[w,0],[w,R.hip+1],[0,R.hip+1]],[R.near.map(([x,y])=>[x-1.5,y]),farP.map(([x,y])=>[x+1.5,y])]);
 if(R.fill){const q=legN.getContext('2d');q.globalCompositeOperation='destination-over';for(let y=192;y<226;y+=2)q.drawImage(src,R.fill,y,2,2,R.fill-8,y,9,2);}   // 손에 가려 있던 바지
 return b[k]={near,far,legN,legF,torso,w,h};}
// 가로로 얇게 잘라 아래로 갈수록 더 움직임 — 끊김 없이 휘는 팔다리
function bend(g,c,y0,y1,f){const n=Math.ceil((y1-y0)/9),h=(y1-y0)/n;let [x,d]=f(0);for(let i=0;i<n;i++){const y=y0+i*h,[X,D]=f((i+1)/n),k=(X-x)/h,m=1+(D-d)/h;g.save();g.transform(1,0,k,m,x-k*y,d+y-m*y);g.drawImage(c,0,y,c.width,h+.8,0,y,c.width,h+.8);g.restore();x=X;d=D;}}
// 한 걸음(0~1)에서 발의 앞뒤 자리(-1~1)와 들린 높이. 땅에 닿은 동안은 몸과 같은 빠르기로 뒤로 감
function foot(p){p=((p%1)+1)%1;if(p<.58)return [1-2*p/.58,0];const t=(p-.58)/.42;return [-1+2*ease(t),Math.sin(t*Math.PI)];}
const STRIDE=.34;   // 발이 앞뒤로 나가는 거리(m). 한 바퀴에 몸이 나가는 거리는 2*STRIDE/.58
/* 사람 하나. g 는 발 밑이 원점인 좌표(그림 점). o:{pose,flip,t,step,dir:[x,y](1m 이동의 화면 거리),walk(0~1),work} */
function person(g,look,o){const b=body(look),P=info.people.poses,walk=o.walk||0,n=o.pose,p=P[n],back=n==='back'||n==='type',f=o.flip?-1:1,breath=Math.sin(o.t*1.7+(o.seed||0))*.6;
 g.save();g.scale(f,1);g.translate(-p.fx,-p.fy);let hx=p.hx,hy=p.hy;
 if(walk>.01&&RIG[n]){const R=RIG[n],l=limbs(b,n),d=[o.dir[0]*f,o.dir[1]],s=STRIDE*walk,[na,nl]=foot(o.step),[fa,fl]=foot(o.step+.5),bob=(Math.cos(o.step*4*Math.PI)*2.2-1.5)*walk;
  const leg=(c,a,lift)=>bend(g,c,R.hip,c.height,t=>{const u=Math.pow(t,1.15),k=Math.sin(Math.min(1,t*1.25)*Math.PI)*lift*.34;return [d[0]*s*(a*u+k),d[1]*s*(a*u+k)-lift*15*walk*t*t+bob*(1-t)];});
  const arm=(c,a,y0,y1)=>bend(g,c,y0,y1,t=>{const u=t*t*.4+t*.45;return [d[0]*s*a*u*.8,d[1]*s*a*u*.8+bob-Math.abs(a)*3*t*walk];});
  leg(l.legF,fa,fl);arm(l.far,na,78,230);leg(l.legN,na,nl);g.drawImage(l.torso,0,bob);arm(l.near,fa,82,232);hy+=bob;hx+=Math.sin(o.step*2*Math.PI)*.8*walk;}
 else{const c=b.get(n);if(n==='type'&&o.work){const y0=74,y1=142,x1=74,a=Math.sin(o.t*13)*1.5,e=Math.sin(o.t*13+2.2)*1.2;g.save();g.beginPath();g.rect(x1,0,c.width,c.height);g.rect(0,y1,x1,c.height);g.rect(0,0,x1,y0);g.clip();g.drawImage(c,0,0);g.restore();for(let x=0;x<x1;x+=4)g.drawImage(c,x,y0,4.6,y1-y0,x,y0+(x>38?a:e)*(1-x/x1),4.6,y1-y0);}
  else{const y=n==='sit'?150:165;g.drawImage(c,0,y,c.width,c.height-y,0,y,c.width,c.height-y);g.drawImage(c,0,0,c.width,y+1,0,-breath,c.width,y+1+breath);}hy-=breath;hx+=Math.sin(o.t*.6+(o.seed||0)*2)*.7;}
 // 머리: 옷 그림보다 두 배로 저장되어 있음
 const [cx,cy]=b.pos[back?1:0],c=b.head[back?1:0],tilt=(Math.sin(o.t*.8+(o.seed||0))*.018+(walk?Math.sin(o.step*2*Math.PI)*.014:0))*(o.work?1.6:1);g.translate(hx+.5,hy+52);g.rotate(tilt);g.scale(.5,.5);g.translate(-cx,-cy-108);g.drawImage(c,0,0);
 if(!back&&((o.t+(o.seed||0)*3)%4.3)<.13){g.fillStyle=b.skin;g.strokeStyle=INK;g.lineWidth=2;for(const [x,y] of [[10.5,79],[32,77]]){g.beginPath();g.ellipse(cx+x,cy+y,5,6.5,0,0,7);g.fill();g.beginPath();g.moveTo(cx+x-4,cy+y+2);g.lineTo(cx+x+4,cy+y+1);g.stroke();}}
 const R=b.item&&b.item!=='badge'&&(back?PLACE.b:PLACE.f)[b.item];if(R){const i=load[`p_${b.item}_${back?'b':'f'}.webp`],[ax,ay,x,y,k,turn=0,hide]=R;if(b.dark){g.fillStyle='#2b2d33';for(const [e,v] of [[10,80],[33,78]]){g.beginPath();g.ellipse(cx+e,cy+v,10,8,0,0,7);g.fill();}}
  g.save();g.translate(cx+x,cy+y);g.rotate(turn);g.scale(k,k);g.translate(-ax,-ay);if(hide){g.beginPath();g.rect(-9,-9,400,400);const [u,v,w,h]=hide;g.rect(u,v,w,h);g.clip('evenodd');}g.drawImage(i,0,0);g.restore();}
 g.restore();
 if(b.item==='badge'&&!back){const i=load['p_badge_f.webp'];g.save();g.scale(f,1);g.translate(-p.fx+hx+4,-p.fy+hy+60);g.drawImage(i,-13,0,26,58);g.restore();}}
// 소품: 그림 속 기준점, 머리에서의 자리, 크기, 기울기, 머리 뒤로 가려질 네모
const PLACE={f:{round:[90,40,21,79,.6,.36,[-9,-9,102,31]],square:[119,44,21,79,.56,.36,[-9,-9,136,32]],headset:[12,90,-28,88,1,.06,[62,34,60,58]],cap:[50,75,-6,44,1],beanie:[52,70,-4,46,1.1,.08]},b:{headset:[22,92,-20,84,.95,0,[70,40,60,60]],cap:[62,70,2,46,1],beanie:[52,72,2,50,1.1]}};
// 얼굴이 보이는 작은 그림(직원 창·캐릭터 고르기)
const faces=new Map();function portrait(look,full){const k=JSON.stringify(look)+(full?1:0);if(faces.has(k))return faces.get(k);const c=sheet(full?170:150,full?360:170),g=c.getContext('2d');if(full){g.translate(82,345);}else{g.scale(1.25,1.25);g.translate(60,336);}person(g,look,{pose:'stand',t:.5,seed:0});const u=c.toDataURL();if(faces.size>300)faces.clear();faces.set(k,u);return u;}
return {INK,sun,light,ramp,ready,load,pic,sheet,person,portrait,lerp,clamp,ease,css,STRIDE,OUTFITS,HAIRS,ITEMS,WEAR,HAIR,on:()=>!!info,info:()=>info,use:f=>{lookOf=f;},look:id=>lookOf(id)};
});
