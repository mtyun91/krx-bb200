/* 매수 전 체크 카드와 돌파 임박(2026-12-25 대표 지시). 새 매수 조건을 만들지 않고 이미 있는 판정(rule, flow, core, intraday)을 한 장에 모음.
   어긋난 것은 보이기만 하고 주문을 막거나 늦추지 않음. 주문이 접수되면 그때의 카드를 적어 두고 팔 때 다시 보임. 수량과 금액은 적지 않음 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanBuyCard=api;})(globalThis,function(){
'use strict';
const KEY='partisan.buycards',MAX=300,NEAR=1.5,PAST={touch:47,hold:21};   // PAST: 준비 종목이 상단선 1.5% 안까지 온 1,927날 가운데 그날 넘은 %, 종가까지 지킨 %(tools/near_check.cjs)
const won=v=>Math.round(v).toLocaleString('ko-KR'),pc=(v,n=1)=>`${v>0?'+':''}${v.toFixed(n)}%`;
// 오늘 봉 z 가 아직 선을 넘지 않은 채 NEAR% 안에 들어왔는가. rise: 여기서 넘으면 오늘 몇 % 오른 채 넘는지
function near(z,p,line){if(!(line>0)||!(z.c>0)||Math.max(z.o,z.h)>=line||z.c<line*(1-NEAR/100))return null;const rise=(line/p.c-1)*100;return rise<15?{line:Math.round(line),left:(line/z.c-1)*100,rise}:null;}
/* x: {bars, i, check(rule.check), guide(ready.guide), rushed, careful[까닭], pace(평균의 몇 배 속도), market(코스닥 60일선 위인가 | null), index:{name,chg}|null, fresh(오늘 시세인가)} */
function make(x){const b=x.bars[x.i],p=x.bars[x.i-1],c=x.check;if(!b?.ready||!c)return null;const list=[],bad=[],put=(k,v,s,tone)=>list.push({k,v,s,tone}),no=(when,t)=>{if(when)bad.push(t);return when;};
 const ma5=b.ma5,over=c.conds.find(q=>q.k==='cross')?.ok,miss=c.conds.filter(q=>q.ok===false&&q.k!=='cross').map(q=>q.label.split(' (')[0]),full=!!c.signal||x.guide?.act==='매수 신호';
 no(!full,over?`매수 신호가 ${c.met}/${c.n}`:'매수 신호가 아님');put('매수 신호',full?'다 맞음':`${c.met} / ${c.n}`,full?x.live?'장중이라 종가에 바뀔 수 있음':'':over?`모자람: ${miss.join(', ')}`:b.c>b.upper?'넘은 날이 지남':`상단선까지 ${((b.upper/b.c-1)*100).toFixed(1)}%`,full?'good':over&&c.n-c.met===1&&!x.rushed?'mid':'bad');
 if(ma5>0){const d=(b.c/ma5-1)*100;no(d<0,'5일선 아래');put('5일선',pc(d),`${won(ma5)}원 ${d<0?'아래':'위'}`,d<0?'bad':'good');}
 const rise=(b.c/p.c-1)*100,hot=no(x.rushed,'열흘 안에 하루 15% 넘게 뛴 종목')||no(rise>=6,'오늘 6% 넘게 오른 뒤');no(!x.rushed&&x.careful?.length,x.careful?.join(', '));put('오늘 상승',pc(rise),x.rushed?'급등한 뒤':rise>=6?'이렇게 오른 뒤 넘은 것은 넷에 하나가 그날 5% 넘게 밀려 마침':rise>=3?'넘기 전에 이미 오른 편':'',hot?'bad':rise>=3?'mid':'good');
 if(x.pace>0){no(over&&x.pace<1,'거래량이 평균에 못 미침');put('거래량',`${x.pace.toFixed(1)}배`,'20일 평균과 견준 속도',x.pace>=1?'good':over?'bad':'mid');}
 const ix=Number.isFinite(x.index?.chg)?x.index:null,fall=ix&&ix.chg<=-1;no(fall,`${ix?.name} ${ix?pc(ix.chg):''}`);no(x.market===false,'코스닥이 60일선 아래');if(ix||x.market!=null)put('시장',ix?`${ix.name} ${pc(ix.chg)}`:x.market?'받쳐 줌':'약함',x.market==null?'':`코스닥 60일선 ${x.market?'위':'아래'}`,fall||x.market===false?'bad':'good');
 const row=x.guide?.rows.find(r=>['틀리면','깨지는 값'].includes(r[0])&&/원$/.test(r[1])),cut=row?+row[1].replace(/\D/g,''):over?c.stop:b.ma20,far=cut>0?(cut/b.c-1)*100:null;if(cut>0)put('틀리면',`${won(cut)}원`,`${row||over?'종가로 깨면 정리':'20일선'}. ${pc(far)}`,far>0?'bad':'mid');
 return {list,bad,met:c.met,n:c.n,full,px:b.c,cut:Math.round(cut)||0,line:Math.round(c.line)||0,fresh:x.fresh!==false};}
const SHORT=['매수 신호','5일선','틀리면'];
const tiles=(c,esc,short)=>!c?'':`<div class="risk-tiles">${c.list.filter(q=>!short||SHORT.includes(q.k)).map(q=>`<div class="${q.tone}"><span>${esc(q.k)}</span><b>${esc(q.v)}</b>${q.s?`<small>${esc(q.s)}</small>`:''}</div>`).join('')}</div>`;
const head=(c,esc,mid='')=>!c?'':`<div class="buy-card"><header><b>사기 전 확인</b><em class="kpi-state ${c.bad.length?'no':'ok'}">${c.bad.length?`어긋남 ${c.bad.length}`:'어긋난 것 없음'}</em></header>${c.fresh?'':'<p>오늘 시세를 받기 전입니다. 어제까지로 본 것입니다.</p>'}${mid}${c.bad.length?`<p class="bad">${esc(c.bad.join(' · '))}</p>`:''}</div>`;
// 주문 단추 바로 위 한 줄. 단추가 화면 밖으로 밀리지 않게 자세한 칸은 단추 아래에 둠
const line=(c,esc)=>!c?'':`<p class="${c.bad.length?'bad':'ok'}">${c.fresh?'':'오늘 시세를 받기 전. '}${c.bad.length?`<b>어긋남 ${c.bad.length}</b> ${esc(c.bad.join(' · '))}`:'<b>어긋난 것 없음</b>'}</p>`;
const view=(c,esc,short)=>head(c,esc,tiles(c,esc,short));
// 팔 때: 살 때 적어 둔 것과 지금
const back=(r,now,esc)=>!r?'':`<div class="buy-card"><header><b>살 때 생각</b><em>${esc(`${+r.day.slice(4,6)}.${+r.day.slice(6)} ${r.at}`)} · ${won(r.px)}원</em></header>${r.why?`<p class="why">${esc(r.why)}</p>`:''}<p>매수 신호 ${r.full?'다 맞음':`${r.met}/${r.n}`}${r.bad.length?` · 어긋남: ${esc(r.bad.join(', '))}`:''}</p>${r.cut>0?`<p class="${now>0&&now<r.cut?'bad':''}">틀리면 나올 값 ${won(r.cut)}원${now>0?now<r.cut?`. 지금 ${pc((now/r.cut-1)*100)}로 그 아래입니다`:`. 지금 ${((now/r.cut-1)*100).toFixed(1)}% 위`:''}</p>`:''}</div>`;
// h: {store, now():{day,text}}
function create(h){const read=()=>{try{const d=JSON.parse(h.store.getItem(KEY)||'[]');return Array.isArray(d)?d.filter(r=>r&&/^[0-9A-Z]{6}$/.test(r.code)&&/^\d{8}$/.test(r.day)&&Array.isArray(r.bad)):[];}catch(_){return [];}};
 return {list:read,last:code=>read().find(r=>r.code===code)||null,add(code,name,px,c,why=''){const k=h.now(),r={id:code+k.day+k.text.slice(11,19),code,name,day:k.day,at:k.text.slice(11,16),px:Math.round(px),met:c?.met||0,n:c?.n||0,full:!!c?.full,bad:c?.bad||[],cut:c?.cut||0,line:c?.line||0,why:String(why).trim().slice(0,120)};try{h.store.setItem(KEY,JSON.stringify([r,...read()].slice(0,MAX)));}catch(_){}return r;}};}
return {KEY,NEAR,PAST,near,make,line,tiles,view,back,create};
});
