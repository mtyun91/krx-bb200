/* 파르티잔 차트 검증. node tools/core_check.cjs <일봉 폴더> [train|test] [일꾼번호 일꾼수]
   폴더: 종목마다 {c, r:[[날짜,시,고,저,종,거래량],…]} 한 파일. 2021년까지로만 수치를 맞추고(train) 2022년부터는 정한 뒤 한 번 봄(test).
   일꾼마다 중간 합을 한 줄 JSON 으로 내고, tools/core_sum.cjs 가 합침 */
const fs=require('fs'),path=require('path'),E=require('../app/engine.js'),C=require('../app/core.js'),R=require('../app/rule.js');
const [dir,part='train',me='0',all='1']=process.argv.slice(2),CUT='20220101',files=require('./stock_files.cjs')(dir).filter((_,i)=>i%+all===+me);
const inside=(a,z)=>part==='train'?z<CUT:a>=CUT,out={codes:0,touch:{},days:[],breaks:[]};
const LINE={rib:(x,b,i)=>x.rib[i]?.line,up3:(x,b,i)=>x.rib[i]&&x.rib[i].line*1.03,dn3:(x,b,i)=>x.rib[i]&&x.rib[i].line*.97,ma20:(x,b,i)=>b[i].ma20,ma60:(x,b,i)=>b[i].ma60,ma5:(x,b,i)=>b[i].ma5};
// 60거래일 안에 하루 평균 움직임의 8배만큼 먼저 오르면 1, 4배만큼 먼저 내리거나 둘 다 아니면 0. 종목마다 흔들림이 달라 %로 재면 많이 흔들리는 종목만 좋아 보임
function after(b,i){const e=b[i+1].o||b[i].c,a=Math.max(.008,b[i].atr/b[i].c);let hit=null,dd=0;for(let j=i+1;j<=i+60;j++){dd=Math.min(dd,b[j].l/e-1);if(hit==null){if(b[j].l<=e*(1-4*a))hit=0;else if(b[j].h>=e*(1+8*a))hit=1;}}return {hit:hit||0,dd:dd/a,ret:(b[i+60].c/e-1)*100};}
for(const f of files){const raw=JSON.parse(fs.readFileSync(path.join(dir,f))).r.map(r=>({t:r[0],o:r[1],h:r[2],l:r[3],c:r[4],v:r[5]})),b=E.indicators(raw);if(b.length<700)continue;out.codes++;
 const x=C.read(b,{fast:true}),sums=R.sums(b),brk=[];for(let i=0;i<b.length;i++)brk[i]=(brk[i-1]||0)+(b[i].dataBreak?1:0);const clean=(a,z)=>brk[z]===brk[a];
 for(let i=C.NEED+1;i<b.length-61;i++){if(!x.sc[i]||b[i].value20<10||!inside(b[i].t,b[i+60].t)||!clean(Math.max(0,i-250),i+60))continue;
  for(const [k,g] of Object.entries(LINE)){const m=g(x,b,i),p=g(x,b,i-1);if(!m||!p||!(b[i-1].c>p&&b[i].l<=m&&b[i].c>=m*.97))continue;const t=out.touch[k]??=[0,0,0];t[0]++;if(b[i+5].c>=g(x,b,i+5))t[1]++;t[2]+=(b[i+5].c/b[i].c-1)*100;}
  if(i%5===0){const a=after(b,i);out.days.push([b[i].t,x.st[i].s,x.sc[i].all,...x.sc[i].g,a.hit,+a.dd.toFixed(2),+a.ret.toFixed(2),b[i].c>b[i].upper?1:0,...C.KEYS.map(k=>+x.pts[i][k].toFixed(3))]);}
  if(R.crossed(b,i)){const p=x.sc[i-1];if(!p)continue;const T=R.trade(b,sums,i,{...R.BASE},Math.min(b.length-1,i+250));if(!T)continue;const a=after(b,i);out.breaks.push([b[i].t,p.all,...p.g,a.hit,+a.dd.toFixed(2),+T.ret.toFixed(2),R.signal(b,i,null)?1:0,+(b[i].v/(b[i-1].vol20||1)).toFixed(2),...C.KEYS.map(k=>+x.pts[i-1][k].toFixed(3))]);}}}
process.stdout.write(JSON.stringify(out));
