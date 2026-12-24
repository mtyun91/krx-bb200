/* 보고와 회의의 그림 — 글로 적던 종목과 시장을 우리 분석 차트(easychart.js)와 막대로 보여 줌.
   차트의 선·상태·표시는 분석 차트와 같은 계산이고 여기서 새 판단을 만들지 않음. AI를 부르지 않음 */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanVisual=api;})(globalThis,function(root){
'use strict';
const COUNT=90,KEEP=24;
// 시장 숫자를 0을 가운데 둔 막대로. 같은 묶음 안에서 가장 크게 움직인 것이 끝까지 감(1%보다 작으면 1%를 끝으로 봄)
function gauge(rows){const top=Math.max(1,...rows.map(r=>Math.abs(r[3]||0)));return rows.map(([,name,price,chg])=>({name,price,chg,w:chg==null?0:Math.round(Math.abs(chg)/top*1000)/10}));}
// 글 속에 이름이 나온 종목. 이름이 다른 이름에 들어 있으면 긴 쪽
function named(text,list){let best=null;for(const [code,name] of list)if(name&&name.length>1&&text.includes(name)&&(!best||name.length>best[1].length))best=[code,name];return best?.[0]||'';}
/* h: {esc, name(code), money, ready():연결됨, load(code):Promise<{bars,analysis,settings}|null>, style():차트 설정} */
function create(h){const kept=new Map(),{esc}=h,sg=v=>(v>0?'+':'')+v.toFixed(2)+'%';
 const chart=(code,at='',small=false)=>code?`<div class="vis ${small?'small':''}" data-vis="${esc(code)}" data-vis-at="${esc(at)}"></div>`:'';
 const market=rows=>{const groups=[...new Set(rows.map(x=>x[0]))];return groups.length?`<div class="day-market">${groups.map(g=>`<div><h4>${esc(g)}</h4>${gauge(rows.filter(x=>x[0]===g)).map(x=>x.chg==null?`<p class="plain" title="${esc(x.price)}">${esc(x.name)}</p>`:`<p title="${esc(x.price)}"><span>${esc(x.name)}</span><i class="${x.chg>0?'up':x.chg<0?'down':''}" style="--w:${x.w/2}%"></i><b class="${x.chg>0?'up':x.chg<0?'down':''}">${sg(x.chg)}</b></p>`).join('')}</div>`).join('')}</div>`:'';};
 // 직원 의견을 얼굴로 세 칸에. people: [{who, name, stance}]
 const votes=(people,face)=>{const T=[['긍정','good'],['중립','mid'],['부정','bad']],has=people.filter(p=>T.some(t=>t[0]===p.stance));return has.length>1?`<div class="vote-board">${T.map(([t,c])=>{const a=has.filter(p=>p.stance===t);return `<div class="vote ${c}"><h3>${t} <b>${a.length}</b></h3><div>${a.map(p=>`<span>${face(p.who)}<small>${esc(p.name)}</small></span>`).join('')}</div></div>`;}).join('')}</div>`:'';};
 // 한 종목의 그림. 화면을 다시 그려도 같은 것을 옮겨 붙여 깜박이지 않음
 async function fill(k){let d=null;const on=h.ready();if(on)try{d=await h.load(k.code);}catch(_){}k.at=Date.now();k.busy=false;if(!d||d.bars.length<60){k.head.innerHTML=`<b>${esc(h.name(k.code))}</b><small>${on?'일봉을 받지 못했습니다':'시세를 연결하면 차트가 나옵니다'}</small>`;k.box.hidden=true;setTimeout(()=>{if(k.w.isConnected&&!k.busy){k.busy=true;fill(k);}},on?20000:2000);return;}
  k.box.hidden=false;const {bars,analysis,settings}=d,b=bars.at(-1),p=bars.at(-2).c,chg=(b.c/p-1)*100,X=root.PartisanEasy.read(bars,analysis,settings?.rule),st=root.PartisanEasy.stage(X),[label,tint]=root.PartisanEasy.LOOK[st],col=st==='wait'?'#a3abb4':tint,go=root.PartisanEasy.prices(bars,X,settings?.rule,d.live);
  k.head.innerHTML=`<b>${esc(h.name(k.code))}</b><span>${h.money(b.c)}원 <em class="${chg>0?'up':chg<0?'down':''}">${sg(chg)}</em></span><i style="--c:${col}">${label}</i>`;k.foot.innerHTML=go?`<span><small>들어갈 값</small>${esc(go.into.split(/[.,] /)[0])}</span><span><small>나올 값</small>${esc(go.out)}</span>`:'';
  if(!k.chart){k.chart=new root.FlowChart(k.canvas);k.chart.count=COUNT;k.chart.shade=(g,x,step,top,floor)=>{const t=k.day,c=k.chart,i=t&&t<c.bars.at(-1).t?c.bars.findIndex(q=>q.t>=t):-1;if(i<c.geom.start||i>=c.geom.end)return;g.strokeStyle='#d8d8d8';g.setLineDash([2,3]);g.lineWidth=1;g.beginPath();g.moveTo(x(i),top);g.lineTo(x(i),floor);g.stroke();g.setLineDash([]);g.fillStyle='#d8d8d8';g.textAlign='left';g.fillText('회의',x(i)+4,top+10);};}
  k.chart.cfg=h.style();k.chart.setData(bars,analysis,{key:k.code,tf:'D',easy:true,settings});}
 function mount(el){for(const s of el.querySelectorAll('.vis')){const code=s.dataset.vis,at=s.dataset.visAt,id=`${el.id}|${code}|${at}|${s.classList.contains('small')}`;let k=kept.get(id);
   if(!k){const w=document.createElement('button');w.type='button';w.className='vis-in';w.dataset.screenOpen=code;w.title='차트 열기';w.innerHTML=`<span class="vis-head"><b>${esc(h.name(code))}</b><small>차트를 불러오는 중</small></span><span class="vis-box"><canvas aria-hidden="true"></canvas></span><span class="vis-foot"></span>`;k={code,day:at,w,head:w.children[0],box:w.children[1],foot:w.children[2],canvas:w.querySelector('canvas'),at:0};kept.set(id,k);
    if(kept.size>KEEP){const [old,o]=[...kept].find(([,o])=>!o.w.isConnected&&o!==k)||[];if(old){o.chart?.observer.disconnect();kept.delete(old);}}}
   if(k.w.parentElement!==s)s.replaceChildren(k.w);if(!k.busy&&Date.now()-k.at>60000){k.busy=true;fill(k);}}}
 return {chart,market,votes,mount};}
return {gauge,named,create};
});
