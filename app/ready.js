/* 준비 종목과 매수 안내 — 모두 매매 기준(app/rule.js) 하나에서 나옴. 새 매수 조건을 만들지 않고 AI를 부르지 않음. 주문과 이어지지 않음.
   준비 종목: 넘는 날 조건만 빼고 다 맞은 채 상단선 가까이 온 종목. 직원 의견은 저마다 맡은 자료로 셈한 한 줄이고, 말로 하는 의견은 회의에서 나옴 */
(function(root,factory){const node=typeof module==='object'&&module.exports,api=factory(node?require('./rule.js'):root.PartisanRule,node?require('./core.js'):root.PartisanCore);if(node)module.exports=api;else root.PartisanReady=api;})(globalThis,function(R,C){
'use strict';
const won=v=>Math.round(v).toLocaleString('ko-KR'),pc=(v,d=1)=>`${v>0?'+':''}${v.toFixed(d)}%`,num=v=>typeof v==='number'&&Number.isFinite(v);
const share=v=>v>=1e4?`${Math.round(v/1e4).toLocaleString('ko-KR')}만 주`:`${won(v)}주`;
/* 직원마다 한 줄. r: 검색 때 셈한 값, x: {info, flow(수급계산), others[자리], talk(제목에 나온 수), meet:{kind,at}}. mark: good 좋음 · bad 걱정 · mid 보통 · none 자료 없음 */
function opine(r,x={}){const out=[],say=(who,mark,text)=>out.push({who,mark,text}),i=x.info,f=x.flow,see=r.see||[];
 say('scout',!x.us?'none':x.us.sum>=1?'good':x.us.sum<=-1?'bad':'mid',x.us?`${x.us.text}. 해외 분위기만 보고 종목을 정하지는 않습니다`:'해외 시세를 아직 받지 못했습니다');
 say('chart',r.score>=60?'good':r.score<50?'bad':'mid',`준비도 ${Math.round(r.score)}점. 하루 움직임의 ${r.atr.toFixed(1)}배 거리입니다${r.over==null?'':`. 위쪽 물량 ${Math.round(r.over*100)}%`}`);
 say('hunt',x.others?.length||r.chance>=30?'good':'mid',`준비 조건이 다 맞고 상단선까지 ${r.left.toFixed(1)}% 남았습니다${x.others?.length?`. 다른 매매법에서도 ${x.others.join(', ')} 자리입니다`:''}`);
 say('past','mid',r.n?`이 종목은 지난 돌파 ${r.n}번 가운데 ${r.fake}번 되밀렸습니다`:'이 종목은 지난 돌파가 없어 견줄 것이 없습니다');
 say('value',!i?'none':i.per<0?'bad':i.per>0&&i.per<=12&&i.pbr>0&&i.pbr<=1?'good':'mid',!i?'기업 정보를 아직 받지 못했습니다':i.per<0?'적자 기업입니다. 버티는 기간을 짧게 봅니다':`PER ${i.per>0?(+i.per).toFixed(1):'없음'}, PBR ${i.pbr>0?(+i.pbr).toFixed(2):'없음'}입니다`);
 const a=f?.외국인5일합,b=f?.기관5일합;say('flow',!num(a)||!num(b)?'none':a>0&&b>0?'good':a<0&&b<0?'bad':'mid',!num(a)||!num(b)?'수급을 아직 받지 못했습니다':a>0&&b>0?'외국인과 기관이 5일 동안 함께 샀습니다':a<0&&b<0?'외국인과 기관이 5일 동안 함께 팔았습니다':`${a>0?'외국인':'기관'}만 5일 동안 샀습니다`);
 say('trend',!num(x.talk)?'none':x.talk>=3?'bad':'mid',!num(x.talk)?'영상과 뉴스 자료가 아직 없습니다':x.talk>=3?`영상과 뉴스 제목 ${x.talk}건에 나와 관심이 몰렸습니다`:x.talk?`영상과 뉴스 제목 ${x.talk}건에 나왔습니다`:'영상과 뉴스에서 아직 조용합니다');
 const flags=(i?.flags||[]).map(t=>t.text||t);if(r.why?.length)flags.unshift(r.why.join(', '));say('risk',flags.length||see.length>1?'bad':see.length?'mid':'good',flags.length?flags.join(', '):see.length?see.join(', '):'5일선과 거래대금에서 걸리는 것이 없습니다');
 say('trade',r.value>=100?'good':'mid',`하루 평균 ${won(r.value)}억 거래됩니다. 넘는 날 ${share(r.vol)} 넘게 거래되는지 봅니다`);
 say('audit','mid',r.chance?`비슷한 자리에서 20거래일 안에 매수 신호가 난 것이 100번에 ${r.chance}번쯤입니다`:'지금 기준은 지난 자료로 확률을 재지 않았습니다');
 const good=out.filter(o=>o.mark==='good').length,bad=out.filter(o=>o.mark==='bad').length;
 say('lead',bad>good?'bad':good>bad+1?'good':'mid',`좋게 본 직원 ${good}명, 걱정하는 직원 ${bad}명입니다. ${bad>good?'걱정부터 풀려야 합니다':'넘는지 지켜봅니다'}`);
 say('sec',x.meet?'mid':'none',x.meet?`${x.meet.at} 회의에서 ${x.meet.kind||'의견 갈림'}으로 정했습니다`:'아직 회의하지 않았습니다');return out;}
const tally=L=>({good:L.filter(o=>o.mark==='good'&&o.who!=='lead').length,bad:L.filter(o=>o.mark==='bad'&&o.who!=='lead').length});

/* ── 매수 안내. 대표의 다섯 단계 가운데 어디이고, 언제 사고, 틀리면 어디서 나오고, 언제 파는지.
   x: {bars, i, rule, signal(그날 매수 신호), flow(흐름이 이어지는 중이면 flow.read 의 on), held, live(오늘 봉이 진행 중)} */
const STEPS=['많이 내림','횡보','밴드 좁아짐','돌파','버티기'],PART={drop:0,bottom:0,baseRange:1,peak:1,prior:1,mesh:1,align:1,width:2};
function guide(x){const {bars,i}=x,b=bars[i];if(!b?.ready)return null;const c=R.check(bars,i,x.rule);if(!c)return null;const r=R.local(x.rule),buy=x.flow?.buy,sig=x.signal,ma=r.ma,crossed=R.crossed(bars,i),z=x.live?R.ready(bars,i-1,x.rule,b):R.ready(bars,i,x.rule);
 const at=buy?R.check(bars,buy.at,x.rule):null,base=at?at.conds:z?z.conds:c.conds,step=STEPS.map((name,k)=>{if(k===3)return {name,ok:!!(sig||buy)};if(k===4)return {name,ok:!!buy&&!sig};const L=base.filter(q=>PART[q.k]===k);return {name,ok:L.length?L.every(q=>q.ok):null};});
 const how=r.buy===1?'다음 거래일 시가':r.buy===2?`다음 거래일 시가에 ${r.first}%, 지지 확인 뒤 나머지`:'지지를 확인한 다음 날',cut=r.stop===2?'직전 60일 저가를 종가로 깨면':'넘은 날의 저가를 종가로 깨면',leave=`${ma}일선 아래로 마감하면${r.half?`. ${r.half}% 오르면 절반`:''}${r.hold?`. 길어도 ${r.hold}거래일`:''}`;
 const hot=(k,px)=>{const w=C.careful(bars,k,px).why;return w.length?`${w.join(', ')}. 처음 본 542곳에서는 이런 신호가 손해였지만, 규칙을 만들 때 쓰지 않은 2,253곳에서는 다른 신호와 다르지 않았습니다.`:'';};let hold='',firm=C.holding(bars,i)?.ok;
 const rows=[],put=(k,v,s='')=>rows.push([k,v,s]),far=v=>pc((v/b.c-1)*100);let act,tone,say,miss=[];
 if(buy&&!sig||x.held){const stop=buy?.stop,line=buy?.line??c.line;
  if(x.held){const cutNow=stop>0&&b.c<stop,out=b.c<line;act=cutNow||out?'정리 살핌':'버티기';tone=act==='버티기'?'good':'bad';say=cutNow?`돌파한 날 저가 ${won(stop)}원을 종가로 깼습니다`:out?`${ma}일선 ${won(line)}원 아래에 있습니다`:'파는 조건에 걸리지 않았습니다';}
  else{hold=hot(buy.at);act='새로 사지 않음';tone='mid';say=`${i-buy.at}거래일 전에 매수 신호가 났습니다. 사는 날은 지났습니다`;}
  if(stop>0)put('틀리면',`${won(stop)}원`,`종가로 깨면 정리. 지금 값에서 ${far(stop)}`);put('파는 때',`${won(line)}원`,`${ma}일선. 종가로 깨면 정리. ${far(line)}`);}
 else if(sig){hold=hot(sig.at??i);act=hold?'매수 보류':'매수 신호';tone=hold?'near':'good';say=sig.kind==='retest'?'넘은 뒤 지지를 확인했습니다':'조건이 다 맞은 채 상단선을 넘었습니다';put('사는 때',x.live?'오늘 종가까지 지키면 다음 거래일 시가':how,x.live?'아직 장중이라 종가에 바뀔 수 있음':'');put('틀리면',`${won(sig.stop)}원`,`종가로 깨면 정리. ${far(sig.stop)}`);put('파는 때',`${won(c.line)}원`,leave);}
 else if(crossed){miss=c.conds.filter(q=>q.ok===false);act='사지 않음';tone='mid';say=`상단선을 넘었지만 ${c.n}가지 가운데 ${c.met}가지만 맞습니다`;}
 else if(b.c>b.upper&&!z){let k=i;while(k>i-60&&!R.crossed(bars,k))k--;const w=k>i-60?R.check(bars,k,x.rule):null;if(w&&!c.wait){miss=w.conds.filter(q=>q.ok===false);act='사지 않음';tone='mid';say=`${i-k}거래일 전에 상단선을 넘었지만 ${w.n}가지 가운데 ${w.met}가지만 맞았습니다`;if(x.flow?.ma20)put('깨지는 값',`${won(x.flow.ma20)}원`,`20일선. ${far(x.flow.ma20)}`);}else{act='새로 사지 않음';tone='mid';say=c.wait?'넘은 뒤 지지를 확인하는 중입니다':'이미 상단선 위에 있습니다. 아래에서 다시 준비한 뒤 넘는지 봅니다';}}
 else if(z){miss=z.conds.filter(q=>q.ok===false);act=z.near?'준비':'기다림';tone=z.near?'near':'cold';say=z.near?'넘는 날만 남았습니다':miss.length?`준비 조건 ${z.n}가지 가운데 ${z.met}가지가 맞습니다`:`준비는 됐지만 상단선까지 ${z.left.toFixed(1)}% 남았습니다`;
  if(z.near)hold=hot(i,z.px);put('사는 값',`${won(z.px)}원 위에서 마감`,`${x.live?'오늘':'다음 거래일'} 기준. ${far(z.px)}`);if(z.vol)put('거래량',`${share(z.vol)} 이상`,`${x.live?`지금 ${share(b.v)}`:'20일 평균의 '+r.vol+'배'}`);put('사는 때',how,'양봉으로 넘은 날 다음');put('틀리면',cut,'');put('파는 때',leave,'');}
 else return null;
 return {act,tone,say,step,rows,miss:miss.map(q=>[q.label,q.value]),chance:z?.near?z.chance:null,hold,firm:firm&&!hold&&act!=='정리 살핌'};}
// 가이드를 맡은 직원이 하는 말. 안내에서 나온 값만 씀
function talk(g){const lack=()=>g.miss.slice(0,2).map(m=>m[0].split(' (')[0]).join(', '),v=k=>g.rows.find(r=>r[0]===k)?.[1]||'',cut=v('틀리면')||v('깨지는 값');return {'매수 신호':`오늘 종가로 조건이 다 맞았습니다. 사신다면 ${cut}을 종가로 깨는 날 바로 나온다고 정하고 사야 합니다.`,'매수 보류':`신호가 났습니다. 급하게 올라왔거나 버틴 날이 적은 자리입니다. 사신다면 ${cut}을 종가로 깨는 날 바로 나온다고 정하고 사야 합니다.`,'준비':g.hold?'가까이 왔지만 급하게 올라왔거나 버틴 날이 적은 자리입니다. 넘으면 깨지는 값부터 정하시죠.':`아직 사지 마시고 ${v('사는 값')}하는지 보시죠. 거래량은 ${v('거래량')} 필요합니다.`,'기다림':g.miss.length?`지금은 볼 자리가 아닙니다. ${lack()} 조건이 먼저 맞아야 합니다.`:`모양은 갖췄습니다. ${v('사는 값')}하는 날까지 기다리시죠.`,'사지 않음':`넘기는 했지만 ${lack()||'몇 가지'} 조건이 모자랍니다. 따라 사지 말고 쉬는 동안 자리를 지키는지 보시죠.`,'새로 사지 않음':`지금 따라 사면 틀렸을 때 많이 잃습니다. ${cut?`이미 갖고 계시면 ${cut}을 지키는지만 보세요.`:'다시 준비되는 모양을 기다리시죠.'}`,'버티기':`팔 이유가 아직 없습니다. ${v('파는 때')||cut}을 종가로 깨기 전까지는 들고 가시죠.`,'정리 살핌':'파는 기준에 걸렸습니다. 되돌릴 이유를 찾지 말고 정리할지부터 정하시죠.'}[g.act]||g.say;}
/* 차트 위 카드. x: {bars, i, on(flow.read 의 on), guide, flow(최근 날이 앞인 수급), live}. 목표가는 매매 기준에 없어 넣지 않음 */
const AFTER=20;
function cards(x){const {bars,i}=x,b=bars[i],p=bars[i-1],out=[],put=(k,v,s='',tone='')=>out.push({k,v,s,tone});if(!b?.ready||i<250)return out;const far=v=>pc((v/b.c-1)*100);
 put('추세',x.on?`${x.on.days}일째`:'없음',x.on?`${x.on.text}부터 ${pc(x.on.rate)}`:'시작을 기다림',x.on?x.on.rate>0?'up':'down':'');
 let hi=0,lo=Infinity;for(let k=i-249;k<=i;k++){hi=Math.max(hi,bars[k].h);lo=Math.min(lo,bars[k].l);}const at=hi>lo?(b.c-lo)/(hi-lo)*100:50;put('1년 자리',at>=75?'고가권':at<=25?'저가권':'중간',`바닥 0, 꼭대기 100에서 ${at.toFixed(0)}`);
 const vol=p.vol20>0?b.v/p.vol20:null;put('거래량',vol==null?'—':`${vol.toFixed(1)}배`,`20일 평균과 견줌${x.live?'. 장중':''}`,vol>=1.5?'hot':'');
 const cut=x.guide?.rows.find(r=>['틀리면','깨지는 값'].includes(r[0])&&/원$/.test(r[1])),line=cut?+cut[1].replace(/\D/g,''):b.ma20;put(cut?cut[0]==='틀리면'?'손절선':'깨지는 값':'20일선',`${won(line)}원`,`${line<b.c?'지금 값에서':'이미 아래.'} ${far(line)}`,line>b.c?'down':'');
 put('넘을 선',`${won(b.upper)}원`,b.c>b.upper?`넘어 있음. ${pc((b.c/b.upper-1)*100)} 위`:`${far(b.upper)} 남음`);
 const L=x.flow?.length>=5?x.flow.slice(0,5):null,sum=k=>L.reduce((s,r)=>s+(+r[k]||0),0),w=n=>`${n>0?'+':n<0?'-':''}${share(Math.abs(n))}`;if(L){const f=sum('foreign'),o=sum('inst');put('수급 5일',f>0&&o>0?'함께 삼':f<0&&o<0?'함께 팖':'엇갈림',`외국인 ${w(f)} · 기관 ${w(o)}`,f>0&&o>0?'up':f<0&&o<0?'down':'');}else put('수급 5일','—','자료를 받는 중');
 const r=[];for(let k=250;k+AFTER<=i;k++)if(R.crossed(bars,k)&&bars[k+1].o>0)r.push((bars[k+AFTER].c/bars[k+1].o-1)*100);const m=r.length?r.reduce((a,c)=>a+c,0)/r.length:0;put('지난 돌파',r.length?`${r.length}번 평균 ${pc(m)}`:'없음',r.length?`${AFTER}거래일 뒤. 오른 것 ${r.filter(v=>v>0).length}번${r.length<10?'. 적어서 참고만':''}`:'견줄 것이 없음');return out;}
const html=(g,esc)=>!g?'':`<div class="guide g-${g.tone}"><header><b>${esc(g.act)}</b><span>${esc(g.say)}</span></header><ol>${g.step.map(s=>`<li class="${s.ok?'ok':s.ok==null?'none':''}">${esc(s.name)}</li>`).join('')}</ol>${g.rows.length?`<dl>${g.rows.map(([k,v,s])=>`<div><dt>${esc(k)}</dt><dd><b>${esc(v)}</b>${s?`<small>${esc(s)}</small>`:''}</dd></div>`).join('')}</dl>`:''}${g.firm?'<p class="firm">높은 자리에서 저점을 올리며 버티는 중입니다.</p>':''}${g.hold?`<p class="hold">${esc(g.hold)}</p>`:''}${g.miss.length?`<ul>${g.miss.map(([k,v])=>`<li>${esc(k)} <small>${esc(v)}</small></li>`).join('')}</ul>`:''}${g.chance?`<p>비슷한 자리에서 20거래일 안에 매수 신호가 난 것은 100번에 ${g.chance}번쯤입니다. 오를 확률이 아닙니다.</p>`:''}</div>`;

/* ── 준비 종목 표. h: {esc, rows():[검색 결과], others(code), talk(name), meet(code), request, flowSum, staff():[{id,name}], face(id), ok(), watch(), day(), sure()} */
function create(h){const $=id=>document.getElementById(id),got={};let open='',busy=false,last='';
 const more=r=>({...got[r.code],others:h.others(r.code),talk:h.talk(r.name),us:h.us?.(),meet:h.meet(r.code)}),list=()=>h.rows().map(r=>({...r,say:opine(r,more(r))}));
 async function fill(){if(busy||!h.ok())return;const r=h.rows().slice(0,12).find(r=>!got[r.code]||got[r.code].day!==h.day()||!got[r.code].flow&&Date.now()-got[r.code].at>6e5);if(!r)return;busy=true;try{const [i,f]=await Promise.all([h.request('/krx/info',{code:r.code}).catch(()=>null),h.request('/krx/flow',{code:r.code}).catch(()=>null)]);got[r.code]={day:h.day(),at:Date.now(),info:i&&!i.error?i:null,flow:f?.items?.length?h.flowSum(f.items):null};}finally{busy=false;}paint();}
 function paint(){const el=$('readyRows');if(!el||$('readyBox').offsetParent===null)return;const L=list(),W=new Set(h.watch()),names=Object.fromEntries(h.staff().map(p=>[p.id,p.name]));
  $('readyStat').textContent=L.length?`${L.length}종목`:'';const [say,act]=h.find(),f=say?`${h.esc(say)}${act?` <button type="button" class="text-button" data-ready-on>${act}</button>`:''}`:'';if($('readyFind').dataset.v!==f){$('readyFind').dataset.v=f;$('readyFind').innerHTML=f;}
  const t=L.slice(0,20).map(r=>{const n=tally(r.say),on=open===r.code;return `<tr><td><button class="symbol-link" data-screen-open="${h.esc(r.code)}"><b>${h.esc(r.name)}</b></button><small>${won(r.price)}원 ${pc(r.change,2)}</small></td><td><b>${won(r.px)}원</b><small>${r.left.toFixed(1)}% 남음</small></td><td>${share(r.vol)}</td><td>${r.chance?`${r.chance} / 100`:'재지 않음'}</td><td><button type="button" class="say-dots" data-ready-open="${h.esc(r.code)}" aria-expanded="${on}" title="직원 의견 펼치기">${r.say.map(o=>`<i class="${o.mark}"></i>`).join('')}<span>좋음 ${n.good} · 걱정 ${n.bad}</span></button></td><td class="ready-do"><button type="button" class="button" data-ready-meet="${h.esc(r.code)}">회의</button><button type="button" class="icon-button" data-screen-watch="${h.esc(r.code)}" aria-label="${h.esc(r.name)} 관심 종목 추가" ${W.has(r.code)?'disabled':''}>${W.has(r.code)?'✓':'＋'}</button></td></tr>${on?`<tr class="ready-say"><td colspan="6"><div>${r.say.map(o=>`<p class="${o.mark}">${h.face(o.who)}<span><b>${h.esc(names[o.who]||'')}</b>${h.esc(o.text)}</span></p>`).join('')}</div></td></tr>`:''}`;}).join('')||`<tr><td colspan="6">${h.find()[0]||'전 종목을 확인했고 지금 준비된 종목이 없습니다'}</td></tr>`+(h.close?.()||[]).slice(0,15).map(r=>`<tr><td><button class="symbol-link" data-screen-open="${h.esc(r.code)}"><b>${h.esc(r.name)}</b></button><small>${won(r.price)}원 ${pc(r.change,2)}</small></td><td colspan="4">${h.esc(r.say)}</td><td class="ready-do"><button type="button" class="button" data-ready-meet="${h.esc(r.code)}">회의</button><button type="button" class="icon-button" data-screen-watch="${h.esc(r.code)}" aria-label="${h.esc(r.name)} 관심 종목 추가" ${W.has(r.code)?'disabled':''}>${W.has(r.code)?'✓':'＋'}</button></td></tr>`).join('');
  if(t!==last){last=t;el.innerHTML=t;}}
 $('readyBox').addEventListener('click',e=>{if(e.target.closest('[data-ready-on]')){$('liveScanBtn').click();return;}const o=e.target.closest('[data-ready-open]'),m=e.target.closest('[data-ready-meet]');if(o){open=open===o.dataset.readyOpen?'':o.dataset.readyOpen;last='';paint();}else if(m)h.run(m.dataset.readyMeet);});
 setInterval(()=>{if(!document.hidden)fill();},2500);
 // 전체 회의와 직원에게 넘기는 표
 const facts=(n=4)=>{const names=Object.fromEntries(h.staff().map(p=>[p.id,p.name]));return list().slice(0,n).map(r=>({code:r.code,종목:r.name,현재가:r.price,'상단선까지%':+r.left.toFixed(1),넘는가격:Math.round(r.px),필요거래량:Math.round(r.vol),'20거래일안신호_100번중':r.chance??'재지 않음',직원의견:r.say.filter(o=>o.mark!=='none'&&o.who!=='sec').map(o=>`${names[o.who]}: ${o.text}`)}));};
 return {paint,list,facts};}
return {opine,tally,guide,talk,cards,html,STEPS,create};
});
