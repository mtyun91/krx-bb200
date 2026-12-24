/* 위쪽 줄의 주요 지수. 국내·미국·환율을 색으로 나누고, 누르면 그 지수 차트를 지금 화면 위에 띄움. 보기만 하며 주문과 무관 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanTicker=api;})(globalThis,function(){
'use strict';
const GROUPS=[['kr','국내',['^KS11','^KQ11']],['us','미국',['^GSPC','^IXIC','^SOX']],['fx','환율',['KRW=X','^VIX']]],SHORT={'^SOX':'반도체','KRW=X':'원/달러','^VIX':'VIX'},MORE=['^SOX','^VIX'],OLD=6e5;
const num=v=>v==null||!Number.isFinite(v)?'—':v.toLocaleString('ko-KR',{minimumFractionDigits:2,maximumFractionDigits:2}),chg=v=>v==null||!Number.isFinite(v)?'':`<em class="${v>0?'up':v<0?'down':''}">${v>0?'+':''}${v.toFixed(2)}%</em>`;
/* h: {request, connected, esc, rule():매매 기준} */
function create(h){const $=id=>document.getElementById(id),M=globalThis,W=M.PartisanWorld,esc=h.esc;let items=[],got={},sel='',easy=true,open='',chart=null,bad='';
 // 넓은 화면은 찾기 칸 옆, 그보다 좁으면 바로 아랫줄의 빈 자리, 휴대폰은 다시 위
 const mid=matchMedia('(min-width:681px) and (max-width:2099px)'),place=()=>mid.matches?document.querySelector('.statusbar .status-actions').before($('ticker')):document.querySelector('.topbar .find').after($('ticker'));place();mid.addEventListener('change',place);
 const row=s=>items.find(x=>x.sym===s&&x.price>0),name=s=>SHORT[s]||items.find(x=>x.sym===s)?.name||s;
 function bar(){const on=items.some(x=>x.price>0);$('ticker').hidden=!on;if(!on)return;const html=GROUPS.map(([k,g,a])=>`<div class="tick-group t-${k}" role="group" aria-label="${g}">${a.filter(s=>!MORE.includes(s)).map(s=>{const x=row(s);return x?`<button type="button" data-index="${s}" title="${esc(x.name)} ${esc(x.time||'')}"><span>${esc(name(s))}</span><b>${num(x.price)}</b>${chg(x.chg)}</button>`:'';}).join('')}</div>`).join('');if($('ticker').dataset.html!==html){$('ticker').innerHTML=html;$('ticker').dataset.html=html;}}
 function show(){if(!$('indexDialog').open)return;const d=got[sel],x=row(sel);$('indexTabs').innerHTML=GROUPS.map(([k,g,a])=>`<span class="t-${k}">${a.map(s=>`<button type="button" class="seg${s===sel?' active':''}" data-index="${s}" aria-pressed="${s===sel}">${esc(name(s))}</button>`).join('')}</span>`).join('');
  $('indexName').textContent=name(sel);$('indexPrice').innerHTML=x?`${num(x.price)} ${chg(x.chg)} <small>${esc(x.time||'')}</small>`:'';$('indexEmpty').hidden=!!d;$('indexEmpty').textContent=bad?'지수를 받지 못했습니다. '+bad:'받는 중';
  chart??=new M.FlowChart($('indexChart'),{select(){},hover(){}});if(d){const same=chart.key==='i:'+sel;chart.setData(d.bars,d.analysis,{key:'i:'+sel,tf:'D',easy,settings:d.set});if(!same)chart.count=innerWidth<700?90:160;}else{chart.key='';chart.setData([],[],{});}chart.schedule();
  for(const [id,on] of [['indexEasy',easy],['indexFull',!easy]]){$(id).classList.toggle('active',on);$(id).setAttribute('aria-pressed',on);}
  const g=$('indexGuide');g.hidden=!d||!easy;if(d&&easy)g.innerHTML=M.PartisanEasy.lesson(d.X,open,esc,d.bars.at(-1).c>d.bars.at(-1).upper,M.PartisanEasy.prices(d.bars,d.X,d.rule));}
 async function pull(s){if(got[s]&&Date.now()-got[s].at<OLD)return;const r=await h.request('/market/index',{sym:s,range:'5y'});if(!(r.bars?.length>260))throw Error('일봉이 모자랍니다');got[s]={at:Date.now(),...W.make(s,r.bars,h.rule(),{E:M.PartisanEngine,R:M.PartisanRule,Easy:M.PartisanEasy})};}
 async function pick(s){if(!GROUPS.some(g=>g[2].includes(s)))return;sel=s;open='';bad='';if(!$('indexDialog').open)$('indexDialog').showModal();show();try{if(!h.connected()&&!got[s])throw Error('시세를 먼저 연결하세요');await pull(s);}catch(e){if(sel===s&&!got[s])bad=e.message;}if(sel===s)show();}
 async function load(){if(!h.connected()||document.hidden)return;try{const r=await h.request('/market/quotes',{});if(Array.isArray(r?.items))items=r.items;}catch(_){}bar();const x=row(sel),q=$('indexPrice');if($('indexDialog').open&&x)q.innerHTML=`${num(x.price)} ${chg(x.chg)} <small>${esc(x.time||'')}</small>`;}
 $('ticker').addEventListener('click',e=>{const s=e.target.closest('[data-index]')?.dataset.index;if(s)pick(s);});$('indexTabs').addEventListener('click',e=>{const s=e.target.closest('[data-index]')?.dataset.index;if(s)pick(s);});
 $('indexEasy').addEventListener('click',()=>{easy=true;show();});$('indexFull').addEventListener('click',()=>{easy=false;show();});
 $('indexGuide').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.easy){open=open===b.dataset.easy?'':b.dataset.easy;show();}else if(b.dataset.easyGo){const L=got[sel].bars,i=+b.dataset.easyGo;chart.focus(L[Math.max(0,i-60)].t,L[Math.min(L.length-1,i+25)].t);}});
 return {load,pick,items:()=>items};}
return {GROUPS,create};
});
