/* 사옥 도면 — 층 그림(2000x1333)에서 잰 바닥·벽·물·붙박이와 구역 번호(층-번호), 가구 배치, 자리, 걷는 길. 화면은 없고 계산만.
   가구는 [이름, u, v, 방향, {w,c,fix}] 이고 미터. 대표가 옮긴 배치는 partisan.house 에 저장되며 자리와 길은 배치에서 다시 만듦 */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanPlan=api;})(globalThis,function(root){
'use strict';
const F=()=>root.PartisanFurniture||require('./furniture.js'),DIR=[[1,0],[0,1],[-1,0],[0,-1]],lerp=(a,b,t)=>a+(b-a)*t,CUT=[40,40,1940,1280],KEY='partisan.house';   // 그림 파일은 원본의 이 자리를 자른 것
const AX={o:[1000,0],u:[68,40],v:[-58,48],z:66},TOP={o:[0,0],u:[66,0],v:[0,60],z:54};
const toUV=(ax,x,y)=>{const [a,c]=ax.u,[b,d]=ax.v,D=a*d-b*c,X=x-ax.o[0],Y=y-ax.o[1];return [(d*X-b*Y)/D,(a*Y-c*X)/D];};
/* 층 하나. area 걸을 수 있는 바닥, block 막힌 곳, occ 앞을 가리는 벽과 붙박이(p 모양, a-b 바닥에 닿은 선, glass 유리), items 처음 놓인 가구(그림 점), spots 그림에 있던 의자·소파,
   tops 그림 속 탁자 윗면(물건을 올릴 수 있음), water 물, places 쉬는 곳(kind), sun 해가 드는 창, up 계단(아래→위), well 아래층에서 올라오는 곳, no 구역 번호 */
// 베란다 유리문. 나가는 길은 끝 칸 하나뿐이고, 그 칸(p)이 옆 칸 쪽(by)으로 밀려 열림
const SLIDE=[{p:[[501,802],[591,831],[601,913],[513,890]],by:[-91,-26],panes:[[[311,742],[398,771],[412,859],[326,836]],[[407,773],[493,800],[504,889],[418,862]]],at:[557,901]},{p:[[1473,586],[1528,527],[1520,612],[1495,638]],by:[60,-56],panes:[[[1535,521],[1590,468],[1581,553],[1527,600]],[[1599,460],[1664,400],[1655,485],[1590,545]]],at:[1506,626]}];
const FRONT=[[512,792],[600,818],[600,918],[512,896]],FRONT2=[[322,846],[602,916],[560,930],[300,890]],RIGHT=[[1475,590],[1500,535],[1535,522],[1540,590],[1480,634]],RIGHT2=[[1480,628],[1655,488],[1680,485],[1805,535],[1500,655]];
const HALL=[[[640,492],[775,575],[850,525],[900,560],[895,655],[915,668],[872,700],[850,740],[815,770],[790,735],[822,735],[845,705],[845,610],[800,602]],[[900,655],[1000,572],[1035,522],[1085,520],[915,668]],[[885,430],[930,405],[945,345],[1110,430],[1145,452],[1060,450],[1045,530],[1000,575],[1000,470],[930,460],[925,520],[885,535]]];
const SLAB=[[880,628],[985,548],[1000,566],[897,656]];
const BIG=[[470,524],[812,742],[850,712],[790,790],[768,826],[700,845],[610,815],[318,735],[304,722]],BATH=[[[715,838],[768,815],[778,888],[815,914],[826,934],[850,968],[800,936],[735,890]],[[826,934],[905,874],[930,905],[919,952],[908,992],[850,968]]];
const vanity={p:[[769,832],[833,777],[842,745],[872,720],[900,714],[902,760],[806,828],[815,908],[774,886]],a:[774,890],b:[902,792]},bathwall={p:[[805,828],[943,722],[946,835],[820,929]],a:[820,929],b:[946,835]},stall={p:[[911,869],[1024,772],[1030,847],[917,947]],a:[917,947],b:[1027,847]};
const occ3=[{p:[[446,412],[440,400],[560,455],[690,533],[812,603],[822,598],[834,605],[837,700],[817,732],[462,508]],a:[462,508],b:[817,732],stair:1},
 {p:[[629,284],[801,379],[812,386],[878,425],[880,522],[865,528],[755,458],[740,365],[620,292]],a:[640,420],b:[865,528]},{p:[[878,545],[985,462],[998,470],[998,563],[895,650],[880,642]],a:[895,650],b:[998,563]},
 {p:[[1037,420],[1058,404],[1136,448],[1427,610],[1462,580],[1476,588],[1415,640],[1418,760],[1335,695],[1133,583],[1133,500],[1060,520],[1037,520]],a:[1048,520],b:[1420,735]},
 {p:[[305,735],[600,825],[602,915],[322,845]],a:[322,848],b:[602,918],glass:1},{p:[[600,818],[745,868],[890,995],[735,970],[602,915]],a:[602,918],b:[890,1000]},{p:[[1475,585],[1668,395],[1650,490],[1480,630]],a:[1475,632],b:[1655,490],glass:1},{p:[[943,248],[983,262],[983,362],[945,345]],a:[945,350],b:[983,362]},vanity,bathwall];
const MOVED={2:[[['round',440,893,1,{r:.27}],['round',434,889,0,{r:.27}]]],3:[[['round',440,893,1,{r:.27}],['round',434,889,0,{r:.27}]],[['bench',572,696,1,{w:4.2,n:3}],['bench',552,684,1,{w:4.2,n:3}]]]};
const TERRACE=[['round',434,889,0,{r:.27}],['round',1640,565,1,{r:.4}]],TUB=[[902,988],[1024,876],[1111,929],[980,1041]];
// 2층과 3층은 같은 자리에 변기·욕조가 있음
const wet=[{kind:'toilet',x:948,y:874,d:1,door:[898,912],h:.42},{kind:'tub',x:1036,y:926,d:1,door:[905,966]}],SUN3=[{a:[322,848],b:[602,918],n:3,side:'s'},{a:[1475,632],b:[1655,490],n:3,side:'e'}];
const NO3={1:[719,435],2:[960,622],3:[1178,681],4:[985,414],5:[812,330],6:[932,222],7:[1160,262],8:[1072,320],9:[1290,560],10:[1650,520],11:[560,690],12:[452,893],13:[868,900],14:[985,972],15:[1170,1034],16:[720,920]};
const FLOORS=[
 {id:1,name:'1층',pic:'floor_1.webp',ax:AX,up:[[828,556],[752,414]],
  no:{1:['대문',391,845],2:['입구 마당',588,714],3:['나무 벤치',440,600],4:['블록 벤치와 화단',800,880],5:['현관',775,625],6:['계단',752,455],7:['창고',668,492],8:['중정',1000,700,[925,680],[1060,600]],9:['DJ 부스',1190,752],10:['주방',1290,470,[1140,560],[1230,600]],11:['대나무 화단',1290,850],12:['거실',985,440],13:['작업실',800,400],14:['침실',925,305],15:['반침',1040,372],16:['화장실',1105,318]},
  area:[[[715,602],[800,582],[862,532],[942,594],[1035,524],[1060,502],[1110,482],[1300,592],[1345,562],[1350,602],[1092,790],[830,612],[800,640],[745,640]],[[1262,590],[1345,565],[1350,640],[1100,874],[1078,862],[1062,812],[1245,668],[1268,655]],[[1165,415],[1200,395],[1425,505],[1455,525],[1345,605],[1300,595],[1338,560]],[[1036,532],[1075,505],[1082,468],[955,394],[945,262],[895,292],[912,362],[918,445],[900,470],[940,492],[1030,448]],[[945,262],[895,292],[912,300],[915,365],[949,330],[966,300],[1005,286]],[[828,335],[895,368],[918,372],[915,388],[870,402],[845,405],[800,425],[760,385],[790,350]],[[540,602],[690,610],[745,600],[800,690],[880,735],[690,880],[430,835],[440,700],[410,690],[520,570]]],
  block:[[[1022,781],[1205,632],[1241,656],[1058,806]],[[1218,628],[1246,612],[1266,632],[1242,654]],[[1100,478],[1165,440],[1335,545],[1303,592]],[[760,385],[805,362],[846,392],[795,425]],[[935,490],[1018,440],[1028,452],[948,502]]],
  occ:[{p:[[795,607],[820,597],[832,606],[1092,797],[1092,900],[1070,895],[800,685]],a:[800,687],b:[1080,870]},{p:[[1075,815],[1338,585],[1352,592],[1348,650],[1092,900]],a:[1092,900],b:[1348,650]},{p:[[1020,730],[1198,583],[1240,608],[1238,650],[1085,785]],a:[1060,795],b:[1240,655]},
   {p:[[930,505],[1035,437],[1035,520],[942,592],[932,588]],a:[942,592],b:[1035,520]},{p:[[688,347],[930,497],[942,505],[942,590],[930,585],[782,500],[742,415],[660,352]],a:[700,450],b:[935,588]},{p:[[822,262],[910,300],[912,362],[900,370],[828,333]],a:[828,335],b:[905,370]},{p:[[830,425],[905,362],[918,368],[918,442],[895,462],[842,430]],a:[880,470],b:[918,442]},
   {p:[[950,325],[967,320],[967,300],[1085,360],[1085,455],[978,410],[950,400]],a:[950,400],b:[1085,465]},{p:[[930,465],[1005,408],[1020,415],[1018,445],[948,495],[932,488]],a:[948,497],b:[1018,447]},{p:[[1010,268],[1130,328],[1128,370],[1085,360],[1010,310]],a:[1010,312],b:[1130,372]},
   {p:[[1100,420],[1130,398],[1338,512],[1332,560],[1305,590],[1298,585],[1298,535],[1112,432],[1108,472],[1100,475]],a:[1100,480],b:[1305,590]},{p:[[1205,545],[1235,540],[1270,560],[1272,590],[1250,605],[1250,640],[1238,640],[1240,605],[1205,590]],a:[1230,640],b:[1255,640]},{p:[[682,880],[885,715],[938,745],[938,780],[745,912]],a:[745,912],b:[938,780]},
   {p:[[757,381],[810,350],[846,370],[846,385],[838,400],[795,420]],a:[792,427],b:[846,397]},{p:[[328,670],[430,700],[425,775],[350,750]],a:[350,752],b:[425,777]}],
  tops:[{p:[[1099,421],[1130,401],[1338,511],[1311,535]],z:.86},{p:[[757,381],[810,350],[846,370],[795,400]],z:.62,work:1}],
  items:[['bench',1032,664,1,{w:1.4,n:1}],['desk',962,298,3,{w:.9,k:'green',fix:'tester',chair:'blue'}],['round',712,776,1,{r:.36}],['imac',803,434,0,{c:'pink',up:1}],['lamp',812,402,0,{c:'cream',up:1}],['coffee',1139,482,1,{c:'black',up:1}],['snack',1262,546,1,{up:1}],['floorlamp',900,640,0,{c:'black'}]],
  spots:[{x:768,y:364,d:0,fix:'sec',work:1,pc:1},...[[1129,511],[1181,541]].map(([x,y])=>({x:x-7,y:y+3,d:3,h:.42,use:'rest'})),...[[500,602],[463,646]].map(([x,y])=>({x,y,d:0,h:.42,use:'rest'}))],
  places:[{kind:'fridge',x:1212,y:408,d:3},{kind:'sink',x:1308,y:462,d:3},{kind:'dj',x:1176,y:762,d:2},...[[1040,612],[968,690],[1112,640]].map(([x,y])=>({kind:'dance',x,y,d:0})),{kind:'garden',x:800,y:795,d:0},{kind:'garden',x:560,y:640,d:3}],
  sun:[{a:[1348,650],b:[1455,545],n:2,side:'e'},{a:[700,615],b:[800,685],n:2,side:'s'}]},
 {id:2,name:'2층',pic:'floor_2.webp',ax:AX,up:[[812,554],[706,408]],well:[652,498],
  no:{1:['계단'],2:['난간 복도'],3:['중정 위'],4:['입구방'],5:['1인 사무실'],6:['북서 발코니'],7:['욕실'],8:['반침'],9:['공용 사무실',1290,560,[1300,400],[1450,470],[1240,460]],10:['북동 발코니'],11:['대표 사무실',560,690,[680,740],[420,640]],12:['남쪽 발코니'],13:['화장실'],14:['욕조'],15:['남동 발코니'],16:['보일러실']},
  area:[...HALL,BIG,...BATH,[[805,282],[830,277],[940,340],[945,362],[925,352],[870,322],[815,292]],[[1030,392],[1118,442],[1200,398],[1240,355],[1290,335],[1610,478],[1480,595],[1427,625],[1060,440]],RIGHT,RIGHT2,FRONT,FRONT2,[[835,275],[945,187],[1055,225],[985,262],[985,345],[945,345]]],
  block:[SLAB,[[555,655],[690,565],[702,668],[575,766]],[[1232,455],[1285,418],[1490,525],[1440,562]],[[1200,478],[1210,470],[1335,545],[1325,555]],[[675,680],[725,680],[725,712],[675,712]]],
  occ:[...occ3,stall,{p:[[550,657],[683,557],[700,567],[700,665],[577,761],[563,752]],a:[575,762],b:[700,665]},{p:[[838,345],[905,310],[935,318],[935,395],[885,425],[868,410],[826,385]],a:[868,440],b:[935,400]},{p:[[705,312],[748,280],[855,335],[812,372]],a:[770,372],b:[860,338]},
   {p:[[1275,358],[1495,475],[1495,483],[1478,490],[1478,525],[1440,560],[1432,555],[1435,525],[1220,408],[1224,400]],a:[1240,455],b:[1440,560]},{p:[[1205,413],[1330,480],[1325,550],[1203,480]],a:[1203,480],b:[1325,550]},{p:[[1328,478],[1355,488],[1373,500],[1370,530],[1350,548],[1328,512]],a:[1320,565],b:[1375,560]},{p:[[1378,506],[1412,518],[1428,530],[1425,560],[1405,578],[1378,545]],a:[1370,592],b:[1430,590]}],
  tops:[{p:[[1275,358],[1495,475],[1440,525],[1220,408]],z:.73,meet:1},{p:[[705,312],[748,280],[855,335],[812,372]],z:.73,work:1}],
  items:[['bench',446,664,0,{w:1.4,n:1}],['desk',694,772,1,{w:1.5,k:'blue',fix:'boss',chair:'green'}],['imac',782,386,1,{c:'yellow',up:1}],['office',829,347,1,{c:'yellow',fix:'audit'}],['lamp',736,358,1,{c:'cream',up:1}],['round',928,240,1,{r:.34}],...TERRACE,['shower',872,922,3],['floorlamp',500,560,0,{c:'cream'}],['walllamp',1330,357,1,{c:'black'}]],
  spots:[...[[1310,412],[1365,440],[1419,468],[1474,496]].map(([x,y])=>({x,y,d:1,use:'meet'})),...[[1350,537],[1402,564]].map(([x,y])=>({x,y,d:3,use:'meet'})),...[[1262,352,1],[1222,382,0],[1178,424,0],[1548,476,1],[1532,522,2],[1492,556,2],[1452,592,3]].map(([x,y,d])=>({x,y,d,stand:1,use:'stand'}))],
  places:[...wet,{kind:'books',x:1345,y:372,d:3},{kind:'books',x:1560,y:470,d:3},{kind:'garden',x:846,y:290,d:3},{kind:'view',x:1610,y:596,d:0},{kind:'view',x:522,y:908,d:1}],water:[{p:TUB,sit:1}],sun:SUN3,slide:SLIDE},
 {id:3,name:'3층',pic:'floor_3.webp',ax:AX,up:[[812,554],[706,408]],well:[652,498],
  no:{1:['계단'],2:['난간 복도'],3:['중정 위'],4:['입구방'],5:['침실'],6:['북서 발코니'],7:['욕실'],8:['반침'],9:['거실',1290,560,[1300,420],[1440,460],[1240,470]],10:['북동 발코니'],11:['객실',560,690,[680,740],[420,640]],12:['남쪽 발코니'],13:['화장실'],14:['욕조'],15:['남동 발코니'],16:['보일러실']},
  area:[...HALL,BIG,...BATH,[[800,272],[940,345],[945,362],[920,397],[915,322],[860,360],[800,395],[715,335]],[[1030,392],[1118,442],[1200,398],[1240,395],[1285,392],[1338,415],[1465,480],[1470,512],[1500,535],[1472,578],[1427,625],[1060,440]],RIGHT,RIGHT2,FRONT,FRONT2,[[850,290],[835,272],[945,188],[1036,216],[985,248],[985,345],[945,345]]],
  block:[SLAB],
  occ:[...occ3,{...stall,glass:1},{p:[[801,379],[908,304],[921,310],[921,404],[865,440],[812,385]],a:[865,440],b:[921,404]},{p:[[828,180],[945,245],[945,345],[828,278]],a:[828,280],b:[945,346],glass:1}],
  items:[['bench',552,684,1,{w:4.2,n:3}],['desk',800,340,1,{w:1.1,k:'pink',fix:'risk',chair:'pink'}],['desk',1296,484,1,{w:1.5,c:'oak',k:'green',fix:'lead',chair:'black'}],['round',936,226,1,{r:.3}],...TERRACE,['shower',872,922,3],['floorlamp',1150,470,0,{c:'cream'}]],
  spots:[[1410,414],[1476,446]].map(([x,y])=>({x,y,d:1,h:.42,use:'rest'})),
  places:[...wet,{kind:'nap',x:1345,y:384,d:1,h:.42},{kind:'garden',x:856,y:290,d:3},{kind:'view',x:1610,y:596,d:0},{kind:'view',x:522,y:908,d:1}],water:[{p:TUB,sit:1}],sun:SUN3,slide:SLIDE},
 {id:4,name:'옥상',pic:'floor_4.webp',ax:TOP,doors:[[966,778],[760,424]],
  no:{1:['계단실',768,599],2:['태닝 바',900,392,[640,330],[1290,310]],3:['남쪽 옥상',870,1100,[1000,930],[800,1140]],4:['중정 천창',1137,607],5:['자쿠지',1262,870],6:['샤워와 통로',1040,770],7:['사우나와 탈의실',629,493],8:['화장실',916,517]},
  area:[[[930,772],[1000,772],[1110,785],[1110,965],[1200,968],[785,1165],[735,1190],[690,1050],[935,1050]],[[585,335],[1365,300],[1320,455],[1005,452],[1000,432],[585,432]]],block:[],
  occ:[{p:[[658,780],[925,780],[925,1040],[658,1040]],a:[600,3000],b:[1000,3000]}],items:[['round',1010,900,0,{r:.42}],['shower',1062,812,0],['floorlamp',1092,952,0,{c:'black'}],['floorlamp',620,420,0,{c:'black'}],['floorlamp',1310,430,0,{c:'black'}]],
  spots:[],
  places:[...[[652,336],[779,325],[907,313],[1033,302],[1161,291],[1289,280]].map(([x,y])=>({kind:'bed',x:x+27,y:y-42,d:1,door:[x-6,y+26]})),...[[1182,820],[1210,915],[1300,835],[1340,920]].map(([x,y])=>({kind:'pool',x,y,d:1,door:[1100,870]}))],water:[{p:[[1150,781],[1280,781],[1367,805],[1385,949],[1150,949]]}]}];
const inside=(p,x,y)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[d,e]=p[j];if(b>y!==e>y&&x<(d-a)*(y-b)/(e-b)+a)c=!c;}return c;};
// 그 자리가 벽 뒤인지: 발이 벽 밑선보다 위면 뒤
const behind=(o,x,y)=>{const [a,b]=[o.a,o.b],t=(x-a[0])/(b[0]-a[0]||1);return y<a[1]+(b[1]-a[1])*t;};
const r2=x=>Math.round(x*100)/100,local=(u,v,d,x,y,t)=>{const [a,b]=F().dirOf(d,t);return [r2(u+a*x-b*y),r2(v+b*x+a*y)];};
for(const f of FLOORS){f.at=(u,v,z=0)=>F().P(f.ax,u,v,z);f.uv=(x,y)=>toUV(f.ax,x,y);f.zones=Object.entries(f.no).map(([n,[name,...p]])=>{const q=typeof p[0]==='number'?[[p[0],p[1]],...p.slice(2)]:[NO3[n]];return {no:`${f.id}-${n}`,name,x:q[0][0],y:q[0][1],pts:q};});
 // 처음 배치: 책상 하나에 의자·컴퓨터·스탠드까지 낱개로 풀어 둠
 const spread=items=>items.flatMap(([n,x,y,d,o={}])=>{const [u,v]=f.uv(x,y).map(r2),out=[],put=(name,x,y,q,more={})=>out.push([name,...local(u,v,d,x,y),q,more]);
  if(n==='desk'){put('desk',0,0,d,{w:o.w,c:o.c||'white'});put('office',-.62,0,d,{c:o.chair,fix:o.fix});put(o.fix==='boss'?'dual':'imac',.06,o.fix==='boss'?-.1:0,d,o.fix==='boss'?{}:{c:o.k});put('lamp',.06,o.w/2-.12,d,{c:'cream'});return out;}
  if(n==='bench'){put('bench',0,0,d,{w:o.w,c:'white'});for(let i=0;i<o.n;i++)for(const s of [-1,1]){const y=(i-(o.n-1)/2)*o.w/o.n,q=s<0?d:(d+2)%4;put('cane',s*.8,y,q,{c:'black'});put('imac',s*.1,y,q,{c:['blue','green','pink','yellow'][(i*2+(s>0))%4]});put('lamp',s*.2,y+(y>.01||(Math.abs(y)<.01&&s>0)?.46:-.46),q,{c:'cream'});}return out;}
  if(n==='round'){put('round',0,0,0,{w:o.r*2,c:'white'});for(const s of [-1,1])put('wood',s*(o.r+.32),0,s<0?d:(d+2)%4,{c:'oak'});return out;}
  const {up,...q}=o;return [[n,u,v,d,q]];});f.first=spread(f.items);f.moved=(MOVED[f.id]||[]).map(([a,b])=>[spread([a]),spread([b])]);}
// 기본 배치를 옮긴 가구. 저장해 둔 배치에서도 손대지 않은 것이면 새 자리로 옮김
function moved(f,list){for(const [was,now] of f.moved){const at=was.map(w=>list.findIndex(i=>i[0]===w[0]&&Math.abs(i[1]-w[1])<.02&&Math.abs(i[2]-w[2])<.02&&i[3]===w[3]));if(at.includes(-1))continue;at.forEach((n,k)=>{list[n][1]=r2(now[k][1]);list[n][2]=r2(now[k][2]);list[n][3]=now[k][3];});}return list;}
const floorOf=id=>FLOORS[id-1],SEATS=[],PLACES=[];
// 구역: 가장 가까운 번호. 밖에서 보이는 창과 이어지는 이름은 예전 구역 이름을 그대로 씀
const zoneAt=(f,x,y)=>f.zones.map(z=>[Math.min(...z.pts.map(([a,b])=>Math.hypot(a-x,(b-y)*1.3))),z]).sort((a,b)=>a[0]-b[0])[0][1];
const ROOM={1:{5:'hall',8:'hall',9:'hall',10:'kitchen',12:'rooms',13:'rooms',14:'rooms',15:'rooms',16:'rooms'},2:{4:'study',5:'study',9:'meet',11:'big'},3:{4:'small',5:'small',9:'live',11:'big'}},room=(f,no)=>ROOM[f.id]?.[no.split('-')[1]]||(f.id===4?'roof':f.id===1?'yard':'terrace');
// ── 배치 저장: 아는 가구와 숫자만 받음
const OK=['w','c','fix','a'],clean=a=>(Array.isArray(a)?a:[]).filter(i=>Array.isArray(i)&&F().CATALOG[i[0]]&&[i[1],i[2]].every(n=>Number.isFinite(n)&&Math.abs(n)<60)&&[0,1,2,3].includes(i[3])).slice(0,150).map(([n,u,v,d,o])=>[n,r2(u),r2(v),d,Object.fromEntries(OK.filter(k=>k==='a'?Number.isInteger(o?.a)&&o.a&&Math.abs(o.a)<=45:k==='w'?Number.isFinite(o?.w)&&o.w>.2&&o.w<8:typeof o?.[k]==='string'&&/^[\w가-힣-]{1,24}$/.test(o[k])).map(k=>[k,o[k]]))]);
let saved={};
function parse(t){try{const d=JSON.parse(t||'null');if(d?.v!==1)return {};const floors={};for(const f of FLOORS)if(Array.isArray(d.floors?.[f.id]))floors[f.id]=clean(d.floors[f.id]);const fix={};for(const [k,v] of Object.entries(d.fix||{}))if(/^\d-s\d{1,2}$/.test(k)&&typeof v==='string'&&v.length<25)fix[k]=v;return {floors,fix};}catch(_){return {};}}
const tableUnder=(f,u,v)=>{const C=F().CATALOG,i=f.items.findIndex(t=>C[t[0]].top&&!C[t[0]].on&&F().within(t,u,v,.02));if(i>=0)return {i,z:C[f.items[i][0]].top,work:C[f.items[i][0]].work,foot:F().foot(f.items[i])};const t=(f.tops||[]).find(t=>inside(t.p,...f.at(u,v,t.z)));return t?{top:t,z:t.z,work:t.work,foot:null}:null;};
/* 배치를 바꾸면 자리·길을 새로 만듦. 의자 앞에 책상과 컴퓨터가 있으면 일하는 자리, 나머지는 쉬는 자리 */
function layout(data=saved){saved=data||{};SEATS.length=PLACES.length=0;const C=F().CATALOG;for(const f of FLOORS){f.items=saved.floors?.[f.id]?moved(f,saved.floors[f.id]):clean(f.first);f.grid=null;f.seats=[];f.places=[];
  const seat=s=>{const [x,y]=f.at(s.u,s.v),z=zoneAt(f,x,y);f.seats.push({h:.44,...s,floor:f.id,no:z.no,zone:room(f,z.no)});};
  f.items.forEach((it,i)=>{const [n,u,v,d,o]=it,S=C[n];if(!S.seat||n==='toilet')return;const wide=F().SIZE(it)[1],many=S.soft&&wide>.6?Math.max(1,Math.round(wide*2/.8)):1;for(let k=0;k<many;k++){const y=(k-(many-1)/2)*wide*1.7/many,[U,V]=local(u,v,d,0,y,o.a),t=[.5,.62,.4].map(r=>tableUnder(f,...local(U,V,d,r,0,o.a))).find(Boolean),pc=t?f.items.findIndex(([m,a,b,q,w])=>C[m].pc&&Math.abs(((q*90+(w?.a||0)-d*90-(o.a||0)+540)%360+360)%360-180)<50&&(([e,h])=>e>.15&&e<1.15&&Math.abs(h)<.4)((([X,Y])=>[(a-U)*X+(b-V)*Y,-(a-U)*Y+(b-V)*X])(F().dirOf(d,o.a)))):-1;
   seat({u:U,v:V,d,...(o.a?{a:o.a}:{}),h:S.seat,item:i,id:`${f.id}-i${i}${many>1?'.'+k:''}`,fix:k?undefined:o.fix,use:pc>=0||t?.work?'work':'rest',pc:pc>=0?pc:undefined,table:t?.i??(t?-1-f.tops.indexOf(t.top):undefined),desk:t?.z});}});
  f.spots.forEach((s,n)=>{const [u,v]=f.uv(s.x,s.y),id=`${f.id}-s${n}`,fx=saved.fix?.[id]??s.fix??'',[a,b]=DIR[s.d],pc=s.pc?f.items.findIndex(([m,x,y])=>C[m].pc&&Math.hypot(x-u-a*.6,y-v-b*.6)<.75):-1;seat({...s,u,v,id,fix:fx||undefined,use:s.use||'work',pc:pc>=0?pc:undefined,spot:1,table:s.work?-1-f.tops.findIndex(t=>t.work):undefined,desk:s.work?.73:undefined});});
  const place=(p,id)=>f.places.push({...p,floor:f.id,id:`${f.id}-p${id}`,no:zoneAt(f,...f.at(p.u,p.v)).no});
  (f.fixedPlaces??=f.placesPx=f.placesPx||RAW[f.id]).forEach((p,n)=>{const [u,v]=f.uv(p.x,p.y);place({...p,u,v,door:p.door?f.uv(...p.door):undefined},n);});
  f.items.forEach((it,i)=>{const [n,u,v,d,o]=it,go=(kind,x,q,more)=>{const [U,V]=local(u,v,d,x,0,o?.a);place({kind,u:U,v:V,d:q,...more,item:i},'i'+i);};if(n==='shower')go('shower',.02,d<2?d:(d+2)%4);if(n==='toilet')go('toilet',.06,d,{h:.42});if(n==='coffee')go('coffee',-.62,d);if(n==='snack')go('snack',-.62,d);if(n==='shelf')go('books',.55,(d+2)%4);if(n==='turntable')go('record',.6,(d+2)%4);if(n==='plant'||n==='tree')go('garden',-.5,d);});
  SEATS.push(...f.seats);PLACES.push(...f.places);}
 for(const s of SEATS){const w=grid(floorOf(s.floor));s.door=doorOf(floorOf(s.floor),w,s);}
 for(const p of PLACES)if(!p.door&&p.item!=null&&p.kind!=='toilet'){const f=floorOf(p.floor),g=grid(f),c=near(g,p.u,p.v);if(c){const q=mid(g,...c);if(Math.hypot(q[0]-p.u,q[1]-p.v)>.12)[p.u,p.v]=q;}else p.off=1;}
 return SEATS;}
const RAW=Object.fromEntries(FLOORS.map(f=>[f.id,f.places||[]]));
const dump=()=>JSON.stringify({v:1,floors:Object.fromEntries(FLOORS.map(f=>[f.id,f.items])),fix:saved.fix||{}});
// 자리 지정: 한 사람은 한 자리. who 가 비면 자유석
function assign(id,who){const fix={...(saved.fix||{})},floors=Object.fromEntries(FLOORS.map(f=>[f.id,f.items.map(i=>[i[0],i[1],i[2],i[3],{...i[4]}])]));for(const s of SEATS){if(s.id!==id&&(!who||s.fix!==who))continue;const w=s.id===id?who:'';if(s.spot)fix[s.id]=w;else if(w)floors[s.floor][s.item][4].fix=w;else delete floors[s.floor][s.item][4].fix;}layout({floors,fix});return dump();}
// ── 길: 막힌 칸을 피해 가장 짧은 길을 찾고 곡선으로 다듬음
const G=.17;
function grid(f){if(f.grid)return f.grid;const C=F().CATALOG,P=f.area.flat().map(([x,y])=>f.uv(x,y)),u0=Math.min(...P.map(p=>p[0]))-G,v0=Math.min(...P.map(p=>p[1]))-G,n=Math.ceil((Math.max(...P.map(p=>p[0]))-u0)/G)+2,m=Math.ceil((Math.max(...P.map(p=>p[1]))-v0)/G)+2,ok=new Uint8Array(n*m),feet=f.items.filter(i=>{const s=C[i[0]];return !s.on&&!s.flat&&!s.wall;}).map(i=>{if(i[4]?.a)return i;const e=.1;return F().foot(i).map((x,k)=>x+(k%2?e:-e));});
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){const u=u0+(i+.5)*G,v=v0+(j+.5)*G,[x,y]=f.at(u,v);if(f.area.some(p=>inside(p,x,y))&&!f.block.some(p=>inside(p,x,y))&&!feet.some(q=>typeof q[0]==='string'?F().within(q,u,v,.1):u>q[0]&&u<q[1]&&v>q[2]&&v<q[3]))ok[i*m+j]=1;}
 // 가구와 벽에 바짝 붙은 칸은 값을 더 매겨, 넓은 데로 돌아가게 함
 const pen=new Float32Array(n*m);for(let i=0;i<n;i++)for(let j=0;j<m;j++)if(ok[i*m+j]){let k=0;for(let x=-2;x<3;x++)for(let y=-2;y<3;y++)if(!ok[(i+x)*m+j+y]||i+x<0||j+y<0||i+x>=n||j+y>=m)k=Math.max(k,Math.max(Math.abs(x),Math.abs(y))<2?2.2:.7);pen[i*m+j]=k;}
 return f.grid={u0,v0,n,m,ok,pen};}
// 두 점을 곧게 이은 길이 막힌 칸을 지나지 않는지. 지나지 않으면 값, 막히면 Infinity
function line(g,p,q){const L=Math.hypot(p[0]-q[0],p[1]-q[1]),k=Math.ceil(L/.05);let c=0;for(let t=0;t<=k;t++){const [i,j]=cell(g,lerp(p[0],q[0],t/k||0),lerp(p[1],q[1],t/k||0));if(!free(g,i,j))return Infinity;c+=1+g.pen[i*g.m+j];}return c/(k+1)*L/G;}
// 바닥인지(벽과 붙박이 가구가 아닌 곳). 칸이 아니라 그림의 선 그대로 봄
const open=(f,u,v)=>{const [x,y]=f.at(u,v);return f.area.some(p=>inside(p,x,y))&&!f.block.some(p=>inside(p,x,y));};
// 벽의 선: 한쪽은 바닥이고 한쪽은 바닥이 아닌 변. n 은 바닥 쪽
function walls(f){if(f.lines)return f.lines;const out=[];for(const p of [...f.area,...f.block])p.forEach((A,i)=>{const B=p[(i+1)%p.length],a=f.uv(...A),b=f.uv(...B),x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y);if(l<.3)return;const n=[-y/l,x/l],k=Math.max(3,Math.ceil(l/.2));let run=null;const end=t=>{if(run&&(t-run.t)*l>.3)out.push({a:[lerp(a[0],b[0],run.t),lerp(a[1],b[1],run.t)],b:[lerp(a[0],b[0],t),lerp(a[1],b[1],t)],n:run.s>0?n:[-n[0],-n[1]]});run=null;};
  for(let j=0;j<k;j++){const t=(j+.5)/k,u=lerp(a[0],b[0],t),v=lerp(a[1],b[1],t),at=s=>open(f,u+n[0]*s,v+n[1]*s),s=at(.06)&&!at(-.06)?1:at(-.06)&&!at(.06)?-1:0;if(run&&run.s!==s)end(j/k);if(s&&!run)run={t:j/k,s};}end(1);});return f.lines=out;}
// 앉는 자리와 문 사이에 다른 가구가 끼어 있는지. 제 의자는 빼고 봄
function between(f,s,u,v){const C=F().CATALOG,k=Math.ceil(Math.hypot(u-s.u,v-s.v)/.05);for(let i=0;i<f.items.length;i++){const S=C[f.items[i][0]];if(i===s.item||S.on||S.flat||S.wall)continue;const [a,b,c,d]=F().foot(f.items[i]);for(let t=1;t<=k;t++){const x=lerp(s.u,u,t/k),y=lerp(s.v,v,t/k);if(f.items[i][4]?.a?F().within(f.items[i],x,y)&&!F().within(f.items[i],s.u,s.v):x>a&&x<b&&y>c&&y<d&&!(s.u>a&&s.u<b&&s.v>c&&s.v<d))return true;}}return false;}
const cell=(g,u,v)=>[Math.floor((u-g.u0)/G),Math.floor((v-g.v0)/G)],free=(g,i,j)=>i>=0&&j>=0&&i<g.n&&j<g.m&&g.ok[i*g.m+j]===1,mid=(g,i,j)=>[g.u0+(i+.5)*G,g.v0+(j+.5)*G];
function near(g,u,v,max=14){const [a,b]=cell(g,u,v);if(free(g,a,b))return [a,b];for(let r=1;r<max;r++){let best=null,bd=1e9;for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)if(Math.max(Math.abs(i),Math.abs(j))===r&&free(g,a+i,b+j)){const d=i*i+j*j;if(d<bd){bd=d;best=[a+i,b+j];}}if(best)return best;}return null;}
// 이어진 바닥에 번호를 매겨 갈 수 있는지 미리 앎
function island(g){if(g.isle)return g.isle;const s=g.isle=new Int16Array(g.n*g.m);let k=0;for(let p=0;p<s.length;p++){if(!g.ok[p]||s[p])continue;k++;const L=[p];s[p]=k;while(L.length){const q=L.pop(),i=q/g.m|0,j=q%g.m;for(const [x,y] of DIR)if(free(g,i+x,j+y)){const r=(i+x)*g.m+j+y;if(!s[r]){s[r]=k;L.push(r);}}}}return s;}
const hub=f=>f.well?f.uv(...f.well):f.doors?null:f.uv(...f.up[0]);
// 의자에 앉으러 들어가는 곳: 옆이나 뒤의 빈 바닥 가운데 계단에서 갈 수 있는 곳
function doorOf(f,g,s){if(s.stand)return undefined;const I=island(g),home=hub(f),main=home?(c=>c&&I[c[0]*g.m+c[1]])(near(g,...home)):0,ok=c=>c&&(!main||I[c[0]*g.m+c[1]]===main);let best=null;for(const [x,y,w] of [[0,.5,0],[0,-.5,0],[-.3,.5,.1],[-.3,-.5,.1],[-.6,0,.25],[.3,.5,.1],[.3,-.5,.1],[-.6,.5,.3],[-.6,-.5,.3],[0,.75,.3],[0,-.75,.3],[-.85,0,.4]]){const c=cell(g,...local(s.u,s.v,s.d,x,y,s.a));if(!free(g,...c)||!ok(c))continue;const [u,v]=mid(g,...c),k=Math.hypot(u-s.u,v-s.v)+w+(between(f,s,u,v)?3:0);if(!best||k<best[0])best=[k,u,v];}
 if(best&&best[0]<3)return [best[1],best[2]];for(let r=1;r<7;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){const [a,b]=cell(g,s.u,s.v),c=[a+i,b+j];if(Math.max(Math.abs(i),Math.abs(j))===r&&free(g,...c)&&ok(c)&&!between(f,s,...mid(g,...c)))return mid(g,...c);}if(best)return [best[1],best[2]];s.off=1;return undefined;}
function route(f,a,z){const g=grid(f),s=near(g,...a),e=near(g,...z);if(!s||!e)return null;const {m}=g,I=island(g),S=s[0]*m+s[1],E=e[0]*m+e[1];if(I[S]!==I[E])return null;const cost=new Float32Array(g.n*m).fill(1e9),from=new Int32Array(g.n*m).fill(-1),heap=[],h=p=>Math.hypot((p/m|0)-e[0],p%m-e[1]);
 const push=(p,k)=>{let i=heap.push([k,p])-1;while(i){const q=(i-1)>>1;if(heap[q][0]<=heap[i][0])break;[heap[q],heap[i]]=[heap[i],heap[q]];i=q;}},pop=()=>{const r=heap[0],l=heap.pop();if(heap.length){heap[0]=l;for(let i=0;;){let c=2*i+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[i][0]<=heap[c][0])break;[heap[c],heap[i]]=[heap[i],heap[c]];i=c;}}return r[1];};
 cost[S]=0;push(S,h(S));while(heap.length){const p=pop();if(p===E)break;const i=p/m|0,j=p%m;for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)if((x||y)&&free(g,i+x,j+y)&&(!x||!y||free(g,i+x,j)&&free(g,i,j+y))){const q=(i+x)*m+j+y,d=cost[p]+Math.hypot(x,y)*(1+g.pen[q]);if(d<cost[q]-1e-4){cost[q]=d;from[q]=p;push(q,d+h(q));}}}
 if(cost[E]>1e8)return null;const pts=[],sum=[];for(let p=E;p>=0;p=from[p]){pts.unshift(mid(g,p/m|0,p%m));sum.unshift(cost[p]);}
 const see=(p,q)=>line(g,p,q)<1e9;
 const out=[pts[0]];for(let i=0;i<pts.length-1;){let j=pts.length-1;while(j>i+1&&line(g,pts[i],pts[j])>sum[j]-sum[i]+.8)j--;out.push(pts[j]);i=j;}
 // 칸 가운데로 되돌아갔다 가지 않도록 바로 갈 수 있으면 첫 점과 끝 점은 뺌
 if(out.length>2&&see(a,out[1]))out.shift();if(out.length>2&&see(z,out.at(-2)))out.pop();return out;}
function track(way,soft=0,g=null){way=way.filter((p,i)=>!i||Math.hypot(p[0]-way[i-1][0],p[1]-way[i-1][1])>.03);
 // 칸 가운데로 잠깐 되돌아가는 첫 걸음과 끝 걸음은 뺌
 for(const e of [1,-1]){const w=e>0?way:[...way].reverse();if(w.length>2){const [a,b,c]=w,l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.3&&(b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1])<0)way.splice(e>0?1:way.length-2,1);}}
 if(way.length<2)way=[way[0],[way[0][0]+.001,way[0][1]]];// 모서리는 조금만 둥글리고, 둥글린 자리가 가구나 벽에 걸리면 덜 둥글림
 for(let r=0;r<soft;r++)way=way.flatMap((p,i)=>{if(!i||i===way.length-1)return [p];const a=way[i-1],b=way[i+1],la=Math.hypot(a[0]-p[0],a[1]-p[1]),lb=Math.hypot(b[0]-p[0],b[1]-p[1]);for(let d=.34/(r+1);d>.03;d/=2){const x=Math.min(.4,d/la),y=Math.min(.4,d/lb),q=[lerp(p[0],a[0],x),lerp(p[1],a[1],x)],w=[lerp(p[0],b[0],y),lerp(p[1],b[1],y)];if(!g||line(g,q,w)<1e9)return [q,w];}return [p];});
 const len=[0];for(let i=1;i<way.length;i++)len.push(len[i-1]+Math.hypot(way[i][0]-way[i-1][0],way[i][1]-way[i-1][1]));return {way,len,all:len.at(-1),i:0};}
const along=(r,s)=>{while(r.i<r.len.length-2&&r.len[r.i+1]<s)r.i++;const i=r.i,t=Math.max(0,Math.min(1,(s-r.len[i])/Math.max(1e-6,r.len[i+1]-r.len[i])));return [lerp(r.way[i][0],r.way[i+1][0],t),lerp(r.way[i][1],r.way[i+1][1],t)];};
// 층을 넘는 길: 계단까지 걷고, 오르거나 내려가고, 다음 층에서 다시 걸음. 자리의 문(door)을 거쳐 나가고 들어감. 못 가면 null
function journey(a,z){if(z.off)return null;const legs=[];let n=a.floor,at=[a.u,a.v],pre=a.door&&Math.hypot(a.door[0]-a.u,a.door[1]-a.v)>.05?[at]:[];if(a.door)at=a.door;if(a.kind==='pool'&&z.kind==='pool')return [{floor:n,r:track([[a.u,a.v],[z.u,z.v]]),slow:1}];
 const walk=(to,o={},end=[])=>{const p=route(floorOf(n),at,to);if(!p)return false;legs.push({floor:n,r:track([...pre,at,...p,to,...end],2,grid(floorOf(n))),...o});pre=[];at=to;return true;},door=t=>{const f=floorOf(4);return f.doors.map(p=>f.uv(...p)).sort((p,q)=>Math.hypot(p[0]-t[0],p[1]-t[1])-Math.hypot(q[0]-t[0],q[1]-t[1]))[0];},gate=z.door||[z.u,z.v];let into=false;
 while(n!==z.floor){const f=floorOf(n),climb=k=>track(floorOf(k).up.map(p=>floorOf(k).uv(...p)));
  if(n<z.floor){const s=climb(n);if(!walk(s.way[0],{into}))return null;legs.push({floor:n,r:s,stair:1,out:true});n++;at=n===4?door(gate):floorOf(n).uv(...floorOf(n).well);into=true;}
  else{if(!walk(n===4?door(at):f.uv(...f.well),{into,out:true}))return null;n--;const s=climb(n);legs.push({floor:n,r:track([...s.way].reverse()),stair:-1,into:true});at=s.way[0];into=false;}}
 // 옥상은 북쪽과 남쪽이 계단실로 갈려 있어 문을 지나감
 if(n===4&&legs.length===0){const f=floorOf(4),g=grid(f),I=island(g),c=near(g,...at),e=near(g,...gate);if(c&&e&&I[c[0]*g.m+c[1]]!==I[e[0]*g.m+e[1]]){if(!walk(door(at),{out:true}))return null;at=door(gate);into=true;}}
 return walk(gate,{into},z.door?[[z.u,z.v]]:[])?legs:null;}
layout();
return {open,walls,KEY,DIR,CUT,FLOORS,SEATS,PLACES,G,floorOf,inside,behind,zoneAt,layout,parse,clean,dump,assign,saved:()=>saved,tableUnder,local,grid,cell,free,near,mid,island,route,track,along,journey};
});
