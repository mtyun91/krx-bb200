/* 버전 점검 — 새 버전이 켜지면 IT부가 바뀐 것, 써 보며 난 오류, 맞지 않는 순서를 찾고 고칠 점과 발전 방향을 제안함.
   찾기는 정해진 계산이고 AI는 버전마다 한 번만 부름. 제안은 대표가 승인한 것만 노션 IT부 제안함으로 가고, 프로그램이 스스로 코드를 고치지 않음 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanCheckup=api;})(globalThis,function(){
'use strict';
const KEY='partisan.checkup',USE='partisan.checkup.use',KEEP=8,KIND={fix:'보완할 점',flow:'맞지 않는 순서',grow:'발전 방향'},WORD={보완:'fix',순서:'flow',발전:'grow'};
const AREA=[[/^\/(krx|rt)\//,'시세'],[/^\/trade\//,'계좌·주문 조회'],[/^\/ai\//,'AI'],[/^\/staff\//,'회의 기록'],[/^\/settings\//,'설정 저장'],[/^\/(market|news)/,'시장·뉴스'],[/^\/yt\//,'유튜브'],[/^\/broker\//,'연결 계좌'],[/^\/update\//,'업데이트']],area=p=>AREA.find(a=>a[0].test(p))?.[1]||'';
// 오류 글에서 숫자와 주소를 뺌. 계좌번호나 금액이 섞여 나가지 않게
const plain=t=>String(t||'').replace(/https?:\S+/g,'').replace(/[\d,.\-*]*\d[\d,.\-*]*/g,'#').replace(/\s+/g,' ').trim().slice(0,120);
const blank=()=>({err:{},call:{},walk:{sec:0,jump:0,back:0,stuck:0}});
/* 문제 찾기. use: 버전마다 쌓인 기록, gaps: 업무 순서에서 빠진 것, lost: 갈 수 없는 자리, state: 지금 연결과 설정 */
function check({use,gaps,lost,state}){const out=[],put=(id,kind,title,why)=>out.push({id,kind,title,why});
 for(const [m,n] of Object.entries(use.err).sort((a,b)=>b[1]-a[1]).slice(0,4))put('err:'+m,'fix',`화면 오류 ${n}번`,m);
 for(const [a,c] of Object.entries(use.call)){if(c.bad>=3&&c.bad/c.n>=.05)put('bad:'+a,'fix',`${a} 요청이 자주 실패함`,`${c.n}번 중 ${c.bad}번`);if(!['AI','유튜브','업데이트'].includes(a)&&c.n>=20&&c.ms/c.n>3000)put('slow:'+a,'fix',`${a} 답이 느림`,`${c.n}번 평균 ${(c.ms/c.n/1000).toFixed(1)}초`);}
 if(state.bridge)put('bridge','fix','중계기가 새 버전이 아님',state.bridge);if(state.signal)put('signal','fix','신호 성적표가 지금 기준과 다름',state.signal);if(state.notion)put('notion','fix','노션 회의록이 멈춤',plain(state.notion));if(state.ai)put('ai','fix','연결된 AI가 없음',state.ai);
 const w=use.walk;if(w.jump>=3)put('jump','fix','직원이 걷지 않고 자리를 건너뜀',`${Math.round(w.sec/60)}분 동안 ${w.jump}번`);if(w.back>=5)put('back','fix','직원이 뒤로 걸음',`${Math.round(w.sec/60)}분 동안 ${w.back}번`);if(w.stuck>=1)put('stuck','fix','직원이 제자리에서 걸음',`${Math.round(w.sec/60)}분 동안 ${w.stuck}번`);
 if(lost.length)put('lost','fix','가구에 막혀 갈 수 없는 자리',lost.slice(0,6).join(', ')+(lost.length>6?` 외 ${lost.length-6}곳`:''));
 for(const g of (gaps||[]).slice(0,5))put('gap:'+g.내용,'flow',`${g.단계}: ${g.내용}`,`${g.건수}. ${g.추가할일}`);return out;}
// AI 답에서 정해진 줄만. 종류마다 셋까지, 전에 나온 제목은 뺌
function read(text,old=[]){const n={},seen=new Set(old),out=[];for(const l of String(text).split('\n')){const m=/^[\s\-•*]*(보완|순서|발전)\s*:\s*([^|]{3,80})\|\s*([^|]{3,300})(?:\|\s*(작음|보통|큼))?/.exec(l);if(!m)continue;const kind=WORD[m[1]],title=m[2].trim();if(seen.has(title)||(n[kind]=(n[kind]||0)+1)>3)continue;seen.add(title);out.push({kind,title,why:m[3].trim(),size:m[4]||'보통'});}return out;}
// 갈 수 없는 자리. plan: PartisanPlan
function lost(plan){if(!plan)return [];const seats=plan.SEATS.filter(s=>!s.off),from=seats.find(s=>s.floor===2)||seats[0];return from?[...seats,...plan.PLACES].filter(s=>s!==from&&!s.off&&!plan.journey(from,s)).map(s=>s.no||s.id).filter((x,i,a)=>a.indexOf(x)===i):[];}
/* h: {store, esc, build, now, request, connected, settled():설정 맞춤이 끝났는지, quiet, ai, need, gaps, plan, house, editing, state, visible, report, notify, changed} */
function create(h){const $=id=>document.getElementById(id),esc=h.esc,json=(k,d)=>{try{const v=JSON.parse(h.store.getItem(k)||'null');return v&&typeof v==='object'&&!Array.isArray(v)?v:d;}catch(_){return d;}},put=(k,v)=>{try{h.store.setItem(k,JSON.stringify(v));}catch(_){}};
 let all=json(KEY,{}),use=json(USE,{}),busy=false,error='',shown='',dirty=false,since=Date.now(),tried=0;const mine=()=>use[h.build]??=blank(),num=v=>v.split('.').map(Number),order=(a,b)=>{const x=num(a),y=num(b);return y[0]-x[0]||y[1]-x[1];},versions=()=>Object.keys(all).filter(v=>/^\d+\.\d+$/.test(v)).sort(order);
 for(const v of Object.keys(use))if(!use[v]?.err||!use[v].call||!use[v].walk)delete use[v];
 const save=()=>{for(const v of versions().slice(KEEP))delete all[v];put(KEY,all);h.changed();},flush=()=>{if(!dirty)return;dirty=false;for(const v of Object.keys(use).sort(order).slice(2))delete use[v];put(USE,use);};setInterval(flush,15000);addEventListener('pagehide',flush);
 const fault=m=>{const e=mine().err,t=plain(m);if(!t||/ResizeObserver/.test(t)||!(t in e)&&Object.keys(e).length>=20)return;e[t]=(e[t]||0)+1;dirty=true;};
 addEventListener('error',e=>{if(e.message)fault(e.message+(e.filename?` (${e.filename.split('/').pop().split('?')[0]})`:''));});addEventListener('unhandledrejection',e=>fault(e.reason?.message||e.reason));
 // 중계기 요청 결과. 내용은 남기지 않고 갈래마다 횟수와 걸린 시간만
 function saw(path,ms,bad){const a=area(path);if(!a)return;const c=mine().call[a]??={n:0,bad:0,ms:0};c.n++;c.ms+=ms;if(bad)c.bad++;dirty=true;}
 // 새 버전이 켜진 뒤 사옥을 보는 동안 걸음을 10분까지 지켜봄
 let was=null,at=0;const still={};setInterval(()=>{const w=mine().walk,house=h.house();if(w.sec>=600||!house||document.hidden||h.editing()||!h.visible('staff')){was=null;return;}const l=house.look(),t=performance.now(),dt=t-at,V=globalThis.PartisanHouse?.VIEW;at=t;
  if(was&&dt<700){w.sec+=dt/1000;dirty=true;for(const id in l){const a=was[id],b=l[id];if(!a||a.floor!==b.floor){still[id]=0;continue;}const m=Math.hypot(b.u-a.u,b.v-a.v);if(m>2.5)w.jump++;if(b.walk&&a.walk&&m<.005){if((still[id]=(still[id]||0)+dt)>6000){w.stuck++;still[id]=0;}}else still[id]=0;const v=V?.find(x=>x[0]===b.pose&&x[1]===b.flip),x=b.x-a.x,y=b.y-a.y,d=Math.hypot(x,y);if(b.walk&&a.walk&&a.pose===b.pose&&a.flip===b.flip&&v&&d>2&&(x*v[2]+y*v[3])/d<-.5)w.back++;}}was=l;},400);
 const items=()=>versions().flatMap(v=>(all[v].items||[]).map(x=>({...x,v}))),waiting=()=>items().filter(x=>!x.state);
 // 이 버전에서 난 것에, 바로 앞 버전을 쓰는 동안 난 것까지
 function gather(){const prev=Object.keys(use).filter(v=>v!==h.build).sort(order)[0],now=mine(),old=!all[h.build]?.again&&use[prev]||blank(),sum=blank();for(const u of [old,now]){for(const [k,n] of Object.entries(u.err))sum.err[k]=(sum.err[k]||0)+n;for(const [k,c] of Object.entries(u.call)){const s=sum.call[k]??={n:0,bad:0,ms:0};s.n+=c.n;s.bad+=c.bad;s.ms+=c.ms;}for(const k in sum.walk)sum.walk[k]+=u.walk[k]||0;}return sum;}
 async function run(manual){if(busy)return;if(!h.connected()){if(manual)h.notify('시세를 먼저 연결하세요');return;}busy=true;error='';shown=h.build;paint();const first=!all[h.build],r={...(all[h.build]||{at:h.now().text.slice(0,16),items:[]})};
  try{let bridge='';if(!r.log){try{r.log=(await h.request('/update/log',{})).log||[];}catch(e){if(/not found/.test(e.message))bridge='업데이트를 눌러 중계기를 다시 켜야 함';}}
   const had=new Set((r.found||[]).map(x=>x.id));r.found=check({use:gather(),gaps:await h.gaps(),lost:lost(h.plan()),state:{...h.state(),bridge}});r.checked=h.now().text.slice(0,16);const fresh=r.found.filter(x=>!had.has(x.id));all[h.build]=r;save();
   let told=[];if(!r.ai||manual){const ai=await h.ai();if(ai.ready){try{const old=items(),x=await h.request('/ai/ask',{purpose:'staff_check',facts:{버전:h.build,바뀐것:(r.log||[]).slice(0,4).map(l=>({버전:l.version,제목:l.title,내용:l.lines})),찾은문제:r.found.map(f=>({종류:KIND[f.kind],문제:f.title,내용:f.why})),...(old.length?{지난제안:old.slice(0,40).map(o=>`${o.title} (${o.state||'대표 결정 전'})`)}:{})},run:{id:`v-${h.build}-${Date.now().toString(36)}`,name:`버전 점검 · ${h.build}`},provider:ai.provider,key:ai.key,model:ai.model});
     told=read(x.text,old.map(o=>o.title)).map(o=>({id:Math.random().toString(36).slice(2,9),...o}));if(!told.length&&!/제안\s*없음/.test(x.text))throw Error('AI 답을 읽지 못했습니다');r.ai=h.now().text.slice(0,16);r.items=[...told,...r.items];}catch(e){error=e.message;}}else error=h.need;}
   all[h.build]=r;save();
   if(first||fresh.length||told.length){const top=[...fresh.map(f=>f.title),...told.map(o=>o.title)];h.report(`${h.build} 버전을 점검했습니다. ${fresh.length?`${first?'문제':'새 문제'} ${fresh.length}가지`:'찾은 문제 없음'}${told.length?`, 제안 ${told.length}가지`:''}입니다.${top.length?'\n'+top.slice(0,4).join('\n'):''}`);}
   if(manual)h.notify(error||`점검했습니다 · 문제 ${r.found.length}가지`,!!error);
  }finally{busy=false;paint();}}
 // 켜지고 20초 뒤 첫 점검, 하루 써 본 뒤 한 번 더. AI가 없던 때는 연결된 뒤 이어서
 setInterval(()=>{if(h.store.getItem(KEY+'.auto')==='0')return;if(busy||document.hidden||!/^\d/.test(h.build)||!h.connected()||!h.settled()||!h.quiet()||Date.now()-since<20000)return;const r=all[h.build],age=r?Date.parse(h.now().text.slice(0,16).replace(' ','T'))-Date.parse(r.at.replace(' ','T')):0;
  if(!r)run();else if(!r.ai&&tried<2&&h.hasAi()){tried++;run();}else if(!r.again&&age>=20*36e5){r.again=true;run();}},5000);
 const line=o=>`<tr data-item="${esc(o.id)}"><td>${KIND[o.kind]}</td><td><b>${esc(o.title)}</b><small>${esc(o.why)}</small></td><td>${esc(o.size)}</td><td>${o.state?`${o.state}${o.state==='승인'&&!o.sent?'<small>노션에 보내기 전</small>':''}`:''}${!o.state||o.state==='승인'&&!o.sent?`<div class="button-row"><button type="button" class="button ${o.state?'':'primary'}" data-item-do="승인">${o.state?'다시 보내기':'승인'}</button>${o.state?'':'<button type="button" class="button" data-item-do="보류">보류</button>'}</div>`:''}</td></tr>`;
 // 업무 순서에서 빠진 것은 여기서 바로 처리. 그새 풀린 것은 풀렸다고 적음
 const mend=x=>{if(!x.id.startsWith('gap:'))return '';const s=h.gapState(x.id.slice(4));return s==null?'':s===''?'<em>지금은 풀림</em>':`<button type="button" class="button" data-gap-fix="${esc(x.id.slice(4))}" ${s==='넣음'?'disabled':''}>${s}</button>`;};
 function paint(){if(!h.visible('it'))return;$('checkRun').disabled=busy;$('checkRun').textContent=busy?'점검 중':'다시 점검';const vs=versions(),v=all[shown]?shown:vs[0],r=all[v];$('checkVers').innerHTML=vs.map(x=>`<button type="button" class="seg ${x===v?'active':''}" data-ver="${esc(x)}">${esc(x)}</button>`).join('');
  if(!r){$('checkBody').innerHTML=`<div class="empty-note">${busy?'점검 중':h.connected()?'곧 점검합니다.':'시세를 연결하면 점검합니다.'}</div>`;return;}
  const f=r.found||[],items=r.items||[],g=k=>f.filter(x=>x.kind===k),log=(r.log||[]).find(l=>l.version===v);
  $('checkBody').innerHTML=`<div class="check-cols"><div><h3>바뀐 것</h3>${log?`<p><b>${esc(log.title)}</b></p><ul>${log.lines.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<p class="small-note">변경 기록을 받지 못했습니다.</p>'}</div>${['fix','flow'].map(k=>`<div><h3>${KIND[k]} ${g(k).length||''}</h3>${g(k).length?`<ul>${g(k).map(x=>`<li><b>${esc(x.title)}</b><small>${esc(x.why)}</small>${v===vs[0]?mend(x):''}</li>`).join('')}</ul>`:'<p class="small-note">지금까지 기록에서 찾은 것 없음</p>'}</div>`).join('')}</div>
   <h3>IT부 제안 ${items.length||''}</h3>${items.length?`<div class="table-scroll"><table class="review-table check-table"><thead><tr><th>종류</th><th>내용</th><th>드는 일</th><th>대표 결정</th></tr></thead><tbody>${items.map(line).join('')}</tbody></table></div>`:`<p class="small-note">${busy?'제안을 정리하는 중':esc(error||(r.ai?'새 제안 없음':h.need))}</p>`}<p class="small-note">점검 ${esc(r.checked||r.at)}${error&&items.length?` · ${esc(error)}`:''}</p>`;}
 async function decide(id,state){const v=versions().find(v=>all[v].items?.some(x=>x.id===id)),o=v&&all[v].items.find(x=>x.id===id);if(!o)return;o.state=state;save();paint();if(state!=='승인')return;
  try{await h.request('/update/propose',{version:v,kind:o.kind,title:o.title,why:o.why,size:o.size});o.sent=true;h.notify('승인했습니다. 노션 IT부 제안함에 올렸습니다');}catch(e){h.notify('승인은 저장했지만 노션에 올리지 못했습니다 · '+(/not found/.test(e.message)?'중계기를 업데이트하세요':e.message),true);}save();paint();}
 $('checkRun').addEventListener('click',()=>run(true));$('checkVers').addEventListener('click',e=>{const v=e.target.closest('[data-ver]')?.dataset.ver;if(v){shown=v;paint();}});$('checkBody').addEventListener('click',e=>{const f=e.target.closest('[data-gap-fix]');if(f){f.disabled=true;h.gapFix(f.dataset.gapFix).finally(paint);return;}const b=e.target.closest('[data-item-do]');if(b){b.disabled=true;decide(b.closest('[data-item]').dataset.item,b.dataset.itemDo);}});
 return {paint,run,saw,busy:()=>busy,waiting:()=>waiting().length,reload(){all=json(KEY,{});paint();},now:()=>busy?`${h.build} 버전 점검 중`:'',facts(){const r=all[versions()[0]];return r?{버전:versions()[0],찾은문제:(r.found||[]).map(f=>`${f.title}: ${f.why}`),제안:(r.items||[]).map(o=>`${KIND[o.kind]}: ${o.title} (${o.state||'대표 결정 전'})`)}:'아직 점검하지 않음';}};}
return {KEY,KIND,area,plain,blank,check,read,lost,create};
});
