/* 사옥 가구 — 코드로 그린 미니멀 가구. 얇은 흰 상판, 가는 검은 다리, 화면은 아이맥. 층 그림과 같은 각도와 적갈색 선.
   자리는 미터(u 오른쪽 앞, v 왼쪽 앞), 방향 0:오른쪽 앞 1:왼쪽 앞 2:왼쪽 뒤 3:오른쪽 뒤 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanFurniture=api;})(globalThis,function(){
'use strict';
const INK='#5a2526',hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),mix=(c,t,a)=>'#'+hex(c).map((v,k)=>Math.round(v*(1-a)+t[k]*a).toString(16).padStart(2,'0')).join(''),lit=(c,a=.25)=>mix(c,[255,252,244],a),dim=(c,a=.16)=>mix(c,[70,40,50],a);
const C={white:'#f7f2e8',oak:'#dcb88c',black:'#45403f',steel:'#c9cccf',cream:'#ece2d0',glass:'#dfe9e6',blue:'#a9c4d6',green:'#b5cbb0',pink:'#e6bdb4',yellow:'#e9cf95'};
const DIR=[[1,0],[0,1],[-1,0],[0,-1]];
// 층마다 다른 각도: ax {o:[원점], u:[미터당 화면], v:[…], z:높이}
const P=(ax,u,v,z=0)=>[ax.o[0]+u*ax.u[0]+v*ax.v[0],ax.o[1]+u*ax.u[1]+v*ax.v[1]-z*ax.z];
// 물건이 차지하는 바닥 [앞뒤, 옆] 절반. 겹침 검사와 길 찾기에 같이 씀
const SIZE={desk:o=>[.36,(o.w||1.3)/2],bench:o=>[(o.d||1)/2,(o.w||3)/2],round:o=>[o.r||.36,o.r||.36],chair:()=>[.23,.23],mac:()=>[.1,.25]};
const foot=([name,u,v,d=0,o={}])=>{const [a,b]=SIZE[name](o);return d%2?[u-b,u+b,v-a,v+a]:[u-a,u+a,v-b,v+b];};
function build([name,u0,v0,d=0,o={}],ax,scale){const parts=[],screens=[],k=ax.z/66,[a,b]=DIR[d],L=(x,y)=>[u0+a*x-b*y,v0+b*x+a*y],p=(u,v,z)=>P(ax,u,v,z),add=(key,f)=>parts.push([key,f]);
 const shape=(g,q,fill,w=1.7)=>{g.beginPath();q.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();if(fill){g.fillStyle=fill;g.fill();}if(w){g.strokeStyle=INK;g.lineWidth=w*k;g.lineJoin='round';g.stroke();}};
 const box=(x0,x1,y0,y1,z0,z1,c,q={})=>{const A=L(x0,y0),B=L(x1,y1),m=Math.min(A[0],B[0]),M=Math.max(A[0],B[0]),n=Math.min(A[1],B[1]),N=Math.max(A[1],B[1]);add(z0*100+(m+M+n+N)/2+(q.up||0),g=>{shape(g,[p(m,N,z0),p(M,N,z0),p(M,N,z1),p(m,N,z1)],q.l||c,q.w);shape(g,[p(M,n,z0),p(M,N,z0),p(M,N,z1),p(M,n,z1)],q.r||dim(c),q.w);shape(g,[p(m,n,z1),p(M,n,z1),p(M,N,z1),p(m,N,z1)],q.t||lit(c),q.w);});};
 const rod=(x,y,z0,z1,c=C.black,w=2.6)=>{const [u,v]=L(x,y);add(z0*100+u+v,g=>{g.strokeStyle=c;g.lineWidth=w*k;g.lineCap='round';g.beginPath();g.moveTo(...p(u,v,z0));g.lineTo(...p(u,v,z1));g.stroke();});};
 const kx=Math.hypot(ax.u[0],ax.v[0]),ky=Math.hypot(ax.u[1],ax.v[1]);
 const disc=(z0,z1,r,c)=>add(z0*100+u0+v0,g=>{const [X,Y]=p(u0,v0,z0),[,T]=p(u0,v0,z1);g.strokeStyle=INK;g.lineWidth=1.7*k;g.fillStyle=dim(c);g.beginPath();g.ellipse(X,Y,r*kx,r*ky,0,0,Math.PI);g.lineTo(X-r*kx,T);g.ellipse(X,T,r*kx,r*ky,0,Math.PI,0,true);g.closePath();g.fill();g.stroke();g.fillStyle=lit(c);g.beginPath();g.ellipse(X,T,r*kx,r*ky,0,0,7);g.fill();g.stroke();});
 const shadow=(x,y)=>add(-9e3,g=>shape(g,[L(-x,-y),L(x,-y),L(x,y),L(-x,y)].map(([u,v])=>p(u+.07,v+.03,0)),'rgba(90,60,70,.13)',0));
 // 아이맥: 받침, 얇은 화면, 아래 턱. s 는 앉은 사람 쪽(-1) 또는 맞은편(1)
 const mac=(x,y,s,z,c)=>{box(x-.07,x+.07,y-.09,y+.09,z,z+.012,C.steel,{w:1.1});rod(x,y,z,z+.13,C.steel,4);const q=x-s*.02;box(q-.014,q+.014,y-.27,y+.27,z+.09,z+.45,c,{w:1.4,up:.02});
  // 화면이 우리 쪽을 볼 때만 앞면이 보임
  const face=s<0?d>1:d<2;
  if(face){const F=s*.016,[l,r]=[L(q+F,y-.27),L(q+F,y+.27)].sort((m,n)=>p(...m,0)[0]-p(...n,0)[0]),at=(t,h)=>p(l[0]+(r[0]-l[0])*t,l[1]+(r[1]-l[1])*t,z+.09+h),scr=[at(.04,.34),at(.96,.34),at(.96,.09),at(.04,.09)];add((z+.1)*100+u0+v0+4,g=>{shape(g,[at(0,.36),at(1,.36),at(1,0),at(0,0)],C.white,1.4);shape(g,scr,'#33383d',0);});screens.push({q:scr,side:s,y});}};
 const legs=(x,y,h)=>{for(const m of [-x,x])for(const n of [-y,y])rod(m,n,0,h);};
 const F={
  desk(){const w=(o.w||1.3)/2;shadow(.34,w);legs(.3,w-.06,.7);box(-.35,.35,-w,w,.7,.73,C[o.c||'white']);if(o.mac!==0)mac(.12,0,-1,.73,C[o.k||'blue']);},
  // 함께 쓰는 긴 책상: 양쪽에 n 자리씩
  bench(){const w=(o.w||3)/2,h=(o.d||1)/2,n=o.n||2;shadow(h,w);legs(h-.08,w-.1,.7);box(-h,h,-w,w,.7,.73,C[o.c||'white']);const K=['blue','green','pink','yellow'];for(let i=0;i<n;i++){const y=(i-(n-1)/2)*(2*w/n);mac(-.06,y,-1,.73,C[K[i%4]]);mac(.06,y,1,.73,C[K[(i+2)%4]]);}},
  mac(){mac(0,0,-1,.73,C[o.k||'blue']);},
  round(){const r=o.r||.36;add(-9e3,g=>{const [X,Y]=p(u0,v0,0);g.fillStyle='rgba(90,60,70,.14)';g.beginPath();g.ellipse(X+4*k,Y+2*k,r*kx,r*ky,0,0,7);g.fill();});disc(0,.02,.17,C.black);rod(0,0,.02,.7,C.black,3.4);disc(.7,.73,r,C[o.c||'white']);},
  chair(){add(-9e3,g=>{const [X,Y]=p(u0,v0,0);g.fillStyle='rgba(90,60,70,.13)';g.beginPath();g.ellipse(X+2*k,Y+k,.25*kx,.25*ky,0,0,7);g.fill();});const c=C[o.c||'cream'];legs(.17,.17,.42);box(-.21,.21,-.21,.21,.42,.455,c);const back=()=>box(-.22,-.19,-.2,.2,.5,.8,c);return back;}};
 const back=F[name]();const draw=list=>{list.sort((x,y)=>x[0]-y[0]);const [X,Y]=p(u0,v0,0),r=(SIZE[name](o)[0]+SIZE[name](o)[1]+.3)*Math.max(kx,ky),box1=[Math.floor(X-r),Math.floor(Y-r-ax.z*1.3),Math.ceil(2*r),Math.ceil(2*r+ax.z*1.3)],c=globalThis.PartisanArt.sheet(box1[2]*scale,box1[3]*scale),g=c.getContext('2d');g.scale(scale,scale);g.translate(-box1[0],-box1[1]);for(const [,f] of list)f(g);return {c,x:box1[0],y:box1[1],w:box1[2],h:box1[3]};};
 const main={...draw(parts.splice(0)),key:u0+v0,name,screens,u:u0,v:v0};if(!back)return [main];
 // 의자 등받이는 앉은 사람과 앞뒤가 바뀌므로 따로
 back();const [bu,bv]=L(-.34,0);return [main,{...draw(parts.splice(0)),key:bu+bv,name:'back',screens:[],u:bu,v:bv}];}
return {build,P,DIR,C,SIZE,foot};
});
