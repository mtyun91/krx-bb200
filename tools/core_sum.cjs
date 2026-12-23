/* core_check.cjs 결과를 합쳐 표로. node tools/core_sum.cjs <파일…> [--fit] : --fit 이면 준비도 무게를 맞춰 함께 냄(앞 기간에서만 쓸 것) */
const fs=require('fs'),C=require('../app/core.js'),K=C.KEYS,fit=process.argv.includes('--fit'),wi=process.argv.indexOf('--w'),W=wi>0?JSON.parse(fs.readFileSync(process.argv[wi+1])):null,A=process.argv.slice(2).filter((f,i,l)=>!f.startsWith('--')&&l[i-1]!=='--w').map(f=>JSON.parse(fs.readFileSync(f)));
const days=A.flatMap(a=>a.days),br=A.flatMap(a=>a.breaks),T={};for(const a of A)for(const [k,v] of Object.entries(a.touch)){const t=T[k]??=[0,0,0];v.forEach((x,i)=>t[i]+=x);}
const mean=a=>a.reduce((x,y)=>x+y,0)/(a.length||1),f=(v,d=2)=>v.toFixed(d),pf=R=>{const u=R.filter(x=>x>0),d=R.filter(x=>x<=0);return u.reduce((a,b)=>a+b,0)/Math.max(1e-9,-d.reduce((a,b)=>a+b,0));};
console.log(`종목 ${A.reduce((s,a)=>s+a.codes,0)} · 날 표본 ${days.length} · 돌파 ${br.length}`);
console.log('\n[붙는가] 위에서 닿은 뒤 5일째에도 선 위인 비율 · 5일 뒤 평균');for(const [k,v] of Object.entries(T))console.log(k.padEnd(5),v[0],f(v[1]/v[0]*100,1)+'%',f(v[2]/v[0])+'%');
const row=(n,L)=>L.length&&console.log(n.padEnd(12),String(L.length).padStart(7),`크게 먼저 오름 ${f(mean(L.map(x=>x.hit))*100,1)}%`,`하락 깊이 ${f(mean(L.map(x=>x.dd)),2)}배`,`60일 뒤 ${f(mean(L.map(x=>x.ret)),2)}% (같은 달 평균보다 ${f(mean(L.map(x=>x.ex)),2)}%p)`);
const D=days.map(r=>({t:r[0],s:r[1],all:r[2],g:r.slice(3,6),hit:r[6],dd:r[7],ret:r[8],over:r[9],p:r.slice(10)})),B=br.map(r=>({t:r[0],all:r[1],g:r.slice(2,5),hit:r[5],dd:r[6],ret:r[7],rule:r[8],vol:r[9],p:r.slice(10)}));
if(W)for(const x of [...D,...B])x.all=C.score(Object.fromEntries(K.map((k,i)=>[k,x.p[i]])),W).all;
{const M={};for(const x of D)(M[x.t.slice(0,6)]??=[]).push(x.ret);for(const x of D)x.ex=x.ret-mean(M[x.t.slice(0,6)]);}
console.log('\n[단계]');row('모든 날',D);for(const s of Object.keys(C.STAGE))row(C.STAGE[s][0],D.filter(x=>x.s===s));
const q=(L,k)=>{const v=L.map(k).sort((a,b)=>a-b);return [1,2,3,4].map(i=>v[Math.floor(v.length*i/5)]);};
const under=D.filter(x=>!x.over);console.log('\n[상단선 아래의 날 · 준비도 다섯 묶음]');{const c=q(under,x=>x.all);for(let i=0;i<5;i++)row(`${i+1} (${i?f(c[i-1],0):0}~)`,under.filter(x=>(i?x.all>=c[i-1]:true)&&(i<4?x.all<c[i]:true)));}
const tr=(n,L)=>L.length&&console.log(n.padEnd(16),String(L.length).padStart(6),`이긴 비율 ${f(mean(L.map(x=>x.ret>0?1:0))*100,1)}%`,`한 번 평균 ${f(mean(L.map(x=>x.ret)))}%`,`손익비 ${f(pf(L.map(x=>x.ret)))}`,`크게 먼저 오름 ${f(mean(L.map(x=>x.hit))*100,1)}%`);
console.log('\n[돌파 매매 · 다음 날 시가에 사서 20일선이나 돌파봉 저가가 깨지면 팖, 비용 포함]');tr('모든 돌파',B);tr('거래량 1.5배+',B.filter(x=>x.vol>=1.5));tr('지금 매매 기준',B.filter(x=>x.rule));{const c=q(B,x=>x.all);for(let i=0;i<5;i++)tr(`준비도 ${i+1}묶음`,B.filter(x=>(i?x.all>=c[i-1]:true)&&(i<4?x.all<c[i]:true)));tr('기준+준비도 위쪽',B.filter(x=>x.rule&&x.all>=c[2]));tr('기준+준비도 아래쪽',B.filter(x=>x.rule&&x.all<c[2]));}
// 재료 하나하나: 높을 때와 낮을 때 차이. 앞뒤 절반에서 방향이 같은지도 봄
const uni=(L,nm)=>{const ts=L.map(x=>x.t).sort(),m=ts[ts.length>>1];console.log(`\n[재료 · ${nm}] 위 1/3 - 아래 1/3 (크게 먼저 오름, %p) 전체 / 앞절반 / 뒤절반`);K.forEach((k,i)=>{const d=G=>{const v=G.map(x=>x.p[i]).sort((a,b)=>a-b),a=v[Math.floor(v.length/3)],z=v[Math.floor(v.length*2/3)];return (mean(G.filter(x=>x.p[i]>=z).map(x=>x.hit))-mean(G.filter(x=>x.p[i]<=a).map(x=>x.hit)))*100;};console.log(k.padEnd(8),[L,L.filter(x=>x.t<m),L.filter(x=>x.t>=m)].map(G=>f(d(G),1).padStart(6)).join(' '));});};
uni(under,'상단선 아래의 날');uni(B,'돌파 전날');
const auc=(L,k)=>{const s=L.map(x=>[k(x),x.hit]).sort((a,b)=>a[0]-b[0]);let r=0,n1=0;s.forEach((x,i)=>{if(x[1]){r+=i+1;n1++;}});const n0=s.length-n1;return (r-n1*(n1+1)/2)/(n1*n0);};
console.log('\n[AUC .5면 동전 던지기] 상단선 아래',f(auc(under,x=>x.all),3),'돌파',f(auc(B,x=>x.all),3));
if(fit){const L=under,m=K.map((_,i)=>mean(L.map(x=>x.p[i]))),w=K.map(()=>0);let b=0;const y0=mean(L.map(x=>x.hit));for(let e=0;e<300;e++){const g=K.map(()=>0);let gb=0;for(const x of L){let z=b;for(let i=0;i<w.length;i++)z+=(x.p[i]-m[i])*w[i];const d=1/(1+Math.exp(-z))-x.hit;gb+=d;for(let i=0;i<w.length;i++)g[i]+=d*(x.p[i]-m[i]);}b-=gb/L.length*2;for(let i=0;i<w.length;i++)w[i]-=(g[i]/L.length+.002*w[i])*2;}
 console.log('\n맞춘 무게',JSON.stringify({mean:Object.fromEntries(K.map((k,i)=>[k,+m[i].toFixed(3)])),w:Object.fromEntries(K.map((k,i)=>[k,+w[i].toFixed(2)])),b:+b.toFixed(3),y0:+y0.toFixed(3)}));}
