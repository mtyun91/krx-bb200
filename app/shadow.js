/* 그림자 기록 — 신호가 나올 때마다 주문 없이 적어 두고, 그 뒤 실제로 어떻게 됐는지 셈함. 계좌나 돈을 흉내 내지 않음(모의투자가 아님).
   산 값은 신호 다음 날 시가, 결과에서 비용을 뺌. 전 종목 검색이 받은 일봉을 같이 써서 따로 조회하지 않음 */
(function(root,factory){const node=typeof module==='object'&&module.exports,api=factory(node?require('./start.js'):root.PartisanStart);if(node)module.exports=api;else root.PartisanShadow=api;})(globalThis,function(T){
'use strict';
const KEY='partisan.shadow',MAX=1500,FEW=20,COST=.35,KIND={buy:'매매 기준 매수',sure:'좋은 추세 시작',weak:'약한 추세 시작',cross:'상단 돌파',firm:'돌파 5/7·6/7 시장·자리',rest:'돌파 5/7·6/7 쉬고 다시',rush:'돌파 5/7·6/7 급등이라 거름',thin:'돌파 6/7 거래 적어 거름'},WAY={now:'지금 이탈 기준',quick:'이탈 경고까지 보고 팖',slow:'15일 저가까지 버팀'};
const low=(b,j,n)=>{let v=Infinity;for(let k=Math.max(0,j-n);k<j;k++)v=Math.min(v,b[k].l);return v;};
const OUT={now:(b,j)=>b[j].c<low(b,j,10)||b[j].c<b[j].ma20&&b[j].c<b[j].o&&b[j].v>(b[j-1].vol20||0),quick:(b,j)=>T.slam(b,j)||OUT.now(b,j),slow:(b,j)=>b[j].c<low(b,j,15)};
// 마지막 봉에서 난 신호
function found(b,buy,rule){const i=b.length-1,z=b[i],p=b[i-1],out=[];if(i<200||!z.ready||z.dataBreak)return out;if(buy)out.push('buy');else if(z.c>z.upper&&p.c<=p.upper&&z.c>z.o){out.push('cross');out.push(...(globalThis.PartisanFlow||require('./flow.js')).tags(b,i,rule));}if(T.began(b,i))out.push(T.check(b,i)?.sure?'sure':'weak');return out;}
/* 한 건의 뒤. 갚은 뒤의 수익률(%)로 적음. 아직 안 끝났으면 null */
function settle(r,b){const i=b.findIndex(x=>x.t===r.day);if(i<0||!b[i+1])return r;const e=b[i+1].o||b[i].c;if(b.slice(i+1).some(x=>x.dataBreak))return {...r,bad:true};const pc=v=>+((v/e-1)*100-COST).toFixed(2),n={...r,buy:e,last:b.at(-1).t};if(b[i+T.HOLD])n.fake=T.broke(b,i)?1:0;
 for(const d of [5,10,20])if(b[i+d])n['d'+d]=pc(b[i+d].c);
 for(const [k,f] of Object.entries(OUT)){if(n[k]!=null)continue;for(let j=i+1;j<b.length;j++)if(f(b,j)){if(b[j+1]){n[k]=pc(b[j+1].o||b[j].c);n[k+'N']=j+1-i;}break;}}return n;}
/* 켈리 비중의 절반. 이긴 비율과 손익비를, 지난 일봉으로 잰 값(앞선 50건으로 침)에서 출발해 새 기록으로 고쳐 감(베이지안). 0 이하면 살 까닭이 없음 */
const PRIOR={buy:[.29,.98],sure:[.284,.89],weak:[.24,.66],cross:[.287,.95],firm:[.287,.95],rest:[.287,.95],rush:[.22,.95],thin:[.27,.95]},HELD=50;
function kelly(kind,v){const [p0,pf]=PRIOR[kind],b0=pf*(1-p0)/p0,up=v.filter(x=>x>0),dn=v.filter(x=>x<=0),w=mean(up.length?up:[0]),l=-mean(dn.length?dn:[0]),b=up.length&&dn.length&&l>0?(b0*HELD+w/l*v.length)/(HELD+v.length):b0,p=(p0*HELD+up.length)/(HELD+v.length);return {p,b,half:Math.max(0,(p-(1-p)/b)/2)};}
const done=r=>r.fake!=null&&r.now!=null&&r.quick!=null&&r.slow!=null&&r.d20!=null;
function add(rows,x){return rows.some(r=>r.code===x.code&&r.day===x.day&&r.kind===x.kind)?rows:[{id:x.code+x.day+x.kind,...x},...rows].slice(0,MAX);}
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
function sum(rows){return Object.entries(KIND).map(([k,name])=>{const L=rows.filter(r=>r.kind===k&&!r.bad),of=f=>{const v=L.map(r=>r[f]).filter(Number.isFinite);if(!v.length)return {n:0};const up=v.filter(x=>x>0),dn=v.filter(x=>x<=0);return {n:v.length,avg:mean(v),win:up.length/v.length*100,pf:dn.length&&dn.reduce((a,b)=>a+b,0)<0?up.reduce((a,b)=>a+b,0)/-dn.reduce((a,b)=>a+b,0):null};};return {kind:k,name,n:L.length,d5:of('d5'),d10:of('d10'),d20:of('d20'),now:of('now'),quick:of('quick'),slow:of('slow'),kelly:kelly(k,L.map(r=>r.now).filter(Number.isFinite)),enough:of('now').n>=FEW};});}
/* 신호 때 외국인·기관 5일 합이 산 쪽이었는지로 나눠 되밀린 비율을 견줌. 양쪽 다 20건이 되어야 말함 */
function byFlow(rows){return [1,-1].map(k=>{const v=rows.filter(r=>r.flow===k&&r.fake!=null&&!r.bad);return {side:k>0?'산 쪽':'판 쪽',n:v.length,fake:v.length?v.filter(r=>r.fake).length/v.length*100:null};});}
/* h: {flow(code,day) => Promise<합>, store, esc, money, open(code,day)} */
function create(h){let rows=[],dirty=0;const $=id=>document.getElementById(id);function load(){try{const d=JSON.parse(h.store.getItem(KEY)||'[]');rows=Array.isArray(d)?d.filter(r=>r&&/^[0-9A-Z]{6}$/.test(r.code)&&/^\d{8}$/.test(r.day)&&KIND[r.kind]):[];}catch(_){rows=[];}}load();
 const save=()=>{dirty=0;try{h.store.setItem(KEY,JSON.stringify(rows));}catch(_){}};
 // 전 종목 검색이 한 종목을 볼 때마다. b 는 끝난 날까지의 일봉
 function see(item,b,buy,rule){const z=b.at(-1);let hit=false;for(const k of found(b,buy,rule)){const next=add(rows,{code:item.code,name:item.name,day:z.t,kind:k,px:z.c,...(k==='sure'||k==='weak'?{n:T.check(b,b.length-1).n}:{})});if(next!==rows){rows=next;hit=true;ask(item.code,z.t);}}
  rows=rows.map(r=>{if(r.code!==item.code||done(r)||r.last===z.t||r.day===z.t)return r;hit=true;return settle(r,b);});if(hit&&++dirty>=1){clearTimeout(see.t);see.t=setTimeout(()=>{save();paint();},1500);}}
 // 새 신호가 난 종목만 하나씩 수급을 물어 함께 적음
 let line=Promise.resolve();function ask(code,day){if(!h.flow)return;line=line.then(()=>h.flow(code,day)).then(v=>{if(!Number.isFinite(v)||!v)return;rows=rows.map(r=>r.code===code&&r.day===day&&r.flow==null?{...r,flow:Math.sign(v)}:r);save();}).catch(()=>{}).then(()=>new Promise(r=>setTimeout(r,1500)));}
 const pc=v=>v==null||!Number.isFinite(v)?'—':`<b class="${v>0?'up':v<0?'down':''}">${v>0?'+':''}${v.toFixed(1)}%</b>`;
 function paint(){const el=$('shadowBody');if(!el||!el.offsetParent)return;const S=sum(rows);el.innerHTML=`<div class="table-scroll"><table class="review-table"><thead><tr><th>신호</th><th>적은 수</th><th>5일 뒤</th><th>10일 뒤</th><th>20일 뒤</th><th>${WAY.now}</th><th>${WAY.quick}</th><th>${WAY.slow}</th><th>켈리 비중</th></tr></thead><tbody>${S.map(s=>`<tr><td>${s.name}</td><td>${s.n}</td><td>${pc(s.d5.avg)}</td><td>${pc(s.d10.avg)}</td><td>${pc(s.d20.avg)}</td>${['now','quick','slow'].map(k=>`<td>${pc(s[k].avg)}<small>${s[k].n}번 끝남${s.enough&&s[k].win!=null?` · 이김 ${s[k].win.toFixed(0)}%`:''}</small></td>`).join('')}<td>${s.kelly.half>0?`<b>${(s.kelly.half*100).toFixed(1)}%</b>`:'0%'}<small>이길 확률 ${(s.kelly.p*100).toFixed(1)}%</small></td></tr>`).join('')}</tbody></table></div><p class="small-note">주문하지 않고 적기만 합니다. 다음 날 시가에 사고 비용을 뺀 결과입니다. ${FEW}번이 끝나기 전에는 우열을 말하지 않습니다. ${(F=>`신호 때 외국인·기관이 산 쪽 ${F[0].n}건, 판 쪽 ${F[1].n}건${F.every(x=>x.n>=FEW)?`. 열흘 안에 되밀린 비율 ${F[0].fake.toFixed(0)}% 대 ${F[1].fake.toFixed(0)}%`:'을 적었습니다'}. `)(byFlow(rows))}켈리 비중은 지난 일봉 성적에서 출발해 새 기록이 쌓일 때마다 고칩니다. 0%는 아직 이 신호만으로 살 까닭이 없다는 뜻입니다.</p><div class="shadow-list">${rows.slice(0,24).map(r=>`<button type="button" class="symbol-link" data-shadow="${h.esc(r.code)}" data-day="${r.day}"><b>${h.esc(r.name)}</b><small>${r.day.slice(4,6)}.${r.day.slice(6)} ${KIND[r.kind]}</small></button>`).join('')||'<span class="small-note">실시간 조건검색이 전 종목을 돌면서 신호를 적습니다.</span>'}</div>`;}
 $('shadowBody')?.addEventListener('click',e=>{const b=e.target.closest('[data-shadow]');if(b)h.open(b.dataset.shadow,b.dataset.day);});
 return {see,paint,load,rows:()=>rows,facts:()=>sum(rows).map(s=>({신호:s.name,켈리비중:+(s.kelly.half*100).toFixed(1),이길확률:+(s.kelly.p*100).toFixed(1),적은수:s.n,끝난수:s.now.n,...(s.enough?{지금기준평균:+s.now.avg.toFixed(2),경고기준평균:+s.quick.avg.toFixed(2),...(s.slow.n>=FEW?{'15일저가평균':+s.slow.avg.toFixed(2)}:{}),이긴비율:Math.round(s.now.win)}:{판단:'20번보다 적어 말하지 않음'})}))};}
return {KEY,KIND,WAY,FEW,OUT,found,settle,add,sum,byFlow,kelly,done,create};
});
