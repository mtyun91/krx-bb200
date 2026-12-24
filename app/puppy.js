/* 사옥에 사는 강아지 — 3kg쯤 되는 갈색 아기 푸들. 층을 돌아다니며 직원 곁에 앉았다가, 졸리면 잠듦. 누르면 반김.
   길 찾기와 움직임은 house.js 가 사람과 같은 방법으로 하고, 여기서는 다음에 할 일과 그림만 맡음 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanPuppy=api;})(globalThis,function(){
'use strict';
const INK='#4a2a1c',COAT='#8f5a37',LIT='#a9714a',DIM='#744526';
/* 다음에 할 일. rnd 0~1, near: 곁에 갈 사람이 있는지. visit 직원 곁, walk 산책, nap 낮잠 */
function next(rnd,near,night){const r=rnd();return near&&r<(night?.35:.6)?{do:'visit',sec:12+rnd()*20}:r<(night?.55:.86)?{do:'walk',sec:3+rnd()*7}:{do:'nap',sec:40+rnd()*50};}
// 곱슬 털: 둥근 윤곽에 작은 동그라미를 둘러 부드럽게
function curl(g,x,y,rx,ry,n,c,s=1){g.fillStyle=INK;g.beginPath();for(let i=0;i<n;i++){const a=i/n*Math.PI*2;g.moveTo(x+Math.cos(a)*rx+4.1*s,y+Math.sin(a)*ry);g.arc(x+Math.cos(a)*rx,y+Math.sin(a)*ry,4.1*s,0,7);}g.fill();g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx+1,ry+1,0,0,7);g.fill();g.beginPath();for(let i=0;i<n;i++){const a=i/n*Math.PI*2;g.moveTo(x+Math.cos(a)*rx+3*s,y+Math.sin(a)*ry);g.arc(x+Math.cos(a)*rx,y+Math.sin(a)*ry,3*s,0,7);}g.fill();
 g.strokeStyle=DIM;g.lineWidth=.9;g.globalAlpha*=.55;for(let i=0;i<Math.round(n*.6);i++){const a=i*2.4,r=.25+.5*((i*.37)%1),X=x+Math.cos(a)*rx*r,Y=y+Math.sin(a)*ry*r;g.beginPath();g.arc(X,Y,1.9*s,a,a+3.4);g.stroke();}g.globalAlpha/=.55;}
/* 발 밑이 원점. o:{t, step, walk(0~1), back 뒷모습, flip 왼쪽을 봄, mode 'sit|nap|stand', joy 반기는 정도(0~1)}. 크기는 키 약 44점 */
function draw(g,o){const t=o.t,w=o.walk||0,joy=o.joy||0,wag=Math.sin(t*(joy?26:w?16:9))*(joy?.75:.42),nap=o.mode==='nap',sit=o.mode==='sit'&&!w;g.save();g.scale(o.flip?-1:1,1);g.lineJoin=g.lineCap='round';
 g.fillStyle='rgba(70,35,50,.2)';g.beginPath();g.ellipse(0,0,19,6,0,0,7);g.fill();
 if(nap){const b=Math.sin(t*1.6)*.7;curl(g,-3,-9,14,7.5+b*.5,15,COAT);tail(g,-16,-7,2.6,0);curl(g,12,-8,7,6,10,LIT,.85);ear(g,8,-8,.5);g.strokeStyle=INK;g.lineWidth=1.3;g.beginPath();g.arc(14,-8,1.8,.2,2.9);g.stroke();g.fillStyle=INK;g.beginPath();g.ellipse(19,-5.5,1.7,1.3,0,0,7);g.fill();g.restore();return;}
 const hop=joy?Math.abs(Math.sin(t*9))*5*joy:Math.abs(Math.sin(o.step*Math.PI*4))*1.6*w;g.translate(0,-hop);
 const leg=(x,p,far)=>{const s=Math.sin((o.step*2+p)*Math.PI*2)*6*w,l=Math.max(0,Math.cos((o.step*2+p)*Math.PI*2))*3*w,y=hop;g.strokeStyle=INK;g.lineWidth=7;const path=()=>{g.beginPath();g.moveTo(x,-13);g.quadraticCurveTo(x+s*.3,-7,x+s,-2.4-l+y*.4);g.stroke();};path();g.strokeStyle=far?DIM:COAT;g.lineWidth=4.6;path();g.fillStyle=far?DIM:LIT;g.beginPath();g.ellipse(x+s+.6,-2.4-l+y*.4,3.4,2.4,0,0,7);g.fill();};
 if(sit){tail(g,-12,-6,-.5,wag);leg(5,.5,1);curl(g,-4,-10,9.5,8,12,COAT);curl(g,1,-17,7.5,9,12,COAT);leg(7,0,0);g.fillStyle=LIT;g.beginPath();g.ellipse(-3,-2.6,6,2.6,0,0,7);g.fill();g.strokeStyle=INK;g.lineWidth=.9;g.stroke();}
 else{tail(g,-14,-20,-1.1,wag);leg(-9,.5,1);leg(9,0,1);curl(g,-1,-17,13,7,15,COAT);leg(-6,0,0);leg(11,.5,0);}
 // 머리. 가끔 갸웃
 const X=sit?6:14,Y=sit?-33:-31,tilt=Math.sin(t*.7)>.7?.22:Math.sin(t*1.9)*.04;g.save();g.translate(X,Y+Math.sin(t*2)*.4);g.rotate(tilt);if(!o.back)ear(g,-6,0,.25+wag*.1,1);curl(g,0,0,8.5,8,12,LIT);curl(g,-1,-8,5.5,4,9,LIT,.9);
 if(o.back){ear(g,-7,0,.2);ear(g,7,0,-.2);}else{g.fillStyle='#c39068';g.beginPath();g.ellipse(6.5,3.6,5,3.7,0,0,7);g.fill();g.fillStyle=INK;g.beginPath();g.ellipse(10.4,2,2,1.6,0,0,7);g.fill();const shut=t%3.7<.12;for(const x of [1,7.2]){if(shut){g.fillRect(x-1.6,-1.6,3.2,1);continue;}g.fillStyle='#1d1210';g.beginPath();g.ellipse(x,-1.4,1.7,2.1,0,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(x+.6,-2.2,.65,0,7);g.fill();}
  if(joy||w>.5||Math.sin(t*.5)>.4){g.fillStyle='#e58a8a';g.strokeStyle=INK;g.lineWidth=.7;g.beginPath();g.ellipse(7.4,7.6,1.7,2.4,.1,0,7);g.fill();g.stroke();}ear(g,-6.5,1,.12-wag*.12);}
 g.restore();
 if(joy){g.fillStyle='#d9534b';for(let i=0;i<3;i++){const e=(t*.9+i/3)%1,x=X-8+i*9,y=Y-16-e*18,s=3.4*(1-e*.4);g.globalAlpha=(1-e)*joy;g.beginPath();g.moveTo(x,y+s);g.bezierCurveTo(x-s*1.9,y-s*.5,x-s*.7,y-s*1.6,x,y-s*.4);g.bezierCurveTo(x+s*.7,y-s*1.6,x+s*1.9,y-s*.5,x,y+s);g.fill();}g.globalAlpha=1;}
 g.restore();}
function ear(g,x,y,a,far){g.save();g.translate(x,y-3);g.rotate(a);g.fillStyle=INK;g.beginPath();g.ellipse(0,7,4.9,8.4,0,0,7);g.fill();g.fillStyle=far?DIM:'#7f4c2c';g.beginPath();g.ellipse(0,7,3.8,7.3,0,0,7);g.fill();g.restore();}
function tail(g,x,y,a,wag){g.save();g.translate(x,y);g.rotate(a+wag);g.strokeStyle=INK;g.lineWidth=5;g.beginPath();g.moveTo(0,0);g.lineTo(8,0);g.stroke();g.strokeStyle=COAT;g.lineWidth=3;g.stroke();curl(g,10,0,2.4,2.4,7,LIT,.8);g.restore();}
return {next,draw};
});
