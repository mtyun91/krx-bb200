/* 1분 간격으로 고른 '잘 붙는 봉'이 그다음에도 붙는가. 사용: node tools/fit_check.cjs <1분봉 폴더>  (파일마다 {r:[[YYYYMMDDHHMM,o,h,l,c,v]]})
   하루씩 뒤로 가며 그때까지의 봉으로 고르고, 고른 선에 다음에 닿았을 때(20봉 안) 지켰는지를 셈. 늘 쓰던 다섯 봉에서 고른 것, 아무 봉이나 고른 것과 견줌 */
const fs=require('fs'),path=require('path'),P=require('../app/power.js'),IN=require('../app/indicators.js'),d=process.argv[2],tally={};let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
const put=(k,v)=>{const t=tally[k]??=[0,0];t[0]++;if(v)t[1]++;};
function next(bars,T,x){const A=(m,j)=>{let s=0;for(let k=j-m+1;k<=j;k++)s+=bars[k].c;return s/m;},i=bars.findIndex(b=>b.t>T)-1;if(i<x.n+1)return null;let span=0;for(let k=i-19;k<=i;k++)span+=(bars[k].h-bars[k].l)/20;const tol=span*.35;for(let j=i+1;j<=i+20&&j+3<bars.length;j++){const v=A(x.n,j);if((bars[j-1].c-A(x.n,j-1))*x.side<=0)return null;if(x.side>0?bars[j].l<=v+tol:bars[j].h>=v-tol)return (bars[j].c-v)*x.side>=-tol&&(bars[j+3].c-A(x.n,j+3))*x.side>0;}return null;}
for(const f of fs.readdirSync(d)){const r=JSON.parse(fs.readFileSync(path.join(d,f))).r.map(x=>({t:x[0],o:x[1],h:x[2],l:x[3],c:x[4],v:x[5]}));if(r.length<1500)continue;const full={};for(let n=1;n<=60;n++)full[n]=IN.groupMinutes(r,n);
 for(let k=1100;k<r.length-150;k+=95){const T=r[k].t,cut=n=>full[n].filter(b=>b.t<=T).slice(0,-1),L=[];for(let n=1;n<=60;n++)L.push({tf:String(n),kind:'M',size:n,step:1,bars:cut(n)});const top=P.finest(L);top.forEach((x,q)=>{const v=next(full[x.size],x.bars.at(-1).t,x);if(v!=null)put(q?'잘게 나눈 2~5위':'잘게 나눈 1위',v);});
  const h=P.hug(['3','10','30','60'].map(tf=>({tf,name:tf,bars:cut(+tf)})));if(h){const v=next(full[+h.tf],h.bars.at(-1).t,h);if(v!=null)put('쓰던 네 봉에서 고른 것',v);}
  for(let q=0;q<4;q++){const x=L[Math.floor(rnd()*60)],c=x.bars.length>=60&&P.cling(x.bars.slice(-500));if(c){const v=next(full[x.size],x.bars.at(-1).t,c);if(v!=null)put('아무 봉',v);}}}}
for(const [k,[n,ok]] of Object.entries(tally))console.log(k.padEnd(18),`${n}번 가운데 ${ok}번 지킴 ${(ok/n*100).toFixed(1)}%`);
