/* 직원 — 역할을 나눈 AI가 한 종목을 두고 차례로 의견을 내는 회의. 의견은 중계기 PC에 남김(다음 단계의 채점·훈련 자료).
   주문과 연결하지 않음. 결정은 사용자가 함 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanStaff=api;})(globalThis,function(){
'use strict';
const TEAM=[
 {id:'scout',name:'도윤',role:'탐색',job:'조건검색 후보 찾기',hair:'#8a5a34',top:'#2f7d62',mark:'cap'},
 {id:'chart',name:'서진',role:'차트',job:'추세 · 지지 · 신호',hair:'#23262b',top:'#3f6fb0',mark:'glasses'},
 {id:'flow',name:'하린',role:'수급 · 뉴스',job:'외국인 · 기관 · 뉴스',hair:'#b9783c',top:'#a5662c',mark:'headset'},
 {id:'risk',name:'태오',role:'위험',job:'사지 말아야 할 이유',hair:'#5b5f66',top:'#a33d3d',mark:'tie'},
 {id:'lead',name:'지안',role:'팀장',job:'의견 정리 · 선택지',hair:'#3a2a22',top:'#c9ccd1',mark:'suit'}];
const STANCE=['찬성','중립','반대'];
// h 머리 s 얼굴 e 눈 t 옷 x 소품 d 바지
const BODY=['....hhhh....','...hhhhhh...','..hhhhhhhh..','..hssssssh..','..ssesseSs..'.toLowerCase(),'..ssssssss..','...ssssss...','..tttttttt..','.tttttttttt.','.sttttttttS.'.toLowerCase(),'.sttttttttS.'.toLowerCase(),'...dddddd...','...dd..dd...','...dd..dd...'];
const MARK={cap:[[1,'...xxxxxx...'],[2,'..xxxxxxxxx.']],glasses:[[4,'..xexxxxex..']],headset:[[3,'.x........x.'],[4,'.x........x.'],[5,'.x......xx..']],tie:[[7,'.....xx.....'],[8,'.....xx.....'],[9,'.....xx.....']],suit:[[7,'....wxxw....'],[8,'.....xx.....']]};
const MARKC={cap:'#46a37f',glasses:'#9fc3ee',headset:'#d6d6d6',tie:'#e8c35a',suit:'#c8323c'};
function sprite(m){const g=BODY.map(r=>[...r]);for(const [y,row] of MARK[m.mark])[...row].forEach((c,x)=>{if(c!=='.')g[y][x]=c;});
 const color={h:m.hair,s:'#e8b98f',e:'#1b1b1b',t:m.top,d:'#2c2f36',x:MARKC[m.mark],w:'#ffffff'};let out='';
 g.forEach((r,y)=>r.forEach((c,x)=>{if(color[c])out+=`<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${color[c]}"/>`;}));
 return `<svg class="sprite" viewBox="0 0 12 14" shape-rendering="crispEdges" aria-hidden="true">${out}</svg>`;}
// 첫 줄 "의견: 찬성 · 확신 3" 을 읽음. 형식이 다르면 의견 없음으로 둠(짐작하지 않음)
function parse(text){const s=String(text||'').trim(),m=/^[\s*#]*의견\s*[:：]\s*\**\s*(찬성|중립|반대)\**(?:[^\n]*?확신\s*[:：]?\s*([1-5])(?!\d))?[^\n]*\n?/.exec(s);return m?{stance:m[1],conf:m[2]?+m[2]:null,text:s.slice(m[0].length).trim()}:{stance:'',conf:null,text:s};}
function create(h){
 const $=id=>document.getElementById(id),esc=h.escape,CFG='partisan.staff';
 let list=[],loaded=false,error='',shown='',live=null,stop=false;
 const cfg=(()=>{let d={};try{d=JSON.parse(localStorage.getItem(CFG)||'{}')||{};}catch(_){}return {limit:[5,10,20,50].includes(d.limit)?d.limit:10,names:d.names&&typeof d.names==='object'?d.names:{}};})();
 const saveCfg=()=>{try{localStorage.setItem(CFG,JSON.stringify(cfg));}catch(_){}};
 const nameOf=m=>String(cfg.names[m.id]||m.name),used=()=>list.filter(x=>x.day===h.now().day).length;
 const pill=s=>s?`<em class="stance ${{찬성:'yes',반대:'no'}[s]||''}">${s}</em>`:'';
 function targets(){const seen=new Set(),g=[];for(const [label,codes] of h.targets()){const c=codes.filter(x=>/^[0-9A-Z]{6}$/.test(x||'')&&!seen.has(x));c.forEach(x=>seen.add(x));if(c.length)g.push([label,c]);}return g;}
 function render(){if($('staffPage').hidden)return;
  const m=live||list.find(x=>x.id===shown)||list[0],last=id=>live?.items.find(x=>x.who===id)||null;
  $('staffTeam').innerHTML=TEAM.map(p=>{const o=last(p.id),busy=live?.busy.has(p.id),st=busy?'분석 중':o?.error?'답 없음':o?`의견 냄`:live?'차례 기다림':'대기';
   return `<article class="staff-card ${busy?'busy':''}">${sprite(p)}<div><b>${esc(nameOf(p))}</b><span>${p.role}</span><small>${p.job}</small><i>${st}</i></div>${o?.stance?pill(o.stance):''}</article>`;}).join('');
  const sel=$('staffStock'),old=sel.value,opts=targets().map(([l,c])=>`<optgroup label="${l}">${c.map(x=>`<option value="${esc(x)}">${esc(h.name(x))}</option>`).join('')}</optgroup>`).join('')||'<option value="">종목 없음</option>';
  if(sel.dataset.html!==opts){sel.innerHTML=opts;sel.dataset.html=opts;if([...sel.options].some(o=>o.value===old))sel.value=old;}sel.disabled=!!live;
  $('staffRun').hidden=!!live;$('staffStop').hidden=!live;$('staffStop').disabled=stop;$('staffRun').disabled=!sel.value||used()>=cfg.limit;$('staffLimit').value=cfg.limit;$('staffUsed').textContent=`오늘 ${used()} / ${cfg.limit}회`;
  $('staffMeeting').innerHTML=!m?`<div class="empty-note">${error?esc(error):'아직 회의가 없습니다.'}</div>`:`<div class="meet-head"><div><h2>${esc(m.name)}</h2><small>${esc(m.at.slice(0,16))} · 회의 때 ${h.money(m.price)}원</small></div><button class="button" data-screen-open="${esc(m.code)}">차트 보기</button></div>`
   +[...m.items].sort((a,b)=>(b.who==='lead')-(a.who==='lead')).map(o=>{const p=TEAM.find(x=>x.id===o.who);if(!p)return '';return `<article class="say ${o.who==='lead'?'lead':''}">${sprite(p)}<div><header><b>${esc(nameOf(p))}</b><span>${p.role}</span>${pill(o.stance)}${o.conf?`<small>확신 ${o.conf} / 5</small>`:''}</header>${o.error?`<p class="error">${esc(o.error)}</p>`:`<div class="say-text">${esc(o.text)}</div>`}</div></article>`;}).join('')
   +(live&&live.busy.size?`<p class="meet-wait">${[...live.busy].map(id=>esc(nameOf(TEAM.find(x=>x.id===id)))).join(', ')} 분석 중…</p>`:'');
  $('staffLog').innerHTML=list.slice(0,100).map(x=>`<button class="meet-row ${x===m?'active':''}" data-staff-meet="${esc(x.id)}"><span><b>${esc(x.name)}</b><small>${esc(x.at.slice(5,16))}</small></span><span class="meet-votes">${TEAM.map(p=>{const s=x.items.find(o=>o.who===p.id)?.stance;return `<i class="${{찬성:'yes',반대:'no',중립:'mid'}[s]||''}" title="${p.role} ${s||'의견 없음'}"></i>`;}).join('')}</span></button>`).join('')||`<div class="empty-note">${error?esc(error):'기록 없음'}</div>`;}
 async function load(){if(!h.connected()){error='중계기를 먼저 연결하세요';render();return;}try{const r=await h.request('/staff/list',{});list=Array.isArray(r.items)?r.items:[];loaded=true;error='';}catch(e){error='회의 기록을 불러오지 못했습니다 · '+e.message;}render();}
 async function run(){const code=$('staffStock').value;if(live||!code)return;
  if(!h.connected()){h.notify('시세를 먼저 연결하세요');return;}if(!loaded)await load();if(!loaded){h.notify(error);return;}
  if(used()>=cfg.limit){h.notify(`오늘 회의 ${cfg.limit}회를 다 썼습니다`);return;}
  stop=false;live={id:crypto.randomUUID(),at:h.now().text,day:h.now().day,code,name:h.name(code),price:0,items:[],busy:new Set()};render();
  const m=live,mode=h.mode();
  try{
   const ai=await h.ai();if(!ai.ready)throw Error(h.need);
   const f=await h.facts(code);m.price=f.price;const say=o=>{m.items.push(o);render();};
   say({who:'scout',...f.scout});
   const ask=async(who,facts)=>{if(stop)return;m.busy.add(who);render();try{const r=await h.request('/ai/ask',{purpose:'staff_'+who,facts,provider:ai.provider,key:ai.key,model:ai.model});say({who,...parse(r.text),model:r.model||''});}catch(e){say({who,stance:'',conf:null,text:'',error:e.message});}finally{m.busy.delete(who);render();}};
   const said=()=>m.items.filter(o=>!o.error).map(o=>({직원:TEAM.find(p=>p.id===o.who).role,의견:o.stance||'없음',확신:o.conf,내용:o.text}));
   await Promise.all([ask('chart',f.chart),ask('flow',f.flow)]);
   if(!m.items.some(o=>o.who!=='scout'&&!o.error)){if(!stop)throw Error(m.items.find(o=>o.error)?.error||'직원 답이 없습니다');}
   await ask('risk',{...f.all,앞선의견:said()});await ask('lead',{...f.all,직원의견:said()});
   if(mode!==h.mode())return;
   const done=m.items.some(o=>o.who!=='scout'&&!o.error);if(!done){h.notify('회의를 중단했습니다');return;}
   const {busy,...rec}=m;rec.stopped=stop;list.unshift(rec);shown=rec.id;
   try{const r=await h.request('/staff/add',{meeting:rec});if(!r.ok)throw Error('저장 실패');}catch(e){h.notify('회의 기록을 저장하지 못했습니다 · '+e.message,true);}
  }catch(e){h.notify('회의를 진행하지 못했습니다 · '+e.message);}
  finally{live=null;stop=false;render();}}
 $('staffRun').addEventListener('click',run);$('staffStop').addEventListener('click',()=>{stop=true;render();});
 $('staffStock').addEventListener('change',render);$('staffLimit').addEventListener('change',e=>{cfg.limit=+e.target.value;saveCfg();render();});
 $('staffLog').addEventListener('click',e=>{const b=e.target.closest('[data-staff-meet]');if(b&&!live){shown=b.dataset.staffMeet;render();}});
 $('staffNames').addEventListener('click',()=>{$('staffNameFields').innerHTML=TEAM.map(p=>`<label>${p.role}<input name="${p.id}" maxlength="10" value="${esc(nameOf(p))}"></label>`).join('');$('staffDialog').showModal();});
 $('staffForm').addEventListener('submit',e=>{e.preventDefault();for(const p of TEAM)cfg.names[p.id]=e.target.elements[p.id].value.trim()||p.name;saveCfg();$('staffDialog').close();render();});
 return {show(){render();if(!live)load();},pick(code){render();const s=$('staffStock');if(!live&&[...s.options].some(o=>o.value===code))s.value=code;render();},reset(){list=[];loaded=false;shown='';error='';stop=true;}};
}
return {TEAM,STANCE,parse,sprite,create};
});
