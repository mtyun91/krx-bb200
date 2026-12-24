/* 하루와 주말 — 평일에는 저녁에도 회사에서 지내다 지하 객실에서 자고, 금요일 저녁에 집으로 가 월요일 아침에 나옴. 해외 시장 담당은 미국 장이 열리는 밤에 일함.
   오늘 야근으로 정한 사람과 남은 일이 있는 사람은 자리에 남음. 집에 있는 직원에게 일이 생기면 전화로 이어 감. 화면 표시일 뿐 직원의 실제 업무와 답은 바뀌지 않음 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanShift=api;})(globalThis,function(){
'use strict';
const IN=450,OUT=1110,NIGHT=['scout','trend'];   // 출근 07:30, 퇴근 18:30(분). 밤에 일하는 사람: 글로벌시장부
// 집에 가는 때: 금요일 18:30부터 월요일 07:30까지. dow 0 일요일
const weekend=x=>x.dow===6||x.dow===0||x.dow===5&&x.min>=OUT||x.dow===1&&x.min<IN;
/* 지금 어디에서 무엇을 하는지. x:{min 서울 시각(분), dow 요일, us 해외 담당이 일할 때(미국 장과 그 앞 90분), busy 하는 일이 있음, late 오늘 야근}, was: 바로 앞 상태.
   day 근무, night 해외 장 내근, over 야근, rest 회사에서 쉼, home 집, call 집에서 전화. 집에 간 사람은 일이 생겨도 되돌아오지 않고 전화로 함. 야근으로 정하면 나옴 */
function state(id,x,was=''){const w=weekend(x);if(!w&&x.min>=IN&&x.min<OUT)return 'day';if(NIGHT.includes(id)&&x.us)return 'night';if(x.late)return 'over';if(!w)return x.busy?'over':'rest';if(was==='home'||was==='call')return x.busy?'call':'home';return x.busy?'over':'home';}
const away=s=>s==='home'||s==='call',LABEL={day:'',night:'해외 장 내근',over:'야근',rest:'회사에서 쉬는 중',home:'퇴근',call:'집에서 전화'};
// 오늘 야근하는 사람. 그날이 지나면 저절로 풀림
const LATE='partisan.late',lates=(d,day)=>d&&d.day===day&&Array.isArray(d.ids)?d.ids.filter(x=>/^[\w-]{2,20}$/.test(x)).slice(0,60):[];
// 집에서 입는 옷. 사람마다 늘 같은 옷
const pick=id=>[...id].reduce((a,c)=>(a*31+c.charCodeAt(0))%9973,7);
const WEAR=[['후드티','와이드',4],['반팔','반바지',9],['줄무늬','청바지',8],['스웨터','와이드',2],['오버셔츠','청바지',6],['가디건','와이드',9]],worn=new WeakMap();
function casual(look,id){let l=worn.get(look);if(l)return l;const n=pick(id)%WEAR.length,A=globalThis.PartisanArt,[outfit,pants,top]=WEAR[n],has=!A||A.OUTFITS.includes(outfit);l={...look,outfit:has?outfit:'반팔',pants,top,pc:[5,1,3,4][n%4],shoes:'맨발',hat:'없음',neck:'없음',bag:'없음',ear:'없음'};worn.set(look,l);return l;}
// ── 집 거실 한 장면. o:{id, look, call, t, sky:[위, 아래], night}
const INK='#5a2526';const sets={},ROOM=[{sofa:'green',rug:'cream',lamp:'cream',low:'oak',pot:'white',wall:0},{sofa:'terra',rug:'grey',lamp:'black',low:'walnut',pot:'terra',wall:1},{sofa:'blue',rug:'cream',lamp:'red',low:'white',pot:'blue',wall:2},{sofa:'yellow',rug:'green',lamp:'green',low:'black',pot:'black',wall:3}],WALL=[['#f3e8d6','#e8d9c3','#b8a08a','#a8917d'],['#e6e9e0','#d6dccf','#98a094','#889086'],['#efe0d8','#e2cfc5','#b2978c','#a1877d'],['#e3e8ee','#d2dae2','#8f98a4','#7f8895']];
function furniture(n){if(sets[n])return sets[n];const R=ROOM[n];const F=globalThis.PartisanFurniture,ax={o:[0,0],u:[68,40],v:[-58,48],z:78},b=it=>F.build(it,ax,3,0);return sets[n]={ax,rug:b(['rug',.85,.2,0,{w:2.6,c:R.rug}]),sofa:b(['sofa',0,0,0,{w:1.9,c:R.sofa}]),lamp:b(['floorlamp',-.25,-1.35,0,{c:R.lamp}]),plant:b(['tree',-.3,1.45,0,{c:R.pot}]),low:b(['low',1.15,-.15,0,{w:.9,c:R.low}])};}
function home(g,W,H,o){const A=globalThis.PartisanArt,t=o.t,n0=pick(o.id)>>3&3,S=furniture(n0),C=WALL[n0],k=Math.min(W/500,H/318),line=(pts,close)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(close)g.closePath();};
 g.save();g.fillStyle=o.night?'#c9b59d':'#efe3d1';g.fillRect(0,0,W,H);g.translate(W/2,H*.66);g.scale(k,k);
 // 벽 두 면과 마루
 const P=(u,v,z=0)=>[u*S.ax.u[0]+v*S.ax.v[0],u*S.ax.u[1]+v*S.ax.v[1]-z*S.ax.z],a=-.75,n=-2.1,far=6;
 g.fillStyle=o.night?'#a98767':'#d8b58c';line([P(a,n),P(far+2,n),P(far+2,far),P(a,far)],1);g.fill();g.strokeStyle='rgba(90,37,38,.16)';g.lineWidth=1;for(let u=a;u<far+2;u+=.38){line([P(u,n),P(u,far)]);g.stroke();}
 g.fillStyle=o.night?C[2]:C[0];line([P(a,n),P(a,far),P(a,far,4.4),P(a,n,4.4)],1);g.fill();g.fillStyle=o.night?C[3]:C[1];line([P(a,n),P(far+2,n),P(far+2,n,4.4),P(a,n,4.4)],1);g.fill();
 g.strokeStyle=INK;g.lineWidth=2;for(const l of [[P(a,n),P(a,far)],[P(a,n),P(far+2,n)],[P(a,n),P(a,n,4.4)]]){line(l);g.stroke();}
 // 창: 지금 하늘색 그대로
 const win=[P(a,.35,1.05),P(a,1.75,1.05),P(a,1.75,2.1),P(a,.35,2.1)],sky=g.createLinearGradient(0,win[2][1],0,win[0][1]);sky.addColorStop(0,o.sky[0]);sky.addColorStop(1,o.sky[1]);line(win,1);g.fillStyle=sky;g.fill();if(o.night){g.save();line(win,1);g.clip();for(let i=0;i<14;i++){const [x,y]=P(a,.4+(i*.37)%1.3,1.1+(i*.53)%.95);g.fillStyle=i%3?'rgba(255,246,214,.85)':'rgba(255,206,120,.9)';g.fillRect(x,y,i%3?1.4:2.6,i%3?1.4:2.6);}g.restore();}
 g.lineWidth=3;g.stroke();line([P(a,1.05,1.05),P(a,1.05,2.1)]);g.stroke();
 const put=l=>{for(const p of l)g.drawImage(p.c,p.x,p.y,p.w,p.h);},man=()=>{const [x,y]=P(.42,.1),q=S.ax.z/123*.654*1.02;g.save();g.translate(x,y+2);g.scale(q,q);const ring=o.call&&(t%14)<1.6,said=o.call&&!ring&&t%7<4.6;A.person(g,casual(o.look,o.id),{pose:'sit',flip:false,t,seed:o.id.length,step:0,walk:0,dir:[1,0],prop:o.call||t%26<13?'phone':'cup',...(said?{lip:[1,2,1,3,0,4,1,2,0][Math.floor(t*6.5)%9]}:{}),nod:o.call&&!ring&&!said});g.restore();
  if(o.call){const [X,Y]=[x-12,y-74+(ring?Math.sin(t*46)*1.6:0)];g.strokeStyle=ring?'#d95f4b':'#3f8f78';g.lineWidth=2.6;g.lineCap='round';for(let i=0;i<3;i++){const e=(t*(ring?2.2:1.1)+i/3)%1;g.globalAlpha=(1-e)*.9;g.beginPath();g.arc(X,Y,8+e*20,-.95,.95);g.stroke();}g.globalAlpha=1;}};
 put(S.rug);put(S.lamp);put(S.plant);const back=S.sofa.filter(p=>p.name!=='back'),rest=S.sofa.filter(p=>p.name==='back');put(rest);put(back);man();put(S.low);
 if(o.night){const [x,y]=P(-.25,-1.35,1.36),l=g.createRadialGradient(x,y,4,x,y,250);l.addColorStop(0,'rgba(255,214,140,.62)');l.addColorStop(.4,'rgba(255,196,110,.2)');l.addColorStop(1,'rgba(40,24,40,.22)');g.fillStyle=l;g.fillRect(-W/k,-H/k,2*W/k,2*H/k);}
 g.restore();}
return {IN,OUT,NIGHT,LABEL,WEAR,LATE,lates,weekend,state,away,casual,home};
});
