/* 차트의 흐름 표시 — 매수 대기, 상단 돌파, 눌림, 회복, 추세 시작, 이탈 경고, 추세 이탈을 하나의 흐름으로 이어서 찾음.
   매수로 부르는 것은 rule.js(대표 매매 기준)에 다 맞은 봉뿐이고, 나머지는 흐름을 알리는 표시. 판정은 그날 종가까지로만 함 */
(function(root,factory){const node=typeof module==='object'&&module.exports,api=factory(node?require('./rule.js'):root.PartisanRule,node?require('./signals.js'):root.PartisanSignals,node?require('./start.js'):root.PartisanStart);if(node)module.exports=api;else root.PartisanFlow=api;})(globalThis,function(R,S,T){
'use strict';
const KIND={buy:['매수','#19c3a0','up'],cross:['상단 돌파','#f2c14e','up'],wait:['매수 대기','#c8923f','dot'],start:['추세 시작','#46b5c4','up'],pull:['눌림','#7f9be0','dot'],back:['회복','#b28cff','up'],warn:['이탈 경고','#ffb36b','down'],exit:['추세 이탈','#ff8a5c','down'],study:['복기','#ffffff','dot']};
const GAP=10,NF=new Intl.NumberFormat('ko-KR'),won=v=>NF.format(Math.round(v)),day=t=>`${t.slice(0,4)}.${t.slice(4,6)}.${t.slice(6,8)}`,cache=new WeakMap();
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* 매수 신호로 시작한 추세는 매매 기준의 손절(돌파한 날 저가)과 매도선으로 끝냄. 나머지 추세의 ① 종가가 직전 10일 저가 아래 ② 거래량이 평균보다 많은 음봉으로 20일선 아래 */
function broke(bars,i,settings){const c=S.check(bars,i,settings);if(!c)return null;const P=S.params?.(settings)||{},n=P.exitLook||10,x=c.items[2],b=bars[i];let low=Infinity;for(let k=Math.max(0,i-n);k<i;k++)low=Math.min(low,bars[k].l);
 return {hit:x.hit,low,n,ma20:b.ma20,why:x.conds[0].ok?`종가 ${won(b.c)}원이 직전 ${n}일 저가 ${won(low)}원 아래로 내려감`:x.conds[1].ok?`거래량이 실린 음봉으로 20일선 ${won(b.ma20)}원 아래에서 마감`:''};}
/* 조건이 하나나 둘 모자란 돌파(5/7·6/7)에 붙이는 말. 처음 542종목에서는 나았지만 규칙을 만들 때 쓰지 않은 2,253종목에서는 다른 돌파보다 낫지 않았음(2026-12-25, docs/STRATEGY.md). 화면에서 뺄지는 대표가 정함. 매수 신호가 아니고 매매 기준도 바꾸지 않음
   firm 시장·자리: 그날 코스닥이 60일선 위이고 상단선 가까이에서 버티며 저점을 높임. rest 쉬고 다시: 바로 앞 5/7 이상 돌파에서 21~40거래일 지나 더 높은 종가로 넘음 */
// rush 급등: 돌파한 날이나 앞 10거래일에 하루 15% 넘게 뛴 돌파. 상한가가 30%가 된 2015년부터의 두 시기에 모두 잃어 걸러 둠(그 앞은 6/7이 7건뿐이라 말할 수 없음). 규칙을 만들 때 쓰지 않은 2,253종목에서도 852건 평균 -2.93%로 같았음. 다른 꼬리표는 붙이지 않음
const TAG={firm:'시장·자리',rest:'쉬고 다시',rush:'급등, 거름',thin:'거래 적음, 거름'},GOOD='#b8ee5a',DULL='#8b949e',RUSH=15;
function rushed(bars,i){for(let j=i;j>=Math.max(1,i-10)&&!bars[j].dataBreak;j--){const r=(bars[j].c/bars[j-1].c-1)*100;if(r>=RUSH)return {i:j,rate:r};}return null;}
// thin 거래 적음: 6/7인데 그날 거래량이 앞 20일 평균에도 못 미친 돌파. 안 본 종목에서도 287건 평균 -1.33%. 장중에는 거래량이 덜 쌓였으므로 장이 끝난 뒤에만 봄
function thinned(bars,i,c){const p=bars[i-1],d=new Date(Date.now()+324e5).toISOString();return c.n-c.met===1&&p?.vol20>0&&bars[i].v<p.vol20&&!(d.slice(0,10).replace(/-/g,'')===bars[i].t&&d.slice(11,16)<'15:30');}
function tags(bars,i,rule){const c=R.check(bars,i,rule),out=[],miss=(j)=>{const b=bars[j],p=bars[j-1];if(!p?.ready||!(b.c>b.upper&&p.c<=p.upper&&b.c>b.o))return 9;const k=R.check(bars,j,rule);return k?k.n-k.met:9;};if(!c||!(c.n-c.met===1||c.n-c.met===2))return out;if(rushed(bars,i))return ['rush'];if(thinned(bars,i,c))return ['thin'];
 if(T.above(bars[i].t)&&(globalThis.PartisanCore||require('./core.js')).careful(bars,i).hold)out.push('firm');
 for(let j=i-1;j>=Math.max(1,i-40)&&!bars[j].dataBreak;j--)if(miss(j)<=2){if(i-j>20&&bars[i].c>bars[j].c)out.push('rest');break;}return out;}
function read(bars,analysis,settings={}){const last=bars.at(-1),key=[bars.length,last?.c,last?.v,settings.minValue,JSON.stringify(settings.rule||null),JSON.stringify(settings.signal||null),T.marketKey()].join('|'),had=cache.get(bars);if(had?.key===key)return had.out;
 const marks=[],seen={},MA=R.local(settings.rule).ma;let S0=null;const held=(b,q,line)=>({hit:b.c<q.stop||b.c<line,low:q.stop,ma20:line,buy:true,why:b.c<q.stop?`종가 ${won(b.c)}원이 돌파한 날 저가 ${won(q.stop)}원 아래로 내려감`:`종가 ${won(b.c)}원이 ${MA}일선 ${won(line)}원 아래에서 마감`});let on=null,end=null,out={marks,on:null,now:''};const add=(i,k,why,text)=>{seen[k]=i;marks.push({i,t:bars[i].t,k,text:text||KIND[k][0],why});},far=(i,k)=>seen[k]===undefined||i-seen[k]>=GAP;
 if(!bars.length||last.ma60===undefined||last.upper===undefined)return out;
 for(let i=200;i<bars.length;i++){const b=bars[i],p=bars[i-1],a=analysis[i]||{};if(!p.ready||b.dataBreak){on=end=null;continue;}
  const cross=b.c>b.upper&&p.c<=p.upper&&b.c>b.o,line=on?.buy?R.avgAt(S0??=R.sums(bars),MA,i):null,vol=p.vol20>0?b.v/p.vol20:0,rise=text=>{end=null;if(!on)on={i,c:b.c,text};};
  if(a.buy){const W=(globalThis.PartisanCore||require('./core.js')).careful(bars,i).why;add(i,'buy',`${a.buy.kind==='retest'?'돌파한 뒤 지지를 확인함':'200일 볼린저 상단을 넘음'}. 매매 기준의 조건에 모두 맞음. 손절 ${won(a.buy.stop)}원${W.length?`. 보류를 권함: ${W.join(', ')}`:''}`,(W.length?'매수 보류 · ':'매수 · ')+(a.buy.kind==='retest'?'지지 확인':'상단 돌파'));rise('매수 신호');on.buy={at:i,stop:a.buy.stop};continue;}
  if(cross){const c=R.check(bars,i,settings.rule);add(i,'cross',`종가가 200일 볼린저 상단 ${won(b.upper)}원을 넘음. 거래량 ${vol.toFixed(1)}배${c?`. 매매 기준 ${c.n}가지 가운데 ${c.met}가지 맞음${c.met<c.n?`. 모자란 것: ${c.conds.filter(x=>x.ok===false).map(x=>`${x.label} (${x.value})`).join(', ')}`:''}`:''}`,c&&R.waiting(bars,i,settings.rule)?'상단 돌파 · 매수 대기':'');const m=marks.at(-1),g=tags(bars,i,settings.rule),t=g.map(k=>' · '+TAG[k]).join('');Object.assign(m,{vol,short:(c?`돌파 ${c.met}/${c.n}`:'돌파')+t});if(g[0]==='rush'){const q=rushed(bars,i);m.tags=g;m.col=DULL;m.text+=t;m.why+=`. ${q.i===i?'이날':day(bars[q.i].t)} 하루에 ${q.rate.toFixed(1)}% 뛴 돌파라 거름. 지난 자료에서 넷에 하나쯤만 이익으로 끝났고 열흘 안에 절반 넘게 8% 먼저 밀림`;}else if(g[0]==='thin'){m.tags=g;m.col=DULL;m.text+=t;m.why+='. 거래량이 앞 20일 평균보다 적은 돌파라 거름. 지난 자료에서 열에 셋쯤만 이익으로 끝났고 평균은 손해';}else if(t){m.tags=g;m.col=GOOD;m.text+=t;m.why+=`. ${g.map(k=>k==='firm'?'코스닥이 60일선 위이고 상단선 가까이에서 버티며 저점을 높임':'앞 돌파에서 한 달쯤 쉬고 더 높은 값에서 다시 넘음').join('. ')}. 규칙을 만들 때 쓰지 않은 회사 2,253곳에서는 다른 돌파보다 낫지 않았음. 셋에 하나쯤만 이익으로 끝남`;}rise('상단 돌파');continue;}
  const ex=on?.buy?held(b,on.buy,line):broke(bars,i,settings);
  if(on&&ex?.hit){add(i,'exit',`${ex.why}. ${day(bars[on.i].t)} ${on.text}부터 ${(b.c/on.c*100-100>=0?'+':'')}${(b.c/on.c*100-100).toFixed(1)}%`);on=null;end=i;continue;}
  if(end!=null&&!(b.ma20>b.ma60))end=null;
  if(!on&&end!=null&&T.again(bars,i,end)){add(i,'start',`${day(bars[end].t)} 이탈 뒤 20일선이 60일선 위에 남은 채 거래량 ${vol.toFixed(1)}배로 20일 고가를 넘음`,'다시 시작');marks.at(-1).again=true;rise('다시 시작');continue;}
  if(!on&&b.ma20>b.ma60&&p.ma20<=p.ma60&&b.c>b.ma20){const k=T.check(bars,i),firm=!!k?.sure&&!!(globalThis.PartisanCore||require('./core.js')).holding(bars,i)?.ok;add(i,'start',`20일선이 60일선 위로 올라섬. ${k?k.list.map(x=>`${x.ok?'○':x.ok==null?'–':'×'} ${x.name} (${x.value})`).join(' '):''}`,firm?'추세 시작 · 자리 지킴':'추세 시작');marks.at(-1).sure=firm;rise('추세 시작');continue;}
  if(on&&T.slam(bars,i)&&!(i-seen.warn<5)){add(i,'warn',`거래량이 실린 큰 음봉이 5일선 ${won(b.ma5)}원을 깸. 추세 이탈보다 먼저 나오는 경고. ${day(bars[on.i].t)} ${on.text}부터 ${((b.c/on.c-1)*100).toFixed(1)}%`);on.warn=i;continue;}
  if(b.c<=b.upper&&b.h>=b.upper*.97&&far(i,'wait')&&far(i,'cross')&&far(i,'buy')&&b.c>=p.c){add(i,'wait',`200일 볼린저 상단 ${won(b.upper)}원까지 ${((b.upper/b.c-1)*100).toFixed(1)}% 남음. 종가로 넘는지 기다림`);continue;}
  if(on&&a.recovery&&far(i,'back')){add(i,'back',a.recovery.reason);continue;}
  if(on&&a.phase==='PULLBACK'&&far(i,'pull'))add(i,'pull','5일선 아래로 쉬는 중. 거래량이 줄고 지지는 지키고 있음');}
 const i=bars.length-1,line=on?.buy?R.avgAt(S0??=R.sums(bars),MA,i):null,ex=on?.buy?held(last,on.buy,line):broke(bars,i,settings);out.on=on?{since:bars[on.i].t,days:i-on.i,rate:(last.c/on.c-1)*100,text:on.text,warn:on.warn!=null&&i-on.warn<5&&last.c<last.ma5?bars[on.warn].t:'',low:ex?.low,ma20:ex?.buy?line:last.ma20,...(on.buy?{buy:{...on.buy,line}}:{})}:null;
 const near=marks.at(-1);out.now=on?`${out.on.warn?`이탈 경고 ${day(out.on.warn)} · `:''}추세 유지 ${i-on.i}일째 · ${day(bars[on.i].t)} ${on.text}부터 ${out.on.rate>=0?'+':''}${out.on.rate.toFixed(1)}%${ex?` · ${ex.buy?'돌파한 날':ex.n+'일'} 저가 ${won(ex.low)}원이나 ${ex.buy?MA:20}일선 ${won(ex.buy?line:last.ma20)}원을 지키는지 확인`:''}`:near?`추세 없음 · 최근 표시 ${day(near.t)} ${near.text}`:'추세 없음';
 cache.set(bars,{key,out});return out;}
// 대표가 적은 복기를 그날 봉에 붙임
function join(flow,bars,cases=[]){if(!cases.length)return flow;const at=new Map(bars.map((b,i)=>[b.t,i])),more=cases.filter(x=>at.has(x.day)).map(x=>({i:at.get(x.day),t:x.day,k:'study',text:'복기 · '+({buy:'사야 할 때',skip:'사지 말아야 할 때',sell:'팔아야 할 때',note:'구간 설명'}[x.kind]),why:x.why+(x.chief?` / 비서실장: ${x.chief}`:'')}));return more.length?{...flow,marks:[...flow.marks,...more].sort((a,b)=>a.i-b.i)}:flow;}
// 십자선 옆에 띄우는 봉 정보. price: 커서가 가리키는 가격, close: 지금 가격
function card({bars,i,marks=[],label,price,close}){const b=bars[i];if(!b)return '';const p=bars[i-1],r=(v,w)=>w>0?(v/w-1)*100:null,pc=v=>v==null?'':`<i class="${v>0?'up':v<0?'down':''}">${v>0?'+':''}${v.toFixed(2)}%</i>`,row=(n,v,q)=>`<span>${n}</span><b>${won(v)}</b>${pc(q)||'<i></i>'}`,m=marks.filter(x=>x.i===i);
 return `<header>${esc(label)}</header><div>${row('시가',b.o,r(b.o,p?.c))}${row('고가',b.h,r(b.h,p?.c))}${row('저가',b.l,r(b.l,p?.c))}${row('종가',b.c,r(b.c,p?.c))}<span>거래량</span><b>${won(b.v)}</b><i>${p?.vol20>0?(b.v/p.vol20).toFixed(1)+'배':''}</i>${b.ready?`<span>상단선</span><b>${won(b.upper)}</b>${pc(r(b.c,b.upper))}`:''}${price>0?`<span>커서 가격</span><b>${won(price)}</b>${pc(r(price,close))}`:''}</div>${m.map(x=>`<p><b style="color:${x.col||KIND[x.k][1]}">${esc(x.text)}</b>${esc(x.why)}</p>`).join('')}`;}
// 커서를 가리지 않게 반대쪽으로 놓음
function place(el,x,y,w,h){el.hidden=false;const a=el.offsetWidth,b=el.offsetHeight;if(w<480){el.style.left=(x<w*.45?w-a-56:4)+'px';el.style.top='40px';return;}el.style.left=Math.max(4,x+18+a>w?x-18-a:x+18)+'px';el.style.top=Math.max(4,Math.min(h-b-4,y+16))+'px';}
return {KIND,TAG,tags,rushed,thinned,read,join,card,place,broke};
});
