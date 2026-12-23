/* 사옥 층 화면 — 1층·2층·3층·옥상을 CCTV 네 대처럼 나란히 보여 줌. 직원은 정해진 부서 방 없이 빈자리에 앉아 일하고, 계단으로 층을 오르내림.
   책상이 하나뿐인 방만 지정석. 바닥·벽·계단·의자 자리는 층 그림(2000x1333)에서 잰 점이고, 걷는 거리와 가구는 미터로 계산 */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanHouse=api;})(globalThis,function(root){
'use strict';
const F=()=>root.PartisanFurniture||require('./furniture.js'),DIR=[[1,0],[0,1],[-1,0],[0,-1]],lerp=(a,b,t)=>a+(b-a)*t,CUT=[40,40,1940,1280];   // 그림 파일은 원본의 이 자리를 자른 것
const AX={o:[1000,0],u:[68,40],v:[-58,48],z:66},TOP={o:[0,0],u:[66,0],v:[0,60],z:54};
const toUV=(ax,x,y)=>{const [a,c]=ax.u,[b,d]=ax.v,D=a*d-b*c,X=x-ax.o[0],Y=y-ax.o[1];return [(d*X-b*Y)/D,(a*Y-c*X)/D];};
/* 층 하나. area 걸을 수 있는 바닥, block 막힌 곳, occ 앞을 가리는 벽과 붙박이 가구(p 모양, a-b 바닥에 닿은 선, glass 유리), items 새로 놓은 가구, spots 그림에 있던 의자·소파,
   up 계단(아래→위), well 아래층에서 올라오는 곳 */
const RIGHT=[[1475,590],[1500,535],[1655,465],[1680,485],[1805,535],[1500,655],[1480,625]],FRONT=[[320,735],[600,820],[600,915],[560,930],[300,890],[322,840]];
const HALL=[[[640,492],[775,575],[850,525],[900,560],[895,655],[915,668],[872,700],[850,740],[815,770],[790,735],[822,735],[845,705],[845,610],[800,602]],[[900,655],[1000,572],[1035,522],[1085,520],[915,668]],[[885,430],[930,405],[945,345],[1110,430],[1145,452],[1060,450],[1045,530],[1000,575],[1000,470],[930,460],[925,520],[885,535]]];
const SLAB=[[880,628],[985,548],[1000,566],[897,656]];
const BIG=[[470,524],[812,742],[850,712],[790,790],[768,826],[700,845],[610,815],[318,735],[304,722]];
const occ3=[{p:[[446,412],[440,400],[560,455],[690,533],[812,603],[822,598],[834,605],[837,700],[817,732],[462,508]],a:[462,508],b:[817,732],stair:1},
 {p:[[629,284],[801,379],[812,386],[878,425],[880,522],[865,528],[755,458],[740,365],[620,292]],a:[640,420],b:[865,528]},{p:[[878,545],[985,462],[998,470],[998,563],[895,650],[880,642]],a:[895,650],b:[998,563]},
 {p:[[1037,420],[1058,404],[1136,448],[1427,610],[1462,580],[1476,588],[1415,640],[1418,760],[1335,695],[1133,583],[1133,500],[1060,520],[1037,520]],a:[1048,520],b:[1420,735]},
 {p:[[305,735],[600,825],[602,915],[322,845]],a:[322,848],b:[602,918],glass:1},{p:[[600,818],[745,868],[890,995],[735,970],[602,915]],a:[602,918],b:[890,1000]},{p:[[1475,585],[1668,395],[1650,490],[1480,630]],a:[1475,632],b:[1655,490],glass:1},{p:[[943,248],[983,262],[983,362],[945,345]],a:[945,350],b:[983,362]}];
const TERRACE=[['round',440,893,1,{r:.27}],['round',1640,565,1,{r:.4}]];
const FLOORS=[
 {id:1,name:'1층',pic:'floor_1.webp',ax:AX,up:[[828,556],[752,414]],
  area:[[[715,602],[800,582],[862,532],[942,594],[1035,524],[1060,502],[1110,482],[1300,592],[1345,562],[1350,602],[1092,790],[830,612],[800,640],[745,640]],[[1165,415],[1200,395],[1425,505],[1455,525],[1345,605],[1300,595],[1338,560]],[[1036,532],[1075,505],[1082,468],[955,394],[945,262],[895,292],[912,362],[918,445],[900,470],[940,492],[1030,448]],[[945,262],[895,292],[912,300],[915,365],[949,330],[966,300],[1005,286]],[[828,335],[895,368],[918,372],[915,388],[870,402],[845,405],[800,425],[760,385],[790,350]],[[540,602],[690,610],[745,600],[800,690],[880,735],[690,880],[430,835],[440,700],[410,690],[520,570]]],
  block:[[[1020,732],[1200,585],[1245,625],[1080,790]],[[1100,478],[1165,440],[1335,545],[1303,592]],[[760,385],[805,362],[846,392],[795,425]],[[935,490],[1018,440],[1028,452],[948,502]]],
  occ:[{p:[[795,607],[820,597],[832,606],[1092,797],[1092,900],[1070,895],[800,685]],a:[800,687],b:[1080,870]},{p:[[1075,815],[1338,585],[1352,592],[1348,650],[1092,900]],a:[1092,900],b:[1348,650]},{p:[[1020,730],[1198,583],[1240,608],[1238,650],[1085,785]],a:[1060,790],b:[1240,655]},
   {p:[[930,505],[1035,437],[1035,520],[942,592],[932,588]],a:[942,592],b:[1035,520]},{p:[[688,347],[930,497],[942,505],[942,590],[930,585],[782,500],[742,415],[660,352]],a:[700,450],b:[935,588]},{p:[[822,262],[910,300],[912,362],[900,370],[828,333]],a:[828,335],b:[905,370]},{p:[[830,425],[905,362],[918,368],[918,442],[895,462],[842,430]],a:[880,470],b:[918,442]},
   {p:[[950,325],[967,320],[967,300],[1085,360],[1085,455],[978,410],[950,400]],a:[950,400],b:[1085,465]},{p:[[930,465],[1005,408],[1020,415],[1018,445],[948,495],[932,488]],a:[948,497],b:[1018,447]},{p:[[1010,268],[1130,328],[1128,370],[1085,360],[1010,310]],a:[1010,312],b:[1130,372]},
   {p:[[1100,420],[1130,398],[1338,512],[1332,560],[1305,590],[1298,585],[1298,535],[1112,432],[1108,472],[1100,475]],a:[1100,480],b:[1305,590]},{p:[[1205,545],[1235,540],[1270,560],[1272,590],[1250,605],[1250,640],[1238,640],[1240,605],[1205,590]],a:[1230,640],b:[1255,640]},{p:[[682,880],[885,715],[938,745],[938,780],[745,912]],a:[745,912],b:[938,780]},
   {p:[[757,381],[810,350],[846,370],[846,385],[838,400],[795,420]],a:[792,427],b:[846,397]},{p:[[328,670],[430,700],[425,775],[350,750]],a:[350,752],b:[425,777]}],
  items:[['bench',1006,646,0,{w:2.4,n:2,zone:'hall'}],['desk',962,298,3,{w:.9,k:'green',fix:'tester',zone:'rooms',chair:'blue'}],['mac',803,396,0,{k:'pink'}],['round',712,776,1,{r:.36,use:'rest',zone:'yard'}]],
  spots:[{x:768,y:364,d:0,fix:'sec',zone:'rooms',mac:1},...[[1128,510],[1182,540]].map(([x,y])=>({x,y:y+2,d:3,h:.68,use:'rest',zone:'kitchen'})),...[[500,602],[463,646]].map(([x,y])=>({x,y,d:0,h:.42,use:'rest',zone:'yard'}))]},
 {id:2,name:'2층',pic:'floor_2.webp',ax:AX,up:[[812,554],[706,408]],well:[652,498],
  area:[...HALL,BIG,[[805,282],[830,277],[940,340],[945,362],[925,352],[870,322],[815,292]],[[1030,392],[1118,442],[1200,398],[1240,355],[1290,335],[1610,478],[1480,595],[1427,625],[1060,440]],RIGHT,FRONT,[[835,275],[945,187],[1055,225],[985,262],[985,345],[945,345]]],
  block:[SLAB,[[555,655],[690,565],[702,668],[575,766]],[[1232,455],[1285,418],[1490,525],[1440,562]],[[1200,478],[1210,470],[1335,545],[1325,555]],[[675,680],[725,680],[725,712],[675,712]]],
  occ:[...occ3,{p:[[550,657],[683,557],[700,567],[700,665],[577,761],[563,752]],a:[575,762],b:[700,665]},{p:[[838,345],[905,310],[935,318],[935,395],[885,425],[868,410],[826,385]],a:[868,440],b:[935,400]},{p:[[705,312],[748,280],[855,335],[812,372]],a:[770,372],b:[860,338]},
   {p:[[1275,358],[1495,475],[1495,483],[1478,490],[1478,525],[1440,560],[1432,555],[1435,525],[1220,408],[1224,400]],a:[1240,455],b:[1440,560]},{p:[[1205,413],[1330,480],[1325,550],[1203,480]],a:[1203,480],b:[1325,550]},{p:[[1328,478],[1355,488],[1373,500],[1370,530],[1350,548],[1328,512]],a:[1320,565],b:[1375,560]},{p:[[1378,506],[1412,518],[1428,530],[1425,560],[1405,578],[1378,545]],a:[1370,592],b:[1430,590]}],
  items:[['bench',452,652,0,{w:2.6,n:2,zone:'big'}],['desk',694,772,1,{w:1.3,k:'blue',fix:'lead',zone:'big',chair:'green'}],['mac',782,338,1,{k:'yellow'}],['round',928,240,1,{r:.34,use:'rest',zone:'terrace'}],...TERRACE],
  spots:[{x:826,y:296,d:1,fix:'audit',zone:'study',mac:1},...[[1310,412],[1365,440],[1419,468],[1474,496]].map(([x,y])=>({x,y,d:1,use:'meet',zone:'meet'})),...[[1350,537],[1402,564]].map(([x,y])=>({x,y,d:3,use:'meet',zone:'meet'})),...[[1262,352,1],[1222,382,0],[1178,424,0],[1548,476,1],[1532,522,2],[1492,556,2],[1452,592,3]].map(([x,y,d])=>({x,y,d,stand:1,use:'stand',zone:'meet'}))]},
 {id:3,name:'3층',pic:'floor_3.webp',ax:AX,up:[[812,554],[706,408]],well:[652,498],
  area:[...HALL,BIG,[[800,272],[940,345],[945,362],[920,397],[915,322],[860,360],[800,395],[715,335]],[[1030,392],[1118,442],[1200,398],[1240,395],[1285,392],[1338,415],[1465,480],[1470,512],[1500,535],[1472,578],[1427,625],[1060,440]],RIGHT,FRONT,[[850,290],[835,272],[945,188],[1036,216],[985,248],[985,345],[945,345]]],
  block:[SLAB],
  occ:[...occ3,{p:[[801,379],[908,304],[921,310],[921,404],[865,440],[812,385]],a:[865,440],b:[921,404]},{p:[[828,180],[945,245],[945,345],[828,278]],a:[828,280],b:[945,346],glass:1}],
  items:[['bench',588,682,1,{w:4.2,n:3,zone:'big'}],['desk',800,340,1,{w:1.1,k:'pink',fix:'risk',zone:'small',chair:'pink'}],['desk',1296,484,1,{w:1.5,c:'oak',k:'green',fix:'boss',zone:'live',chair:'black'}],['round',936,226,1,{r:.3,use:'rest',zone:'terrace'}],...TERRACE],
  spots:[[1410,414],[1476,446]].map(([x,y])=>({x,y,d:1,h:.42,use:'rest',zone:'live'}))},
 {id:4,name:'옥상',pic:'floor_4.webp',ax:TOP,doors:[[966,778],[760,424]],
  area:[[[930,772],[1000,772],[1110,785],[1110,965],[1200,968],[785,1165],[735,1190],[690,1050],[935,1050]],[[585,335],[1365,300],[1320,455],[1005,452],[1000,432],[585,432]]],block:[],
  occ:[{p:[[658,780],[925,780],[925,1040],[658,1040]],a:[600,3000],b:[1000,3000]}],items:[['round',1010,900,0,{r:.42,use:'rest',zone:'roof'}]],
  spots:[...[[652,336],[779,325],[907,313],[1033,302],[1161,291],[1289,280]].map(([x,y])=>({x,y,d:1,h:.34,use:'rest',zone:'roof'})),...[[868,1122],[968,1074]].map(([x,y])=>({x,y,d:3,h:.4,use:'rest',zone:'roof'}))]}];
const inside=(p,x,y)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[d,e]=p[j];if(b>y!==e>y&&x<(d-a)*(y-b)/(e-b)+a)c=!c;}return c;};
// 그 자리가 벽 뒤인지: 발이 벽 밑선보다 위면 뒤
const behind=(o,x,y)=>{const [a,b]=[o.a,o.b],t=(x-a[0])/(b[0]-a[0]||1);return y<a[1]+(b[1]-a[1])*t;};
// ── 자리: 가구에서 나온 의자와 그림 속 의자를 모두 모음
const G=.17;
for(const f of FLOORS){f.items=f.items.map(([n,x,y,d,o={}])=>[n,...toUV(f.ax,x,y),d,o]);f.furn=[...f.items];f.seats=[];
 const seat=s=>f.seats.push({h:.44,...s,floor:f.id,id:`${f.id}-${f.seats.length}`});
 f.items.forEach(([n,u,v,d,o],item)=>{const [a,b]=DIR[d],at=(x,y,q,more)=>{const U=u+a*x-b*y,V=v+b*x+a*y;f.furn.push(['chair',U,V,q,{c:o.chair}]);seat({u:U,v:V,d:q,zone:o.zone,...more});};
  if(n==='desk')at(-.6,0,d,{fix:o.fix,mac:1,item,side:-1,y:0});
  if(n==='bench')for(let i=0;i<o.n;i++)for(const s of [-1,1]){const y=(i-(o.n-1)/2)*o.w/o.n;at(s*.78,y,s<0?d:(d+2)%4,{use:'work',mac:1,item,side:s,y});}
  if(n==='round')for(const s of [-1,1])at(s*(o.r+.3),0,s<0?d:(d+2)%4,{use:'rest',zone:o.zone||'terrace'});});
 for(const s of f.spots){const [u,v]=toUV(f.ax,s.x,s.y);seat({...s,u,v});}
 // 앞뒤 차례. 긴 책상은 가운데 점만으로는 끝자리와 앞뒤가 어긋나, 책상의 어느 쪽에 있는지로 정함
 const long=f.items.filter(i=>i[0]==='bench').map(i=>[F().foot(i),i[1]+i[2]]);f.depth=(u,v)=>{const k=u+v;for(const [[a,b,c,d],m] of long){if(u<a-1.3||u>b+1.3||v<c-1.3||v>d+1.3)continue;if((u<=a||v<=c)&&k>=m)return m-.5+k*.01;if((u>=b||v>=d)&&k<=m)return m+.2+k*.01;}return k;};
 f.at=(u,v,z=0)=>F().P(f.ax,u,v,z);f.uv=(x,y)=>toUV(f.ax,x,y);}
const SEATS=FLOORS.flatMap(f=>f.seats),floorOf=id=>FLOORS[id-1];
// ── 길: 막힌 칸을 피해 가장 짧은 길을 찾고 곡선으로 다듬음
function grid(f){if(f.grid)return f.grid;const P=f.area.flat().map(([x,y])=>f.uv(x,y)),u0=Math.min(...P.map(p=>p[0]))-G,v0=Math.min(...P.map(p=>p[1]))-G,n=Math.ceil((Math.max(...P.map(p=>p[0]))-u0)/G)+2,m=Math.ceil((Math.max(...P.map(p=>p[1]))-v0)/G)+2,ok=new Uint8Array(n*m),feet=f.items.filter(i=>i[0]!=='mac').map(F().foot);
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){const u=u0+(i+.5)*G,v=v0+(j+.5)*G,[x,y]=f.at(u,v);if(f.area.some(p=>inside(p,x,y))&&!f.block.some(p=>inside(p,x,y))&&!feet.some(([a,b,c,d])=>u>a-.12&&u<b+.12&&v>c-.12&&v<d+.12))ok[i*m+j]=1;}
 return f.grid={u0,v0,n,m,ok};}
const cell=(g,u,v)=>[Math.floor((u-g.u0)/G),Math.floor((v-g.v0)/G)],free=(g,i,j)=>i>=0&&j>=0&&i<g.n&&j<g.m&&g.ok[i*g.m+j]===1,mid=(g,i,j)=>[g.u0+(i+.5)*G,g.v0+(j+.5)*G];
function near(g,u,v){const [a,b]=cell(g,u,v);if(free(g,a,b))return [a,b];for(let r=1;r<14;r++){let best=null,bd=1e9;for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)if(Math.max(Math.abs(i),Math.abs(j))===r&&free(g,a+i,b+j)){const d=i*i+j*j;if(d<bd){bd=d;best=[a+i,b+j];}}if(best)return best;}return null;}
function route(f,a,z){const g=grid(f),s=near(g,...a),e=near(g,...z);if(!s||!e)return null;const {m}=g,S=s[0]*m+s[1],E=e[0]*m+e[1],cost=new Float32Array(g.n*m).fill(1e9),from=new Int32Array(g.n*m).fill(-1),heap=[],h=p=>Math.hypot((p/m|0)-e[0],p%m-e[1]);
 const push=(p,k)=>{let i=heap.push([k,p])-1;while(i){const q=(i-1)>>1;if(heap[q][0]<=heap[i][0])break;[heap[q],heap[i]]=[heap[i],heap[q]];i=q;}},pop=()=>{const r=heap[0],l=heap.pop();if(heap.length){heap[0]=l;for(let i=0;;){let c=2*i+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[i][0]<=heap[c][0])break;[heap[c],heap[i]]=[heap[i],heap[c]];i=c;}}return r[1];};
 cost[S]=0;push(S,h(S));while(heap.length){const p=pop();if(p===E)break;const i=p/m|0,j=p%m;for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)if((x||y)&&free(g,i+x,j+y)&&(!x||!y||free(g,i+x,j)&&free(g,i,j+y))){const q=(i+x)*m+j+y,d=cost[p]+Math.hypot(x,y);if(d<cost[q]-1e-4){cost[q]=d;from[q]=p;push(q,d+h(q));}}}
 if(cost[E]>1e8)return null;const pts=[];for(let p=E;p>=0;p=from[p])pts.unshift(mid(g,p/m|0,p%m));
 const see=(p,q)=>{const k=Math.ceil(Math.hypot(p[0]-q[0],p[1]-q[1])/.07);for(let t=0;t<=k;t++)if(!free(g,...cell(g,lerp(p[0],q[0],t/k||0),lerp(p[1],q[1],t/k||0))))return false;return true;};
 const out=[pts[0]];for(let i=0;i<pts.length-1;){let j=pts.length-1;while(j>i+1&&!see(pts[i],pts[j]))j--;out.push(pts[j]);i=j;}return track([a,...out,z],2);}
function track(way,soft=0){way=way.filter((p,i)=>!i||Math.hypot(p[0]-way[i-1][0],p[1]-way[i-1][1])>.03);if(way.length<2)way=[way[0],[way[0][0]+.001,way[0][1]]];for(let r=0;r<soft;r++)way=way.flatMap((p,i)=>i===0||i===way.length-1?[p]:[[lerp(p[0],way[i-1][0],.2),lerp(p[1],way[i-1][1],.2)],[lerp(p[0],way[i+1][0],.2),lerp(p[1],way[i+1][1],.2)]]);
 const len=[0];for(let i=1;i<way.length;i++)len.push(len[i-1]+Math.hypot(way[i][0]-way[i-1][0],way[i][1]-way[i-1][1]));return {way,len,all:len.at(-1),i:0};}
const along=(r,s)=>{while(r.i<r.len.length-2&&r.len[r.i+1]<s)r.i++;const i=r.i,t=Math.min(1,(s-r.len[i])/Math.max(1e-6,r.len[i+1]-r.len[i]));return [lerp(r.way[i][0],r.way[i+1][0],t),lerp(r.way[i][1],r.way[i+1][1],t)];};
// 층을 넘는 길: 계단까지 걷고, 오르거나 내려가고, 다음 층에서 다시 걸음. 못 가면 null
function journey(a,z){const legs=[];let n=a.floor,at=[a.u,a.v];const walk=(to,o={})=>{const r=route(floorOf(n),at,to);if(!r)return false;legs.push({floor:n,r,...o});at=to;return true;},door=t=>{const f=floorOf(4);return f.doors.map(p=>f.uv(...p)).sort((p,q)=>Math.hypot(p[0]-t[0],p[1]-t[1])-Math.hypot(q[0]-t[0],q[1]-t[1]))[0];};let into=false;
 while(n!==z.floor){const f=floorOf(n),climb=k=>track(floorOf(k).up.map(p=>floorOf(k).uv(...p)));
  if(n<z.floor){const s=climb(n);if(!walk(s.way[0],{into}))return null;legs.push({floor:n,r:s,stair:true,out:true});n++;at=n===4?door([z.u,z.v]):floorOf(n).uv(...floorOf(n).well);into=true;}
  else{if(!walk(n===4?door(at):f.uv(...f.well),{into,out:true}))return null;n--;const s=climb(n);legs.push({floor:n,r:track([...s.way].reverse()),stair:true,into:true});at=s.way[0];into=false;}}
 return walk([z.u,z.v],{into})?legs:null;}
// 말풍선. 걷는 동안에는 감추고, 서로 겹치면 위로 비켜 줌
function talk(el,esc){let list=[],html='';return {set(a){list=a;const next=a.map(p=>`<span class="hq-bub${p.on?' on':''}${p.text?'':' name'}" data-say="${esc(p.id)}"><b>${esc(p.name)}</b>${p.text?`<i>${esc([...p.text].slice(0,40).join(''))}${[...p.text].length>40?'…':''}</i>`:''}</span>`).join('');if(next!==html){html=next;el.innerHTML=next;}},
 move(at){const put=[],W=el.clientWidth;[...el.children].forEach((b,i)=>{const p=at(list[i].id);b.hidden=!p;if(!p)return;const w=b.offsetWidth,h=b.offsetHeight,X=Math.max(w/2+2,Math.min(W-w/2-2,p.x));let y=p.y-h-4;for(const q of [...put].sort((a,c)=>c.y-a.y))if(Math.abs(q.x-X)<(q.w+w)/2+2&&y<q.y+q.h&&y+h>q.y)y=q.y-h-2;put.push({x:X,y,w,h});const t=`translate(${Math.round(X-w/2)}px,${Math.round(y)}px)`;if(b.style.transform!==t)b.style.transform=t;});}};}
// 회의 상태(누가 회의실에 있는지)는 staff.js 가 office.js 를 거쳐 알려 줌
let world=null,meet={goals:{},h:null};const MEET={lead:1,chart:0,flow:2,scout:3,risk:4,sec:5};
function lobby(h,plan){let st={waiting:{}};meet={goals:plan(st),h};h.canvas.look=()=>{const l=world?.look()||{};return Object.fromEntries(Object.keys(meet.goals).filter(id=>l[id]).map(id=>[id,{...l[id],at:meet.goals[id].at,bubble:meet.goals[id].bubble||''}]));};return {set(n){st=n;meet.goals=plan(st);world?.wake();},looks(){world?.wake();}};}
/* o:{host, esc, open(id), zoom(층|0)} · set({people:[{id,name,work,text,on,rest,by}], night}) */
function create(o){const A=root.PartisanArt,still=matchMedia('(prefers-reduced-motion:reduce)'),who={},trips={};let st={people:[]},seen=false,on=false,last=0,tick=0,zoom=0,moved=0,born=performance.now();
 o.host.innerHTML=FLOORS.map(f=>`<div class="hq-level" data-floor="${f.id}"><canvas class="hq-base"></canvas><canvas class="hq-live" role="img" aria-label="${f.name}"></canvas><span class="hq-bubs"></span><button type="button" class="hq-cam" data-zoom="${f.id}"><b>${f.name}</b></button></div>`).join('');
 const V=FLOORS.map(f=>{const el=o.host.querySelector(`[data-floor="${f.id}"]`),[base,live]=el.querySelectorAll('canvas');return {f,el,base,live,g:live.getContext('2d'),talk:talk(el.querySelector('.hq-bubs'),o.esc),k:0,built:[],lit:''};});
 const person=id=>st.people.find(p=>p.id===id),used=not=>new Set(Object.entries(who).filter(([id])=>id!==not).map(([,w])=>w.seat?.id)),pickOf=l=>l[Math.floor(Math.random()*l.length)];
 // 고를 자리: 회의면 회의실, 점심이면 쉬는 자리, 지정석이 있으면 그 자리, 아니면 빈 책상(가끔 테라스나 바)
 function choose(id,p,mode,now){const t=used(id),open=u=>SEATS.filter(s=>s.use===u&&!t.has(s.id)&&s.id!==now?.id);
  if(mode==='meet'){const q=meet.goals[id],a=SEATS.filter(s=>s.use===(q.at==='stand'?'stand':'meet'));return a[(q.at==='stand'?q.slot:MEET[id]??0)%a.length];}
  if(mode==='rest')return pickOf(open('rest'))||now;const own=SEATS.find(s=>s.fix===id);if(own)return own;const w=open('work'),r=open('rest').filter(s=>s.zone!=='roof'||s.item!=null),a=w.length&&(Math.random()<.72||!r.length)?w:r,other=a.filter(s=>s.floor!==now?.floor);const l=other.length&&Math.random()<.6?other:a,crowd=s=>Object.values(who).filter(w=>w.to?.floor===s.floor).length,x=pickOf(l),y=pickOf(l);return (x&&crowd(y)<crowd(x)?y:x)||now||SEATS.find(s=>s.use==='stand'&&!t.has(s.id))||SEATS[0];}
 // 옆에 가서 서는 자리: 그 사람 둘레의 빈 바닥
 function beside(id,to){const w=who[to];if(!w)return null;const s=w.seat||w,f=floorOf(s.floor),g=grid(f);for(const r of [.95,1.2,1.5,.75])for(let k=0;k<8;k++){const a=k*Math.PI/4+(id.length%3),u=s.u+Math.cos(a)*r,v=s.v+Math.sin(a)*r;if(!free(g,...cell(g,u,v))||Object.entries(who).some(([x,q])=>x!==id&&q.floor===s.floor&&Math.hypot((q.to?.u??q.u)-u,(q.to?.v??q.v)-v)<.6))continue;const du=s.u-u,dv=s.v-v;return {floor:s.floor,u,v,d:Math.abs(du)>Math.abs(dv)?du>0?0:2:dv>0?1:3,stand:1};}return null;}
 const poseOf=s=>s.stand?s.d<2?'talk':'back':s.d<2?'sit':'type',sits=p=>p==='sit'||p==='type',px=(f,u,v)=>[f.ax.u[0]*u+f.ax.v[0]*v,f.ax.u[1]*u+f.ax.v[1]*v];
 // 앞모습 그림은 오른쪽 앞을, 뒷모습 그림은 왼쪽 뒤를 봄
 const flipOf=(x,pose)=>(pose==='back'||pose==='type')?x>0:x<0,face=s=>{const [x]=px(floorOf(s.floor),...DIR[s.d]);return flipOf(x||(s.d===1?-1:1),poseOf(s));};
 const settle=(w,s)=>Object.assign(w,{floor:s.floor,u:s.u,v:s.v,to:s,legs:null,done:0,speed:0,pose:poseOf(s),flip:face(s),alpha:1,walk:0,hx:undefined});
 function go(w,s){const l=still.matches||!seen?null:journey(w,s);w.to=s;if(!l)return void settle(w,s);w.legs=l;w.done=0;w.speed=0;}
 function goalOf(id,p){const q=meet.goals[id];if(q&&(q.at==='seat'||q.at==='stand'))return 'meet';if(p.by)return 'by:'+p.by;if(trips[id]&&trips[id].step!=='back')return 'visit';return p.rest?'rest':'work';}
 function plan(now){const list=[...st.people];if(meet.goals.chief?.at==='stand')list.push({id:'chief',name:'고다온',work:false,text:''});for(const id in who)if(!list.some(p=>p.id===id))delete who[id];
  for(const p of list){const {id}=p,mode=goalOf(id,p);let w=who[id];
   if(!w){const s=(mode.startsWith('by')||mode==='visit'?null:choose(id,p,mode,null))||choose(id,p,'work',null);w=who[id]={seed:[...id].reduce((a,c)=>a+c.charCodeAt(0),0)%17,step:0,mix:1,turn:1,mode,seat:s,until:now+6e4*(3+Math.random()*9)};settle(w,s);if(mode==='meet'&&seen&&id==='chief'){const f=floorOf(2);[w.u,w.v]=f.uv(...f.well);go(w,s);}continue;}
   if(w.mode!==mode){w.mode=mode;const s=mode.startsWith('by:')?beside(id,mode.slice(3)):mode==='visit'?beside(id,trips[id].to):mode==='work'&&w.home&&!used(id).has(w.home.id)?w.home:choose(id,p,mode,w.seat);if(!s){if(trips[id])delete trips[id];continue;}if(mode==='work'){w.seat=s;w.home=null;w.until=now+6e4*(5+Math.random()*9);}else{w.home??=w.seat;w.seat=s.id?s:w.seat;}go(w,s);}
   // 자리를 옮겨 다니며 일함: 몇 분에 한 번, 하던 일이 끝난 사람부터 한 명씩
   else if(mode==='work'&&!w.legs&&now>w.until&&!SEATS.some(s=>s.fix===id)){if(p.work||now-moved<9000)continue;moved=now;w.until=now+6e4*(5+Math.random()*9);const s=choose(id,p,mode,w.seat);w.seat=s;go(w,s);}
   const t=trips[id];if(t&&t.step==='go'&&w.mode==='visit'&&!w.legs){t.step='told';t.t=now;}else if(t?.step==='told'&&now-t.t>9000)t.step='back';if(t?.step==='back'&&!w.legs&&w.mode==='work')delete trips[id];}}
 function move(w,dt){if(!w.legs){w.walk=0;w.mix=Math.min(1,w.mix+dt*4);return w.mix<1;}const l=w.legs[0],f=floorOf(l.floor);if(w.floor!==l.floor){w.floor=l.floor;w.hx=undefined;}const left=l.r.all-w.done,only=w.legs.length===1,top=l.stair?.62:1.15,want=Math.min(top,only?.25+left*1.5:9,.35+w.done*2.2+(l.into||l.stair?1:0));w.speed+=(want-w.speed)*Math.min(1,dt*7);const ds=Math.min(left,w.speed*dt);w.done+=ds;const [u,v]=along(l.r,w.done),du=u-w.u,dv=v-w.v,m=Math.hypot(du,dv);
  if(m>1e-5&&m<1){const [x,y]=px(f,du/m,dv/m),q=Math.min(1,dt*12);w.hx=lerp(w.hx??x,x,q);w.hy=lerp(w.hy??y,y,q);w.step+=m/(2*A.STRIDE/.58);const first=!w.going,n=Math.hypot(w.hx,w.hy)||1,bk=!first&&Math.abs(w.hy/n)<.08?w.pose==='back':w.hy<0,pose=bk?'back':'stand',s=!first&&pose===w.pose&&Math.abs(w.hx/n)<.08?w.flip:flipOf(w.hx,pose);w.going=true;if(s!==w.flip||pose!==w.pose){w.flip=s;w.pose=pose;w.turn=0;}const k=f.ax.z/123*.654;w.stride=[w.hx/k,w.hy/k];}
  w.u=u;w.v=v;w.walk=Math.min(1,(w.walk||0)+dt*5);w.turn=Math.min(1,w.turn+dt*7);const rest=l.r.all-w.done;w.stair=!!l.stair;w.alpha=Math.min(1,l.into?.1+w.done*2.2:1,l.out?.05+rest*2.2:1);
  if(rest<.004){w.legs.shift();w.done=0;if(w.legs.length){const n=w.legs[0];[w.u,w.v]=n.r.way[0];if(n.floor!==w.floor)w.speed=.4;}else{const mix=0;settle(w,w.to);w.mix=mix;w.going=false;w.stair=false;}}
  return true;}
 function size(q){const w=q.el.clientWidth,d=Math.min(2,devicePixelRatio||1),k=w/CUT[2]*d;if(!w)return false;if(q.k===k)return true;q.k=k;q.css=w/CUT[2];q.lit='';for(const c of [q.base,q.live]){c.width=Math.round(w*d);c.height=Math.round(w*CUT[3]/CUT[2]*d);}
  // 가구를 한 번만 그려 두고, 앞에 있는 벽만큼 미리 오려 냄
  q.built=q.f.furn.flatMap((it,n)=>F().build(it,q.f.ax,k).map(b=>({...b,n})));for(const b of q.built){const [x,y]=q.f.at(b.u,b.v);b.foot=[x,y];const g=b.c.getContext('2d');g.globalCompositeOperation='destination-out';for(const c of q.f.occ)if(behind(c,x,y)){if(c.glass)g.globalAlpha=.5;path(g,c.p);g.fill();g.globalAlpha=1;}}return true;}
 const path=(g,p)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();};
 // 하루의 색. 밤에는 사람이 앉아 있는 곳만 밝음
 const tint=(L,lamp)=>{const [r,g,b]=L.tint.map((c,i)=>lerp(c,[255,236,208][i],lamp*L.night)),d=1-(r*.3+g*.59+b*.11)/255;return r+g+b<760?`rgba(${Math.round(r*.45)},${Math.round(g*.4)},${Math.round(b*.55)},${Math.min(.62,d*1.05)})`:'';};
 function floor(q,L){const im=A.pic(q.f.pic);if(!im)return;const at=Object.values(who).filter(w=>w.floor===q.f.id&&!w.legs).map(w=>q.f.at(w.u,w.v).map(Math.round)),key=[Math.round(L.ms/6e4),L.night>.05?at.join('|'):'',q.k].join();if(key===q.lit)return;q.lit=key;const c=q.base,g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.clearRect(0,0,c.width,c.height);g.imageSmoothingQuality='high';g.drawImage(im,0,0,c.width,c.height);const t=tint(L,0);if(!t)return;g.globalCompositeOperation='source-atop';g.fillStyle=t;g.fillRect(0,0,c.width,c.height);g.globalCompositeOperation='source-over';
  if(L.night>.05&&at.length){const m=A.sheet(c.width,c.height),s=m.getContext('2d');for(const [x,y] of at){const X=(x-CUT[0])*q.k,Y=(y-CUT[1]-40)*q.k,R=190*q.k,l=s.createRadialGradient(X,Y,0,X,Y,R);l.addColorStop(0,`rgba(0,0,0,${.85*L.night})`);l.addColorStop(1,'rgba(0,0,0,0)');s.fillStyle=l;s.fillRect(X-R,Y-R,2*R,2*R);}s.globalCompositeOperation='source-in';s.drawImage(im,0,0,c.width,c.height);s.globalCompositeOperation='source-atop';s.fillStyle='rgba(255,190,104,.13)';s.fillRect(0,0,c.width,c.height);g.drawImage(m,0,0);}}
 function figure(q,id,w,t){const {f,g}=q,p=person(id)||{},look=A.look(id);if(!look)return;const sit=!w.legs&&sits(w.pose),s=w.to,a=sit?.44:0,d=sit?s.d:0,[X,Y]=f.at(w.u+DIR[d][0]*a,w.v+DIR[d][1]*a),lift=sit?((s.h-.44)*f.ax.z-5*(1-A.ease(w.mix))):0,k=f.ax.z/123*.654,foot=f.at(w.u,w.v);
  const one=()=>{g.save();g.translate(X,Y-lift);if(!sit){g.fillStyle='rgba(70,35,50,.2)';g.beginPath();g.ellipse(0,0,18,8,0,0,7);g.fill();}g.scale(k*(w.walk?.72+.28*A.ease(w.turn):1),k);A.person(g,look,{pose:w.pose,flip:w.flip,t,seed:w.seed,step:w.step,walk:w.walk||0,dir:w.stride||[154,79],work:!!p.work&&sit});g.restore();
   // 화면이 없는 자리에서는 노트북
   if(sit&&!s.mac&&p.work&&s.d<2){const [b,c]=DIR[s.d],at=(y,z)=>f.at(w.u+b*.56-c*y,w.v+c*.56+b*y,s.h+z);g.fillStyle='#d3d6d8';g.strokeStyle='#5a2526';g.lineWidth=1.5;path(g,[at(-.17,.46),at(.17,.46),at(.17,.23),at(-.17,.23)]);g.fill();g.stroke();}};
  const hide=f.occ.filter(c=>(!w.stair||c.stair)&&behind(c,...foot)&&c.p.some(([x])=>x>X-70)&&c.p.some(([x])=>x<X+70)),wall=hide.filter(c=>!c.glass),glass=hide.filter(c=>c.glass),cut=l=>{for(const c of l){g.beginPath();g.rect(-9,-9,2100,1500);c.p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.clip('evenodd');}};
  g.save();g.globalAlpha=w.alpha??1;cut(wall);g.save();cut(glass);one();g.restore();for(const c of glass){g.save();path(g,c.p);g.clip();g.globalAlpha=.55*(w.alpha??1);one();g.restore();}g.restore();}
 function screen(g,{q:s,...m},t,on){const [a,b,,d]=s;g.save();g.transform(b[0]-a[0],b[1]-a[1],d[0]-a[0],d[1]-a[1],a[0],a[1]);const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};if(!on)R(.44,.4,.12,.2,'#5b6268');else if(Math.round(m.y*7)%2){let y=.55;for(let i=0;i<12;i++){const j=i+Math.floor(t*.6),e=Math.sin(j*1.7)*.12+Math.sin(j*.43)*.08;R(.07+i*.073,Math.min(y,y+e),.045,Math.abs(e)+.04,e<0?'#e2604f':'#5d9bd0');y=Math.max(.25,Math.min(.75,y+e*.7));}}else{const off=t*1.4;for(let i=0;i<5;i++)R(.1,.14+i*.16,.2+.6*Math.abs(Math.sin(i*2.3+Math.floor(off+i*.37)*1.7)),.07,['#8fc7ad','#c9d0d4','#e2b45b'][i%3]);}g.restore();}
 function draw(q,t,L){const {f,g,k,live}=q;g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.clearRect(0,0,live.width,live.height);g.setTransform(k,0,0,k,-CUT[0]*k,-CUT[1]*k);const here=Object.entries(who).filter(([,w])=>w.floor===f.id);
  const list=q.built.map(b=>[(b.name==='chair'||b.name==='back'?f.depth(b.u,b.v):b.key)-(b.name==='chair'?.3:0),()=>{g.drawImage(b.c,b.x,b.y,b.c.width/k,b.c.height/k);for(const s of b.screens){const own=here.find(([id,w])=>!w.legs&&w.to.item===b.n&&w.to.side===s.side&&Math.abs(w.to.y-s.y)<.05);if(own)screen(g,s,t,!!person(own[0])?.work);}}]);
  for(const [id,w] of here)list.push([f.depth(w.u,w.v)+(w.legs?0:w.pose==='sit'?.12:0),()=>figure(q,id,w,t)]);list.sort((a,b)=>a[0]-b[0]).forEach(x=>x[1]());
  const c=tint(L,.55);if(c){g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-atop';g.fillStyle=c;g.fillRect(0,0,live.width,live.height);g.globalCompositeOperation='source-over';}}
 const head=(q,w)=>{const s=!w.legs&&sits(w.pose),[X,Y]=q.f.at(w.u,w.v,s?1.36+w.to.h-.44:1.8);return {x:(X-CUT[0])*q.css,y:(Y-CUT[1])*q.css};};
 const VOTE=id=>{const m=meet.goals[id];return m?.at==='seat'&&m.bubble&&!['work','ask','none'].includes(m.bubble)?m.bubble:'';};
 function words(q){const here=Object.entries(who).filter(([,w])=>w.floor===q.f.id).sort((a,b)=>a[0]<b[0]?-1:1);q.talk.set(here.filter(([id,w])=>w.mode!=='meet'||id==='chief'||VOTE(id)||person(id)?.on).map(([id])=>{const p=person(id)||{id,name:'고다온',text:''},t=trips[id],vote=VOTE(id);return {id,name:p.name,on:!!p.on||!!t,text:t?.step==='told'?t.text:vote||(who[id].mode==='meet'&&!p.on?'':p.text||'')};}));q.talk.move(id=>{const w=who[id];return !w||w.legs?null:head(q,w);});}
 function frame(){on=false;if(!seen||document.hidden)return;const now=performance.now(),dt=Math.min(.09,(now-last)/1e3||.016);last=now;tick++;plan(Date.now());const L=A.light(),busy=new Set();for(const w of Object.values(who)){const a=w.floor;if(move(w,dt)){busy.add(a);busy.add(w.floor);}}
  for(const q of V){if(!q.el.clientWidth||zoom&&zoom!==q.f.id)continue;const old=q.k;if(!size(q))continue;const calm=!busy.has(q.f.id);if(calm&&old===q.k&&(tick+q.f.id*2)%(Object.values(who).some(w=>w.floor===q.f.id)?5:30))continue;floor(q,L);draw(q,(now-born)/1e3,L);words(q);}
  if(!still.matches||tick<4)start();else setTimeout(start,1000);}
 const start=()=>{if(!on){on=true;requestAnimationFrame(frame);}},wake=()=>{if(seen&&!document.hidden)start();};
 // 안 보는 동안에는 멈추고, 다시 보면 가던 곳에 이미 도착해 있음
 const back=()=>{const now=performance.now();if(now-last>4000)for(const w of Object.values(who))if(w.legs)settle(w,w.to);last=now;wake();};
 new IntersectionObserver(e=>{const v=e.at(-1).isIntersecting;if(v&&!seen){seen=true;back();}else seen=v;}).observe(o.host);document.addEventListener('visibilitychange',()=>{if(!document.hidden)back();});
 const hit=(q,e)=>{const r=q.live.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;return Object.entries(who).filter(([,w])=>w.floor===q.f.id).map(([id,w])=>{const h=head(q,w);return {id,dx:Math.abs(h.x-x),dy:y-h.y,z:w.u+w.v};}).filter(p=>p.dx<Math.max(14,26*q.css)&&p.dy>-10&&p.dy<Math.max(40,120*q.css)).sort((a,b)=>b.z-a.z||a.dx-b.dx)[0]?.id||null;};
 const show=n=>{zoom=n;o.host.dataset.zoom=n||'';for(const q of V)q.el.hidden=!!n&&n!==q.f.id;o.zoom?.(n);wake();};
 for(const q of V){q.live.addEventListener('mousemove',e=>{q.live.style.cursor=hit(q,e)?'pointer':zoom?'zoom-out':'zoom-in';});q.live.addEventListener('click',e=>{const id=hit(q,e);if(id)return o.open(id);const r=q.live.getBoundingClientRect(),x=(e.clientX-r.left)/q.css+CUT[0],y=(e.clientY-r.top)/q.css+CUT[1];if(q.f.id===2&&inside([[1275,358],[1495,475],[1440,560],[1220,408]],x,y)&&meet.h)return meet.h.table();show(zoom?0:q.f.id);});}
 o.host.addEventListener('click',e=>{const s=e.target.closest('[data-say]'),z=e.target.closest('[data-zoom]');if(s)o.open(s.dataset.say);else if(z&&z!==o.host)show(zoom?0:+z.dataset.zoom);});
 return o.host.house=world={set(n){st={...st,...n};wake();},wake,show,zoom:()=>zoom,zones:()=>[...new Set(st.people.filter(p=>p.work&&who[p.id]).map(p=>{const s=who[p.id].to;return s.zone?`${s.floor}-${s.zone}`:'';}).filter(Boolean))],
  // 새 소식을 이어받을 사람에게 직접 가서 전함
  bring(id,to,text){if(!seen||trips[id]||!who[id]||!who[to]||who[id].mode!=='work'||who[id].legs||who[to].legs)return false;trips[id]={to,text:String(text).split('\n')[0].slice(0,70),step:'go',t:Date.now()};wake();return true;},trips:()=>trips,
  look:()=>Object.fromEntries(Object.entries(who).map(([id,w])=>[id,{floor:w.floor,u:w.u,v:w.v,x:floorOf(w.floor).at(w.u,w.v)[0],y:floorOf(w.floor).at(w.u,w.v)[1],walk:!!w.legs,stair:!!w.stair,still:!w.legs,gone:false,pose:w.pose,flip:w.flip,seat:w.legs?null:w.to.id||'',zone:w.to.zone||'',mode:w.mode}]))};}
return {FLOORS,SEATS,CUT,route,journey,grid,near,inside,behind,talk,lobby,create};
});
