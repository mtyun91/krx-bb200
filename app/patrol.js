/* 직원 보고 — 장중에는 보유·관심 종목과 회사 자금을 돌아가며 확인해 새로 생긴 일만 알림. 장이 끝나면 다음 거래일 가격을 정리하고 뉴스를 계속 봄.
   조회만 하며 주문과 무관.
   위험·차트 신호는 정해진 계산, 뉴스 해석만 AI. 같은 일은 하루에 한 번만 말함 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanPatrol=api;})(globalThis,function(){
'use strict';
const STEP=4000,MAX=30,NEWS_MS=600000,NIGHT_MS=1800000,INFO_MS=180000,AI_REST=1200000,won=v=>Math.round(v).toLocaleString('ko-KR'),pc=v=>(v>0?'+':'')+v.toFixed(2)+'%';
const days=(a,b)=>Math.round((Date.parse(`${b.slice(0,4)}-${b.slice(4,6)}-${b.slice(6)}`)-Date.parse(`${a.slice(0,4)}-${a.slice(4,6)}-${a.slice(6)}`))/864e5);
// x: {day, price, prev:어제 종가, support:어제까지의 구조 지지, hold:{qty,due:[]}|null, flags:[{text,level}]} → [{key,text}]
function risks(x){const out=[],ch=x.prev>0?(x.price/x.prev-1)*100:0,own=x.hold?` 보유 ${won(x.hold.qty)}주.`:'';if(!(x.price>0))return out;
 if(x.support>0){if(x.price<x.support){if(x.prev>=x.support)out.push({key:'support',text:`구조 지지 ${won(x.support)}원이 깨졌습니다. 현재 ${won(x.price)}원 (${pc(ch)}).${own}`});else if(x.hold)out.push({key:'support',text:`어제부터 구조 지지 ${won(x.support)}원 아래입니다. 현재 ${won(x.price)}원.${own}`});}
  else if(x.hold&&(x.price/x.support-1)*100<=1)out.push({key:'near',text:`구조 지지 ${won(x.support)}원까지 ${((1-x.support/x.price)*100).toFixed(1)}% 남았습니다. 현재 ${won(x.price)}원.${own}`});}
 if(ch<=-10)out.push({key:'drop10',text:`어제보다 ${pc(ch)}입니다. 현재 ${won(x.price)}원.${own}`});else if(ch<=-5)out.push({key:'drop5',text:`어제보다 ${pc(ch)}입니다. 현재 ${won(x.price)}원.${own}`});
 if(ch>=5&&x.hold)out.push({key:ch>=10?'jump10':'jump5',tone:'good',text:`급보. 어제보다 ${pc(ch)}입니다. 현재 ${won(x.price)}원.${own} 5일선을 기준으로 들고 갈지 정할 때입니다.`});
 for(const f of x.flags||[])if(+f.level>=2)out.push({key:'flag:'+f.text,text:`${f.text} 상태입니다.${own}`});
 for(const d of new Set(x.hold?.due||[]))if(/^\d{8}$/.test(d)){const n=days(x.day,d);if(n>=0&&n<=7)out.push({key:'due:'+d,text:`신용 만기가 ${n?n+'일 뒤':'오늘'}입니다 (${+d.slice(4,6)}월 ${+d.slice(6)}일).`});}
 return out;}
// 오늘 봉에서 새로 맞은 매매 기준과 이탈 신호. now·was: {items:[{id,hit,name,entry,stop}]}
function signs(now,was){return (now?.items||[]).filter(s=>s.hit&&!was?.items.find(p=>p.id===s.id)?.hit).map(s=>({key:'sig:'+s.id,text:`${s.name} 조건이 맞았습니다.${s.id!=='EXIT'&&s.entry>0?` 진입 ${won(s.entry)}원 · 손절 ${won(s.stop)}원.`:''} 종가까지 유지돼야 확정입니다.`}));}
const flat=s=>String(s).toLowerCase().replace(/[^0-9a-z가-힣]/g,''),pairs=s=>{s=flat(s);return new Set(Array.from({length:Math.max(0,s.length-1)},(_,i)=>s.slice(i,i+2)));};
const alike=(a,b)=>{const x=pairs(a),y=pairs(b);let n=0;for(const p of x)n+=y.has(p);return n/Math.max(1,Math.min(x.size,y.size))>.6;};
// 오늘 나온, 제목에 종목 이름이 있는, 이미 말한 기사와 다른 뉴스
function fresh(items,name,day,told){const out=[];for(const x of items||[]){if(!x.at||new Date(x.at+324e5).toISOString().slice(0,10).replaceAll('-','')!==day||!flat(x.title).includes(flat(name)))continue;if([...told,...out.map(o=>o.title)].some(t=>alike(t,x.title)))continue;out.push(x);}return out.slice(0,3);}
// 외국인과 기관이 함께 거래량의 5% 이상 사거나 팔 때
function money(items,day){const r=items?.[0];if(!r||r.date!==day||!(r.vol>0)||!r.foreign||!r.inst||r.foreign>0!==r.inst>0)return null;const s=(r.foreign+r.inst)/r.vol*100;return Math.abs(s)<5?null:{key:s>0?'buy':'sell',tone:s>0?'good':'bad',text:`외국인과 기관이 함께 ${s>0?'순매수':'순매도'} 중입니다. 외국인 ${won(r.foreign)}주 · 기관 ${won(r.inst)}주 (거래량의 ${Math.abs(s).toFixed(1)}%).`};}
// 회사 자금 점검. b: {cash, net, loan, rows:[{name,qty,price,eval,creditQty,support}]} → 비중·예상 손실. 자료가 없으면 null
function fund(b){const rows=(b?.rows||[]).filter(r=>r.eval>0);if(!b||!rows.length)return null;const stock=rows.reduce((s,r)=>s+r.eval,0),net=b.net>0?b.net:Math.max(1,stock+(b.cash||0)-(b.loan||0)),by=[...rows].sort((x,y)=>y.eval-x.eval);
 const credit=rows.reduce((s,r)=>s+(r.qty>0?r.eval*Math.min(1,(r.creditQty||0)/r.qty):0),0),known=rows.filter(r=>r.support>0),loss=known.reduce((s,r)=>s+Math.max(0,r.price-r.support)*r.qty,0),below=known.filter(r=>r.price<r.support).map(r=>r.name);
 return {net,stock,use:stock/net*100,credit:credit/stock*100,top:by[0].name,topPct:by[0].eval/stock*100,loss,lossPct:loss/net*100,below,n:rows.length,unknown:rows.length-known.length};}
const man=v=>Math.abs(v)>=1e8?(v/1e8).toFixed(2)+'억원':won(v/1e4)+'만원';
function fundText(f){return `회사 자금 점검입니다. 순자산 ${man(f.net)} · 주식 ${man(f.stock)} (순자산의 ${f.use.toFixed(0)}%) · 신용 비중 ${f.credit.toFixed(0)}%.\n가장 큰 종목은 ${f.top} ${f.topPct.toFixed(0)}%. 지지가 모두 깨지면 약 ${man(f.loss)} 손실(순자산의 ${f.lossPct.toFixed(1)}%)입니다.${f.below.length?`\n이미 지지 아래: ${f.below.join(', ')}`:''}${f.unknown?`\n지지를 계산하지 못한 종목 ${f.unknown}개는 뺐습니다.`:''}`;}
function fundRisks(f){const out=[];if(f.n>1&&f.topPct>=50)out.push({key:'top',text:`회사 자금이 ${f.top} 한 종목에 ${f.topPct.toFixed(0)}% 몰려 있습니다.`});if(f.credit>=50)out.push({key:'credit',text:`보유 주식의 ${f.credit.toFixed(0)}%가 신용입니다. 하락하면 담보비율이 빠르게 내려갑니다.`});if(f.lossPct>=10)out.push({key:'loss',text:`지지가 모두 깨지면 회사 순자산의 ${f.lossPct.toFixed(1)}%를 잃습니다. 줄일 종목을 먼저 정하는 것이 좋겠습니다.`});return out;}
// 보유 종목이면 바로 알릴 공시와 큰일
const NOTICE=/공시|유상증자|무상증자|전환사채|신주인수권|감자|합병|분할|거래정지|상장폐지|횡령|배임|최대주주|자사주|실적|수주|계약 체결|잠정/;
class Patrol{
 // h: {store, now(), open(), ready(), codes():[], name, look(code):Promise<risks 자료+now·was>, margin():비율, request, ai():Promise, say(who,text,urgent), changed(), on}
 constructor(h){this.h=h;this.on=h.on;this.turn=0;this.i=0;this.j=0;this.at={};this.doing={};this.busy='';this.rest=0;this.flags={};this.load();}
 load(){let d={};try{d=JSON.parse(this.h.store.getItem('partisan.patrol')||'{}')||{};}catch(_){}this.day=d.day||'';this.said=d.said||{};this.news=d.news||{};this.prep=d.prep||'';}
 save(){try{this.h.store.setItem('partisan.patrol',JSON.stringify({day:this.day,said:this.said,news:this.news,prep:this.prep}));}catch(_){}}
 roll(){const day=this.h.now().day;if(day!==this.day){this.day=day;this.said={};this.news={};this.at={};}}
 tell(who,code,o,urgent=false){const k=`${code}|${o.key}`;if(this.said[k])return;this.said[k]=who;this.save();if(code&&['support','drop5','drop10'].includes(o.key))this.h.alarm?.(code,o.text.replace(/ 보유 [\d,]+주\./,''));this.h.say(who,`${code?this.h.name(code)+' · ':''}${o.text}`,urgent,o.tone||'');}
 status(who){return !this.on?'직원 보고 꺼짐':!this.h.codes().length?'확인할 종목 없음':this.doing[who]||'';}
 toggle(on){this.on=on;this.busy='';this.h.changed();}
 async step(){if(!this.on||this.run||!this.h.ready())return;const k=this.h.now();this.roll();
  const open=this.h.open();if(!open&&k.min>=931&&k.min<=1080)this.close();
  const codes=[...new Set(this.h.codes())].slice(0,MAX);if(!codes.length)return;this.run=true;const flow=this.turn++%2===1;
  try{if(flow)await this.read(codes,open?NEWS_MS:NIGHT_MS);else if(open){await this.watch(codes[this.i++%codes.length],codes.length);this.money();}else await this.ready(codes);}catch(_){}finally{this.run=false;this.h.changed();}}
 async watch(code,n){const day=this.day,name=this.h.name(code);this.busy='watch';this.doing.risk=this.doing.chart=`${n}종목 확인 중 · ${name}`;this.h.changed();
  const x=await this.h.look(code);if(!x||day!==this.day)return;
  if(Date.now()-(this.at['info'+code]||0)>INFO_MS){this.at['info'+code]=Date.now();try{this.flags[code]=(await this.h.request('/krx/info',{code})).flags||[];}catch(_){}}
  if(x.today){for(const o of risks({...x,day,flags:this.flags[code]}))this.tell('risk',code,{tone:'bad',...o},!!x.hold||!!this.h.loud?.());for(const o of signs(x.now,x.was))this.tell('chart',code,{...o,tone:o.key==='sig:EXIT'?'bad':'good'});}
  const m=this.h.margin();if(m>0&&m<=160)this.tell('risk','',{key:'margin',tone:'bad',text:`담보비율이 ${m.toFixed(1)}%입니다. 보통 140% 아래로 내려가면 추가 담보를 요구받습니다.`},true);}
 // 회사 자금: 하루 처음과 보유가 바뀔 때, 장이 끝난 뒤 한 번 보고
 money(end=false){const f=fund(this.h.fund());if(!f)return;const sig=this.h.fund().rows.map(r=>r.name+r.qty).sort().join();this.tell('risk','',{key:(end?'fundEnd':'fund:')+(end?'':sig),text:fundText(f)});for(const o of fundRisks(f))this.tell('risk','',{...o,tone:'bad'},true);}
 // 장이 끝난 뒤: 종목마다 지지·저항까지 거리를 정리해 한 번에 보고
 async ready(codes){const key=this.day+codes.join();if(this.prep===key||this.h.now().min>=931&&this.h.now().min<940){this.busy='';this.doing.chart=`다음 거래일 가격 정리함 · ${codes.length}종목`;this.doing.risk='회사 자금 점검함';return;}
  if(this.job?.key!==key)this.job={key,i:0,rows:[]};const code=codes[this.job.i];this.busy='watch';this.doing.chart=`다음 거래일 가격 정리 중 · ${this.h.name(code)} (${this.job.i+1}/${codes.length})`;this.doing.risk=`지지까지 거리 확인 중 · ${this.h.name(code)}`;this.h.changed();
  let x=null;try{x=await this.h.look(code);}catch(_){}if(this.job?.key!==key)return;this.job.i++;if(x)this.job.rows.push({name:this.h.name(code),price:x.price,sup:x.sup,res:x.res,hold:!!x.hold});if(this.job.i<codes.length)return;
  const rows=this.job.rows.filter(r=>r.price>0&&r.sup>0),gap=v=>r=>(v(r)/r.price-1)*100,s=gap(r=>r.sup),t=gap(r=>r.res);this.prep=key;this.save();this.job=null;this.busy='';
  if(rows.length)this.tell('chart','',{key:'prep',text:`다음 거래일에 볼 가격입니다.\n${rows.slice(0,12).map(r=>`${r.name} · 지지 ${won(r.sup)}원 (${pc(s(r))})${r.res>0?` · 저항 ${won(r.res)}원 (${pc(t(r))})`:''}`).join('\n')}${rows.length>12?`\n외 ${rows.length-12}종목`:''}`});this.money(true);}
 async read(codes,every=NEWS_MS){const day=this.day,code=codes.find(c=>Date.now()-(this.at['news'+c]||0)>every);if(!code){this.busy='';this.doing.flow=`${codes.length}종목 뉴스·수급 확인함`;return;}
  this.at['news'+code]=Date.now();const name=this.h.name(code);this.busy='flow';this.doing.flow=`뉴스·수급 확인 중 · ${name}`;this.h.changed();
  const words=this.h.themes?.(code)||[],[n,f,...t]=await Promise.all([this.h.request('/news',{q:name,n:15}).catch(()=>null),this.h.request('/krx/flow',{code}).catch(()=>null),...words.map(w=>this.h.request('/news',{q:`${name} ${w}`,n:10}).catch(()=>null))]);if(day!==this.day)return;
  const m=money(f?.items,day);if(m)this.tell('flow',code,m);
  const list=fresh([...t.flatMap((r,i)=>(r?.items||[]).filter(x=>x.title.includes(words[i]))),...(n?.items||[])],name,day,this.news[code]||[]);if(!list.length)return;this.news[code]=[...(this.news[code]||[]),...list.map(x=>x.title)].slice(-40);this.save();
  let note='';if(Date.now()>this.rest)try{const ai=await this.h.ai();if(ai.ready)note=(await this.h.request('/ai/ask',{purpose:'staff_news',facts:{종목:name,제목:list.map(x=>x.title)},provider:ai.provider,key:ai.key,model:ai.model})).text.trim();}catch(_){this.rest=Date.now()+AI_REST;}
  this.said[`${code}|news${this.news[code].length}`]='flow';this.save();this.h.say('flow',`${name} ${words.find(w=>list.some(x=>x.title.includes(w)))||''} 뉴스 · `.replace('  ',' ')+`${list.map(x=>x.title).join(' / ')}${note?'\n'+note:''}`,!!this.h.held?.(code)&&list.some(x=>NOTICE.test(x.title)),/^\W*호재/.test(note)?'good':/^\W*악재/.test(note)?'bad':'');}
 close(){const v=Object.entries(this.said);if(!v.length||this.said['|close'])return;const c=w=>v.filter(([,x])=>x===w).length,names=[...new Set(v.filter(([k,w])=>w==='risk'&&k[0]!=='|').map(([k])=>this.h.name(k.split('|')[0])))];
  this.tell('lead','',{key:'close',text:`장이 끝났습니다. 오늘 장중 보고는 차트 신호 ${c('chart')}건, 위험 ${c('risk')}건, 뉴스·수급 ${c('flow')}건입니다.${names.length?` 위험이 있던 종목: ${names.slice(0,5).join(', ')}`:''}`});}
 start(){setInterval(()=>this.step(),STEP);}
}
return {NOTICE,Patrol,fund,fundText,fundRisks,risks,signs,fresh,money};
});
