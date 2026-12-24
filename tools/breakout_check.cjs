/* 상단 돌파 5/7·6/7·7/7(매수)에 사서 차트에 이탈 경고나 추세 이탈이 뜨면 파는 방법의 검증(2026-12-24 대표 요청).
   사용: node tools/breakout_check.cjs <일봉 폴더> [더 옛날 일봉 폴더] > 결과.json, 정리는 node tools/breakout_check.cjs --sum 결과.json. 두 폴더에 KOSDAQ.json 이 있어야 함. 옛날 폴더는 일봉 폴더의 520번째 봉 앞쪽만 씀.
   맞은 개수와 파는 표시는 차트와 같은 app/flow.js 로 셈함. 신호 다음 날 시가에 사고 표시 다음 날 시가에 팖. 비용 0.35%, 최대 120거래일. 상장폐지는 마지막 값에 판 것으로 셈함.
   통과 기준(결과를 보기 전에 정함): ~2014, 2015~2021, 2022~ 세 시기 모두 거래당 평균이 0보다 크고 손익 비율이 1.1을 넘으며, 전체 평균을 달 단위로 다시 뽑은 90% 범위가 0보다 위.
   거르기는 세 시기 모두 나머지보다 낫고 차이의 90% 범위가 0보다 위일 때만 통과.
   잇따른 돌파(2026-12-24 대표 요청, 기준은 결과를 보기 전에 정함): 앞선 60거래일 안에 난 5/7 이상 돌파를 이음. 이은 것이 처음 난 것보다 세 시기 모두 낫고 차이의 90% 범위가 0보다 위, 한 시기 30건 이상일 때만 통과. i·dup(같은 개수로 이미 들고 있던 때라 위 표에서 뺀 것)은 이것을 위해 남김 */
const fs=require('fs'),path=require('path'),{fork}=require('child_process'),[,,d,old,part]=process.argv;if(!d){console.log('일봉 폴더를 적으세요');process.exit(1);}
if(d==='--sum'){const a=JSON.parse(fs.readFileSync(old)).filter(x=>!x.no&&!x.dup),sum=v=>v.reduce((x,y)=>x+y,0),P=[['~2014',x=>x.t<'20150101'],['2015~2021',x=>x.t>='20150101'&&x.t<'20220101'],['2022~',x=>x.t>='20220101'],['전체',()=>true]],good=x=>(x.g===5||x.g===6)&&x.f.hold&&x.f.mkt;
 for(const [n,f] of [['7/7 매수',x=>x.g===7],['6/7',x=>x.g===6],['5/7',x=>x.g===5],['5·6 시장+자리',good],['5·6 나머지',x=>(x.g===5||x.g===6)&&!good(x)],['아무 날',x=>x.g===0]])for(const [p,w] of P){const v=a.filter(x=>f(x)&&w(x)),line=g=>{const r=v.map(g),u=r.filter(x=>x>0),z=r.filter(x=>x<=0);return `이김 ${(u.length/r.length*100).toFixed(0)}% 평균 ${(sum(r)/r.length).toFixed(2)} 손익 비율 ${(sum(u)/-sum(z)).toFixed(2)}`;};if(v.length)console.log(n,p,v.length+'건 | 표시에 팖',line(x=>x.ret),'| +5%',line(x=>x.tp[1][0]),'| +10%',line(x=>x.tp[3][0]));}process.exit(0);}
const OF=4,COST=.35,LONG=120,FROM=520,TPS=[3,5,7,10,15,20];
if(part!=null){const E=require('../app/engine.js'),F=require('../app/flow.js'),R=require('../app/rule.js'),C=require('../app/core.js'),T=require('../app/start.js'),out=[];
 const load=f=>{try{return JSON.parse(fs.readFileSync(f)).r.map(x=>({t:String(x[0]),o:x[1],h:x[2],l:x[3],c:x[4],v:x[5]}));}catch(_){return [];}},up=new Map();
 {const k=load(path.join(d,'KOSDAQ.json')),q=old!=='-'?load(path.join(old,'KOSDAQ.json')):[],a=[...q.filter(x=>x.t<k[0].t),...k];let s=0;a.forEach((b,i)=>{s+=b.c;if(i>=60)s-=a[i-60].c;if(i>=59)up.set(b.t,b.c>s/60);});}
 function scan(code,rows,till,dead){if(rows.length<FROM+30)return;const b=E.indicators(rows),n=b.length,an=[];for(let i=FROM;i<n;i++)if(R.crossed(b,i)){const s=R.signal(b,i,null);if(s)an[i]={buy:s};}
  const M=F.read(b,an,{}).marks,sells=M.filter(m=>m.k==='warn'||m.k==='exit'),exits=M.filter(m=>m.k==='exit');
  const trade=(i,next)=>{// next(j): j봉 종가에 파는 표시가 떴는가
   if(i+1>=n||!dead&&i+LONG+2>=n||b[i+1].dataBreak||R.stuck(b,i+1,true)||!(b[i+1].o>0))return null;const e=b[i+1].o,r={e,tp:TPS.map(()=>null),fw:{},hi:{},lo:{}};let top=0,low=0,sell=null,ex=null,end=Math.min(n-1,i+LONG);
   const out=j=>{let q=j+1;while(q<n&&!b[q].dataBreak&&R.stuck(b,q,false))q++;if(b[q]?.dataBreak)return [q-1,b[q-1].c];/* 감자 뒤 다시 열린 값은 견줄 수 없음 */return q<n?[q,b[q].o]:[n-1,b[n-1].c];};
   for(let j=i+1;j<=end;j++){if(b[j].dataBreak){end=j-1;break;}
    if(!sell)TPS.forEach((t,k)=>{if(r.tp[k]==null&&b[j].h>=e*(1+t/100))r.tp[k]=[(Math.max(b[j].o,e*(1+t/100))/e-1)*100-COST,j-i];});
    top=Math.max(top,b[j].h/e-1);low=Math.min(low,b[j].l/e-1);const w=j-i;if([5,20,60].includes(w)){r.fw[w]=(b[j].c/e-1)*100;r.hi[w]=top*100;r.lo[w]=low*100;}
    if(!sell&&next(j,0)){const [q,p]=out(j);sell=[q,(p/e-1)*100-COST];if(q>j)TPS.forEach((t,k)=>{if(r.tp[k]==null)r.tp[k]=[sell[1],q-i];});}
    if(!ex&&next(j,1)){const [q,p]=out(j);ex=[q,(p/e-1)*100-COST];}}
   const last=(b[end].c/e-1)*100;for(const w of [5,20,60])if(r.fw[w]==null){r.fw[w]=last;r.hi[w]=top*100;r.lo[w]=low*100;}
   sell??=[end,last-COST];ex??=[end,last-COST];r.tp=r.tp.map(x=>x??[sell[1],sell[0]-i]);return {...r,ret:sell[1],days:sell[0]-i,ex:ex[1],exDays:ex[0]-i,end:sell[0]};};
  const S0=new Set(sells.map(m=>m.i)),X0=new Set(exits.map(m=>m.i));let busy={};
  for(const m of M){const i=m.i;if(!['cross','buy'].includes(m.k)||i<FROM||b[i].t>=till)continue;const c=R.check(b,i,null);if(!c)continue;const g=m.k==='buy'?7:c.met;const dup=busy[g]>=i||undefined,x=trade(i,(j,w)=>(w?X0:S0).has(j));if(!x){out.push({t:b[i].t,code,i,seg:till,c:b[i].c,g,no:i+LONG+2>=n&&!dead?'아직':'못 삼'});continue;}if(!dup)busy[g]=x.end;
   const p=b[i-1],w=C.careful(b,i);let peak=0;for(let k=i-250;k<i;k++)peak=Math.max(peak,b[k].h);
   let pb=null;for(let j=i+1;j<=i+10&&j<n;j++){if(j>i+1&&b[j-1].c<b[i].l||b[j].dataBreak)break;let s=0;for(let k=j-5;k<j;k++)s+=b[k].c;s/=5;if(b[j].l<=s&&!R.stuck(b,j,true)){const e=Math.min(b[j].o,s);let q=null;for(let k=j;k<Math.min(n,j+LONG);k++)if(S0.has(k)){let z=k+1;while(z<n&&!b[z].dataBreak&&R.stuck(b,z,false))z++;q=b[z]?.dataBreak?b[z-1].c:z<n?b[z].o:b[n-1].c;break;}pb=((q??b[Math.min(n-1,j+LONG-1)].c)/e-1)*100-COST;break;}}
   out.push({t:b[i].t,code,i,seg:till,c:b[i].c,dup,sell:x.end,g,miss:c.conds.filter(z=>z.ok===false).map(z=>z.k),ret:x.ret,days:x.days,ex:x.ex,exDays:x.exDays,tp:x.tp,fw:x.fw,hi:x.hi,lo:x.lo,pb,f:{vol:p.vol20>0?b[i].v/p.vol20:0,move:(b[i].c/p.c-1)*100,close:b[i].h>b[i].l?(b[i].c-b[i].l)/(b[i].h-b[i].l)*100:100,climb:w.climb,hold:w.hold,mkt:up.get(b[i].t)??null,high:b[i].c>peak,value:b[i-1].value20,gap:(x.e/b[i].c-1)*100,above:b[i].ma20>b[i].ma60&&b[i].ma60>b[i-5].ma60}});}
  // 견줄 바탕: 거래대금 30억이 넘는 아무 날
  for(let i=FROM+(+code%25||0);i<n;i+=25){if(b[i].t>=till||!(b[i].value20>=30)||R.crossed(b,i))continue;const x=trade(i,(j,w)=>F.broke(b,j,{})?.hit||!w&&T.slam(b,j));if(x)out.push({t:b[i].t,code,g:0,miss:[],ret:x.ret,days:x.days,ex:x.ex,exDays:x.exDays,tp:x.tp,fw:x.fw,hi:x.hi,lo:x.lo,f:{}});}}
 for(const f of require('./stock_files.cjs')(d).filter((_,i)=>i%OF==part)){const a=load(path.join(d,f)),code=f.slice(0,6);if(!a.length)continue;scan(code,a,'99999999',a.at(-1).t<'20261201');if(old!=='-'){const q=load(path.join(old,f));if(q.length)scan(code,q,a[FROM]?.t||a.at(-1).t,false);}}
 process.send(out,()=>process.exit(0));return;}
Promise.all(Array.from({length:OF},(_,k)=>new Promise(r=>{const c=fork(__filename,[d,old||'-',k]);c.on('message',r);}))).then(L=>fs.writeFileSync(process.env.OUT||'/dev/stdout',JSON.stringify(L.flat())));
