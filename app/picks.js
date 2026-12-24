/* 관심 종목 단계와 직원 추천 — 모두 정해진 계산이고 AI를 부르지 않음. 주문과 이어지지 않음.
   단계·섹션, 다른 매매법 후보(발굴부 차장), 저평가 후보(투자전략부장), 직원마다 자기 기준으로 고른 2~3종목, 보유 종목 위험 한 줄 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanPicks=api;})(globalThis,function(){
'use strict';
const SECTIONS=[['mine','대표 관심'],['hold','보유'],['good','긍정'],['mid','지켜보기'],['bad','부정']],FRESH=7,MAX=3;
/* x: {held, phase, fit(차트가 매매 기준에 맞는지: signal 신호 · ready 넘는 날만 남음 · hold 보류할 신호 · none 안 맞음), kind(최근 회의 분류), gap(조건까지 %)}.
   나쁜 소식이 좋은 소식보다 먼저. 회의에서 괜찮다고 해도 차트가 기준에 안 맞으면 긍정에 넣지 않음 */
function stage(x){const weak=['FAIL','WEAK'].includes(x.phase);
 if(x.held)return x.phase==='FAIL'?['hold','보유 · 지지 이탈']:x.phase==='WEAK'||x.kind==='제외'?['hold','보유 · 주의']:['hold','보유 · 유지'];
 if(x.kind==='제외')return ['bad','회의에서 제외'];if(x.phase==='FAIL')return ['bad','지지 이탈'];if(weak)return ['bad','주의'];
 if(x.fit==='signal')return x.kind==='괜찮음'?['good','진입 후보']:['good','진입 검토'];if(x.fit==='ready')return ['good','준비 · 넘는 날 대기'];if(x.fit==='hold')return ['mid','신호 보류'];
 if(x.gap!=null)return ['mid','조건 근접'];if(!x.fit)return ['mid','자료 확인 전'];return ['mid',x.kind==='괜찮음'?'기준에 안 맞음':'관찰'];}
/* 뺄 까닭 한 줄, 없으면 ''. x: {held, act·say(매수 안내), section·label(단계), fit, on(추세가 이어지는 중), value(20일 평균 거래대금 억), left(상단선까지 %), days(담은 뒤 날수)} */
const STALE=30,FAR=15;
function cut(x){if(x.held)return x.act==='정리 살핌'?x.say:x.label==='보유 · 지지 이탈'?'지지선이 깨졌습니다':'';if(x.section==='bad')return {'회의에서 제외':'회의에서 빼기로 했습니다','지지 이탈':'지지선이 깨졌습니다','주의':'흐름이 약해졌습니다'}[x.label]||x.label;
 if(['signal','ready','hold'].includes(x.fit)||x.section==='good')return '';if(x.value<30)return `하루 거래대금이 ${Math.round(x.value)}억으로 적습니다`;if(x.days>=STALE&&!x.on&&x.left>=FAR)return `담은 지 ${x.days}일, 추세가 없고 상단선까지 ${x.left.toFixed(0)}% 남았습니다`;return '';}
const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null,num=v=>typeof v==='number'&&Number.isFinite(v),r1=v=>Math.round(v*10)/10;
// 섹션마다 종목 수와 단순 평균. day 오늘 등락, own 보유는 평균 매수가, 나머지는 담은 가격부터
function sections(rows){return SECTIONS.map(([id,name])=>{const list=rows.filter(r=>r.section===id);return {id,name,list,day:mean(list.map(r=>r.day).filter(num)),own:mean(list.map(r=>r.own).filter(num))};}).filter(s=>s.list.length);}
// 회의에서 괜찮음이 나온 종목. done: 이미 처리한 회의. 대표가 뺀 종목을 같은 회의로 다시 넣지 않음
function passed(list,done,watch,classify,since){const seen=new Set(),out=[];for(const m of list){if(!m.code||seen.has(m.code))continue;seen.add(m.code);if(m.day<since||done.includes(m.id))continue;if(classify(m)==='괜찮음')out.push({id:m.id,code:m.code,name:m.name,price:m.price,day:m.day,add:!watch.includes(m.code)});}return out;}
const latest=(list,classify,since)=>{const out={};for(const m of list)if(m.day>=since&&!(m.code in out)){const c=classify(m);if(c)out[m.code]=c;}return out;};

/* ── 다른 매매법. 우리 기준(200일 밴드 돌파) 밖의 널리 쓰이는 자리 네 가지. i 봉까지만 보고 판정 */
const SETUP={pull:['정배열 눌림','20·60·120일선이 차례로 놓인 상승 추세에서 20일선까지 쉬었다가 양봉으로 돌아선 자리'],box:['박스 상단 돌파','60거래일 고점을 거래량을 늘리며 종가로 넘은 자리'],cross:['이평선 전환','20일선이 60일선을 위로 넘고 종가가 두 선 위에 있는 자리'],rsi:['과매도 반등','RSI가 30 아래로 내려갔다 다시 올라왔고 120일선 위인 자리']};
const HOLD=5,NEED=130;
function prep(bars){const n=bars.length,c=bars.map(b=>b.c),sum=[0];for(let i=0;i<n;i++)sum.push(sum[i]+c[i]);const vs=[0];for(let i=0;i<n;i++)vs.push(vs[i]+bars[i].v);const ma=(i,k)=>i+1<k?null:(sum[i+1]-sum[i+1-k])/k,va=(i,k)=>i<k?null:(vs[i]-vs[i-k])/k;
 const rsi=Array(n).fill(null);let u=0,d=0;for(let i=1;i<n;i++){const x=c[i]-c[i-1],g=Math.max(x,0),l=Math.max(-x,0);if(i<=14){u+=g/14;d+=l/14;}else{u=(u*13+g)/14;d=(d*13+l)/14;}if(i>=14)rsi[i]=d?100-100/(1+u/d):u?100:50;}return {bars,ma,va,rsi};}
function hits(p,i){const {bars,ma,va,rsi}=p,b=bars[i],q=bars[i-1],out=[];if(i<NEED||!(b.v>0)||!(va(i,20)>0))return out;const m20=ma(i,20),m60=ma(i,60),m120=ma(i,120),vol=b.v/va(i,20);
 if(m20>m60&&m60>m120&&m20>ma(i-5,20)&&b.l<=m20*1.01&&b.c>m20&&b.c<=m20*1.04&&b.c>b.o&&q.c<=ma(i-1,20)*1.02&&q.c<Math.max(...bars.slice(i-10,i).map(x=>x.c)))out.push('pull');
 let hi=0;for(let k=i-60;k<i;k++)hi=Math.max(hi,bars[k].h);if(b.c>hi&&q.c<=hi&&vol>=1.5)out.push('box');
 if(ma(i-1,20)<=ma(i-1,60)&&m20>m60&&b.c>m20&&b.c>m60)out.push('cross');
 if(rsi[i-1]<30&&rsi[i]>=30&&b.c>m120)out.push('rsi');return out;}
// 한 종목. now 마지막 봉에서 맞은 자리, past 지난 자리의 5거래일 뒤 결과, all 같은 기간 아무 날이나 샀을 때
function scanSetups(bars){const p=prep(bars),last=bars.length-1,past={},all=[0,0,0];if(last<NEED)return {now:[],past,all};
 for(let i=NEED;i+HOLD<=last;i++){const r=(bars[i+HOLD].c/bars[i].c-1)*100;if(!Number.isFinite(r)||Math.abs(r)>300)continue;all[0]++;if(r>0)all[1]++;all[2]+=r;for(const k of hits(p,i)){const s=past[k]??=[0,0,0];s[0]++;if(r>0)s[1]++;s[2]+=r;}}
 const b=bars[last],m20=p.ma(last,20),low=Math.min(...bars.slice(last-9,last+1).map(x=>x.l));
 return {now:hits(p,last).map(k=>({k,vol:r1(b.v/p.va(last,20)),rsi:Math.round(p.rsi[last]),ma20:Math.round(m20),stop:Math.round(low)})),past,all};}
const rate=s=>s&&s[0]?{n:s[0],win:s[1]/s[0]*100,avg:s[2]/s[0]}:null;
// 전 종목 검색이 지나간 종목마다 하나씩 쌓음. 그 자리가 아무 날이나 산 것보다 나았는지 봄
function total(book){const all=[0,0,0],by={};for(const x of Object.values(book)){for(let i=0;i<3;i++)all[i]+=x.all[i];for(const [k,s] of Object.entries(x.past)){const t=by[k]??=[0,0,0];for(let i=0;i<3;i++)t[i]+=s[i];}}return {all:rate(all),by:Object.fromEntries(Object.entries(by).map(([k,s])=>[k,rate(s)]))};}
const ENOUGH=100,pc=v=>`${v>0?'+':''}${v.toFixed(1)}%`;
function why(k,x,T){const t=T.by[k],base=T.all,edge=t&&base&&t.n>=ENOUGH?`검색한 종목의 지난 ${t.n.toLocaleString()}번 가운데 ${t.win.toFixed(0)}%가 5거래일 뒤 올랐고 평균 ${pc(t.avg)} (아무 날이나 샀을 때 ${base.win.toFixed(0)}%, ${pc(base.avg)})`:'지난 사례가 100번보다 적어 확률을 말하지 않습니다';return {rule:SETUP[k][1],now:`거래량 평소의 ${x.vol}배 · RSI ${x.rsi} · 20일선 ${x.ma20.toLocaleString('ko-KR')}원 · 최근 10일 저가 ${x.stop.toLocaleString('ko-KR')}원`,edgeText:edge,better:!!(t&&base&&t.n>=ENOUGH&&t.avg>base.avg&&t.win>base.win)};}
// 우리 기준에 이미 걸린 종목은 빼고, 지난 결과가 평소보다 나았던 자리를 앞에
function others(book,own){const T=total(book),skip=new Set(own),edge=k=>{const t=T.by[k];return t&&T.all&&t.n>=ENOUGH?t.avg-T.all.avg:-99;};
 return {T,rows:Object.entries(book).filter(([c,x])=>x.now.length&&!skip.has(c)).map(([code,x])=>{const n=[...x.now].sort((a,b)=>edge(b.k)-edge(a.k))[0];return {code,name:x.name,price:x.price,change:x.change,k:n.k,label:SETUP[n.k][0],also:x.now.filter(y=>y!==n).map(y=>SETUP[y.k][0]),stop:n.stop,edge:edge(n.k),vol:n.vol,...why(n.k,n,T)};}).sort((a,b)=>b.better-a.better||b.also.length-a.also.length||b.edge-a.edge||b.vol-a.vol)};}

/* ── 저평가. rows: [{code,name,sector,per,pbr,cap,flags,price,high52,low52}]. ROE 는 PBR ÷ PER 로 어림한 값 */
const LIMIT={per:12,pbr:1,roe:8};
const median=a=>{a=[...a].sort((x,y)=>x-y);const n=a.length;return n?n%2?a[n>>1]:(a[n/2-1]+a[n/2])/2:null;};
function value(rows){const ok=rows.filter(r=>r.per>0&&r.pbr>0).map(r=>({...r,roe:r.pbr/r.per*100})),sec={};for(const r of ok)(sec[r.sector]??=[]).push(r.per);
 const pass=ok.filter(r=>r.per<=LIMIT.per&&r.pbr<=LIMIT.pbr&&r.roe>=LIMIT.roe&&!(r.flags||[]).length),pos=(a,v,f)=>a.filter(x=>f(x)<v).length/a.length;
 return pass.map(r=>{const peers=sec[r.sector]||[],mid=peers.length>=5?median(peers):null,at=r.high52>r.low52?(r.price-r.low52)/(r.high52-r.low52)*100:null;
  return {...r,mid,at,score:pos(pass,r.per,x=>x.per)+pos(pass,r.pbr,x=>x.pbr)-pos(pass,r.roe,x=>x.roe)-(mid&&r.per<mid?.3:0),why:`PER ${r.per.toFixed(1)}${mid?` (같은 업종 가운데값 ${mid.toFixed(1)})`:''} · PBR ${r.pbr.toFixed(2)} · ROE 어림 ${r.roe.toFixed(1)}%${at==null?'':` · 52주 범위의 ${Math.round(at)}% 자리`}`};}).sort((a,b)=>a.score-b.score);}

/* ── 직원마다 자기 기준으로 2~3종목. d: {scan, others, value, rows(부서 표), flows, meets, talk(영상·뉴스 제목), names} */
function picks(d){const out=[],put=(who,rule,list,none)=>out.push({who,rule,none,list:list.slice(0,MAX)}),row=(code,name,why)=>({code,name,why}),calm=r=>r.stop&&typeof r.stop==='object';
 put('scout',d.scan.length||!d.ready?.length?'우리 매매 기준에 맞고 거래량이 가장 많이 는 종목':'오늘 맞은 종목이 없어 넘기 직전인 준비 종목',!d.scan.length&&d.ready?.length?d.ready.map(r=>row(r.code,r.name,`${r.px>0?Math.round(r.px).toLocaleString('ko-KR'):'—'}원을 넘으면 매수 신호 · ${r.left.toFixed(1)}% 남음`)):[...d.scan].sort((a,b)=>b.vol-a.vol).map(r=>row(r.code,r.name,`거래량 평소의 ${r.vol.toFixed(1)}배${r.risk==null?'':` · 손절까지 ${r.risk.toFixed(1)}%`}`)),'조건에 맞는 종목 없음');
 put('hunt','다른 매매법 가운데 지난 결과가 평소보다 나았던 자리',d.others.filter(r=>r.better).map(r=>row(r.code,r.name,`${r.label} · ${r.edgeText}`)),'지난 결과가 평소보다 나은 자리 없음');
 put('chart','상승 추세 안에서 지지가 가깝고 저항이 먼 종목',d.rows.filter(r=>calm(r)&&r.phase&&!['FAIL','WEAK','DATA'].includes(r.phase)&&r.stop.손익비>=1.5).sort((a,b)=>b.stop.손익비-a.stop.손익비).map(r=>row(r.code,r.name,`지지까지 ${r.stop['지지까지%']}% · 손익비 ${r.stop.손익비}`)),'손익비 1.5를 넘는 종목 없음');
 put('value','대형주 가운데 이익과 자산에 견줘 싼 기업',d.value.map(r=>row(r.code,r.name,r.why)),'저평가 찾기를 하지 않음');
 put('flow','외국인과 기관이 5일 동안 함께 산 종목',d.flows.filter(f=>f.외국인5일합>0&&f.기관5일합>0).sort((a,b)=>(b['외국인기관5일합_거래량대비%']||0)-(a['외국인기관5일합_거래량대비%']||0)).map(f=>row(f.code,f.종목,`둘이 합쳐 5일 거래량의 ${f['외국인기관5일합_거래량대비%']??'—'}%`)),'함께 산 종목 없음');
 const said=d.names.map(([c,n])=>[c,n,d.talk.filter(t=>t.includes(n)).length]).filter(x=>x[2]>=2).sort((a,b)=>b[2]-a[2]);
 put('trend','영상과 뉴스 제목에 가장 많이 나온 종목. 매수 추천이 아니라 관심이 몰린 순서',said.map(([c,n,k])=>row(c,n,`제목 ${k}건에 나옴`)),'두 번 넘게 나온 종목 없음');
 put('risk','손절해도 가장 적게 잃는 종목',d.rows.filter(r=>calm(r)&&!['FAIL','WEAK'].includes(r.phase)&&r.stop['지지까지%']>=-5).sort((a,b)=>b.stop['지지까지%']-a.stop['지지까지%']).map(r=>row(r.code,r.name,`지지에서 손절하면 ${r.stop['지지까지%']}%`)),'5% 안에서 막을 수 있는 종목 없음');
 put('lead','최근 7일 회의에서 괜찮음이 나온 종목. 확신이 높은 순서',d.meets.sort((a,b)=>b.conf-a.conf).map(m=>row(m.code,m.name,`${+m.day.slice(4,6)}월 ${+m.day.slice(6)}일 회의 · 확신 ${m.conf} / 5`)),'괜찮음이 나온 회의 없음');return out;}

/* 보유 종목 밑에 다는 리스크관리부 한 줄. 가장 급한 것 하나. q: {price,qty,rate,creditQty,due(만기까지 날),share(회사 자금 비중 %)}, stop: 지지 가격 */
function riskLine(q,stop){const w=n=>Math.round(n).toLocaleString('ko-KR');if(q.due!=null&&q.due<=7)return {bad:true,text:q.due<0?'신용 만기가 지났습니다. 상환부터 확인하셔야 합니다.':`신용 만기까지 ${q.due}일 남았습니다. 상환 계획부터 정하셔야 합니다.`};
 if(!(q.price>0))return {bad:false,text:'현재가를 받지 못해 위험을 계산하지 않았습니다.'};
 if(stop>0&&q.price<=stop)return {bad:true,text:`구조 지지 ${w(stop)}원 아래입니다. 손절할지부터 정하셔야 합니다.`};
 if(q.share>=40)return {bad:true,text:`회사 자금의 ${Math.round(q.share)}%가 이 종목에 있습니다. 더 사는 것은 반대합니다.`};
 if(!(stop>0))return {bad:false,text:'지지 가격을 계산하지 못했습니다. 손절 가격을 직접 정해 두셔야 합니다.'};
 const far=(stop/q.price-1)*100,cost=(q.price-stop)*q.qty;return {bad:far>-3,text:`${far>-3?'지지가 바로 아래입니다. ':''}${w(stop)}원까지 ${far.toFixed(1)}%, 거기서 손절하면 지금보다 ${w(cost)}원 줄어듭니다.${q.creditQty>0?' 신용 이자도 붙고 있습니다.':''}`};}
return {SECTIONS,FRESH,stage,cut,sections,passed,latest,SETUP,hits,prep,scanSetups,total,others,LIMIT,value,picks,riskLine};
});
