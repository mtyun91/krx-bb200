(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanIndicators=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
// 두 차트(TradingView · 파르티잔 차트)가 같이 쓰는 봉 주기 묶기와 보조지표 계산·설정. 화면 표시용이며 전략 엔진 계산은 건드리지 않음.
const KEY='partisan.v2.chartind',OLD_KEY='partisan.v2.indicators',MAX=20;
const BASES=[30,15,10,5,3,1];   // 60분봉은 마감 전 30분이 남아 30분봉 두 개로 만듦
// ── 계산 ──
function sma(v,n){const out=new Array(v.length).fill(null);let sum=0,ok=0;
 for(let i=0;i<v.length;i++){if(v[i]!=null){sum+=v[i];ok++;}if(i>=n&&v[i-n]!=null){sum-=v[i-n];ok--;}if(i>=n-1&&ok===n)out[i]=sum/n;}return out;}
function ema(v,n){const k=2/(n+1),out=new Array(v.length).fill(null);let e=null,c=0;
 for(let i=0;i<v.length;i++){if(v[i]==null)continue;e=e==null?v[i]:v[i]*k+e*(1-k);if(++c>=n)out[i]=e;}return out;}
function std(v,n,m){return v.map((_,i)=>{if(m[i]==null)return null;let s=0;for(let j=i-n+1;j<=i;j++)s+=(v[j]-m[i])**2;return Math.sqrt(s/n);});}
function extreme(v,n,max){const q=[],out=new Array(v.length).fill(null);for(let i=0;i<v.length;i++){while(q.length&&(max?v[q.at(-1)]<=v[i]:v[q.at(-1)]>=v[i]))q.pop();q.push(i);if(q[0]<=i-n)q.shift();if(i>=n-1)out[i]=v[q[0]];}return out;}
function rsi(c,n){const out=c.map(()=>null);let g=0,l=0;for(let i=1;i<c.length;i++){const d=c[i]-c[i-1],u=Math.max(d,0),w=Math.max(-d,0);
 if(i<=n){g+=u/n;l+=w/n;}else{g=(g*(n-1)+u)/n;l=(l*(n-1)+w)/n;}if(i>=n)out[i]=l===0?100:100-100/(1+g/l);}return out;}
const zip=(a,b,f)=>a.map((x,i)=>x==null||b[i]==null?null:f(x,b[i]));
const get=(bars,k)=>bars.map(b=>b[k]);
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
// ── 지표 목록 ── p: [이름, 기본, 최소, 최대] · c: [색 이름, 기본색] · pane: price(가격 위) | volume | sub(아래 칸)
const DEFS={
 ma:{name:'이동평균',pane:'price',p:[['기간',20,1,600]],c:[['선','#e3b04b']],calc:(b,p,c)=>[{v:sma(get(b,'c'),p[0]),c:c[0]}]},
 ema:{name:'지수이동평균',pane:'price',p:[['기간',20,1,600]],c:[['선','#5ad1e6']],calc:(b,p,c)=>[{v:ema(get(b,'c'),p[0]),c:c[0]}]},
 mesh:{name:'그물망',pane:'price',p:[['시작',5,1,300],['끝',120,2,600],['간격',5,1,100]],c:[['짧은 선','#86efac'],['긴 선','#2f6b45']],
  calc:(b,p,c)=>{const n=[],v=get(b,'c');for(let k=Math.min(p[0],p[1]);k<=Math.max(p[0],p[1])&&n.length<60;k+=Math.max(1,p[2]))n.push(k);return n.map((k,i)=>({v:sma(v,k),c:mix(c[0],c[1],n.length>1?i/(n.length-1):0)}));}},
 bb:{name:'볼린저밴드',pane:'price',p:[['기간',200,2,600],['배수',2,.1,6]],c:[['상단','#c7686c'],['중심','#8a95a3'],['하단','#5d87bd']],
  calc:(b,p,c)=>{const v=get(b,'c'),m=sma(v,p[0]),s=std(v,p[0],m);return [{v:zip(m,s,(x,y)=>x+p[1]*y),c:c[0],dash:true},{v:m,c:c[1]},{v:zip(m,s,(x,y)=>x-p[1]*y),c:c[2],dash:true}];}},
 env:{name:'엔벨로프',pane:'price',p:[['기간',20,2,600],['폭 %',6,.1,50]],c:[['상단','#c7686c'],['하단','#5d87bd']],calc:(b,p,c)=>{const m=sma(get(b,'c'),p[0]);return [{v:m.map(x=>x==null?null:x*(1+p[1]/100)),c:c[0]},{v:m.map(x=>x==null?null:x*(1-p[1]/100)),c:c[1]}];}},
 ichi:{name:'일목균형표',pane:'price',p:[['전환',9,1,200],['기준',26,1,300],['선행',52,1,400]],c:[['전환선','#e3b04b'],['기준선','#c77dff'],['선행 1','#f08a8a'],['선행 2','#7aa7e8'],['후행','#8a95a3']],
  calc:(b,p,c)=>{const h=get(b,'h'),l=get(b,'l'),mid=n=>zip(extreme(h,n,true),extreme(l,n,false),(x,y)=>(x+y)/2),t=mid(p[0]),k=mid(p[1]),s2=mid(p[2]),s1=zip(t,k,(x,y)=>(x+y)/2),sh=(a,n)=>a.map((_,i)=>a[i-n]??null);
   return [{v:t,c:c[0]},{v:k,c:c[1]},{v:sh(s1,p[1]),c:c[2]},{v:sh(s2,p[1]),c:c[3]},{v:b.map((_,i)=>b[i+p[1]]?.c??null),c:c[4],dash:true,late:true}];}},
 vwap:{name:'거래량가중평균',pane:'price',p:[],c:[['선','#f08ad8']],calc:(b,p,c)=>{let day='',m=0,q=0;const minute=(b[0]?.t.length||0)>8;return [{v:b.map(x=>{const d=minute?x.t.slice(0,8):'';if(d!==day||!minute&&!q){day=d;if(minute){m=0;q=0;}}m+=(x.h+x.l+x.c)/3*x.v;q+=x.v;return q?m/q:null;}),c:c[0]}];}},
 volume:{name:'거래량',pane:'volume',p:[['평균',20,0,300]],c:[['평균선','#e3b04b']],calc:(b,p,c)=>[{v:get(b,'v'),bar:'dir'},...(p[0]>0?[{v:sma(get(b,'v'),p[0]),c:c[0]}]:[])]},
 rsi:{name:'RSI',pane:'sub',p:[['기간',14,2,200],['신호',9,0,100]],c:[['RSI','#b48cf2'],['신호','#e3b04b']],guide:[30,70],calc:(b,p,c)=>{const r=rsi(get(b,'c'),p[0]);return [{v:r,c:c[0]},...(p[1]>0?[{v:sma(r,p[1]),c:c[1]}]:[])];}},
 macd:{name:'MACD',pane:'sub',p:[['단기',12,1,200],['장기',26,2,400],['신호',9,1,100]],c:[['MACD','#3d8bfd'],['신호','#f0a83a']],guide:[0],calc:(b,p,c)=>{const v=get(b,'c'),m=zip(ema(v,p[0]),ema(v,p[1]),(x,y)=>x-y),s=ema(m,p[2]);return [{v:zip(m,s,(x,y)=>x-y),bar:'sign'},{v:m,c:c[0]},{v:s,c:c[1]}];}},
 stoch:{name:'스토캐스틱',pane:'sub',p:[['기간',14,1,200],['%K',3,1,50],['%D',3,1,50]],c:[['%K','#5ad1e6'],['%D','#f0a83a']],guide:[20,80],calc:(b,p,c)=>{const h=extreme(get(b,'h'),p[0],true),l=extreme(get(b,'l'),p[0],false),r=b.map((x,i)=>h[i]==null?null:h[i]>l[i]?(x.c-l[i])/(h[i]-l[i])*100:50),k=sma(r,p[1]);return [{v:k,c:c[0]},{v:sma(k,p[2]),c:c[1]}];}},
 cci:{name:'CCI',pane:'sub',p:[['기간',20,2,200]],c:[['CCI','#5ad1e6']],guide:[-100,100],calc:(b,p,c)=>{const t=b.map(x=>(x.h+x.l+x.c)/3),m=sma(t,p[0]);return [{v:t.map((x,i)=>{if(m[i]==null)return null;let d=0;for(let j=i-p[0]+1;j<=i;j++)d+=Math.abs(t[j]-m[i]);return d?(x-m[i])/(.015*d/p[0]):0;}),c:c[0]}];}},
 obv:{name:'OBV',pane:'sub',p:[['평균',20,0,300]],c:[['OBV','#9fd0a8'],['평균','#e3b04b']],calc:(b,p,c)=>{let o=0;const v=b.map((x,i)=>{const q=b[i-1];if(q)o+=x.c>q.c?x.v:x.c<q.c?-x.v:0;return o;});return [{v,c:c[0]},...(p[0]>0?[{v:sma(v,p[0]),c:c[1]}]:[])];}},
 atr:{name:'ATR',pane:'sub',p:[['기간',14,1,200]],c:[['ATR','#f0a83a']],calc:(b,p,c)=>[{v:sma(b.map((x,i)=>i?Math.max(x.h-x.l,Math.abs(x.h-b[i-1].c),Math.abs(x.l-b[i-1].c)):x.h-x.l),p[0]),c:c[0]}]},
 disp:{name:'이격도',pane:'sub',p:[['기간',20,2,400]],c:[['이격도','#c77dff']],guide:[100],calc:(b,p,c)=>{const v=get(b,'c');return [{v:zip(v,sma(v,p[0]),(x,y)=>x/y*100),c:c[0]}];}}
};
const STYLE={up:'#f04452',down:'#3d8bfd',grid:true,log:false,marks:true,power:true,core:true};
const hex=c=>/^#[0-9a-f]{6}$/i.test(c);
let seq=0;
function make(k,over={}){const d=DEFS[k];if(!d)return null;
 const p=d.p.map(([,def,lo,hi],i)=>{const v=Number(over.p?.[i]);return over.p?.[i]!=null&&Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):def;}).map((v,i)=>/폭|배수/.test(d.p[i][0])?v:Math.round(v));
 return {id:/^[\w-]{1,20}$/.test(over.id||'')?over.id:'i'+Date.now().toString(36)+(seq++).toString(36),k,p,c:d.c.map(([,def],i)=>hex(over.c?.[i])?over.c[i]:def),w:[1,2,3,4].includes(over.w)?over.w:1,on:over.on!==false};}
function defaults(old={}){return {v:2,style:{...STYLE},ind:[
 make('mesh',{id:'mesh'}),make('bb',{id:'bb200',on:old.bb!==false}),make('ma',{id:'ma5',p:[5],c:['#b48cf2'],on:old.ma!==false}),make('ma',{id:'ma20',p:[20],on:old.ma!==false}),
 make('volume',{id:'volume',on:old.volume!==false}),...(old.rsi?[make('rsi',{id:'rsi'})]:[]),...(old.macd?[make('macd',{id:'macd'})]:[])]};}
function clean(d){if(!d||d.v!==2||!Array.isArray(d.ind))return null;const seen=new Set();
 const style={...STYLE};for(const k of ['grid','log','marks','power','core'])if(typeof d.style?.[k]==='boolean')style[k]=d.style[k];for(const k of ['up','down'])if(hex(d.style?.[k]))style[k]=d.style[k];
 return {v:2,style,ind:d.ind.slice(0,MAX).map(x=>x&&make(x.k,x)).filter(x=>x&&!seen.has(x.id)&&seen.add(x.id))};}
function load(store){const read=k=>{try{return JSON.parse(store.getItem(k)||'null');}catch(_){return null;}};return clean(read(KEY))||defaults(read(OLD_KEY)||{});}
function save(store,cfg){try{store.setItem(KEY,JSON.stringify(cfg));}catch(_){}}
const label=x=>{const d=DEFS[x.k];return x.k==='mesh'?`그물망 ${x.p[0]}~${x.p[1]}(${x.p[2]})`:x.k==='ma'?`이평 ${x.p[0]}`:x.k==='ema'?`지수이평 ${x.p[0]}`:x.k==='volume'?'거래량':`${d.name}${x.p.length?' '+x.p.join('·'):''}`;};
const compute=(bars,x)=>DEFS[x.k].calc(bars,x.p,x.c).map(l=>({...l,w:x.w}));
// ── 봉 주기 ──
const isMinute=tf=>/^\d+$/.test(tf),TICKS=['T30','T60','T100','T300'],isTick=tf=>TICKS.includes(tf)||/^T\d+$/.test(tf)&&+tf.slice(1)%30===0&&+tf.slice(1)>0&&+tf.slice(1)<=900,tickBase=tf=>TICKS.includes(tf)?tf:'T30';
// 증권사가 주지 않는 틱봉은 30틱봉을 날마다 처음부터 묶어서 만듦
function groupTicks(bars,n){const k=n/30,out=[];let cur=null,m=0;for(const b of bars){if(!cur||m>=k||cur.t.slice(0,8)!==b.t.slice(0,8)){cur={t:b.t,o:b.o,h:b.h,l:b.l,c:b.c,v:b.v};out.push(cur);m=1;}else{cur.h=Math.max(cur.h,b.h);cur.l=Math.min(cur.l,b.l);cur.c=b.c;cur.v+=b.v;m++;}}return out;}
function parseTf(text){const t=String(text??'').trim().toUpperCase().replace(/\s|분|봉/g,'');if(['D','W','M'].includes(t))return t;const k=/^(?:T(\d+)|(\d+)틱)$/.exec(t);if(k){const x='T'+(k[1]||k[2]);return isTick(x)?x:null;}const n={'일':'D','주':'W','월':'M'}[t];if(n)return n;return /^\d{1,3}$/.test(t)&&+t>=1&&+t<=390?String(+t):null;}
const tfName=tf=>isTick(tf)?`${tf.slice(1)}틱`:isMinute(tf)?`${tf}분`:{D:'일봉',W:'주봉',M:'월봉'}[tf];
const baseOf=n=>BASES.find(b=>n%b===0);   // 증권사가 주는 분봉 중 N분을 정확히 만들 수 있는 가장 큰 것
const mins=t=>+t.slice(8,10)*60+(+t.slice(10,12));
const stamp=(day,m)=>day+String(Math.floor(m/60)).padStart(2,'0')+String(m%60).padStart(2,'0');
// 봉 시각을 구간 시작으로 맞춤 — 09:00 봉이 한 번도 없고 첫 봉이 09:00+주기면 끝 시각 표기로 봄
function toStart(bars,base){const first=new Map();for(const b of bars){const d=b.t.slice(0,8);if(!first.has(d))first.set(d,mins(b.t));}
 const v=[...first.values()].slice(1),end=v.length>0&&!v.includes(540)&&v.filter(m=>m===540+base).length>v.length/2;
 return end?shift(bars,base):bars;}
function shift(bars,base){return bars.map(b=>({...b,t:stamp(b.t.slice(0,8),mins(b.t)-base)}));}
function slot(t,n){const m=mins(t);return stamp(t.slice(0,8),m<540?540:540+Math.floor((m-540)/n)*n);}
function groupMinutes(bars,n){const out=[];let cur=null;for(const b of bars){const t=slot(b.t,n);if(!cur||cur.t!==t){cur={t,o:b.o,h:b.h,l:b.l,c:b.c,v:b.v};out.push(cur);}else{cur.h=Math.max(cur.h,b.h);cur.l=Math.min(cur.l,b.l);cur.c=b.c;cur.v+=b.v;}}return out;}
function groupDays(bars,unit){const out=[];let cur=null,key=null;for(const b of bars){const d=Date.UTC(+b.t.slice(0,4),+b.t.slice(4,6)-1,+b.t.slice(6,8)),k=unit==='M'?b.t.slice(0,6):String(Math.floor((d/864e5+3)/7));
 if(k!==key){cur={t:b.t,o:b.o,h:b.h,l:b.l,c:b.c,v:b.v};out.push(cur);key=k;}else{cur.h=Math.max(cur.h,b.h);cur.l=Math.min(cur.l,b.l);cur.c=b.c;cur.v+=b.v;}}return out;}
// 체결 한 건을 틱봉에 반영. x.n 은 마지막 봉에 든 체결 수(받은 직후에는 다 찬 것으로 봄. 30초마다 증권사 값으로 다시 맞춤)
function applyTick(x,size,t,price,qty){const last=x.bars.at(-1);if(last&&t<last.t)t=last.t;if(!last||(x.n??size)>=size){if(last&&t<=last.t)t=String(Number(last.t)+1);x.bars.push({t,o:price,h:price,l:price,c:price,v:qty||0});x.n=1;return;}last.c=price;last.h=Math.max(last.h,price);last.l=Math.min(last.l,price);last.v+=qty||0;x.n++;}
// 체결 한 건을 분봉에 반영 (day YYYYMMDD, m 자정부터 분)
function applyMinute(bars,base,day,m,price,qty){const t=stamp(day,540+Math.floor((Math.max(540,m)-540)/base)*base),last=bars.at(-1);
 if(last&&last.t===t){last.c=price;last.h=Math.max(last.h,price);last.l=Math.min(last.l,price);last.v+=qty||0;}
 else if(!last||last.t<t)bars.push({t,o:price,h:price,l:price,c:price,v:qty||0});}
return {KEY,OLD_KEY,MAX,BASES,DEFS,STYLE,sma,ema,rsi,make,defaults,clean,load,save,label,compute,isMinute,TICKS,isTick,tickBase,groupTicks,applyTick,parseTf,tfName,baseOf,toStart,shift,slot,groupMinutes,groupDays,applyMinute};
});
