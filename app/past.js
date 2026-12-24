/* 과거 시장(퀀트분석부)과 시장 위험(리스크관리부) 화면. 계산은 모두 중계기가 함(nh_bridge_core.py Past·risk_market).
   보고 참고하는 자료일 뿐 매매 기준, 신호, 주문을 바꾸지 않음 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanPast=api;})(globalThis,function(){
'use strict';
const sg=(v,d=1)=>v==null?'—':`${v>0?'+':''}${v.toFixed(d)}%`,ym=t=>`${t.slice(0,4)}.${t.slice(4,6)}`,tone=v=>v>0?'up':v<0?'down':'';
// 거래일 수를 읽기 쉽게
const span=n=>n==null?'—':n<250?`${Math.max(1,Math.round(n/21))}개월`:`${(n/250).toFixed(n<2500?1:0)}년`;
/* 원/달러와 외국인을 함께 읽은 한 줄 */
function pair(fx,foreign){if(!fx||!foreign)return '';const weak=fx.chg20>=1,strong=fx.chg20<=-1,sell=foreign.sum20<0;return weak&&sell?'원화가 약해지고 외국인도 파는 중':strong&&!sell?'원화가 강해지고 외국인도 사는 중':weak||strong?'환율과 외국인이 엇갈림':`환율은 큰 변화 없고 외국인은 ${sell?'파는':'사는'} 중`;}
const money=v=>Math.abs(v)>=1e4?`${v>0?'+':'-'}${(Math.abs(v)/1e4).toFixed(1)}조원`:`${v>0?'+':''}${v.toLocaleString('ko-KR')}억원`;
// 두 비율의 최근 120일
function line(L){if(!L||L.length<2)return '';const hi=Math.max(10,...L.map(x=>x[1])),p=k=>'M'+L.map((x,i)=>`${(i/(L.length-1)*200).toFixed(1)} ${(47-x[k]/hi*44).toFixed(1)}`).join('L');return `<svg viewBox="0 0 200 48" preserveAspectRatio="none" class="risk-line" role="img" aria-label="최근 ${L.length}거래일 흐름. 200일선 위 ${L[0][1]}%에서 ${L.at(-1)[1]}%, 상단선 위 ${L[0][2]}%에서 ${L.at(-1)[2]}%"><path d="${p(1)}" stroke="#aab3be"/><path d="${p(2)}" stroke="#e0b04a"/></svg>`;}
/* h: {esc, request, connected, visible():'past'|'risk'|'', changed} */
function create(h){const $=id=>document.getElementById(id),esc=h.esc;let v=null,r=null,at=0,rAt=0,busy=false,which='코스피',error='';
 function past(){if(h.visible()!=='past')return;const near=v?.near||{},n=near[which]||Object.values(near)[0],u=v?.usual;$('pastStat').textContent=!h.connected()?'시세를 연결하면 시작합니다':error||(!v?'받는 중':!v.on?'멈춤':v.status||'다음 자료 기다림');
  $('pastToggle').textContent=v?.on===false?'다시 시작':'멈추기';$('pastToggle').disabled=!v;for(const b of $('pastPick').children)b.classList.toggle('active',b.dataset.past===which);
  $('pastSum').innerHTML=n?`닮은 ${n.list.length}곳 가운데 60거래일 뒤 오른 곳 <b>${n.up60}</b>, 그 사이 10% 넘게 밀린 곳 <b>${n.deep}</b>${u?`<small>평소에는 ${u.up60}%가 오르고 ${u.deep}%가 10% 넘게 밀림</small>`:''}`:'날마다 한 번, 올해부터 1928년까지 거슬러 견줍니다.';
  $('pastNear').innerHTML=n?n.list.slice(0,6).map(x=>`<tr><td>${esc(x.market)}<small>${ym(x.from)} ~ ${ym(x.to)}</small></td><td>${x.like.toFixed(2)}</td>${x.after.map(a=>`<td class="${tone(a)}">${sg(a)}</td>`).join('')}<td class="${tone(x.dip)}">${sg(x.dip)}</td></tr>`).join(''):'<tr><td colspan="6">아직 없음</td></tr>';
  $('pastCrises').innerHTML=(v?.crises||[]).map(c=>`<tr><td>${esc(c.name)}<small>${esc(c.market)}</small></td><td class="down">${sg(c.drop)}</td><td>${span(c.fell)}</td><td>${c.back?span(c.back):'아직'}</td><td>${c.like?.[which]!=null?c.like[which].toFixed(2):'—'}</td></tr>`).join('')||'<tr><td colspan="5">아직 없음</td></tr>';
  $('pastEras').innerHTML=(v?.eras||[]).map(e=>`<tr><td>${esc(e.market)}<small>${e.from}~${e.to}년</small></td><td>${e.n}번</td><td>${e.n<20?'<small>표본 부족</small>':`<b class="${tone(e.avg20)}">${sg(e.avg20,2)}</b><small>아무 날 ${sg(e.any20,2)}</small>`}</td><td>${e.n<20?'—':`<b class="${tone(e.avg60)}">${sg(e.avg60,2)}</b><small>아무 날 ${sg(e.any60,2)}</small>`}</td></tr>`).join('')||'<tr><td colspan="4">시장 견주기를 마치면 종목을 하나씩 거슬러 봅니다.</td></tr>';
  $('pastBreaks').innerHTML=(v?.breaks||[]).map(x=>`<tr><td>${esc(x.name)}<small>${x.n.toLocaleString()}번</small></td>${x.n<20?'<td colspan="4"><small>표본 부족</small></td>':`<td>${x.hit5}%</td><td>${x.win}%</td><td><b class="${tone(x.avg)}">${sg(x.avg,2)}</b></td><td><small>${sg(x.old,2)} / ${sg(x.new,2)}</small></td>`}</tr>`).join('')||'<tr><td colspan="5">종목을 하나씩 거슬러 세는 중입니다.</td></tr>';
  $('sixRows').innerHTML=(v?.six||[]).map(x=>`<tr><td>${esc(x.name)}<small>${x.n.toLocaleString()}번</small></td>${x.n<20?'<td colspan="4"><small>표본 부족</small></td>':`<td>${x.up10}%</td><td>${x.win}%</td><td><b class="${tone(x.avg)}">${sg(x.avg,2)}</b></td><td><small>${sg(x.old,2)} / ${sg(x.new,2)}</small></td>`}</tr>`).join('')||'<tr><td colspan="5">종목을 하나씩 거슬러 세는 중입니다.</td></tr>';const own=Object.values(v?.own||{});$('sixStat').textContent=own.length?`조건검색 종목 ${own.length}개도 따로 봄`:'';
  $('pastCount').textContent=v?.stocks?`${v.stocks.toLocaleString()}종목 · 신호 ${v.hits.toLocaleString()}번`:'';
  const o=v?.notes?.[0];$('pastNote').hidden=!o;$('pastNote').innerHTML=o?`<small>${+o.day.slice(4,6)}월 ${+o.day.slice(6)}일 정리</small>${esc(o.text).replace(/\n+/g,'<br>')}${o.odd?.length?`<small class="down">자료에 없는 숫자: ${o.odd.map(esc).join(', ')}</small>`:''}`:'';}
 function risk(){if(h.visible()!=='risk')return;const w=r?.width,f=r?.fx,o=r?.foreign,none=t=>`<p class="small-note">${!h.connected()?'시세를 연결하면 계산합니다':r?.busy||!r?'계산하는 중':r.error?'자료를 받지 못함':t}</p>`;
  $('riskMarket').innerHTML=`<article class="kr-card"><header><b>시장 체력</b>${w?`<em class="${w.level==='약함'?'down':''}">${w.level||'—'}</em>`:''}</header>${w?`<p class="risk-big">${w.above.toFixed(0)}%<small>200일선 위</small></p><p class="risk-big gold">${w.top.toFixed(1)}%<small>200일 밴드 상단선 위</small></p>${line(w.line)}<p class="small-note">시가총액이 큰 ${w.n}종목${w.place==null?'':` · 1년 가운데 아래에서 ${w.place}% 자리`}</p>`:none('자료 없음')}</article>
  <article class="kr-card"><header><b>원/달러</b></header>${f?`<p class="risk-big">${f.price.toLocaleString('ko-KR')}<small>원</small></p><p>5일 <b class="${tone(f.chg5)}">${sg(f.chg5,2)}</b> · 20일 <b class="${tone(f.chg20)}">${sg(f.chg20,2)}</b></p><p class="small-note">오르면 원화 약세${f.place==null?'':` · 1년 가운데 아래에서 ${f.place}% 자리`}</p>`:none('자료 없음')}</article>
  <article class="kr-card"><header><b>외국인 순매수</b></header>${o?`<p class="risk-big ${tone(o.sum5)}">${money(o.sum5)}<small>5일</small></p><p class="risk-big ${tone(o.sum20)}">${money(o.sum20)}<small>20일</small></p><p class="small-note">큰 ${o.n}종목 합. 수량에 종가를 곱한 어림값</p>`:none('장 마감 뒤에 셉니다')}</article>`;
  $('riskPair').textContent=pair(f,o);}
 async function load(){if(!h.connected()||busy)return;busy=true;try{const see=h.visible(),t=Date.now();
   if(t-at>(see==='past'?12000:60000)){at=t;try{v=await h.request('/staff/past',{codes:h.codes?.()||[]});error='';}catch(_){error='중계기에서 받지 못함';}h.changed?.();past();}
   if(see==='risk'&&t-rAt>(r?.busy||!r?4000:600000)){rAt=t;try{r=await h.request('/risk/market',{});}catch(_){r??={error:1};}risk();}}finally{busy=false;}}
 $('pastPick').addEventListener('click',e=>{const k=e.target.dataset?.past;if(k){which=k;past();}});
 $('pastToggle').addEventListener('click',async()=>{try{v=await h.request('/staff/past',{on:v?.on===false});}catch(_){error='중계기에서 받지 못함';}past();h.changed?.();});
 return {load,own:c=>v?.own?.[c]||null,paint(){past();risk();load();},now:()=>!v?'':!v.on?'쉬는 중':v.team?.past||v.status||'다음 자료 기다림',team:id=>h.connected()&&v?.on&&v.phase==='stock'&&v.team?.[id]||'',busy:()=>!!(h.connected()&&v?.on&&v.phase),facts:()=>v?.facts||'아직 없음',
  risk:()=>r&&(r.width||r.fx)?{시장체력:r.width?{'200일선위%':r.width.above,'200일밴드상단위%':r.width.top,'1년가운데자리%':r.width.place,판정:r.width.level}:null,원달러:r.fx?{값:r.fx.price,'5일%':r.fx.chg5,'20일%':r.fx.chg20}:null,외국인큰종목순매수억원:r.foreign?{'5일':r.foreign.sum5,'20일':r.foreign.sum20}:null,주의:'시장 전체의 위험을 보는 참고. 종목의 찬성·반대나 매매 기준을 이것으로 바꾸지 않음'}:'확인 전'};}
return {create,pair,span,line,money};
});
