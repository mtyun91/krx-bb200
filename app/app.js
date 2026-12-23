/* HTS controller. Strategy observation and explicit broker execution use separate ledgers. */
(function(){'use strict';
const E=PartisanEngine,S=PartisanScreener,R=PartisanRule,$=id=>document.getElementById(id),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=x=>Number.isFinite(x)?Math.round(x).toLocaleString('ko-KR'):'—',pct=x=>Number.isFinite(x)?`${x>0?'+':''}${x.toFixed(2)}%`:'—';
const date=t=>t?`${t.slice(0,4)}.${t.slice(4,6)}.${t.slice(6,8)}`:'—';
const roles={entry:'진입 선호',hold:'보유 유지',wait:'대기',avoid:'회피',exit:'청산 검토',reference:'참고 구간'};
const state={mode:'real',settings:{...E.DEFAULTS},watch:[],selected:null,notes:[],cash:E.DEFAULTS.capital,positions:{},agendas:[],log:[],track:{},since:{},met:[],data:{},master:[],minutes:{},page:'screener',filter:'all',index:null,monitor:false,scan:false,connection:{ok:false,url:'http://127.0.0.1:8766',token:''}};
const storageKey=()=>`partisan.v2.${state.mode}`;
let dbPromise,rangeDraft=null,selectionRevision=0,scanRevision=0,monitorBusy=false,btResult=null;
// 시계는 화면 곳곳에서 1초에 수십 번 부름. 틀은 한 번만 만들고 같은 초에는 다시 계산하지 않음
const KST=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});let nowAt=-1,nowText='';
function now(){const t=Date.now(),s=Math.floor(t/1000);if(s!==nowAt){nowAt=s;nowText=KST.format(new Date(t));}const p=nowText;return {day:p.slice(0,10).replaceAll('-',''),min:+p.slice(11,13)*60+(+p.slice(14,16)),text:p};}
const onChart=()=>state.page==='workspace'||state.page==='boss';   // 차트가 보이는 화면
// keep: 체결·가격 알림 — 뒤에 오는 일반 안내가 덮지 않고 아래 줄에 붙음
function notify(text,keep=false){const t=Date.now(),held=(notify.held||[]).filter(x=>x.until>t);if(keep)held.push({text,until:t+15000});notify.held=held.slice(-4);const lines=notify.held.map(x=>x.text);if(!keep)lines.push(text);$('toast').textContent=lines.join('\n');$('toast').hidden=false;clearTimeout(notify.timer);notify.timer=setTimeout(()=>{$('toast').hidden=true;},held.length?15000:5500);}
function name(code){if(!code)return '종목을 선택하세요';return state.master.find(x=>x.code===code)?.name||state.data[code]?.name||code;}
function save(){const data={version:2,htsMigrated:true,settings:{...state.settings,rule:undefined},watch:state.watch,selected:state.selected,notes:state.notes,cash:state.cash,positions:state.positions,agendas:state.agendas,log:state.log,track:state.track,since:state.since,met:state.met};try{localStorage.setItem(storageKey(),JSON.stringify(data));}catch(_){notify('브라우저 저장 공간이 부족합니다. 기록을 내보내세요.');}}
// 매매 기준은 전략 연구 기록에서 읽음. 조건검색·차트·안건·직원이 모두 state.settings.rule 하나로 판정
function readRule(){const x=PartisanStudy.live(localStorage,state.mode),old=JSON.stringify(state.settings.rule);state.settings.rule=x.rule;state.ruleName=x.name;return old!==JSON.stringify(x.rule);}
function syncRule(){if(!readRule())return;for(const d of Object.values(state.data))d.analysis=E.timeline(d.bars,state.settings);btResult=null;scan.load();renderWatch();renderChart();renderPortfolio();renderLab();renderScreener();}
function load(){readRule();
 try{const d=JSON.parse(localStorage.getItem(storageKey())||'null');if(d?.version===2){for(const k of Object.keys(E.DEFAULTS))if(typeof d.settings?.[k]===typeof E.DEFAULTS[k])state.settings[k]=d.settings[k];
 if(window.PartisanSignals&&d.settings?.signal&&typeof d.settings.signal==='object')state.settings.signal=window.PartisanSignals.clean(d.settings.signal);
 state.since=d.since&&typeof d.since==='object'&&!Array.isArray(d.since)?d.since:{};state.met=Array.isArray(d.met)?d.met.slice(0,300):[];
 state.watch=Array.isArray(d.watch)?d.watch.filter(c=>/^[0-9A-Z]{6}$/.test(c)):state.watch;
 if(!d.htsMigrated){const reference=['067310','085660','214430','383220','251270','005930'];if(state.watch.length===6&&reference.every(c=>state.watch.includes(c))&&!d.notes?.length&&!Object.keys(d.positions||{}).length&&!d.log?.length)state.watch=[];}state.selected=state.watch.includes(d.selected)?d.selected:state.watch[0]||null;
 state.notes=Array.isArray(d.notes)?d.notes.slice(0,500):[];state.cash=Number.isFinite(d.cash)&&d.cash>=0?d.cash:state.settings.capital;state.positions=d.positions&&typeof d.positions==='object'?d.positions:{};state.agendas=Array.isArray(d.agendas)?d.agendas.slice(0,100):[];state.log=Array.isArray(d.log)?d.log.slice(0,300):[];state.track=d.track&&typeof d.track==='object'?d.track:{};
 }}catch(_){notify('저장 기록을 읽지 못했습니다. 원본 저장값은 변경하지 않았습니다.');}
}
function log(kind,code,reason,extra={}){state.log.unshift({id:crypto.randomUUID(),at:now().text,kind,code,reason,...extra});state.log=state.log.slice(0,300);save();}
function db(){if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{const r=indexedDB.open('krx-bars',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('bars'))r.result.createObjectStore('bars');};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});return dbPromise;}
async function cached(code,mode=state.mode){try{const d=await db();return await new Promise(resolve=>{const r=d.transaction('bars').objectStore('bars').get(`${mode}:${code}`);r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>resolve(null);});}catch(_){return null;}}
async function cache(code,data,mode){try{const d=await db();await new Promise((resolve,reject)=>{const tx=d.transaction('bars','readwrite');tx.objectStore('bars').put({bars:E.normalize(data.bars),name:data.name,saved:Date.now(),count:data.bars.length},`${mode}:${code}`);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}catch(_){notify('시세 캐시 저장 실패 — 현재 화면에서는 계속 볼 수 있습니다.');}}
const ALLOWED=new Set(['/health','/krx/master','/backup/run','/krx/daily','/krx/chart','/krx/book','/trade/status','/trade/balance','/trade/orders','/trade/capacity','/trade/arm','/trade/order','/trade/modify','/trade/cancel','/ai/ask','/news','/rt/subscribe','/ai/stt','/ai/tts','/krx/info','/krx/flow','/krx/trades','/trade/pnl','/trade/history','/update/check','/update/apply','/update/log','/update/propose','/staff/list','/staff/add','/staff/settle','/staff/note','/staff/duty','/staff/trial','/settings/sync','/broker/list','/broker/view','/broker/window','/market/us','/market/quotes','/market/breadth','/risk/market','/staff/past','/market/index','/ai/usage','/news/top','/yt/list','/yt/find','/yt/watch']);
let calls=0;   // 화면이 쓰는 시세·계좌 조회 수 — 실시간 조건검색은 이것이 비었을 때만 조회
// 직원에게 묻는 말에는 언제나 회사 상황을 같이 보냄. 비교 시험(t-)은 AI마다 자료가 같아야 해서, 뉴스 제목 한 줄 풀이는 필요 없어 뺌
const withCompany=b=>/^staff_(?!news)/.test(b?.purpose||'')&&b.facts&&!/^t-/.test(b.run?.id||'')?{...b,who:staff.inside.ids().find(id=>b.facts.직원?.이름&&staff.label(id)===b.facts.직원.이름)||'',facts:{회사:staff.company(b.purpose,b.facts.직원?.이름),...b.facts}}:b;
let checkup=null,pay=null;
async function bridge(path,body){if(path==='/ai/ask')body=withCompany(body);if(!ALLOWED.has(path))throw Error('허용되지 않은 중계기 요청입니다');const c=state.connection;if(!c.token)throw Error('중계기를 먼저 연결하세요');const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),path==='/health'?8000:path==='/yt/watch'?250000:90000),counted=/^\/(krx|trade)\//.test(path),began=Date.now();if(counted)calls++;
 try{const r=await fetch(c.url+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','X-Bridge-Token':c.token},body:body?JSON.stringify(body):undefined,signal:ctrl.signal});const d=await r.json();if(!r.ok){const er=Error(d.error||`시세 오류 ${r.status}`);er.rejected=d.rejected===true;if(r.status!==404)checkup?.saw(path,Date.now()-began,r.status>=500);throw er;}checkup?.saw(path,Date.now()-began,false);return d;}catch(e){if(e.name==='AbortError')checkup?.saw(path,Date.now()-began,true);if(e.name==='AbortError')throw Error('중계기 응답 지연 — 다시 시도하세요');throw e;}finally{clearTimeout(timer);if(counted)calls--;}}
function installData(code,r,source='cache'){
 // 장 시작 전과 휴장일에 오는 오늘 날짜 값은 예상 가격이거나 전날 값이라 봉으로 쓰지 않음
 const k=now(),early=state.mode!=='demo'&&(k.min<540||!marketDay()),raw=E.normalize(r.bars).filter(b=>!early||b.t<k.day),q=early?null:r.quote;
 if(source==='bridge'&&q&&/^\d{8}$/.test(q.date)&&q.price>0&&raw.length&&q.date>=raw.at(-1).t){
  const live={t:q.date,o:q.open,h:q.high,l:q.low,c:q.price,v:q.vol};
  if(E.normalize([live]).length){if(raw.at(-1).t===q.date)raw[raw.length-1]=live;else raw.push(live);}
 }
 const bars=E.indicators(raw);state.data[code]={bars,analysis:E.timeline(bars,state.settings),name:r.name||name(code),quote:q||null,received:source==='bridge'?Date.now():0,source};}
const FRESH_MS=5*60*1000;async function loadCode(code,force=false){if(!code)return null;const mode=state.mode;
 if(!force&&state.data[code]&&Date.now()-state.data[code].received<60000)return state.data[code];   // 실시간으로 갱신 중인 자료를 저장본으로 덮지 않음
 if(!force){const saved=await cached(code,mode);if(saved&&mode===state.mode)installData(code,saved);const fresh=saved&&saved.saved&&Date.now()-saved.saved<FRESH_MS;if(state.data[code]&&(fresh||!state.connection.ok))return state.data[code];}
 if(!state.connection.ok)return state.data[code]||null;
 let r;try{r=await bridge('/krx/daily',{code,count:3000});}catch(err){if(state.data[code]&&!force)return state.data[code];throw err;}if(mode!==state.mode)return null;installData(code,r,'bridge');await cache(code,r,mode);return state.data[code];}
async function loadMinutes(code){if(!state.connection.ok)throw Error('분봉 확인에는 시세 연결이 필요합니다');const mode=state.mode;const r=await bridge('/krx/chart',{code,tf:'5',count:100});if(mode!==state.mode)return;state.minutes[code]={bars:E.indicators(r.bars),at:Date.now()};}
function minuteEvidence(code,price){const m=state.minutes[code],k=now();if(!m||Date.now()-m.at>120000)return {ready:false,buy:false,sellPressure:false,reason:'최근 5분봉 확인 필요'};return E.minuteAnalysis(m.bars,k.day,k.min,price);}
function price(code){const d=state.data[code];return d?.quote?.price||d?.bars.at(-1)?.c||holding(code)?.price||0;}
// 나무증권 실계좌 잔고 (주문 · 잔고 화면이 조회한 값). 모의 장부는 쓰지 않음 (2026-12-21)
function account(){return terminal?.snapshot?.()||{};}
// 증권사 잔고는 현금·신용 대출 건별로 나뉘어 옴 → 종목별로 합쳐서 차트·전략에 씀 (주문창은 건별 그대로)
function holdings(){const m=new Map();for(const q of account().balance?.holdings||[]){const cost=(+q.avg||0)*(+q.qty||0),x=m.get(q.code);
  if(!x){m.set(q.code,{...q,lots:[q],cost,creditQty:q.credit?+q.qty:0});continue;}
  x.lots.push(q);x.qty+=+q.qty||0;x.eval=(+x.eval||0)+(+q.eval||0);x.pnl=(+x.pnl||0)+(+q.pnl||0);x.cost+=cost;x.creditQty+=q.credit?+q.qty:0;x.avg=x.qty?x.cost/x.qty:0;x.rate=x.cost?x.pnl/x.cost*100:0;x.credit=x.creditQty>0;}
 return [...m.values()];}
function holding(code){return holdings().find(q=>q.code===code)||null;}
function brokerCash(){const b=account().balance;return b?+b.orderable||0:0;}
function equity(){const b=account().balance;if(!b)return 0;return brokerCash()+holdings().reduce((s,q)=>s+(+q.eval||q.qty*price(q.code)),0);}
// 보유 종목의 구조 손절선 추적: 처음 본 날의 지지 구조로 시작하고 엔진이 올려 줌
function holdPos(code){const q=holding(code),d=state.data[code];if(!q||!d?.bars.length)return null;let t=state.track[code];
 if(!t||t.qty!==q.qty){const i=d.bars.length-1,p=E.createPosition(code,d.bars,i,Math.max(q.avg||0,q.price||0)||price(code),q.qty);t=state.track[code]=p?{entryT:p.entryT,stop:p.stop,initialStop:p.initialStop,resistance:p.resistance,entryAtr:p.entryAtr,entryQuality:p.entryQuality,qty:q.qty}:{qty:q.qty,none:true};save();}
 return t.none?null:{...t,code,qty:q.qty,entryPrice:q.avg||q.price,initialQty:q.qty};}
function heldPositions(){return holdings().map(q=>holdPos(q.code)||{code:q.code,qty:q.qty,entryPrice:q.avg||q.price,stop:0});}
function activeAnalysis(){const d=state.data[state.selected];if(!d?.bars.length)return null;const i=state.index??d.bars.length-1;return {d,i,b:d.bars[i],a:d.analysis[i]};}
function currentAnalysis(code){const d=state.data[code];if(!d?.bars.length)return null;const k=now(),last=d.bars.length-1,i=d.bars[last].t===k.day&&k.min<930?last-1:last;return i<0?null:{d,i,b:d.bars[i],a:d.analysis[i],provisional:i!==last};}
function entryCandidate(code){
 const d=state.data[code],k=now();if(!d?.bars.length)return null;const i=d.bars.length-1;if(d.bars[i].t>k.day)return null;
 if(d.bars[i].t===k.day&&getFreshQuote(code))return {d,i,b:d.bars[i],a:d.analysis[i],provisional:k.min<930};
 return currentAnalysis(code);
}
function phaseBadge(phase){const def=E.PHASES[phase]||E.PHASES.DATA;return `<span style="color:${def.color}"><i class="phase-dot" style="background:${def.color}"></i>${def.name}</span>`;}
// 관심 종목: 단계를 나눠 섹션으로 묶음 (app/picks.js). 담은 날과 가격은 처음 본 때를 적어 둠
const PK=PartisanPicks,dayBack=n=>new Date(Date.now()+324e5-n*864e5).toISOString().slice(0,10).replaceAll('-','');
function watchRows(){const near=new Map(scan.near().map(x=>[x.code,x.gap])),kinds=PK.latest(staff.records(),PartisanStaff.classify,dayBack(PK.FRESH));let fresh=false;
 for(const c of Object.keys(state.since))if(!state.watch.includes(c)){delete state.since[c];fresh=true;}
 const rows=state.watch.map(code=>{const d=state.data[code],b=d?.bars.at(-1),p=d?.bars.at(-2),a=d?.analysis.at(-1),q=holding(code);if(b&&!state.since[code]){state.since[code]={t:now().day,p:price(code)};fresh=true;}const px=price(code),s=state.since[code],[section,label]=PK.stage({held:!!q,phase:a?.phase,signal:!!a?.signal,kind:kinds[code],gap:near.get(code)});
  return {code,section,label,signal:!!a?.signal,day:b&&p&&p.c?(b.c/p.c-1)*100:null,own:q?Number.isFinite(+q.rate)?+q.rate:null:s?.p>0&&px>0?(px/s.p-1)*100:null};});if(fresh)save();return rows;}
const tone=v=>v==null?'—':`<b class="${v>0?'up':v<0?'down':''}">${v>0?'+':''}${v.toFixed(1)}%</b>`;
function staffPicks(){const facts=trend.facts();return PK.picks({scan:scan.rows,others:othersNow().rows,value:market?.list()||[],rows:deptRows(),flows:depts?.flows()||[],talk:[...facts.유튜브.map(v=>v.제목),...Object.values(facts.뉴스).flat()],names:[...new Set([...state.watch,...holdings().map(q=>q.code),...scan.rows.map(r=>r.code),...(market?.list()||[]).map(r=>r.code)])].map(c=>[c,name(c)]).filter(x=>x[1]&&x[1].length>1),
 meets:Object.values(Object.fromEntries([...staff.records()].reverse().filter(m=>m.day>=dayBack(PK.FRESH)).map(m=>[m.code,m]))).filter(m=>PartisanStaff.classify(m)==='괜찮음').map(m=>({code:m.code,name:m.name,day:m.day,conf:m.items.find(o=>o.who==='lead')?.conf||0}))});}
function renderWatch(){const rows=watchRows();if(state.filter==='picks'){$('watchList').innerHTML=staffPicks().map(g=>`<section class="pick-group"><header>${looks.sprite(g.who)}<div><b>${esc(staff.label(g.who))}</b><small>${esc(g.rule)}</small></div></header>${g.list.map(x=>`<div class="scan-item"><button class="scan-open" data-scan-code="${esc(x.code)}"><strong>${esc(x.name)}</strong><small>${esc(x.why)}</small></button><button class="scan-add" data-screen-watch="${esc(x.code)}" aria-label="${esc(x.name)} 관심 종목 추가" ${state.watch.includes(x.code)?'disabled':''}>${state.watch.includes(x.code)?'✓':'＋'}</button></div>`).join('')||`<p class="small-note">${esc(g.none)}</p>`}</section>`).join('');return;}
 const groups=PK.sections(rows).filter(g=>state.filter==='all'||g.id===state.filter);
 $('watchList').innerHTML=groups.map(g=>`<section class="watch-group w-${g.id}"><header><h3>${g.name} <small>${g.list.length}</small></h3><span>오늘 ${tone(g.day)}</span><span>${g.id==='hold'?'평균 수익률':'담은 뒤'} ${tone(g.own)}</span></header>${g.list.sort((a,b)=>b.signal-a.signal||(b.own??-999)-(a.own??-999)).map(r=>{const code=r.code,d=state.data[code],b=d?.bars.at(-1),p=d?.bars.at(-2);return `<div class="watch-row"><button class="watch-item ${code===state.selected?'active':''}" data-code="${code}"><span class="watch-top"><strong>${esc(name(code))}${holding(code)?' <em class="held-tag">보유</em>':''}</strong><span class="price" data-live-price>${money(b?.c)}</span></span><span class="watch-bottomline"><span class="stage">${esc(r.label)}</span><span>${r.own==null?'':tone(r.own)+' · '}<span data-live-chg class="${b&&p&&b.c>=p.c?'up':'down'}">${b&&p?pct((b.c/p.c-1)*100):code}</span></span></span></button>${holding(code)?'':`<button type="button" class="watch-drop" data-watch-drop="${code}" aria-label="${esc(name(code))} 관심 종목에서 삭제" title="삭제">×</button>`}</div>`;}).join('')}</section>`).join('')||'<div class="empty-note">해당 상태의 종목이 없습니다.</div>';}
// 회의에서 괜찮음이 나오면 관심 종목에 넣음. 처리한 회의는 적어 두어 대표가 뺀 종목을 되돌리지 않음
// 관심 종목 삭제. 보유 종목은 계좌에서 다시 들어오므로 지우지 않음
let dropped=null;
function dropWatch(code){const at=state.watch.indexOf(code);if(at<0||holding(code))return;dropped={code,at,since:state.since[code]};state.watch.splice(at,1);delete state.since[code];
 save();renderWatch();renderScan();renderScreener();paintUndo();if(state.selected===code&&state.watch.length)select(state.watch[Math.min(at,state.watch.length-1)],null,false);}
function paintUndo(){const b=$('watchUndo');b.hidden=!dropped;if(dropped)b.textContent=`${name(dropped.code)} 삭제 되돌리기`;}
function undoDrop(){if(!dropped)return;const {code,at,since}=dropped;dropped=null;if(!state.watch.includes(code)){state.watch.splice(at,0,code);if(since)state.since[code]=since;}save();renderWatch();renderScan();renderScreener();paintUndo();}
$('watchUndo').addEventListener('click',undoDrop);
function takeMeetings(){const L=staff.records(),got=PK.passed(L,state.met,state.watch,PartisanStaff.classify,dayBack(PK.FRESH));if(!got.length)return;state.met=[...got.map(x=>x.id),...state.met].slice(0,300);const add=got.filter(x=>x.add);for(const x of add){state.watch.push(x.code);if(x.price>0)state.since[x.code]={t:x.day,p:x.price};if(state.connection.ok)loadCode(x.code).then(renderWatch).catch(()=>{});}save();if(add.length)staff.report('lead',`회의에서 괜찮음이 나온 ${add.map(x=>x.name).join(', ')}을 관심 종목의 긍정 섹션에 넣었습니다.`);renderWatch();}
// 다른 매매법 후보 — 전 종목 검색이 받은 일봉을 같이 써서 따로 조회하지 않음
const OTHERS='partisan.others';let book=(()=>{try{return JSON.parse(localStorage.getItem(OTHERS)||'{}')||{};}catch(_){return {};}})(),bookN=0,othersMemo=null;
function extraScan(item,bars,key){bars=bars.filter(b=>b.t<=key);const last=bars.slice(-20),b=bars.at(-1),p=bars.at(-2);if(bars.length<140||last.reduce((s,x)=>s+x.c*x.v,0)/last.length<(+state.settings.minValue||0)*1e8){delete book[item.code];return;}try{shadow.see(item,bars,!!R.signal(bars,bars.length-1,state.settings.rule));}catch(_){}let start=null;for(let i=bars.length-1;i>=bars.length-5&&!start;i--)if(PartisanStart.began(bars,i)&&b.ma20>b.ma60){const c=PartisanStart.check(bars,i);if(c)start={day:bars[i].t,n:c.n,sure:c.sure,miss:c.list.filter(x=>!x.ok).map(x=>x.name)};}const r=PK.scanSetups(bars);book[item.code]={start,name:item.name,price:b.c,change:Math.round((b.c/p.c-1)*1e4)/100,key:b.t,...r,past:Object.fromEntries(Object.entries(r.past).map(([k,a])=>[k,a.map(x=>Math.round(x*10)/10)])),all:r.all.map(x=>Math.round(x*10)/10)};othersMemo=null;if(++bookN%50===0||bookN<3)try{localStorage.setItem(OTHERS,JSON.stringify(book));}catch(_){}}
function othersNow(){if(othersMemo)return othersMemo;const key=Object.values(book).reduce((a,x)=>x.key>a?x.key:a,''),now=Object.fromEntries(Object.entries(book).map(([c,x])=>[c,x.key===key?x:{...x,now:[]}]));return othersMemo={...PK.others(now,scan.rows.map(r=>r.code)),key};}
function renderOver(){const o=scan.crossed(),all=o.rows.length,ok=o.rows.filter(r=>!r.miss.length).length,n={};for(const r of o.rows)for(const [k] of r.miss)n[k]=(n[k]||0)+1;
 $('overStat').textContent=o.day?`${date(o.day)} 기준 · ${scan.done.size.toLocaleString()} / ${scan.total.toLocaleString()} 확인`:'';
 $('overWhy').textContent=all?`${all}종목이 밴드 상단을 넘었고 ${ok}종목이 모든 조건에 맞았습니다.${Object.keys(n).length?' 많이 걸린 조건: '+Object.entries(n).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,v])=>`${k} ${v}종목`).join(', '):''}`:scan.on?'확인한 종목 가운데 상단을 넘은 종목이 없습니다.':'실시간 검색을 켜면 같이 찾습니다.';
 $('overRows').innerHTML=o.rows.slice(0,50).map(r=>`<tr><td><button class="symbol-link" data-screen-open="${esc(r.code)}"><b>${esc(r.name)}</b></button></td><td>${money(r.price)}원<small class="${r.change>=0?'up':'down'}">${pct(r.change)}</small></td><td>${r.met} / ${r.n}</td><td>${r.miss.map(([k,v])=>`${esc(k)} <small>${esc(v)}</small>`).join('')||'없음'}</td><td><button type="button" class="icon-button" data-screen-watch="${esc(r.code)}" aria-label="${esc(r.name)} 관심 종목 추가" ${state.watch.includes(r.code)?'disabled':''}>${state.watch.includes(r.code)?'✓':'＋'}</button></td></tr>`).join('');}
// 최근 5거래일 안에 추세가 시작된 종목. 확실한 것부터
function startNow(){const key=Object.values(book).reduce((a,x)=>x.key>a?x.key:a,'');return Object.entries(book).filter(([,x])=>x.start&&x.key===key).map(([code,x])=>({code,name:x.name,price:x.price,change:x.change,...x.start})).sort((a,b)=>b.n-a.n||(a.day<b.day?1:-1));}
function renderStart(){const L=startNow(),n=L.filter(x=>x.sure).length;$('startStat').textContent=L.length?`최근 5거래일 ${L.length}종목 · 좋은 시작 ${n}`:'';$('startRows').innerHTML=L.slice(0,30).map(r=>`<tr><td><button class="symbol-link" data-screen-open="${esc(r.code)}"><b>${esc(r.name)}</b></button><small>${date(r.day)} 시작</small></td><td>${money(r.price)}원<small class="${r.change>=0?'up':'down'}">${pct(r.change)}</small></td><td><span class="sure${r.sure?' on':''}" title="${r.n} / 5">${'●'.repeat(r.n)}${'○'.repeat(5-r.n)}</span></td><td>${esc(r.miss.join(', '))||'없음'}</td><td><button type="button" class="icon-button" data-screen-watch="${esc(r.code)}" aria-label="${esc(r.name)} 관심 종목 추가" ${state.watch.includes(r.code)?'disabled':''}>${state.watch.includes(r.code)?'✓':'＋'}</button></td></tr>`).join('')||'<tr><td colspan="5">최근 5거래일 안에 추세가 시작된 종목이 없습니다</td></tr>';}
function renderOthers(){if(state.page!=='screener')return;renderOver();renderStart();const o=othersNow(),n=Object.keys(book).length;$('othersStat').textContent=n?`${o.key?date(o.key)+' 기준 · ':''}${n.toLocaleString()}종목 확인 · 후보 ${o.rows.length}종목 · ${staff.label('hunt')} 차장`:'실시간 검색을 켜면 같이 찾습니다';$('othersRows').innerHTML=o.rows.slice(0,20).map(r=>`<tr><td><button class="symbol-link" data-screen-open="${esc(r.code)}"><b>${esc(r.name)}</b></button><small>${money(r.price)}원 ${pct(r.change)}</small></td><td><b>${esc(r.label)}</b>${r.better?' <em class="held-tag">평소보다 나음</em>':''}<small>${esc(r.rule)}${r.also.length?` · ${esc(r.also.join(', '))}도 맞음`:''}</small></td><td>${esc(r.now)}</td><td>${esc(r.edgeText)}</td><td><button class="icon-button" data-screen-watch="${esc(r.code)}" aria-label="${esc(r.name)} 관심 종목 추가" ${state.watch.includes(r.code)?'disabled':''}>${state.watch.includes(r.code)?'✓':'＋'}</button></td></tr>`).join('')||`<tr><td colspan="5">${n?'지금 맞는 종목이 없습니다.':'아직 확인한 종목이 없습니다.'}</td></tr>`;}
const IN=PartisanIndicators,CHART_KEY='partisan.v2.chart',TF_KEY='partisan.v2.tf';
let cfg=IN.load(localStorage);
const tfPrefs=(()=>{let d={};try{d=JSON.parse(localStorage.getItem(TF_KEY)||'{}')||{};}catch(_){}return {tf:IN.parseTf(d.tf)||'D',mine:(Array.isArray(d.mine)?d.mine:[]).map(IN.parseTf).filter(x=>x&&IN.isMinute(x)).slice(0,4)};})();
state.engine=(()=>{try{return localStorage.getItem(CHART_KEY)==='classic'?'classic':'tv';}catch(_){return 'tv';}})();
state.tf=tfPrefs.tf;state.extra={};
let casePick=false;
const pickBar=i=>{if(casePick&&i!=null){const b=view().bars?.[i];if(b&&state.tf==='D')openCase(b.t);return;}if(state.tf==='D'){state.index=i;renderDecision();return;}const b=i==null?null:view().bars?.[i];$('chartHint').textContent=b?barTime(b.t):'';};
const barTime=t=>`${date(t)}${t.length>8?' '+t.slice(8,10)+':'+t.slice(10,12):''}${t.length===14?':'+t.slice(12):''}`,isIntra=tf=>IN.isMinute(tf)||IN.isTick(tf);
const chart=new FlowChart($('chart'),{select:pickBar,range:(a,b)=>openAnnotation(a,b),hover:(i,at)=>{const b=i==null?null:chart.bars[i],el=$('chartTooltip');el.hidden=!b;if(!b)return;el.innerHTML=PartisanFlow.card({bars:chart.bars,i,marks:chart.flow?.marks,label:barTime(b.t),price:chart.priceAt(),close:chart.bars.at(-1).c});PartisanFlow.place(el,at.x,at.y,$('chartWrap').clientWidth,$('chartWrap').clientHeight);}});
// 차트 위 결론 한 줄. 수급은 받아 둔 것만, 지수는 코스닥 일봉으로 견줌
let kosdaq=[];function verdictMore(code){const f=desk.firm(code).flow,b=state.data[code]?.bars,k=kosdaq.length>60?(kosdaq.at(-1).c/kosdaq.at(-61).c-1)*100:null,r=b?.length>61?(b.at(-1).c/b.at(-61).c-1)*100:null;return {flow:f?.length>=5?{days:5,sum:f.slice(0,5).reduce((s,x)=>s+(+x.foreign||0)+(+x.inst||0),0)}:null,strong:k==null||r==null?null:r-k};}
const verdict=PartisanVerdict.create({esc,data:c=>state.data[c],settings:()=>state.settings,more:c=>verdictMore(c)});
// 붙는 선: 보는 종목의 3·10·30·60분봉을 조용히 받아 어느 봉에 가장 잘 붙는지 찾고 차트 안에 그림
const HUG=['3','10','30','60'];let hugged={code:'',at:0,best:null},hugJob='';
function hugFor(code){if(hugged.code===code&&Date.now()-hugged.at<15000)return hugged.best;hugged={code,at:Date.now(),best:PartisanPower.hug(['D',...HUG].map(tf=>({tf,name:IN.tfName(tf),bars:view(code,tf).bars||[]})))};for(const b of document.querySelectorAll('#tfRow [data-tf]'))b.classList.toggle('hug',b.dataset.tf===hugged.best?.tf);return hugged.best;}
async function hugLoad(){const code=state.selected;if(!code||hugJob===code||!onChart()||document.hidden||!state.connection.ok||state.engine!=='classic'||!cfg.style.core||calls)return;hugJob=code;for(const tf of HUG){if(state.selected!==code)return;try{await loadTf(code,tf);}catch(_){}await new Promise(r=>setTimeout(r,700));}if(state.selected===code){hugged.at=0;hugFor(code);chart.schedule();}}
setInterval(hugLoad,4000);
chart.options.hug=tf=>{const h=state.selected&&hugFor(state.selected);return h&&h.tf!==tf?h:null;};
chart.options.rule=i=>!!chart.analysis[i]?.buy;chart.options.more=()=>verdictMore(state.selected);
async function loadKosdaq(){if(!state.connection.ok||Date.now()-loadKosdaq.at<18e5)return;loadKosdaq.at=Date.now();try{const r=await bridge('/market/index',{sym:'^KQ11',range:'2y'});if(r?.bars?.length>60){kosdaq=r.bars;PartisanStart.setMarket(kosdaq);if(state.selected&&onChart())renderChart();}}catch(_){}}loadKosdaq.at=0;setInterval(loadKosdaq,15000);
const shadow=PartisanShadow.create({store:localStorage,esc,open:(c,d)=>showBar(c,d),flow:async(code,day)=>{const r=await bridge('/krx/flow',{code});return (r.items||[]).filter(x=>x.date<=day).slice(0,5).reduce((s,x)=>s+(+x.foreign||0)+(+x.inst||0),0);}});
// 보유 종목의 이탈 경고와 추세 이탈은 장중에도 바로 말함
setInterval(()=>{if(document.hidden||!state.connection.ok||!marketOpen(now()))return;for(const x of verdict.watch(holdings().map(q=>q.code),now().day))staff.report('risk',`${name(x.code)} ${x.kind==='warn'?'이탈 경고':'추세 이탈'}. ${x.why}. 장중 값이라 종가에서 달라질 수 있습니다.`,'bad');},30000);
// 기록 백업
async function backup(req={}){try{const r=await bridge('/backup/run',req);if(r.off){$('backupStat').textContent='데모에서는 쓰지 않습니다';return;}$('backupStat').textContent=r.error?r.error:r.files.length?`최근 ${date(r.files[0].file.slice(9,17))} · ${r.files.length}개`:'아직 없음';$('backupBody').innerHTML=r.files.length?`<label>되돌릴 날<select id="backupPick">${r.files.map(f=>`<option value="${esc(f.file)}">${date(f.file.slice(9,17))}${f.file.length>22?' (되돌리기 전)':''} · ${f.kb.toLocaleString()}KB</option>`).join('')}</select></label><button type="button" class="button" id="backupBack">이 날로 되돌리기</button><small>${esc(r.dir)}</small>`:'';if(req.do==='now')notify(r.saved?'기록을 백업했습니다':'아직 백업할 기록이 없습니다');if(req.do==='restore'){notify('되돌렸습니다. 화면을 다시 엽니다');setTimeout(()=>location.reload(),1500);}}catch(e){$('backupStat').textContent=/not found/.test(e.message)?'중계기를 새로 켜면 됩니다':e.message;}}
$('backupNow').addEventListener('click',()=>backup({do:'now'}));$('backupBody').addEventListener('click',e=>{if(e.target.id!=='backupBack')return;const f=$('backupPick').value;if(confirm(`${date(f.slice(9,17))} 기록으로 되돌릴까요?\n회의 기록과 설정, 일지가 그날 것으로 바뀝니다. 지금 기록은 따로 남겨 둡니다.`))backup({do:'restore',file:f});});
const tv=window.TVChart&&window.LightweightCharts?new TVChart($('tvChart'),{select:pickBar,edit:id=>indOpen(id),notify:m=>notify(m),modeChanged:()=>{$('hlineBtn').classList.remove('active');$('trendBtn').classList.remove('active');}}):null;
if(!tv)state.engine='classic';
// ── 봉 주기 — 두 차트 공용. N분봉은 증권사 분봉(1·3·5·10·15·30분)을 09:00 기준으로 묶어서 만듦
const TF_LIST=['1','3','5','10','15','30','60','D','W','M'];
// 종목마다 대표가 고정한 봉
const TF_PIN='partisan.tfpin',tfPins=(()=>{try{const d=JSON.parse(localStorage.getItem(TF_PIN)||'{}')||{};return Object.fromEntries(Object.entries(d).filter(([c,t])=>/^[0-9A-Z]{6}$/.test(c)&&['W','D'].includes(t)||isIntra(t)));}catch(_){return {};}})();
function saveTf(){try{localStorage.setItem(TF_KEY,JSON.stringify({tf:state.tf,mine:tfPrefs.mine}));}catch(_){}}
function renderTf(){const list=[...TF_LIST.slice(0,7),...tfPrefs.mine.filter(x=>!TF_LIST.includes(x))].sort((a,b)=>a-b).concat('D','W','M');
 $('tfRow').innerHTML=list.map(t=>`<button class="seg${t===state.tf?' active':''}" data-tf="${t}">${({D:'일',W:'주',M:'월'})[t]||t+'분'}</button>`).join('')+`<select id="tickPick" class="seg${IN.isTick(state.tf)?' active':''}" aria-label="틱봉"><option value="">틱</option>${IN.TICKS.map(t=>`<option value="${t}"${t===state.tf?' selected':''}>${IN.tfName(t)}</option>`).join('')}</select>`;}
// 지금 화면에 그릴 봉
function view(code=state.selected,tf=state.tf){const d=state.data[code];if(IN.isTick(tf))return {bars:state.extra[`${code}:${tf}`]?.bars,analysis:[]};if(tf==='D')return {bars:d?.bars,analysis:d?.analysis||[]};if(tf==='W'||tf==='M')return {bars:d&&IN.groupDays(d.bars,tf),analysis:[]};
 const base=IN.baseOf(+tf),x=state.extra[`${code}:${base}`];return {bars:x&&(+tf===base?x.bars:IN.groupMinutes(x.bars,+tf)),analysis:[]};}
async function loadTf(code,tf,force,want=500){if(IN.isTick(tf)){const key=`${code}:${tf}`,old=state.extra[key];if(!force&&old&&old.count>=want&&Date.now()-old.at<60000)return;if(!state.connection.ok)throw Error('틱봉은 시세 연결 후 볼 수 있습니다');const mode=state.mode,r=await bridge('/krx/chart',{code,tf,count:want});if(mode!==state.mode)return;const bars=E.normalize(r.bars);if(!bars.length)throw Error(`${IN.tfName(tf)} 자료가 없습니다`);state.extra[key]={bars,count:want,at:Date.now()};return;}if(!IN.isMinute(tf))return;const base=IN.baseOf(+tf),key=`${code}:${base}`,count=Math.min(3000,Math.ceil(400*(+tf)/base)),old=state.extra[key];
 if(!force&&old&&old.count>=count&&Date.now()-old.at<60000)return;if(!state.connection.ok)throw Error('분봉은 시세 연결 후 볼 수 있습니다');const mode=state.mode;
 const r=await bridge('/krx/chart',{code,tf:String(base),count});if(mode!==state.mode)return;const raw=E.normalize(r.bars),bars=IN.toStart(raw,base);
 if(!bars.length)throw Error(`${tf}분봉 자료가 없습니다`);state.extra[key]={bars,shift:bars!==raw,count:Math.max(count,old?.count||0),at:Date.now()};}
// 장중 30초마다 최근 분봉을 증권사 값으로 다시 맞춤 (놓친 체결 보정)
async function syncMinutes(code,tf){if(IN.isTick(tf)){await loadTf(code,tf,true,state.extra[`${code}:${tf}`]?.count);return;}const base=IN.baseOf(+tf),x=state.extra[`${code}:${base}`];if(!x)return;const r=await bridge('/krx/chart',{code,tf:String(base),count:60});let add=E.normalize(r.bars);if(x.shift)add=IN.shift(add,base);if(!add.length||add[0].t>x.bars.at(-1).t){await loadTf(code,tf,true);return;}
 const end=add.at(-1).t;x.bars=[...x.bars.filter(b=>b.t<add[0].t),...add,...x.bars.filter(b=>b.t>end)];x.at=Date.now();}
async function changeTf(tf,quiet){const code=state.selected,was=state.tf;state.tf=tf;state.index=null;saveTf();renderTf();if(!code)return;renderChart();
 if(!isIntra(tf))return;$('chartHint').textContent=`${IN.tfName(tf)} 불러오는 중…`;try{await loadTf(code,tf);}catch(e){if(state.selected===code&&state.tf===tf){if(!quiet)notify(e.message);if(!view().bars){state.tf=was!==tf&&!isIntra(was)?was:'D';saveTf();renderTf();}}}
 if(state.selected===code)renderChart();}
// 분봉 하나의 속을 틱으로 펼침. 고른 봉이 없으면 마지막 봉
async function insideBar(){const code=state.selected,m=+state.tf,bars=view().bars,b=bars?.[state.engine==='classic'?chart.selected??bars.length-1:bars.length-1];if(!b||!(m>0))return;const end=+b.t.slice(8,10)*60+ +b.t.slice(10,12)+m,to=b.t.slice(0,8)+String(Math.floor(end/60)).padStart(2,'0')+String(end%60).padStart(2,'0');
 try{await loadTf(code,'T30',false,1000);}catch(e){notify(e.message);return;}if(state.selected!==code)return;const q=view(code,'T30').bars;await changeTf('T30');setEngine('classic');if(q?.length&&q[0].t<to&&q.at(-1).t>=b.t)chart.focus(b.t,to);else notify(`${barTime(b.t)} 봉의 틱은 받을 수 있는 자료보다 앞섭니다. 최근 틱을 보여 줍니다.`);}
function customTf(text){const tf=IN.parseTf(text);if(!tf){notify('1~390 사이 분 단위 숫자를 입력하세요');return;}if(IN.isMinute(tf)&&!TF_LIST.includes(tf))tfPrefs.mine=[tf,...tfPrefs.mine.filter(x=>x!==tf)].slice(0,4);changeTf(tf);}
function setEngine(e){state.engine=tv?e:'classic';try{localStorage.setItem(CHART_KEY,state.engine);}catch(_){}renderChart();}
function chartOpts(){return {cases:staff.cases().filter(x=>x.code===state.selected),prev:state.data[state.selected]?.bars.at(-2)?.c,tf:state.tf,code:state.selected,key:`${state.selected}:${state.tf}`,settings:state.settings,annotations:state.tf==='D'?state.notes.filter(n=>n.code===state.selected):[]};}
function renderPrice(){const d=state.data[state.selected],b=d?.bars.at(-1),p=d?.bars.at(-2);$('stockPrice').textContent=money(b?.c);$('stockChange').textContent=b&&p?`${pct((b.c/p.c-1)*100)} · ${b.c>=p.c?'▲':'▼'}${money(Math.abs(b.c-p.c))}`:'시세를 연결하거나 저장 자료를 불러오세요';$('stockChange').className=b&&p&&b.c>=p.c?'up':'down';$('stockPrice').className=$('stockChange').className;}
function renderChart(){const d=state.data[state.selected],v=view(),bars=v.bars||[],tvOn=state.engine==='tv',o=chartOpts();$('stockName').textContent=name(state.selected);$('stockCode').textContent=`${state.selected||'KRX'}${state.mode==='demo'?' · 가상 시세':''}`;
 renderPrice();$('chartEmpty').hidden=!!d?.bars.length;$('chart').hidden=tvOn;$('tvChart').hidden=!tvOn||!bars.length;$('tvTools').hidden=!tvOn;if(tvOn)$('chartTooltip').hidden=true;
 if(tvOn){if(bars.length)tv.setData(bars,v.analysis,o);}else chart.setData(bars,v.analysis,o);
 $('tvBtn').classList.toggle('active',tvOn);$('classicBtn').classList.toggle('active',!tvOn);$('chartHint').textContent='';$('zonesToggle').closest('label')?.toggleAttribute('hidden',tvOn||state.tf!=='D');
 renderTf();renderInd();renderFlow();renderDecision();updateTrade();$('coreLabel').hidden=tvOn;$('coreToggle').checked=!!cfg.style.core;$('chartPanel').classList.toggle('core-on',!tvOn&&!!cfg.style.core);verdict.paint(state.selected,state.tf);works?.coach(state.selected,state.tf,true);}
$('coreToggle').addEventListener('change',e=>{cfg.style.core=e.target.checked;applyCfg();renderChart();});
// ── 보조지표 — 차트 위 목록에서 켜고 끄고, 눌러서 기간·색을 바꾸고, 새로 추가 (두 차트 공용)
function applyCfg(){IN.save(localStorage,cfg);chart.setConfig(cfg);tv?.setConfig(cfg);renderInd();}
function renderInd(){$('indBar').innerHTML=cfg.ind.map(x=>`<span class="ind-chip${x.on?'':' off'}"><button data-ind-on="${x.id}" title="${x.on?'숨기기':'보이기'}"><i style="background:${x.c[0]||'#8c8c8c'}"></i></button><button data-ind-edit="${x.id}" title="기간·색 바꾸기">${esc(IN.label(x))}</button><button data-ind-del="${x.id}" aria-label="${esc(IN.label(x))} 지우기">×</button></span>`).join('')+'<button class="ind-add" data-ind-menu="1">＋ 지표</button><button class="ind-add" data-ind-style="1">차트 모양</button>';}
let indId=null;
function indPanel(title,body){$('indPanel').innerHTML=`<div class="ind-head"><b>${title}</b><button type="button" class="icon-button" data-ind-close="1" aria-label="닫기">×</button></div>${body}`;$('indPanel').hidden=false;}
const colorField=(name,label,v)=>`<label>${esc(label)}<input type="color" name="${name}" value="${v}"></label>`;
function indOpen(id){const x=cfg.ind.find(q=>q.id===id);if(!x)return;indId=id;const d=IN.DEFS[x.k];
 indPanel(esc(d.name),`<div class="ind-form">${d.p.map(([l,,lo,hi],i)=>`<label>${esc(l)}<input type="number" name="p${i}" value="${x.p[i]}" min="${lo}" max="${hi}" step="${/폭|배수/.test(l)?.1:1}"></label>`).join('')}${d.c.map(([l],i)=>colorField('c'+i,l,x.c[i])).join('')}<label>굵기<select name="w">${[1,2,3,4].map(w=>`<option${w===x.w?' selected':''}>${w}</option>`).join('')}</select></label></div>`);}
function indMenu(){indId=null;indPanel('지표 추가',`<div class="ind-list">${Object.entries(IN.DEFS).map(([k,d])=>`<button data-ind-new="${k}">${esc(d.name)}<small>${{price:'가격 위',volume:'아래 칸',sub:'아래 칸'}[d.pane]}</small></button>`).join('')}</div>`);}
function indStyle(){indId='style';const t=cfg.style,ck=(n,l)=>`<label class="row"><input type="checkbox" name="${n}"${t[n]?' checked':''}>${l}</label>`,lines=tv&&state.selected?(tv.code=state.selected,tv.drawingList()):[];
 indPanel('차트 모양',`<div class="ind-form">${colorField('up','오른 봉',t.up)}${colorField('down','내린 봉',t.down)}${ck('grid','격자')}${ck('log','로그 눈금')}${ck('marks','신호·지지선 표시')}${ck('core','분석 차트 한눈에 보기')}${ck('power','분석 차트 힘 봉')}</div>${lines.length?`<div class="ind-lines">${lines.map(l=>`<span>${esc(l.text)}<button data-line-del="${l.k}|${l.i}" aria-label="선 지우기">×</button></span>`).join('')}</div>`:''}<button class="button full" data-ind-reset="1">지표·모양 처음으로</button>`);}
$('indPanel').addEventListener('input',e=>{const t=e.target;clearTimeout(indPanel.t);indPanel.t=setTimeout(()=>{
 if(indId==='style'){cfg.style[t.name]=t.type==='checkbox'?t.checked:t.value;applyCfg();return;}
 const i=cfg.ind.findIndex(x=>x.id===indId);if(i<0)return;const f=n=>$('indPanel').querySelector(`[name="${n}"]`),x=cfg.ind[i],d=IN.DEFS[x.k];
 const p=d.p.map((_,k)=>f('p'+k).value===''?x.p[k]:+f('p'+k).value);cfg.ind[i]=IN.make(x.k,{...x,p,c:d.c.map((_,k)=>f('c'+k).value),w:+f('w').value,on:true});applyCfg();},200);});
function indAction(b){const q=b.dataset,at=id=>cfg.ind.findIndex(x=>x.id===id);
 if(q.indOn){const x=cfg.ind[at(q.indOn)];x.on=!x.on;applyCfg();}
 else if(q.indEdit)indOpen(q.indEdit);
 else if(q.indDel){cfg.ind.splice(at(q.indDel),1);if(indId===q.indDel)$('indPanel').hidden=true;applyCfg();}
 else if(q.indNew){if(cfg.ind.length>=IN.MAX){notify(`지표는 ${IN.MAX}개까지 넣을 수 있습니다`);return true;}const x=IN.make(q.indNew);cfg.ind.push(x);applyCfg();indOpen(x.id);}
 else if(q.indMenu)indMenu();else if(q.indStyle)indStyle();else if(q.indClose)$('indPanel').hidden=true;
 else if(q.indReset){cfg=IN.defaults();applyCfg();indStyle();}
 else if(q.lineDel){const [k,i]=q.lineDel.split('|');tv.removeDrawing(k,+i);indStyle();}
 else return false;return true;}
function renderFlow(){if(!$('flowStrip'))return;const d=state.data[state.selected];if(!d){$('flowStrip').innerHTML='<div class="empty-note">시세를 불러오면 구간별 해석이 표시됩니다.</div>';return;}const segs=E.segments(d.analysis).filter(s=>s.end-s.start>=2&&s.phase!=='DATA').slice(-5);$('flowStrip').innerHTML=segs.map(s=>{const def=E.PHASES[s.phase];return `<button class="flow-card" style="--phase:${def.color}" data-focus="${d.bars[s.start].t}|${d.bars[s.end].t}"><strong>${def.name}</strong><small>${date(d.bars[s.start].t)} — ${date(d.bars[s.end].t)}</small><p>${def.action}</p></button>`;}).join('');}
function renderDecision(){const v=activeAnalysis();if(!v){$('analysisDate').textContent='시세 대기';$('decisionBody').innerHTML='<div class="state-card"><div class="eyebrow">시세 대기</div><h2>종목을 고르면 판단이 나옵니다</h2><p>이전 상승 시도, 가격 유지, 거래량 흐름을 함께 확인합니다. 시세가 없으면 판단을 표시하지 않습니다.</p></div><section class="decision-section"><h3>분석 순서</h3><ul class="evidence"><li>앞선 고점 뒤 가격은 유지됐는가</li><li>작은 봉이 지지를 만드는가, 힘없이 흘러내리는가</li><li>5일선 이탈 뒤 회복 근거가 생기는가</li><li>구조가 깨지면 얼마를 잃을 수 있는가</li></ul></section>';return;}
 const {a,b,i,d}=v,def=E.PHASES[a.phase],historical=state.index!=null&&i<d.bars.length-1,k=now(),provisional=b.t===k.day&&k.min<930;
 $('analysisDate').textContent=date(b.t);let pos=holdPos(state.selected),management=pos?E.manage(pos,d.bars,i,null,state.settings):null;if(management?.phase==='DATA')management=null;
 const cut=a.buy?.stop||a.support,sizing=cut?E.sizeOrder({equity:equity(),cash:brokerCash(),price:b.c,stop:cut,positions:heldPositions(),settings:state.settings}):null;
 const distanceRisk=(management?.stop||a.support)?(b.c-(management?.stop||a.support))/b.c*100:null;
 renderPrice();
 const peers=E.similarity(a.context,state.notes.filter(n=>n.code!==state.selected||n.from!==b.t));
 $('decisionBody').innerHTML=`${historical?'<div class="historical-banner">과거 봉 보기 · 주문 기준 아님</div>':''}${provisional?'<div class="historical-banner">오늘 봉 진행 중 · 잠정 판단</div>':''}
 <div class="state-card" style="background:${def.color}0c;border-color:${def.color}30"><div class="eyebrow" style="color:${def.color}">흐름 판단</div><h2>${def.name}</h2><p>${esc(management?.reason||a.action)}</p></div>
 ${ruleSection(d,i,historical)}${signalSection(d,i)}<section class="decision-section"><h3>지금 흐름</h3><ul class="evidence">${a.reasons.slice(0,5).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></section>
 <section class="decision-section"><h3>5일선 이탈 점검</h3><p class="small-note">${esc(a.ma5Meaning||'자료 확인 중')}</p><div class="metric-row"><span>5일선 거리</span><strong>${pct(a.ma5Distance)}</strong></div><p class="fineprint">매수 제외선이나 단독 손절선이 아닙니다. 작은 봉·저점 회복·매도 거래량을 함께 봅니다.</p></section>
 <section class="decision-section"><h3>판단이 달라지는 가격</h3><div class="metric-row"><span>이전 저항</span><strong>${money(a.resistance)}원</strong></div><div class="metric-row"><span>구조 지지</span><strong>${money(management?.stop||a.support)}원</strong></div><div class="metric-row"><span>현재가 → 지지 하락폭</span><strong>${pct(distanceRisk)}</strong></div><div class="metric-row"><span>손절 거리 지수</span><strong>${distanceRisk==null?'—':Math.max(0,Math.min(100,Math.round(distanceRisk*10)))+' / 100'}</strong></div><div class="risk-track"><i style="width:${Math.max(0,Math.min(100,(distanceRisk||0)*10))}%"></i></div><p class="fineprint">지수 = 지지까지 하락폭(%) × 10, 최대 100. 낮을수록 거리가 짧다는 뜻이며 승률이 아닙니다. 거리가 넓으면 수량을 줄입니다. 지지 가격은 손실 보장선이 아니며 갭·체결 지연으로 초과할 수 있습니다.</p></section>
 <section class="decision-section"><h3>다음 행동</h3><p class="small-note">${esc(management?.reason||a.action)}</p>${!historical?`<div class="metric-row"><span>계획 수량</span><strong>${money(sizing?.qty||0)}주</strong></div><div class="metric-row"><span>비용 포함 계획 손실</span><strong>${money(sizing?.risk||0)}원</strong></div><button class="button full" id="inspectMinutes">5분봉 흐름 확인</button><p class="small-note" style="margin-top:9px">${esc(minuteEvidence(state.selected,price(state.selected)).reason)}</p><button class="button full" style="margin-top:12px" id="prepareBroker">${holding(state.selected)?'매도 주문창으로':'매수 주문창으로'}</button><button class="button primary full" style="margin-top:8px" id="createAgenda">${pos?'보유 대응 점검':'전략 점검 · 안건 만들기'}</button>${account().balance?'':'<p class="fineprint" style="margin-top:8px">계획 수량은 실계좌 잔고를 조회한 뒤 계산됩니다.</p>'}`:'<p class="fineprint">실행 판단은 최신 화면으로 돌아가 확인하세요.</p>'}</section>
 ${peers.length?`<section class="decision-section"><h3>내가 남긴 유사 흐름</h3>${peers.map(n=>`<p class="small-note">${roles[n.role]||'참고'} · ${esc(name(n.code))}<br>${esc(n.note)}</p>`).join('')}<p class="fineprint">선호·회피 기록과의 형태 비교입니다. 승률이나 자동 매수 정답이 아닙니다.</p></section>`:''}`;
}
async function select(code,focus,keep=true){if(!/^[0-9A-Z]{6}$/.test(code))return;const revision=++selectionRevision;state.selected=code;state.index=null;if(focus)state.tf='D';else if(tfPins[code]&&tfPins[code]!==state.tf){const tf=tfPins[code];state.tf=tf;renderTf();if(isIntra(tf))setTimeout(()=>{if(state.selected===code&&state.tf===tf)changeTf(tf,true);},0);}if(keep&&!state.watch.includes(code))state.watch.push(code);save();renderWatch();renderScan();renderChart();desk.select();try{await loadCode(code);if(revision!==selectionRevision)return;refreshBars(code);renderWatch();renderChart();if(focus)chart.focus(focus.from,focus.to);else if(IN.isMinute(state.tf))await changeTf(state.tf);}catch(e){notify(e.message);}}
// 부서 안의 화면. 메뉴를 누르면 그 부서에서 마지막에 보던 화면
const TABS={lab:[['lab','검증 · KPI'],['closing','결산 · 기록']],research:[['mood','시장 분위기'],['research','기업 · 뉴스']],screener:[['screener','종목 찾기'],['workspace','차트']],portfolio:[['portfolio','보유 · 전략'],['terminal','주문 · 잔고'],['clients','계좌 관리']]},tabsOf=w=>Object.entries(TABS).find(([,l])=>l.some(x=>x[0]===w))||['',[]],lastTab={};
$('fundTabs').innerHTML=Object.values(TABS).flat().map(([k,n])=>`<button type="button" role="tab" data-fund="${k}"><span>${n}</span></button>`).join('');
$('fundTabs').addEventListener('click',e=>{const k=e.target.closest('[data-fund]')?.dataset.fund;if(k)page(k);});
function page(which){const [home,tabs]=tabsOf(which);if(home)lastTab[home]=which;state.page=which;try{sessionStorage.setItem('partisan.page',which);}catch(_){}if(which!=='workspace'&&voice.on)voice.stop();if(which==='boss'||which==='workspace')boss?.dock(which==='boss');if(which!=='staff')staff.quiet();for(const k of ['boss','screener','workspace','terminal','portfolio','clients','staff','lab','closing','mood','research','risk','it'])$(k+'Page').hidden=k!==which;document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===which||b.classList.contains('nav')&&b.dataset.page===home));if(which==='risk')past?.paint();if(which==='screener'){renderScreener();renderOthers();}if(which==='terminal'){terminal.refresh();terminal.book();desk.loadPnl();}if(which==='portfolio'){renderPortfolio();study?.show();}$('fundTabs').hidden=!home;for(const b of $('fundTabs').children){b.hidden=!tabs.some(x=>x[0]===b.dataset.fund);b.classList.toggle('active',b.dataset.fund===which);b.setAttribute('aria-selected',b.dataset.fund===which);}if(which==='clients'){const paint=()=>{clients?.paint();accounts?.paint();};paint();terminal.refresh().then(paint);desk.loadPnl();}if(which==='mood')market?.load();if(['mood','closing'].includes(which))works?.paint();if(which==='staff')staff.show();if(which==='it'){backup();trial?.show();checkup?.paint();}if(which==='lab'){shadow.paint();renderLab();pay?.paint($('payBody'));}if(which==='workspace'||which==='boss'){chart.schedule();if(which==='boss')market?.load();boss?.paint();if(which==='boss')hall?.paint();}depts?.show(which);feed.subscribe();}
function getFreshQuote(code){const d=state.data[code],q=d?.quote,k=now();const t=String(q?.time||'').padStart(6,'0'),min=+t.slice(0,2)*60+(+t.slice(2,4));
 if(!state.connection.ok||!q||q.date!==k.day||Date.now()-d.received>90000||Math.abs(k.min-min)>2||k.min<540||k.min>=930||!(q.price>0))return null;return q;}
async function inspect(code){await loadCode(code,true);await loadMinutes(code);renderWatch();if(code===state.selected)renderChart();return minuteEvidence(code,price(code));}
function addAgenda(code,side,reason,details){if(state.agendas.some(a=>a.code===code&&a.side===side&&(a.status==='pending'||a.status==='deferred'&&a.day===now().day)))return;const a={id:crypto.randomUUID(),code,side,reason,details,day:now().day,status:'pending',at:now().text};state.agendas.unshift(a);state.agendas=state.agendas.slice(0,100);log('안건',code,reason);}
async function evaluateCode(code,refresh=true){if(refresh)await loadCode(code,true);const d=state.data[code],latest=d?.bars.length-1;if(!d?.bars.length)return;
 const q=holdPos(code)??(holding(code)?{none:true}:null),k=now(),quote=getFreshQuote(code),closed=currentAnalysis(code);if(!closed)return;
 if(q?.none){if(['FAIL','WEAK'].includes(closed.a.phase))addAgenda(code,'SELL',closed.a.action,{price:quote?.price||closed.b.c,qty:holding(code).qty,closedT:closed.b.t});return;}
 if(q){const result=E.manage(q,d.bars,closed.i,null,state.settings);const hard=quote&&quote.price<q.stop;
  if(hard||result.exit)addAgenda(code,'SELL',hard?'현재가가 구조 지지 아래 — 체결 전 최신 시세 재확인':result.reason,{stop:q.stop,price:quote?.price||closed.b.c,qty:q.qty,closedT:closed.b.t});
  else if(d.bars[latest].c<d.bars[latest].ma5&&state.connection.ok){await loadMinutes(code);const m=minuteEvidence(code,quote?.price||closed.b.c);const r=E.manage(q,d.bars,latest,m,{...state.settings,live:d.bars[latest].t===k.day&&k.min<930});if(r.exit)addAgenda(code,'SELL',r.reason,{stop:q.stop,price:quote?.price||closed.b.c,qty:q.qty,closedT:closed.b.t});}
  state.track[code]={...state.track[code],stop:result.position.stop};save();return;
 }
 // Latest session or current provisional daily setup; provisional entries always require fresh minutes.
 const candidate=entryCandidate(code);if(!candidate?.a.signal)return;if(!quote)return;
 const gapDays=(Date.parse(k.day.slice(0,4)+'-'+k.day.slice(4,6)+'-'+k.day.slice(6,8))-Date.parse(candidate.b.t.slice(0,4)+'-'+candidate.b.t.slice(4,6)+'-'+candidate.b.t.slice(6,8)))/86400000;if(gapDays>7)return;
 if(state.settings.minuteRequired||candidate.provisional)await loadMinutes(code);const m=minuteEvidence(code,quote.price);if((state.settings.minuteRequired||candidate.provisional)&&!m.buy)return;
 if(!account().balance)return;const sized=E.sizeOrder({equity:equity(),cash:brokerCash(),price:quote.price,stop:candidate.a.buy.stop,positions:heldPositions(),settings:state.settings});if(!sized.qty)return;
 addAgenda(code,'BUY',`매매 기준에 맞음 · ${S.KIND[candidate.a.buy.kind]}${candidate.provisional?' · 장중이라 종가에 바뀔 수 있음':''}`,{...sized,signalT:candidate.b.t,reasons:[...(R.check(candidate.d.bars,candidate.i,state.settings.rule)?.conds||[]).filter(c=>c.ok).map(c=>`${c.label} (${c.value})`),...E.similarity(candidate.a.context,state.notes).filter(n=>n.distance<.35).map(n=>`내 기록의 유사 흐름 (${roles[n.role]||'참고'}): ${n.note}`)],minute:m.reason});
}
async function evaluateAll(){if(monitorBusy||state.scan)return;if(!state.connection.ok){notify('최신 시세 연결이 필요합니다. 과거 시세로 판단하지 않습니다.');return;}monitorBusy=true;const failed=[];try{if(!terminal.isBusy())await terminal.refresh();for(const code of [...new Set([...holdings().map(q=>q.code),...state.watch])])try{await evaluateCode(code);}catch(_){failed.push(name(code));}renderPortfolio();renderWatch();renderDecision();notify(failed.length?`대응 점검 · 시세를 받지 못해 점검하지 못한 종목 ${failed.length}개: ${failed.slice(0,3).join(', ')}`:'대응 점검 완료 · 안건은 전략 · 보유에서 주문창으로 넘기세요.');}catch(e){notify(e.message);}finally{monitorBusy=false;}}
// 보유 종목 수익을 한눈에: 합계와 종목마다 막대. 길이는 수익금 크기
function renderHoldBoard(bal,held){const el=$('holdBoard'),cost=held.reduce((s,q)=>s+(+q.cost||0),0),pnl=held.reduce((s,q)=>s+(+q.pnl||0),0);el.hidden=!bal||!held.length;if(el.hidden)return;const top=Math.max(...held.map(q=>Math.abs(+q.pnl||0)),1),win=held.filter(q=>q.pnl>0).length;
 el.innerHTML=`<div class="hold-sum"><div><span>보유 수익률</span><strong class="${pnl>=0?'up':'down'}">${cost?pct(pnl/cost*100):'—'}</strong></div><div><span>보유 손익</span><strong class="${pnl>=0?'up':'down'}">${pnl>0?'+':''}${money(pnl)}원</strong></div><div><span>수익 난 종목</span><strong>${win} / ${held.length}</strong></div></div><div class="hold-bars">${[...held].sort((a,b)=>b.pnl-a.pnl).map(q=>`<button type="button" data-open="${esc(q.code)}"><b>${esc(q.name||name(q.code))}</b><i><em class="${q.pnl>=0?'up':'down'}" style="width:${Math.max(1,Math.abs(+q.pnl||0)/top*100)}%"></em></i><strong class="${q.pnl>=0?'up':'down'}">${Number.isFinite(+q.rate)?pct(+q.rate):'—'}</strong><small>${q.pnl>0?'+':''}${money(q.pnl)}원</small></button>`).join('')}</div>`;}
function riskOf(q,stop){const eq=equity(),dues=(q.lots||[]).filter(l=>l.credit&&l.due).map(l=>String(l.due).replace(/\D/g,'')).filter(d=>d.length===8).map(d=>Math.round((Date.UTC(+d.slice(0,4),+d.slice(4,6)-1,+d.slice(6))-Date.UTC(+now().day.slice(0,4),+now().day.slice(4,6)-1,+now().day.slice(6)))/864e5)),px=price(q.code);return PK.riskLine({price:px,qty:+q.qty||0,creditQty:q.creditQty||0,due:dues.length?Math.min(...dues):null,share:eq>0?(+q.eval||q.qty*px)/eq*100:0},stop);}
function renderPortfolio(){const acc=account(),bal=acc.balance,held=holdings(),pos=heldPositions(),risk=pos.reduce((s,q)=>s+(q.stop>0?Math.max(0,(price(q.code)-q.stop)*q.qty):0),0),pending=state.agendas.filter(a=>a.status==='pending');$('agendaCount').textContent=pending.length;renderHoldBoard(bal,held);
 $('portfolioStats').innerHTML=[['총 평가금액',bal?money(equity())+'원':'—'],['주문 가능 현금',bal?money(brokerCash())+'원':'—'],['보유 종목',bal?held.length+' / '+state.settings.maxPositions:'—'],['구조 지지까지 손실',bal?money(risk)+'원':'—']].map(([label,value])=>`<div class="stat"><span>${label}</span><strong>${value}</strong></div>`).join('');
 $('agendaList').innerHTML=pending.map(a=>`<article class="record"><div class="record-head"><strong>${esc(name(a.code))}</strong><span class="badge">${a.side==='BUY'?'매수 검토':'매도 검토'}</span></div><p>${esc(a.reason)}</p><small>${esc(a.at)} · 제안 ${money(a.details?.qty)}주 · 기준가 ${money(a.details?.price)}원</small><div class="record-actions"><button class="button" data-reject="${a.id}">보류</button><button class="button primary" data-approve="${a.id}">주문창에서 확인</button></div></article>`).join('')||'<div class="empty-note">지금 처리할 안건이 없습니다.<br>조건이 부족하면 기다리는 것도 대응입니다.</div>';
 $('positionsList').innerHTML=!bal?`<div class="empty-note">${acc.status?.available?'잔고를 불러오는 중입니다.':'실계좌가 연결되지 않았습니다.<br>윈도우에서 윈도우_실계좌_연결.bat 을 한 번 실행하세요.'}</div>`:held.map(q=>{const t=holdPos(q.code),c=currentAnalysis(q.code),m=t&&c?E.manage(t,c.d.bars,c.i,null,state.settings):null,reason=m&&m.phase!=='DATA'?m.reason:c?c.a.action:'차트를 열면 시세를 불러옵니다',rk=riskOf(q,t?.stop||0);return `<article class="record"><div class="record-head"><button class="text-button" data-open="${esc(q.code)}">${esc(q.name||name(q.code))}</button><strong class="${q.pnl>=0?'up':'down'}">${money(q.pnl)}원 · ${Number.isFinite(+q.rate)?(+q.rate).toFixed(2)+'%':'—'}</strong></div><p>${money(q.qty)}주${q.creditQty?` (신용 ${money(q.creditQty)}주)`:''} · 평균 ${money(q.avg)}원 · 현재 ${money(q.price)}원${t?.stop?` · 구조 지지 ${money(t.stop)}원`:''}</p><p>${esc(reason)}</p><p class="risk-line ${rk.bad?'bad':''}"><b>리스크관리부</b> ${esc(rk.text)}</p><div class="record-actions"><button class="button" data-open="${esc(q.code)}">차트</button><button class="button sell" data-sell-code="${esc(q.code)}">매도 주문창</button></div></article>`;}).join('')||'<div class="empty-note">보유 종목이 없습니다.</div>';
 $('tradeLog').innerHTML=state.log.length?`<div class="table-scroll"><table><thead><tr><th>시각</th><th>종목</th><th>기록</th><th>이유</th></tr></thead><tbody>${state.log.slice(0,30).map(x=>`<tr><td>${esc(x.at)}</td><td>${esc(name(x.code))}</td><td>${esc(x.kind)}</td><td>${esc(x.reason)}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty-note">판단과 주문창 이동이 이곳에 기록됩니다.</div>';
}
// 안건 → 주문창. 실제 주문은 주문창의 확인·지연·최신 시세·한도 검사를 거쳐서만 나감
function toTicket(id){const a=state.agendas.find(x=>x.id===id&&x.status==='pending');if(!a)return;if(a.day!==now().day){a.status='expired';save();renderPortfolio();notify('이전 날짜의 안건입니다. 다시 점검하세요.');return;}
 const qty=a.side==='SELL'?'':(a.details?.qty||'');terminal.prepare(a.code,price(a.code)||a.details?.price,a.side,qty);a.status='sent';log('주문창 이동',a.code,a.reason,{side:a.side,qty});renderPortfolio();page('terminal');notify('주문 내용을 확인하고 직접 검토 버튼을 누르세요.');}
function ticket(side,code=state.selected){if(!code){notify('종목을 먼저 선택하세요');return;}const held=holding(code);if(side==='SELL'&&account().balance&&!held)notify('보유하지 않은 종목입니다.');terminal.prepare(code,price(code),side,'');page('terminal');}
function openAnnotation(a,b){if(state.tf!=='D'){notify('일봉 구간에서 흐름을 기록하세요. 분봉은 실행 확인용으로 분리합니다.');return;}const d=state.data[state.selected];if(!d?.bars[a]||!d.bars[b])return;rangeDraft={code:state.selected,from:d.bars[a].t,to:d.bars[b].t,features:{...(d.analysis[a]?.context||{})},engine:E.VERSION};$('annotationRange').textContent=`${name(state.selected)} · ${date(rangeDraft.from)} — ${date(rangeDraft.to)} · 대략적인 흐름 기록`;$('annotationNote').value='';$('annotationRole').value='reference';$('annotationDialog').showModal();}
function renderLab(){renderSigReport();staff.lab();
 $('annotationsList').innerHTML=state.notes.length?state.notes.map(n=>`<article class="record"><div class="record-head"><button class="text-button" data-note-open="${esc(n.id)}">${esc(name(n.code))}</button><span class="badge">${roles[n.role]||'참고'}</span></div><small>${date(n.from)} — ${date(n.to)}</small><p>${esc(n.note)}</p><div class="record-actions"><button class="text-button" data-note-delete="${esc(n.id)}">기록 삭제</button></div></article>`).join(''):'<div class="empty-note">일봉에서 Shift+드래그로 구간을 표시하세요.<br>진입·보유·대기·회피·청산을 따로 기록할 수 있습니다.</div>';
 if(btResult){const s=btResult.stats;$('backtestResult').innerHTML=`<div class="stats-grid" style="grid-template-columns:1fr 1fr"><div class="stat"><span>총 수익률</span><strong class="${s.ret>=0?'up':'down'}">${pct(s.ret)}</strong></div><div class="stat"><span>최대낙폭</span><strong>${pct(-s.mdd)}</strong></div><div class="stat"><span>완료 거래</span><strong>${s.trades}건</strong></div><div class="stat"><span>승률</span><strong>${pct(s.win)}</strong></div></div><p class="small-note">미청산 ${btResult.open.length}종목 · 평가자산 ${money(s.equity)}원</p><p class="small-note">${date(btResult.until)} 전까지만 계산했습니다. 그 뒤는 전략 연구의 마지막 확인에 쓰려고 비워 둔 기간입니다.</p><p class="fineprint">${btResult.limitations.map(esc).join('<br>')}<br>거래가 적거나 없다는 이유로 규칙을 자동 완화하지 않습니다. 여섯 참고 사례로 만든 가설은 독립 검증이 아닙니다.</p>`;}
}
function settingsDialog(){const fields=[['riskPct','종목 계획 손실 (%)',.1,5,.1],['totalRiskPct','전체 계획 손실 (%)',.1,20,.1],['maxPositionPct','종목 최대 비중 (%)',1,50,1],['maxPositions','최대 보유 종목',1,20,1],['minValue','평균 거래대금 (억원)',0,10000,1],['feePct','편도 수수료 (%)',0,1,.001],['taxPct','매도 세금 (%)',0,1,.01],['slipPct','편도 체결 손실 (%)',0,2,.01],['confirmation','회복 실패 확인 봉',2,5,1]];
 $('settingsFields').innerHTML=fields.map(([key,label,min,max,step])=>`<label>${label}<input name="${key}" type="number" value="${state.settings[key]}" min="${min}" max="${max}" step="${step}" required></label>`).join('');$('minuteRequired').checked=state.settings.minuteRequired;$('settingsDialog').showModal();}
async function refreshWatch(){if(!state.connection.ok){notify('먼저 시세를 연결하세요. 저장 자료 분석은 계속 사용할 수 있습니다.');return;}if(state.scan)return;state.scan=true;const revision=++scanRevision,failed=[];$('stopScanBtn').hidden=false;try{for(let i=0;i<state.watch.length&&revision===scanRevision;i++){$('scanProgress').textContent=`관심 종목 갱신 ${i+1}/${state.watch.length}`;try{await loadCode(state.watch[i],true);}catch(e){failed.push(name(state.watch[i]));if(failed.length>4&&failed.length===i+1)throw e;}renderWatch();}renderChart();renderLab();if(failed.length)notify(`시세를 받지 못한 종목 ${failed.length}개 · ${failed.slice(0,3).join(', ')}`);}catch(e){notify(e.message);}finally{state.scan=false;$('stopScanBtn').hidden=true;$('scanProgress').textContent='';}}
function setMaster(r){const input=Array.isArray(r.items)?r.items:[];const mapped=input.map(x=>Array.isArray(x)?{code:String(x[0]),name:String(x[1]),market:String(x[2]||'')}:x).filter(x=>/^[0-9A-Z]{6}$/.test(x.code)&&typeof x.name==='string');state.master=[...new Map(mapped.map(x=>[x.code,x])).values()];}
async function runResearch(series,type){
 const until=type==='signals'?undefined:study.sealed(series);
 if(location.protocol==='file:')return type==='signals'?SG.report(series.map(x=>({code:x.code,bars:E.indicators(x.bars)})),state.settings):E.backtest(series,state.settings,until);
 return new Promise((resolve,reject)=>{const worker=new Worker('app/worker.js'),timer=setTimeout(()=>{worker.terminate();reject(Error('검증 시간이 길어 중단했습니다. 종목을 나눠서 검증하세요'));},120000);
 worker.onmessage=e=>{clearTimeout(timer);worker.terminate();e.data.ok?resolve(e.data.result):reject(Error(e.data.error));};
 worker.onerror=()=>{clearTimeout(timer);worker.terminate();reject(Error('검증 작업을 시작하지 못했습니다. 실행 파일로 화면을 열어 주세요'));};
 worker.postMessage({series,settings:state.settings,type,until});});
}
function download(filename,data){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
function sanitizeNote(n){const code=String(n.code||''),from=String(n.from||n.a||''),to=String(n.to||n.b||'');if(!/^[0-9A-Z]{6}$/.test(code)||!/^\d{8}$/.test(from)||!/^\d{8}$/.test(to)||from>to)return null;const features={};for(const k of ['quality','holdRatio','retention','baseRange','percentile'])if(Number.isFinite(n.features?.[k]))features[k]=n.features[k];return {id:crypto.randomUUID(),code,from,to,role:Object.hasOwn(roles,n.role)?n.role:'reference',note:String(n.note||n.memo||'이전 구간 기록 — 의미를 다시 확인하세요').slice(0,1500),features,engine:String(n.engine||'legacy')};}
async function importFile(file){if(file.size>30*1024*1024)throw Error('가져오기 파일은 30MB 이하로 나눠 주세요');const d=JSON.parse(await file.text());let count=0,notes=0;
 if(d.code&&Array.isArray(d.bars)){if(!/^[0-9A-Z]{6}$/.test(d.code))throw Error('6자리 종목코드가 필요합니다');installData(d.code,d,'import');if(!state.watch.includes(d.code))state.watch.push(d.code);count++;await cache(d.code,d,state.mode);}
 if(d.series&&typeof d.series==='object'){for(const [code,value]of Object.entries(d.series).slice(0,100)){if(!/^[0-9A-Z]{6}$/.test(code))continue;const r=Array.isArray(value)?{bars:value,name:code}:value;if(!Array.isArray(r.bars))continue;installData(code,r,'import');if(!state.watch.includes(code))state.watch.push(code);await cache(code,r,state.mode);count++;}}
 const list=d.notes||d.data?.marks||d.marks;if(Array.isArray(list)){for(const item of list.slice(0,500)){const n=sanitizeNote(item);if(n&&!state.notes.some(x=>x.code===n.code&&x.from===n.from&&x.to===n.to&&x.note===n.note)){state.notes.unshift(n);notes++;}}state.notes=state.notes.slice(0,500);}
 if(!count&&!notes)throw Error('시세 또는 구간 기록을 찾지 못했습니다. 계좌 잔고는 가져오기로 덮어쓰지 않습니다');if(!state.selected&&state.watch.length)state.selected=state.watch[0];save();renderWatch();renderChart();renderLab();notify(`시세 ${count}종목 · 구간 ${notes}개 가져옴`);}
const REMEMBER_KEY='partisan.v2.bridge';function remembered(){try{const r=JSON.parse(localStorage.getItem(REMEMBER_KEY)||'null');return r&&r.url&&r.token?r:null;}catch(_){return null;}}
function autoConnect(){const r=remembered();if(!r)return;$('bridgeUrl').value=r.url;$('bridgeToken').value=r.token;$('rememberBridge').checked=true;const f=$('connectForm');const ev=new SubmitEvent('submit',{cancelable:true,submitter:f.querySelector('button[type=submit]')});ev.autoConnect=true;f.dispatchEvent(ev);}
// PC나 중계기가 늦게 켜져도 화면이 알아서 붙음 (토큰이 틀린 경우는 반복하지 않음)
let retryTimer=0;function reconnect(){clearTimeout(retryTimer);retryTimer=setTimeout(()=>{if(state.connection.ok)return;if($('connectDialog').open||$('connectForm').querySelector('button[type=submit]').disabled)return reconnect();autoConnect();},10000);}
function connectDialog(){$('connectionError').textContent='';$('bridgeUrl').value=state.connection.url;$('rememberBridge').checked=!!remembered()||!state.connection.ok;$('connectDialog').showModal();}
$('connectForm').addEventListener('submit',async e=>{e.preventDefault();const button=e.submitter;if(terminal.isBusy()){notify('주문 확인 작업이 끝난 뒤 연결을 변경하세요.');return;}button.disabled=true;try{scanRevision++;terminal.reset();desk.reset();staff.reset();link.lost=false;clearTimeout(retryTimer);const url=new URL($('bridgeUrl').value.trim());if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.search||url.hash)throw Error('올바른 중계기 주소를 입력하세요');state.connection.url=url.origin;state.connection.token=$('bridgeToken').value.trim();const health=await bridge('/health');state.connection.ai=!!health.ai;state.connection.gemini=!!health.gemini;const mode=health.demo?'demo':'real';state.connection.ok=true;try{if($('rememberBridge').checked)localStorage.setItem(REMEMBER_KEY,JSON.stringify({url:state.connection.url,token:state.connection.token}));else localStorage.removeItem(REMEMBER_KEY);}catch(_){}
 if(state.mode!==mode){save();state.mode=mode;state.data={};state.minutes={};state.extra={};state.notes=[];state.positions={};state.agendas=[];state.log=[];state.settings={...E.DEFAULTS};state.cash=E.DEFAULTS.capital;state.watch=[];state.selected=null;state.monitor=false;load();}
 $('bridgeToken').value='';$('connectDialog').close();$('connectionStatus').textContent=health.demo?'● 가상 시세 연결':'● 시세 연결됨';$('connectionStatus').className='connection live';try{setMaster(await bridge('/krx/master',{}));}catch(_){notify('종목 목록을 받지 못했습니다. 코드로 검색할 수 있습니다.');}checkRemote();loadScreener();scan.load();renderScreener();sync.reset();await sync.run();await terminal.refresh();feed.start();desk.select();await refreshWatch();if(IN.isMinute(state.tf))await changeTf(state.tf,true);renderPortfolio();notify(health.demo?'가상 시세 모드입니다. 실제 종목 성과로 해석하지 마세요.':'시세 연결 완료 · 조건검색을 실행하거나 주문 · 잔고에서 계좌를 확인하세요.');
 }catch(err){state.connection.ok=false;state.connection.token='';feed.stop();state.monitor=false;$('monitorBtn').textContent='자동 관찰 시작';$('connectionStatus').textContent='● 연결 안 됨';$('connectionStatus').className='connection';$('connectionError').textContent=err.message;if(e.autoConnect){const wait=err instanceof TypeError||/응답 지연/.test(err.message);$('connectionStatus').textContent=wait?'● PC 연결 대기 · 다시 시도 중':'● 자동 연결 실패 · 연결을 누르세요';if(wait)reconnect();}}finally{button.disabled=false;}});
$('signalForm').addEventListener('input',()=>{clearTimeout(sigPreview.t);sigPreview.t=setTimeout(sigPreview,250);});
$('signalForm').addEventListener('submit',e=>{e.preventDefault();if(!$('signalForm').reportValidity())return;state.settings.signal=SG.clean(sigFormValues());save();$('signalDialog').close();log('신호 조건 변경','',JSON.stringify(state.settings.signal));renderChart();renderSigReport();notify(sigFresh()?'신호 조건 저장':'신호 조건 저장 · 성적표 다시 계산 필요');});
$('settingsForm').addEventListener('submit',e=>{e.preventDefault();if(!$('settingsForm').reportValidity())return;for(const input of $('settingsFields').querySelectorAll('input'))state.settings[input.name]=Number(input.value);state.settings.minuteRequired=$('minuteRequired').checked;
 for(const d of Object.values(state.data))d.analysis=E.timeline(d.bars,state.settings);btResult=null;save();$('settingsDialog').close();renderWatch();renderChart();renderPortfolio();renderLab();});
// 차트 복기: 봉을 고르고 왜 사야 했는지, 왜 사지 말았어야 했는지 적음. 자료 계산은 중계기가 함
function caseMode(on){casePick=on;$('caseBtn').classList.toggle('primary',on);}
let caseCode='';
function openCase(day,code=state.selected,why=''){caseMode(false);caseCode=code;const bars=state.data[code]?.bars||[];day=bars.findLast(b=>b.t<=day)?.t||day;$('caseDay').min=barDate(bars[200]?.t);$('caseDay').max=barDate(bars.at(-1)?.t);$('caseDay').value=barDate(day);$('caseName').textContent=name(code);$('caseWhy').value=why.slice(0,600);$('caseError').textContent='';$('caseDialog').showModal();$('caseWhy').focus();}
const barDate=t=>t?`${t.slice(0,4)}-${t.slice(4,6)}-${t.slice(6,8)}`:'';
$('caseForm').addEventListener('submit',async e=>{e.preventDefault();const b=$('caseSave'),code=caseCode;b.disabled=true;$('caseError').textContent='';const ok=await staff.teach({op:'case',code,name:name(code),day:$('caseDay').value.replace(/-/g,''),kind:$('caseKind').value,why:$('caseWhy').value.trim()});b.disabled=false;if(ok){$('caseDialog').close();notify('복기에 적었습니다. 비서실장이 근거를 보태고, 직원들은 다음 회의부터 참고합니다');}else $('caseError').textContent=$('toast')?.textContent||'저장하지 못했습니다';});
$('annotationForm').addEventListener('submit',e=>{e.preventDefault();if(!rangeDraft)return;state.notes.unshift({...rangeDraft,id:crypto.randomUUID(),role:$('annotationRole').value,note:$('annotationNote').value.trim().slice(0,1500),at:now().text});state.notes=state.notes.slice(0,500);save();$('annotationDialog').close();chart.markMode=false;$('annotateBtn').classList.remove('primary');renderChart();renderLab();notify('구간 의미와 당시 특징을 저장했습니다. 매수·매도 정답으로 자동 적용하지 않습니다.');});
$('search').addEventListener('input',()=>{const q=$('search').value.trim().toLowerCase();$('searchResults').hidden=!q;if(!q)return;let hits=state.master.filter(x=>x.name.toLowerCase().includes(q)||x.code.includes(q)).slice(0,10);if(!hits.length&&q.length>1){const k=PartisanStaffTalk.sound(q);hits=state.master.filter(x=>PartisanStaffTalk.sound(x.name).includes(k)).slice(0,10);}if(/^[0-9A-Z]{6}$/i.test(q)&&!hits.some(x=>x.code===q.toUpperCase()))hits.unshift({code:q.toUpperCase(),name:'코드로 추가'});$('searchResults').innerHTML=hits.map(x=>`<button data-search-code="${x.code}">${esc(x.name)} <small>${x.code}</small></button>`).join('')||'<div class="empty-note">시세 연결 후 전체 종목명을 검색할 수 있습니다.</div>';});
$('search').addEventListener('keydown',e=>{if(e.key==='Enter')$('searchResults').querySelector('button')?.click();if(e.key==='Escape')$('searchResults').hidden=true;});
$('zonesToggle').addEventListener('change',()=>{chart.zones=$('zonesToggle').checked;chart.schedule();});
$('fileInput').addEventListener('change',async()=>{try{if($('fileInput').files[0])await importFile($('fileInput').files[0]);}catch(e){notify(e.message);}finally{$('fileInput').value='';}});
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;try{
 if(indAction(b))return;if(b.dataset.tf){changeTf(b.dataset.tf);return;}if(b.dataset.side2){sideTab(b.dataset.side2);return;}if(b.dataset.askUndo){await askUndoRun();return;}if(b.dataset.askq){askSend(b.dataset.askq);return;}
 if(b.dataset.lens){aiLens=b.dataset.lens;aiShow();aiRun(false);return;}
 if(b.dataset.ruleTicket){ruleTicket();return;}
 if(b.dataset.sigParams){sigParamsDialog();return;}
 if(b.hasAttribute('data-close')){b.closest('dialog').close();return;}
 if(b.dataset.screenOpen){page('workspace');await select(b.dataset.screenOpen);return;}
 if(b.dataset.screenWatch){const code=b.dataset.screenWatch;if(!state.watch.includes(code)){state.watch.push(code);loadCode(code).then(renderWatch).catch(()=>{});}save();renderWatch();renderScan();renderScreener();renderOthers();market?.paint();return;}
 if(b.dataset.screenView){screenView=b.dataset.screenView;saveUi();screen.page=0;renderScreener();return;}
 if(b.dataset.liveTab){scanTab=b.dataset.liveTab;saveUi();renderScan();return;}
 if(b.dataset.scanCode){await select(b.dataset.scanCode,null,false);return;}
 if(b.id==='brandBtn'){const t=Date.now();brand.n=t-brand.at<900?brand.n+1:1;brand.at=t;if(state.page!=='staff')page('staff');depts?.inside();if(brand.n===5){brand.n=0;texts.edit();}return;}
 if(b.dataset.page){page(b.classList.contains('nav')&&(lastTab[b.dataset.page]||TABS[b.dataset.page]?.[0][0])||b.dataset.page);return;}
 if(b.dataset.filter){state.filter=b.dataset.filter;document.querySelectorAll('[data-filter]').forEach(x=>x.classList.toggle('active',x===b));renderWatch();return;}
 if(b.dataset.searchCode){$('searchResults').hidden=true;$('search').value='';await select(b.dataset.searchCode);return;}
 if(b.dataset.watchDrop){dropWatch(b.dataset.watchDrop);return;}
 if(b.dataset.code){await select(b.dataset.code);return;}
 if(b.dataset.open){page('workspace');await select(b.dataset.open);return;}
  if(b.dataset.focus){const [from,to]=b.dataset.focus.split('|');chart.focus(from,to);return;}
 if(b.dataset.noteOpen){const n=state.notes.find(x=>x.id===b.dataset.noteOpen);if(n){page('workspace');await select(n.code,n);}return;}
 if(b.dataset.noteDelete){state.notes=state.notes.filter(n=>n.id!==b.dataset.noteDelete);save();renderLab();renderDecision();return;}
 if(b.dataset.approve){toTicket(b.dataset.approve);return;}
 if(b.dataset.sellCode){ticket('SELL',b.dataset.sellCode);return;}
 if(b.dataset.reject){const a=state.agendas.find(x=>x.id===b.dataset.reject);if(a){a.status='deferred';log('안건 보류',a.code,a.reason);renderPortfolio();}return;}
 switch(b.id){
 case 'connectBtn':case 'emptyConnect':connectDialog();break;
 case 'settingsBtn':settingsDialog();break;
 case 'refreshBtn':await refreshWatch();break;
 case 'liveScanBtn':scan.toggle(!scan.on);try{localStorage.setItem('partisan.livescan.on',scan.on?'1':'0');}catch(_){}break;
 case 'staffMeetBtn':{const code=state.selected;hall.open('meet');page('staff');staff.pick(code);break;}
 case 'marketScanBtn':screenView='live';page('screener');break;
 case 'screenRun':await scanMarket(false);break;
 case 'screenCached':await scanMarket(true);break;
 case 'screenStop':case 'stopScanBtn':scanRevision++;break;
 case 'screenSettings':settingsDialog();break;
 case 'screenPrev':screen.page=Math.max(0,screen.page-1);renderScreener();break;
 case 'screenNext':screen.page++;renderScreener();break;
 case 'prepareBroker':ticket(holding(state.selected)?'SELL':'BUY');break;
 case 'chartBuy':ticket('BUY');break;case 'aiBtn':aiOpen();break;case 'sigReportBtn':await runSignalReport();break;case 'sigParamsBtn':sigParamsDialog();break;case 'sigDefaults':sigParamsFill(SG.P);break;case 'aiRun':aiRun(true);break;case 'chartSell':ticket('SELL');break;

 case 'tvBtn':setEngine('tv');break;case 'hlineBtn':case 'trendBtn':{if(!tv||!state.selected)break;const m=tv.setMode(b.id==='hlineBtn'?'hline':'trend');$('hlineBtn').classList.toggle('active',m==='hline');$('trendBtn').classList.toggle('active',m==='trend');if(m)notify(m==='hline'?'차트에서 선을 그을 가격을 누르세요':'추세선 시작점을 누르세요');break;}case 'clearDrawBtn':if(tv&&state.selected){tv.clearDrawings();notify('이 종목의 선을 지웠습니다');}break;case 'appVersion':location.reload();break;case 'updateBtn':runUpdate();break;case 'classicBtn':setEngine('classic');break;
 case 'latestBtn':state.index=null;chart.latest();tv?.latest();renderDecision();break;
 case 'zoomIn':chart.zoom(-.2);break;case 'zoomOut':chart.zoom(.2);break;
 case 'askSend':askSend();break;case 'askStop':askCtrl?.abort();break;case 'askClear':askClear();break;case 'voiceBtn':case 'askVoiceBtn':voiceToggle();break;case 'voiceCut':voice.interrupt();break;
 case 'inspectMinutes':await loadMinutes(state.selected);await changeTf('5');notify(minuteEvidence(state.selected,price(state.selected)).reason);break;
 case 'caseBtn':if(!state.connection.ok){notify('시세를 먼저 연결하세요');break;}if(state.tf!=='D')changeTf('D');caseMode(!casePick);notify(casePick?'차트에서 복기할 봉을 누르세요':'복기 고르기를 껐습니다');break;
 case 'annotateBtn':if(state.engine==='tv'||state.tf!=='D'){state.tf='D';saveTf();setEngine('classic');notify('구간 기록은 분석 차트 일봉에서 합니다. 바꿨습니다.');}chart.markMode=!chart.markMode;b.classList.toggle('primary',chart.markMode);notify(chart.markMode?'차트에서 참고 구간을 드래그하세요. 시작·끝을 정확한 매매 정답으로 쓰지 않습니다.':'구간 기록 모드를 껐습니다.');break;
 case 'createAgenda':if(state.index!=null){notify('최신 화면에서 실행 판단을 확인하세요');break;}await evaluateCode(state.selected);renderPortfolio();page('portfolio');break;
 case 'evaluateBtn':await evaluateAll();break;
 case 'monitorBtn':if(!state.connection.ok){connectDialog();break;}state.monitor=!state.monitor;b.textContent=state.monitor?'자동 관찰 중지':'자동 관찰 시작';notify(state.monitor?'화면이 열려 있는 동안 60초마다 관찰합니다. 안건은 주문창에서 확인 후 주문합니다.':'자동 관찰을 중지했습니다.');break;
 case 'importBtn':$('fileInput').click();break;
 case 'exportBtn':download(`파르티잔_기록_${now().day}.json`,{app:'partisan',version:2,mode:state.mode,settings:state.settings,notes:state.notes,log:state.log});break;
 case 'backtestBtn':b.disabled=true;$('backtestResult').textContent='일봉을 순서대로 재생하고 있습니다…';try{await new Promise(r=>setTimeout(r,30));const series=Object.fromEntries(state.watch.filter(c=>state.data[c]).map(c=>[c,state.data[c].bars]));if(!Object.keys(series).length)throw Error('검증할 일봉이 없습니다');btResult=await runResearch(series);btResult.until=study.sealed(series);renderLab();}finally{b.disabled=false;}break;
 }
 }catch(err){notify(err.message);}});
const screen={rows:[],done:0,total:0,errors:0,page:0,at:'',source:'',running:false,canceled:false,settings:''};
const screenKey=()=>`partisan.screener.${state.mode}`;
function loadScreener(){Object.assign(screen,{rows:[],done:0,total:0,errors:0,page:0,at:'',source:'',running:false,canceled:false,settings:''});try{const d=JSON.parse(localStorage.getItem(screenKey())||'null');if(d?.version===2&&Array.isArray(d.rows))Object.assign(screen,{...d,running:false,page:0});}catch(_){} }
function saveScreener(){try{localStorage.setItem(screenKey(),JSON.stringify({...screen,version:2,running:false}));}catch(_){notify('검색 결과 저장 공간이 부족합니다. 현재 화면에서는 계속 볼 수 있습니다.');}}
let screenView='live';
// 마지막에 보던 화면 설정 — 목록 보기, 정렬, 구간 표시
const UI_KEY='partisan.ui',UI_SEL=['screenMarket','screenKind','screenSort'];
function saveUi(){try{localStorage.setItem(UI_KEY,JSON.stringify({view:screenView,tab:scanTab,zones:$('zonesToggle').checked,...Object.fromEntries(UI_SEL.map(k=>[k,$(k).value]))}));}catch(_){}}
function loadUi(){let d={};try{d=JSON.parse(localStorage.getItem(UI_KEY)||'{}')||{};}catch(_){}if(['live','run','past'].includes(d.view))screenView=d.view;if(['hit','near'].includes(d.tab))scanTab=d.tab;if(typeof d.zones==='boolean'){$('zonesToggle').checked=d.zones;chart.zones=d.zones;}for(const k of UI_SEL)if([...$(k).options].some(o=>o.value===d[k]))$(k).value=d[k];}
for(const k of [...UI_SEL,'zonesToggle'])$(k).addEventListener('change',saveUi);
function renderScreener(){const on=screenView==='live',old=screenView==='past',found=on?scan.rows:screen.rows;for(const b of document.querySelectorAll('[data-screen-view]'))b.classList.toggle('active',b.dataset.screenView===screenView);
 $('screenerPage').classList.toggle('past-on',old);$('pastBox').hidden=!old;past?.paint();if(old)return;
 const rows=S.filter(found,{query:$('screenQuery').value,market:$('screenMarket').value,kind:$('screenKind').value,sort:$('screenSort').value}),pages=Math.max(1,Math.ceil(rows.length/50));screen.page=Math.min(screen.page,pages-1);
 $('screenCoverageName').textContent=on?'준비한 종목':'검색 진행';$('screenErrorsName').textContent=on?'근접':'조회 실패';$('screenCoverage').textContent=on?`${scan.done.size.toLocaleString()} / ${scan.total.toLocaleString()}`:`${screen.done.toLocaleString()} / ${screen.total.toLocaleString()}`;$('screenMatches').textContent=found.length;$('screenErrors').textContent=on?scan.near().length:screen.errors;
 $('screenBar').max=Math.max(1,on?scan.total:screen.total);$('screenBar').value=on?scan.done.size:screen.done;$('screenStop').hidden=!screen.running;$('screenRun').disabled=state.scan;$('screenCached').disabled=state.scan;
 const changed=screen.settings&&screen.settings!==JSON.stringify(state.settings);
 $('screenStatus').textContent=on?(state.connection.ok?`실시간 · ${scan.status()}`:'연결 안 됨'):screen.running?`전체 시장 분석 중 · ${screen.done}/${screen.total} · ${screen.current||''}`:screen.at?`${screen.source} · ${screen.canceled?'중단된 검색 — 일부 결과':screen.errors?'조회 실패 종목을 제외한 결과':'검색 완료'} · ${screen.at}${changed?' · 설정 변경됨: 다시 검색하세요':''}`:'시세를 연결한 후 전체 종목 검색을 실행하세요.';
 $('screenRows').innerHTML=rows.slice(screen.page*50,(screen.page+1)*50).map(r=>`<tr><td><button class="symbol-link" data-screen-open="${esc(r.code)}"><b>${esc(r.name)}</b><small>${esc(r.code)} · ${esc(r.market)}</small></button></td><td><span class="signal-pill ${r.kind==='retest'?'recovery':''}">${S.KIND[r.kind]}</span></td><td><b>${money(r.price)}</b><small class="${r.change>=0?'up':'down'}">${pct(r.change)}</small></td><td><b>${r.vol.toFixed(1)}배</b></td><td>${r.risk==null?'—':r.risk.toFixed(2)+'%'}<small>손절 ${money(r.stop)}</small></td><td>${Number(r.value).toFixed(1)}억</td><td>${date(r.date)}<small>${r.provisional?'장중 미확정':r.date<now().day?'과거 기준 · 최신 확인 필요':'일봉 기준'}</small></td><td><div class="result-actions"><button class="button" data-screen-open="${esc(r.code)}">차트 분석</button><button class="icon-button" data-screen-watch="${esc(r.code)}" aria-label="${esc(r.name)} 관심종목 추가" ${state.watch.includes(r.code)?'disabled':''}>${state.watch.includes(r.code)?'✓':'＋'}</button></div></td></tr>`).join('');
 $('screenEmpty').hidden=!!rows.length;if(!rows.length){$('screenEmpty').querySelector('h2').textContent=on?(!state.connection.ok?'시세를 연결하세요.':scan.on?'조건에 맞는 종목이 없습니다.':'실시간 조건검색이 꺼져 있습니다.'):screen.running?'검색 중':screen.at?'일치하는 종목이 없습니다.':'아직 검색하지 않았습니다.';}
 $('screenCount').textContent=`일치 ${rows.length}종목 · 전체 ${found.length}종목`;$('screenPageNo').textContent=`${screen.page+1} / ${pages}`;$('screenPrev').disabled=screen.page===0;$('screenNext').disabled=screen.page>=pages-1;
}
async function cachedUniverse(){const database=await db();return new Promise((resolve,reject)=>{const request=database.transaction('bars').objectStore('bars').getAllKeys();request.onsuccess=()=>resolve(request.result.filter(k=>String(k).startsWith(state.mode+':')).map(k=>String(k).split(':')[1]).filter(c=>/^[0-9A-Z]{6}$/.test(c)));request.onerror=()=>reject(request.error);});}
async function scanMarket(useCache=false){
 if(state.scan)return;if(!useCache&&!state.connection.ok){connectDialog();return;}
 screenView='run';state.scan=true;const revision=++scanRevision,mode=state.mode,settings={...state.settings},k=now();
 Object.assign(screen,{rows:[],done:0,total:0,errors:0,page:0,at:'',source:useCache?'저장 시세':'전체 시장',running:true,canceled:false,settings:JSON.stringify(settings)});renderScreener();
 try{
  let universe;
  if(useCache){const codes=await cachedUniverse();universe=S.universe(codes.map(code=>state.master.find(x=>x.code===code)||{code,name:name(code),market:''}));}
  else{setMaster(await bridge('/krx/master',{}));universe=S.universe(state.master);}
  screen.total=universe.length;
  for(const item of universe){
   if(revision!==scanRevision||mode!==state.mode)break;screen.current=item.name;renderScreener();
   try{
    const response=useCache?await cached(item.code,mode):await PartisanLiveScan.fetchBars(E,bridge,item.code,settings,k.day);
    if(revision!==scanRevision||mode!==state.mode)break;
    if(!response?.bars?.length)throw Error('일봉 없음');
    const row=response.part?null:S.inspect(E,item,{...response,bars:useCache?response.bars:PartisanLiveScan.withToday(E.normalize(response.bars),response.quote,k.day)},settings,k.day,k.min);
    if(row){screen.rows.push(row);if(!useCache)await cache(item.code,{...response,name:item.name},mode);}
   }catch(_){if(revision!==scanRevision||mode!==state.mode)break;screen.errors++;}
   screen.done++;renderScreener();if(!useCache)await new Promise(r=>setTimeout(r,80));
  }
  screen.canceled=revision!==scanRevision;
 }catch(e){screen.canceled=true;notify(e.message);}
 finally{state.scan=false;screen.running=false;screen.at=now().text;if(mode===state.mode){saveScreener();renderScreener();}else{loadScreener();renderScreener();}}
}
for(const id of ['screenQuery','screenMarket','screenKind','screenSort'])$(id).addEventListener(id==='screenQuery'?'input':'change',()=>{screen.page=0;renderScreener();});
let syncTimer=0;
// 관심 종목 아래 실시간 조건검색 (app/livescan.js)
let scanTab='hit',scanPaint=0;
const scan=new PartisanLiveScan.LiveScan({E,S,request:bridge,items:()=>state.master,settings:()=>state.settings,mode:()=>state.mode,open:()=>marketOpen(now()),
 now:()=>({...now(),dow:new Date(Date.now()+9*36e5).getUTCDay()}),
 ready:()=>state.connection.ok&&!link.lost&&!updating&&state.master.length>0&&!state.scan&&calls===0&&!terminal.isBusy(),
 on:(()=>{try{const v=localStorage.getItem('partisan.livescan.on');return v?v==='1':!matchMedia('(max-width:680px)').matches;}catch(_){return true;}})(),
 extra:extraScan,
 changed:()=>{othersMemo=null;if(!scanPaint)scanPaint=setTimeout(()=>{scanPaint=0;if(!pressed){renderScan();staff.scanned();renderOthers();if(state.filter==='picks')renderWatch();if(state.page==='screener'&&screenView==='live')renderScreener();}},300);}});
function renderScan(){const near=scan.near(),b=$('liveScanBtn');b.textContent=scan.on?'실시간 켜짐':'실시간 꺼짐';b.setAttribute('aria-pressed',scan.on);b.classList.toggle('on',scan.on);
 for(const t of document.querySelectorAll('[data-live-tab]')){t.classList.toggle('active',t.dataset.liveTab===scanTab);t.textContent=t.dataset.liveTab==='hit'?`포착 ${scan.rows.length}`:`근접 ${near.length}`;}
 const hit=scanTab==='hit',rows=hit?scan.rows:near;
 const html=rows.slice(0,100).map(r=>{const px=state.data[r.code]&&live.at[r.code]?price(r.code):r.price;return `<div class="scan-item ${r.code===state.selected?'active':''}"><button class="scan-open" data-scan-code="${esc(r.code)}"><span class="watch-top"><strong>${esc(r.name)}</strong><span class="price">${money(px)}</span></span><span class="watch-bottomline"><span>${hit?`${S.KIND[r.kind]}${r.at?' · '+esc(r.at):''}`:`약 ${r.gap}% 위에서 조건`}</span><span class="${r.change>=0?'up':'down'}">${pct(r.change)}</span></span></button><button class="scan-add" data-screen-watch="${esc(r.code)}" aria-label="${esc(r.name)} 관심 종목 추가" ${state.watch.includes(r.code)?'disabled':''}>${state.watch.includes(r.code)?'✓':'＋'}</button></div>`;}).join('')||`<div class="empty-note">${scan.on?hit?'조건에 맞는 종목이 없습니다.':'조건에 가까운 종목이 없습니다.':'꺼져 있습니다.'}</div>`;
 const el=$('liveScanList');if(el.dataset.html!==html){const y=el.scrollTop;el.innerHTML=html;el.dataset.html=html;el.scrollTop=y;}$('liveScanStat').textContent=state.connection.ok?scan.status():'연결 안 됨';}
const terminal=PartisanTerminal({pressed:()=>pressed,active:()=>state.page==='terminal',price:code=>price(code),changed:()=>{clearTimeout(syncTimer);syncTimer=setTimeout(brokerSync,50);},request:bridge,escape:esc,money,notify,name,time:()=>now().text,identity:()=>state.connection.url,title:()=>accounts?.title()||'나무증권',connected:()=>state.connection.ok,quote:code=>loadCode(code,true),fresh:getFreshQuote,status:async code=>{const w=await desk.status(code),v=state.data[code]?.bars?.length?verdict.of(code):null;return [w,v&&['이름','이탈 경고','추세 이탈','가짜 돌파'].includes(v.act)?`한눈 결론: ${v.act} · ${v.say}`:''].filter(Boolean).join('\n');},stopObserver:()=>{state.monitor=false;scanRevision++;$('monitorBtn').textContent='자동 관찰 시작';clockTick();}});

const desk=PartisanDesk({request:bridge,escape:esc,money,date,name,price,notify,log,now,pressed:()=>pressed,connected:()=>state.connection.ok,open:()=>marketOpen(now()),selected:()=>state.selected,page:()=>state.page,account,refresh:()=>terminal.refresh(),busy:()=>terminal.isBusy(),changed:()=>updateTrade()});

// ── 실시간 시세 — 중계기 체결 스트림을 일봉·분봉·현재가·관심 종목·잔고 평가에 반영. 체결이 안 오면 3초마다 현재가를 조회해 채움
const live={at:{},time:{},dirty:new Set(),stale:new Set(),reload:{},how:'',slow:0,poll:false,turn:0,sync:0};let pressed=false;
addEventListener('pointerdown',()=>pressed=true,true);for(const t of ['pointerup','pointercancel','blur'])addEventListener(t,()=>setTimeout(()=>pressed=false,0),true);
const marketDay=()=>![0,6].includes(new Date(Date.now()+9*36e5).getUTCDay()),marketOpen=k=>state.mode==='demo'||k.min>=540&&k.min<=931&&marketDay();
const feed=new LiveFeed({connection:()=>state.connection,subscribe:b=>bridge('/rt/subscribe',b),status:()=>liveStatus(),tick:m=>{liveTick(m);scan.tick(m);},book:m=>terminal.liveBook(m),notice:()=>desk.notice(),
 wanted:()=>{const t=terminal.code(),onDesk=state.page==='terminal'&&/^[0-9A-Z]{6}$/.test(t)?t:'';return {codes:[...new Set([onDesk,state.selected,...holdings().map(q=>q.code),...desk.alerts().map(a=>a.code),...(account().orders||[]).filter(o=>+o.open>0).map(o=>o.code),...state.watch,...scan.codes()])].filter(c=>/^[0-9A-Z]{6}$/.test(c||'')).slice(0,30),book:onDesk};}});
const digits=t=>String(t||'').replace(/\D/g,'').slice(0,6);
function liveTick(m,polled=false){const code=m.code,k=now(),d=state.data[code];if(!marketOpen(k))return;
 const t=digits(m.time).length===6?digits(m.time):k.text.slice(11).replaceAll(':',''),min=+t.slice(0,2)*60+(+t.slice(2,4)),p=+m.price;
 terminal.live(code,p);desk.tick(m,polled);if(!d?.bars.length)return;
 let b=d.bars.at(-1);const day=state.mode==='demo'?b.t:k.day;
 if(b.t<day){   // 오늘 봉이 아직 없음 — 오늘 받아 둔 자료면 바로 붙이고, 아니면 일봉을 다시 받음
  const today=d.received&&new Date(d.received+9*36e5).toISOString().slice(0,10).replaceAll('-','')===day;
  if(polled||!today){if(Date.now()-(live.reload[code]||0)>60000){live.reload[code]=Date.now();loadCode(code,true).then(()=>{if(code===state.selected)renderChart();}).catch(()=>{});}return;}
  b={t:day,o:+m.open||p,h:p,l:p,c:p,v:0};d.bars.push(b);}
 b.c=p;b.h=Math.max(b.h,p,+m.high||0);b.l=Math.min(b.l,p,+m.low>0?+m.low:p);if(+m.vol>0&&state.mode!=='demo')b.v=+m.vol;else if(!polled)b.v+=+m.qty||0;
 d.quote={...(d.quote||{}),date:k.day,time:t,price:p,open:b.o,high:b.h,low:b.l,vol:b.v};d.received=Date.now();
 for(const base of IN.BASES){const x=state.extra[`${code}:${base}`];if(x)IN.applyMinute(x.bars,base,k.day,min,p,+m.qty);}if(!polled&&+m.qty>0)for(const q of IN.TICKS){const x=state.extra[`${code}:${q}`];if(x)IN.applyTick(x,+q.slice(1),k.day+t,p,+m.qty);}
 live.at[code]=Date.now();live.time[code]=t;if(!polled)live.last=Date.now();live.dirty.add(code);live.stale.add(code);if(code===state.selected)live.how=polled?'poll':'tick';}
// 바뀐 봉의 지표·판단만 다시 계산
function refreshBars(code){const d=state.data[code];if(!d||!live.stale.delete(code))return;d.bars=E.indicators(d.bars);const i=d.bars.length-1;d.analysis[i]=E.analyze(d.bars,i,state.settings);d.analysis.length=d.bars.length;}
function liveStatus(){const el=$('liveStat'),c=state.connection,k=now(),t=live.time[state.selected],hms=t?`${t.slice(0,2)}:${t.slice(2,4)}:${t.slice(4,6)}`:'';let cls='',text='연결 안 됨';
 if(c.ok){if(!marketOpen(k)){text=`장 마감${hms?' · '+hms:''}`;}else if(live.how==='poll'&&hms){cls='poll';text=`3초 조회 ${hms}`;}else if(feed.connected){cls='on';text=`실시간 ${hms}`;}else{cls='poll';text='실시간 연결 중';}}
 el.className='live-stat '+cls;el.textContent=text;el.title=feed.msg||'';}
function liveFlush(){liveStatus();if(document.hidden||!live.dirty.size)return;
 for(const code of live.dirty){const el=document.querySelector(`.watch-item[data-code="${code}"]`),d=state.data[code],b=d?.bars.at(-1),p=d?.bars.at(-2);if(!el||!b||!p)continue;const up=b.c>=p.c,px=el.querySelector('[data-live-price]'),ch=el.querySelector('[data-live-chg]'),v=money(b.c);
  if(px.textContent!==v){px.textContent=v;px.classList.remove('flash');void px.offsetWidth;px.classList.add('flash');}ch.textContent=pct((b.c/p.c-1)*100);ch.className=up?'up':'down';}
 const code=state.selected,mine=live.dirty.has(code);live.dirty.clear();if(mine&&!['workspace','boss'].includes(state.page))live.dirty.add(code);   // 차트로 돌아오면 바로 반영
 if(mine&&onChart()){refreshBars(code);renderPrice();const v=view();if(v.bars?.length){if(state.engine==='tv'){if(!$('tvChart').hidden)tv[live.full?'setData':'tick'](v.bars,v.analysis,chartOpts());live.full=false;}else chart.setData(v.bars,v.analysis,chartOpts());if(Date.now()-(live.said||0)>3000){live.said=Date.now();verdict.paint(code,state.tf);}}
  works?.coach(code,state.tf);if(!pressed)updateTrade();}
 if(Date.now()-live.slow>4000&&!pressed&&!state.scan){live.slow=Date.now();for(const c of [...live.stale].slice(0,6))refreshBars(c);renderWatch();if(onChart()&&mine&&state.index==null)renderDecision();}}
async function livePoll(){const c=state.connection,k=now();if(!c.ok||live.poll||document.hidden||!marketOpen(k)||state.scan)return;live.poll=true;
 try{const old=(code,ms)=>Date.now()-(live.at[code]||0)>ms,list=[];if(state.selected&&old(state.selected,feed.connected?6000:2500))list.push(state.selected);
  const rest=feed.h.wanted().codes.filter(x=>x!==state.selected&&old(x,20000));if(rest.length)list.push(rest[live.turn++%rest.length]);
  for(const code of list){const r=await bridge('/krx/book',{code});const v=state.data[code]?.bars.at(-1)?.v||0;if(r.price>0&&r.code===code&&old(code,3000))liveTick({code,price:r.price,open:r.open,high:r.high,low:r.low,vol:r.vol,qty:Math.max(0,(+r.vol||0)-v)},true);}
  if(isIntra(state.tf)&&state.selected&&onChart()&&Date.now()-live.sync>30000){live.sync=Date.now();const code=state.selected,tf=state.tf;await syncMinutes(code,tf);live.full=true;live.dirty.add(code);}
 }catch(e){feed.msg='시세 조회 실패 · '+e.message;}finally{live.poll=false;}}
// 연결된 뒤 중계기가 꺼지거나 다시 켜지는 경우: 끊김을 표시하고, 돌아오면 계좌·시세를 다시 맞춤
let link={lost:false,label:'',busy:false};
async function watchLink(){const c=state.connection,el=$('connectionStatus');if(!c.ok||feed.stream&&!link.lost||link.busy)return;link.busy=true;const url=c.url;
 try{await bridge('/health');if(link.lost&&c.ok&&c.url===url){link.lost=false;el.textContent=link.label;el.className='connection live';await terminal.refresh();desk.select();const code=state.selected;if(code){await loadCode(code,true);if(isIntra(state.tf))await loadTf(code,state.tf,true);if(code===state.selected)renderChart();}}}
 catch(e){if(c.ok&&c.url===url){if(!link.lost)link.label=el.textContent;link.lost=true;el.textContent=/토큰/.test(e.message)?'● 토큰이 바뀜 · 연결을 누르세요':'● 연결 끊김 · 다시 붙는 중';el.className='connection';}}finally{link.busy=false;}}
setInterval(watchLink,5000);setInterval(liveFlush,500);setInterval(livePoll,3000);setInterval(()=>feed.subscribe(),2000);
// 실계좌 잔고 → 관심 종목·차트·전략 화면 연동
// 종목 AI 분석 창 — 탭별(종합 선택지·차트·뉴스·위험)로 따로 분석. 주문은 하지 않음
const AI_CFG='krx.bb200.ai',AI_MODEL={claude:'claude-opus-5-6',gemini:'gemini-3.5-flash-lite'},AI_VIEW='partisan.v2.aiview';
const AI_NEED='AI가 아직 연결되지 않았습니다. 중계기 PC에서 윈도우_제미나이_연결.bat 을 한 번 실행하세요.';
const AI_TABS={lens_plan:'종합 · 선택지',lens_chart:'차트',lens_news:'뉴스',lens_risk:'위험'};
let aiLens='lens_plan';const aiNews={},aiOut={},aiBusy=new Set();
function aiCfg(){let d={};try{d=JSON.parse(localStorage.getItem(AI_CFG)||'{}')||{};}catch(_){}const provider=d.provider==='gemini'?'gemini':'claude';return {provider,key:d.key||'',model:d.model||AI_MODEL[provider]};}
function aiView(){try{return localStorage.getItem(AI_VIEW)||'';}catch(_){return '';}}
function aiFacts(code){
 const d=state.data[code],v=currentAnalysis(code)||activeAnalysis();if(!d||!v)return null;const bars=d.bars.slice(0,v.i+1),b=v.b,a=v.a;
 const ma=n=>bars.length<n?null:Math.round(bars.slice(-n).reduce((t,x)=>t+x.c,0)/n),prev=bars.slice(-21,-1),vol20=prev.length?prev.reduce((t,x)=>t+x.v,0)/prev.length:0,y=bars.slice(-250);
 const h=holding(code),q=getFreshQuote(code);
 return {종목:name(code),코드:code,비교지수:/KOSDAQ|코스닥/i.test(state.master.find(x=>x.code===code)?.market||'')?'코스닥':'코스피',현재가:price(code),실시간시세:!!q,기준일:b.t,
  엔진판단:{단계:E.PHASES[a.phase]?.name,설명:a.action,근거:a.reasons,구조지지:a.support,이전저항:a.resistance,'5일선거리%':a.ma5Distance==null?null:+a.ma5Distance.toFixed(2)},
  이동평균:{ma5:ma(5),ma20:ma(20),ma60:ma(60),ma120:ma(120),ma200:ma(200)},'20일평균거래량':Math.round(vol20),'당일거래량배수':vol20?+(b.v/vol20).toFixed(2):null,
  '52주':{고가:Math.max(...y.map(x=>x.h)),저가:Math.min(...y.map(x=>x.l))},최근30봉:{열:'일자,시가,고가,저가,종가,거래량',값:bars.slice(-30).map(x=>[x.t,x.o,x.h,x.l,x.c,x.v])},
  보유:h?{수량:h.qty,신용수량:h.creditQty,평균단가:Math.round(h.avg),수익률:+(+h.rate||0).toFixed(2),평가손익:h.pnl,묶음:h.lots.map(l=>({구분:l.credit?'신용':'현금',수량:l.qty,평균:l.avg,대출일:l.loanDate||'',만기:l.due||'',대출금:l.loan||0}))}:'없음',
  계좌:account().balance?{주문가능:account().balance.orderable,담보비율:account().balance.margin,융자금:account().balance.loanAmt}:'미연결',
  한눈결론:verdict.facts(code)||'계산 불가',매매기준:ruleFacts(code)||'계산 불가',이탈신호:sigFacts(code)||'계산 불가',
  ...desk.facts(code),내관점:aiView()||'(입력 없음)'};}
function aiOpen(){if(!state.selected){notify('종목을 먼저 고르세요');return;}$('aiView').value=aiView();$('aiDialog').showModal();aiShow();aiRun(false);}
function aiShow(){const code=state.selected,k=code+'|'+aiLens,o=aiOut[k];$('aiTitle').textContent=`${name(code)} · AI 분석`;
 document.querySelectorAll('[data-lens]').forEach(b=>b.classList.toggle('active',b.dataset.lens===aiLens));
 $('aiOut').innerHTML=aiBusy.has(k)?'<div class="ai-wait">분석 중…</div>':o?.error?`<div class="error">${esc(o.error)}</div>`:o?`<div class="ai-text">${esc(o.text)}</div>`:'<div class="ai-wait">분석을 누르세요</div>';
 $('aiMeta').textContent=o?.model?`${o.model}${o.cached?' · 저장된 결과':''} · ${new Date((o.at||0)*1000).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'})}`:'';
 const n=aiNews[code];$('aiNews').innerHTML=`<h3>뉴스</h3>${!n?'<p class="muted">불러오는 중…</p>':n.error?`<p class="error">${esc(n.error)}</p>`:n.items.length?n.items.map(x=>`<a href="${esc(/^https?:/.test(x.link)?x.link:'#')}" target="_blank" rel="noopener noreferrer"><b>${esc(x.title)}</b><small>${esc(x.source||'')} ${x.at?new Date(x.at).toLocaleDateString('ko-KR',{month:'numeric',day:'numeric'}):''}</small></a>`).join(''):'<p class="muted">최근 7일 뉴스 없음</p>'}`;}
async function aiLoadNews(code){if(aiNews[code]&&!aiNews[code].error)return aiNews[code];try{const r=await bridge('/news',{q:name(code),n:15});aiNews[code]={items:(r.items||[]).slice(0,15)};}catch(e){aiNews[code]={items:[],error:e.message};}if(state.selected===code)aiShow();return aiNews[code];}
async function aiRun(force){const code=state.selected,lens=aiLens,k=code+'|'+lens;if(!code||aiBusy.has(k))return;if(aiOut[k]&&!force&&!aiOut[k].error){aiShow();return;}
 try{localStorage.setItem(AI_VIEW,$('aiView').value.trim().slice(0,600));}catch(_){}
 const cfg=await aiPick();if(!state.connection.ok){aiOut[k]={error:'중계기를 먼저 연결하세요'};aiShow();return;}
 if(!cfg.ready){aiOut[k]={error:AI_NEED};aiShow();return;}
 const facts=aiHide(aiFacts(code));if(!facts){aiOut[k]={error:'시세를 먼저 불러오세요'};aiShow();return;}
 aiBusy.add(k);aiShow();
 try{const n=await aiLoadNews(code);if(lens!=='lens_chart')facts.뉴스=(n.items||[]).map(x=>`${x.at?new Date(x.at).toISOString().slice(0,10):''} ${x.title} (${x.source||''})`);
  const r=await bridge('/ai/ask',{purpose:lens,facts,provider:cfg.provider,key:cfg.key,model:cfg.model});aiOut[k]=r;log('AI 분석',code,AI_TABS[lens]);}
 catch(e){aiOut[k]={error:e.message};}finally{aiBusy.delete(k);if(state.selected===code&&$('aiDialog').open)aiShow();}}
// ── 직원 회의 (app/staff.js) — 직원마다 맡은 자료만 보냄. 읽기 전용
async function staffFacts(code){await loadCode(code,true);refreshBars(code);const all=aiHide(aiFacts(code)),d=state.data[code],a=d?.analysis.at(-1);if(!all||!a)throw Error('시세를 불러오지 못했습니다');
 const [news0,flow,info]=await Promise.all([aiLoadNews(code),bridge('/krx/flow',{code}).catch(()=>null),bridge('/krx/info',{code}).catch(()=>null)]),news=await themeNews(code,news0,info?.sector);
 if(info?.cap)all.종목정보={업종:info.sector,시가총액억원:Math.round(info.cap/1e8),PER:info.per,PBR:info.pbr,'외국인보유%':info.foreign,'신용잔고율%':info.creditRate};
 all.뉴스=news.error?'받지 못함':news.items.map(x=>`${x.at?new Date(x.at).toISOString().slice(0,10):''} ${x.key?`[핵심 재료 ${x.key}] `:''}${x.title} (${x.source||''})`);
 all.투자자순매수=flow?.items?.length?{열:'일자,외국인,기관,개인,프로그램 (주)',값:flow.items.slice(0,10).map(r=>[r.date,r.foreign,r.inst,r.person,r.program])}:'받지 못함';
 const BR=PartisanBriefing;all.계산=BR.figures(d.bars);all.손절계산=BR.stopFacts(price(code),a.support,a.resistance,all.계산);all.리스크점검=BR.riskFacts(d.bars,d.bars.at(-1).value20);if(flow?.items?.length)all.수급계산=BR.flowSum(flow.items);if(flow?.lend?.sum&&Object.keys(flow.lend.sum).length)all.신용공매도=flow.lend.sum;
 const {뉴스,투자자순매수,수급계산,신용공매도,손절계산,리스크점검,...chartOnly}=all,hit=scan.rows.find(r=>r.code===code),near=scan.near().find(r=>r.code===code),b=d.bars.at(-1),sup=a.support>0?`구조 지지 ${money(a.support)}원 (${pct((a.support/b.c-1)*100)})`:'';
 const lines=[a.signal?`매매 기준에 맞음 · ${S.KIND[a.buy.kind]}${hit?.at?' · '+hit.at+' 포착':''}`:near?`매매 기준에 가까움 · 약 ${near.gap}% 위에서 맞음`:'지금은 매매 기준에 맞지 않음',ruleLine(code),`단계 ${E.PHASES[a.phase]?.name||'—'}`,sup,b.value20?`20일 평균 거래대금 ${b.value20.toFixed(1)}억`:''].filter(Boolean);
 return {base:marketOpen(now())?'':`${b.t}|${b.c}`,price:price(code),news:news.error?null:news.items.slice(0,15).map(({title,source,at,link,key})=>({title,source,at,link,...(key?{key}:{})})),flow20:(flow?.items||[]).slice(0,20).map(r=>[r.date,r.foreign,r.inst]),info:info?.cap?[['업종',info.sector],['시가총액',money(info.cap/1e8)+'억원'],['PER',info.per||'—'],['PBR',info.pbr||'—'],['외국인 보유',info.foreign+'%'],['신용잔고율',info.creditRate+'%'],['52주',`${money(info.low52)} ~ ${money(info.high52)}`]].map(x=>x.map(String)):null,scout:{stance:a.signal?'찬성':'중립',conf:null,text:lines.join('\n')},chart:chartOnly,all,
  flow:{종목:all.종목,코드:code,비교지수:all.비교지수,현재가:all.현재가,기준일:all.기준일,당일거래량배수:all.당일거래량배수,종목상태:all.종목상태,종목정보:all.종목정보,투자자순매수,수급계산,...(신용공매도?{신용공매도}:{}),뉴스,내관점:all.내관점}};}
const staffScan=()=>{const kind=r=>`${S.KIND[r.kind]}${r.at?' · '+r.at:''} · 거래량 ${r.vol.toFixed(1)}배`,n=scan.total,left=n-scan.done.size;return {on:scan.on,busy:scan.on&&state.connection.ok&&!scan.error&&n>0&&(left>0||marketOpen(now())),progress:n?scan.done.size/n:0,status:scan.status(),hits:S.filter(scan.rows,{market:'all',kind:'all',sort:'vol'}).map(r=>({code:r.code,date:r.date,name:r.name,why:kind(r)})),near:scan.near().map(r=>({code:r.code,name:r.name,why:`약 ${r.gap}% 위에서 조건`}))};};
// 직원 보고 (app/patrol.js)
const patrol=new PartisanPatrol.Patrol({store:localStorage,now:()=>now(),open:()=>marketOpen(now()),ready:()=>state.connection.ok&&!link.lost&&!updating&&!terminal.isBusy()&&state.master.length>0,
 on:(()=>{try{const v=localStorage.getItem('partisan.patrol.on');return v?v==='1':!matchMedia('(max-width:680px)').matches;}catch(_){return true;}})(),
 codes:()=>[...holdings().map(q=>q.code),...state.watch].filter(c=>/^[0-9A-Z]{6}$/.test(c||'')),name,request:async(path,body)=>{const r=await bridge(path,body);if(path==='/news'){const c=state.master.find(x=>x.name===body.q)?.code;if(c)aiNews[c]={items:(r.items||[]).slice(0,15)};}return r;},ai:()=>aiPick(),margin:()=>+account().balance?.margin||0,held:c=>!!holding(c),loud:()=>!!boss?.cool(),
 async look(code){if(Date.now()-(live.at[code]||0)>30000){const had=state.data[code],same=had?.received&&new Date(had.received+324e5).toISOString().slice(0,10).replaceAll('-','')===now().day;
   if(!same||state.mode==='demo')await loadCode(code,true);else{const r=await bridge('/krx/book',{code});if(!(r.price>0)||r.code!==code)return null;liveTick({code,price:r.price,open:r.open,high:r.high,low:r.low,vol:r.vol,qty:0},true);}}refreshBars(code);const d=state.data[code],i=(d?.bars.length||0)-1;if(i<200)return null;const h=holding(code);
  return {today:state.mode==='demo'||d.bars[i].t===now().day,price:d.bars[i].c,sup:d.analysis[i]?.support||0,res:d.analysis[i]?.resistance||0,prev:d.bars[i-1].c,support:d.analysis[i-1]?.support||0,hold:h?{qty:h.qty,due:h.lots.filter(l=>l.credit&&l.due).map(l=>String(l.due).replace(/\D/g,''))}:null,now:signsAt(d,i),was:signsAt(d,i-1)};},
 themes:code=>themesOf(code).slice(0,1),
 fund(){const b=account().balance;return b?{cash:+b.cash||0,net:+b.net||0,loan:+b.loanAmt||0,rows:holdings().map(q=>({name:name(q.code),qty:+q.qty||0,price:price(q.code),eval:(+q.qty||0)*price(q.code),creditQty:q.creditQty||0,support:state.data[q.code]?.analysis.at(-1)?.support||0}))}:null;},
 say(who,text,urgent,tone){staff.report(who,text,tone);if(urgent)notify(text,true);},changed:()=>staff.patrolled()});
// 핵심 재료(삼성E&A 는 수주처럼 그 종목을 움직이는 뉴스) — 종목 이름과 함께 따로 찾아 맨 앞에 둠
const THEME_KEY='partisan.themes',themeOwn=()=>{try{return JSON.parse(localStorage.getItem(THEME_KEY)||'{}')||{};}catch(_){return {};}};
const themesOf=(code,sector)=>{const own=themeOwn()[code];return Array.isArray(own)&&own.length?own:PartisanEvidence.themes(name(code),sector||'');};
function themeSet(code,text){const all=themeOwn(),w=[...new Set(String(text).split(/[,\s]+/).map(x=>x.replace(/[<>"'&]/g,'').slice(0,12)).filter(Boolean))].slice(0,3);if(w.length)all[code]=w;else delete all[code];try{localStorage.setItem(THEME_KEY,JSON.stringify(all));}catch(_){}}
async function themeNews(code,base,sector){const words=themesOf(code,sector).slice(0,2),got=await Promise.all(words.map(w=>bridge('/news',{q:`${name(code)} ${w}`,n:10}).then(r=>(r.items||[]).filter(x=>x.title.includes(w)).slice(0,4).map(x=>({...x,key:w}))).catch(()=>[]))),key=[];for(const x of got.flat())if(!key.some(y=>y.title===x.title))key.push(x);
 return {...(key.length?{}:base),items:[...key,...(base.items||[]).filter(x=>!key.some(y=>y.title===x.title))].slice(0,15)};}
const evBusy=new Set();
const staffBars=(code,day)=>{const d=state.data[code];if(!d?.bars.length){if(state.connection.ok&&!evBusy.has(code)){evBusy.add(code);loadCode(code).then(()=>staff.barsReady()).catch(()=>{});}return null;}const e=d.bars.findLastIndex(b=>b.t<=day);if(e<60)return null;const a=d.analysis[e];return {bars:d.bars.slice(e-59,e+1),sup:a?.support||0,res:a?.resistance||0};};
let depts=null,market=null,past=null,hall=null,clients=null,accounts=null;const cost=PartisanCost.create({request:bridge,connected:()=>state.connection.ok,notify,esc}),trend=PartisanTrend.create({esc,notify,request:bridge,ai:()=>aiPick(),need:AI_NEED,connected:()=>state.connection.ok,master:()=>state.master,now:()=>({...now(),ms:Date.now()}),report:t=>staff.report('trend',t),changed:()=>depts?.paint()});
const looks=PartisanLooks.create({notify,name:id=>id==='boss'?'대표':depts?.nameOf(id)||staff.label(id),changed:()=>{staff.looksChanged();depts?.paint();}});PartisanArt.use(looks.look);PartisanArt.ready.then(d=>{if(d)staff.looksChanged();});
// 부서가 보는 종목 표: 이미 받은 일봉으로 계산
const deptRows=()=>{const BR=PartisanBriefing,own=new Set(holdings().map(q=>q.code));return [...new Set(patrol.h.codes())].map(code=>{const d=state.data[code],i=(d?.bars.length||0)-1;if(i<200)return null;const a=d.analysis[i],p=price(code),fig=BR.figures(d.bars),sup=Math.round(a?.support||0);return {code,name:name(code),price:p,chg:Math.round((p/d.bars[i-1].c-1)*1e4)/100,sup,phase:a?.phase||'',hold:own.has(code),fig,risk:BR.riskFacts(d.bars,d.bars[i].value20),stop:BR.stopFacts(p,sup,a?.resistance||0,fig)};}).filter(Boolean);};
const deskNow=()=>{const s=terminal.snapshot(),n=s.orders.filter(o=>+o.open>0).length;return terminal.isBusy()?'주문 응답 확인 중':!s.balance?'실계좌 조회 전':`${n?`미체결 ${n}건`:'미체결 없음'} · 체결 ${s.orders.filter(o=>+o.filled>0).length}건${s.updated?` · ${s.updated} 확인`:''}`;};
async function showBar(c,day){page('workspace');await select(c);const b=state.data[c]?.bars,i=day&&b?.findIndex(x=>x.t===day);if(i>0){setEngine('classic');chart.focus(b[Math.max(0,i-60)].t,b[Math.min(b.length-1,i+25)].t);}}
let boss=null,works=null,kpi=null,audit=null,trial=null,study=null;const staff=PartisanStaff.create({works:()=>works,faces:()=>looks.alive,hall:k=>hall?.open(k),hallPaint:()=>hall?.paint(),audit:()=>audit,checkup:()=>checkup,met:()=>takeMeetings(),found:id=>id==='value'?market?.facts()||{}:{다른매매법:(o=>({확인한종목:Object.keys(book).length,뜻:'우리 매매 기준이 아닌 자리. 지난결과가 100번보다 적으면 확률을 말하지 않음',후보:o.rows.slice(0,10).map(r=>({종목:r.name,현재가:r.price,자리:r.label,규칙:r.rule,지금:r.now,지난결과:r.edgeText,틀렸다고볼가격:r.stop}))}))(othersNow())},foundNow:id=>id==='value'?market?.now()||'':`다른 매매법 후보 ${othersNow().rows.length}종목`,valueBusy:()=>!!market?.busy(),study:()=>study,past:()=>past,kpi:()=>kpi,trial:()=>trial,share:()=>askCfg.account,trend,cost:id=>cost.run(id),pixels:looks.pixels,sprite:looks.sprite,lookOpen:looks.open,paintDepts:()=>depts?.paint(),bring:(id,t)=>depts?.bring(id,t),crewOf:id=>depts?.crewOf(id)||[],flows:()=>depts?.flows()||[],rows:deptRows,selected:()=>state.selected,deskNow,deskBusy:()=>terminal.isBusy(),
 deskFacts(){const s=terminal.snapshot();return !askCfg.account?'보유·잔고 보내기가 꺼져 있어 받지 못함':!s.balance?'실계좌 조회 전':{확인시각:s.updated,주문:s.orders.slice(0,30).map(o=>({종목:o.name||name(o.code),구분:`${o.credit?'신용 ':''}${o.side}`,주문가:o.price,주문수량:o.qty,체결:o.filled,미체결:o.open,상태:o.reject||(+o.open>0?'미체결':+o.canceled>0?'취소':+o.filled>0?'체결':'접수')}))};},bars:staffBars,themes:themesOf,themeSet,
 size(code,c){const h=holding(code),s=c.side==='매수'&&c.stop?E.sizeOrder({equity:equity(),cash:brokerCash(),price:c.entry,stop:c.stop,positions:heldPositions(),settings:state.settings}):{qty:0,reason:'손절 가격이 없어 수량을 계산하지 않습니다'};return {price:price(code),held:h?.qty||0,qty:account().balance?s.qty:0,reason:account().balance?s.reason:'계좌를 조회하면 수량을 계산합니다'};},
 order(code,c){const q=c.side==='매수'?staff.sizeOf(code,c).qty:0;terminal.prepare(code,c.entry,c.side==='매수'?'BUY':'SELL',q||'');page('terminal');notify('주문 내용을 확인하고 직접 검토 버튼을 누르세요.');},
 addWatch(code){if(state.watch.includes(code)){notify('이미 관심 종목입니다');return;}state.watch.unshift(code);save();renderWatch();notify(`${name(code)} · 관심 종목에 넣었습니다`);},patrol:()=>patrol,reviewCodes:()=>patrol.h.codes(),async dayLook(code,pre){const x=await patrol.h.look(code),d=state.data[code];if(!x||!d)return null;let i=d.bars.length-1;if(pre&&d.bars[i].t===now().day)i--;return {...x,bars:d.bars.slice(0,i+1),price:d.bars[i].c,prev:d.bars[i-1].c,sup:d.analysis[i]?.support||0,res:d.analysis[i]?.resistance||0,now:signsAt(d,i),was:signsAt(d,i-1)};},weekday:()=>![0,6].includes(new Date(Date.now()+324e5).getUTCDay()),fund(){const f=askCfg.account?PartisanPatrol.fund(patrol.h.fund()):null;return f?PartisanPatrol.fundText(f):'';},patrolSet(on){patrol.toggle(on);try{localStorage.setItem('partisan.patrol.on',on?'1':'0');}catch(_){}},request:bridge,escape:esc,money,name,notify,now,mode:()=>state.mode,connected:()=>state.connection.ok,ai:()=>aiPick(),need:AI_NEED,facts:staffFacts,scan:staffScan,scanToggle:()=>$('liveScanBtn').click(),scanRules:()=>$('screenSettings').click(),items:()=>state.master,last:c=>{const b=state.data[c]?.bars;return b?.length>1?[b.at(-2),b.at(-1)]:null;},caseFrom:x=>openCase(x.day,x.code,x.why),studied:()=>{if(state.selected&&['workspace','boss'].includes(state.page))renderChart();},chart:showBar,async go(to,id,press,code){if(to==='screener')screenView=id==='pastTitle'?'past':screenView==='past'?'live':screenView;page(to);if(code)await select(code);const el=$(id);if(!el)return;el.scrollIntoView({block:'center'});if(press&&!el.disabled&&!el.hidden)el.click();else if(press)notify('지금은 할 수 없습니다. 연결과 진행 중인 일을 확인하세요');else el.focus?.({preventScroll:true});},
 canTts:()=>!!state.connection.gemini,talkPick,askStream,tts:who=>t=>bridge('/ai/tts',{provider:'gemini',key:aiCfg().provider==='gemini'?aiCfg().key:'',text:t,voice:who}),chartVoiceOff:()=>voice.stop(),voice:v=>new VoiceTalk({notify,stop:v.stop||(()=>{}),tts:null,canStt:()=>!!state.connection.gemini,partial:v.partial,heard:v.heard,state:v.state,mouth:v.mouth,stt:async(audio,mime)=>(await bridge('/ai/stt',{provider:'gemini',audio,mime,hint:[...v.hint(),...[state.selected,...state.watch].filter(Boolean).slice(0,30).map(name),'회의','종목 발굴','수급','손절'].join(', ')})).text||''}),setup:async()=>({provider:(await aiPick()).provider,minValue:state.settings.minValue,signal:SG?SG.params(state.settings):{},rule:state.settings.rule,view:aiView()}),
 targets:()=>[['차트 종목',[state.selected]],['조건검색 포착',scan.rows.map(r=>r.code)],['조건에 가까움',scan.near().slice(0,10).map(r=>r.code)],['보유',holdings().map(q=>q.code)],['관심 종목',state.watch]]});
// 운용부: 전략 연구. 일봉 자료는 장이 닫혀 있고 다른 조회가 없을 때만 모음
study=PartisanStudy.create({store:localStorage,E,esc,notify,request:bridge,now,mode:()=>state.mode,connected:()=>state.connection.ok&&!link.lost,items:()=>S.universe(state.master),need:AI_NEED,cost:PartisanCost,rate:()=>cost.rate(),name,pick:id=>talkPick(id,['claude-fable-5-2',...TALK_AI]),
 closed(){const k=now(),d=new Date(Date.now()+324e5);if(k.min<940)d.setUTCDate(d.getUTCDate()-1);while([0,6].includes(d.getUTCDay()))d.setUTCDate(d.getUTCDate()-1);return d.toISOString().slice(0,10).replaceAll('-','');},
 quiet(){const k=now(),off=[0,6].includes(new Date(Date.now()+324e5).getUTCDay());return state.mode==='demo'||(off||k.min<520||k.min>=940)&&calls===0&&!state.scan&&!updating&&!terminal.isBusy();},
 report:(id,t)=>staff.report(id,t),visible:()=>!$('portfolioPage').hidden,changed:()=>depts?.paint(),adopted(){syncRule();if(state.connection.ok)bridge('/staff/duty',{rule:state.settings.rule}).catch(e=>notify('상시 근무에 새 기준을 전하지 못했습니다 · '+e.message));}});setInterval(()=>study.resume(),15000);
$('studyRoot').parentElement.addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(b){page('workspace');select(b.dataset.open);}});
// IT부: 같은 회의를 여러 AI 로 시험
trial=PartisanCompare.create({request:bridge,esc,notify,connected:()=>state.connection.ok,need:AI_NEED,pick:id=>talkPick(id),staff:()=>staff.inside,score:PartisanStaff.score,cost:PartisanCost,now:()=>now(),name,targets:()=>staff.inside.targets(),selected:()=>state.selected,visible:()=>!$('itPage').hidden,changed:()=>depts?.paint()});
// 성과: 확정된 일봉까지만 써서 지난 매매와 팀 KPI를 잼
kpi=PartisanKpi.create({diary:t=>works?.diary(t)||'',store:localStorage,request:bridge,escape:esc,now,weekday:()=>![0,6].includes(new Date(Date.now()+324e5).getUTCDay()),open:()=>marketOpen(now()),ready:()=>state.connection.ok&&!link.lost&&!updating&&!terminal.isBusy(),account,
 async load(code,done){const d=await loadCode(code,true);if(!d?.bars.length)return null;const bars=d.bars.filter(b=>b.t<=done);return {bars,support:i=>d.analysis[i]?.support||0,signal:i=>[d.analysis[i],d.analysis[i-1]].filter(a=>a?.buy).slice(0,1).map(a=>S.KIND[a.buy.kind])};},
 meetings:()=>staff.records(),loaded:()=>staff.ready(),fetch:()=>staff.fetch(),plans:()=>staff.plans(),feed:()=>staff.feed(),classify:PartisanStaff.classify,name,label:id=>staff.label(id),report:(id,t)=>staff.report(id,t),notify,changed:()=>{},visible:()=>!$('labPage').hidden});
$('kpiRun').addEventListener('click',()=>kpi.run(true));
// 성과평가부: 일의 순서마다 빠진 것과 추가할 일
audit=PartisanAudit.create({store:localStorage,escape:esc,now,weekday:()=>![0,6].includes(new Date(Date.now()+324e5).getUTCDay()),connected:()=>state.connection.ok,loaded:()=>staff.ready(),fetch:()=>staff.fetch(),meetings:()=>staff.records(),briefs:()=>staff.briefs(),notes:()=>staff.notes(),plans:()=>staff.plans(),deals:()=>kpi.deals(),classify:PartisanStaff.classify,split:PartisanEvidence.split,label:id=>staff.label(id),note:(w,t)=>staff.order(w,t),plan:t=>staff.addPlan(t),report:(id,t)=>staff.report(id,t),notify,busy:()=>staff.meeting(),visible:()=>!$('labPage').hidden});
accounts=PartisanAccounts.create({esc,money,notify,request:bridge,connected:()=>state.connection.ok,account,clients:()=>clients?.list()||[],enroll:x=>clients.enroll(x),go:()=>page('clients'),changed(){$('ownName').textContent=accounts.title();}});$('ownName').textContent=accounts.title();
clients=PartisanClients.create({esc,money,now,notify,account,pnl:()=>desk.pnl(),linked:c=>accounts.of(c),link:()=>accounts.link(),changed(){accounts.repaint();}});
// 사옥 아래 공용 메뉴
hall=PartisanHall.create({boss:()=>state.page==='boss',toBoss:()=>page('boss'),accounts:()=>accounts.over(),esc,name,price,money,shown:()=>!$('staffPage').hidden,
 facts(){const today=now().day,held=Object.fromEntries(holdings().map(q=>[q.code,{rate:Number.isFinite(+q.rate)?+q.rate:null,phase:state.data[q.code]?.analysis.at(-1)?.phase}])),seen=new Set(),decided=[];
  for(const m of staff.records()){if(!m.code||seen.has(m.code)||m.day<dayBack(PK.FRESH))continue;seen.add(m.code);if(m.decision)decided.push({code:m.code,meet:m.id,...m.decision});}
  const watch=watchRows(),scanned=scan.rows.map(r=>r.code),codes=new Set([...Object.keys(held),...watch.map(r=>r.code),...scanned]);
  return {watch,scan:scanned,held,decided,open:marketOpen(now()),agendas:state.agendas.filter(a=>a.status==='pending'&&a.day===today),risk:Object.fromEntries([...codes].map(c=>[c,state.data[c]?.bars?.length>60?PartisanBriefing.riskFacts(state.data[c].bars,state.data[c].bars.at(-1).value20):null]))};},
 sign(){const out=[],ask=staff.asks(),seen=new Set();if(ask)out.push({kind:'회의',title:`${ask.name} 회의`,text:'대표님 답을 기다리고 있습니다',act:'answer',v:'',go:'답하기'});
  for(const a of state.agendas)if(a.status==='pending'&&a.day===now().day)out.push({kind:a.side==='BUY'?'매수 검토':'매도 검토',title:name(a.code),text:(a.side==='BUY'&&boss?.cool()?`${staff.label('risk')}: ${boss.cool().n}번 잇달아 손실이라 쉬는 것을 권합니다. `:'')+a.reason,agenda:a.id});
  for(const m of staff.records()){if(!m.code||seen.has(m.code)||m.day<dayBack(3))continue;seen.add(m.code);if(!m.decision&&PartisanStaff.classify(m)==='괜찮음')out.push({kind:'회의 결과',title:name(m.code),text:`${m.at.slice(5,16)} 회의에서 괜찮음 · 매수할지 정하지 않음`,act:'record',v:m.id,go:'회의 보기'});}
  const wait={};for(const n of staff.notes())if(!n.on)(wait[n.who]=wait[n.who]||[]).push(n);for(const [who,l] of Object.entries(wait))out.push({kind:'교훈 승인',title:staff.label(who),text:`${l.length}건 · ${l[0].text}`,act:'staff',v:who,go:'읽고 정하기'});const n=checkup?.waiting();if(n)out.push({kind:'IT부 제안',title:'프로그램 고칠 점과 발전 방향',text:`${n}건`,act:'it',v:'',go:'읽고 정하기'});for(const id of ['chart','flow','risk','lead']){const t=staff.brings(id);if(t?.rank===3)out.push({kind:'면담 요청',title:`${staff.label(id)} · ${t.name}`,text:'의견이 빗나감. 왜 그런지 배우고 싶어 함',act:'lesson',v:id,go:'면담하기'});}for(const id of pay?.waiting()||[])out.push({kind:'인사',title:`${staff.label(id)} Lv ${pay.level(id)}`,text:pay.due(id),act:'pay',v:id,go:'정하기'});const move=works?.sign();if(move)out.push(move);return out;},
 act(kind,v){if(kind==='meet'){hall.open('meet');staff.pick(v);$('staffRun').click();}else if(kind==='answer'){hall.open('meet');$('bossAsk').scrollIntoView({block:'center'});}else if(kind==='record'){hall.open('meet');staff.show1(v);$('staffMeeting').scrollIntoView({block:'start'});}else if(kind==='staff')staff.inside.open(v);
  else if(kind==='closing')page('closing');else if(kind==='it')page('it');else if(kind==='lesson')staff.meet1(v);else if(kind==='pay')depts.show1(v);else if(kind==='ticket'){const m=staff.records().find(x=>x.id===v);if(m?.decision)staff.toOrder(m);}}});
past=PartisanPast.create({esc,request:bridge,connected:()=>state.connection.ok,visible:()=>document.hidden?'':state.page==='screener'&&screenView==='past'?'past':state.page==='risk'?'risk':'',changed:()=>hall?.paint()});setInterval(()=>past.load(),3000);
market=PartisanMarket.create({P:PK,request:bridge,connected:()=>state.connection.ok,busy:()=>terminal.isBusy()||state.scan,esc,name,money,notify,now,price,visible:()=>['mood','research','boss'].includes(state.page),report:(id,t)=>staff.report(id,t),watched:c=>state.watch.includes(c),changed:()=>{if(state.filter==='picks')renderWatch();if(state.page==='mood')works?.paint();if(state.page==='boss')boss?.paint();}});
const music=PartisanMusic.create({esc,notify,playing:x=>depts?.house()?.music(x)});let furnish=null;addEventListener('partisan-house',()=>queueMicrotask(()=>{const house=depts.house();house.music(music.playing());furnish=PartisanHousedit.create({host:$('hqFloors'),bar:$('houseEdit'),house,notify,esc,names:depts.seatNames});}));$('textHouse').addEventListener('click',()=>{texts.done();if(state.page!=='staff')page('staff');if(!furnish)return notify('사옥 그림을 아직 불러오지 못했습니다');depts.outside(false);furnish.open();});
depts=PartisanDepts.create({works:()=>works,pay:()=>pay,music:()=>music.open(),hall:k=>hall?.open(k),market,trend,staff:staff.inside,pixels:looks.pixels,sprite:looks.sprite,selected:()=>state.selected,lookOpen:looks.open,esc,notify,request:bridge,askStream,ai:()=>aiPick(),need:AI_NEED,connected:()=>state.connection.ok,goto:page,rows:deptRows,refresh:c=>loadCode(c),codes:()=>[...new Set(patrol.h.codes())],name,money,fund(){const f=PartisanPatrol.fund(patrol.h.fund());return f?PartisanPatrol.fundText(f):'';},flowSum:PartisanBriefing.flowSum,now});
// ── AI 대화 — 차트 옆 대화창(글·음성). 종목마다 이어 가고, 지금 보는 차트 화면·봉·지표를 같이 보냄. 차트 설정은 바꿀 수 있지만 주문은 하지 않음
const ASK_KEY='partisan.v2.ask',ASKCFG_KEY='partisan.v2.askcfg';let askCtrl=null,askLive=null;
const askCfg=(()=>{let d={};try{d=JSON.parse(localStorage.getItem(ASKCFG_KEY)||'{}')||{};}catch(_){}return {provider:['gemini','claude'].includes(d.provider)?d.provider:'',voice:d.voice==='gemini'?'gemini':'browser',screen:d.screen!==false,account:d.account!==false};})();
// 연결된 AI 고르기 — 따로 고르지 않았으면 Gemini(무료 등급) 먼저
async function aiPick(){const c=state.connection,own=aiCfg();if(c.ok&&!c.ai&&!c.gemini){try{const h=await bridge('/health');c.ai=!!h.ai;c.gemini=!!h.gemini;}catch(_){}}
 const has={gemini:!!c.gemini||own.provider==='gemini'&&!!own.key,claude:!!c.ai||own.provider==='claude'&&!!own.key};
 const provider=has[askCfg.provider]?askCfg.provider:has.gemini?'gemini':'claude',mine=own.provider===provider&&own.key;
 return {provider,key:mine?own.key:'',model:mine?own.model:provider==='claude'?AI_MODEL.claude:'',ready:has[provider],has};}
const asks=(()=>{try{return JSON.parse(localStorage.getItem(ASK_KEY)||'{}')||{};}catch(_){return {};}})();
const askList=code=>Array.isArray(asks[code])?asks[code]:[];
function aiHide(f){if(f&&!askCfg.account){f.보유='사용자가 보내지 않음';f.계좌='사용자가 보내지 않음';}return f;}
function askSave(code,list){delete asks[code];if(list.length)asks[code]=list.slice(-20);for(const k of Object.keys(asks).slice(0,-20))delete asks[k];try{localStorage.setItem(ASK_KEY,JSON.stringify(asks));}catch(_){}}
function sideTab(k){if(k!=='ask')voice.stop();$('infoPane').hidden=k!=='info';desk.show(k==='info');$('decisionBody').hidden=k!=='decide';$('askPane').hidden=k!=='ask';$('workspacePage').classList.toggle('asking',k==='ask');document.querySelectorAll('[data-side2]').forEach(b=>b.classList.toggle('active',b.dataset.side2===k));if(k==='ask'){askShow();if(!voice.on&&innerWidth>980)$('askInput').focus();askSetup();}}
async function askSetup(){const c=await aiPick(),el=$('askProvider');el.hidden=!(c.has.gemini&&c.has.claude);el.value=c.provider;$('askVoice').querySelector('[value=gemini]').disabled=!c.has.gemini;$('askVoice').value=c.has.gemini?askCfg.voice:'browser';$('askScreen').checked=askCfg.screen;$('askAccount').checked=askCfg.account;}
function askShow(){if($('askPane').hidden)return;const code=state.selected,list=askList(code),el=$('askLog');$('askWho').textContent=code?name(code):'종목 없음';
 el.innerHTML=(list.length||askLive?.code===code?'':'<div class="ask-quick">'+['지금 자리 어때?','어디서 사고 어디서 자르면 좋아?','30분봉으로 바꿔서 봐 줘','뉴스 영향 있어?'].map(q=>`<button data-askq="${q}">${q}</button>`).join('')+'</div>')
  +list.map((m,i)=>`<div class="ask-msg ${m.role==='user'?'me':''}${m.error?' error':''}">${esc(m.text)}${m.did?`<div class="ask-did">${m.did.map(esc).join('<br>')}${i===list.length-1&&askUndo?.code===code?'<button data-ask-undo="1">되돌리기</button>':''}</div>`:''}</div>`).join('')+(askLive?.code===code?`<div class="ask-msg" id="askNow">${esc(askLive.text)||'<span class="muted">생각하는 중…</span>'}</div>`:'');
 el.scrollTop=el.scrollHeight;$('askStop').hidden=!askLive;$('askSend').hidden=!!askLive;}
function askClear(){if(askLive)return;askSave(state.selected,[]);askUndo=null;askShow();}
function askFacts(code){const f=aiFacts(code)||{종목:name(code),코드:code};delete f.최근30봉;aiHide(f);const v=view(code),bars=(v.bars||[]).slice(-60);
 f.보는차트={주기:IN.tfName(state.tf),차트:state.engine==='tv'?'TradingView':'분석 차트',봉:{열:'시각,시가,고가,저가,종가,거래량',값:bars.map(b=>[b.t,b.o,b.h,b.l,b.c,b.v])},
  지표:v.bars?.length?cfg.ind.filter(x=>x.on&&x.k!=='mesh').map(x=>`${IN.label(x)}: ${IN.compute(v.bars,x).filter(l=>!l.bar).map(l=>l.v.at(-1)==null?'-':+l.v.at(-1).toFixed(2)).join(' / ')}`):[],
  지표설정:cfg.ind.map(({id,k,p,c,w,on})=>({id,k,p,c,w,on})),지표종류:Object.fromEntries(Object.entries(IN.DEFS).map(([k,d])=>[k,`${d.name}(${d.p.map(x=>x[0]).join(',')})`])),모양:cfg.style,가격선:tv?.priceLines(code)||[]};
 f.지금시각=now().text;return f;}
// 지금 보이는 차트를 그림으로 (가로 1280 이하 JPEG)
function chartShot(){try{if(!askCfg.screen||state.page!=='workspace')return null;const src=state.engine==='tv'?tv?.shot(!askCfg.account):$('chart');if(!src?.width||!view().bars?.length)return null;const k=Math.min(1,1280/src.width),c=document.createElement('canvas');c.width=Math.round(src.width*k);c.height=Math.round(src.height*k);const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,c.width,c.height);g.drawImage(src,0,0,c.width,c.height);return {mime:'image/jpeg',data:c.toDataURL('image/jpeg',.82).split(',')[1]};}catch(_){return null;}}
// 답 끝의 <<실행>>[…]<</실행>> 을 떼어 냄. 아직 덜 온 조각도 화면에 보이지 않게 함
function askSplit(t){const i=t.indexOf('<<');if(i<0)return {text:t.replace(/<$/,''),acts:[]};let acts=[];const m=t.match(/<<\s*실행\s*>>([\s\S]*?)(<<|$)/);if(m)try{const a=JSON.parse(m[1].trim());acts=(Array.isArray(a)?a:[a]).slice(0,12);}catch(_){}return {text:t.slice(0,i).trim(),acts};}
let askUndo=null;const findCode=q=>{q=String(q||'').trim();const n=PartisanStaffTalk.sound;if(/^[0-9A-Z]{6}$/.test(q))return q;if(!q)return null;const all=[...state.master,...state.watch.map(c=>({code:c,name:name(c)}))];return (all.find(x=>n(x.name)===n(q))||all.filter(x=>n(x.name).startsWith(n(q))).sort((a,b)=>a.name.length-b.name.length)[0])?.code||null;};
// 차트 보기 설정만 바꿈. 목록에 없는 명령(주문 등)은 무시
async function askRun(acts,code){const did=[];let next=null,touched=false;const undo={code,cfg:JSON.stringify(cfg),tf:state.tf,engine:state.engine,lines:tv?.priceLines(code)||[]};
 for(const a of acts){if(!a||typeof a!=='object')continue;const x=cfg.ind.find(q=>q.id===a.id);
  if(a.do==='봉'){const tf=IN.parseTf(a.tf);if(tf){if(IN.isMinute(tf)&&!TF_LIST.includes(tf))tfPrefs.mine=[tf,...tfPrefs.mine.filter(q=>q!==tf)].slice(0,4);await changeTf(tf);did.push(state.tf===tf?`봉 주기 ${IN.tfName(tf)}`:`${IN.tfName(tf)} 자료 없음`);}}
  else if(a.do==='차트'&&['tv','classic'].includes(a.engine)){setEngine(a.engine);did.push(state.engine==='tv'?'TradingView 차트':'분석 차트');}
  else if(a.do==='지표추가'&&Object.hasOwn(IN.DEFS,a.k)&&cfg.ind.length<IN.MAX){const q=IN.make(a.k,{p:a.p,c:a.c,w:a.w});cfg.ind.push(q);touched=true;did.push(`지표 추가 ${IN.label(q)}`);}
  else if(a.do==='지표변경'&&x){const q=IN.make(x.k,{...x,p:a.p||x.p,c:a.c||x.c,w:a.w||x.w,on:typeof a.on==='boolean'?a.on:x.on});cfg.ind[cfg.ind.indexOf(x)]=q;touched=true;did.push(`${IN.label(q)}${q.on?' 변경':' 숨김'}`);}
  else if(a.do==='지표삭제'&&x){cfg.ind.splice(cfg.ind.indexOf(x),1);touched=true;did.push(`지표 삭제 ${IN.label(x)}`);}
  else if(a.do==='모양'&&a.set){cfg=IN.clean({...cfg,style:{...cfg.style,...a.set}});touched=true;did.push('차트 모양 변경');}
  else if(a.do==='선'&&tv&&+a.price>0){if(state.engine!=='tv')setEngine('tv');tv.setPriceLines(code,[...tv.priceLines(code),Math.round(+a.price)]);did.push(`가격선 ${money(+a.price)}`);}
  else if(a.do==='선삭제'&&tv){const p=Math.round(+a.price),left=tv.priceLines(code).filter(q=>q!==p);tv.setPriceLines(code,left);did.push(`가격선 ${money(p)} 삭제`);}
  else if(a.do==='종목'){const c=findCode(a.name);if(c){next={code:c,ask:String(a.ask||'').slice(0,500)};did.push(`종목 ${name(c)}`);}else did.push(`'${String(a.name||'').slice(0,20)}' 종목을 찾지 못함`);}}
 if(touched)applyCfg();if(did.length&&!next)askUndo=undo;return {did,next};}
async function askUndoRun(){const u=askUndo;if(!u)return;askUndo=null;cfg=IN.clean(JSON.parse(u.cfg))||cfg;applyCfg();tv?.setPriceLines(u.code,u.lines);if(state.engine!==u.engine)setEngine(u.engine);if(state.tf!==u.tf)await changeTf(u.tf);askShow();notify('차트를 되돌렸습니다');}
// AI 답을 만들어지는 대로 받음. piece: 새로 온 조각, 돌려주는 값은 {text, model}
async function askStream(body,piece,signal){const n=state.connection;if(!n.token)throw Error('시세를 먼저 연결하세요');const r=await fetch(n.url+'/ai/ask',{method:'POST',signal,headers:{'Content-Type':'application/json','X-Bridge-Token':n.token},body:JSON.stringify({...withCompany(body),stream:true})});
 if(!r.headers.get('content-type')?.includes('event-stream')){const d=await r.json();if(!r.ok||!d.text)throw Error(d.error||'답을 받지 못했습니다');return d;}
 const reader=r.body.getReader(),dec=new TextDecoder();let buf='';
 while(true){const {value,done}=await reader.read();if(done)throw Error('답이 중간에 끊겼습니다. 다시 물어보세요');buf+=dec.decode(value,{stream:true});let i;while((i=buf.indexOf('\n\n'))>=0){const line=buf.slice(0,i);buf=buf.slice(i+2);if(!line.startsWith('data: '))continue;const m=JSON.parse(line.slice(6));if(m.error)throw Error(m.error);if(m.done)return m;if(m.d)piece(m.d);}}}
// 직원과 음성 대화에 쓸 AI. 고르지 않았으면 Claude 가 연결된 경우 가장 싼 모델, 아니면 Gemini
const TALK_AI=['claude-haiku-5-5','claude-sonnet-5-6','claude-opus-5-6','gemini'];
async function talkPick(v,list=TALK_AI){const c=await aiPick(),own=aiCfg(),ok=list.filter(x=>x==='gemini'?c.has.gemini:c.has.claude),id=ok.includes(v)?v:ok[0]||'',provider=id==='gemini'?'gemini':'claude';return {id,ok,provider,key:own.provider===provider?own.key:'',model:provider==='claude'?id:own.provider==='gemini'&&own.key?own.model:'',ready:!!id,tts:c.has.gemini};}
async function askSend(text,opt={}){const code=state.selected,q=String(text??$('askInput').value).trim().slice(0,2000);if(!q||askLive)return;if(!code){notify('종목을 먼저 고르세요');voice.stop();return;}
 if(opt.again)voice.said=0;
 const talk=voice.on,past=askList(code).filter(m=>!m.error).map(({role,text,did})=>({role,text:text+(did?`\n(화면에서 바꾼 것: ${did.join(', ')})`:'')})),list=[...askList(code),{role:'user',text:q}];askSave(code,list);$('askInput').value='';askUndo=null;
 const done=m=>{askLive=null;askCtrl=null;askSave(code,[...list,m]);askShow();};const ctrl=askCtrl=new AbortController();askLive={code,text:''};askShow();
 const finish=async full=>{const {text:t,acts}=askSplit(full),r=acts.length?await askRun(acts,code):{did:[]};done({role:'assistant',text:t||(r.did.length?'바꿨습니다.':'답이 비어 있습니다'),...(r.did.length?{did:r.did}:{})});
  if(r.next){await select(r.next.code);askShow();if(r.next.ask&&!opt.again&&state.selected===r.next.code&&(!talk||voice.on)){askSend(r.next.ask,{again:true});return;}}
  if(talk)voice.feed(t||'바꿨습니다.',true);};
 try{if(!state.connection.ok)throw Error('시세 연결 후 물어볼 수 있습니다');const c=await aiPick();if(!c.ready)throw Error(AI_NEED);
  const facts=askFacts(code),image=chartShot();try{facts.뉴스=((await aiLoadNews(code)).items||[]).map(x=>`${x.at?new Date(x.at).toISOString().slice(0,10):''} ${x.title}`);}catch(_){}
  let raw='';const end=await askStream({purpose:'lens_ask',question:q,facts,history:past,fast:talk,provider:c.provider,key:c.key,model:c.model,...(image?{image}:{})},d=>{raw+=d;askLive.text=askSplit(raw).text;const el=$('askNow');if(el&&state.selected===code){const stick=$('askLog').scrollHeight-$('askLog').scrollTop-$('askLog').clientHeight<60;el.textContent=askLive.text;if(stick)$('askLog').scrollTop=$('askLog').scrollHeight;}if(talk)voice.feed(raw.includes('<<')?askLive.text+'\n':askLive.text);},ctrl.signal);
  $('askMeta').textContent=end.model||'';log('AI 질문',code,q.slice(0,80));await finish(end.text);}
 catch(e){const cut=e.name==='AbortError';done(cut?{role:'assistant',text:(askLive?.text||'')+'\n(중지함)'}:{role:'assistant',text:e.message,error:true});if(talk&&!cut)voice.feed(e.message,true);}}
$('askInput').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();askSend();}});
$('askSet').addEventListener('change',()=>{askCfg.provider=$('askProvider').hidden?askCfg.provider:$('askProvider').value;askCfg.voice=$('askVoice').value;askCfg.screen=$('askScreen').checked;askCfg.account=$('askAccount').checked;try{localStorage.setItem(ASKCFG_KEY,JSON.stringify(askCfg));}catch(_){}voice.h.tts=askTts();});
// ── 음성 대화
const askTts=()=>askCfg.voice==='gemini'&&(state.connection.gemini||aiCfg().provider==='gemini'&&aiCfg().key)?t=>bridge('/ai/tts',{provider:'gemini',key:aiCfg().provider==='gemini'?aiCfg().key:'',text:t,voice:'Achird'}):null;
const voice=new VoiceTalk({notify,stop:()=>askCtrl?.abort(),tts:null,canStt:()=>!!state.connection.gemini,partial:t=>$('voiceText').textContent=t.length>42?'…'+t.slice(-42):t,
 heard:t=>{if(askLive){askCtrl?.abort();setTimeout(()=>askSend(t),50);}else askSend(t);},
 stt:async(audio,mime)=>(await bridge('/ai/stt',{provider:'gemini',audio,mime,hint:[state.selected,...holdings().map(q=>q.code),...state.watch].filter(Boolean).slice(0,30).map(name).concat(['분봉','일봉','이평선','그물망','볼린저밴드','거래량','신용','손절','눌림','돌파']).join(', ')})).text||'',
 state:s=>{const on=s!=='off';$('voiceBar').hidden=!on;$('voiceBar').dataset.state=s;$('voiceState').textContent={listen:'듣는 중',think:'생각하는 중',speak:'말하는 중'}[s]||'';$('voiceCut').hidden=!['think','speak'].includes(s);$('askVoiceBtn').textContent=on?'음성 끝내기':'음성 대화';$('voiceBtn').classList.toggle('active',on);}});
async function voiceToggle(){if(voice.on){voice.stop();return;}if(!state.selected){notify('종목을 먼저 고르세요');return;}if(!state.connection.ok){notify('시세 연결 후 쓸 수 있습니다');return;}
 staff.hangUp();voice.h.tts=askTts();voice.start();if(!voice.on)return;sideTab('ask');if(innerWidth<=980)$('askPane').scrollIntoView({block:'end'});const c=await aiPick();if(!c.ready)voice.stop(AI_NEED);}
// 정밀 신호 (app/signals.js): 조건별 수치 · 진입/손절/목표 · 신호별 성적표
const SG=window.PartisanSignals,SIG_KEY='partisan.v2.sigreport';
let sigReport=(()=>{try{const r=JSON.parse(localStorage.getItem(SIG_KEY)||'null');return r&&SG&&r.version===SG.VERSION?r:null;}catch(_){return null;}})();
const sgn=(v,d=2)=>v==null||!Number.isFinite(v)?'—':(v>=0?'+':'')+v.toFixed(d);
function sigFresh(){return !!sigReport&&sigReport.key===SG.key(state.settings)&&sigReport.minValue===state.settings.minValue;}
function sigStat(id){if(!sigReport)return '';if(!sigFresh())return '조건이 바뀌어 성적표 다시 계산 필요';if(id==='EXIT'){const x=sigReport.exit;return x?.n?`과거 ${x.n}회 · 10일 뒤 평균 ${sgn(x.r10,1)}% (평소 ${sgn(x.base,1)}%) · ${x.down.toFixed(0)}% 하락`:'과거 표본 없음';}
 const st=sigReport.rules?.[id];return st?.n?`과거 ${st.n}건 · 승률 ${st.win.toFixed(0)}% · 평균 ${sgn(st.avgRc)}R(이자 포함) · ${st.verdict}`:'과거 표본 없음';}
// 매매 기준 (app/rule.js). 조건검색·안건·차트 표시와 같은 판정
function ruleSection(d,i,historical){const a=d.analysis[i],c=R.check(d.bars,i,state.settings.rule),head=`<h3>매매 기준<small>${esc(state.ruleName)}</small></h3>`;
 if(!c)return `<section class="decision-section sig-box">${head}<p class="small-note">가격이 끊기지 않은 251일 이상 시세 필요</p></section>`;
 const thin=c.signal&&!a.signal;
 return `<section class="decision-section sig-box">${head}<div class="sig${a.signal?' hit':''}" data-rule><div class="sig-head"><b>${a.signal?S.KIND[a.buy.kind]:c.wait?'지지 확인 기다림':'매수 신호 없음'}</b><span>${c.met}/${c.n}</span></div>
  <ul>${c.conds.map(x=>`<li class="${x.ok?'ok':''}"><i>${x.ok?'✓':x.ok===null?'?':'·'}</i><span>${esc(x.label)}</span><em>${esc(x.value)}</em></li>`).join('')}${thin?`<li><i>·</i><span>설정한 평균 거래대금 ${state.settings.minValue}억 이상</span><em>${d.bars[i].value20.toFixed(0)}억</em></li>`:''}</ul>
  ${a.signal?`<div class="sig-px"><span>손절 <b>${money(a.buy.stop)}</b></span><span>${c.ma}일선 <b>${money(c.line)}</b> 종가 이탈 시 매도</span></div>${historical?'':'<button class="button full" data-rule-ticket="1">이 신호로 매수 주문창</button>'}`:''}</div></section>`;}
function ruleTicket(){const v=activeAnalysis(),q=v?.a.buy;if(!q){notify('매매 기준에 맞지 않습니다');return;}
 const px=price(state.selected),z=px>q.stop?E.sizeOrder({equity:equity(),cash:brokerCash(),price:px,stop:q.stop,positions:heldPositions(),settings:state.settings}):null;
 terminal.prepare(state.selected,px,'BUY',z?.qty||'');page('terminal');log('주문창 이동',state.selected,`매매 기준 ${S.KIND[q.kind]} · 손절 ${money(q.stop)}`);notify(`${S.KIND[q.kind]} · 손절 ${money(q.stop)}원 기준 수량`);}
function ruleFacts(code){const v=currentAnalysis(code),c=v&&R.check(v.d.bars,v.i,state.settings.rule);if(!c)return null;const [on,...list]=c.conds,row=x=>`${x.label} (${x.value})`;
 return {이름:state.ruleName,매수신호:v.a.signal?S.KIND[v.a.buy.kind]:c.wait?'없음 · 지지 확인 기다림':'없음','200일상단':/남음/.test(on.value)?'아래':on.value,맞는조건:list.filter(x=>x.ok).map(row),안맞는조건:list.filter(x=>x.ok===false).map(row),...(v.a.signal?{손절:Math.round(v.a.buy.stop)}:{}),운용:c.run};}
function ruleLine(code){const v=currentAnalysis(code),c=v&&R.check(v.d.bars,v.i,state.settings.rule);if(!c)return '';const no=c.conds.filter(x=>x.ok===false).map(x=>x.label);return `매매 기준 ${c.met}/${c.n}${no.length?` · 안 맞음: ${no.slice(0,3).join(', ')}${no.length>3?` 외 ${no.length-3}개`:''}`:''}`;}
// 직원 보고용: 매수 신호는 매매 기준, 이탈 신호는 signals.js
const signsAt=(d,i)=>{const a=d.analysis[i],ex=SG?.check(d.bars,i,state.settings)?.items[2];return {items:[{id:'BUY',hit:!!a?.buy,name:a?.buy?`매매 기준 ${S.KIND[a.buy.kind]}`:'매매 기준',entry:d.bars[i].c,stop:a?.buy?.stop},...(ex?[ex]:[])]};};
function signalSection(d,i){const s=SG?.check(d.bars,i,state.settings)?.items[2];if(!s)return '';
 return `<section class="decision-section sig-box"><h3>이탈 신호<button class="text-button" data-sig-params="1">조건 수치</button></h3><div class="sig exit${s.hit?' hit':''}" data-sig="EXIT"><div class="sig-head"><b>${s.name}</b><span>${s.hit?'발생':'없음'}</span></div>
  <ul>${s.conds.map(x=>`<li class="${x.ok?'ok':''}"><i>${x.ok?'✓':'·'}</i><span>${esc(x.label)}</span><em>${esc(x.value)}</em></li>`).join('')}</ul>${sigReport?`<div class="sig-stat">${sigStat('EXIT')}</div>`:''}</div></section>`;}
function sigFacts(code){const v=currentAnalysis(code),s=v&&SG?.check(v.d.bars,v.i,state.settings)?.items[2];if(!s)return null;
 return {[s.name]:{발생:s.hit,조건:s.conds.map(x=>`${x.ok?'O':'X'} ${x.label}: ${x.value}`),과거성적:sigStat('EXIT')||'미계산'},최근발생:SG.scan(v.d.bars,state.settings).filter(x=>x.id==='EXIT').slice(-4).map(x=>x.t)};}
async function runSignalReport(){const btn=$('sigReportBtn');btn.disabled=true;$('sigReportBody').innerHTML='<div class="empty-note">계산 중…</div>';
 try{const codes=[...new Set([...Object.keys(state.data),...await cachedUniverse().catch(()=>[])])].slice(0,800),series=[];
  for(const code of codes){const d=state.data[code];const bars=d?.bars?.length?d.bars:(await cached(code))?.bars;if(bars?.length>=90)series.push({code,bars:bars.map(b=>({t:b.t,o:b.o,h:b.h,l:b.l,c:b.c,v:b.v}))});}
  if(!series.length)throw Error('계산할 일봉이 없습니다. 조건검색으로 전체 시장을 한 번 불러오세요');
  sigReport=await runResearch(series,'signals');try{localStorage.setItem(SIG_KEY,JSON.stringify(sigReport));}catch(_){}
  log('신호 성적표','',`${sigReport.codes}종목`);renderSigReport();renderDecision();}
 catch(e){$('sigReportBody').innerHTML=`<div class="error">${esc(e.message)}</div>`;}finally{btn.disabled=false;}}
function renderSigReport(){const el=$('sigReportBody');if(!el||!SG)return;if(!sigReport){el.innerHTML='<div class="empty-note">아직 계산하지 않았습니다. 저장된 일봉 전체로 신호마다 과거 성적을 냅니다.</div>';return;}
 const r=sigReport,P=r.params,row=(id,st)=>{const c=st.verdict==='검증 통과'?'pass':st.verdict==='검증 실패'?'fail':'';return `<tr><td><b>${SG.RULES[id].name}</b><small>${esc(SG.RULES[id].desc)}</small></td><td>${st.n||0}</td><td>${st.n?st.win.toFixed(0)+'%':'—'}</td><td>${sgn(st.avgR)}R</td><td>${sgn(st.avgRc)}R</td><td>${st.pf?st.pf.toFixed(2):'—'}</td><td>${st.n?'−'+st.mdd.toFixed(1)+'R':'—'}</td><td>${st.n?st.hold.toFixed(1)+'일':'—'}</td><td>${st.is?.n||0}건 ${sgn(st.is?.avgRc)}R</td><td>${st.oos?.n||0}건 ${sgn(st.oos?.avgRc)}R</td><td class="verdict ${c}">${st.verdict}</td></tr>`;};
 const x=r.exit||{};
 el.innerHTML=`${sigFresh()?'':'<div class="historical-banner">조건 수치나 거래대금 기준이 바뀌었습니다. 아래 결과는 이전 조건 기준입니다. 다시 계산하세요.</div>'}<p class="small-note">거래량 돌파와 추세 눌림 재개는 지금 매수 기준에 쓰지 않습니다. 매매 기준의 성적은 전략 연구에서 봅니다.</p><p class="small-note">${r.codes}종목 · 앞 70% / 뒤 30% 경계 ${r.cut?date(r.cut):'—'} · ${new Date(r.at).toLocaleString('ko-KR')}</p>
 <div class="table-scroll"><table class="sig-table"><thead><tr><th>진입 신호</th><th>표본</th><th>승률</th><th>평균 R</th><th>이자 포함</th><th>손익비</th><th>최대 낙폭</th><th>평균 보유</th><th>앞 70%</th><th>뒤 30%</th><th>판정</th></tr></thead><tbody>${['BRK','PB'].map(id=>row(id,r.rules[id])).join('')}</tbody></table></div>
 <div class="table-scroll"><table class="sig-table"><thead><tr><th>이탈 신호</th><th>발생</th><th>10일 뒤 평균</th><th>평소 10일 평균</th><th>10일 뒤 하락 비율</th><th>10일 안 최저 평균</th></tr></thead><tbody><tr><td><b>${SG.RULES.EXIT.name}</b><small>${esc(SG.RULES.EXIT.desc)}</small></td><td>${x.n||0}</td><td>${sgn(x.r10,1)}%</td><td>${sgn(x.base,1)}%</td><td>${x.n?x.down.toFixed(0)+'%':'—'}</td><td>${sgn(x.worst,1)}%</td></tr></tbody></table></div>
 <p class="small-note">R = 진입가와 손절가 차이. 평균 +0.3R이면 1회 위험 10만 원일 때 평균 3만 원. 판정은 앞·뒤 기간 모두 이자 포함 평균 R이 0보다 클 때만 통과(표본 ${P.minTrades}건, 뒤 기간 ${P.minOos}건 이상).</p>
 <p class="small-note">규칙: 손절 ${P.stopAtr} ATR(눌림은 눌림 저점 − ${P.pbStopAtr} ATR) · +1R 도달 뒤 본전 손절 · 추세 이탈 신호면 다음 날 시가 청산 · 최대 ${P.maxHold}거래일 · 목표 표시 ${P.targetR}R</p>
 <p class="small-note">${r.limits.map(esc).join(' · ')}</p>`;}
// 신호 조건 수치 설정 — 바꾸면 판단·차트·성적표·AI 근거에 같이 적용
function sigParamsFill(q){$('sigFields').innerHTML=Object.entries(SG.FIELDS).map(([k,[label,lo,hi,unit]])=>`<label>${label} <small>${unit} · 기본 ${SG.P[k]}</small><input name="${k}" type="number" value="${q[k]}" min="${lo}" max="${hi}" step="${['brkLook','pbLook','exitLook','maxHold'].includes(k)?1:.05}" required></label>`).join('');sigPreview();}
function sigParamsDialog(){if(!SG)return;sigParamsFill(SG.params(state.settings));$('signalDialog').showModal();}
function sigFormValues(){const out={};for(const i of $('sigFields').querySelectorAll('input'))out[i.name]=Number(i.value);return out;}
function sigPreview(){const d=state.data[state.selected],el=$('sigPreview');if(!d?.bars?.length){el.textContent='';return;}
 const cur={...state.settings},next={...state.settings,signal:sigFormValues()},from=d.bars.length-250,count=st=>{const c={BRK:0,PB:0,EXIT:0};for(const x of SG.scan(d.bars,st))if(x.i>=from)c[x.id]++;return c;},a=count(cur),b=count(next);
 el.innerHTML=`${esc(name(state.selected))} 최근 250일 발생 횟수 — ${['BRK','PB','EXIT'].map(id=>`${SG.RULES[id].name} <b>${a[id]}→${b[id]}</b>`).join(' · ')}`;}
function brokerSync(){const bal=account().balance,held=holdings();if(bal){let added=false;for(const q of held)if(!state.watch.includes(q.code)){state.watch.push(q.code);added=true;}
  for(const c of Object.keys(state.track))if(!held.some(q=>q.code===c))delete state.track[c];
  if(added){save();for(const q of held)if(!state.data[q.code]&&state.connection.ok)loadCode(q.code).then(()=>{renderWatch();if(q.code===state.selected)renderChart();}).catch(()=>{});}
  if(!state.selected&&held.length)select(held[0].code);}
 renderWatch();updateTrade();if(state.page==='portfolio')renderPortfolio();else $('agendaCount').textContent=state.agendas.filter(a=>a.status==='pending').length;desk.orders();}
function tradeLines(code){const out=[],q=holding(code);if(q?.avg>0)out.push({price:+q.avg,title:`보유 평균 ${money(q.qty)}주`,color:'#f0a83a',width:2});
 for(const l of q?.lots||[])if(l.credit&&q.lots.length>1&&l.avg>0)out.push({price:+l.avg,title:`신용 ${money(l.qty)}주 · 만기 ${l.due?l.due.slice(4,6)+'/'+l.due.slice(6,8):'—'}`,color:'#c77dff',style:3});
 for(const o of account().orders||[]){const sell=/매도|SELL/i.test(o.side);if(o.code===code&&+o.open>0&&+o.price>0)out.push({price:+o.price,title:`${sell?'매도':'매수'} 대기 ${money(o.open)}주`,color:sell?'#3d8bfd':'#f04452',style:2});}
 for(const a of desk.alerts())if(a.code===code)out.push({price:a.price,title:`알림 ${a.dir==='up'?'이상':'이하'}`,color:'#8c8c8c',style:1});
 return out;}
function updateTrade(){desk.paint();const code=state.selected,q=holding(code),chip=$('holdingChip');chip.hidden=!q;if(q){chip.textContent=`보유 ${money(q.qty)}주${q.creditQty?` (신용 ${money(q.creditQty)})`:''} · 평균 ${money(q.avg)}원 · ${Number.isFinite(+q.rate)?(+q.rate>0?'+':'')+(+q.rate).toFixed(2)+'%':'—'}`;chip.className='holding-chip '+(+q.pnl>=0?'up':'down');}
 $('chartSell').disabled=!!account().balance&&!q;tv?.setTrades(tradeLines(code));}
function clockTick(){$('observerStatus').textContent=state.monitor?'전략 감시 중 · 자동 매매 꺼짐':'전략 감시 대기 · 자동 매매 꺼짐';const k=now();$('clock').textContent=`KST ${k.text} · ${state.mode==='demo'?'데모 시세':'KRX'}`;}
let ticks=0;setInterval(()=>{ticks++;if(!document.hidden&&state.connection.ok&&!terminal.isBusy()&&(state.page==='terminal'||ticks%2===0))terminal.refresh();},30000);   // 잔고·미체결은 조회만 (주문 화면 30초, 그 밖 60초)
setInterval(clockTick,1000);setInterval(()=>{const k=now();if(state.monitor&&k.min>=540&&k.min<930)evaluateAll();},60000);
async function init(){load();loadUi();try{const m=JSON.parse(localStorage.getItem('krx.bb200.master')||'null');if(m)setMaster(m);}catch(_){}
 loadScreener();scan.load();renderScreener();clockTick();renderWatch();renderChart();renderPortfolio();renderLab();
 {let at='';try{at=sessionStorage.getItem('partisan.page')||'';}catch(_){}page($(at+'Page')?at:'staff');}
 for(const code of state.watch){const r=await cached(code);if(r)installData(code,r);}renderWatch();renderChart();renderLab();}
$('tfForm').addEventListener('submit',e=>{e.preventDefault();customTf($('tfInput').value);$('tfInput').value='';$('tfInput').blur();});
// 버전 표시와 자동 업데이트 — 중계기가 GitHub 최신 코드를 받으면 version.json 이 바뀌고, 화면이 스스로 새로고침함
const BUILD=typeof APP_VERSION!=='undefined'?APP_VERSION:'?',BUILT=typeof APP_DATE!=='undefined'?APP_DATE:'';
function showVersion(){$('appVersion').textContent=`버전 ${BUILD} · ${BUILT} 업데이트`;$('appVersion').classList.remove('new');}
async function checkUpdate(){if(location.protocol==='file:'||updating)return;try{const r=await fetch(`version.json?${Date.now()}`,{cache:'no-store'});if(!r.ok)return;const v=await r.json();if(!v.version||v.version===BUILD)return;
 const busy=terminal.isBusy()||[...document.querySelectorAll('dialog')].some(x=>x.open)||document.activeElement?.matches?.('input,textarea,select');
 $('appVersion').textContent=`새 버전 ${v.version} · ${v.updated} · 눌러서 적용`;$('appVersion').classList.add('new');
 if(!busy){notify(`새 버전 ${v.version} (${v.updated})을 적용합니다`);setTimeout(()=>{if(!terminal.isBusy())location.reload();},2500);}}catch(_){}}
// 업데이트 버튼: 받기 → 중계기 재시작 → 새 화면. 새 버전 확인은 연결된 동안 5분마다
let updating=false;
async function checkRemote(){if(updating||!state.connection.ok)return;try{const r=await bridge('/update/check',{});if(updating)return;const b=$('updateBtn'),on=r.state==='available';b.textContent=on?`업데이트 ${r.next}`:'업데이트';b.classList.toggle('new',on);b.title=on?r.notes.join('\n'):r.state==='latest'?'최신 버전':'';}catch(_){}}
async function runUpdate(){if(updating)return;
 if(!state.connection.ok){notify('먼저 연결하세요. 업데이트는 PC의 중계기가 받습니다.');return;}
 if(terminal.isBusy()||$('brokerConfirm').open){notify('주문 확인이 끝난 뒤 업데이트하세요.');return;}
 const b=$('updateBtn'),wait=ms=>new Promise(r=>setTimeout(r,ms));updating=true;b.disabled=true;b.textContent='받는 중';
 try{const r=await bridge('/update/apply',{});
  if(r.state==='latest'){notify(`최신 버전입니다 · ${r.version}`);b.classList.remove('new');return;}
  if(r.restart){if(!r.managed)throw Error('받았습니다. 중계기를 껐다 다시 켜면 적용됩니다.');
   b.textContent='중계기 재시작';let up=false;for(let i=0;i<150&&!up;i++){try{const h=await bridge('/health');up=h.boot!==r.boot&&(location.protocol==='file:'||(await fetch('version.json?'+Date.now(),{cache:'no-store'})).ok);if(!up)await wait(300);}catch(_){await wait(300);}}
   if(!up)throw Error('받았지만 중계기가 아직 켜지지 않았습니다. PC 바탕화면의 파르티잔 아이콘을 더블클릭하세요.');}
  try{sessionStorage.setItem('partisan.updated',`업데이트 완료 · ${r.version}${r.restart?' · 주문 허용은 다시 켜세요':''}`);}catch(_){}
  location.reload();
 }catch(e){notify(/not found/.test(e.message)?'중계기를 한 번 껐다 켜야 업데이트 버튼을 쓸 수 있습니다.':e.message,true);}finally{updating=false;b.disabled=false;b.textContent='업데이트';}}
const brand={n:0,at:0},texts=PartisanTexts.create({notify,isData:t=>state.master.some(x=>x.name===t)||Object.values(state.data).some(d=>d.name===t),special:(el,e)=>{const c=el.closest?.('[data-face]')?.dataset.face||el.closest?.('canvas')?.who?.(e)||el.closest?.('svg.sprite')?.closest('[data-look-of],.say,.day-box')?.querySelector('[data-staff-name]')?.dataset.staffName;if(c)return {run:()=>looks.open(c)};const id=el.closest?.('[data-staff-name]')?.dataset.staffName;return id?{value:staff.label(id),save:v=>v&&staff.rename(id,v)}:null;}});
// 설정 자동 저장 (app/sync.js) — 다른 기기에서 바꾼 관심 종목·조건은 바로, 차트 모양 같은 화면 설정은 다시 열 때 적용
const sync=PartisanSync.create({store:localStorage,request:bridge,ready:()=>state.connection.ok&&state.mode==='real',home:()=>/^(127\.0\.0\.1|localhost)$/.test(new URL(state.connection.url).hostname),failed:m=>notify('설정을 PC에 저장하지 못했습니다 · '+m,true),
 apply(keys,first){if(keys.includes(PartisanShadow.KEY))shadow.load();if(keys.includes(PartisanSync.STATE)){const code=state.selected;delete state.settings.signal;load();if(!first&&code)state.selected=code;for(const d of Object.values(state.data))d.analysis=E.timeline(d.bars,state.settings);renderWatch();renderChart();renderPortfolio();}
  if(keys.includes(PartisanTexts.KEY))texts.reload();if(keys.includes(PartisanCheckup.KEY))checkup.reload();if(keys.includes(PartisanPay.KEY))pay.reload();if(keys.includes('partisan.v2.alerts'))desk.reloadAlerts();if(keys.includes('partisan.plans'))staff.reloadPlans();if(keys.includes(PartisanClients.KEY))clients.reload();if(keys.includes(PartisanAccounts.KEY))accounts.reload();if(keys.includes(PartisanDepts.KEY))depts.reload();if(keys.includes(PartisanLooks.KEY))looks.reload();if(keys.includes(PartisanMusic.KEY))music.reload();if(keys.includes('partisan.house')&&!furnish?.on())depts.house()?.reload();if(keys.includes(PartisanTrend.KEY))trend.reload();if(keys.includes(PartisanStudy.KEY)){study.reload();syncRule();}const rest=keys.filter(k=>![PartisanSync.STATE,PartisanTexts.KEY,'partisan.v2.alerts','partisan.plans',PartisanClients.KEY,PartisanDepts.KEY,PartisanLooks.KEY,PartisanTrend.KEY,PartisanStudy.KEY,PartisanMusic.KEY,PartisanCheckup.KEY,'partisan.house'].includes(k));if(!rest.length)return;
  let again=false;try{again=Date.now()-(+sessionStorage.getItem('partisan.synced')||0)<60000;}catch(_){}
  if(first&&!again&&!voice.on&&!staff.busy()&&!terminal.isBusy()&&!document.querySelector('dialog[open]')){try{sessionStorage.setItem('partisan.synced',Date.now());}catch(_){return;}location.reload();}else notify('다른 기기에서 바꾼 설정이 있습니다. 새로 고치면 적용됩니다.');}});
// IT부: 새 버전마다 스스로 점검. 설정 맞춤이 끝난 뒤에 시작해 다른 기기가 이미 한 점검을 되풀이하지 않음
pay=PartisanPay.create({ids:staff.inside.ids(),title:id=>staff.inside.person(id).title,setTitle:(id,_,to)=>staff.inside.rank(id,to),label:staff.label,did:id=>staff.inside.day(id).did.length,kpi:id=>kpi.state(id),now,ready:()=>state.connection.ok&&staff.ready()&&!link.lost,report:(id,t)=>staff.report(id,t),notify,esc,codes:()=>[...new Set(patrol.h.codes())],name,quote:c=>{const b=state.data[c]?.bars,p=b?.at(-2)?.c,v=price(c);return p>0&&v>0?(v/p-1)*100:null;},open:c=>{select(c);page('workspace');},seats:()=>PartisanPlan.SEATS.filter(s=>s.use==='work'&&!s.off&&!s.fix).map(s=>({id:s.id,no:s.no})),sit(seat,id){const s=PartisanPlan.SEATS.find(x=>x.id===seat);if(!s)return '';localStorage.setItem(PartisanPlan.KEY,PartisanPlan.assign(seat,id));depts.house()?.relay();return s.no;},wear:id=>looks.open(id),cheer:id=>depts.cheer(id),changed(){hall?.paint();if(state.page==='lab')pay?.paint($('payBody'));}});
works=PartisanWorks.create({esc,money,now,notify,name,label:staff.label,ids:staff.inside.ids(),staff,usage:()=>cost.data(),clients:()=>clients?.list()||[],deals:()=>kpi.deals(),kind:PartisanStaff.classify,right:PartisanStaff.right,face:id=>looks.sprite(id),duties:id=>PartisanPersona.WHO[id].does.length+staff.inside.cans(id).length,
 quotes:async()=>(await bridge('/market/quotes',{})).items||[],open:()=>state.connection.ok&&state.mode==='real'&&marketOpen(now()),active:()=>market?.active()||[],ours:()=>{const seen=new Set(),out=[],add=(c,why)=>{if(seen.has(c))return;seen.add(c);const b=state.data[c]?.bars;out.push({code:c,name:name(c),why,chg:b?.length>1&&price(c)>0?(price(c)/b.at(-2).c-1)*100:null});};for(const r of scan.rows)add(r.code,'조건검색에 맞음');for(const r of watchRows())if(r.section==='good')add(r.code,r.label);return out;},
 held:()=>holdings().map(q=>{const b=state.data[q.code]?.bars,f=b?.length>60?PartisanBriefing.riskFacts(b,b.at(-1).value20):null;return {code:q.code,name:name(q.code),gap:f?.['5일선거리%']??null};}),pin:c=>tfPins[c]||'',bars:(c,tf)=>view(c,tf).bars,load:(c,tf)=>loadTf(c,tf),pool:()=>Object.fromEntries(Object.entries(state.data).filter(([,d])=>d?.bars?.length>120).map(([c,d])=>[c,d.bars])),chart:(c,day)=>showBar(c,day),report:(id,t,tone)=>staff.report(id,t,tone),visible:()=>!$('closingPage').hidden,cheer:id=>depts.cheer(id),risk:()=>depts.show1('risk'),pay:()=>pay,changed(){hall?.paint();depts?.paint();}});
$('frameBtn').addEventListener('click',()=>{if(state.selected)works.frames(state.selected);});$('similarBody').addEventListener('click',e=>{const b=e.target.closest('[data-tf-pin]');if(!b||!state.selected)return;const c=state.selected,tf=b.dataset.tfPin,off=tfPins[c]===tf;if(off)delete tfPins[c];else tfPins[c]=tf;try{localStorage.setItem(TF_PIN,JSON.stringify(tfPins));}catch(_){}if(!off&&state.tf!==tf)changeTf(tf);works.frames(c,true);});
$('tfRow').addEventListener('change',e=>{if(e.target.id==='tickPick')changeTf(e.target.value||'D');});$('coachBar').addEventListener('click',e=>{if(e.target.closest('#insideBtn'))insideBar();});
$('sellBtn').addEventListener('click',()=>{if(state.selected)works.sells(state.selected);});$('alikeBtn').addEventListener('click',()=>{if(state.selected)works.similar(state.selected);});
$('dealBody').addEventListener('change',e=>{const id=e.target.dataset.diary;if(id)works.write(id,e.target.value);});
boss=PartisanBoss.create({esc,money,name,price,won:v=>v>=1e12?(v/1e12).toFixed(1)+'조':Math.round(v/1e8).toLocaleString('ko-KR')+'억',selected:()=>state.selected,stocks:()=>state.master,people:()=>staff.inside.ids().map(id=>({id,name:staff.label(id),team:depts.teamOf(id),lead:PartisanDepts.DEPTS.some(d=>!d.part&&d.lead===id),rank:PartisanStaff.STAFF.find(p=>p.id===id)?.title.split(' · ')[0].match(/(본부장|부장|차장|과장|대리|주임)$/)?.[0]||''})),day:()=>now().day,shown:()=>state.page==='boss',notify,
 net(){const b=account().balance;if(!b)return null;const H=holdings();return {net:+b.net||0,pnl:H.length?H.reduce((s,q)=>s+(+q.pnl||0),0):null};},held:()=>works.held(),deals:()=>kpi.deals()||[],market:()=>market.brief(),firm:c=>desk.firm(c),opinion:c=>staff.inside.firmTalk(c),brings:id=>{const t=staff.brings(id);return t?.rank===3?t.name:'';},load:id=>works.level(id),
 depts(){const s=scan.rows.length,n=scan.near().length,m=market.brief(),H=works.held(),low=H.filter(q=>q.gap<0).length,near=H.filter(q=>q.gap>=0&&q.gap<1).length,A=state.agendas.filter(a=>a.status==='pending'&&a.day===now().day).length,W=checkup.waiting(),D=(kpi.deals()||[]).filter(t=>t.to).slice(-10),w=D.filter(t=>t.ret>0).length;
  return [{name:'퀀트분석부',page:'screener',tone:s?'good':n?'near':'',text:`맞음 ${s} · 근접 ${n}`},{name:'투자전략부',page:'mood',tone:m?.score==null?'':m.score>=60?'good':m.score>=40?'near':'bad',text:m?.score==null?'시세 기다림':`${m.label} ${m.score}점`},{name:'운용부',page:'portfolio',tone:A?'near':'',text:`보유 ${H.length} · 안건 ${A}`},{name:'리스크관리부',page:'risk',tone:boss?.cool()||low?'bad':near?'near':H.length?'good':'',text:H.length?`5일선 아래 ${low} · 가까움 ${near}`:'보유 없음'},{name:'성과평가부',page:'lab',tone:D.length?w*2>=D.length?'good':'bad':'',text:D.length?`최근 ${D.length}건 중 ${w}승`:'끝난 거래 없음'},{name:'IT부',page:'it',tone:W?'near':'good',text:W?`제안 ${W}`:'이상 보고 없음'},{name:'비서실',page:'staff',tone:'',text:staff.inside.doing('sec')}];},
 call:id=>staff.inside.dial(id),meet:id=>staff.meet1(id),face:id=>looks.sprite(id),openStock:c=>{const stay=state.page==='boss';select(c,null,false);page(stay?'boss':'workspace');},openStaff:id=>depts.show1(id),openDept:p=>page(p),askFirm:c=>staff.inside.firmAsk(c),report:(id,t)=>staff.report(id,t,'bad')});
checkup=PartisanCheckup.create({store:localStorage,esc,build:BUILD,now,notify,request:bridge,connected:()=>state.connection.ok&&state.mode==='real',settled:()=>sync.settled(),quiet:()=>!terminal.isBusy()&&!staff.busy()&&!state.scan,ai:()=>aiPick(),hasAi:()=>!!(state.connection.gemini||state.connection.ai||aiCfg().key),need:AI_NEED,
 gaps:async()=>{if(!staff.ready())await staff.fetch().catch(()=>{});return audit.facts(false)?.빠진것||[];},plan:()=>globalThis.PartisanPlan,house:()=>depts?.house(),editing:()=>!!furnish?.on(),visible:k=>!$(k+'Page').hidden,report:t=>staff.report('tester',t),changed:()=>{depts?.paint();hall?.paint();},
 state:()=>({signal:sigReport?sigFresh()?'':'조건 수치나 계산 방법이 바뀌어 다시 계산해야 함':'',notion:staff.notion()?.on&&staff.notion().error||'',ai:state.connection.gemini||state.connection.ai||aiCfg().key?'':'의견과 회의를 쓰려면 연결해야 함'})});
setInterval(()=>sync.run(),2000);patrol.start();
// 창을 닫기 직전에 바꾼 것도 남김
addEventListener('pagehide',()=>{const p=state.connection.ok&&state.mode==='real'?sync.pending():null;if(!p||!Object.keys(p.items).length)return;const body=JSON.stringify(p);if(body.length<20000)fetch(state.connection.url+'/settings/sync',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json','X-Bridge-Token':state.connection.token},body}).catch(()=>{});});
setInterval(checkRemote,300000);
scan.start();
showVersion();setInterval(checkUpdate,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkUpdate();});
init().then(()=>{try{const m=sessionStorage.getItem('partisan.updated');if(m){sessionStorage.removeItem('partisan.updated');notify(m,true);}}catch(_){}autoConnect();}).catch(e=>{console.error(e);notify(e.message);});
// Strategy monitoring never calls the broker order endpoint. Terminal confirmation owns execution.
})();
