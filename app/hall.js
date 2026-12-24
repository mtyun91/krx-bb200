/* 사옥(로고) 화면 아래의 공용 메뉴: 회의 · 매매 순서 · 결재할 것 · 직원 현황 · 기록.
   결재할 것은 대표실 화면에 있고 여기 메뉴를 누르면 그리로 감. 매매 순서와 결재할 것은 이미 있는 안건 · 회의 · 보유 · 관심 종목을 모아 보이기만 함. 새 매수 기준을 만들지 않고, 버튼은 주문창을 채우는 데까지만 함 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanHall=api;})(globalThis,function(){
'use strict';
const TABS=[['meet','회의'],['flow','매매 순서'],['sign','결재할 것'],['work','직원 현황'],['taught','기조 · 복기'],['log','기록']],KEY='partisan.hall',MAX=12;
// 종목이 지나가는 순서. [칸, 이름, 여기 있는 까닭]
const STEPS=[['find','찾기','회의로 따져 볼 종목'],['wait','기다리기','신호가 나기 전이라 사지 않는 종목'],['buy','사기','신호가 났거나 사기로 한 종목'],['hold','들고 가기','5일선 위에 있는 보유 종목'],['sell','팔기','팔지 정할 보유 종목'],['back','돌아보기','판 종목과 복기할 회의']];
/* 종목마다 지금 어느 단계인지. 한 종목은 한 칸에만 놓음: 팔기 > 들고 가기 > 사기 > 기다리기 > 찾기 > 돌아보기.
   회의에서 괜찮다고 해도 매매 기준의 신호가 나기 전이면 기다리기에 둠. 판정은 매매 기준 하나(fit)만 씀
   x: {watch:[{code,section,label}], scan:[code], held:{code:{rate}}, risk:{code:riskFacts}, agendas:[{id,code,side,reason}], decided:[{code,meet,side,entry,stop,late}], open,
       fit:{code:'signal|ready|hold'}, line:{code:사는 값}, met:{code:{kind,at,id}}, price:{code}, sold:[{code,rate,at}], review:[{code,meet,at}]} */
function flow(x){const out={find:[],wait:[],buy:[],hold:[],sell:[],back:[]},put=new Set(),won=v=>(+v).toLocaleString('ko-KR'),fit=x.fit||{},met=x.met||{},add=(k,o)=>{if(!put.has(o.code)){put.add(o.code);out[k].push({...o,said:met[o.code]?.kind||'',risk:x.risk[o.code]||null});}};
 for(const a of x.agendas)if(a.side==='SELL')add('sell',{code:a.code,rate:x.held[a.code]?.rate,why:a.reason,agenda:a.id});
 for(const [code,q] of Object.entries(x.held)){const gap=x.risk[code]?.['5일선거리%'],fail=q.phase==='FAIL';if(fail||gap<0)add('sell',{code,rate:q.rate,why:fail?'지지 이탈':x.open?'5일선 아래 · 종가 확인':'5일선을 종가로 깸',sell:true});}
 for(const [code,q] of Object.entries(x.held))add('hold',{code,rate:q.rate,why:x.risk[code]?.['5일선']?`나올 자리 5일선 ${won(x.risk[code]['5일선'])}원`:'5일선 자료 없음'});
 for(const a of x.agendas)if(a.side==='BUY')add('buy',{code:a.code,why:a.reason,agenda:a.id});
 for(const code of new Set([...x.scan,...x.watch.map(r=>r.code)]))if(fit[code]==='signal'||!fit[code]&&x.scan.includes(code))add('buy',{code,why:'매매 기준에 맞는 신호',order:true});
 for(const d of x.decided)if(d.side==='매수'&&!d.late){const px=x.price?.[d.code];if(px>0&&d.stop>0&&px<d.stop)add('find',{code:d.code,why:`손절로 정한 ${won(d.stop)}원보다 내려감 · 다시 따질 것`});else add('buy',{code:d.code,why:`사기로 정함${d.entry>0?` · 진입 ${won(d.entry)}원`:''}${d.stop>0?` · 손절 ${won(d.stop)}원`:''}${fit[d.code]?'':' · 기준 신호는 아직 없음'}`,meet:d.meet});}
 for(const a of x.ask||[])add('wait',{code:a.code,why:a.sell?'긴급 회의 끝남 · 팔지 정할 차례':'회의 끝남 · 살지 말지 정할 차례',again:a.meet});
 for(const code of new Set([...x.scan,...x.watch.map(r=>r.code)]))if(fit[code]==='hold')add('wait',{code,why:'신호는 났지만 보류를 권함'});
 for(const code of new Set([...x.watch.map(r=>r.code),...Object.keys(met)]))if(met[code]?.kind!=='제외'&&!x.no?.includes(code)&&(fit[code]==='ready'||met[code]?.kind==='괜찮음'))add('wait',{code,why:x.line?.[code]>0?`${won(Math.round(x.line[code]))}원 위에서 마감하면 신호`:'매수 신호가 아직 없음'});
 for(const r of x.watch)if(r.section==='good'||r.section==='mid'&&r.label==='조건 근접')add('find',{code:r.code,why:r.label});
 for(const t of x.sold||[])add('back',{code:t.code,rate:t.rate,why:`${t.at} 정리 · 판 뒤 흐름 확인`,done:true});
 for(const m of x.review||[])add('back',{code:m.code,why:`${m.at} 회의 채점 끝남 · 복기할 것`,again:m.meet});
 return out;}
/* h: {esc, name, price(code), money, facts(), sign(), act(kind,value), shown()} */
function create(h){
 const $=id=>document.getElementById(id),esc=h.esc,pct=v=>v==null?'':`<b class="${v>0?'up':v<0?'down':''}">${v>0?'+':''}${(+v).toFixed(1)}%</b>`;
 const pop=!!globalThis.PartisanStudio?.on(),tabs=pop?[...TABS,['acct','전체 계좌']]:TABS;let cur='meet',last={},shown='';try{const k=sessionStorage.getItem(KEY);if(k!=='sign'&&!pop&&TABS.some(t=>t[0]===k))cur=k;}catch(_){}
 $('hallTabs').innerHTML=TABS.map(([k,n])=>`<button type="button" role="tab" data-hall="${k}"><span>${n}</span><em hidden></em></button>`).join('');
 const set=(id,html)=>{if(last[id]!==html){last[id]=html;$(id).innerHTML=html;}};
 const row=(k,r)=>{const g=r.risk?.['5일선거리%'],see=r.risk?.걸리는것||[],b=(a,v,t,main)=>`<button type="button" class="button ${main?'primary':''}" data-hall-do="${a}" data-v="${esc(v)}">${t}</button>`;
  return `<article class="flow-row"><button type="button" class="symbol-link" data-screen-open="${esc(r.code)}"><b>${esc(h.name(r.code))}</b></button><span>${h.price(r.code)>0?h.money(h.price(r.code))+'원':'—'} ${pct(r.rate)}</span><p>${esc(r.why)}${r.said?` · 회의 ${esc(r.said)}`:''}</p><small>${g==null?'':`5일선 ${g>0?'+':''}${g.toFixed(1)}%`}${see.length?' · '+see.map(esc).join(', '):''}</small><div>${r.agenda?`<button type="button" class="button" data-reject="${r.agenda}">보류</button><button type="button" class="button primary" data-approve="${r.agenda}">주문창 열기</button>`:r.sell?`<button type="button" class="button primary" data-sell-code="${esc(r.code)}">매도 주문창</button>`:r.meet?b('ticket',r.meet,'매수 주문창',true):r.order?(r.said?'':b('meet',r.code,'회의하기'))+b('buy',r.code,'매수 주문창',true):r.again?b('record',r.again,'회의 보기'):r.done?b('closing','','결산 보기'):(k==='find'||k==='wait')&&!r.said?b('meet',r.code,'회의하기'):''}</div></article>`;};
 const wide=matchMedia('(min-width:1200px)'),fit=()=>{const b=$('hallBody');if(b.classList.contains('dash')&&!$('hqFloors').dataset.zoom)b.style.setProperty('--top',Math.round(b.getBoundingClientRect().top+scrollY)+'px');};wide.addEventListener('change',()=>paint());new ResizeObserver(fit).observe($('hqFloors'));
 // 대표실: 순서마다 몇 종목인지 한 줄로. 누르면 그 순서표로
 function strip(){const f=flow(h.facts());set('orderSteps',STEPS.map(([k,n])=>`<button type="button" class="${f[k].length&&(k==='sell'?'bad':k==='buy'?'good':'')}" title="${esc(f[k].map(r=>h.name(r.code)).join(', ')||'없음')}"><b>${f[k].length}</b><span>${n}</span></button>`).join(''));}
 function signs(sign){set('hallSign',sign.map(s=>`<article class="sign-row"><span>${esc(s.kind)}</span><div><b>${esc(s.title)}</b><p>${esc(s.text)}</p></div><div class="button-row">${s.agenda?`<button type="button" class="button" data-reject="${s.agenda}">보류</button><button type="button" class="button primary" data-approve="${s.agenda}">주문창 열기</button>`:s.sell?`<button type="button" class="button primary" data-sell-code="${esc(s.sell)}">${s.go}</button>`:`<button type="button" class="button primary" data-hall-do="${s.act}" data-v="${esc(s.v)}">${s.go}</button>`}</div></article>`).join('')||'<p class="empty-note">결재할 것이 없습니다.</p>');}
 function paint(){const boss=h.boss();if(!h.shown()&&!boss||pop&&!boss&&!shown)return;const sign=h.sign();if(boss){signs(sign);strip();return;}
  for(const t of $('hallTabs').querySelectorAll('[data-hall]')){const on=t.dataset.hall===cur,n=t.querySelector('em');t.classList.toggle('active',on);t.setAttribute('aria-selected',on);if(t.dataset.hall==='sign'){n.hidden=!sign.length;n.textContent=sign.length;}}
  // 넓은 화면의 첫 칸은 한눈에 보기: 회의, 보고와 지시, 결재할 것, 직원 상황을 창 높이 안에 함께 둠
  const dash=!pop&&cur==='meet'&&wide.matches;for(const el of document.querySelectorAll('[data-hall-box]'))el.hidden=!el.dataset.hallBox.split(' ').includes(cur)&&!(dash&&'dash' in el.dataset);$('hallBody').classList.toggle('dash',dash);fit();
  h.accounts();$('hallMeet').classList.toggle('with-log',cur==='log');
  if(cur==='flow'){const f=flow(h.facts());set('hallFlow',STEPS.map(([k,n,s])=>`<section class="surface flow-col"><h2>${STEPS.findIndex(x=>x[0]===k)+1}. ${n} <small>${f[k].length}</small></h2><p class="small-note">${s}</p>${f[k].slice(0,MAX).map(r=>row(k,r)).join('')||'<p class="empty-note">없음</p>'}${f[k].length>MAX?`<p class="small-note">외 ${f[k].length-MAX}종목</p>`:''}</section>`).join(''));}}
 function open(k){if(!tabs.some(t=>t[0]===k))return;if(k==='sign'){h.toBoss();return;}cur=k;if(pop){show(k);return;}try{sessionStorage.setItem(KEY,k);}catch(_){}paint();}
 /* 새 사옥: 아래에 늘어놓지 않고, 사옥 안의 물건을 누르면 그 기능만 창으로 뜸. 창이 덮지 않는 쪽에 그 자리가 보이게 카메라를 옮김 */
 let box=null,from=null,going=0;const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,small=()=>innerWidth<=820;
 function frame(){if(box)return box;box=document.createElement('section');box.id='hallPop';box.className='hall-pop';box.hidden=true;box.setAttribute('role','dialog');box.setAttribute('aria-labelledby','hallPopName');box.innerHTML='<header><h2 id="hallPopName" tabindex="-1"></h2><div class="button-row" data-hall-box="work" hidden></div><button type="button" class="pop-x" aria-label="닫기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>';
  $('hqFloors').parentElement.append(box);box.append($('hallBody'));box.querySelector('.button-row').append($('orgBtn'),$('staffNames'));document.querySelector('.dash-acct').dataset.hallBox='acct';box.querySelector('.pop-x').addEventListener('click',close);
  addEventListener('keydown',e=>{if(e.key==='Escape'&&shown&&h.shown()&&!document.querySelector('dialog[open]')){e.preventDefault();close();}});let was=small();addEventListener('resize',()=>{if(shown&&was!==small()){was=small();aim();}});return box;}
 function aim(){h.visit?.(shown,shown&&!small()?box.offsetWidth+16:0,shown&&small()?box.offsetHeight:0);}
 const MOVE={duration:300,easing:'cubic-bezier(.2,.9,.25,1)'},hidden=()=>small()?{transform:'translateY(40px)',opacity:0}:{transform:'translateX(28px) scale(.97)',opacity:0};
 function show(k){const b=frame(),same=shown===k,fresh=!shown;if(fresh)from=document.activeElement;shown=k;clearTimeout(going);b.getAnimations().forEach(a=>a.cancel());b.hidden=false;b.dataset.kind=k;$('hallPopName').textContent=tabs.find(t=>t[0]===k)[1];paint();if(same)return;$('hallBody').scrollTop=0;aim();
  if(!still()){if(fresh)b.animate([hidden(),{transform:'none',opacity:1}],MOVE);[...$('hallBody').querySelectorAll('.surface:not([hidden])')].filter(e=>e.offsetParent&&!e.parentElement.closest('.surface')).slice(0,8).forEach((e,i)=>e.animate([{transform:'translateY(14px)',opacity:0},{transform:'none',opacity:1}],{...MOVE,delay:60+i*45,fill:'backwards'}));}
  if(fresh&&!small())$('hallPopName').focus({preventScroll:true});}
 function close(){if(!shown)return;shown='';aim();const b=box,end=()=>{if(!shown)b.hidden=true;};if(still())end();else{b.animate([{transform:'none',opacity:1},hidden()],{duration:170,easing:'ease-in',fill:'forwards'});going=setTimeout(end,170);}if(b.contains(document.activeElement))(from?.isConnected?from:$('hqFloors').querySelector('iframe'))?.focus?.({preventScroll:true});}
 if(pop){frame();$('staffPage').classList.add('popped');}
 $('hallTabs').addEventListener('click',e=>{const b=e.target.closest('[data-hall]');if(b)open(b.dataset.hall);});
 for(const id of ['hallFlow','hallSign'])$(id).addEventListener('click',e=>{const b=e.target.closest('[data-hall-do]');if(b)h.act(b.dataset.hallDo,b.dataset.v);});
 $('orderSteps').addEventListener('click',e=>{if(e.target.closest('button'))h.act('steps','');});
 setInterval(paint,3000);
 return {open,paint,sign:h.sign,tab:()=>cur,pop,close,spot(k){k?open(k):close();}};
}
return {TABS,STEPS,flow,create};
});
