// 준비 종목이 상단선 가까이 온 날 그날 넘었는지. node tools/near_check.cjs <자료 폴더(안에 day)> <0~3>. 네 조각의 합을 docs/STRATEGY.md에 적음
const fs=require('fs'),A=require('path').join(__dirname,'..','app')+'/',E=require(A+'engine.js'),R=require(A+'rule.js'),F=require(A+'flow.js'),S=require(A+'shadow.js'),D=process.argv[2],part=+process.argv[3],n={};
for(const f of require('./stock_files.cjs')(D+'/day').filter((_,i)=>i%4===part)){const rows=JSON.parse(fs.readFileSync(D+'/day/'+f)).r.map(x=>({t:String(x[0]),o:x[1],h:x[2],l:x[3],c:x[4],v:x[5]}));if(rows.length<620)continue;const b=E.indicators(rows);
 for(let i=521;i<b.length;i++){const z=b[i],q=b[i-1];if(!z.ready||z.dataBreak||!(q.upper>=q.c&&q.upper/q.c<1.08)||S.step(b,i-1)!=='prep'||F.rushed(b,i-1))continue;const line=R.crossAt(b,i-1);if(!(line>0)||z.o>=line)continue;
  for(const x of [1,1.5,2,3])if(z.h>=line*(1-x/100)){const m=n[x+(z.t<'20240101'?' ~2023':' 2024~')]??={near:0,cross:0,hold:0};m.near++;if(z.h>=line)m.cross++;if(z.c>line)m.hold++;}}}
console.log(JSON.stringify(n));
