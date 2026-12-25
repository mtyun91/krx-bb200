/* 전체 회의 — 장 전(미국 증시와 오늘 준비)과 장 마감(오늘 결과와 다음 거래일 준비). 부서마다 맡은 자료만 보고 보고하고 본부장이 정리함.
   조회만 하며 주문과 무관. 회사 자금과 대표 일정(own)은 AI와 노션에 보내지 않고 이 화면에만 보임 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanBriefing=api;})(globalThis,function(){
'use strict';
const NAME={pre:'장 전 회의',close:'장 마감 회의'},r2=v=>Math.floor(v*100+.5)/100,avg=a=>a.reduce((s,x)=>s+x,0)/a.length,won=v=>Math.round(v).toLocaleString('ko-KR'),pc=v=>(v>0?'+':'')+v.toFixed(2)+'%';
const MAX=12,WINDOW={pre:[480,539],close:[950,1439]};
// 직원에게 주는 계산값. 중계기의 staff_figures · staff_flow_sum · staff_stop 과 같은 식
function figures(bars){if(!bars||bars.length<21)return {};const c=bars.map(b=>b.c),n=c.length,last=c[n-1],out={};
 for(const k of [5,20,60])if(n>k)out[`${k}일수익률%`]=r2((last/c[n-1-k]-1)*100);for(const k of [20,60,200])if(n>=k)out[`${k}일선거리%`]=r2((last/avg(c.slice(-k))-1)*100);
 const y=bars.slice(-250);out['52주고점거리%']=r2((last/Math.max(...y.map(b=>b.h))-1)*100);out['52주저점거리%']=r2((last/Math.min(...y.map(b=>b.l))-1)*100);
 out['하루평균변동폭%']=r2(avg(Array.from({length:14},(_,j)=>{const i=n-14+j;return Math.max(bars[i].h,c[i-1])-Math.min(bars[i].l,c[i-1]);}))/last*100);
 const v20=avg(bars.slice(-20).map(b=>b.v));if(v20>0)out['최근5일거래량배수']=r2(avg(bars.slice(-5).map(b=>b.v))/v20);
 let k=0;for(let i=n-1;i>0&&c[i]!==c[i-1]&&(k===0||c[i]>c[i-1]===k>0);i--)k+=c[i]>c[i-1]?1:-1;out['연속상승하락일']=k;return out;}
function flowSum(rows){rows=(rows||[]).filter(r=>r.foreign!=null&&r.inst!=null);if(!rows.length)return {};const out={};
 for(const [key,name] of [['foreign','외국인'],['inst','기관']]){const a=rows.map(r=>r[key]);let n=0;while(n<a.length&&a[n]&&a[n]>0===a[0]>0)n++;out[name+'5일합']=a.slice(0,5).reduce((s,x)=>s+x,0);out[name+'연속일']=a[0]>0?n:n?-n:0;}
 const vol=rows.slice(0,5).reduce((s,r)=>s+(r.vol||0),0);if(vol>0)out['외국인기관5일합_거래량대비%']=r2((out.외국인5일합+out.기관5일합)/vol*100);return out;}
// 리스크관리부 기준(2026-12-23 대표 결정): 5일선과의 거리를 먼저, 이어 20일선·배열·거래량. 중계기의 staff_check 와 같은 식. value: 20일 평균 거래대금(억)
const NEAR={gap:2,vol:.7,value:30};
function riskFacts(bars,value){if(!bars||bars.length<61)return {};const c=bars.map(b=>b.c),last=c.at(-1),ma=n=>avg(c.slice(-n)),[a,b,d]=[5,20,60].map(ma),swing=figures(bars)['하루평균변동폭%'],gap=(last/a-1)*100,far=(last/b-1)*100,v=(x,y)=>avg(bars.slice(x,y).map(q=>q.v)),was=v(-25,-5),v20=v(-21,-1),line=a>b&&b>d?'정배열':a<b&&b<d?'역배열':'섞임',out={'5일선':Math.round(a),'5일선거리%':r2(gap),'20일선거리%':r2(far),배열:line},see=[];
 if(swing>0)out['5일선거리_하루변동폭배수']=r2(gap/swing);if(was>0)out['최근5일거래량_그전20일대비배수']=r2(v(-5)/was);if(v20>0)out['당일거래량_20일평균대비배수']=r2(bars.at(-1).v/v20);if(value!=null)out['평균거래대금억']=r2(value);
 if(last<a)see.push('5일선 아래');else if(swing>0&&gap>NEAR.gap*swing)see.push('5일선에서 멂');if(last<b)see.push('20일선 아래');if(line==='역배열')see.push('역배열');if(was>0&&v(-5)<NEAR.vol*was)see.push('거래량이 그전보다 적음');if(value!=null&&value<NEAR.value)see.push('거래대금 적음');out.걸리는것=see;return out;}
function stopFacts(price,support,resistance,fig){if(!(support>0&&support<price))return '지지 아래이거나 지지를 계산하지 못함';const loss=(support/price-1)*100,swing=fig['하루평균변동폭%'],out={'지지까지%':r2(loss),'신용이자14일%':.35};
 if(swing)out['지지까지_하루변동폭배수']=r2(-loss/swing);if(resistance>price){out['저항까지%']=r2((resistance/price-1)*100);out.손익비=r2((resistance-price)/(price-support));}return out;}
// 첫 줄 "판단: 긍정 | 결론" 과 "주목: 이름 | 재료 | 이유" 를 읽음. 형식이 다르면 짐작하지 않고 비워 둠
function parse(text,names=[]){const focus=[],body=[];let stance='';String(text||'').trim().split('\n').forEach((line,i)=>{
  const j=i===0&&/^[\s*#]*판단\s*[:：]\s*\**\s*(긍정|중립|부정)\**\s*(?:[|·]\s*(.*))?$/.exec(line);if(j){stance=j[1];if(j[2])body.push(j[2].replace(/\*\*/g,'').trim());return;}
  const f=/^[\s\-*•]*\**주목\**\s*[:：]\s*(.+)$/.exec(line);if(f){const [name,issue='',why='']=f[1].split('|').map(x=>x.replace(/\*\*/g,'').trim());if(names.includes(name)&&focus.length<5&&!focus.some(x=>x.name===name))focus.push({name,issue:issue.slice(0,20),why:why.slice(0,200)});return;}
  body.push(line);});return {stance,text:body.join('\n').trim(),focus};}
const kst=t=>new Date(t+324e5).toISOString().slice(0,16).replace('T',' ');
// 최근 기사만, 같은 제목은 한 번
function recent(items,hours,now,n){const seen=new Set();return (items||[]).filter(x=>{const k=String(x.title).replace(/[^0-9a-z가-힣]/gi,'').slice(0,24);if(!x.at||x.at<now-hours*36e5||x.at>now+36e5||seen.has(k))return false;seen.add(k);return true;}).slice(0,n);}
// 종목 발굴: 미국에서 강하고 약한 곳과 국내 조건검색 결과를 계산으로 정리
function scoutText(kind,us,scan){const out=[],ok=g=>us.filter(x=>x.group===g&&!x.error).sort((a,b)=>b.chg-a.chg),l=a=>a.map(x=>`${x.name} ${pc(x.chg)}`).join(', ');
 if(kind==='pre'){const s=ok('업종'),t=ok('종목').filter(x=>x.sym!=='EWY'),hi=[...s,...t].filter(x=>x.fig['52주고점거리%']>=-2);if(s.length)out.push('미국 종목 발굴',`- 강한 업종: ${l(s.slice(0,3))}`,`- 약한 업종: ${l(s.slice(-3).reverse())}`);if(t.length)out.push(`- 강한 대형주: ${l(t.slice(0,3))}`,`- 약한 대형주: ${l(t.slice(-3).reverse())}`);if(hi.length)out.push(`- 52주 고점 2% 안: ${hi.map(x=>x.name).slice(0,8).join(', ')}`);if(!s.length&&!t.length)out.push('미국 자료를 받지 못했습니다.');}
 out.push('국내 조건검색');out.push(...(scan.hits.length?scan.hits.slice(0,8).map(x=>`- ${x.name} · ${x.why}`):['- 조건에 맞는 종목 없음']));if(scan.ready?.length)out.push('준비 종목',...scan.ready.slice(0,4).map(x=>`- ${x.종목} · ${won(x.넘는가격)}원을 넘으면 매수 신호 (${x['상단선까지%']}% 남음)`));if(scan.near.length)out.push(`- 가까운 종목: ${scan.near.slice(0,5).map(x=>x.name).join(', ')}`);if(!scan.on)out.push('- 지금 검색이 꺼져 있어 마지막 결과입니다.');return out.join('\n');}
/* h: {now(), clock():ms, codes(), name, look(code), themes(code), request, send(body), book(who), scan(), fund(), plans():[글], last(kind):지난 전체 회의, tally():오늘 회의 분류,
       stopped(), changed(), say(item)}  rec: 화면에 바로 보이는 기록(items·busy) */
async function run(kind,rec,h){const pre=kind==='pre',now=h.clock(),day=h.now().day,scan=h.scan(),stop=()=>{if(h.stopped())throw Error('회의 중단');},soft=p=>p.catch(()=>null),news=(q,n=15)=>soft(h.request('/news',{q,n}).then(r=>r.items||[]));
 const work=(w,on)=>{rec.busy[on?'add':'delete'](w);h.changed();};work('scout',true);work('chart',true);work('flow',true);
 const hours=pre?24*(globalThis.PartisanDays||require('./days.js')).since(day):15;
 const [us,kospi,kosdaq,...heads]=await Promise.all([pre?soft(h.request('/market/us',{})):null,soft(h.request('/market/index',{sym:'^KS11',range:'1y'})),soft(h.request('/market/index',{sym:'^KQ11',range:'1y'})),...(pre?['뉴욕증시','미국 증시 반도체','연준 금리']:['코스피 마감','코스닥 마감','증시 외국인 기관']).map(q=>news(q))]);stop();
 const usRows=us?.items||[],good=g=>usRows.filter(x=>x.group===g&&!x.error);
 // 종목 자료: 보유·관심, 자리가 남으면 조건검색에서 찾은 종목
 // 준비 종목은 자리를 남겨 두어 관심 종목이 많아도 빠지지 않게 함
 const prep=(scan.ready||[]).slice(0,4),extra=[...new Set([...scan.hits.slice(0,4).map(x=>x.code),...prep.map(x=>x.code)])],own=h.codes(),codes=[...new Set([...own.slice(0,MAX-extra.filter(c=>!own.slice(0,MAX-extra.length).includes(c)).length),...extra,...own,...scan.hits.map(x=>x.code)])].slice(0,MAX),stocks=[],sets=prep.length?{준비종목:prep.map(({code,...x})=>x)}:{};
 for(const code of codes){stop();const x=await soft(h.look(code));if(!x)continue;const [f,i,n]=await Promise.all([soft(h.request('/krx/flow',{code})),soft(h.request('/krx/info',{code})),news(h.name(code),10)]);stocks.push({code,name:h.name(code),x,fig:figures(x.bars),risk:riskFacts(x.bars,x.bars?.at(-1)?.value20),flow:f?.items||null,info:i,news:n===null?null:recent(n.filter(t=>t.title.includes(h.name(code))),pre?hours+15:hours,now,4)});}
 stop();if(!pre&&stocks.length&&!stocks.some(s=>s.x.today)&&kospi?.bars?.at(-1)?.t!==day)throw Error('오늘 시세가 없습니다. 휴장일이면 회의를 열지 않습니다');
 // 지수에 전 거래일이 빠졌으면 등락률을 내지 않음(이틀 전 값과 견주게 됨)
 const traded=stocks.flatMap(s=>(s.x.bars||[]).slice(-3).map(b=>b.t));
 const index=[['코스피',kospi],['코스닥',kosdaq]].filter(([,d])=>d?.bars?.length>21).map(([name,d])=>{const b=d.bars,c=b.at(-1).c,skip=d.gap?.length||traded.some(t=>t>b.at(-2).t&&t<b.at(-1).t);return {name,day:b.at(-1).t,price:c,chg:skip?null:r2((c/b.at(-2).c-1)*100),fig:figures(b)};});
 rec.market=[...index.map(x=>['국내',x.name,x.price,x.chg]),...usRows.filter(x=>!x.error).map(x=>[x.group==='위험'?'위험 지표':'미국 '+x.group,x.sym==='^TNX'?`${x.name} ${x.price}% (${pc(x.diff)}p)`:x.name,x.price,x.sym==='^TNX'?null:x.chg])];rec.usDay=us?.day||'';
 const market=recent(heads.flat().filter(Boolean).sort((a,b)=>b.at-a.at),hours,now,12);rec.news=[...stocks.flatMap(s=>s.news||[]).slice(0,8),...market].slice(0,20).map(({title,source,link})=>({title,source,link}));
 const head={회의:pre?'장 전':'장 마감',지금:h.now().text.slice(0,16),...(pre?{미국기준일:us?.day||'받지 못함',미국장중:!!us?.live}:{})},row=(a,full=true)=>a.length?a.map(x=>({이름:x.name,값:x.price,'등락%':x.chg??'전 거래일 값을 받지 못함',...(full?x.fig:{})})):'받지 못함',title=a=>a===null?'받지 못함':a.map(x=>`${kst(x.at)} ${x.title} (${x.source||''})`);
 const list=f=>stocks.length?stocks.map(s=>({종목:s.name,현재가:s.x.price,'등락%':r2((s.x.price/s.x.prev-1)*100),...f(s)})):'확인할 종목 없음',sup=s=>({지지:Math.round(s.x.sup)||'없음',저항:Math.round(s.x.res)||'없음',손절계산:stopFacts(s.x.price,s.x.sup,s.x.res,s.fig)});
 const old=h.last(pre?'close':'pre'),before=old&&(pre||old.day===day)?{[pre?'지난회의':'장전회의']:{날짜:old.day,정리:old.items.find(o=>o.who==='lead')?.text||''}}:{};
 const put=o=>{rec.items.push(o);h.say(o);h.changed();},said=()=>rec.items.filter(o=>!o.error).map(o=>({부서:{scout:'종목 발굴',chart:'퀀트분석부',flow:'투자전략부',risk:'리스크관리부'}[o.who],판단:o.stance||'없음',내용:o.text}));
 put({who:'scout',stance:'',text:scoutText(kind,usRows,scan)});work('scout',false);
 const names=stocks.map(s=>s.name).concat(scan.hits.map(x=>x.name),prep.map(x=>x.종목));
 const ask=async(who,facts)=>{if(h.stopped())return;work(who,true);const b=h.book(who);try{const r=await h.send({purpose:'staff_day_'+who,facts:{...head,...facts,...sets,...(b.length?{업무수첩:b}:{}),...(h.crew?.(who).length?{부서원업무:h.crew(who)}:{})}}),p=parse(r.text,names);if(who==='lead')rec.focus=p.focus;put({who,stance:p.stance,text:p.text,model:r.model||''});}catch(e){put({who,stance:'',text:'',error:e.message});}finally{work(who,false);}};
 await Promise.all([
  ask('chart',{...(pre?{미국지수:row(good('지수')),미국업종:row(good('업종')),미국종목:row(good('종목'))}:{}),국내지수:row(index),우리종목:list(s=>({...sup(s),...s.fig,맞은신호:(s.x.now?.items||[]).filter(i=>i.hit).map(i=>i.name),새로맞은신호:(s.x.now?.items||[]).filter(i=>i.hit&&!s.x.was?.items.find(p=>p.id===i.id)?.hit).map(i=>i.name)}))}),
  ask('flow',{...(pre?{미국지수:row(good('지수'),false),미국업종:row(good('업종'),false),미국종목:row(good('종목'),false),원달러:row(good('위험').filter(x=>x.sym==='KRW=X'),false)}:{국내지수:row(index,false)}),시장뉴스:heads.every(x=>x===null)?'받지 못함':title(market),우리종목:list(s=>({업종:s.info?.sector||'받지 못함',핵심재료:h.themes(s.code,s.info?.sector),뉴스:title(s.news),수급기준일:s.flow?.[0]?.date||'',수급:s.flow?flowSum(s.flow):'받지 못함'}))})]);
 if(!rec.items.some(o=>o.who!=='scout'&&!o.error)){if(h.stopped())throw Error('회의 중단');throw Error(rec.items.find(o=>o.error)?.error||'직원 답이 없습니다');}
 const fund=h.fund();if(fund)rec.own.push({who:'risk',text:fund});
 await ask('risk',{...(pre?{위험지표:good('위험').length?good('위험').map(x=>({이름:x.name,값:x.price,...(x.sym==='^TNX'?{'변화%p':x.diff}:{'등락%':x.chg}),'5일수익률%':x.fig['5일수익률%'],'20일수익률%':x.fig['20일수익률%'],'52주고점거리%':x.fig['52주고점거리%']})):'받지 못함'}:{}),국내지수:row(index),우리종목:list(s=>({...sup(s),리스크점검:s.risk,종목상태:(s.info?.flags||[]).map(f=>f.text),'신용잔고율%':s.info?.creditRate??null})),...before,앞선보고:said()});
 await ask('lead',{우리종목:list(sup),...(pre?{}:{오늘종목회의:h.tally()||'없음'}),...before,부서보고:said()});
 const plans=h.plans();if(plans.length)rec.own.push({who:'sec',text:plans.join('\n')});
 return rec;}
// 지금 자동으로 열 회의. 하루에 종류마다 한 번
function due(k,weekday,done){return weekday?Object.keys(WINDOW).find(x=>k.min>=WINDOW[x][0]&&k.min<=WINDOW[x][1]&&!done(x))||'':'';}
return {NAME,WINDOW,figures,flowSum,riskFacts,stopFacts,parse,recent,scoutText,run,due};
});
