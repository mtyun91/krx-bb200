/* 설정 자동 저장 — 화면에서 바꾼 설정을 중계기 PC의 파일(사용자 폴더 .partisan_settings.json)에 저절로 내보내고, 다시 켜면 받아 옴.
   토큰·AI 키·주문 잠금은 보내지 않음. 여러 기기에서 고치면 항목별로 합침 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanSync=api;})(globalThis,function(){
'use strict';
const STATE='partisan.v2.real',ALERTS='partisan.v2.alerts',PLANS='partisan.plans',META='partisan.sync',STUDY='partisan.study';
const CLIENTS='partisan.clients';
const KEYS=[STATE,ALERTS,'partisan.v2.chart','partisan.v2.tf','partisan.v2.chartind','partisan.v2.drawings','partisan.v2.askcfg','partisan.v2.aiview','partisan.v2.sigreport','partisan.staff','partisan.texts','partisan.ui','partisan.plans','partisan.themes','partisan.trend','partisan.crew','partisan.looks',STUDY,CLIENTS,'partisan.accounts','partisan.house','partisan.music','partisan.checkup','partisan.pay','partisan.bond','partisan.work','partisan.shadow','partisan.buycards','partisan.me','partisan.late','partisan.hq.items','partisan.hq.people','partisan.hq.mine','partisan.hq.homes','partisan.hq.faces','partisan.hq.skin'];
const json=s=>{try{return s==null?undefined:JSON.parse(s);}catch(_){return undefined;}},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),plain=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const idOf=x=>x&&typeof x==='object'?String(x.id??JSON.stringify(x)):String(x);
// 목록: 다른 기기의 목록에 여기서 더한 것·고친 것·지운 것을 반영
function list(b,l,r){b=Array.isArray(b)?b:[];const B=new Map(b.map(x=>[idOf(x),x])),L=new Map(l.map(x=>[idOf(x),x])),R=new Set(r.map(idOf));
 return [...l.filter(x=>!B.has(idOf(x))&&!R.has(idOf(x))),...r.filter(x=>!B.has(idOf(x))||L.has(idOf(x))).map(x=>{const k=idOf(x);return B.has(k)&&!same(L.get(k),B.get(k))?L.get(k):x;})];}
// base: 마지막으로 맞춘 값. 여기서 바꾼 항목만 여기 값, 나머지는 받은 값
function merge(key,base,local,remote){if(local==null||local===base)return remote;if(remote===base)return local;const b=json(base),l=json(local),r=json(remote),deep=[STATE,ALERTS,PLANS,'partisan.crew',STUDY,CLIENTS,'partisan.shadow','partisan.buycards'].includes(key);
 if(deep&&Array.isArray(l)&&Array.isArray(r))return JSON.stringify(list(b,l,r));
 if(!plain(l)||!plain(r))return base==null?remote:local;
 const out={...r};for(const k of new Set([...Object.keys(l),...Object.keys(plain(b)?b:{})])){const was=plain(b)?b[k]:undefined;
  if(deep&&Array.isArray(l[k])&&Array.isArray(r[k]))out[k]=list(was,l[k],r[k]);else if(base==null){if(!(k in r))out[k]=l[k];}else if(!same(l[k],was)){if(l[k]===undefined)delete out[k];else out[k]=l[k];}}
 return JSON.stringify(out);}
// h: {store, request, ready():연결됨, home():중계기가 이 PC인지, apply(keys, 첫 맞춤), failed(글)}
function create(h){
 let meta=null,busy=false,off=false,first=true,seed=true,told=false;
 const read=()=>{const m=json(h.store.getItem(META));return m&&typeof m.id==='string'&&plain(m.base)?m:{id:'',rev:0,base:{}};};
 const changed=()=>KEYS.filter(k=>{const v=h.store.getItem(k);return v!=null&&v!==meta.base[k];});
 async function run(){
  if(busy||off||!h.ready())return;meta??=read();const mine=first||!seed?[]:changed();if(!first&&!mine.length&&run.quiet++%5)return;busy=true;run.quiet=1;
  try{const sent=Object.fromEntries(mine.map(k=>[k,h.store.getItem(k)])),r=await h.request('/settings/sync',{id:meta.id,rev:meta.rev,items:sent});
   if(r.off||!plain(r.items)){off=true;return;}if(r.id!==meta.id)meta={id:r.id,rev:0,base:{}};
   for(const k of r.saved||[])meta.base[k]=sent[k];
   const got=[];for(const k of KEYS){const v=r.items[k];if(typeof v!=='string')continue;const now=h.store.getItem(k),next=merge(k,meta.base[k],now,v);if(next!==now){h.store.setItem(k,next);got.push(k);}meta.base[k]=v;}
   meta.rev=r.rev;seed=r.rev>0||h.home();h.store.setItem(META,JSON.stringify(meta));told=false;const was=first;first=false;if(got.length)h.apply(got,was);
  }catch(e){if(/not found/.test(e.message))off=true;else if(!(e instanceof TypeError)&&!/응답 지연|먼저 연결/.test(e.message)&&!told){told=true;h.failed(e.message);}}finally{busy=false;}}
 run.quiet=1;
 return {run,settled:()=>off||!first,reset(){off=false;first=true;},pending(){meta??=read();return first||off||!seed?null:{id:meta.id,rev:meta.rev,items:Object.fromEntries(changed().map(k=>[k,h.store.getItem(k)]))};}};
}
return {KEYS,STATE,merge,create};
});
