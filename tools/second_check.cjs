/* 돌파가 한 번 실패한 뒤, 앞 바닥보다 높은 자리에서 쌍바닥을 만들고 다시 오를 때 사면 어떤가. 사용: node tools/second_check.cjs <일봉 폴더> [네이버 일봉 xml]
   통과 기준(결과를 보기 전에 정함): 두 기간 모두 손익 비율 1 이상이고, 같은 방아쇠를 쌍바닥 없이 당긴 것보다 신호당 평균이 두 기간 모두 높음.
   실패: 상단선을 넘은 뒤 60봉 안에 돌파한 날 저가나 20일선을 종가로 깸. 쌍바닥: 그 뒤 확정된 저점 둘의 차이가 하루 움직임의 1.2배 안이고 10봉 넘게 떨어짐. 저점은 확정된 날 뒤에만 씀 */
const fs=require('fs'),path=require('path'),{fork}=require('child_process'),d=process.argv[2],part=process.argv[3];if(!d){console.log('일봉 폴더를 적으세요');process.exit(1);}
const OF=4,COST=.35,LONG=120,E=require('../app/engine.js'),R=require('../app/rule.js'),C=require('../app/core.js');
const TRIG=['목선을 종가로 넘음','상단선을 다시 넘음','상단선을 거래량 1.5배로 다시 넘음'];
function scan(b,each){const n=b.length,rib=C.ribbon?.(b,[])||b.map(x=>({atr:x.atr})),P=C.pivots(b,rib),lows=P.filter(x=>x.k<0);let cross=-1,fail=-1,used=new Set();
 for(let i=260;i<n;i++){const z=b[i],p=b[i-1];if(z.dataBreak){cross=fail=-1;continue;}const over=R.crossed(b,i);
  let two=null;if(fail>=0&&i-cross<=120){const L=lows.filter(x=>x.at<=i&&x.i>cross),B=L.at(-1),A=L.slice(0,-1).reverse().find(a=>Math.abs(a.p-B.p)<=1.2*z.atr&&B.i-a.i>=10);let base=Infinity;for(let k=Math.max(0,cross-60);k<cross;k++)base=Math.min(base,b[k].l);
   if(A&&A.p>base){let neck=0;for(let k=A.i;k<=B.i;k++)neck=Math.max(neck,b[k].h);two={A,B,neck,low:Math.min(A.p,B.p)};}}
  const neckUp=two&&z.c>two.neck&&p.c<=two.neck&&z.c>z.o,v=z.v>=p.vol20*1.5;
  each(i,{two,fail:fail>=0,over,neckUp,v});
  if(over){if(cross<0||fail>=0){cross=i;fail=-1;}}else if(cross>=0&&fail<0&&(z.c<b[cross].l||z.c<z.ma20)){if(i-cross<=60)fail=i;else cross=-1;}}}
if(/xml$/.test(part||'')){const b=E.indicators([...fs.readFileSync(part,'latin1').matchAll(/data="([^"]+)"/g)].map(m=>{const [t,o,h,l,c,v]=m[1].split('|');return {t,o:+o,h:+h,l:+l,c:+c,v:+v};}).filter(r=>r.c>0&&r.o>0));scan(b,(i,x)=>{if(x.over||x.neckUp)console.log(b[i].t,b[i].c,x.over?'상단 넘음':'',x.neckUp?'목선 넘음':'',x.v?'거래량 1.5배':'',x.two?`쌍바닥 ${b[x.two.A.i].t} ${x.two.A.p} / ${b[x.two.B.i].t} ${x.two.B.p} 목선 ${x.two.neck}`:x.fail?'앞 돌파 실패':'');});process.exit(0);}
if(part!=null){const out=[];for(const f of require('./stock_files.cjs')(d).filter((_,i)=>i%OF==part)){const r=JSON.parse(fs.readFileSync(path.join(d,f))).r.map(x=>({t:x[0],o:x[1],h:x[2],l:x[3],c:x[4],v:x[5]}));if(r.length<520)continue;const b=E.indicators(r),n=b.length,locked=j=>!(b[j].v>0)||b[j].h===b[j].l&&Math.abs(b[j].c/b[j-1].c-1)>.13;
  const sell=(a,low)=>{for(let k=a;k<a+LONG;k++)if(b[k].c<low||b[k].c<b[k].ma20){let j=k+1;while(j<n-1&&locked(j))j++;return (b[j].o/b[a].o-1)*100-COST;}return (b[a+LONG].c/b[a].o-1)*100-COST;};
  scan(b,(i,x)=>{const z=b[i];if(i>n-LONG-3||z.value20<30||locked(i+1)||b.slice(i-60,i+LONG+2).some(q=>q.dataBreak))return;const add=k=>out.push({k,t:z.t,two:!!x.two,fail:x.fail,rule:!!R.signal(b,i),climb:R.climb(b,i),r:sell(i+1,z.l),r2:x.two?sell(i+1,x.two.low):null});if(x.neckUp)add(0);if(x.over)add(1);if(x.over&&x.v)add(2);});}
 process.send(out,()=>process.exit(0));return;}
Promise.all(Array.from({length:OF},(_,k)=>new Promise(r=>{const c=fork(__filename,[d,k]);c.on('message',r);}))).then(L=>{const all=L.flat();const st=(v,g=x=>x.r)=>{const r=v.map(g);if(!r.length)return '없음';const up=r.filter(x=>x>0),dn=r.filter(x=>x<=0);return `${r.length}건 평균 ${(r.reduce((a,b)=>a+b,0)/r.length).toFixed(2)}% 이김 ${Math.round(up.length/r.length*100)}% 손익비율 ${(up.reduce((a,b)=>a+b,0)/-dn.reduce((a,b)=>a+b,0)).toFixed(2)}`;};
 for(const k of [0,1,2])for(const [name,f,g] of [['쌍바닥 뒤',x=>x.two],['쌍바닥 뒤, 손절을 쌍바닥 저가로',x=>x.two,x=>x.r2],['쌍바닥 뒤, 60일 오름 34% 미만',x=>x.two&&x.climb<34],['앞 돌파 실패 뒤 쌍바닥 없이',x=>x.fail&&!x.two],['첫 돌파',x=>!x.fail&&!x.two]]){const v=all.filter(x=>x.k===k&&f(x));if(v.length)console.log(TRIG[k].padEnd(18),name.padEnd(20),'\n     ~2021',st(v.filter(x=>x.t<'20220101'),g),'\n     2022~',st(v.filter(x=>x.t>='20220101'),g));}
 console.log('기준 신호 가운데 쌍바닥 뒤',['~2021','2022~'].map((q,m)=>st(all.filter(x=>x.k===2&&x.rule&&x.two&&(x.t<'20220101')===!m))).join(' | '));console.log('기준 신호 가운데 쌍바닥 아님',['~2021','2022~'].map((q,m)=>st(all.filter(x=>x.k===2&&x.rule&&!x.two&&(x.t<'20220101')===!m))).join(' | '));});
