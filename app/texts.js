/* 글자 편집 — 화면의 글자를 눌러 바꿈. 원래 글자 → 바꾼 글자로 적어 두고 화면이 다시 그려질 때마다 적용. 글자만 바꾸며 기능은 그대로 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanTexts=api;})(globalThis,function(){
'use strict';
const KEY='partisan.texts',MAX=40,SKIP='script,.hq-bub,.can,style,svg,canvas,textarea,option,#toast,#brokerConfirm,#textBar,#textDialog,.say-text,.ask-msg,.ai-text,.note,.tv-legend,#officeTalk,#staffFeed,#bossAsk,#hallFlow,#hallSign,#clientList,#clientView,#overBox tbody,.boss-log,.vote-board,.ev,#dealPane,[data-crew],.dept-last,.man-can,.dept-man p,.dept-man i,#deptLog,#crewDialog,#lookDialog,#musicDock,#houseEdit,.hq-seat,.hq-nos,#researchPage table,#researchNews,#trendList,#trendText,#trendChannels,#trendFound,#costBody,#costBtn,.hq-say,#hqFront,#riskPage table,#readyRows,#bossGuide,.guide';
// 숫자가 든 글자(시세·날짜)와 주문 글자는 바꾸지 않음 — 매수와 매도가 뒤바뀌어 보이면 실주문 사고가 남
const allowed=t=>t.length>0&&t.length<=80&&/[가-힣A-Za-z]/.test(t)&&!/\d/.test(t)&&!/매수|매도|정정|취소|상환|주문 정지|주문 허용|현금|신용/.test(t);
const clean=d=>Object.fromEntries(Object.entries(d&&typeof d==='object'&&!Array.isArray(d)?d:{}).filter(([k,v])=>allowed(k)&&typeof v==='string'&&v.trim()&&v!==k).map(([k,v])=>[k,v.trim().slice(0,MAX)]).slice(0,500));
// h: {notify, isData:글자=>종목 이름인지, special:요소=>{value,save}|null}
function create(h){
 const $=id=>document.getElementById(id),seen=new WeakMap();let dict=new Map(),on=false,move=false,target=null;
 const load=()=>{let d={};try{d=JSON.parse(localStorage.getItem(KEY)||'{}');}catch(_){}dict=new Map(Object.entries(clean(d)));};
 const orig=t=>{const r=seen.get(t);return r&&r.shown===t.data?r.orig:t.data;};
 function fix(t){const o=orig(t),k=o.trim(),v=dict.get(k);if(v===undefined&&!seen.has(t))return;if(!t.parentElement||t.parentElement.closest(SKIP))return;const next=v===undefined?o:o.replace(k,()=>v);if(v===undefined)seen.delete(t);else seen.set(t,{orig:o,shown:next});if(t.data!==next)t.data=next;}
 function walk(n){if(n.nodeType===3){fix(n);return;}if(n.nodeType!==1&&n.nodeType!==9)return;const w=document.createTreeWalker(n,4);let t;while((t=w.nextNode()))fix(t);}
 const watch=new MutationObserver(list=>{for(const m of list){if(m.type==='characterData')fix(m.target);else m.addedNodes.forEach(walk);}});
 function apply(){walk(document.body);watch.disconnect();if(dict.size)watch.observe(document.body,{childList:true,subtree:true,characterData:true});bar();}
 function save(){try{localStorage.setItem(KEY,JSON.stringify(Object.fromEntries(dict)));}catch(_){h.notify('저장 공간이 부족합니다');}apply();}
 function bar(){$('textBar').hidden=!on;document.body.classList.toggle('text-edit',on&&!move);$('textMove').textContent=move?'글자 고치기':'화면 옮기기';$('textCount').textContent=move?'메뉴를 눌러 이동':`글자나 캐릭터를 누르면 바꿉니다 · 바꾼 글자 ${dict.size}개`;$('textReset').disabled=!dict.size;}
 function pick(e){let best=null;for(let el=e.target,n=0;el&&n<3&&!best;el=el.parentElement,n++){if(el.closest(SKIP))return null;const nodes=[...el.childNodes].filter(t=>t.nodeType===3&&t.data.trim());
   best=nodes.find(t=>{const r=document.createRange();r.selectNodeContents(t);return [...r.getClientRects()].some(b=>e.clientX>=b.left-3&&e.clientX<=b.right+3&&e.clientY>=b.top-3&&e.clientY<=b.bottom+3);})||(n===0&&nodes.length===1?nodes[0]:null);}return best;}
 window.addEventListener('click',e=>{if(!on||move||!e.isTrusted||e.target.closest?.('#textBar,#textDialog,#lookDialog,#musicDock,#houseEdit,[data-close],.brand'))return;e.preventDefault();e.stopImmediatePropagation();
  const sp=h.special(e.target,e);if(sp?.run){sp.run();return;}if(sp){target=sp;open('',sp.value);return;}const t=pick(e);if(!t){h.notify('고칠 수 없는 부분입니다');return;}const k=orig(t).trim();
  if(!allowed(k)||h.isData(k)){h.notify(/\d/.test(k)||h.isData(k)?'시세와 종목 이름은 고칠 수 없습니다':'주문 글자는 실수를 막기 위해 고칠 수 없습니다');return;}
  target={value:k,save:v=>{if(v&&v!==k)dict.set(k,v);else dict.delete(k);save();}};open(k,dict.get(k)||k);},true);
 function open(from,value){$('textFrom').textContent=from?`원래 글자 · ${from}`:'';$('textBack').hidden=!from;$('textValue').value=value;$('textDialog').showModal();$('textValue').select();}
 $('textForm').addEventListener('submit',e=>{e.preventDefault();const v=$('textValue').value.trim().slice(0,MAX);$('textDialog').close();if(v)target?.save(v);});
 $('textBack').addEventListener('click',()=>{$('textDialog').close();target?.save('');});
 $('textMove').addEventListener('click',()=>{move=!move;bar();});const done=()=>{on=false;bar();};$('textDone').addEventListener('click',done);
 $('textReset').addEventListener('click',()=>{if(confirm(`바꾼 글자 ${dict.size}개를 모두 원래대로 돌릴까요?`)){dict.clear();save();}});
 load();apply();
 return {done,edit(){on=true;move=false;bar();},reload(){load();apply();},editing:()=>on};
}
return {KEY,allowed,clean,create};
});
