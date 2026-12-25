/* 실시간 조건검색 — 조건검색과 같은 판정(PartisanScreener.inspect)을 장중에 계속 돌림. 조회만 하며 주문과 무관.
   시장 전체 시세를 한 번에 받는 API가 없으므로:
   1) 준비: 전 종목을 한 번씩 받아, 오늘 상한가까지 올라도 조건에 맞을 수 없는 종목을 뺌
   2) 감시: 남은 종목만 계속 다시 확인. 조건에 가까운 종목일수록 자주, 맨 앞 몇 종목은 체결 스트림으로 */
(function(root,factory){const node=typeof module==='object'&&module.exports,api=factory(node?require('./rule.js'):root.PartisanRule,node?require('./core.js'):root.PartisanCore,node?require('./days.js'):root.PartisanDays);if(node)module.exports=api;else root.PartisanLiveScan=api;})(globalThis,function(R,C,D){
'use strict';
const STEPS=[.3,1,2,3,5,8,12,18,25,29.5],NEAR=3,HOT_MS=15000,SLOTS=8;
// 다음에 신호가 날 수 있는 거래일: 거래일 15:31 전이면 오늘, 아니면 다음 거래일
const session=(day,min)=>D.open(!D.rest(day)&&min>931?D.shift(day,1):day);
// 지금 값에서 몇 % 오르면 조건에 맞는지(근사). 상한가까지 올라도 안 되면 null. 지지 확인을 기다리는 종목은 5
function gap(E,rows,settings,target){
 const raw=rows.filter(b=>b.t<=target),last=raw.at(-1);if(raw.length<201)return null;
 const live=last.t===target,past=live?raw.slice(0,-1):raw,prev=past.at(-1),now=live?last:{t:target,o:prev.c,h:prev.c,l:prev.c,c:prev.c,v:0};
 const vol=Math.max(now.v,past.slice(-20).reduce((s,b)=>s+b.v,0)/20*Math.max(3,(settings.rule?.vol||0)*1.1));
 for(const s of STEPS){const c=now.c*(1+s/100);if(c>prev.c*1.3)break;
  const o=Math.min(now.o,c*.999),bars=E.indicators([...past,{t:target,o,h:Math.max(now.h,c),l:Math.min(now.l,o),c,v:vol}]);if(E.analyze(bars,bars.length-1,settings).signal)return s;}
 if(R.waiting(E.indicators(past),past.length-1,settings.rule))return 5;
 return null;
}
// 일봉에 오늘 봉이 아직 없으면 현재가 자료로 붙임. 실시간과 전체 종목 검색이 같은 봉으로 판정하도록 같이 씀
const withToday=(bars,q,day)=>q?.date===day&&q.price>0&&q.open>0&&bars.at(-1)?.t<day?[...bars,{t:day,o:q.open,h:q.high,l:q.low,c:q.price,v:q.vol}]:bars;
// 판정에 필요한 만큼 일봉을 받음. 한 번에 받는 500봉으로 이미 안 되는 종목은 더 받지 않음. part: 덜 받은 채 끝냄
async function fetchBars(E,request,code,settings,day,target=day){
 const get=n=>request('/krx/daily',{code,count:n}),r=await get(R.FIRST),rows=E.normalize(r?.bars||[]);if(rows.length<201||rows.length>=R.NEED-20)return r;   // 정지일이 빠져 500봉에서 몇 개 모자란 종목도 더 받아야 폭 순위가 맞음
 const bars=withToday(rows,r.quote,day),easy={...settings,rule:R.loose(settings.rule)},ind=E.indicators(bars.filter(b=>b.t<=target));
 const n=ind.length-1,c=R.crossed(ind,n)?R.check(ind,n,easy.rule):null;   // 오늘 넘은 종목은 6/7인지 정확히 재려고 더 받음
 return c&&c.n-c.met<=1||E.analyze(ind,ind.length-1,easy).signal||gap(E,bars,easy,target)!=null?await get(R.NEED):{...r,part:true};
}
class LiveScan{
 // h: {E,S,request,items,settings,now():{day,min,text},open(),ready(),mode(),changed(),on}
 constructor(h){this.h=h;this.on=h.on;this.busy=false;this.turn=0;this.hot={};this.error='';this.clear();}
 clear(){this.key='';this.done=new Set();this.pool={};this.rows=[];this.checked={};this.fails={};this.over={};this.edge=new Set();this.total=0;this.last='';this.hot={};}
 // 판정이 달라지는 설정만 봄. 다른 설정을 바꿨다고 목록을 지우지 않게
 mark(){const s=this.h.settings();return JSON.stringify([s.rule,s.minValue]);}
 store(){return `partisan.livescan.${this.h.mode()}`;}
 load(){this.clear();this.set=this.mark();try{const d=JSON.parse(localStorage.getItem(this.store())||'null');if(d?.v===3&&d.set===this.set&&Array.isArray(d.rows)){this.key=d.key;this.done=new Set(d.done);this.pool=d.pool||{};this.rows=d.rows;this.over=d.over||{};this.edge=new Set(d.edge||[]);this.last=d.last||'';}}catch(_){}this.h.changed();}
 save(){try{localStorage.setItem(this.store(),JSON.stringify({v:3,key:this.key,set:this.set,done:[...this.done],pool:this.pool,rows:this.rows,over:this.over,edge:[...this.edge],last:this.last}));}catch(_){}}
 near(){const hit=new Set(this.rows.map(r=>r.code));return Object.entries(this.pool).filter(([c,x])=>x.gap<=NEAR&&!hit.has(c)).map(([code,x])=>({code,...x})).sort((a,b)=>a.gap-b.gap);}
 watched(){return this.h.watch?.()||[];}
 codes(){return this.on&&this.h.open()?[...new Set([...this.rows.map(r=>r.code),...this.watched(),...this.near().map(x=>x.code)])].slice(0,SLOTS):[];}
 toggle(on){this.on=on;this.save();this.h.changed();}
 status(){const n=this.total,left=n-this.done.size,miss=Object.values(this.fails).filter(x=>x>1).length;if(this.error)return this.error;if(!this.on)return this.last?`꺼짐 · ${this.last}`:'꺼짐';if(n&&left>0)return `준비 ${this.done.size.toLocaleString()} / ${n.toLocaleString()}`;
  return `${this.h.open()?`감시 ${Object.keys(this.pool).length.toLocaleString()}종목`:'장 마감'}${this.last?' · '+this.last:''}${miss?` · 못 받음 ${miss}`:''}`;}
 judge(item,bars,quote,part=false){
  const k=this.h.now(),s=this.h.settings(),{E,S}=this.h,hot=this.hot[item.code];
  bars=withToday(bars,quote,k.day);
  const row=part?null:S.inspect(E,item,{bars},s,k.day,k.min),old=this.rows.findIndex(r=>r.code===item.code),at=k.text.slice(11,16);
  if(row){row.at=old>=0?this.rows[old].at:this.h.open()&&this.checked[item.code]?at:'';if(old>=0)this.rows[old]=row;else this.rows.unshift(row);}else if(old>=0)this.rows.splice(old,1);
  const g=row?0:part?null:gap(E,bars,s,this.key);
  if(g==null){delete this.pool[item.code];delete this.hot[item.code];}
  else{const b=bars.at(-1),p=bars.at(-2);this.pool[item.code]={gap:g,name:item.name,price:b.c,change:p?(b.c/p.c-1)*100:0};if(g<=NEAR)this.hot[item.code]={item,bars,at:hot?.at||0};else delete this.hot[item.code];}
  this.crossing(item,bars,part);this.last=k.text.slice(11,19);
 }
 // 오늘 밴드 상단을 넘은 종목은 다른 조건이 안 맞아도 무엇이 안 맞았는지 적어 둠. 매수 신호가 아니라 0종목인 까닭을 보이는 자료
 crossing(item,bars,part){const ind=this.h.E.indicators(bars.filter(b=>b.t<=this.h.now().day)),i=ind.length-1,b=ind[i],c=b?.ready&&R.crossed(ind,i)?R.check(ind,i,this.h.settings().rule):null;
  // edge: 장중에 6/7이 될 수 있어 다시 볼 종목. 준비 조건이 하나까지만 모자라고 선까지 10% 안이거나, 조건과 상관없이 3% 안
  const now=this.h.now(),z=b?.ready&&b.value20>=30?R.ready(ind,b.t===now.day&&now.min<=931?i-1:i,this.h.settings().rule):null;
  if(z&&z.met>=z.n-1&&z.left<=10||b?.ready&&b.value20>=30&&b.c<=b.upper&&b.upper/b.c<1.03)this.edge.add(item.code);else this.edge.delete(item.code);
  if(!c){delete this.over[item.code];return;}
  this.over[item.code]={t:b.t,see:C.solid(ind,i),big:b.value20>=30,name:item.name,price:b.c,change:(b.c/ind[i-1].c-1)*100,met:c.met,n:c.n,rush:c.met<c.n&&!!(globalThis.PartisanFlow||require('./flow.js')).rushed(ind,i),row:part?null:this.h.S.six?.(ind,item,this.h.settings().rule,this.h.now().day,this.h.now().min)||null,at:this.over[item.code]?.t===b.t&&this.over[item.code].at||(this.h.open()&&this.checked[item.code]?this.h.now().text.slice(11,16):''),miss:c.conds.filter(x=>x.ok===false).map(x=>[x.label,x.value+(part&&['width','drop'].includes(x.k)?' (어림)':'')])};}
 crossed(){const t=Object.values(this.over).reduce((a,x)=>x.t>a?x.t:a,'');return {day:t,rows:Object.entries(this.over).filter(([,x])=>x.t===t).map(([code,x])=>({code,...x})).sort((a,b)=>!!a.rush-!!b.rush||a.miss.length-b.miss.length||b.change-a.change)};}
 // 조건검색 목록: 가장 최근 거래일에 넘은 돌파 6/7 이상. 다 맞은 것이 위
 hits(){return this.crossed().rows.filter(r=>r.row).map(r=>({...r.row,at:r.at})).sort((a,b)=>b.met-a.met||b.vol-a.vol);}
 // 돌파 관심: 자리를 지키다 넘었지만 매매 기준은 다 못 채운 종목. 오늘 것만
 seen(){const hit=new Set(this.rows.map(r=>r.code)),o=this.crossed();return this.h.mode()!=='demo'&&o.day!==this.key?[]:o.rows.filter(r=>r.see&&!r.rush&&!hit.has(r.code));}
 // 체결 스트림: 받아 둔 일봉의 오늘 봉만 바꿔 다시 판정 (종목마다 1초에 한 번)
 tick(m){const x=this.hot[m.code],k=this.h.now();if(!this.on||!x||!(m.price>0)||Date.now()-x.at<1000)return;x.at=Date.now();
  const bars=x.bars.slice(),b=bars.at(-1),t=this.h.mode()==='demo'?b.t:k.day,p=+m.price;
  if(b.t===t)bars[bars.length-1]={...b,c:p,h:Math.max(b.h,p,+m.high||0),l:Math.min(b.l,p,+m.low||p),v:+m.vol||b.v};else if(b.t<t)bars.push({t,o:+m.open||p,h:Math.max(p,+m.high||p),l:Math.min(p,+m.low||p),c:p,v:+m.vol||0});else return;
  const had=this.rows.some(r=>r.code===m.code);this.judge(x.item,bars);this.checked[m.code]=Date.now();if(had!==this.rows.some(r=>r.code===m.code))this.save();this.h.changed();}
 pick(items){
  const open=this.h.open(),age=c=>Date.now()-(this.checked[c]||0),map=this.map,due=l=>[...new Set(l)].filter(c=>map.has(c)&&age(c)>HOT_MS).sort((a,b)=>(this.checked[a]||0)-(this.checked[b]||0))[0];
  const hot=open?due([...this.watched(),...this.rows.map(r=>r.code),...this.near().map(x=>x.code)]):null,rest=()=>open?due([...Object.keys(this.pool),...Object.keys(this.over).filter(c=>this.over[c].big),...this.edge]):null,fresh=items.find(x=>!this.done.has(x.code));
  // 셋에 한 번은 볼 만한 종목을 다시 봄. 가까운 종목이 많은 날에도 나머지가 밀리지 않음
  this.turn++;if(this.turn%3===0){const r=rest();if(r)return map.get(r);}if(hot&&(!fresh||this.turn%2))return map.get(hot);if(fresh)return fresh;
  return map.get(rest());
 }
 async step(){   // 한 종목 확인. 바로 이어서 할 일이 있으면 true
  if(this.busy||!this.on||!this.h.ready())return false;this.busy=true;
  try{
   const k=this.h.now(),key=session(k.day,k.min),set=this.mark(),mode=this.h.mode();
   if(set!==this.set){this.clear();this.set=set;}
   if(key!==this.key){this.key=key;this.done=new Set();this.checked={};this.fails={};}
   const src=this.h.items();if(src!==this.src){this.src=src;this.items=this.h.S.universe(src);this.map=new Map(this.items.map(x=>[x.code,x]));}
   this.total=this.items.length;for(const c of this.done)if(!this.map.has(c))this.done.delete(c);
   const item=this.pick(this.items);if(!item)return false;
   let r;try{r=this.pool[item.code]||this.over[item.code]?.big?await this.h.request('/krx/daily',{code:item.code,count:R.NEED}):await fetchBars(this.h.E,this.h.request,item.code,this.h.settings(),k.day,key);this.error='';delete this.fails[item.code];}
   catch(e){if(mode!==this.h.mode())return false;if(e instanceof TypeError||/응답 지연/.test(e.message)){this.error='연결 대기';this.h.changed();return false;}
    this.checked[item.code]=Date.now();if((this.fails[item.code]=(this.fails[item.code]||0)+1)>1)this.done.add(item.code);return true;}
   if(mode!==this.h.mode()||key!==this.key||!this.on)return false;
   const had=this.rows.length,ind=()=>this.h.E.indicators(withToday(this.h.E.normalize(r.bars),r.quote,k.day));if(r?.bars?.length){let b=ind();if(r.part&&this.h.deeper?.(item,b))try{const x=await this.h.request('/krx/daily',{code:item.code,count:R.NEED});if(mode!==this.h.mode()||key!==this.key||!this.on)return false;if(x?.bars?.length){r=x;b=ind();}}catch(_){}this.h.extra?.(item,b,this.key,r.part);}if(r?.bars?.length)this.judge(item,this.h.E.normalize(r.bars),r.quote,r.part);
   this.checked[item.code]=Date.now();this.done.add(item.code);
   if(this.done.size%25===0||had!==this.rows.length||this.done.size===this.total&&this.turn%25===0)this.save();
   this.h.changed();return true;
  }finally{this.busy=false;}
 }
 start(){const loop=async()=>{let more=false;try{more=await this.step();}catch(_){}setTimeout(loop,more?40:this.error?5000:400);};loop();}
}
return {LiveScan,gap,session,withToday,fetchBars};
});
