/* 차트 네 개 동시에 보기. 칸마다 종목과 봉(분·틱·일·주·월)을 따로 고름. 종목을 고르지 않은 칸은 지금 보는 종목을 따라감.
   자료와 계산은 큰 차트와 같은 것을 쓰고(새 판단 없음), 보기만 하며 주문과 무관. 고른 것은 이 기기에 기억 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanQuad=api;})(globalThis,function(){
'use strict';
const KEY='partisan.quad',BASE=['D','60','5','W'],FRAMES=[['1','1분'],['3','3분'],['5','5분'],['10','10분'],['15','15분'],['30','30분'],['60','60분'],['T30','30틱'],['D','일봉'],['W','주봉'],['M','월봉']];
const clean=d=>({on:d?.on===true,panes:BASE.map((tf,i)=>{const p=d?.panes?.[i]||{};return {code:/^[0-9A-Z]{6}$/.test(p.code)?p.code:'',tf:FRAMES.some(f=>f[0]===p.tf)?p.tf:tf};})});
/* h: {store, esc, money, name(code), selected(), find(글자):[{code,name}], load(code,tf), sync(code,tf), bars(code,tf):{bars,analysis}, day(code):일봉, opts(code,tf), cfg(), shown(), connected(), open():장중, error(e), changed(on)} */
function create(h){const $=id=>document.getElementById(id),esc=h.esc,box=$('quadGrid');let set=clean((()=>{try{return JSON.parse(h.store.getItem(KEY)||'{}');}catch(_){return {};}})()),panes=[],turn=0,busy=false;
 const save=()=>{try{h.store.setItem(KEY,JSON.stringify(set));}catch(_){}},codeOf=i=>set.panes[i].code||h.selected()||'',on=()=>set.on;
 function build(){if(panes.length)return;box.innerHTML=set.panes.map((p,i)=>`<section class="quad-pane" data-quad="${i}"><header><input data-quad-find autocomplete="off" aria-label="${i+1}번 칸 종목 찾기" placeholder="종목명 또는 코드"><button type="button" class="seg" data-quad-follow title="왼쪽에서 고른 종목을 따라갑니다">따라감</button><select data-quad-tf aria-label="${i+1}번 칸 봉">${FRAMES.map(([v,n])=>`<option value="${v}">${n}</option>`).join('')}</select><span data-quad-px></span></header><div class="find-list" data-quad-list hidden></div><div class="quad-chart"><canvas aria-label="${i+1}번 차트"></canvas><p class="empty-note" hidden></p></div></section>`).join('');
  panes=[...box.children].map(el=>({el,q:s=>el.querySelector(s),chart:new globalThis.FlowChart(el.querySelector('canvas'),{select(){},hover(){}}),sig:'',err:'',key:''}));for(const p of panes)p.chart.setConfig(h.cfg());}
 function head(i){const p=panes[i],s=set.panes[i],c=codeOf(i),inp=p.q('[data-quad-find]');if(document.activeElement!==inp)inp.value=c?h.name(c):'';p.q('[data-quad-follow]').classList.toggle('active',!s.code);p.q('[data-quad-follow]').setAttribute('aria-pressed',!s.code);p.q('[data-quad-tf]').value=s.tf;
  const d=h.day(c),b=d?.at(-1),w=d?.at(-2),ch=b&&w?(b.c/w.c-1)*100:null,t=b?`<b>${h.money(b.c)}</b> <em class="${ch>0?'up':ch<0?'down':''}">${ch==null?'':(ch>0?'+':'')+ch.toFixed(2)+'%'}</em>`:'',px=p.q('[data-quad-px]');if(px.dataset.v!==t){px.dataset.v=t;px.innerHTML=t;}}
 function paint(force){if(force===true)for(const p of panes)p.chart.setConfig(h.cfg());if(!set.on||!h.shown()||document.hidden)return;build();panes.forEach((p,i)=>{head(i);const c=codeOf(i),tf=set.panes[i].tf,key=c+':'+tf,v=c?h.bars(c,tf):{},L=v.bars||[],b=L.at(-1),sig=[key,L.length,b?.t,b?.c,b?.v].join();if(p.key!==key){p.key=key;p.err='';p.at=0;}
   const e=p.q('.empty-note');e.hidden=!!L.length;if(!L.length)e.textContent=!c?'종목을 고르세요':p.err||(h.connected()?'받는 중':'시세를 연결하면 나옵니다');
   if(p.sig!==sig){const fresh=!p.sig.startsWith(key+',')||p.none;p.sig=sig;p.none=!L.length;p.chart.setData(L,v.analysis||[],h.opts(c,tf));if(fresh)p.chart.count=innerWidth<700?70:100;p.chart.schedule();}});}
 // 한 칸씩 돌아가며 받음. 처음 보는 것은 바로, 받은 분봉은 장중 30초마다 다시 맞춤
 async function pull(){if(busy||!set.on||!h.shown()||document.hidden||!panes.length)return;busy=true;try{for(let k=0;k<4;k++){const i=(turn+k)%4,p=panes[i],c=codeOf(i),tf=set.panes[i].tf,key=c+':'+tf;if(!c||p.key!==key)continue;const has=h.bars(c,tf).bars?.length;if(has&&!(h.open()&&h.connected()&&!/^[DWM]$/.test(tf)&&Date.now()-p.at>3e4)||!has&&p.err&&Date.now()-p.at<15e3)continue;
    turn=i+1;p.at=Date.now();try{if(has)await h.sync(c,tf);else await h.load(c,tf);p.err='';}catch(e){if(p.key===key)p.err=e.message;}break;}}finally{busy=false;}paint();}
 const show=v=>{set.on=v;save();h.changed(v);paint();pull();},pick=(i,c)=>{set.panes[i].code=c;save();const l=panes[i].q('[data-quad-list]');l.hidden=true;panes[i].q('[data-quad-find]').blur();paint();pull();};
 const at=e=>+e.target.closest('[data-quad]')?.dataset.quad;
 box.addEventListener('focusin',e=>{if(e.target.matches('[data-quad-find]'))e.target.select();});
 box.addEventListener('focusout',e=>{if(e.target.matches('[data-quad-find]')){const l=panes[at(e)].q('[data-quad-list]');setTimeout(()=>{l.hidden=true;paint();},200);}});
 box.addEventListener('input',e=>{if(!e.target.matches('[data-quad-find]'))return;const l=panes[at(e)].q('[data-quad-list]'),t=e.target.value.trim(),L=t?h.find(t):[];l.hidden=!t;l.innerHTML=L.map(x=>`<button type="button" data-quad-code="${esc(x.code)}">${esc(x.name)} <small>${esc(x.code)}</small></button>`).join('')||'<p class="empty-note">찾는 종목이 없습니다</p>';});
 box.addEventListener('keydown',e=>{if(!e.target.matches('[data-quad-find]')||e.isComposing)return;const l=panes[at(e)].q('[data-quad-list]');if(e.key==='Enter'){const c=l.querySelector('[data-quad-code]')?.dataset.quadCode;if(c&&!l.hidden)pick(at(e),c);}else if(e.key==='Escape')e.target.blur();});
 box.addEventListener('pointerdown',e=>{const c=e.target.closest('[data-quad-code]')?.dataset.quadCode;if(c){e.preventDefault();pick(at(e),c);}});
 box.addEventListener('click',e=>{const f=e.target.closest('[data-quad-follow]');if(f){const i=at(e);pick(i,set.panes[i].code?'':h.selected()||'');}});
 box.addEventListener('change',e=>{if(e.target.matches('[data-quad-tf]')){set.panes[at(e)].tf=e.target.value;save();paint();pull();}});
 setInterval(()=>{paint();pull();},1000);
 return {on,show,paint,codes:()=>set.on&&h.shown()?[...new Set(set.panes.map((_,i)=>codeOf(i)).filter(Boolean))]:[]};}
return {KEY,FRAMES,clean,create};
});
