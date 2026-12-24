// 차트 흐름 표시와 봉 정보, 복기 표시 — 가상 일봉으로만 검증
const assert=require('node:assert/strict'),E=require('../app/engine.js'),F=require('../app/flow.js'),S=require('../app/staff.js');
let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;let p=10000;const raw=[];
for(let i=0;i<900;i++){const t=new Date(Date.UTC(2023,0,2)+i*864e5).toISOString().slice(0,10).replace(/-/g,''),o=p,c=p*(1+(r()-.49)*.05+Math.sin(i/70)*.004);raw.push({t,o,h:Math.max(o,c)*(1+r()*.01),l:Math.min(o,c)*(1-r()*.01),c,v:1e6*(.5+r()*2)});p=c;}
const go=n=>{const b=E.indicators(raw.slice(0,n));return [b,F.read(b,E.timeline(b),{})];},[bars,all]=go(900);
for(const n of [450,700,899])assert.deepEqual(go(n)[1].marks,all.marks.filter(m=>m.i<n),'뒤 날짜가 앞의 표시를 바꾸지 않음');
assert(['cross','wait','start','exit'].every(k=>all.marks.some(m=>m.k===k)));assert(all.marks.every(m=>F.KIND[m.k]&&m.why&&m.text));
let on=false;for(const m of all.marks){if(m.k==='exit'){assert(on,'추세가 있을 때만 이탈');on=false;}else if(['buy','cross','start'].includes(m.k))on=true;}
for(const m of all.marks.filter(m=>m.k==='cross'))assert(bars[m.i].c>bars[m.i].upper&&bars[m.i-1].c<=bars[m.i-1].upper);
for(const m of all.marks.filter(m=>m.k==='exit'))assert(/10일 저가|20일선/.test(m.why)&&/부터 [+-]/.test(m.why),m.why);
assert.deepEqual(F.read([],[],{}).marks,[]);assert.equal(F.read(bars.slice(0,50),[],{}).marks.length,0);
// 이탈 뒤 다시 시작: 이탈하고 20일선이 60일선 위에 남아 있을 때만, 다음 이탈 전 한 번
{const T=require('../app/start.js'),mk=(o={})=>{const b=Array.from({length:40},()=>({o:100,h:104,l:98,c:101,v:100,vol20:100,ma20:102,ma60:100,mid:99}));Object.assign(b[39],{o:102,h:110,c:108,v:200},o);return b;};
 assert(T.again(mk(),39,30));for(const o of [{ma20:99},{mid:109},{v:140},{o:109},{c:103}])assert(!T.again(mk(o),39,30),JSON.stringify(o));assert(!T.again(mk(),39,38)&&!T.again([...Array(60).fill(mk()[0]),...mk()],99,30));
 let end=null;for(const m of all.marks){if(m.again){assert(end!=null&&T.again(bars,m.i,end)&&bars[m.i].ma20>bars[m.i].ma60);}if(m.k==='exit')end=m.i;else if(['buy','cross','start'].includes(m.k))end=null;}}
const c={id:'case-1',day:bars[600].t,kind:'skip',why:'<b>거래량</b> 없음',chief:'근거'},j=F.join(all,bars,[c,{...c,day:'19990101'}]);
assert.equal(j.marks.length,all.marks.length+1);assert.equal(all.marks.filter(m=>m.k==='study').length,0,'처음 자료는 그대로');assert.equal(F.join(all,bars,[]),all);
{const h=F.card({bars,i:600,marks:j.marks,label:'2024.08.24',price:bars.at(-1).c*1.1,close:bars.at(-1).c});assert(h.includes('+10.00%')&&h.includes('&lt;b&gt;거래량')&&!h.includes('<b>거래량</b> 없음')&&h.includes('비서실장: 근거'));assert.equal(F.card({bars,i:-1,label:''}),'');}
// 복기 사례: 같은 종목 먼저, 그다음 닮은 모양
{const f=S.caseFeat(bars[599],bars[600]);assert.equal(f.length,4);const x=(id,code,feat)=>({id,code,name:id,day:'20240101',kind:'buy',why:'w',chief:'',then:['a'],after:['b'],feat});assert.deepEqual(S.caseNear([x('far','A',[1,1,1,1]),x('near','B',f),x('same','C',[1,1,1,1])],'C',f,2).map(q=>q.종목),['same','near']);assert.deepEqual(S.caseNear([],'C',null),[]);assert.equal(S.caseFeat(null,{c:1}),null);}
// 직원 역량: 20번 전에는 비율을 말하지 않음
{const m=(i,stance,ex,text='')=>({id:'m'+i,code:String(i),name:'가상'+i,day:'20260101',items:[{who:'chart',stance,conf:i%2?5:3,text}],grade:{from:'20260101',ex}}),l=[m(1,'찬성',2,'가\n다르게 보면: 거래량이 준 것은 팔 사람이 없는 것'),m(2,'반대',1)];assert.deepEqual(S.grow(l,'chart'),{채점:2,다른생각:[{종목:'가상1',날짜:'20260101',생각:'거래량이 준 것은 팔 사람이 없는 것','지수대비%p':2}]});
 const many=Array.from({length:20},(_,i)=>m(i,i<12?'찬성':'반대',i%3?1:-1)),g=S.grow(many,'chart');assert.equal(g.채점,20);assert.equal(g.찬성,'12번 가운데 8번 맞음');assert.equal(g.반대,'8번 가운데 3번 맞음'.replace('3',String(many.slice(12).filter(x=>x.grade.ex<0).length)));assert(g.확신높음);assert(!g.교육,'절반 넘게 맞히면 교육하지 않음');const bad=Array.from({length:24},(_,i)=>m(i,'찬성',i%4?-1:1)),t=S.grow(bad,'chart');assert.equal(t.교육.약한점,'확신이 높을 때');const back=[...Array.from({length:10},(_,i)=>m(50+i,'찬성',1)),...bad];assert(!S.grow(back,'chart').교육,'최근 10번이 좋아지면 마침');}
// 5/7·6/7 돌파의 시장·자리와 쉬고 다시: 매수 신호를 바꾸지 않고, 뒤 날짜가 앞의 표시를 바꾸지 않음
{const T=require('../app/start.js'),R=require('../app/rule.js'),H=require('../app/shadow.js'),kq=raw.map((b,i)=>({t:b.t,c:100+i}));T.setMarket(kq);let seen={firm:0,rest:0,rush:0,thin:0};
 for(let k=1;k<=60;k++){s=k*977;let q=10000;const w=[];for(let i=0;i<900;i++){const o=q,c=q*(1+(r()-.485)*.04+Math.sin(i/(18+k%9))*.006);w.push({t:raw[i].t,o,h:Math.max(o,c)*(1+r()*.01),l:Math.min(o,c)*(1-r()*.01),c,v:3e6*(.5+r()*2)});q=c;}const b=E.indicators(w),f=F.read(b,E.timeline(b),{});
  for(const m of f.marks.filter(m=>m.tags)){const c=R.check(b,m.i,null);assert(m.k==='cross'&&[1,2].includes(c.n-c.met));for(const g of m.tags){seen[g]++;assert(m.text.includes(F.TAG[g])&&m.short.includes(F.TAG[g]));}assert.deepEqual(F.tags(b.slice(0,m.i+1),m.i,null),m.tags);assert(m.tags.every(g=>H.found(b.slice(0,m.i+1),false,null).includes(g)));}
  if(seen.firm&&seen.rest&&k>20)break;}
 assert(seen.firm&&seen.rest,JSON.stringify(seen));
 // 급등 돌파 거르기: 돌파한 날이나 앞 10거래일에 하루 15% 넘게 뛰면 다른 꼬리표 없이 '급등, 거름'만
 {const mk=(at,up)=>{const b=Array.from({length:30},()=>({c:100}));for(let i=at;i<30;i++)b[i]={c:100*(1+up)};return b;};assert.equal(F.rushed(mk(29,.28),29).i,29);assert.equal(F.rushed(mk(19,.16),29).i,19);assert.equal(F.rushed(mk(18,.16),29),null);assert.equal(F.rushed(mk(25,.14),29),null);const g=mk(25,.3);g[27]={c:130,dataBreak:true};assert.equal(F.rushed(g,29),null,'감자나 거래정지 앞은 보지 않음');}
 {const mk=(met,v,t='20240102')=>[[{vol20:100},{v,t}],1,{n:7,met}],d=new Date(Date.now()+324e5).toISOString();assert(F.tags&&F.thinned(...mk(6,99)));for(const a of [mk(6,100),mk(5,50),mk(7,50)])assert(!F.thinned(...a));assert.equal(F.thinned(...mk(6,50,d.slice(0,10).replace(/-/g,''))),d.slice(11,16)>='15:30','장중에는 거래량이 덜 쌓여 거르지 않음');}
 {let got=0;for(let k=1;k<=60&&!got;k++){s=k*977;let q=10000;const w=[];for(let i=0;i<900;i++){const o=q,c=q*(1+(r()-.485)*.04+Math.sin(i/(18+k%9))*.006);w.push({t:raw[i].t,o,h:Math.max(o,c)*(1+r()*.01),l:Math.min(o,c)*(1-r()*.01),c,v:3e6*(.5+r()*2)});q=c;}
  const b0=E.indicators(w),m=F.read(b0,E.timeline(b0),{}).marks.find(m=>m.tags&&m.tags[0]!=='rush'&&m.i>520);if(!m)continue;const x=w.slice(0,m.i+1),z=x.at(-1);x[m.i]={...z,c:x[m.i-1].c*1.2,h:x[m.i-1].c*1.21,v:z.v*3};const b=E.indicators(x),q2=F.read(b,E.timeline(b),{}).marks.at(-1);if(!q2.tags)continue;got++;assert.deepEqual(q2.tags,['rush']);assert(q2.text.includes('급등, 거름')&&!q2.text.includes('시장·자리')&&q2.col!==m.col&&q2.why.includes('이날 하루에 20.0%'));assert(H.found(b,false,null).includes('rush')&&!H.found(b,false,null).includes('firm'));}assert(got);}T.setMarket(kq.map((b,i)=>({...b,c:2000-i})));s=977;}
console.log('flow: 차트 흐름·복기·역량 통과');
