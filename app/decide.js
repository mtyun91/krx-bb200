/* 대표 결정 — 회의가 끝난 종목을 살지 말지 대표가 까닭과 함께 정하고, 직원과 말을 주고받은 뒤 확정함(2026-12-24 대표 지시).
   확정한 뒤 어떻게 됐는지를 네 갈래로 모아 다음 회의에 넘김. 주문과 이어지지 않음. 결과(path)는 중계기의 staff_path 가 셈 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanDecide=api;})(globalThis,function(){
'use strict';
const BOX={hit:'사서 올랐음',hurt:'사서 내렸음',miss:'안 샀는데 올랐음',dodge:'안 샀고 내렸음'},STEP={six:'2단계 거른 6/7',prep:'1단계 준비'},ENOUGH=20,OPEN=5,WHO={'위험':'risk','팀장':'lead','차트':'chart','수급뉴스':'flow','수급·뉴스':'flow'};
const final=m=>m.decision?.final?m.decision:null,say=d=>d.side==='매수'?'산다':'안 산다';
// 네 갈래 가운데 어디인지. 아직이면 wait, 확정하지 않았으면 ''
function outcome(m){const d=final(m);if(!d)return '';const w=m.path?.way;return !w?'wait':d.side==='매수'?w==='오름'?'hit':'hurt':w==='오름'?'miss':'dodge';}
function count(list){const n={hit:0,hurt:0,miss:0,dodge:0},ret={buy:[],skip:[]};for(const m of list){const k=outcome(m);if(!(k in n))continue;n[k]++;ret[k==='hit'||k==='hurt'?'buy':'skip'].push(m.path.ret);}const all=n.hit+n.hurt+n.miss+n.dodge,avg=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;return {...n,all,right:n.hit+n.dodge,buyAvg:avg(ret.buy),skipAvg:avg(ret.skip)};}
// 여러 쪽에서 나눠 봄. 결과가 나온 것만
function angles(list,kind){const L=list.filter(m=>outcome(m) in BOX),out=[],add=(group,name,f)=>{const v=L.filter(f);if(v.length)out.push({group,name,...count(v)});};
 for(const k of ['six','prep',''])add('단계',STEP[k]||'그 밖의 종목',m=>(m.step||'')===k);
 for(const k of ['괜찮음','지켜보기','제외'])add('팀 결론',k,m=>kind(m)===k);
 const same=m=>kind(m)==='지켜보기'||!kind(m)?null:(kind(m)==='괜찮음')===(m.decision.side==='매수');add('대표와 팀','뜻이 같았음',m=>same(m)===true);add('대표와 팀','뜻이 달랐음',m=>same(m)===false);return out;}
// 다음 회의에 넘길 것: 네 갈래 수와 비슷한 결정. 20건이 안 되면 비율을 말하지 않음
function facts(list,cur,kind){const L=list.filter(m=>m.id!==cur.id&&outcome(m) in BOX);if(!L.length)return null;const rate=c=>c.all>=ENOUGH?`${c.all}건 가운데 ${c.right}건 맞음`:`${c.all}건뿐이라 비율을 말하지 않음`,box=c=>Object.fromEntries(Object.entries(BOX).map(([k,n])=>[n,c[k]])),same=cur.step?L.filter(m=>m.step===cur.step):[];
 const near=[...L].map((m,i)=>[m,(m.code===cur.code?0:4)+(m.step&&m.step===cur.step?0:2),i]).sort((a,b)=>a[1]-b[1]||a[2]-b[2]).slice(0,5).map(([m])=>({종목:m.name,날짜:m.day,팀결론:kind(m)||'없음',대표결정:say(m.decision),대표이유:m.decision.why||'적지 않음',결과:BOX[outcome(m)],'수익률%':m.path.ret}));
 return {뜻:'대표가 살지 말지 정한 뒤 실제로 어떻게 됐는지. 오름은 8% 내리기 전에 10% 오른 것',전체:box(count(L)),맞은정도:rate(count(L)),...(same.length?{같은단계:box(count(same)),같은단계맞은정도:rate(count(same))}:{}),비슷한결정:near};}
// 직원 말 읽기. '위험: …' 줄마다 한 사람, 이름 없는 줄은 앞사람 말에 이어 붙임
function lines(text){const out=[];for(const raw of String(text||'').split('\n')){const t=raw.replace(/\*\*/g,'').trim();if(!t)continue;const m=/^[-•*\s]*([가-힣·]+)\s*[:：]\s*(.+)$/.exec(t),who=m&&WHO[m[1]];if(who&&!out.some(x=>x.who===who))out.push({who,text:m[2]});else if(out.length)out.at(-1).text+='\n'+t;else out.push({who:'lead',text:t});}return out.slice(0,4).map(x=>({who:x.who,text:x.text.slice(0,600)}));}
// 회의 뒤 닷새(달력) 안이면 정할 수 있음
const canDecide=(m,today)=>!m.kind&&!m.stopped&&m.items.some(o=>o.who==='lead'&&!o.error)&&(Date.parse(iso(today))-Date.parse(iso(m.day)))/864e5<=OPEN,iso=d=>`${d.slice(0,4)}-${d.slice(4,6)}-${d.slice(6)}`;
const pc=v=>v==null?'—':`<b class="${v>0?'up':v<0?'down':''}">${v>0?'+':''}${v.toFixed(1)}%</b>`;
// u: {esc, name(who), sprite(who), today, side, busy}
function view(m,u){const d=final(m),e=u.esc,talk=(m.talk||[]).map(t=>`<article class="boss-line ${t.who==='boss'?'me':''}">${t.who==='boss'?'':u.sprite(t.who)}<div><b>${t.who==='boss'?`대표 · ${t.side==='매수'?'산다':'안 산다'}`:e(u.name(t.who))}</b><p>${e(t.text)}</p></div></article>`).join('');
 if(d&&!u.edit){const k=outcome(m);return `<h3>대표 결정 <em class="kpi-state ${d.side==='매수'?'ok':''}">${say(d)}</em></h3><p>${e(d.why||'')}</p><p class="small-note">${e(d.at)} 확정 · ${k in BOX?`${BOX[k]} ${pc(m.path.ret)}`:'결과는 20거래일 안에 나옵니다'}</p>${talk?`<details><summary>주고받은 말 ${m.talk.length}</summary>${talk}</details>`:''}<div class="button-row">${d.side==='매수'&&k==='wait'?'<button type="button" class="button primary" data-boss-order>매수 주문창</button>':''}${canDecide(m,u.today)&&k==='wait'?'<button type="button" class="button" data-boss-edit>다시 정하기</button>':''}</div>`;}
 if(!canDecide(m,u.today))return '';
 return `<h3>대표 결정</h3>${talk}<div class="button-row" role="group" aria-label="살지 말지">${[['매수','산다'],['관망','안 산다']].map(([k,n])=>`<button type="button" class="button ${u.side===k?'primary':''}" data-boss-side="${k}" aria-pressed="${u.side===k}">${n}</button>`).join('')}</div><textarea id="bossWhy" rows="3" maxlength="500" aria-label="까닭" placeholder="사는 까닭이나 사지 않는 까닭"></textarea><div class="button-row"><button type="button" class="button" data-boss-ask ${u.busy?'disabled':''}>${u.busy?'듣는 중':'직원 의견 듣기'}</button><button type="button" class="button primary" data-boss-final ${u.busy?'disabled':''}>확정</button></div>`;}
// 검증 · 기록에 보이는 네 갈래
function report(list,kind){const c=count(list),wait=list.filter(m=>outcome(m)==='wait').length;if(!c.all&&!wait)return '';const box=(k,good)=>`<div><span>${BOX[k]}</span><b class="${good?'ok':'no'}">${c[k]}건</b></div>`,A=c.all>=ENOUGH?angles(list,kind):[];
 return `<div class="score-grid boss-four">${box('hit',1)}${box('hurt',0)}${box('miss',0)}${box('dodge',1)}</div><p class="small-note">${c.all?`산다고 정한 것 평균 ${pc(c.buyAvg)}, 안 산다고 정한 것 평균 ${pc(c.skipAvg)}. `:''}${wait?`결과를 기다리는 결정 ${wait}건. `:''}8% 내리기 전에 10% 오르면 오른 것으로 봅니다. 20거래일 안에 어느 쪽도 아니면 그날 종가로 셉니다. 체결이 아니라 확정한 결정으로 셉니다.${c.all<ENOUGH?` ${ENOUGH}건이 모이면 단계와 팀 결론별로 나눠 보입니다.`:''}</p>${A.length?`<div class="table-scroll"><table class="review-table"><thead><tr><th>나눠 보기</th><th>건수</th><th>맞음</th><th>사서 오름</th><th>사서 내림</th><th>안 샀는데 오름</th><th>안 샀고 내림</th></tr></thead><tbody>${A.map(x=>`<tr><td>${x.name}<small>${x.group}</small></td><td>${x.all}</td><td>${x.all>=ENOUGH?Math.round(x.right/x.all*100)+'%':'—'}</td><td>${x.hit}</td><td>${x.hurt}</td><td>${x.miss}</td><td>${x.dodge}</td></tr>`).join('')}</tbody></table></div>`:''}`;}
return {BOX,STEP,ENOUGH,outcome,count,angles,facts,lines,canDecide,view,report,say};
});
