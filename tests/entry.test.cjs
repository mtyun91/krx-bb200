// 들어갈 값·나올 값과 매수 안내 — 가상 일봉으로만 검증
const assert=require('node:assert/strict'),E=require('../app/engine.js'),R=require('../app/rule.js'),C=require('../app/core.js'),F=require('../app/flow.js'),Y=require('../app/entry.js'),G=require('../app/ready.js');
let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647,esc=t=>String(t).replace(/</g,'&lt;'),rule={value:0,vol:1.2,ma:20};
let buys=0,skips=0,sells=0,ready=0,acts=new Set();for(let k=0;k<12;k++){let p=10000;const raw=[];for(let i=0;i<800;i++){const t=new Date(Date.UTC(2023,0,2)+i*864e5).toISOString().slice(0,10).replace(/-/g,''),o=p,c=p*(1+(r()-.49)*.04+Math.sin(i/(50+k*9))*.005);raw.push({t,o,h:Math.max(o,c)*(1+r()*.01),l:Math.min(o,c)*(1-r()*.01),c,v:1e6*(.5+r()*2)});p=c;}
 const go=n=>{const b=E.indicators(raw.slice(0,n)),a=b.map((_,i)=>E.analyze(b,i,{...E.DEFAULTS,minValue:0,rule}));return [b,a,Y.read(b,a,rule)];},[b,a,X]=go(800),cut=go(600)[2];
 assert.deepEqual(cut.marks,X.marks.filter(m=>m.i<600),'뒤 날짜가 앞의 표시를 바꾸지 않음');assert.equal(X.state.length,800);
 let on=false;for(const m of X.marks){assert(Y.LOOK[m.k]&&m.text&&m.why);if(m.k==='buy'){assert(!on&&a[m.i].buy&&!C.careful(b,m.i).why.length);on=true;buys++;}if(m.k==='sell'){assert(on);on=false;sells++;}if(m.k==='skip'){assert(a[m.i].buy&&C.careful(b,m.i).why.length);skips++;}}
 {const P=Y.prices(b,X,rule),L=Y.prices(b,X,rule,true);assert(P.into&&/마감|아래에 있음/.test(P.out)&&!/NaN|undefined/.test(JSON.stringify([P,L])),JSON.stringify(P));assert(Y.line(P,esc).includes('들어갈 값')&&Y.line(null,esc)==='');for(const m of X.marks)if(m.k==='see')assert(R.crossed(b,m.i)&&C.holding(b,m.i).ok&&R.climb(b,m.i)<R.HOT&&!a[m.i].buy);}
 ready+=X.state.filter(x=>x==='ready').length;assert.equal(X.done.length,X.marks.filter(m=>m.k==='sell').length);
 for(let i=300;i<800;i+=13){const g=G.guide({bars:b,i,rule,signal:a[i].buy,flow:F.read(b.slice(0,i+1),a.slice(0,i+1),{rule}).on,held:i%2===0,live:false});assert(g&&g.act&&g.say&&g.step.length===5);acts.add(g.act);assert(!/undefined|NaN|null/.test(G.html(g,esc)),G.html(g,esc));if(g.chance)assert(R.sign(rule)===R.sign(R.BASE));}}
assert(buys>3&&skips>3&&sells>3&&ready>30&&acts.size>=5,`${buys}/${skips}/${sells}/${ready}/${[...acts]}`);
// 직원 의견: IT부를 뺀 열두 명이 말하고, 자료가 없으면 없다고 함
{const row={left:2.1,atr:.8,px:10000,vol:5e5,chance:30,score:66,over:.2,n:3,fake:2,why:[],value:80,see:[]},L=G.opine(row,{});assert.equal(new Set(L.map(o=>o.who)).size,12);assert(L.filter(o=>o.mark==='none').length>=4);const M=G.opine({...row,why:['급하게 올라옴']},{info:{per:9,pbr:.8,flags:[]},flow:{외국인5일합:1,기관5일합:2},others:['박스'],talk:4,us:{text:'지난밤 나스닥 +1.0%',sum:1},meet:{kind:'찬성',at:'12-20'}});assert(M.every(o=>o.mark!=='none'&&o.text&&!/undefined|NaN/.test(o.text)));assert.equal(M.find(o=>o.who==='risk').mark,'bad');}
// 넘는 값: 다음 날 그 값으로 마감하면 상단선과 같아짐
{const raw=[];let p=100;for(let i=0;i<300;i++){p*=1+(r()-.5)*.03;raw.push({t:String(20200101+i),o:p,h:p*1.01,l:p*.99,c:p,v:1e6});}const b=E.indicators(raw),x=R.crossAt(b,299),n=E.indicators([...raw,{t:'20210101',o:x,h:x,l:x,c:x,v:1e6}]).at(-1);assert(Math.abs(n.upper/x-1)<1e-6);}
console.log(`ENTRY PASS · 산 날 ${buys} · 보류 ${skips} · 안내 ${[...acts].join(', ')}`);
