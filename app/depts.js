/* 부서 — 상단 메뉴가 부서이고, 부서마다 직원 프로필·시킬 수 있는 일·대화가 있음. 대표가 직원을 더해 업무를 맡길 수 있음.
   프로필에는 실제로 하는 일만 적고, 부서 회의는 말만 하며 주문과 무관 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanDepts=api;})(globalThis,function(){
'use strict';
const DEPTS=[
 {id:'find',name:'종목발굴부',page:'screener',sub:'조건검색',lead:'hunt',also:['scout'],work:'전 종목 조건검색, 다른 매매법 후보와 근거, 미국 강한 업종 정리'},
 {id:'tech',name:'기술분석부',page:'workspace',sub:'차트',lead:'chart',work:'추세·지지·저항, 신호 확인, 다음 거래일 가격'},
 {id:'research',name:'리서치부',page:'research',sub:'국내 증시 · 기업 분석',lead:'value',also:['flow','trend'],work:'국내 증시 흐름, 기업 분석과 저평가 종목, 뉴스와 수급, 유튜브 동향'},
 {id:'fund',name:'운용부',page:'portfolio',sub:'전략 · 보유',lead:'lead',work:'회의 진행과 결론, 종목별 할 일'},
 {id:'risk',name:'리스크관리부',page:'risk',sub:'위험 · 손절',lead:'risk',work:'지지 이탈 감시, 회사 자금과 신용 비중 점검'},
 {id:'trade',name:'매매부',page:'terminal',sub:'주문 · 잔고',lead:'trade',work:'미체결과 체결 확인. 주문은 대표가 직접'},
 {id:'review',name:'성과평가부',page:'lab',sub:'검증 · 기록',lead:'audit',work:'회의 채점과 복기, 신호 검증'},
 {id:'it',name:'IT부',page:'it',sub:'AI 비교',lead:'tester',work:'같은 회의를 여러 AI로 시험하고 시간과 비용 비교'},
 {id:'sec',name:'비서실',page:'',sub:'일정 · 업무',lead:'sec',work:'일정 관리, 회의 대신 참석'}];
const KEY='partisan.crew',LOG='partisan.depts.log',FOLD='partisan.depts.fold',MAX=3;
const text=(v,n)=>String(v??'').replace(/[\u0000-\u001f]+/g,' ').trim().slice(0,n);
// 대표가 더한 직원. 깨진 항목은 버리고 부서마다 3명까지
function clean(a){const n={},ids=new Set();return (Array.isArray(a)?a:[]).filter(x=>x&&DEPTS.some(d=>d.id===x.dept)&&/^c-[0-9a-z]{4,12}$/.test(x.id)&&text(x.name,10)&&text(x.job,300)&&!ids.has(x.id)&&(n[x.dept]=(n[x.dept]||0)+1)<=MAX&&ids.add(x.id)).map(x=>({id:x.id,dept:x.dept,name:text(x.name,10),job:text(x.job,300),...(text(x.trait,200)?{trait:text(x.trait,200)}:{})}));}
/* h: {staff:직원 쪽 함수, pixels(id), sprite(id), selected(), lookOpen(id), esc, notify, request, ai, need, connected, goto(page), rows(), refresh(code), codes(), name, money, fund(), flowSum, now} */
function create(h){
 const $=id=>document.getElementById(id),esc=h.esc,S=h.staff,read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??d;}catch(_){return d;}},store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(_){h.notify('저장 공간이 부족합니다');}};
 let crew=clean(read(KEY,[])),log=read(LOG,{}),fold=read(FOLD,{}),now=null,busy=null,desk=null,toWho={},adding=null;if(!fold||typeof fold!=='object')fold={};if(!log||typeof log!=='object'||Array.isArray(log))log={};
 const of=d=>crew.filter(c=>c.dept===d.id),byLead=id=>DEPTS.find(d=>staffOf(d).includes(id)),staffOf=d=>[d.lead,...(d.also||[])],saved=()=>{store(KEY,crew);paint();};
 const isOpen=d=>fold[d.id]===undefined?!['tech','trade'].includes(d.id):fold[d.id]===0,setOpen=(d,on)=>{fold[d.id]=on?0:1;store(FOLD,fold);},working=(d,id)=>busy?.dept===d.id&&busy.who===id||staffOf(d).includes(id)&&S.working(id);
 const people=(d,hq)=>[...staffOf(d).map(id=>({id,px:h.pixels(id),name:S.label(id),work:working(d,id),...(hq&&S.down(id)?{away:true}:{})})),...of(d).map(c=>({id:c.id,px:h.pixels(c.id),name:c.name,work:working(d,c.id)}))];
 const doing=(d,id)=>busy?.dept===d.id&&(!busy.one||busy.who===id)?busy.one?'대표와 이야기하는 중':busy.who===id?'부서 회의에서 답하는 중':'부서 회의 중':staffOf(d).includes(id)?S.doing(id):'맡은 업무 대기';
 // 그 부서가 마지막으로 낸 의견: 부서 회의와 직원 보고 중 늦은 것
 function last(d){const a=(log[d.id]||[]).filter(m=>!m.me&&!m.error).at(-1),b=S.lastSaid(d.lead);if(!a)return b;return b&&b.day+b.at>a.day+a.at?b:a;}
 const when=m=>m.day===h.now().day?m.at:`${m.day.slice(4,6)}.${m.day.slice(6)} ${m.at}`;
 // ── 사옥: 앞벽을 걷어 낸 건물 한 채. 방을 누르면 그 부서로, 사람이나 말풍선을 누르면 그 직원으로
 const HQ=PartisanHQ,FC=globalThis.PartisanFacade,AR=globalThis.PartisanArt,BOSS={id:'boss',name:'대표실',sub:'상황실'},deptOf=id=>id==='boss'?BOSS:DEPTS.find(d=>d.id===id)||(FC?.EXTRA[id]?{id,name:FC.EXTRA[id][0],sub:FC.EXTRA[id][1],rest:true}:null);
 // 그림이 있으면 방 열두 칸이 벌집처럼 맞물린 투시도, 없으면 예전 세 층. 좁은 화면은 세로로 높은 건물
 let art=false,rooms=[],scene=null;const door=id=>$('hqFloors').querySelector(`[data-dept=${id}]`),plateOf=d=>`<span class="hq-plate"><b>${d.name}</b><small>${d.sub}</small></span>`;
 function raise(floors){$('hqFloors').innerHTML=floors.map(([f,ids])=>`<div class="hq-floor n${ids.length}"><i>${f}</i>${ids.map(id=>{const d=deptOf(id);return `<button type="button" class="hq-room" data-dept="${id}" aria-label="${d.name} 들어가기"><canvas></canvas><span class="hq-say"></span>${plateOf(d)}</button>`;}).join('')}</div>`).join('');
  rooms=floors.flatMap(([,ids])=>ids).map(id=>({d:deptOf(id),room:PartisanOffice.room({canvas:door(id).querySelector('canvas'),kind:id,tall:true})}));}
 function cutaway(){const C=globalThis.PartisanCut,el=$('hqFloors'),ids=C.WIDE.flat();el.classList.add('cut');el.innerHTML=C.mass()+ids.map(id=>{const d=deptOf(id),at=`class="hq-room${id==='meet'?' hq-meet':''}" style="${C.place(id)}"`,in1=`<canvas></canvas><span class="hq-bubs"></span>${plateOf(d)}`;return id==='meet'?`<div ${at}>${plateOf(d)}</div>`:`<button type="button" ${at} data-dept="${id}" aria-label="${d.name}${d.rest?'':' 들어가기'}">${in1}</button>`;}).join('');
  rooms=ids.filter(id=>id!=='meet').map(id=>{const r={d:deptOf(id),talk:C.talk(door(id).querySelector('.hq-bubs'),esc)};r.room=PartisanOffice.room({canvas:door(id).querySelector('canvas'),kind:id,tall:true,moved:at=>r.talk.move(at)});return r;});}
 (AR?.ready||Promise.resolve(null)).then(ok=>{art=!!ok;document.body.classList.toggle('art',art);if(art)cutaway();else raise(HQ.FLOORS);if(art){document.querySelector('.hq-meet').prepend(document.querySelector('.office-room'));scene=FC.create($('hqFront'),()=>({working:onNow().map(d=>d.id),meeting:S.meeting(),month:+h.now().day.slice(4,6)}));}paint();});
 // 점심(12:00~12:40)에는 하던 일이 없는 직원이 라운지에서 쉼. 자기 방에서는 빠지므로 두 곳에 나타나지 않음
 function resting(){const m=h.now().min,out={};if(!art||m<720||m>=760||S.meeting()||busy)return out;let n=0;for(const d of DEPTS)for(const p of people(d))if(!p.work&&!trips[p.id])out[p.id]={...p,at:'lounge',slot:n++};return out;}
 // 보고하러 가기: 새 소식이 생긴 직원이 그 일을 이어받을 부서로 직접 걸어가 전하고 돌아옴. 자기 방을 나간 뒤에만 상대 방에 나타남
 const BRING={hunt:'tech',value:'fund',scout:'tech',chart:'fund',flow:'fund',trend:'fund',risk:'boss',lead:'boss',audit:'boss',trade:'boss',tester:'boss',sec:'boss'},trips={},went={};
 function bring(id,text){const to=BRING[id];if(!art||!to||trips[id]||S.meeting()||busy||document.hidden||$('staffPage').hidden||$('staffPage').classList.contains('outside')||Date.now()-(went[id]||0)<240000)return;went[id]=Date.now();trips[id]={to,text:String(text).split('\n')[0].slice(0,70),step:'leave',t:Date.now()};grid();}
 const seenIn=(dept,id)=>door(dept)?.querySelector('canvas').room?.().look?.[id];
 function travel(){const now=Date.now(),next=(t,step)=>{t.step=step;t.t=now;t.told=0;};let changed=false;for(const [id,t] of Object.entries(trips)){const home=DEPTS.find(d=>staffOf(d).includes(id)).id,was=t.step,late=now-t.t>12000;if(S.meeting()||busy)delete trips[id];else if(t.step==='leave'&&(seenIn(home,id)?.gone||late))next(t,'there');else if(t.step==='there'){const l=seenIn(t.to,id);if(!t.told&&(l?.still||late))t.told=now;if(t.told&&now-t.told>9000)next(t,'back');}else if(t.step==='back'&&(seenIn(t.to,id)?.gone||late))delete trips[id];changed||=!trips[id]||trips[id].step!==was||t.told===now;}if(changed)grid();}
 setInterval(()=>{if(Object.keys(trips).length)travel();},400);
 $('staffTeam').innerHTML=DEPTS.map(d=>`<article class="dept-card" data-dept-card="${d.id}"><button type="button" class="dept-door" data-dept="${d.id}" aria-label="${d.name} 들어가기"><b>${d.name}</b><small>${d.sub}</small></button><div class="dept-body"></div></article>`).join('');
 // 대표실 말풍선: 일하는 부서 수
 const onNow=()=>DEPTS.filter(d=>people(d).some(p=>p.work)),saying=d=>{if(d===BOSS){const n=onNow();return S.meeting()?'1층 회의 중':n.length?`일하는 중: ${n.map(x=>x.name).join(', ')}`:'지금 일하는 부서 없음';}const id=staffOf(d).find(x=>working(d,x)&&!S.down(x))||d.lead;return S.down(id)?S.meeting()?'1층 회의실에 있음':'1층에서 보고 기다림':doing(d,id);};
 // 말풍선: 방금 한 보고가 있으면 그 말, 아니면 지금 하는 일
 const line=(d,p,t)=>{const b=S.bubble();return {id:p.id,name:p.name,on:!!p.work||!!t||b?.id===p.id,text:t?t.text:b?.id===p.id?b.text:d?doing(d,p.id):''};};
 function grid(){const off=resting();if(art){const L=AR.light();$('hqFloors').style.setProperty('--sky1',AR.css(L.top));$('hqFloors').style.setProperty('--sky2',AR.css(L.low));$('hqFloors').style.setProperty('--ground',S.night()?'#3a3a44':'');}
  for(const {d,room,talk} of rooms){if(!art){room.set({people:d===BOSS?[{id:'boss',px:h.pixels('boss'),name:'대표',work:false}]:people(d,true),meeting:busy?.dept===d.id&&!busy.one,night:S.night()});const el=door(d.id),t=saying(d),s=el.querySelector('.hq-say');if(s.textContent!==t)s.textContent=t;el.classList.toggle('on',d!==BOSS&&people(d).some(p=>p.work));continue;}
   const own=d.rest?Object.values(off).filter(p=>p.at===d.id):d===BOSS?[{id:'boss',name:'대표',work:false}]:people(d,true).map(p=>off[p.id]||trips[p.id]?{...p,out:true}:p),guests=Object.entries(trips).filter(([,t])=>t.to===d.id&&t.step!=='leave').map(([id,t],i)=>({id,name:S.label(id),work:false,visit:true,slot:i,...(t.step==='back'?{out:true}:{})}));
   room.set({people:[...own,...guests],meeting:busy?.dept===d.id&&!busy.one,rest:!!d.rest,night:S.night(),bare:true});door(d.id).classList.toggle('on',own.some(p=>p.work));
   if(d.rest){talk.set(own.length?[{id:own[0].id,name:'점심',text:'12:40까지'}]:[]);continue;}
   talk.set([...own.filter(p=>!p.out&&!p.away).map(p=>p.id==='boss'?{id:'boss',name:'대표',text:''}:line(d,p)),...guests.filter(p=>trips[p.id].told).map(p=>line(null,p,trips[p.id]))]);}
  for(const d of DEPTS){const el=$('staffTeam').querySelector(`[data-dept-card=${d.id}] .dept-body`),m=last(d),html=staffOf(d).map(id=>S.card(id,busy?.dept===d.id?doing(d,id):'')).join('')+of(d).map(c=>`<button type="button" class="crew-row" data-crew="${d.id}"><b>${esc(c.name)}</b><span>${esc(c.job)}</span></button>`).join('')+(m?`<p class="dept-last"><small>${esc(when(m))}</small>${esc(m.text.split('\n').filter(x=>x.trim()).slice(0,3).join(' ').slice(0,170))}</p>`:'');if(el.dataset.html!==html){el.innerHTML=html;el.dataset.html=html;}}}
 // 바깥 모습: 처음 열었을 때와 '사옥 밖'
 let front='';function outside(on){$('staffPage').classList.toggle('outside',on);if(on)facade();else grid();}
 function facade(){if(!$('staffPage').classList.contains('outside')||$('staffPage').hidden)return;if(scene){scene.wake();return;}if(!rooms.length)return;const o={night:S.night(),month:+h.now().day.slice(4,6),working:onNow().map(d=>d.id)},k=JSON.stringify(o);if(k!==front){front=k;$('hqFront').innerHTML=HQ.svg(o);}}
 $('hqOut').addEventListener('click',()=>outside(false));$('hqBack').addEventListener('click',()=>{outside(true);scrollTo(0,0);});
 $('hqFloors').addEventListener('click',e=>{if(document.body.classList.contains('text-edit'))return;const box=e.target.closest('[data-dept]'),id=box?.dataset.dept,man=art&&(e.target.closest('[data-say]')?.dataset.say||box?.querySelector('canvas').who?.(e));if(man&&man!=='boss'){if(crew.some(c=>c.id===man))manage(DEPTS.find(d=>d.id===crew.find(c=>c.id===man).dept));else S.open(man);return;}if(id&&deptOf(id).rest)return;if(id==='boss')$('situation').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});else if(id)enter(deptOf(id));});
 const enter=d=>{if(!d.page)S.open(d.lead);else{setOpen(d,true);h.goto(d.page);scrollTo(0,0);}};
 // ── 부서 안: 화면 위에 직원 프로필을 한 줄로. 사진과 이름은 직원 창, 아래 단추는 바로 시키기
 let picked='',seen='';
 function man(d,id,open){const c=crew.find(x=>x.id===id),m=c?(log[d.id]||[]).findLast(x=>!x.me&&!x.error&&x.name===c.name):S.lastSaid(id),jobs=c?[{name:'업무 보고',what:c.job,ai:true}]:S.cans(id);
  return `<article class="dept-man ${working(d,id)?'on':''}"><button type="button" class="man-face" data-face="${id}" aria-label="${esc(c?c.name:S.label(id))} 보기">${h.sprite(id)}</button><div><header><b ${c?'':`data-staff-name="${id}"`}>${esc(c?c.name:S.label(id))}</b><small>${esc(c?c.job:S.person(id).title)}</small></header><i>${esc(doing(d,id))}</i>${open?`${m?`<p><small>${esc(when(m))}</small>${esc(m.text.split('\n').find(x=>x.trim())||'')}</p>`:''}<div class="man-can"><button type="button" class="talk" data-man-talk="${id}">대화</button>${jobs.map((x,n)=>`<button type="button" data-man-do="${id}" data-n="${n}" title="${esc(x.what)}">${esc(x.name)}${x.ai?'<em>AI</em>':''}</button>`).join('')}${c?`<button type="button" data-man-edit="${id}">업무 바꾸기</button>`:''}</div>`:''}</div></article>`;}
 // 시킬 종목: 차트에서 보는 종목을 따라가고, 고르면 다음에 종목을 바꿔 볼 때까지 그대로
 function stocks(show){$('deptPick').hidden=!show;if(!show)return;const sel=h.selected();if(sel!==seen){seen=sel;picked=sel;}const l=S.targets(),all=l.flatMap(x=>x[1]);if(picked&&!all.includes(picked))l.unshift(['보는 종목',[picked]]);const html=l.map(([n,a])=>`<optgroup label="${esc(n)}">${a.map(c=>`<option value="${esc(c)}">${esc(h.name(c))}</option>`).join('')}</optgroup>`).join('')||'<option value="">종목 없음</option>',el=$('deptStock');if(el.dataset.html!==html){el.innerHTML=html;el.dataset.html=html;}if(picked&&el.value!==picked)el.value=picked;}
 function bar(){const d=now;$('deptBar').hidden=!d;if(!d)return;const open=isOpen(d),chatOn=desk??open;
  $('deptName').textContent=d.name;$('deptSub').textContent=d.work;stocks(open&&staffOf(d).some(id=>S.cans(id).some(x=>x.stock)));
  const html=[...staffOf(d),...of(d).map(c=>c.id)].map(id=>man(d,id,open)).join('');if($('deptPeople').dataset.html!==html){$('deptPeople').innerHTML=html;$('deptPeople').dataset.html=html;}
  $('deptBar').classList.toggle('folded',!open);$('deptFold').textContent=open?'접기':'펼치기';$('deptMeet').textContent=chatOn?'대화 닫기':'대화';$('deptMeet').classList.toggle('primary',!chatOn);$('deptDesk').hidden=!chatOn;$('deptBar').classList.toggle('talking',chatOn);$('deptAll').disabled=!!busy;if(chatOn)talk();}
 function talk(){const men=[...staffOf(now).map(id=>[id,S.label(id)]),...of(now).map(c=>[c.id,c.name])],sel=$('deptTo'),opts=men.map(([id,n])=>`<option value="${id}">${esc(n)}</option>`).join('');if(sel.dataset.html!==opts){sel.innerHTML=opts;sel.dataset.html=opts;sel.value=men.some(m=>m[0]===toWho[now.id])?toWho[now.id]:now.lead;}sel.hidden=men.length<2;
  const el=$('deptLog'),list=log[now.id]||[],html=list.map(m=>`<div class="dept-msg ${m.me?'me':''} ${m.error?'error':''}"><small>${esc(when(m))}</small><b>${m.me?'나':esc(m.name)}</b><p>${esc(m.text)}</p></div>`).join('')+(busy?.dept===now.id?busy.text?`<div class="dept-msg"><small></small><b>${esc(busy.name)}</b><p>${esc(busy.text)}</p></div>`:`<p class="meet-wait">${esc(busy.name)} 답하는 중…</p>`:'');
  if(el.dataset.html!==html||el.dataset.d!==now.id){el.innerHTML=html;el.dataset.html=html;el.dataset.d=now.id;el.scrollTop=el.scrollHeight;}$('deptSend').disabled=!!busy;$('deptStop').hidden=busy?.dept!==now.id;}
 function paint(){if(!$('staffPage').hidden){if($('staffPage').classList.contains('outside'))facade();else grid();}if(now)bar();}
 function put(d,o){const k=h.now();log[d.id]=[...(log[d.id]||[]),{day:k.day,at:k.text.slice(11,16),...o}].slice(-40);store(LOG,log);}
 // 부서 회의: 더한 직원부터 자기 업무로 답하고 부서 담당이 마지막에 묶음. 검색 시작처럼 화면이 할 일은 바로 실행
 async function meet(d,q){if(busy){h.notify('다른 부서 회의가 끝난 뒤에 시켜 주세요');return;}q=text(q,1000);const T=PartisanStaffTalk,kind=q?T.intent(q,!!S.stock(q)):'ask';put(d,{me:true,text:q||'맡은 일을 보고해 주세요.'});const job=busy={dept:d.id,who:d.lead,name:S.label(d.lead),stop:false};paint();
  try{
   if(!['ask','report','hello','found','good'].includes(kind)){const out=await S.say(q,d.lead);put(d,{name:S.label(d.lead),text:out||'지금은 답할 수 없습니다. 앞의 지시가 끝난 뒤 다시 시켜 주세요.'});return;}
   if(!h.connected())throw Error('시세를 먼저 연결하세요');const ai=await h.ai();if(!ai.ready)throw Error(h.need);const facts=await S.deptFacts(d,q),said=[],past=(log[d.id]||[]).slice(-9,-1).filter(m=>!m.error).map(m=>({누가:m.me?'대표':m.name,말:m.text.slice(0,600)}));let bad=0;
   const run={id:'d-'+crypto.randomUUID(),name:d.name+' 회의'};for(const m of [...of(d).map(c=>({...c,crew:true})),...(d.also||[]).map(id=>({id,name:S.label(id),job:S.person(id).title.split(' · ')[1]})),{id:d.lead,name:S.label(d.lead),job:d.work}]){if(job.stop)break;Object.assign(job,{who:m.id,name:m.name});paint();
    try{const r=await h.request('/ai/ask',{purpose:'staff_dept',facts:{부서:d.name,직원:{이름:m.name,업무:m.job,...(m.crew?m.trait?{성격:m.trait}:{}:{성격:PartisanPersona.line(m.id)}),부서장:m.id===d.lead},...facts,대표말:q||'맡은 일을 보고해 주세요.',...(past.length?{지난대화:past}:{}),...(said.length?{앞선보고:said}:{}),...(m.crew?{}:S.notes(m.id))},run,provider:ai.provider,key:ai.key,model:ai.model});if(job.stop)break;
     const t=r.text.trim();said.push({직원:m.name,내용:t});put(d,{name:m.name,text:t});if(!m.crew)S.report(m.id,`${d.name} 회의 · ${t.split('\n').find(x=>x.trim())||''}`);}
    catch(e){put(d,{name:m.name,text:'답하지 못했습니다. '+e.message,error:true});if(++bad>1)break;}paint();}
  }catch(e){put(d,{name:S.label(d.lead),text:'회의를 열지 못했습니다. '+e.message,error:true});}
  finally{busy=null;paint();}}
 // 직원 한 명과 바로 주고받기. 이름을 부르면 그 직원이, 아니면 고른 직원이 답함
 async function chat(d,q,to=''){q=text(q,1000);if(!q||busy)return;const men=[...staffOf(d).map(id=>({id,name:S.label(id)})),...of(d)],id=to||PartisanStaffTalk.who(q,men).id||(men.some(m=>m.id===$('deptTo').value)?$('deptTo').value:d.lead),who=men.find(m=>m.id===id),c=crew.find(x=>x.id===id),ctrl=new AbortController(),run={id:'d-'+crypto.randomUUID(),name:d.name+' 대화'};
  toWho[d.id]=id;$('deptTo').value=id;const past=(log[d.id]||[]).filter(m=>!m.error).slice(-8).map(m=>({누가:m.me?'대표':m.name,말:m.text.slice(0,600)}));put(d,{me:true,text:q});const job=busy={dept:d.id,who:id,name:who.name,one:true,ctrl,text:''},piece=t=>{job.text=t;if(now?.id===d.id&&!$('deptDesk').hidden)talk();};paint();
  try{let out='';if(!c)out=await S.say(q,id,{typed:true,text:'',signal:ctrl.signal,run,piece});
   else{if(!h.connected())throw Error('시세를 먼저 연결하세요');const ai=await h.ai();if(!ai.ready)throw Error(h.need);let t='';out=(await h.askStream({purpose:'staff_dept',quick:true,facts:{부서:d.name,직원:{이름:c.name,업무:c.job,...(c.trait?{성격:c.trait}:{}),부서장:false},...await S.deptFacts(d,q),대표말:q,...(past.length?{지난대화:past}:{})},run,provider:ai.provider,key:ai.key,model:ai.model},x=>piece(t+=x),ctrl.signal)).text.trim();}
   put(d,{name:who.name,text:out||(ctrl.signal.aborted?'말을 멈췄습니다.':'지금은 답할 수 없습니다. 앞의 지시가 끝난 뒤 다시 말씀해 주세요.')});}
  catch(e){put(d,e.name==='AbortError'?{name:who.name,text:job.text||'말을 멈췄습니다.'}:{name:who.name,text:'답하지 못했습니다. '+e.message,error:true});}
  finally{busy=null;paint();if(now?.id===d.id&&!$('deptDesk').hidden&&matchMedia('(hover:hover)').matches)$('deptSay').focus();}}
 // ── 직원 추가
 function manage(d){if(!d)return;adding=d;$('crewTitle').textContent=`${d.name} 직원`;$('crewList').innerHTML=staffOf(d).map(id=>`<p><b>${esc(S.label(id))}</b> ${esc(S.person(id).title)}</p>`).join('')+`<p><small>${esc(d.work)}</small></p>`+of(d).map(c=>`<article class="note"><div><b>${esc(c.name)}</b><p>${esc(c.job)}</p>${c.trait?`<small>${esc(c.trait)}</small>`:''}</div><div class="button-row"><button type="button" class="button" data-look="${c.id}">캐릭터</button><button type="button" class="button" data-crew-del="${c.id}">지우기</button></div></article>`).join('');
  const full=of(d).length>=MAX;$('crewNew').hidden=full;$('crewFull').hidden=!full;if(!$('crewDialog').open){$('crewName').value=$('crewJob').value=$('crewTrait').value='';$('crewDialog').showModal();}}
 $('crewForm').addEventListener('submit',e=>{e.preventDefault();const next=clean([...crew,{id:'c-'+crypto.randomUUID().slice(0,8),dept:adding.id,name:$('crewName').value,job:$('crewJob').value,trait:$('crewTrait').value}]);if(next.length===crew.length){h.notify('이름과 맡길 업무를 적어 주세요');return;}crew=next;$('crewDialog').close();saved();h.notify(`${adding.name}에 ${crew.at(-1).name} 직원을 추가했습니다`);});
 $('crewList').addEventListener('click',e=>{const who=e.target.closest('[data-look]')?.dataset.look;if(who){$('crewDialog').close();h.lookOpen(who);return;}const id=e.target.closest('[data-crew-del]')?.dataset.crewDel;if(id){crew=crew.filter(c=>c.id!==id);saved();manage(adding);}});
 // ── 새 화면: 리서치부, 리스크관리부
 const flows={};let us=null,usAt=0,reading=false,checking=false;
 const pct=v=>v==null?'—':`<b class="${v>0?'up':v<0?'down':''}">${v>0?'+':''}${(+v).toFixed(2)}%</b>`,streak=n=>!n?'—':`${Math.abs(n)}일째 ${n>0?'순매수':'순매도'}`,link=n=>/^https?:/.test(n.link)?`<a href="${esc(n.link)}" target="_blank" rel="noopener noreferrer">${esc(n.title)}</a>`:esc(n.title);
 function research(){if($('researchPage').hidden)return;const codes=h.codes().slice(0,12);
  $('researchUs').innerHTML=!us?'<p class="empty-note">받지 않음</p>':['지수','업종','종목','위험'].map(g=>`<div><h4>${g==='위험'?'위험 지표':g}</h4><p>${us.items.filter(x=>x.group===g&&!x.error).map(x=>`<span>${esc(x.name)} ${x.sym==='^TNX'?`${x.price}% (${x.diff>0?'+':''}${x.diff.toFixed(2)}%p)`:pct(x.chg)}</span>`).join('')||'받지 못함'}</p></div>`).join('');$('researchDay').textContent=us?.day?`${+us.day.slice(4,6)}월 ${+us.day.slice(6)}일${us.live?' 장중':' 마감'}`:'';
  $('researchRows').innerHTML=codes.map(c=>{const f=flows[c],s=f?.sum||{};return `<tr><td><button type="button" class="symbol-link" data-screen-open="${esc(c)}"><b>${esc(h.name(c))}</b></button></td>${f?`<td>${f.sum?h.money(s.외국인5일합):'—'}<small>${streak(s.외국인연속일)}</small></td><td>${f.sum?h.money(s.기관5일합):'—'}<small>${streak(s.기관연속일)}</small></td><td>${pct(s['외국인기관5일합_거래량대비%'])}</td><td class="news-cell">${f.news?f.news.map(link).join('<br>')||'최근 뉴스 없음':'받지 못함'}</td>`:'<td colspan="4">아직 받지 않음</td>'}</tr>`;}).join('')||'<tr><td colspan="5">보유하거나 관심 종목에 넣은 종목이 없습니다.</td></tr>';
  h.market?.paint();h.trend.paint();$('researchStat').textContent=reading?'받는 중':'';$('researchLoad').disabled=reading;}
 async function readAll(force){if(reading||!h.connected())return;h.trend.load(force);h.market?.load(force);reading=true;research();try{
  if(force||Date.now()-usAt>600000){const a=await h.request('/market/us',{}).catch(()=>null);if(a){us=a;usAt=Date.now();}research();}
  for(const c of h.codes().slice(0,12)){if($('researchPage').hidden)break;if(!force&&Date.now()-(flows[c]?.at||0)<600000)continue;const [f,n]=await Promise.all([h.request('/krx/flow',{code:c}).catch(()=>null),h.request('/news',{q:h.name(c),n:10}).catch(()=>null)]);flows[c]={at:Date.now(),sum:f?.items?.length?h.flowSum(f.items):null,news:n?(n.items||[]).filter(x=>x.title.includes(h.name(c))).slice(0,2):null};research();}
 }finally{reading=false;research();}}
 function risk(){if($('riskPage').hidden)return;const rows=h.rows(),rank=r=>typeof r.stop==='string'?-99:-r.stop['지지까지%'];
  $('riskFund').textContent=h.fund()||'계좌를 조회하면 회사 자금을 계산합니다.';$('riskStat').textContent=checking?'확인 중':'';$('riskLoad').disabled=checking;
  $('riskRows').innerHTML=[...rows].sort((a,b)=>rank(a)-rank(b)).map(r=>{const s=r.stop,ok=s&&typeof s==='object';return `<tr><td><button type="button" class="symbol-link" data-screen-open="${esc(r.code)}"><b>${esc(r.name)}</b>${r.hold?'<small>보유</small>':''}</button></td><td>${h.money(r.price)}원<small>${pct(r.chg)}</small></td><td>${r.sup>0?h.money(r.sup)+'원':'—'}</td><td>${ok?pct(s['지지까지%']):r.sup>0?'<b class="down">지지 아래</b>':'—'}</td><td>${ok&&s.지지까지_하루변동폭배수!=null?s.지지까지_하루변동폭배수.toFixed(1)+'배':'—'}</td><td>${ok&&s.손익비!=null?s.손익비.toFixed(1):'—'}</td></tr>`;}).join('')||'<tr><td colspan="6">시세를 받은 종목이 없습니다.</td></tr>';}
 async function check(force){if(checking||!h.connected())return;checking=true;risk();try{const have=new Set(h.rows().map(r=>r.code));for(const c of h.codes().slice(0,30)){if($('riskPage').hidden)break;if(!force&&have.has(c))continue;try{await h.refresh(c);}catch(_){}risk();}}finally{checking=false;risk();}}
 $('researchLoad').addEventListener('click',()=>readAll(true));$('riskLoad').addEventListener('click',()=>check(true));
 // ── 누르기
 $('staffTeam').addEventListener('click',e=>{const a=e.target.closest('[data-dept]')?.dataset.dept,c=e.target.closest('[data-crew]')?.dataset.crew;if(c)manage(DEPTS.find(d=>d.id===c));else if(a)enter(deptOf(a));});
 $('deptPeople').addEventListener('click',e=>{const x=e.target.closest('button')?.dataset;if(!x||document.body.classList.contains('text-edit'))return;if(x.face){if(crew.some(c=>c.id===x.face))manage(now);else S.open(x.face);return;}if(x.manEdit){manage(now);return;}
  if(x.manTalk){toWho[now.id]=x.manTalk;desk=true;bar();$('deptTo').value=x.manTalk;$('deptSay').focus();return;}if(!x.manDo)return;const id=x.manDo,own=crew.some(c=>c.id===id),job=own?null:S.cans(id)[+x.n],code=job?.stock?$('deptStock').value:'';
  if(job?.stock&&!code){h.notify('종목이 없습니다. 관심 종목을 먼저 넣어 주세요');return;}if(busy){h.notify('앞의 답이 끝난 뒤에 시켜 주세요');return;}const q=own?'맡은 업무를 보고해 줘':S.doCan(id,+x.n,code);if(q){desk=true;chat(now,q,id);}else bar();});
 $('deptFold').addEventListener('click',()=>{setOpen(now,!isOpen(now));bar();});$('deptAdd').addEventListener('click',()=>manage(now));$('deptStock').addEventListener('change',e=>{picked=e.target.value;});
 $('deptMeet').addEventListener('click',()=>{desk=$('deptDesk').hidden;bar();if(desk)$('deptSay').focus();});$('deptAll').addEventListener('click',()=>{desk=true;meet(now,'');});$('deptTo').addEventListener('change',e=>{toWho[now.id]=e.target.value;});$('deptAsk').addEventListener('submit',e=>{e.preventDefault();if(busy)return;const q=$('deptSay').value;$('deptSay').value='';chat(now,q);});
 $('deptStop').addEventListener('click',()=>{if(busy?.one){busy.ctrl.abort();return;}if(busy){busy.stop=true;h.notify('지금 답이 끝나면 멈춥니다');}});
 new ResizeObserver(()=>document.body.style.setProperty('--dept',$('deptBar').offsetHeight+'px')).observe($('deptBar'));setInterval(()=>{if(!document.hidden)paint();},2000);
 return {outside,bring,nameOf:id=>crew.find(c=>c.id===id)?.name||'',show(page){const d=DEPTS.find(x=>x.page===page)||null;if(d!==now)desk=busy?.dept===d?.id?true:null;now=d;bar();if(page==='staff')outside(false);if(page==='research'){research();readAll();}if(page==='risk'){risk();check();}},paint,busy:()=>!!busy,crewOf:lead=>of(byLead(lead)||{}).map(c=>({이름:c.name,업무:c.job})),flows:()=>Object.entries(flows).filter(([,f])=>f.sum).map(([c,f])=>({code:c,종목:h.name(c),...f.sum,뉴스:(f.news||[]).map(n=>n.title)})),reload(){crew=clean(read(KEY,[]));paint();}};
}
return {DEPTS,KEY,MAX,clean,create};
});
