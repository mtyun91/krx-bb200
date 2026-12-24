/* 차트 옆 작은 호가. 다섯 단계씩 보기만 하고 주문은 하지 않음. 장중에는 3초마다, 장이 닫히면 종목을 바꿀 때만 받음 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanMiniBook=api;})(globalThis,function(){
'use strict';
const KEY='partisan.minibook',STEPS=5;
// 가까운 다섯 호가. 매도는 비싼 값이 위로
function rows(b,n=STEPS){const ok=a=>(a||[]).filter(x=>x[0]>0).slice(0,n),asks=ok(b?.asks),bids=ok(b?.bids),max=Math.max(1,...asks.map(x=>x[1]),...bids.map(x=>x[1])),of=kind=>([p,v])=>({kind,p,v,w:v/max*100,now:p===b.price,tone:b.prev?p>b.prev?'up':p<b.prev?'down':'':''});return [...asks.reverse().map(of('ask')),...bids.map(of('bid'))];}
/* h: {request, connected, open():장중, shown():차트가 보이는지, code, money} */
function create(h){const $=id=>document.getElementById(id);let on=innerWidth>=1100,book=null,busy=false,at=0,html='',fail='';try{const v=localStorage.getItem(KEY);if(v)on=v==='1';}catch(_){}
 const show=()=>on&&h.connected()&&!!h.code();
 function paint(){const el=$('miniBook'),x=show();$('miniBookBtn').classList.toggle('active',on);$('miniBookBtn').setAttribute('aria-pressed',on);if(el.hidden!==!x){el.hidden=!x;$('chartRow').classList.toggle('with-book',x);}if(!x)return;
  const b=book?.code===h.code()?book:null,L=rows(b),t=!b?`<p>${fail||'받는 중'}</p>`:!L.length?'<p>호가 없음</p>':`${L.map(r=>`<div class="${r.kind}${r.now?' now':''}"><i style="width:${(r.w*.52).toFixed(0)}%"></i><b class="${r.tone}">${h.money(r.p)}</b><span>${h.money(r.v)}</span></div>`).join('')}<footer><span>매도 ${h.money(b.totalAsk)}</span><span>매수 ${h.money(b.totalBid)}</span></footer>`;if(t!==html){html=t;$('miniBookRows').innerHTML=t;}}
 async function tick(){paint();const c=h.code();if(!show()||busy||document.hidden||!h.shown()||book?.code===c&&!h.open()||fail&&Date.now()-at<15000)return;busy=true;try{const r=await h.request('/krx/book',{code:c});if(r.code===c){book=r;fail='';}}catch(_){fail='호가를 받지 못했습니다';}finally{busy=false;at=Date.now();}paint();}
 $('miniBookBtn').addEventListener('click',()=>{on=!on;try{localStorage.setItem(KEY,on?'1':'0');}catch(_){}tick();});setInterval(tick,3000);
 return {paint,tick,pick(){fail='';tick();}};}
return {KEY,rows,create};
});
