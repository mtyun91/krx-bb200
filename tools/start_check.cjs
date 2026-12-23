/* 추세 시작 신호 검증. node tools/start_check.cjs <일봉 폴더> [train|test] [일꾼번호 일꾼수]
   신호: 20일선이 60일선을 올라서고 종가가 20일선 위. 다음 날 시가에 사서, 종가가 직전 10일 저가 아래거나 거래량 실린 음봉으로 20일선 아래면 다음 날 시가에 팖(app/flow.js 이탈과 같음). 비용은 rule.js 와 같음
   2021년까지로만 고르고(train) 2022년부터는 정한 뒤 한 번 봄(test). 그날 종가까지의 값만 씀 */
const fs=require('fs'),path=require('path'),E=require('../app/engine.js'),C=require('../app/core.js'),R=require('../app/rule.js');
const [dir,part='train',me='0',all='1']=process.argv.slice(2),CUT='20220101',files=require('./stock_files.cjs')(dir).filter((_,i)=>i%+all===+me);
const inside=(a,z)=>part==='train'?z<CUT:a>=CUT,COST=.35; // 수수료·세금·미끄러짐 어림(%)
const market={};for(const m of ['KOSPI','KOSDAQ'])try{market[m]=new Map(JSON.parse(fs.readFileSync(path.join(dir,m+'.json'))).r.map((r,i,a)=>[r[0],{up:i>=60?r[4]/(a.slice(i-59,i+1).reduce((s,x)=>s+x[4],0)/60)-1:null,r60:i>=60?r[4]/a[i-60][4]-1:null}]));}catch(_){}
const M=(b,i)=>b[i].mid??b[i].ma200;
const F={
 value:(b,i)=>b[i].value20, roomA:(b,i)=>(b[i].upper-b[i].c)/b[i].atr,
 above200:(b,i)=>b[i].c/M(b,i)-1, up200:(b,i)=>M(b,i)/M(b,i-20)-1, up60:(b,i)=>b[i].ma60/b[i-5].ma60-1, up20:(b,i)=>b[i].ma20/b[i-5].ma20-1,
 toUpper:(b,i)=>b[i].upper/b[i].c-1, wide:(b,i)=>{const w=j=>b[j].upper/M(b,j)-1,n=w(i);let k=0;for(let j=i-250;j<i;j++)if(w(j)>=n)k++;return k/250;},
 tangle:(b,i)=>{const v=[b[i].ma20,b[i].ma60,M(b,i)];return (Math.max(...v)-Math.min(...v))/b[i].c;}, gap20:(b,i)=>b[i].c/b[i].ma20-1,
 vol:(b,i)=>b[i].v/(b[i-1].vol20||1), vol20to60:(b,i)=>{let a=0,z=0;for(let j=i-19;j<=i;j++)a+=b[j].v;for(let j=i-79;j<i-19;j++)z+=b[j].v;return a/20/(z/60||1);},
 fromHigh:(b,i)=>{let h=0;for(let j=i-250;j<=i;j++)h=Math.max(h,b[j].h);return b[i].c/h-1;}, fromLow:(b,i)=>{let l=Infinity;for(let j=i-120;j<=i;j++)l=Math.min(l,b[j].l);return b[i].c/l-1;},
 atr:(b,i)=>b[i].atr/b[i].c, crossN:(b,i)=>{let n=0;for(let j=i-120;j<i;j++)if((b[j].ma20>b[j].ma60)!==(b[j-1].ma20>b[j-1].ma60))n++;return n;}, below:(b,i)=>{let n=0;for(let j=i-1;j>i-250&&b[j].ma20<=b[j].ma60;j--)n++;return n;},
 mid:(b,i)=>{const r=(b[i].h-b[i].l)||1;return (b[i].c-b[i].l)/r;}, hi60:(b,i)=>{let h=0;for(let j=i-60;j<i;j++)h=Math.max(h,b[j].h);return b[i].c/h-1;}};
// 이탈 방법. j 날 종가까지로 판단하고 다음 날 시가에 팖. s: {e 산 값, i 신호 날, top 산 뒤 최고 종가, x 한눈차트}
const low=(b,j,n)=>{let v=Infinity;for(let k=j-n;k<j;k++)v=Math.min(v,b[k].l);return v;},heavy=(b,j)=>b[j].c<b[j].ma20&&b[j].c<b[j].o&&b[j].v>(b[j-1].vol20||0),base=(b,j)=>b[j].c<low(b,j,10)||heavy(b,j),below=(b,j,k,n)=>{for(let q=0;q<n;q++)if(!(b[j-q].c<b[j-q][k]))return false;return true;};
const slam=(b,j)=>b[j].c<b[j].ma5&&b[j].o-b[j].c>1.2*b[j].atr&&b[j].v>(b[j-1].vol20||0),dist=(b,j)=>{let n=0;for(let k=j-9;k<=j;k++)if(b[k].c<b[k-1].c&&b[k].v>1.2*(b[k-1].vol20||0))n++;return n>=4&&b[j].c<b[j].ma20;};
const X={지금:base,'4A+큰음봉':(b,j,s)=>slam(b,j)||b[j].c<s.top-4*b[j].atr,'20저가+큰음봉':(b,j)=>slam(b,j)||b[j].c<low(b,j,20),'데드+큰음봉':(b,j)=>slam(b,j)||b[j].ma20<b[j].ma60,'지금+매물날4':(b,j)=>base(b,j)||dist(b,j),'20저가+매물날4':(b,j)=>dist(b,j)||b[j].c<low(b,j,20),'20저가+신호저가':(b,j,s)=>b[j].c<b[s.i].l||b[j].c<low(b,j,20),'20저가+3A손절':(b,j,s)=>b[j].c<s.e-3*b[s.i].atr||b[j].c<low(b,j,20),'20저가+초반10':(b,j,s)=>j===s.i+10&&b[j].c<s.e||b[j].c<low(b,j,20),
'20일선':(b,j)=>b[j].c<b[j].ma20,'20일선이틀':(b,j)=>below(b,j,'ma20',2),'5일선':(b,j)=>b[j].c<b[j].ma5,'5일선이틀':(b,j)=>below(b,j,'ma5',2),'5일저가':(b,j)=>b[j].c<low(b,j,5),'20일저가':(b,j)=>b[j].c<low(b,j,20),
 '최고-2A':(b,j,s)=>b[j].c<s.top-2*b[j].atr,'최고-3A':(b,j,s)=>b[j].c<s.top-3*b[j].atr,'최고-4A':(b,j,s)=>b[j].c<s.top-4*b[j].atr,'60일선':(b,j)=>b[j].c<b[j].ma60,'데드':(b,j)=>b[j].ma20<b[j].ma60,
 '모은선-1A':(b,j,s)=>s.x.rib[j]&&b[j].c<s.x.rib[j].line-b[j].atr,'지금+신호저가':(b,j,s)=>base(b,j)||b[j].c<b[s.i].l,'지금+초반5':(b,j,s)=>base(b,j)||j===s.i+5&&b[j].c<s.e,'지금+초반10':(b,j,s)=>base(b,j)||j===s.i+10&&b[j].c<s.e,
 '지금+5선큰음봉':(b,j)=>base(b,j)||b[j].c<b[j].ma5&&b[j].o-b[j].c>1.2*b[j].atr&&b[j].v>(b[j-1].vol20||0),'지금+1.5A손절':(b,j,s)=>base(b,j)||b[j].c<s.e-1.5*b[s.i].atr,
 '초반빠름뒤느림':(b,j,s)=>s.top<s.e+3*b[s.i].atr?base(b,j)||b[j].c<s.e-1.5*b[s.i].atr:b[j].c<s.top-4*b[j].atr||b[j].c<b[j].ma60,'초반지금뒤60':(b,j,s)=>s.top<s.e+3*b[s.i].atr?base(b,j):b[j].c<b[j].ma60||b[j].c<low(b,j,20)};
const out={codes:0,ev:[],exits:Object.keys(X),keys:[...Object.keys(F),...C.KEYS,'ready','mktUp','rs60']};
for(const f of files){const d=JSON.parse(fs.readFileSync(path.join(dir,f))),raw=d.r.map(r=>({t:r[0],o:r[1],h:r[2],l:r[3],c:r[4],v:r[5]})),b=E.indicators(raw);if(b.length<700)continue;out.codes++;
 const x=C.read(b,{fast:true}),brk=[];for(let i=0;i<b.length;i++)brk[i]=(brk[i-1]||0)+(b[i].dataBreak?1:0);
 for(let i=C.NEED+1;i<b.length-122;i++){if(!x.sc[i]||b[i].value20<10||!inside(b[i].t,b[i+120].t)||brk[i+120]!==brk[Math.max(0,i-250)])continue;
  const start=j=>b[j].ma20>b[j].ma60&&b[j-1].ma20<=b[j-1].ma60&&b[j].c>b[j].ma20;let hit=start(i)?1:0;
  // 2: 시작 뒤 열흘 안에 처음으로 그사이 고가를 종가로 넘은 날(시작 봉 저가는 지킴)
  if(!hit)for(let j=i-1;j>=i-10;j--)if(start(j)){let ok=true,h=b[j].h;for(let k=j+1;k<i;k++){if(b[k].c>h||b[k].c<b[j].l)ok=false;h=Math.max(h,b[k].h);}if(ok&&b[i].c>h)hit=2;break;}
  const rnd=!hit&&(i*7+ +d.c)%97===0&&b[i].c>b[i].ma20;if(!hit&&!rnd)continue;
  const e=b[i+1].o||b[i].c,a=Math.max(.008,b[i].atr/b[i].c);let q=i+121,top=0,dd=0;for(let j=i+1;j<=i+120;j++){let low=Infinity;for(let k=j-10;k<j;k++)low=Math.min(low,b[k].l);if(j<=i+60){top=Math.max(top,b[j].h/e-1);dd=Math.min(dd,b[j].l/e-1);}if(b[j].c<low||b[j].c<b[j].ma20&&b[j].c<b[j].o&&b[j].v>(b[j-1].vol20||0)){q=j+1;break;}}
  q=Math.min(q,b.length-1);const ret=((b[q].o||b[q].c)/e-1)*100-COST;let win=0;for(let j=i+1;j<=i+60;j++){if(b[j].l<=e*(1-4*a))break;if(b[j].h>=e*(1+8*a)){win=1;break;}}
  const m=(market.KOSDAQ?.get(b[i].t))||{};out.ev.push([b[i].t,hit,+ret.toFixed(2),win,q-i,+(top*100).toFixed(1),+(dd*100).toFixed(1),...Object.values(F).map(g=>+g(b,i).toFixed(4)),...C.KEYS.map(k=>+x.pts[i][k].toFixed(3)),x.sc[i].all,m.up??null,m.r60==null?null:+(b[i].c/b[i-60].c-1-m.r60).toFixed(4)].concat([Object.values(X).map(g=>{let k=i+121;const s={e,i,x,top:e};for(let j=i+1;j<=i+120;j++){s.top=Math.max(s.top,b[j].c);if(g(b,j,s)){k=j+1;break;}}return [+(((b[k].o||b[k].c)/e-1)*100-COST).toFixed(2),k-i];})]));}}
process.stdout.write(JSON.stringify(out));
