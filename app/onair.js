/* 장중 중계 — 장 시간, 시황, 큰 뉴스, 종목 알림, 회의 결론을 비서가 소리로 읽음.
   읽을 말은 모두 정해진 계산과 기사 제목이고 AI를 부르지 않음. 보유와 손익은 이 화면에서만 읽고 어디에도 보내지 않음. 주문과 무관 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanOnair=api;})(globalThis,function(){
'use strict';
const KEY='partisan.onair',KIND={time:'장 시간',brief:'시황과 중간 브리핑',news:'큰 뉴스',stock:'보유·관심 종목 알림',meet:'회의 결론'},BASE={on:false,every:60,vol:1,kinds:{time:true,brief:true,news:true,stock:true,meet:true}};
const pc=v=>`${v<0?'마이너스':'플러스'} ${Math.abs(v).toFixed(1)}퍼센트`;
// [분, 이름, 종류, 늦어도 되는 분]. 09:00 = 540
const CLOCK=[[510,'pre','brief',25],[530,'t10','time',8],[540,'open','time',10],[545,'start','brief',15],[900,'t30','time',10],[920,'auction','time',5],[925,'t5','time',4],[930,'close','time',30],[940,'after','brief',80],[950,'next','brief',90]];
function due(min,every,said){const L=[...CLOCK];if(every)for(let m=540+every;m<=870;m+=every)L.push([m,'mid'+m,'brief',Math.min(20,every-5)]);return L.filter(([m,k,,late])=>min>=m&&min<=m+late&&!said[k]).sort((a,b)=>a[0]-b[0]);}
const SAY={t10:'대표님, 장 시작 10분 전입니다.',open:'대표님, 장이 시작됐습니다.',t30:'대표님, 장 마감까지 30분 남았습니다.',auction:'마감 동시호가가 시작됐습니다. 마감까지 10분 남았습니다.',t5:'마감까지 5분 남았습니다.',close:'대표님, 장이 끝났습니다.'};
// 시장 전체를 흔드는 말만. 오르고 내린다는 흔한 제목은 넣지 않음
const BIG=/서킷\s?브레이커|사이드카|계엄|탄핵|선전포고|전쟁 (발발|선포)|핵실험|미사일 발사|국가부도|모라토리엄|디폴트 선언|뱅크런|파산 (신청|보호)|긴급 (금리|금통위|회의)|(폭락|패닉셀|검은 (월|화|수|목|금)요일)/,QUIET=/과거|역대|기념|드라마|영화|게임|되돌아|[0-9]+년 전|가능성은? 낮|아니다|부인/;
const flat=s=>String(s).toLowerCase().replace(/[^0-9a-z가-힣]/g,''),pairs=s=>{s=flat(s);return new Set(Array.from({length:Math.max(0,s.length-1)},(_,i)=>s.slice(i,i+2)));},alike=(a,b)=>{const x=pairs(a),y=pairs(b);let n=0;for(const p of x)n+=y.has(p);return n/Math.max(1,Math.min(x.size,y.size))>.5;};
// 날짜가 정해진 휴장일. 음력 명절과 대체 휴일은 지수가 움직이지 않는 것을 보고 앎
const REST=['0101','0301','0501','0505','0606','0815','1003','1009','1225','1231'];
// 두 시간 안에 나온 기사 가운데 큰일로 볼 것. 한 곳만 쓴 기사는 틀릴 수 있어 둘 이상 비슷한 제목이 있어야 함
function big(items,now,told=[]){const L=(items||[]).filter(x=>x.at&&now-x.at<72e5&&x.at<=now+6e5&&x.title);for(const x of L)if(BIG.test(x.title)&&!QUIET.test(x.title)&&!told.some(t=>alike(t,x.title))&&L.filter(y=>alike(x.title,y.title)).length>1)return x;return null;}
// 지수가 1.5%, 3%, 5% 를 넘어 움직이면 단계마다 한 번
function swing(idx,said){const out=[];for(const [k,n,v] of idx){if(!Number.isFinite(v))continue;const s=[5,3,1.5].find(x=>Math.abs(v)>=x);if(!s)continue;const key=`${k}${v>0?'+':'-'}${s}`;if(said[key]||[5,3,1.5].some(x=>x>s&&said[`${k}${v>0?'+':'-'}${x}`]))continue;out.push({key,text:v<0?`대표님, ${s>=3?'이건 좀 큰일 같습니다. ':''}${n}가 ${pc(v)}까지 밀렸습니다.`:`대표님, ${n}가 ${pc(v)}까지 올랐습니다.`});}return out;}
const plain=t=>String(t).replace(/\(([^)]*)\)/g,', $1').replace(/([+＋])(?=\d)/g,'플러스 ').replace(/(^|[\s,])-(?=\d)/g,'$1마이너스 ').replace(/%p/g,'퍼센트포인트').replace(/%/g,'퍼센트').replace(/·/g,', ').replace(/\s+/g,' ').trim();
/* h: {now():{day,min,text}, clock():ms, weekday(), connected(), blocked():다른 소리가 나는 중, speak(text,vol):Promise, hush(), quotes(), news(), us(), hold(), lists(), trades(), night(), plans(), store, notify, changed} */
function create(h){
 let cfg={...BASE,kinds:{...BASE.kinds}};try{const d=JSON.parse(h.store.getItem(KEY)||'{}')||{};cfg={on:d.on===true,every:[0,30,60].includes(d.every)?d.every:60,vol:d.vol>=.1&&d.vol<=1?d.vol:1,kinds:Object.fromEntries(Object.keys(KIND).map(k=>[k,d.kinds?.[k]!==false]))};}catch(_){}
 let queue=[],busy=false,step=false,log=[],newsAt=0,idxAt=0,shut='';const save=()=>{try{h.store.setItem(KEY,JSON.stringify(cfg));}catch(_){}};
 // 말한 것은 같은 브라우저의 다른 창과 함께 적어 두 번 읽지 않음
 const SAID=KEY+'.said',said=()=>{let d={};try{d=JSON.parse(h.store.getItem(SAID)||'{}')||{};}catch(_){}return d.day===h.now().day?d:{day:h.now().day,k:{},news:[]};};
 const take=(key,title)=>{const d=said();if(d.k[key])return false;d.k[key]=1;if(title)d.news=[...d.news,title].slice(-40);try{h.store.setItem(SAID,JSON.stringify(d));}catch(_){}return true;};
 function put(kind,text,loud=false){if(!cfg.on||!cfg.kinds[kind]||!text)return;const x={kind,text:plain(text),at:h.clock(),loud};if(loud){const i=queue.findIndex(q=>!q.loud);queue.splice(i<0?queue.length:i,0,x);}else queue.push(x);queue=queue.slice(0,12);pump();}
 async function pump(){if(busy)return;busy=true;try{while(cfg.on&&queue.length){if(h.blocked()||!h.ready()){await new Promise(r=>setTimeout(r,1500));queue=queue.filter(x=>h.clock()-x.at<(x.loud?6e5:18e4));continue;}const x=queue.shift();log=[{at:h.now().text.slice(11,16),text:x.text},...log].slice(0,20);h.changed();await h.speak(x.text,cfg.vol);}}finally{busy=false;h.changed();}}
 const index=q=>[['^KS11','코스피'],['^KQ11','코스닥']].map(([s,n])=>[s,n,(q||[]).find(x=>x.sym===s)?.chg]).filter(x=>Number.isFinite(x[2])),told=I=>I.map(([,n,v])=>`${n} ${pc(v)}`).join(', ');
 const stockLine=H=>{const r=(H||[]).filter(x=>Number.isFinite(x.chg)).sort((a,b)=>b.chg-a.chg);if(!r.length)return '';return r.length===1?`보유 종목 ${r[0].name}는 ${pc(r[0].chg)}입니다.`:`보유 ${r.length}종목 가운데 ${r[0].name} ${pc(r[0].chg)}, ${r.at(-1).name} ${pc(r.at(-1).chg)}입니다.`;};
 async function write(k){
  if(k==='pre'){const [us,n]=[await h.us(),await h.night()];return ['대표님, 아침 시황입니다.',us?us+'입니다.':'',n.length?`밤사이 살펴볼 소식은 ${n.length}건입니다. ${n.slice(0,3).map(x=>`${x.name}. ${x.title}.`).join(' ')}`:'보유와 관심 종목에 밤사이 새 공시나 큰 소식은 없습니다.',h.plans(0)].filter(Boolean).join(' ');}
  if(k==='after'){const I=index(await h.quotes()),t=h.trades();return ['대표님, 오늘 결과입니다.',I.length?told(I)+'로 마쳤습니다.':'',stockLine(h.hold()),t].filter(Boolean).join(' ');}
  if(k==='next'){const p=h.plans(1);return p?`대표님, 다음 거래일 일정입니다. ${p}`:'';}
  const I=index(await h.quotes()),L=h.lists();return [k==='start'?'':'대표님, 중간 브리핑입니다.',I.length?told(I)+'입니다.':'',stockLine(h.hold()),L].filter(Boolean).join(' ');}
 async function tick(){if(step||!cfg.on||!h.connected()||!h.weekday()||!h.ready())return;step=true;try{const k=h.now(),d=said();if(REST.includes(k.day.slice(4)))return;
   if(k.min>=545&&k.min<=940&&shut!==k.day+'n'){if(shut!==k.day+'y'){const q=(await h.quotes()||[]).find(x=>x.sym==='^KS11'),t=q?.time||'';if(/^\d\d\.\d\d /.test(t)&&k.min>=560){shut=k.day+(t.slice(0,5)===`${k.day.slice(4,6)}.${k.day.slice(6)}`?'y':'n');if(shut.endsWith('n')&&take('shut'))put('time','오늘 지수가 움직이지 않습니다. 휴장일로 보여 중계를 쉽니다.');}}}
   if(shut===k.day+'n')return;
   for(const [,key,kind] of due(k.min,cfg.every,d.k)){if(!cfg.kinds[kind])continue;if(SAY[key]){if(take(key))put(kind,SAY[key]);continue;}const text=await write(key);if(take(key))put(kind,text);}
   const c=h.clock();if(k.min>=541&&k.min<=930&&c-idxAt>6e4&&cfg.kinds.news){idxAt=c;for(const x of swing(index(await h.quotes()),said().k))if(take(x.key))put('news',x.text,true);}
   if(k.min>=480&&k.min<=1080&&c-newsAt>3e5&&cfg.kinds.news){newsAt=c;const x=big(await h.news(),c,said().news);if(x&&take('news'+flat(x.title).slice(0,40),x.title))put('news',`대표님, 이건 좀 큰일 같습니다. ${x.title}. 기사 제목만 읽었으니 내용을 확인해 주세요.`,true);}
  }catch(_){}finally{step=false;}}
 return {KIND,cfg:()=>cfg,log:()=>log,busy:()=>busy&&!!queue.length,tick,set(o){cfg={...cfg,...o,kinds:{...cfg.kinds,...o.kinds}};save();if(!cfg.on){queue=[];h.hush();}h.changed();},
  stock(key,text,loud){if(cfg.on&&cfg.kinds.stock&&take(key))put('stock',(loud?'대표님, ':'')+text,loud);},meet(id,text){if(cfg.on&&cfg.kinds.meet&&take('m'+id))put('meet',text);},
  async now(){const m=h.now().min;put('brief',await write(m<540?'pre':m<=930?'mid':'after')||'지금 읽을 것이 없습니다.');}};}
return {KEY,KIND,CLOCK,due,big,swing,plain,create};
});
