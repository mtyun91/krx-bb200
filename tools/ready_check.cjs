/* 상단선을 넘기 전에 미리 준비할 종목을 어떻게 고르나. 사용: node tools/ready_check.cjs <일봉 폴더>
   5거래일마다 상단선 아래에 있는 종목을 모아, 20거래일 안에 (가) 거래량 1.5배로 상단을 넘는가 (나) 매매 기준에 다 맞는 신호가 나는가를 셈. 2021년까지로 고르고 2022년부터로 확인 */
const fs=require('fs'),path=require('path'),{fork}=require('child_process'),d=process.argv[2],part=process.argv[3];if(!d){console.log('일봉 폴더를 적으세요');process.exit(1);}
const OF=4,AHEAD=20;
if(part!=null){const E=require('../app/engine.js'),R=require('../app/rule.js'),C=require('../app/core.js'),out=[],r=R.clean({...R.BASE});
 for(const f of require('./stock_files.cjs')(d).filter((_,i)=>i%OF==part)){const b=E.indicators(JSON.parse(fs.readFileSync(path.join(d,f))).r.map(x=>({t:x[0],o:x[1],h:x[2],l:x[3],c:x[4],v:x[5]}))),n=b.length;if(n<620)continue;const s=R.sums(b),x=C.read(b,{fast:true}),cross=[];for(let i=520;i<n;i++)cross[i]=R.crossed(b,i)&&!b[i].dataBreak?(b[i].v/b[i-1].vol20>=1.5?1:0)+(R.conds(R.features(b,s,i,null),r).every(c=>c[1])?2:0):-1;
  for(let i=520;i<n-AHEAD-1;i+=5){const z=b[i];if(!(z.value20>=30)||!z.ready||z.c>z.upper||b.slice(i-250,i+AHEAD+1).some(q=>q.dataBreak))continue;const left=(z.upper/z.c-1)*100;if(left>15)continue;
   // 준비 조건은 전날까지로 재므로 다음 봉을 넣은 것처럼 잼
   const F=R.features([...b.slice(0,i+1),{...z}],[...s.slice(0,i+2),s[i+1]+z.c],i+1,null),ok=Object.fromEntries(R.conds(F,r).filter(c=>c[0]!=='vol').map(c=>[c[0],c[1]?1:0]));let hit=0,full=0;for(let j=i+1;j<=i+AHEAD;j++){if(cross[j]>=0){if(cross[j]&1)hit=1;if(cross[j]&2)full=1;}}
   let top=0;for(let j=i+1;j<=i+AHEAD;j++)top=Math.max(top,b[j].h/z.c-1);out.push([z.t,left,left/(z.atr/z.c*100),Object.values(ok).reduce((a,c)=>a+c,0),x.sc[i]?.all??0,z.ma20>z.ma60?1:0,hit,full,(b[i+AHEAD].c/z.c-1)*100,...x.sc[i]?C.GROUPS.map((_,k)=>x.sc[i].groups?.[k]??0):[0,0,0],Object.keys(ok).filter(k=>!ok[k]).join(',')]);}}
 process.send(out,()=>process.exit(0));return;}
Promise.all(Array.from({length:OF},(_,k)=>new Promise(r=>{const c=fork(__filename,[d,k]);c.on('message',r);}))).then(L=>{const all=L.flat(),m=(a,k)=>a.reduce((s,x)=>s+x[k],0)/a.length;
 const show=(name,f)=>console.log(name.padEnd(30),[x=>x[0]<'20220101',x=>x[0]>='20220101'].map(w=>{const v=all.filter(x=>w(x)&&f(x));return v.length?`${v.length}건 돌파 ${(m(v,6)*100).toFixed(0)}% 기준신호 ${(m(v,7)*100).toFixed(1)}% 20일뒤 ${m(v,8).toFixed(2)}%`:'없음';}).join(' | '));
 show('전체(15% 안)',()=>1);for(const [a,b] of [[0,1],[1,2],[2,3],[3,5],[5,9]])show(`남은 거리 ${a}~${b} ATR`,x=>x[2]>=a&&x[2]<b);for(let k=0;k<=5;k++)show(`준비 조건 ${k}/5`,x=>x[3]===k);
 for(const [a,b] of [[0,40],[40,50],[50,60],[60,70],[70,101]])show(`준비도 ${a}~${b}`,x=>x[4]>=a&&x[4]<b);show('20>60일선',x=>x[5]);show('20<60일선',x=>!x[5]);
 for(const k of [4,5])for(const g of [1,2,3,5])show(`조건 ${k}/5, ${g} ATR 안`,x=>x[3]===k&&x[2]<g);for(const g of [2,3,5])for(const u of [0,1])show(`5/5, ${g} ATR 안, 20>60 ${u}`,x=>x[3]===5&&x[2]<g&&x[5]===u);for(const p of [50,60,70])show(`5/5, 3 ATR 안, 준비도 ${p}+`,x=>x[3]===5&&x[2]<3&&x[4]>=p);
 const why={};for(const x of all.filter(x=>x[3]===4&&x[7]))why[x.at(-1)]=(why[x.at(-1)]||0)+1;console.log('4/5였다가 신호 난 것의 모자란 조건',why);});
