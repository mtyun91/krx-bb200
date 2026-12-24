// 돌파보다 일찍 사기 검증. node tools/early_check.cjs <자료 폴더> <0~3>  (자료 폴더 안에 day, old. 결과는 그 폴더의 early0~3.json)
// 뒤 60거래일: 8% 손절, 고점에서 5ATR 밀리면 정리, 비용 0.35%. 결과는 docs/STRATEGY.md
const fs=require('fs'),A=require('path').join(__dirname,'..','app')+'/',E=require(A+'engine.js'),F=require(A+'flow.js'),R=require(A+'rule.js'),C=require(A+'core.js'),T=require(A+'start.js'),part=+process.argv[3];process.chdir(process.argv[2]);
const load=f=>{try{return JSON.parse(fs.readFileSync(f)).r.map(x=>({t:String(x[0]),o:x[1],h:x[2],l:x[3],c:x[4],v:x[5]}));}catch(_){return [];}};
{const k=load('day/KOSDAQ.json'),q=load('old/KOSDAQ.json');T.setMarket([...q.filter(x=>x.t<k[0].t),...k]);}
const out=[],t0=Date.now();const files=[...new Set([...fs.readdirSync('day').map(f=>'day/'+f),...fs.readdirSync('old').map(f=>'old/'+f)])].filter(f=>/\/\d{6}\.json$/.test(f)).filter((_,i)=>i%4===part);
let first={};for(const f of files){const code=f.slice(-11,-5);let rows=load(f);if(f.startsWith('old/')){const d=load('day/'+code+'.json');if(d.length){const cut=d[Math.min(520,d.length-1)].t;rows=rows.filter(x=>x.t<=cut);}}
 if(rows.length<620)continue;const b=E.indicators(rows),n=b.length,avg=(i,k)=>{let s=0;for(let j=i-k+1;j<=i;j++)s+=b[j].v;return s/k;},rg=(i,k)=>{let s=0;for(let j=i-k+1;j<=i;j++)s+=(b[j].h-b[j].l)/b[j].c;return s/k;};
 const race=i=>{if(i+61>=n)return null;const e=b[i+1].o;let g=0,top=e,end=null;for(let j=i+1;j<=i+60;j++){if(b[j].dataBreak)return null;if(end==null){if(b[j].l<=e*.92){end=(Math.min(j>i+1?b[j].o:e,e*.92)/e-1)*100-.35;break;}const m=(b[j].h/e-1)*100;if(m>=10&&g<1)g=1;if(m>=20)g=2;top=Math.max(top,b[j].h);if(b[j].c<top-5*b[j].atr){end=(b[j+1].o/e-1)*100-.35;break;}}}if(end==null)end=(b[i+60].c/e-1)*100-.35;return [g,+end.toFixed(2)];};
 const last={},put=(k,i,x={})=>{if(last[k]!=null&&i-last[k]<10)return;const r=race(i);if(!r)return;last[k]=i;out.push({k,t:b[i].t,code,g:r[0],e:r[1],c:b[i+1].o,i,...x});};
 for(let i=520;i<n-61;i++){const z=b[i],p=b[i-1];if(!z.ready||!p.ready||z.dataBreak||!(z.value20>=10))continue;
  if((i+part)%20===0)put('아무 날',i);
  if(z.ma20>z.ma60&&p.ma20<=p.ma60&&z.c>z.ma20){const k=T.check(b,i);put('추세 시작',i);if(k?.sure&&C.holding(b,i)?.ok)put('추세 시작·자리 지킴',i);}
  const gap=z.upper/z.c-1;
  if(gap>=0&&gap<.08){const c=R.check(b,i,null);if(!c)continue;const no=c.conds.filter(x=>x.ok===false).map(x=>x.k),rest=no.filter(x=>x!=='cross'&&x!=='vol');if(rest.length)continue;const mk=T.above(z.t),hold=C.careful(b,i).hold,up=mk&&hold;
   const dry=avg(i,10)/avg(i,60),q=rg(i,10)/rg(i,60),nr=gap<.03;put('① 준비(나머지 다섯 맞음, 상단선 8% 안)',i);if(up)put('② 준비+시장·자리',i);if(up&&dry<1&&q<1)put('③ ②+거래 마르고 조용함',i);if(nr&&up)put('④ ②+3% 안',i);
   if(up&&z.c>z.o&&z.v>=p.vol20*1.5)put('⑤ ②+거래 1.5배 양봉',i);if(up&&dry<1&&z.c>z.ma20&&p.c<=p.ma20)put('⑥ ②+마르다 20일선 다시 위',i);}
  else if(z.c>z.upper&&p.c<=p.upper&&z.c>z.o){const c=R.check(b,i,null);if(!c)continue;const m=c.n-c.met,mk=T.above(z.t)&&C.careful(b,i).hold;if(m===1){put('돌파 6/7',i);if(!F.rushed(b,i)&&!(z.v<p.vol20)){put('돌파 6/7 거른 뒤',i);if(mk)put('돌파 6/7 거른 뒤·시장·자리',i);}}if(m===0)put('돌파 7/7',i);}}
}fs.writeFileSync('early'+part+'.json',JSON.stringify(out));console.error(part,files.length,out.length,Date.now()-t0);
