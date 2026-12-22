/* 직원 — 역할을 나눈 AI가 한 종목을 두고 차례로 의견을 내는 회의. 의견은 중계기 PC에 남김(다음 단계의 채점·훈련 자료).
   주문과 연결하지 않음. 결정은 사용자가 함 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanStaff=api;})(globalThis,function(){
'use strict';
const TEAM=[
 {id:'scout',name:'도윤',role:'종목 발굴',title:'기술분석팀 대리 · 종목 발굴',hair:'#8a5a34',top:'#2f7d62',mark:'cap'},
 {id:'chart',name:'서진',role:'차트',title:'기술분석팀 과장 · 차트 분석',hair:'#23262b',top:'#3f6fb0',mark:'glasses'},
 {id:'flow',name:'하린',role:'수급 · 뉴스',title:'리서치팀 대리 · 수급·뉴스',hair:'#b9783c',top:'#a5662c',mark:'headset'},
 {id:'risk',name:'태오',role:'위험',title:'리스크관리팀장',hair:'#5b5f66',top:'#a33d3d',mark:'tie'},
 {id:'lead',name:'지안',role:'팀장',title:'운용본부장',hair:'#3a2a22',top:'#c9ccd1',mark:'suit'}];
// 비서는 회의에 들어가지 않고 사용자의 일정과 다른 업무를 맡음
const SEC={id:'sec',name:'소율',role:'비서',title:'비서실 · 일정과 업무',hair:'#6b3b2e',top:'#6d5a8c',mark:'clip'},STAFF=[...TEAM,SEC];
const STANCE=['찬성','중립','반대'];
// h 머리 s 얼굴 e 눈 t 옷 x 소품 d 바지
const BODY=['....hhhh....','...hhhhhh...','..hhhhhhhh..','..hssssssh..','..ssesseSs..'.toLowerCase(),'..ssssssss..','...ssssss...','..tttttttt..','.tttttttttt.','.sttttttttS.'.toLowerCase(),'.sttttttttS.'.toLowerCase(),'...dddddd...','...dd..dd...','...dd..dd...'];
const MARK={cap:[[1,'...xxxxxx...'],[2,'..xxxxxxxxx.']],glasses:[[4,'..xexxxxex..']],headset:[[3,'.x........x.'],[4,'.x........x.'],[5,'.x......xx..']],tie:[[7,'.....xx.....'],[8,'.....xx.....'],[9,'.....xx.....']],suit:[[7,'....wxxw....'],[8,'.....xx.....']],clip:[[2,'..x.........'],[7,'....xxxx....']]};
const MARKC={cap:'#46a37f',glasses:'#9fc3ee',headset:'#d6d6d6',tie:'#e8c35a',suit:'#c8323c',clip:'#e6b0c4'};
function pixels(m){const g=BODY.map(r=>[...r]);for(const [y,row] of MARK[m.mark])[...row].forEach((c,x)=>{if(c!=='.')g[y][x]=c;});
 const color={h:m.hair,s:'#e8b98f',e:'#1b1b1b',t:m.top,d:'#2c2f36',x:MARKC[m.mark],w:'#ffffff'},out=[];
 g.forEach((r,y)=>r.forEach((c,x)=>{if(color[c])out.push([x,y,color[c]]);}));return out;}
const sprite=m=>`<svg class="sprite" viewBox="0 0 12 14" shape-rendering="crispEdges" aria-hidden="true">${pixels(m).map(([x,y,c])=>`<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${c}"/>`).join('')}</svg>`;
// 첫 줄 "의견: 찬성 · 확신 3" 을 읽음. 형식이 다르면 의견 없음으로 둠(짐작하지 않음)
function parse(text){const s=String(text||'').trim(),m=/^[\s*#]*의견\s*[:：]\s*\**\s*(찬성|중립|반대)\**(?:[^\n]*?확신\s*[:：]?\s*([1-5])(?!\d))?[^\n]*\n?/.exec(s);return m?{stance:m[1],conf:m[2]?+m[2]:null,text:s.slice(m[0].length).trim()}:{stance:'',conf:null,text:s};}
// 성적: 찬성은 코스피보다 나았으면, 반대는 못했으면 맞음. 중립은 채점하지 않음. 같은 종목·같은 기준일은 첫 회의만
const ENOUGH=20;
const right=(stance,ex)=>stance==='찬성'?ex>0:stance==='반대'?ex<0:null;
function score(list,who){const seen=new Set(),r={n:0,hit:0,mid:0,wait:0,yes:[],no:[],won:0,all:0};
 for(const m of [...list].reverse()){const o=m.items.find(x=>x.who===who);if(!o||!o.stance)continue;const g=m.grade;if(!g){r.wait++;continue;}if(g.ex==null)continue;
  const k=m.code+g.from;if(seen.has(k))continue;seen.add(k);r.all++;if(g.ex>0)r.won++;const ok=right(o.stance,g.ex);if(ok===null){r.mid++;continue;}r.n++;if(ok)r.hit++;(o.stance==='찬성'?r.yes:r.no).push(g.ex);}
 const avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;return {...r,enough:r.n>=ENOUGH,yesAvg:avg(r.yes),noAvg:avg(r.no),yes:r.yes.length,no:r.no.length};}
const REVIEW={'차트':'chart','수급뉴스':'flow','수급·뉴스':'flow','수급 · 뉴스':'flow','위험':'risk','팀장':'lead'};
function lessons(text){const out=[];for(const line of String(text||'').split('\n')){const m=/^[\s\-*•]*\**(차트|수급\s*·?\s*뉴스|위험|팀장)\**\s*[:：]\s*\**\s*(.+)$/.exec(line);if(!m)continue;const who=REVIEW[m[1].replace(/\s/g,'')],t=m[2].trim();if(who&&!/^(교훈\s*)?없음/.test(t)&&!out.some(x=>x.who===who))out.push({who,text:t});}return out;}
// 회의가 겹치거나 많거나 근거가 약할 때 알려 줄 말. m: 방금 끝난 회의, list: m 을 포함한 기록
function advise(m,list){const today=list.filter(x=>x.day===m.day),same=today.filter(x=>x.code===m.code).length,ai=m.items.filter(o=>o.who!=='scout'&&!o.error),clear=ai.filter(o=>['찬성','반대'].includes(o.stance)&&(o.conf??3)>=3).length,out=[];
 if(same>1)out.push(['risk',`오늘 ${m.name} 회의가 ${same}번째입니다. 일봉 자료가 같아 결론이 크게 달라지기 어렵습니다. 새 종목을 보거나 내일 다시 여는 것이 낫습니다.`]);
 else if(today.length>=10&&today.length%5===0)out.push(['risk',`오늘 회의가 ${today.length}회입니다. 종목이 많아지면 한 번에 볼 위험도 늘어납니다. 찬성이 모인 종목만 남기고 정리하는 것이 좋겠습니다.`]);
 if(ai.length&&!m.stopped&&clear<ai.length/2)out.push(['flow',`${m.name} 회의는 판단이 뚜렷한 의견이 ${ai.length}명 중 ${clear}명뿐입니다. 근거가 약한 회의라 이 결론만으로 정하지 않는 것이 좋겠습니다.`]);
 return out;}
const PLANS='partisan.plans',okDay=d=>/^20\d{6}$/.test(d||'')&&!Number.isNaN(Date.parse(`${d.slice(0,4)}-${d.slice(4,6)}-${d.slice(6)}T00:00:00Z`)),okTime=t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t||'');
const cleanPlans=a=>(Array.isArray(a)?a:[]).filter(p=>p&&typeof p.text==='string'&&p.text.trim()&&typeof p.id==='string').map(p=>({id:p.id,text:p.text.trim().slice(0,200),day:okDay(p.day)?p.day:'',time:okDay(p.day)&&okTime(p.time)?p.time:'',done:p.done===true,...(p.rang?{rang:String(p.rang)}:{})})).slice(-300);
// 비서 답 끝의 <<실행>>[…]<</실행>> 을 일정에 반영. 일정 말고는 아무것도 바꾸지 못함
function planRun(text,plans,id){const i=text.indexOf('<<');let acts=[];if(i>=0){const m=text.match(/<<\s*실행\s*>>([\s\S]*?)(<<|$)/);try{const a=JSON.parse(m[1].trim());acts=Array.isArray(a)?a:[a];}catch(_){}}
 let out=[...plans];const did=[],day=d=>String(d||'').replace(/\D/g,'');
 for(const a of acts.slice(0,20)){if(!a||typeof a!=='object')continue;const p=out.find(x=>x.id===a.id);
  if(a.do==='추가'){const [q]=cleanPlans([{id:id(),text:String(a.text||''),day:day(a.day),time:a.time}]);if(q){out.push(q);did.push('추가 · '+planLine(q));}}
  else if(a.do==='변경'&&p){const [q]=cleanPlans([{...p,text:String(a.text||p.text),day:a.day===undefined?p.day:day(a.day),time:a.time===undefined?p.time:a.time}]);if(q){delete q.rang;out[out.indexOf(p)]=q;did.push('변경 · '+planLine(q));}}
  else if(a.do==='완료'&&p){out[out.indexOf(p)]={...p,done:true};did.push('완료 · '+p.text);}
  else if(a.do==='삭제'&&p){out.splice(out.indexOf(p),1);did.push('삭제 · '+p.text);}}
 return {text:(i<0?text:text.slice(0,i)).trim(),plans:out,did};}
const planLine=p=>`${p.day?`${+p.day.slice(4,6)}월 ${+p.day.slice(6)}일 `:''}${p.time?p.time+' ':''}${p.text}`;
const planSort=a=>[...a].sort((x,y)=>(x.day||'9')<(y.day||'9')?-1:(x.day||'9')>(y.day||'9')?1:(x.time||'')<(y.time||'')?-1:1);
function create(h){
 const $=id=>document.getElementById(id),esc=h.escape,CFG='partisan.staff';
 let list=[],notes=[],open='',reviewing='',settled=0,duty=null,known=-1,dutyBusy=false,loaded=false,error='',shown='',live=null,stop=false;
 const cfg=(()=>{let d={};try{d=JSON.parse(localStorage.getItem(CFG)||'{}')||{};}catch(_){}return {names:d.names&&typeof d.names==='object'?d.names:{},seen:Array.isArray(d.seen)?d.seen.slice(0,300):[],day:String(d.day||'')};})();
 const used=()=>list.filter(x=>x.day===h.now().day).length;
 // ── 보고 — 실제로 일어난 일만 말풍선과 보고 창에 차례로 보여 줌
 const FEED='partisan.staff.feed';let feed=(()=>{try{const d=JSON.parse(localStorage.getItem(FEED)||'[]');return Array.isArray(d)?d.slice(-80):[];}catch(_){return [];}})(),queue=[],bubble=null,talk=null,talkEnd=0,lastWho='lead',lastCode='',told=null;
 const first=t=>String(t).split('\n').map(x=>x.trim()).find(Boolean)||'';
 function post(o){feed.push({at:h.now().text.slice(11,16),day:h.now().day,...o});feed=feed.slice(-80);try{localStorage.setItem(FEED,JSON.stringify(feed));}catch(_){}paintFeed();}
 function report(id,text){text=String(text).trim();if(!text)return;post({who:id,text});queue.push({id,text:first(text).slice(0,90)});queue=queue.slice(-5);nextBubble();}
 function nextBubble(){const t=Date.now();if(bubble&&t<(queue.length?bubble.least:bubble.until))return;bubble=queue.shift()||null;if(bubble){bubble.least=t+3500;bubble.until=t+9000;}const el=$('officeTalk');el.hidden=!bubble;el.textContent=bubble?`${nameOf(STAFF.find(p=>p.id===bubble.id))}: ${bubble.text}`:'';paintOffice();}
 function place(at){if(!bubble)return;const el=$('officeTalk'),p=at(bubble.id),w=el.offsetWidth,W=$('staffOffice').clientWidth,x=Math.max(4,Math.min(W-w-4,p.x-w/2));el.style.left=x+'px';el.style.top=Math.max(4,p.y-el.offsetHeight-8)+'px';el.style.setProperty('--tail',Math.max(8,Math.min(w-14,p.x-x-4))+'px');}
 function paintFeed(){if($('staffPage').hidden)return;const el=$('staffFeed'),end=el.scrollHeight-el.scrollTop-el.clientHeight<40||!el.childElementCount;
  el.innerHTML=feed.map(f=>{const p=STAFF.find(x=>x.id===f.who);return `<div class="feed-row ${f.me?'me':''}"><small>${f.day===h.now().day?esc(f.at):`${esc(String(f.day).slice(4,6))}.${esc(String(f.day).slice(6))} ${esc(f.at)}`}</small><b>${f.me?'나':esc(p?nameOf(p):'')}</b><p>${esc(f.text)}</p></div>`;}).join('')||'<div class="empty-note">보고 없음</div>';if(end)el.scrollTop=el.scrollHeight;}
 setInterval(()=>{if(talk&&!talk.busy&&Date.now()>talkEnd){talk=null;paintOffice();}if(bubble||queue.length)nextBubble();},500);
 // ── 지시 — 이름을 부르고 시킴. 부르지 않으면 방금 말한 직원이 받음
 async function say(text,spoken=false){text=String(text).trim().slice(0,1000);if(!text)return '';if(talk?.busy){h.notify('앞의 지시에 답하는 중입니다');return '';}
  const T=PartisanStaffTalk,to=T.who(text,STAFF.map(m=>({id:m.id,name:nameOf(m)}))),id=to.id||(/(일정|약속|미팅|할 ?일|스케줄|비서)/.test(text)?'sec':lastWho),p=STAFF.find(m=>m.id===id),rest=to.rest,named=T.stock(rest,h.items()),code=named||(/(이 ?종목|이거|이 ?차트|지금 자리|여기)/.test(rest)?lastCode||$('staffStock').value:''),kind=!rest?'hello':T.intent(rest,!!named);
  lastWho=id;if(code)lastCode=code;const past=feed.filter(f=>f.day===h.now().day&&(f.who===id||f.to===id)).slice(-8).map(f=>({role:f.me?'user':'assistant',text:f.text}));post({me:true,to:id,text});
  talk={id,busy:true};paintOffice();render();let out='';
  try{
   if(id==='sec'&&kind!=='hello'&&kind!=='order')out=await secretary(rest,past,spoken);
   else if(kind==='hello')out='네, 말씀하세요.';
   else if(kind==='order')out='주문은 제가 넣을 수 없습니다. 주문 화면에서 직접 확인하고 넣어 주세요.';
   else if(kind==='meet'){const c=code||$('staffStock').value;if(live)out='지금 회의 중입니다.';else if(!c)out='어느 종목으로 회의할지 말씀해 주세요.';else{out=`${h.name(c)} 회의를 시작합니다.`;setTimeout(()=>run(c),1500);}}
   else if(kind==='stop'){out=live?'회의를 중단합니다.':'진행 중인 회의가 없습니다.';if(live)stop=true;}
   else if(kind==='scanOn'||kind==='scanOff'){const on=kind==='scanOn',s=h.scan();if(s.on!==on)h.scanToggle();out=on?s.on?`이미 검색 중입니다. ${s.status}`:'전 종목 차트 검색을 시작합니다.':'검색을 멈췄습니다.';}
   else if(kind==='found'){const s=h.scan();out=s.hits.length?`조건에 맞는 종목 ${s.hits.length}개입니다.\n${s.hits.slice(0,10).map(x=>`${x.name} · ${x.why}`).join('\n')}`:`조건에 맞는 종목이 없습니다.${s.near.length?` 가까운 종목은 ${s.near.slice(0,3).map(x=>x.name).join(', ')}입니다.`:''}${s.on?'':' 지금 검색이 꺼져 있습니다.'}`;}
   else if(kind==='dutyOn'||kind==='dutyOff'){const on=kind==='dutyOn';if(!!duty?.on!==on)await dutySet(on);out=!!duty?.on===on?on?'상시 근무를 켰습니다. 평일 15:40 뒤에 시작합니다.':'상시 근무를 껐습니다.':'상시 근무를 바꾸지 못했습니다.';}
   else if(kind==='chart'){const c=code||lastCode||$('staffStock').value;if(!c)out='어느 종목 차트인지 말씀해 주세요.';else{out=`${h.name(c)} 차트를 열겠습니다.`;setTimeout(()=>h.chart(c),1800);}}
   else if(kind==='report'){const m=list[0],o=m?.items.find(x=>x.who===id);out=`${doing(id)}.${o&&!o.error?` 최근 회의 ${m.name}: ${o.stance||'의견 없음'}. ${first(o.text)}`:''}`;}
   else if(kind==='note'&&id!=='scout'){if(!await note({op:'boss',who:id,text:rest}))throw Error('수첩에 적지 못했습니다');out='수첩에 적었습니다. 다음 회의부터 지키겠습니다.';}
   else{if(!h.connected())throw Error('시세를 먼저 연결하세요');const ai=await h.ai();if(!ai.ready)throw Error(h.need);const s=h.scan(),b=book(id),facts={직원:{이름:nameOf(p),직책:p.title,담당:p.role},지금시각:h.now().text,지금하는일:doing(id),찾은종목:s.hits.slice(0,20).map(x=>`${x.name} · ${x.why}`),최근회의:list.slice(0,5).map(m=>({종목:m.name,때:m.at.slice(0,16),의견:Object.fromEntries(m.items.filter(o=>!o.error).map(o=>[TEAM.find(x=>x.id===o.who)?.role||'',o.stance||'없음'])),내의견:m.items.find(o=>o.who===id&&!o.error)?.text||''}))};
    if(b.length)facts.업무수첩=b.map(n=>n.text);const c=code||(past.length?lastCode:'');if(c){const f=await h.facts(c);facts.종목자료=id==='flow'?f.flow:id==='chart'?f.chart:id==='scout'?{...f.chart,조건검색:f.scout.text}:f.all;}
    out=(await h.request('/ai/ask',{purpose:'staff_talk',question:rest,facts,history:past,fast:spoken,provider:ai.provider,key:ai.key,model:ai.model})).text;}
  }catch(e){out='답하지 못했습니다. '+e.message;}
  talk={id,busy:false};talkEnd=Date.now()+10000;report(id,out);render();return out;}
 // ── 비서 — 일정은 이 화면과 PC 설정 파일에 남고(app/sync.js), 시간이 되면 알림
 const loadPlans=()=>{try{return cleanPlans(JSON.parse(localStorage.getItem(PLANS)||'[]'));}catch(_){return [];}};let plans=loadPlans();
 function savePlans(a){plans=a;try{localStorage.setItem(PLANS,JSON.stringify(plans));}catch(_){h.notify('저장 공간이 부족합니다');}render();if($('staffCard').open&&open==='sec')card();}
 const todo=()=>planSort(plans.filter(p=>!p.done)),todays=()=>todo().filter(p=>p.day===h.now().day);
 async function secretary(q,past,spoken){if(!h.connected())throw Error('시세를 먼저 연결하세요');const ai=await h.ai();if(!ai.ready)throw Error(h.need);const k=h.now(),dow='일월화수목금토'[new Date(`${k.day.slice(0,4)}-${k.day.slice(4,6)}-${k.day.slice(6)}T00:00:00Z`).getUTCDay()];
  const r=await h.request('/ai/ask',{purpose:'staff_sec',question:q,facts:{이름:nameOf(SEC),지금:`${k.text} (${dow}요일)`,일정:planSort(plans.filter(p=>!p.done||p.day===k.day)).slice(0,100).map(({id,text,day,time,done})=>({id,text,day,time,done}))},history:past,fast:spoken,provider:ai.provider,key:ai.key,model:ai.model});
  const x=planRun(r.text,plans,()=>crypto.randomUUID().slice(0,8));if(x.did.length)savePlans(x.plans);return [x.text||(x.did.length?'일정에 반영했습니다.':'다시 말씀해 주세요.'),...x.did].join('\n');}
 // 10분 전부터 한 번 알리고, 그날 처음 열었을 때 오늘 일정을 알려 줌
 function remind(){const k=h.now(),mine=todays(),due=mine.filter(p=>p.time&&p.rang!==p.day+p.time&&(m=>k.min>=m-10&&k.min<=m+30)(+p.time.slice(0,2)*60+ +p.time.slice(3)));
  if(cfg.day!==k.day){cfg.day=k.day;saveCfg();if(mine.length)report('sec',`오늘 일정 ${mine.length}건입니다.\n${mine.map(p=>`${p.time||'시간 없음'} ${p.text}`).join('\n')}`);}
  if(!due.length)return;savePlans(plans.map(p=>due.some(d=>d.id===p.id)?{...p,rang:p.day+p.time}:p));for(const p of due){report('sec',`${p.time} ${p.text}`);h.notify(`일정 · ${p.time} ${p.text}`,true);}}
 setInterval(remind,15000);setTimeout(remind,3000);
 const ear=h.voice({heard:async t=>{const out=await say(t,true);if(ear.on)ear.feed(out||'다시 말씀해 주세요.',true);},partial:t=>{$('staffSay').value=t;},state:s=>{const on=s!=='off';$('staffMic').textContent={listen:'듣는 중 · 끄기',think:'생각하는 중 · 끄기',speak:'말하는 중 · 끄기'}[s]||'말로 시키기';$('staffMic').classList.toggle('active',on);if(!on||s==='speak')$('staffSay').value='';},hint:()=>STAFF.map(nameOf)});
 const saveCfg=()=>{try{localStorage.setItem(CFG,JSON.stringify(cfg));}catch(_){}};
 const nameOf=m=>String(cfg.names[m.id]||m.name);
 const pill=s=>s?`<em class="stance ${{찬성:'yes',반대:'no'}[s]||''}">${s}</em>`:'';
 const take=r=>{if(Array.isArray(r.items))list=r.items;if(Array.isArray(r.notes))notes=r.notes;};
 const sg=v=>v==null?'—':(v>0?'+':'')+v.toFixed(2)+'%',sp=v=>sg(v).replace('%','%p');
 const waiting=id=>notes.filter(n=>!n.on&&(!id||n.who===id)),book=id=>notes.filter(n=>n.on&&n.who===id).slice(0,12);
 const line=s=>!s.n?(s.wait?`채점 전 ${s.wait}건`:'채점 없음'):s.enough?`적중 ${Math.round(s.hit/s.n*100)}% · ${s.n}건`:`${s.n}건 중 ${s.hit}건 맞음`;
 function targets(){const seen=new Set(),g=[];for(const [label,codes] of h.targets()){const c=codes.filter(x=>/^[0-9A-Z]{6}$/.test(x||'')&&!seen.has(x));c.forEach(x=>seen.add(x));if(c.length)g.push([label,c]);}return g;}
 const office=PartisanOffice.create({canvas:$('staffOffice'),team:STAFF,pixels,name:nameOf,open:id=>openCard(id),table:()=>{$('staffStock').focus();},moved:at=>place(at)});
 const finds=()=>h.scan().hits,fresh=()=>finds().filter(x=>!cfg.seen.includes(x.code+x.date));
 function openCard(id){open=id;card();$('staffCard').showModal();if(id==='scout'){cfg.seen=finds().map(x=>x.code+x.date);saveCfg();render();}}
 function paintOffice(){const w=duty?.work,s=h.scan(),phase=duty?.phase||(s.busy?'scan':''),min=h.now().min;office.set({talk,phase:live?'':phase,progress:duty?.phase?duty.progress||0:s.progress,night:min<390||min>=1080,waiting:Object.fromEntries(TEAM.map(p=>[p.id,p.id!=='scout'?waiting(p.id).length:duty?.phase==='scan'?0:fresh().length])),
  meeting:live?{busy:[...live.busy],said:Object.fromEntries(live.items.map(o=>[o.who,o.stance]))}:w?{busy:w.who?[w.who]:[],said:w.said||{}}:null});}
 function paintDuty(){paintOffice();const d=duty;$('dutyBtn').textContent=d?.on?'상시 근무 끄기':'상시 근무 켜기';$('dutyBtn').classList.toggle('primary',!d?.on);$('dutyBtn').disabled=!d||dutyBusy;
  $('dutyState').textContent=!d?'':[d.on?d.status||'이번 근무 끝':'꺼짐',d.last,d.on?`거래대금 ${d.minValue}억 이상`:'',d.on&&d.provider==='claude'?'Claude 요금 발생':''].filter(Boolean).join(' · ');}
 async function dutySet(on){if(dutyBusy)return;dutyBusy=true;paintDuty();try{duty=(await h.request('/staff/duty',on?{on,...await h.setup()}:{on})).duty;}catch(e){h.notify(e.message);}dutyBusy=false;paintDuty();}
 async function dutyPoll(){if(dutyBusy||!h.connected())return;try{const d=(await h.request('/staff/duty',{})).duty;if(dutyBusy)return;news(d);duty=d;render();if(loaded&&!live&&known>=0&&d.count!==known){known=d.count;take(await h.request('/staff/list',{}));render();}known=d.count;}catch(_){duty=null;paintDuty();}}
 // 상시 근무에서 새로 일어난 일
 function news(d){const o=duty;if(!o||!d)return;if(d.phase==='scan'&&o.phase!=='scan')report('scout','장 마감 뒤 전 종목 차트 검색을 시작합니다.');if(d.work){const was=o.work?.name===d.work.name?o.work.said||{}:null;if(!was)report('lead',`${d.work.name} 회의를 시작합니다.`);for(const [id,v] of Object.entries(d.work.said||{}))if(!was||!(id in was))report(id,`${d.work.name} · ${v||'의견 없음'}`);}if(d.last&&d.last!==o.last)report('lead',`근무 결과 ${d.last}`);}
 // 지금 하는 일 — 실제 상태만
 const doing=id=>{const s=h.scan();if(id==='sec'){const p=todo().find(x=>x.day>=h.now().day&&x.day);return p?`다음 ${p.day===h.now().day?'':`${+p.day.slice(4,6)}.${+p.day.slice(6)} `}${p.time?p.time+' ':''}${p.text}`:'대기';}if(id==='scout')return duty?.phase==='scan'?duty.status:s.busy?s.status:fresh().length?`찾은 종목 ${fresh().length}개 보고`:s.hits.length?`포착 ${s.hits.length} · ${s.status}`:s.status;if(id==='lead'&&duty?.phase==='grade')return '채점 중';return waiting(id).length?'교훈 승인 기다림':'대기';};
 let scanSig='';function scanned(){const s=h.scan(),now=s.hits.filter(x=>!told?.has(x.code+x.date));if(now.length){report('scout',!told||now.length>3?`${told?'새로 찾은':'조건에 맞는'} 종목 ${now.length}개 · ${now.slice(0,3).map(x=>x.name).join(', ')}`:now.map(x=>`새로 찾았습니다. ${x.name} · ${x.why}`).join('\n'));}if(now.length||s.on&&s.progress>=1)told??=new Set();now.forEach(x=>told.add(x.code+x.date));if($('staffPage').hidden)return;const sig=[s.busy,s.status.replace(/ · [\d:]+$/,''),...s.hits.map(x=>x.code)].join();if(sig!==scanSig){scanSig=sig;render();if($('staffCard').open&&open==='scout')card();}}
 function render(){if($('staffPage').hidden)return;paintDuty();
  const m=live||list.find(x=>x.id===shown)||list[0],last=id=>live?.items.find(x=>x.who===id)||null;
  $('staffTeam').innerHTML=STAFF.map(p=>{const o=last(p.id),busy=live?live.busy.has(p.id):duty?.work?.who===p.id,st=busy?`${esc(live?.name||duty.work.name)} 분석 중`:o?.error?'답 없음':o?'의견 냄':(live||duty?.work)&&p.id!=='sec'?'회의 중':esc(doing(p.id));
   const w=p.id==='scout'?0:waiting(p.id).length,n=p.id==='scout'?fresh().length:0;return `<button class="staff-card ${busy?'busy':''}" data-staff-card="${p.id}"><div><b data-staff-name="${p.id}">${esc(nameOf(p))}</b><span>${p.title}</span><small>${p.id==='sec'?`오늘 일정 ${todays().length}건`:line(score(list,p.id))}</small><i>${st}</i></div>${o?.stance?pill(o.stance):w?`<em class="stance new">교훈 ${w}</em>`:n?`<em class="stance new">새 종목 ${n}</em>`:''}</button>`;}).join('');
  const sel=$('staffStock'),old=sel.value,opts=targets().map(([l,c])=>`<optgroup label="${l}">${c.map(x=>`<option value="${esc(x)}">${esc(h.name(x))}</option>`).join('')}</optgroup>`).join('')||'<option value="">종목 없음</option>';
  if(sel.dataset.html!==opts){sel.innerHTML=opts;sel.dataset.html=opts;if([...sel.options].some(o=>o.value===old))sel.value=old;}sel.disabled=!!live;
  $('staffRun').hidden=!!live;$('staffStop').hidden=!live;$('staffStop').disabled=stop;$('staffRun').disabled=!sel.value;
  $('staffUsed').textContent=`오늘 회의 ${used()}회`;$('staffSend').disabled=!!talk?.busy;
  $('staffMeeting').innerHTML=!m?`<div class="empty-note">${error?esc(error):'아직 회의가 없습니다.'}</div>`:`<div class="meet-head"><div><h2>${esc(m.name)}</h2><small>${m.auto?'상시 근무 · ':''}${esc(m.at.slice(0,16))} · 회의 때 ${h.money(m.price)}원</small></div><div class="button-row">${m.grade?.ex!=null&&!m.reviewed?`<button class="button" data-staff-review="${esc(m.id)}" ${reviewing?'disabled':''}>${reviewing===m.id?'복기 중…':'복기'}</button>`:''}<button class="button" data-screen-open="${esc(m.code)}">차트 보기</button></div></div>${live===m?'':gradeBar(m)}`
   +[...m.items].sort((a,b)=>(b.who==='lead')-(a.who==='lead')).map(o=>{const p=TEAM.find(x=>x.id===o.who);if(!p)return '';return `<article class="say ${o.who==='lead'?'lead':''}">${sprite(p)}<div><header><b data-staff-name="${p.id}">${esc(nameOf(p))}</b><span>${p.title}</span>${pill(o.stance)}${o.conf?`<small>확신 ${o.conf} / 5</small>`:''}${m.grade?.ex!=null&&right(o.stance,m.grade.ex)!=null?`<em class="mark ${right(o.stance,m.grade.ex)?'ok':'miss'}">${right(o.stance,m.grade.ex)?'맞음':'틀림'}</em>`:''}</header>${o.error?`<p class="error">${esc(o.error)}</p>`:`<div class="say-text">${esc(o.text)}</div>`}</div></article>`;}).join('')
   +(live&&live.busy.size?`<p class="meet-wait">${[...live.busy].map(id=>esc(nameOf(TEAM.find(x=>x.id===id)))).join(', ')} 분석 중…</p>`:'');
  $('staffLog').innerHTML=list.slice(0,100).map(x=>`<button class="meet-row ${x===m?'active':''}" data-staff-meet="${esc(x.id)}"><span><b>${esc(x.name)}</b><small>${x.auto?'자동 · ':''}${esc(x.at.slice(5,16))}</small></span><span class="meet-votes">${TEAM.map(p=>{const s=x.items.find(o=>o.who===p.id)?.stance;return `<i class="${{찬성:'yes',반대:'no',중립:'mid'}[s]||''}" title="${p.role} ${s||'의견 없음'}"></i>`;}).join('')}</span></button>`).join('')||`<div class="empty-note">${error?esc(error):'기록 없음'}</div>`;}
 const gradeBar=m=>{const g=m.grade;return `<div class="grade-bar">${!g?'채점 전 · 5거래일 뒤 종가로 계산':g.void?'채점 못 함 · '+esc(g.void):`<span>${g.from.slice(4,6)}.${g.from.slice(6)} → ${g.to.slice(4,6)}.${g.to.slice(6)}</span><span>종목 <b>${sg(g.ret)}</b></span><span>코스피 <b>${sg(g.mkt)}</b></span><span>차이 <b class="${g.ex>0?'up':'down'}">${sp(g.ex)}</b></span>`}</div>`;};
 function card(){const p=STAFF.find(x=>x.id===open);if(!p)return;if(p.id==='sec'){const keep=['planText','planDay','planTime'].map(k=>$(k)?.value||''),row=x=>`<article class="note"><div><small>${x.day?`${x.day.slice(0,4)}-${x.day.slice(4,6)}-${x.day.slice(6)} ${esc(x.time)}`:'날짜 없음'}</small><p>${esc(x.text)}</p></div><div class="button-row"><button type="button" class="button" data-plan-done="${esc(x.id)}">완료</button><button type="button" class="button" data-plan-del="${esc(x.id)}">지우기</button></div></article>`;
  $('staffCardTitle').textContent=`${nameOf(p)} · ${p.title}`;$('staffCardBody').innerHTML=`<h3>일정과 할 일 ${todo().length}</h3>${todo().map(row).join('')||'<p class="small-note">비어 있음</p>'}<h3>추가</h3><div class="plan-add"><input id="planText" maxlength="200" aria-label="내용" placeholder="내용"><input id="planDay" type="date" aria-label="날짜"><input id="planTime" type="time" aria-label="시간"><button type="button" class="button primary" id="planAdd">추가</button></div>`;['planText','planDay','planTime'].forEach((k,i)=>{$(k).value=keep[i];});return;}
  const typed=$('staffBoss')?.dataset.who===p.id?$('staffBoss').value:'',s=score(list,p.id),w=waiting(p.id),b=notes.filter(n=>n.on&&n.who===p.id),row=(n,wait)=>`<article class="note"><div><small>${n.kind==='boss'?'내 지시':'교훈'} · ${esc(n.at.slice(5))}</small>${wait?`<textarea rows="2" maxlength="300" data-note-text="${esc(n.id)}">${esc(n.text)}</textarea>`:`<p>${esc(n.text)}</p>`}</div><div class="button-row">${wait?`<button type="button" class="button primary" data-note-on="${esc(n.id)}">승인</button>`:''}<button type="button" class="button" data-note-del="${esc(n.id)}">${wait?'버리기':'지우기'}</button></div></article>`;
  $('staffCardTitle').textContent=`${nameOf(p)} · ${p.title}`;$('staffCardBody').innerHTML=`<div class="score-grid"><div><span>채점</span><b>${s.n}건</b></div><div><span>맞음</span><b>${s.n?`${s.hit}건${s.enough?` (${Math.round(s.hit/s.n*100)}%)`:''}`:'—'}</b></div><div><span>찬성 ${s.yes}건 평균 차이</span><b>${sp(s.yesAvg)}</b></div><div><span>반대 ${s.no}건 평균 차이</span><b>${sp(s.noAvg)}</b></div><div><span>중립</span><b>${s.mid}건</b></div><div><span>채점 전</span><b>${s.wait}건</b></div></div><p class="small-note">${s.enough?`같은 회의 종목 ${s.all}건 중 코스피를 이긴 것은 ${Math.round(s.won/s.all*100)}%`:`${ENOUGH}건이 쌓이기 전에는 실력으로 보지 않습니다.`}</p>`
   +(p.id==='scout'?found():`${w.length?`<h3>승인할 교훈</h3>${w.map(n=>row(n,true)).join('')}`:''}<h3>업무 수첩${b.length>12?' · 최근 12개만 적용':''}</h3>${b.map(n=>row(n,false)).join('')||'<p class="small-note">비어 있음</p>'}<label class="boss">내 지시<textarea id="staffBoss" rows="2" maxlength="300" placeholder="예: 거래량이 줄어드는 눌림인지 꼭 확인해"></textarea></label><button type="button" class="button primary full" id="staffBossAdd">지시 추가</button>`);if($('staffBoss')){$('staffBoss').dataset.who=p.id;$('staffBoss').value=typed;}}
 function found(){const s=h.scan(),row=x=>`<article class="note"><div><b>${esc(x.name)}</b><small>${esc(x.why)}</small></div><div class="button-row"><button type="button" class="button" data-find-meet="${esc(x.code)}">회의</button><button type="button" class="button" data-screen-open="${esc(x.code)}">차트</button></div></article>`;
  return `<h3>찾아온 종목 ${s.hits.length}</h3>${s.hits.map(row).join('')||'<p class="small-note">조건에 맞는 종목 없음</p>'}${s.near.length?`<h3>조건에 가까운 종목 ${s.near.length}</h3>${s.near.slice(0,10).map(row).join('')}`:''}<p class="small-note">${esc(s.status)}</p><div class="button-row"><button type="button" class="button" id="liveScanStaff">${s.on?'검색 멈추기':'검색 시키기'}</button><button type="button" class="button" id="scanRules">조건 설정</button></div>`;}
 async function note(body){try{take(await h.request('/staff/note',body));}catch(e){h.notify(e.message);return false;}render();card();return true;}
 async function review(id){const m=list.find(x=>x.id===id);if(!m||reviewing)return;reviewing=id;render();try{const ai=await h.ai();if(!ai.ready)throw Error(h.need);
  const r=await h.request('/ai/ask',{purpose:'staff_review',facts:{종목:m.name,회의일:m.day,회의가격:m.price,결과:{'종목수익률%':m.grade.ret,'코스피%':m.grade.mkt,'차이%p':m.grade.ex,기간:'회의 뒤 첫 종가부터 5거래일'},의견:m.items.filter(o=>!o.error).map(o=>({직원:TEAM.find(p=>p.id===o.who)?.role,의견:o.stance||'없음',확신:o.conf,내용:o.text}))},provider:ai.provider,key:ai.key,model:ai.model});
  const found=lessons(r.text);if(!found.length&&!/교훈\s*없음/.test(r.text))throw Error('복기 답을 읽지 못했습니다. 다시 눌러 주세요');take(await h.request('/staff/note',{op:'review',meeting:id,lessons:found}));for(const id of new Set(found.map(x=>x.who)))report(id,`${m.name} 회의에서 배운 점을 적었습니다. 승인해 주세요.`);h.notify(found.length?`교훈 ${found.length}개 · 직원 카드를 눌러 승인하세요`:'이번 회의에서 남길 교훈이 없습니다');}
  catch(e){h.notify('복기하지 못했습니다 · '+e.message);}finally{reviewing='';render();}}
 async function settle(){if(!list.some(m=>!m.grade)||Date.now()-settled<600000)return;settled=Date.now();try{const r=await h.request('/staff/settle',{});if(live)return;take(r);if(r.graded){h.notify(`회의 ${r.graded}건을 채점했습니다`);report('lead',`지난 회의 ${r.graded}건을 채점했습니다.`);}else if(r.failed)settled=0;render();}catch(e){settled=0;h.notify('채점하지 못했습니다 · '+e.message);}}
 async function load(){if(!h.connected()){error='중계기를 먼저 연결하세요';render();return;}try{const r=await h.request('/staff/list',{});take(r);loaded=true;error='';}catch(e){error='회의 기록을 불러오지 못했습니다 · '+e.message;}render();if(loaded&&!live)settle();}
 async function run(code=$('staffStock').value){if(live||!code)return;
  if(!h.connected()){h.notify('시세를 먼저 연결하세요');return;}if(!loaded)await load();if(!loaded){h.notify(error);return;}
  stop=false;live={id:crypto.randomUUID(),at:h.now().text,day:h.now().day,code,name:h.name(code),price:0,items:[],busy:new Set()};render();
  const m=live,mode=h.mode();
  try{
   const ai=await h.ai();if(!ai.ready)throw Error(h.need);
   const f=await h.facts(code);m.price=f.price;const say=o=>{m.items.push(o);report(o.who,o.error?'의견을 내지 못했습니다. '+o.error:`${m.name} · ${o.stance||'의견 없음'} · ${first(o.text)}`);render();};report('lead',`${m.name} 회의를 시작합니다.`);
   say({who:'scout',...f.scout});
   const ask=async(who,facts)=>{if(stop)return;const b=book(who);if(b.length)facts={...facts,업무수첩:{대표지시:b.filter(n=>n.kind==='boss').map(n=>n.text),교훈:b.filter(n=>n.kind!=='boss').map(n=>n.text)}};m.busy.add(who);render();try{const r=await h.request('/ai/ask',{purpose:'staff_'+who,facts,provider:ai.provider,key:ai.key,model:ai.model});say({who,...parse(r.text),model:r.model||'',notes:b.map(n=>n.id)});}catch(e){say({who,stance:'',conf:null,text:'',error:e.message});}finally{m.busy.delete(who);render();}};
   const said=()=>m.items.filter(o=>!o.error).map(o=>({직원:TEAM.find(p=>p.id===o.who).role,의견:o.stance||'없음',확신:o.conf,내용:o.text}));
   await Promise.all([ask('chart',f.chart),ask('flow',f.flow)]);
   if(!m.items.some(o=>o.who!=='scout'&&!o.error)){if(!stop)throw Error(m.items.find(o=>o.error)?.error||'직원 답이 없습니다');}
   await ask('risk',{...f.all,앞선의견:said()});await ask('lead',{...f.all,직원의견:said(),직원성적:Object.fromEntries(TEAM.slice(0,4).map(p=>{const s=score(list,p.id);return [p.role,s.enough?{채점:s.n,'적중률%':Math.round(s.hit/s.n*100),'찬성평균차이%p':s.yesAvg==null?null:+s.yesAvg.toFixed(2),'반대평균차이%p':s.noAvg==null?null:+s.noAvg.toFixed(2)}:'표본 부족']}))});
   if(mode!==h.mode())return;
   const done=m.items.some(o=>o.who!=='scout'&&!o.error);if(!done){h.notify('회의를 중단했습니다');return;}
   const {busy,...rec}=m;rec.stopped=stop;list.unshift(rec);shown=rec.id;for(const [id,t] of advise(rec,list))report(id,t);
   try{const r=await h.request('/staff/add',{meeting:rec});if(!r.ok)throw Error('저장 실패');}catch(e){h.notify('회의 기록을 저장하지 못했습니다 · '+e.message,true);}
  }catch(e){h.notify('회의를 진행하지 못했습니다 · '+e.message);}
  finally{live=null;stop=false;render();}}
 $('dutyBtn').addEventListener('click',()=>dutySet(!duty?.on));
 let beat=0;setInterval(()=>{if(!$('staffPage').hidden&&!document.hidden&&(++beat%3===0||duty?.phase))dutyPoll();},5000);
 $('staffRun').addEventListener('click',()=>run());$('staffAsk').addEventListener('submit',e=>{e.preventDefault();const t=$('staffSay').value;if(!t.trim()||talk?.busy)return;$('staffSay').value='';say(t);});
 $('staffMic').addEventListener('click',()=>{if(ear.on)ear.stop();else if(!h.connected())h.notify('시세 연결 후 쓸 수 있습니다');else ear.start();});$('staffStop').addEventListener('click',()=>{stop=true;render();});
 $('staffStock').addEventListener('change',render);
 $('staffLog').addEventListener('click',e=>{const b=e.target.closest('[data-staff-meet]');if(b&&!live){shown=b.dataset.staffMeet;render();}});
 $('staffTeam').addEventListener('click',e=>{const b=e.target.closest('[data-staff-card]');if(b)openCard(b.dataset.staffCard);});
 $('staffMeeting').addEventListener('click',e=>{const b=e.target.closest('[data-staff-review]');if(b)review(b.dataset.staffReview);});
 $('staffCard').addEventListener('click',async e=>{const d=e.target.closest('button')?.dataset;if(!d)return;if(d.planDone){savePlans(plans.map(p=>p.id===d.planDone?{...p,done:true}:p));return;}if(d.planDel){savePlans(plans.filter(p=>p.id!==d.planDel));return;}if(e.target.id==='planAdd'){const [q]=cleanPlans([{id:crypto.randomUUID().slice(0,8),text:$('planText').value,day:$('planDay').value.replace(/\D/g,''),time:$('planTime').value}]);if(!q){h.notify('내용을 적어 주세요');return;}$('planText').value='';savePlans([...plans,q]);return;}if(d.screenOpen){$('staffCard').close();return;}if(d.findMeet){$('staffCard').close();render();$('staffStock').value=d.findMeet;run();return;}if(e.target.id==='liveScanStaff'){h.scanToggle();card();return;}if(e.target.id==='scanRules'){$('staffCard').close();h.scanRules();return;}if(d.noteOn)await note({op:'on',id:d.noteOn,text:$('staffCardBody').querySelector(`[data-note-text="${d.noteOn}"]`).value});else if(d.noteDel)await note({op:'delete',id:d.noteDel});else if(e.target.id==='staffBossAdd'&&await note({op:'boss',who:open,text:$('staffBoss').value}))$('staffBoss').value='';});
 $('staffNames').addEventListener('click',()=>{$('staffNameFields').innerHTML=STAFF.map(p=>`<label>${p.title}<input name="${p.id}" maxlength="10" value="${esc(nameOf(p))}"></label>`).join('');$('staffDialog').showModal();});
 $('staffForm').addEventListener('submit',e=>{e.preventDefault();for(const p of STAFF)cfg.names[p.id]=e.target.elements[p.id].value.trim()||p.name;saveCfg();$('staffDialog').close();render();});
 return {scanned,rename(id,v){cfg.names[id]=v.slice(0,10);saveCfg();render();},label:id=>nameOf(STAFF.find(p=>p.id===id)),quiet(){ear.stop();},reloadPlans(){plans=loadPlans();render();},busy:()=>ear.on||!!talk?.busy||!!live,show(){render();paintFeed();if(!live)load().then(dutyPoll);},pick(code){render();const s=$('staffStock');if(!live&&[...s.options].some(o=>o.value===code))s.value=code;render();},reset(){list=[];notes=[];settled=0;duty=null;known=-1;loaded=false;shown='';error='';stop=true;}};
}
return {TEAM,STAFF,advise,planRun,cleanPlans,STANCE,ENOUGH,parse,score,lessons,pixels,sprite,create};
});
