/* 위쪽 줄의 주요 지수. 국내·미국·환율을 색으로 나누고, 누르면 그 지수 차트를 지금 화면 위에 띄움. 보기만 하며 주문과 무관 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanTicker=api;})(globalThis,function(){
'use strict';
const GROUPS=[['kr','국내',['^KS11','^KQ11']],['us','미국',['^GSPC','^IXIC','^SOX']],['fx','환율',['KRW=X','^VIX']]],SHORT={'^SOX':'반도체','KRW=X':'원/달러','^VIX':'VIX'},MORE=['^SOX','^VIX'],OLD=6e5;
const num=v=>v==null||!Number.isFinite(v)?'—':v.toLocaleString('ko-KR',{minimumFractionDigits:2,maximumFractionDigits:2}),chg=v=>v==null||!Number.isFinite(v)?'':`<em class="${v>0?'up':v<0?'down':''}">${v>0?'+':''}${v.toFixed(2)}%</em>`;
/* h: {request, connected, esc, rule():매매 기준} */
function create(h){const $=id=>document.getElementById(id),M=globalThis,W=M.PartisanWorld,esc=h.esc;let items=[],got={},sel='',chart=null,bad='';
 // 넓은 화면은 찾기 칸 옆, 그보다 좁으면 바로 아랫줄의 빈 자리, 휴대폰은 다시 위
 const mid=matchMedia('(min-width:681px) and (max-width:2099px)'),place=()=>mid.matches?document.querySelector('.statusbar .status-actions').before($('ticker')):document.querySelector('.topbar .find').after($('ticker'));place();mid.addEventListener('change',place);
 const row=s=>items.find(x=>x.sym===s&&x.price>0),name=s=>SHORT[s]||items.find(x=>x.sym===s)?.name||s;
 function bar(){const on=items.some(x=>x.price>0);$('ticker').hidden=!on;if(!on)return;const html=GROUPS.map(([k,g,a])=>`<div class="tick-group t-${k}" role="group" aria-label="${g}">${a.filter(s=>!MORE.includes(s)).map(s=>{const x=row(s);return x?`<button type="button" data-index="${s}" title="${esc(x.name)} ${esc(x.time||'')}"><span>${esc(name(s))}</span><b>${num(x.price)}</b>${chg(x.chg)}</button>`:'';}).join('')}</div>`).join('');if($('ticker').dataset.html!==html){$('ticker').innerHTML=html;$('ticker').dataset.html=html;}}
 function show(){if(!$('indexDialog').open)return;const d=got[sel],x=row(sel);$('indexTabs').innerHTML=GROUPS.map(([k,g,a])=>`<span class="t-${k}">${a.map(s=>`<button type="button" class="seg${s===sel?' active':''}" data-index="${s}" aria-pressed="${s===sel}">${esc(name(s))}</button>`).join('')}</span>`).join('');
  $('indexName').textContent=name(sel);$('indexPrice').innerHTML=x?`${num(x.price)} ${chg(x.chg)} <small>${esc(x.time||'')}</small>`:'';$('indexEmpty').hidden=!!d;$('indexEmpty').textContent=bad?'지수를 받지 못했습니다. '+bad:'받는 중';
  chart??=new M.FlowChart($('indexChart'),{select(){},hover(){}});if(d){const same=chart.key==='i:'+sel;chart.setData(d.bars,d.analysis,{key:'i:'+sel,tf:'D',settings:d.set});if(!same)chart.count=innerWidth<700?90:160;}else{chart.key='';chart.setData([],[],{});}chart.schedule();
  const g=$('indexGuide');g.hidden=!d;if(d)g.innerHTML=M.PartisanEntry.line(M.PartisanEntry.prices(d.bars,d.X,d.rule),esc);}
 async function pull(s){if(got[s]&&Date.now()-got[s].at<OLD)return;const r=await h.request('/market/index',{sym:s,range:'5y'});if(!(r.bars?.length>260))throw Error('일봉이 모자랍니다');got[s]={at:Date.now(),...W.make(s,r.bars,h.rule(),{E:M.PartisanEngine,R:M.PartisanRule,Entry:M.PartisanEntry})};}
 async function pick(s){if(!GROUPS.some(g=>g[2].includes(s)))return;sel=s;bad='';if(!$('indexDialog').open)$('indexDialog').showModal();show();try{if(!h.connected()&&!got[s])throw Error('시세를 먼저 연결하세요');await pull(s);}catch(e){if(sel===s&&!got[s])bad=e.message;}if(sel===s)show();}
 // 투자전략부 첫 화면: 코스피와 코스닥 일봉을 나란히
 const two={};let pulling=false;async function board(){const el=$('krCharts');if(!el?.offsetParent||document.hidden)return;for(const box of el.children){const s=box.dataset.kr,x=row(s),d=got[s],px=box.querySelector('.kr-px'),t=x?`${num(x.price)} ${chg(x.chg)} <small>${esc(x.time||'')}</small>`:'';if(px.dataset.v!==t){px.dataset.v=t;px.innerHTML=t;}const c=two[s]??={flow:new M.FlowChart(box.querySelector('canvas'),{select(){},hover(){}}),at:0},e=box.querySelector('.empty-note');e.hidden=!!d;if(!d)e.textContent=!h.connected()?'시세를 연결하면 나옵니다':c.bad?'지수를 받지 못했습니다. '+c.bad:'받는 중';
   if(d&&c.at!==d.at){const first=!c.at;c.at=d.at;c.flow.setData(d.bars,d.analysis,{key:'k:'+s,tf:'D',settings:d.set});if(first)c.flow.count=innerWidth<700?90:120;c.flow.schedule();const g=box.querySelector('.entry-line');g.hidden=false;g.innerHTML=M.PartisanEntry.line(M.PartisanEntry.prices(d.bars,d.X,d.rule),esc);}}
  if(pulling||!h.connected())return;pulling=true;try{for(const s of ['^KS11','^KQ11']){if(two[s].bad&&Date.now()-two[s].tried<3e4)continue;two[s].tried=Date.now();try{await pull(s);two[s].bad='';}catch(e){two[s].bad=e.message;}}}finally{pulling=false;}}
 setInterval(board,1000);$('krCharts').addEventListener('click',e=>{const s=e.target.closest('[data-kr-big]')?.closest('[data-kr]').dataset.kr;if(s)pick(s);});
 async function load(){if(!h.connected()||document.hidden)return;try{const r=await h.request('/market/quotes',{});if(Array.isArray(r?.items))items=r.items;}catch(_){}bar();const x=row(sel),q=$('indexPrice');if($('indexDialog').open&&x)q.innerHTML=`${num(x.price)} ${chg(x.chg)} <small>${esc(x.time||'')}</small>`;}
 $('ticker').addEventListener('click',e=>{const s=e.target.closest('[data-index]')?.dataset.index;if(s)pick(s);});$('indexTabs').addEventListener('click',e=>{const s=e.target.closest('[data-index]')?.dataset.index;if(s)pick(s);});
 return {load,pick,items:()=>items};}
return {GROUPS,create};
});
