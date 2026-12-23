/* 사옥(로고) 화면 아래의 공용 메뉴: 회의 · 매매 흐름 · 결재할 것 · 업무 지시 · 기록.
   결재할 것은 대표실 화면에 있고 여기 메뉴를 누르면 그리로 감. 매매 흐름과 결재할 것은 이미 있는 안건 · 회의 · 보유 · 관심 종목을 모아 보이기만 함. 새 매수 기준을 만들지 않고, 버튼은 주문창을 채우는 데까지만 함 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanHall=api;})(globalThis,function(){
'use strict';
const TABS=[['meet','회의'],['flow','매매 흐름'],['sign','결재할 것'],['work','업무 지시'],['taught','기조 · 복기'],['log','기록']],KEY='partisan.hall',MAX=12;
/* 종목마다 지금 어느 단계인지. 한 종목은 한 칸에만 놓음: 매도 > 보유 > 매수 > 후보
   x: {watch:[{code,section,label}], scan:[code], held:{code:{rate}}, risk:{code:riskFacts}, agendas:[{id,code,side,reason}], decided:[{code,meet,side,entry,stop}], open} */
function flow(x){const out={cand:[],buy:[],hold:[],sell:[]},put=new Set(),add=(k,o)=>{if(!put.has(o.code)){put.add(o.code);out[k].push({...o,risk:x.risk[o.code]||null});}};
 for(const a of x.agendas)if(a.side==='SELL')add('sell',{code:a.code,why:a.reason,agenda:a.id});
 for(const [code,q] of Object.entries(x.held)){const gap=x.risk[code]?.['5일선거리%'],fail=q.phase==='FAIL';if(fail||gap<0)add('sell',{code,rate:q.rate,why:fail?'지지 이탈':x.open?'5일선 아래 · 종가 확인':'5일선을 종가로 깸',sell:true});}
 for(const [code,q] of Object.entries(x.held))add('hold',{code,rate:q.rate,why:x.risk[code]?.['5일선']?`나올 자리 5일선 ${x.risk[code]['5일선'].toLocaleString('ko-KR')}원`:'5일선 자료 없음'});
 for(const a of x.agendas)if(a.side==='BUY')add('buy',{code:a.code,why:a.reason,agenda:a.id});
 for(const d of x.decided)if(d.side==='매수')add('buy',{code:d.code,why:`매수 결정 · 진입 ${(+d.entry||0).toLocaleString('ko-KR')}원 · 손절 ${(+d.stop||0).toLocaleString('ko-KR')}원`,meet:d.meet});
 for(const code of x.scan)add('cand',{code,why:'조건검색에 맞음'});
 for(const [s,label] of [['good'],['mid','조건 근접']])for(const r of x.watch)if(r.section===s&&(!label||r.label===label))add('cand',{code:r.code,why:r.label});
 return out;}
/* h: {esc, name, price(code), money, facts(), sign(), act(kind,value), shown()} */
function create(h){
 const $=id=>document.getElementById(id),esc=h.esc,pct=v=>v==null?'':`<b class="${v>0?'up':v<0?'down':''}">${v>0?'+':''}${(+v).toFixed(1)}%</b>`;
 let cur='meet',last={};try{const k=sessionStorage.getItem(KEY);if(k!=='sign'&&TABS.some(t=>t[0]===k))cur=k;}catch(_){}
 $('hallTabs').innerHTML=TABS.map(([k,n])=>`<button type="button" role="tab" data-hall="${k}"><span>${n}</span><em hidden></em></button>`).join('');
 const set=(id,html)=>{if(last[id]!==html){last[id]=html;$(id).innerHTML=html;}};
 const row=(k,r)=>{const g=r.risk?.['5일선거리%'],see=r.risk?.걸리는것||[],b=(a,v,t,main)=>`<button type="button" class="button ${main?'primary':''}" data-hall-do="${a}" data-v="${esc(v)}">${t}</button>`;
  return `<article class="flow-row"><button type="button" class="symbol-link" data-screen-open="${esc(r.code)}"><b>${esc(h.name(r.code))}</b></button><span>${h.price(r.code)>0?h.money(h.price(r.code))+'원':'—'} ${pct(r.rate)}</span><p>${esc(r.why)}</p><small>${g==null?'':`5일선 ${g>0?'+':''}${g.toFixed(1)}%`}${see.length?' · '+see.map(esc).join(', '):''}</small><div>${r.agenda?`<button type="button" class="button" data-reject="${r.agenda}">보류</button><button type="button" class="button primary" data-approve="${r.agenda}">주문창에서 확인</button>`:r.sell?`<button type="button" class="button" data-sell-code="${esc(r.code)}">매도 주문창</button>`:r.meet?b('ticket',r.meet,'주문창에서 확인',true):k==='cand'?b('meet',r.code,'회의하기'):''}</div></article>`;};
 const wide=matchMedia('(min-width:1200px)'),fit=()=>{const b=$('hallBody');if(b.classList.contains('dash')&&!$('hqFloors').dataset.zoom)b.style.setProperty('--top',Math.round(b.getBoundingClientRect().top+scrollY)+'px');};wide.addEventListener('change',()=>paint());new ResizeObserver(fit).observe($('hqFloors'));
 function signs(sign){set('hallSign',sign.map(s=>`<article class="sign-row"><span>${esc(s.kind)}</span><div><b>${esc(s.title)}</b><p>${esc(s.text)}</p></div><div class="button-row">${s.agenda?`<button type="button" class="button" data-reject="${s.agenda}">보류</button><button type="button" class="button primary" data-approve="${s.agenda}">주문창에서 확인</button>`:`<button type="button" class="button primary" data-hall-do="${s.act}" data-v="${esc(s.v)}">${s.go}</button>`}</div></article>`).join('')||'<p class="empty-note">결재할 것이 없습니다.</p>');}
 function paint(){const boss=h.boss();if(!h.shown()&&!boss)return;const sign=h.sign();if(boss){signs(sign);return;}
  for(const t of $('hallTabs').querySelectorAll('[data-hall]')){const on=t.dataset.hall===cur,n=t.querySelector('em');t.classList.toggle('active',on);t.setAttribute('aria-selected',on);if(t.dataset.hall==='sign'){n.hidden=!sign.length;n.textContent=sign.length;}}
  // 넓은 화면의 첫 칸은 한눈에 보기: 회의, 보고와 지시, 결재할 것, 직원 상황을 창 높이 안에 함께 둠
  const dash=cur==='meet'&&wide.matches;for(const el of document.querySelectorAll('[data-hall-box]'))el.hidden=!el.dataset.hallBox.split(' ').includes(cur)&&!(dash&&'dash' in el.dataset);$('hallBody').classList.toggle('dash',dash);fit();
  h.accounts();$('hallMeet').classList.toggle('with-log',cur==='log');
  if(cur==='flow'){const f=flow(h.facts());set('hallFlow',[['cand','후보','조건에 맞거나 가까운 종목'],['buy','매수','살지 정할 종목'],['hold','보유','5일선 위에서 들고 가는 종목'],['sell','매도','팔지 정할 종목']].map(([k,n,s])=>`<section class="surface flow-col"><h2>${n} <small>${f[k].length}</small></h2><p class="small-note">${s}</p>${f[k].slice(0,MAX).map(r=>row(k,r)).join('')||'<p class="empty-note">없음</p>'}${f[k].length>MAX?`<p class="small-note">외 ${f[k].length-MAX}종목</p>`:''}</section>`).join(''));}}
 function open(k){if(!TABS.some(t=>t[0]===k))return;if(k==='sign'){h.toBoss();return;}cur=k;try{sessionStorage.setItem(KEY,k);}catch(_){}paint();}
 $('hallTabs').addEventListener('click',e=>{const b=e.target.closest('[data-hall]');if(b)open(b.dataset.hall);});
 for(const id of ['hallFlow','hallSign'])$(id).addEventListener('click',e=>{const b=e.target.closest('[data-hall-do]');if(b)h.act(b.dataset.hallDo,b.dataset.v);});
 setInterval(paint,3000);
 return {open,paint,tab:()=>cur};
}
return {TABS,flow,create};
});
