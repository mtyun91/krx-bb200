/* 대표 프로필 — 대표실 위에 얼굴과 이름을 보이고, 누르면 사옥 안 자기 자리 모습과 함께 이름·직함·캐릭터를 바꿈.
   이름은 이 프로그램을 쓰는 기기끼리만 맞추고 AI·노션·저장소로 보내지 않음 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanMe=api;})(globalThis,function(){
'use strict';
const KEY='partisan.me',text=(v,n)=>String(v??'').replace(/[\u0000-\u001f<>]+/g,' ').replace(/\s+/g,' ').trim().slice(0,n);
const clean=d=>({name:text(d?.name,12),title:text(d?.title,12)||'대표'});
/* h: {store, esc, sprite(id), look(), lens(el, id), changed(), notify} */
function create(h){const $=id=>document.getElementById(id);let me=clean();const load=()=>{let d=null;try{d=JSON.parse(h.store.getItem(KEY)||'null');}catch(_){}me=clean(d);};load();
 const get=()=>({...me,name:me.name||me.title,named:!!me.name});
 function open(){$('meName').value=me.name;$('meTitle').value=me.title;$('meDialog').showModal();h.lens($('meCam'),'boss');}
 $('meForm').addEventListener('submit',e=>{e.preventDefault();me=clean({name:$('meName').value,title:$('meTitle').value});try{h.store.setItem(KEY,JSON.stringify(me));}catch(_){h.notify('저장 공간이 부족합니다');}$('meDialog').close();h.changed();});
 $('meLook').addEventListener('click',()=>{$('meDialog').close();h.look();});$('meDialog').addEventListener('close',()=>h.lens($('meCam'),''));
 const tile=()=>{const m=get();return `<button type="button" class="boss-tile me-tile" data-me><i>${h.sprite('boss')}</i><span><strong>${h.esc(m.name)}</strong><small>${m.named?h.esc(m.title):'이름 적기'}</small></span></button>`;};
 return {get,open,tile,reload(){load();h.changed();}};}
return {KEY,clean,create};
});
