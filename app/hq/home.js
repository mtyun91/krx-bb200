/* 새 사옥 — 주말의 집: 사람마다 방, 창밖, 가구, 하는 일이 다름. 같은 가구와 같은 동작을 쓰고, 직원 카드가 비출 때만 만듦 */
'use strict';
const HW=5.6,HD=4.6;
/* w 벽, f 마루, v 창밖(sea 바다, hill 산, city 도시, tree 나무), win 북쪽 창 [시작, 끝, 아래], e 동쪽 창, L 가구(종류 x z 각도) */
const HOMES=[
{w:'#e8ece2',f:'#d9b98d',v:'city',win:[.5,3.5,1.25],L:'solo 1.3 .45 0|aeron 1.3 1.08 180|single 5.05 1.08 0|night 4.3 .24 0|th5 4.3 .24 0|togo 4.95 3.55 -90|cork 4.0 4.2 0|th34 4.0 4.2 0|th1 5.35 2.6 0|big2 2.75 .38 0'},
{w:'#f0ebe0',f:'#c9a67a',v:'tree',win:[.3,2.2,1.15],L:'cook 1.25 .34 0|single 4.5 .58 -90|night 3.2 .3 0|th7 3.2 .3 0|vitsoe2 5.36 2.5 -90|lc2 4.6 4.0 -150|low 3 3.2 0|th25 3.2 3.2 0|olive3 .4 1.3 0|ic 5.3 3.85 0'},
{w:'#dfe6ea',f:'#d3bd9c',v:'sea',win:[.4,4.2,.55],L:'lc3 2.3 .5 0|low 2.3 2.05 0|th24 2.6 2.05 0|single 5.05 3.45 180|night 5.35 2.2 -90|th5 5.35 2.2 0|cook 5.28 1.0 -90|agave .4 .5 0|montana 1.2 4.3 180|aj .82 .95 90'},
{w:'#efe2d6',f:'#b88f64',v:'hill',win:[2.2,5.2,1.1],L:'vitsoe2 1.05 .25 0|puff 3.1 .58 0|puff 4.05 .58 0|puffc 5.0 .58 0|cork 3.6 1.7 0|th32 3.6 1.7 0|single 4.5 3.9 -90|night 5.35 3.1 -90|th7 5.35 3.1 0|rug 2.8 2.3 0|cook 1.05 4.2 180|olive 5.25 1.75 0'},
{w:'#eef0ec',f:'#e0cba8',v:'sea',win:[.4,5.2,.4],L:'mat 1.8 1.5 0|togo2 4.4 .62 0|cork 4.4 1.9 0|th29 4.4 1.9 0|single 5.05 3.5 180|night 4.3 4.3 180|th5 4.3 4.3 0|cook 1.05 4.22 180|agave .4 .4 0|olive3 3.1 .4 0'},
{w:'#e4e6ea',f:'#a98667',v:'city',win:[.5,3.0,.9],L:'lp 1.25 .28 0|th9 2.6 .3 0|togo 4.9 2.2 -90|togo 4.9 3.3 -90|cork 3.9 2.75 0|th34 3.9 2.75 0|single 4.5 .58 -90|th1 3.2 .3 0|cook .36 3.4 90|rug 2.8 2.3 0|big .4 1.5 0'},
{w:'#ece6da',f:'#d6b78a',v:'tree',win:[.6,4.0,.95],L:'desk1 1.2 .32 0|th25 1.0 .32 0|th6 1.55 .28 0|tonet 1.2 .95 180|bonsai 2.7 .5 0|herb 4.2 .3 0|barcelona 4.8 2.0 -90|barcelona 4.8 3.0 -90|cork 3.9 2.5 0|th32 3.9 2.5 0|single 1.1 4.05 90|night 2.45 4.3 180|th7 2.45 4.3 0|cook .34 2.0 90|paper 5.25 3.9 0'},
{w:'#e6e4de',f:'#c2a27c',v:'city',win:[.4,5.1,1.2],L:'solo 1.2 .45 0|aeron 1.2 1.08 180|cook 3.2 .34 0|th13 2.65 .3 0|lc3 5.15 2.85 -90|low 3.6 2.85 90|th24 3.6 2.85 0|single 1.1 4.05 90|night 2.4 4.3 180|th5 2.4 4.3 0|usm2 5.36 .9 -90|aj 5.3 4.15 0'},
{w:'#e2e9e0',f:'#d9bf96',v:'hill',win:[.4,2.7,1.0],L:'togo2 1.4 .62 0|low 1.4 2.15 0|th27 1.6 2.15 0|cook 4.0 .34 0|single 5.05 2.4 180|night 5.35 3.75 -90|th5 5.35 3.75 0|mat 2.6 3.6 0|olive2 2.7 .35 0|th3 .35 1.4 0'},
{w:'#eae8e4',f:'#9f7d5e',v:'tree',win:[2.6,5.1,.9],L:'fire 1.25 .3 0|lc2 .75 2.4 60|low 2.3 2.4 90|th24 2.3 2.4 0|single 5.05 1.08 0|night 4.3 .24 0|th7 4.3 .24 0|vitsoe2 5.36 3.4 -90|rug 2.8 2.3 0|cook 1.6 4.24 180|olive3 3.3 .4 0'},
{w:'#f1ede6',f:'#dcc7a4',v:'sea',win:[.4,3.4,1.2],L:'usm33 1.35 .24 0|desk1 3.6 .32 0|th25 3.45 .32 0|th6 3.95 .28 0|tonet 3.6 .95 180|single 5.05 2.0 180|lc3 1.3 4.15 180|low 1.3 2.6 0|th32 1.3 2.6 0|night 5.35 .75 -90|th5 5.35 .75 0|cook 3.4 4.24 180|big2 2.72 .36 0'},
{w:'#dcdfe4',f:'#8f745c',v:'city',win:[.5,2.8,1.25],L:'solo 1.25 .45 0|aeron 1.25 1.08 180|th16 2.5 .3 0|board 3.3 .24 0|th39 3.9 .24 0|single 5.05 1.5 0|puff 5.0 3.15 -90|puffc 5.0 4.1 -90|cork 4.0 3.6 0|th30 4.0 3.6 0|lp 1.25 4.3 180|cook .36 2.9 90|th1 4.4 1.0 0'},
{w:'#f2e6e0',f:'#dcc09a',v:'hill',win:[.6,4.6,.8],L:'togo 1.12 .62 0|togo 2.02 .62 0|cork 1.8 1.65 0|th34 1.8 1.65 0|herb 3.28 .3 0|single 5.05 1.08 0|night 4.3 .25 0|th7 4.3 .25 0|cook 5.26 3.4 -90|tonet 3.0 3.2 0|th20 3.0 3.85 0|rug 2.8 2.3 0|big .36 .4 0|mat 1.3 3.5 0'}];
const HOMEOF=['hunt','chart','past','value','flow','scout','trend','lead','trade','risk','audit','tester','sec'];
let HOUSE1=null;
const homeNo=id=>{const k=HOMEOF.indexOf(id);return k<0?hashOf(id)%HOMES.length:k};
/* 집 가구를 잠깐 온 건물의 가구인 것처럼 두고 같은 함수를 씀 */
function within(L,f){const k=items;items=L;try{return f()}finally{items=k}}
const FARS={sea:0,hill:1,city:2,tree:3};let farImg=null;
/* 받은 풍경 그림(views.webp, 2×2)을 창 크기에 맞춰 잘라 씀. 밤에는 어둡게, 도시는 불 켜진 창 */
function outpic(t,kind,night,seed,wide){const c=t.image,g=c.getContext('2d'),W=c.width,H=c.height,w=farImg.width/2,h=farImg.height/2,k=FARS[kind]??3,sh=Math.min(h,w/wide),sw=Math.min(w,h*wide),sx=k%2*w+(w-sw)*((seed*.37)%1),sy=(k>>1)*h+(h-sh)*.62;g.drawImage(farImg,sx,sy,sw,sh,0,0,W,H);
  if(night){g.globalCompositeOperation='multiply';g.fillStyle='#34466b';g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over';let r=seed*97+13;const R=()=>(r=(r*16807)%2147483647)/2147483647;if(k===2)for(let i=0;i<46;i++){g.fillStyle=R()<.5?'#ffd98f':'#ffe9b8';g.globalAlpha=.85;g.fillRect(R()*W,H*(.52+R()*.42),4,5)}if(k<2)for(let i=0;i<34;i++){g.fillStyle='#fff8dc';g.globalAlpha=.7;g.fillRect(R()*W,R()*H*.3,1.8,1.8)}g.globalAlpha=1}t.needsUpdate=true}
function outlook(kind,night,seed,wide=2){const t=outdraw(kind,night,seed);if(farImg?.ok)outpic(t,kind,night,seed,wide);else{if(!farImg){farImg=new Image();farImg.src='views.webp'}farImg.addEventListener('load',()=>{farImg.ok=true;if(t.image)outpic(t,kind,night,seed,wide)},{once:true})}return t}
function outdraw(kind,night,seed){const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d'),W=512,H=256,k=(a,b)=>night?b:a;g.save();g.scale(2,2);const s=g.createLinearGradient(0,0,0,H);s.addColorStop(0,k('#b9d3de','#1b2740'));s.addColorStop(1,k('#eef0e2','#3b4a63'));g.fillStyle=s;g.fillRect(0,0,W,H);let r=seed*97+13;const R=()=>(r=(r*16807)%2147483647)/2147483647;g.lineWidth=2;g.strokeStyle=k('#5a6b62','#141b28');
  const ridge=(y,a,col)=>{g.fillStyle=col;g.beginPath();g.moveTo(-5,H+5);const p=R()*6;for(let x=-5;x<=W+5;x+=6)g.lineTo(x,y+Math.sin(x*.011+p)*a+Math.sin(x*.031+p*2)*a*.4);g.lineTo(W+5,H+5);g.fill();g.stroke()};
  if(night)for(let i=0;i<40;i++){g.fillStyle='rgba(255,248,220,.8)';g.fillRect(R()*W,R()*120,1.6,1.6)}
  if(kind==='sea'){g.fillStyle=k('#7fb0b8','#22364f');g.fillRect(0,120,W,H);g.strokeStyle=k('rgba(255,255,255,.75)','rgba(190,210,240,.3)');for(let i=0;i<16;i++){const x=R()*W,y=130+R()*110,l=20+R()*50;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+l/2,y-4,x+l,y);g.stroke()}g.strokeStyle=k('#5a6b62','#141b28');g.beginPath();g.moveTo(0,120);g.lineTo(W,120);g.stroke()}
  else if(kind==='hill'){ridge(110,22,k('#a9c0b4','#2b3a4c'));ridge(155,20,k('#8dab8a','#233342'));ridge(205,12,k('#739566','#1b2a34'))}
  else if(kind==='city'){for(let j=0;j<2;j++)for(let x=-10;x<W;){const w=34+R()*46,h=(j?60:110)+R()*90;g.fillStyle=j?k('#d9d8cd','#27313f'):k('#c3cfd0','#212b3a');g.fillRect(x,H-h,w,h);g.strokeRect(x,H-h,w,h);for(let y=H-h+10;y<H-6;y+=15)for(let u=x+7;u<x+w-9;u+=12){g.fillStyle=night?R()<.42?'#ffd98f':'#1a2230':'#9db4ba';g.fillRect(u,y,6,8)}x+=w+3}}
  else{ridge(150,12,k('#a3bd92','#24343a'));for(let i=0;i<11;i++){const x=i*50+R()*30-10,y=95+R()*50;g.fillStyle=k('#7d6a55','#151d24');g.fillRect(x-3,y+30,6,140);g.fillStyle=k(['#7fa062','#92b073','#6d9157'][i%3],['#22342f','#1d2d2b','#273a33'][i%3]);g.beginPath();for(let a=0;a<=24;a++){const t=a/24*6.283,q=38+Math.sin(a*2.7+i)*5;g.lineTo(x+Math.cos(t)*q,y+Math.sin(t)*q*1.05)}g.closePath();g.fill();g.stroke()}}
  g.restore();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
/* 길: 가구를 피해 가는 칸 길을 찾고 곧게 폄 */
function homeGrid(L){const B_=L.filter(o=>o.t!=='rug').flatMap(blocks),S=.1,W=57,H=47,G=new Uint8Array(W*H);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=i*S,z=j*S;let b=x<.22||z<.22||x>HW-.22||z>HD-.05;for(const o of B_){if(b)break;const c=Math.cos(o.a),s=Math.sin(o.a),u=x-o.x,w=z-o.z;b=Math.abs(u*c-w*s)<o.w/2+.2&&Math.abs(u*s+w*c)<o.d/2+.2}G[j*W+i]=b?1:0}
  const at_=(x,z)=>Math.max(0,Math.min(H-1,Math.round(z/S)))*W+Math.max(0,Math.min(W-1,Math.round(x/S))),open_=(x,z)=>!G[at_(x,z)],near_=(x,z)=>{let b=null,bd=9;for(let j=0;j<H;j++)for(let i=0;i<W;i++)if(!G[j*W+i]){const d=Math.hypot(i*S-x,j*S-z);if(d<bd){bd=d;b=[i*S,j*S]}}return[b,bd]},see=(a,b)=>{const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.05);for(let k=0;k<=n;k++)if(!open_(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n))return false;return true};
  const way=(a,b)=>{a=near_(...a)[0];b=near_(...b)[0];const s=at_(...a),e=at_(...b),P=new Int32Array(W*H).fill(-1),Q=[s];P[s]=s;for(let q=0;q<Q.length&&P[e]<0;q++){const n=Q[q],x=n%W;for(const[d,ok]of[[1,x<W-1],[-1,x>0],[W,1],[-W,1]]){const m=n+d;if(ok&&m>=0&&m<W*H&&P[m]<0&&!G[m]){P[m]=n;Q.push(m)}}}if(P[e]<0)return null;const L=[];for(let n=e;;n=P[n]){L.unshift([n%W*S,(n/W|0)*S]);if(n===s)break}const O=[L[0]];for(let i=0;i<L.length-1;){let j=L.length-1;while(j>i+1&&!see(L[i],L[j]))j--;O.push(L[j]);i=j}return O};
  return{near:near_,way,open:open_}}
/* 할 수 있는 일을 가구에서 뽑음 */
function chores(L,grid){const A=[],stand=(i,k,text,gap=.42,by=0)=>{const d=T[i.t];for(const s of[1,-1]){const q=spin({x:0,z:s*(d.d/2+gap)},i.x,i.z,i.a),[p,e]=grid.near(q.x,q.z);if(p&&e<.35){A.push({k,text,p,a:Math.atan2(i.x-p[0],i.z-p[1])+by,i});return}}};
  for(const i of L){const d=T[i.t];if(d.lie){for(const s of[-1,1]){const q=spin({x:s*(d.w/2+.36),z:.3},i.x,i.z,i.a),[p,e]=grid.near(q.x,q.z);if(p&&e<.8){A.push({k:d.lie.bed?'bed':'lie',text:d.lie.bed?'자는 중':'누워서 쉬는 중',p,seat:{id:i.id,n:0},i});break}}if(!d.lie.bed){const[p]=grid.near(i.x,i.z);A.push({k:'stretch',text:'몸 푸는 중',p,a:-.4,i})}}
    else if(d.sit)d.sit.forEach((c,n)=>{const q=spin(c,i.x,i.z,i.a),desk=L.find(o=>(T[o.t].desk||o.t==='desk1')&&Math.hypot(o.x-i.x,o.z-i.z)<.9);let[p,e]=grid.near(q.x+Math.sin(q.a)*.62,q.z+Math.cos(q.a)*.62);/* 책상 의자는 뒤에 서서 빼고 앉음 */if(ROLL[i.t]){p=null;e=9;for(const th of[130,-130,155,-155,180]){const a=i.a+th*deg,[b,d]=grid.near(i.x+Math.sin(a)*.9,i.z+Math.cos(a)*.9),D=Math.hypot(b[0]-i.x,b[1]-i.z);if(d<e&&D>.58&&D<1.2){p=b;e=d}}}if(p&&e<.7)A.push({k:desk?'desk':'sofa',type:!!desk&&!!T[desk.t].desk,text:desk?T[desk.t].desk?'컴퓨터 하는 중':'책상에 앉아 있는 중':'쉬는 중',p,seat:{id:i.id,n},i})});
    else if(i.t==='cook')stand(i,'cook','요리하는 중');else if(i.t==='lp')stand(i,'groove','음악 듣는 중');else if(/^(vitsoe|montana|usm33)/.test(i.t))stand(i,'read','책 읽는 중',.62,1.1);else if(d.leaf&&!d.top&&!/^th/.test(i.t))stand(i,'water','식물에 물 주는 중',.3)}
  return A}
/* 시간에 어울리는 일 */
function homeWish(p,A){const m=minuteNow();if(drowsy({...p,duty:null,away:false,id:p.id}))return A.filter(a=>a.k==='bed');const w=m<570?{stretch:3,cook:3,water:2,sofa:1,read:1}:m>690&&m<790||m>1080&&m<1200?{cook:4,sofa:2,desk:1,groove:1}:m>=1200?{sofa:3,groove:2,read:2,desk:1.5,lie:1}:{read:2,desk:2,sofa:2,water:1.5,groove:1.5,stretch:1,lie:1,cook:.5},L=A.filter(a=>w[a.k]);return L.length?L.flatMap(a=>Array(Math.round(w[a.k]*2)).fill(a)):A}
class Homey{
  constructor(p){const n=homeNo(p.id),S=HOMES[n],night=U.on.value>.5,k=folk.indexOf(p);this.id=p.id;this.night=night;this.who=people[k];
    const L=this.L=S.L.split('|').map((s,i)=>{const[t,x,z,a]=s.split(' ');return{t,x:+x+11-HW/2,z:+z+13-HD/2,a:(+a||0)*deg,lv:1,id:'h'+i,hm:1}}),O=11-HW/2,Q=13-HD/2,local=L.map(i=>({...i,x:i.x-O,z:i.z-Q}));this.O=[O,Q];
    const G=this.g=new THREE.Group();G.name='home';const b=new Batch(),x0=X(O),z0=Z(Q),bx=(w,h,d,x,y,z,c,e=25)=>b.box(w,h,d,x0+x,Y0+y,z0+z,c,e);
    bx(HW+.24,.26,HD+.12,HW/2+.06,-.28,HD/2-.03,'#d9d4c8');bx(HW,.018,HD,HW/2,-.018,HD/2,S.f,0);for(let z=.23;z<HD;z+=.23)bx(HW,.002,.007,HW/2,.0,z,'#8a6d50',0);for(let j=0;j<20;j++)for(const o of[0,2.8])bx(.007,.002,.23,(j*1.37%2.7)+o+.05,.0,j*.23+.115,'#8a6d50',0);
    const H_=2.72,[a,e,y]=S.win,top=2.38;bx(a+.0,H_,.12,a/2,0,-.06,S.w,0);bx(HW+.12-e,H_,.12,(HW+.12+e)/2,0,-.06,S.w,0);bx(e-a,y,.12,(a+e)/2,0,-.06,S.w,0);bx(e-a,H_-top,.12,(a+e)/2,top,-.06,S.w,0);bx(.12,H_,HD,HW+.06,0,HD/2,S.w,0);
    bx(HW+.14,.05,.14,HW/2+.06,H_,-.06,'#fbfaf5');bx(.14,.05,HD+.02,HW+.06,H_,HD/2,'#fbfaf5');bx(HW,.08,.014,HW/2,0,.008,'#fbfaf5',0);bx(.014,.08,HD,HW-.008,0,HD/2,'#fbfaf5',0);
    for(const x of[a,e])bx(.05,top-y,.1,x,y,-.05,'#fbfaf5');for(const q of[y,top-.05])bx(e-a,.05,.1,(a+e)/2,q,-.05,'#fbfaf5');const m=Math.max(1,Math.round((e-a)/1.5));for(let i=1;i<m;i++)bx(.035,top-y,.05,a+(e-a)*i/m,y,-.06,'#fbfaf5');
    /* 커튼 */const cu=['#e9e2d5','#dfe5dc','#e8dcd2'][n%3];for(const[x,s]of[[a-.02,1],[e+.02,-1]])for(let i=0;i<4;i++)bx(.09,top-.05,.05,x+s*i*.085-s*.1,.08,.05+i%2*.02,cu,0);bx(e-a+.5,.025,.025,(a+e)/2,top+.06,.06,'#b9a58a',0);
    /* 그림 액자 */if(n%3!==1){const z=n%2?3.7:1.9;bx(.03,.62,.46,HW-.016,1.45,z,'#a78358');bx(.012,.5,.34,HW-.034,1.51,z,'#fbfaf5',0);bx(.012,.2,.2,HW-.042,1.62,z,['#c97b5f','#5f7f7a','#d9a95c','#8fa9a2'][n%4],0)}
    G.add(b.build());const sky=new THREE.Mesh(new THREE.PlaneGeometry(e-a,top-y),new THREE.MeshBasicMaterial({map:outlook(S.v,night,n,(e-a)/(top-y))}));sky.position.set(x0+(a+e)/2,Y0+(y+top)/2,z0-.1);G.add(sky);this.sky=sky;
    within(L,()=>{const f=bake(L.filter(i=>!ROLL[i.t]),null),c=chairs('h',L.filter(i=>ROLL[i.t]&&(SL.delete(i.id),1)),null);f.position.y=c.position.y=Y0;G.add(f,c);this.map=homeLamps()});
    this.grid=homeGrid(local);this.A=chores(local,this.grid);
    const own=fitsOf(this.who.f),sp={...this.who,...FITS[own[hashOf(p.id)%own.length]],shoe:'bare',hat:'none'},q=this.man=new Person(sp);q.solo=q.inn=true;q.id=p.id;q.tr=p.tr;q.under=new Under(.36,1.62);G.add(q.g,q.under.a,q.under.b);
    G.traverse(o=>{o.castShadow=false;o.receiveShadow=false});G.visible=false;scene.add(G);this.pick(p);this.put(this.now)}
  pick(p){let W=homeWish(p,this.A);if(!W.length)W=this.A;let a=W[rnd()*W.length|0];for(let k=0;k<4&&a===this.now&&a.k!=='bed';k++)a=W[rnd()*W.length|0];this.now=a;this.left=a.k==='bed'?1e9:35+rnd()*45}
  world(p){return[X(p[0]+this.O[0]),Z(p[1]+this.O[1])]}
  /* 처음 비출 때는 이미 하고 있는 모습 */
  put(a){const q=this.man,[x,z]=this.world(a.p);q.g.position.set(x,Y0+.012,z);q.soles=null;q.path=null;if(a.seat){this.sit(a,true)}else{q.sitK=0;q.mode={cook:'brew'}[a.k]||a.k;q.g.rotation.y=q.face0=a.a}}
  sit(a,now){const q=this.man;q.seat=a.seat;q.fk=null;q.sitK=0;q.exit=[a.p[0]+this.O[0],a.p[1]+this.O[1]];within(this.L,()=>{q.cs=null;const S_=q.seatAt();q.takeChair(byId(a.seat.id),now);q.tb=S_.rim||a.type?0:q.board_(byId(a.seat.id).t==='tonet'?{...S_,x:X(byId(a.seat.id).x),z:Z(byId(a.seat.id).z)}:S_);q.a0=now?S_.a:q.g.rotation.y});if(now){q.sitK=1;q.soles=null;q.rg=3}q.mode='sit';q.desk=!!a.type;q.act.k=a.type?'type':'phone';q.act.t=6}
  start(a){const q=this.man,w=this.grid.way([q.g.position.x+11-this.O[0],q.g.position.z+13-this.O[1]],a.p);q.face0=null;if(!w){this.put(a);return}q.path=w.map(p=>this.world(p));q.i=1;q.mode='walk';this.going=a}
  run(dt,t,p){const q=this.man,K=THREE.MathUtils;
    if(!q.path&&!this.leave){this.left-=dt;const bed=this.now.k==='bed',due=bed?!drowsy({...p,duty:null,away:false}):this.left<=0||drowsy({...p,duty:null,away:false});if(due&&!p.info?.call){const old=this.now;this.pick(p);if(this.now!==old){if(q.mode==='sit'){within(this.L,()=>q.rise());q.mode='up';this.leave=true}else{q.mode='idle';this.start(this.now)}}}}
    if(this.leave&&q.sitK<=0&&!q.cs){this.leave=false;q.seat=null;this.start(this.now)}
    if(q.path){const[x,z]=q.path[Math.min(q.i,q.path.length-1)],dx=x-q.g.position.x,dz=z-q.g.position.z,d=Math.hypot(dx,dz),last=q.i>=q.path.length-1;let a=Math.atan2(dx,dz)-q.g.rotation.y;a=Math.atan2(Math.sin(a),Math.cos(a));if(d<(last?.05:.12)){if(last){q.path=null;const g=this.going;q.v*=.4;if(g.seat)this.sit(g);else{q.mode={cook:'brew'}[g.k]||g.k;q.face0=g.a}}else q.i++}
      else{q.w+=(K.clamp(a*3.6,-2.3,2.3)-q.w)*Math.min(1,dt*6);q.g.rotation.y+=q.w*dt;const want=.86*Math.max(.04,Math.cos(Math.min(1.53,Math.abs(a)*1.25)))*(last?K.clamp(d*1.8,.25,1):1);q.v+=K.clamp(want-q.v,-dt*3.4,dt*1.7);const s=Math.min(d,q.v*dt);q.g.position.x+=dx/d*s;q.g.position.z+=dz/d*s}}
    if(q.mode!=='sit'&&q.sitK<=0)q.g.position.y=Y0+.012;
    q.tel=!!p.info?.call;within(this.L,()=>q.tick(dt,t));
    q.under.on(q.g.position,1-q.sitK,q.k,true);q.under.b.visible=false}
  get text(){const q=this.man;return q.path||this.leave?'걸어가는 중':this.now.text}
  off(){scene.remove(this.g);drop(this.g);this.map.dispose();this.sky.material.map.dispose()}}
/* 집의 등불 그림 */
function homeLamps(){const N=512,W=56,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),px=v=>(v+17)/W*N,pz=v=>(v+9)/W*N;g.fillStyle='#000';g.fillRect(0,0,N,N);g.globalCompositeOperation='lighter';const L=[...items.filter(i=>T[i.t].lamp).flatMap(i=>T[i.t].lamp.map(([x,z,y,r,k,s])=>{const q=spin({x,z},i.x,i.z,i.a);return[q.x,q.z,r,k,s*.72]})),[11,13,7,'#ffd6a4',.62]];
  for(const[x,z,r,k,s]of L){const f=g.createRadialGradient(px(x),pz(z),0,px(x),pz(z),r/W*N),C=new THREE.Color(k).getStyle(),a=v=>C.replace('rgb','rgba').replace(')',`,${v*s})`);f.addColorStop(0,a(.92));f.addColorStop(.35,a(.66));f.addColorStop(.7,a(.28));f.addColorStop(1,a(0));g.fillStyle=f;g.fillRect(0,0,N,N)}
  const t=new THREE.CanvasTexture(c);t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;return t}
function homeFor(p){const night=U.on.value>.5,sp=people[folk.indexOf(p)];if(!HOUSE1||HOUSE1.id!==p.id||HOUSE1.night!==night||HOUSE1.who!==sp){HOUSE1?.off();HOUSE1=new Homey(p)}return HOUSE1}
/* 집만 남기고 그림 */
function homeShot(p,dt,paint_){const H=homeFor(p);for(let k=0;k<2;k++)H.run(dt/2,NOW+dt*k/2,p);const was=scene.children.filter(o=>o!==H.g&&!o.isLight&&o.visible);for(const o of was)o.visible=false;const keep=[U.lm1.value,U.deep.value,scene.background,renderer.shadowMap.needsUpdate];U.lm1.value=H.map;U.deep.value=0;scene.background=new THREE.Color(H.night?'#2b3038':'#ece9df');renderer.shadowMap.needsUpdate=false;H.g.visible=true;H.sky.material.color.setScalar(1);
  try{paint_()}finally{H.g.visible=false;for(const o of was)o.visible=true;[U.lm1.value,U.deep.value,scene.background]=keep;renderer.shadowMap.needsUpdate=keep[3]}}
