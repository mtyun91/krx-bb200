// 직원 사이: 회의 기록에서 셈하고, 서먹해도 바닥이 있고, 사옥의 글에는 시세 전망이나 계좌 이야기가 없음
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),B=require('../app/bond.js'),{KEYS}=require('../app/sync.js'),P=require('../app/pay.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),right=(s,ex)=>s==='찬성'?ex>0:s==='반대'?ex<0:null;
assert(KEYS.includes(B.KEY));assert(read('nh_bridge_core.py').includes(`"${B.KEY}"`));
// 처음 사이
assert.equal(B.first('risk','trend'),B.first('trend','risk'));assert(B.first('chart','flow')<B.first('scout','trend'));assert.equal(B.first('sec','chief'),58,'같은 부서');
for(const k in B.FIRST)assert.equal(k,B.pair(...k.split('|')));
assert.deepEqual([20,41.9,42,58,74,90].map(B.name),['서먹한 사이','서먹한 사이','보통 사이','편한 사이','잘 맞는 사이','단짝']);
// 쌓일수록 천천히 오르고, 멀어져도 바닥이 있음
{let v=B.value('chart','flow',0),step=99;for(const p of [40,80,120,400]){const n=B.value('chart','flow',p);assert(n>v&&n<=100);if(p<=120){assert(n-v<step);step=n-v;}v=n;}assert(B.value('chart','flow',-900)>=22);assert(B.value('chart','flow',-900)<B.value('chart','flow',0));}
// 회의 기록: 같이 한 회의 1, 같이 맞히면 3 더, 맞서면 1 빼기. 하루 세 번까지. 발굴 자리는 문재혁
const M=(day,a,b,ex)=>({id:day+a,day,items:[{who:'scout',stance:a},{who:'risk',stance:b},{who:'lead',text:'결론'}],...(ex==null?{}:{grade:{ex}})}),T=(l,b=[])=>B.tally(l,b,right);
assert.deepEqual(T([M('20260105','찬성','찬성',2)])['hunt|risk'],{p:4,n:1,hit:1});assert.deepEqual(T([M('20260105','찬성','반대',2)])['hunt|risk'],{p:0,n:1,hit:0});assert.deepEqual(T([M('20260105','찬성','중립',2)])['hunt|risk'],{p:1,n:1,hit:0});
assert.deepEqual(T([M('20260105','반대','반대',2)])['hunt|risk'],{p:1,n:1,hit:0},'같이 틀리면 그대로');assert.equal(T(Array(9).fill(M('20260105','중립','중립')))['hunt|risk'].p,3,'하루 한도');assert.deepEqual(T([{...M('20260105','찬성','찬성',2),stopped:true}]),{},'멈춘 회의는 세지 않음');
assert.equal(T([],[{day:'20260105',own:[{who:'chart',text:'가'},{who:'flow',text:'나'},{who:'lead',error:'x'}]}])['chart|flow'].n,1);
// 저장한 것과 하루 이야기 한도, 가까워지면 알림
{const mem={};globalThis.localStorage={getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=v}};let day='20260105',list=[],ok=false,ups=[],maps=0;const b=B.create({ids:()=>['hunt','risk','lead','chief'],ready:()=>ok,records:()=>list,briefs:()=>[],right,now:()=>({day}),up:(...a)=>ups.push(a),changed:()=>maps++});
 assert.equal(b.tick(),null,'기록을 받기 전에는 셈하지 않음');ok=true;const m=b.tick();assert.equal(Object.keys(m).length,6);assert.equal(ups.length,0);assert.equal(maps,1);
 const v0=b.of('hunt','risk').v;for(let i=0;i<9;i++)b.talked('risk','hunt');const v1=b.of('hunt','risk').v;assert(v1>v0&&v1-v0<1.5);assert.equal(JSON.parse(mem[B.KEY]).p['hunt|risk'],1.5,'하루 한도');b.talked('boss','risk');assert.equal(Object.keys(JSON.parse(mem[B.KEY]).p).length,1);
 assert.equal(b.team('hunt'),0);list=[M(day,'찬성','찬성',2)];b.tick();assert.deepEqual(ups.map(u=>[u[0],u[1],u[2]]),[['hunt','risk',true]]);list=Array.from({length:40},(_,i)=>({...M('202601'+String(i%28+1).padStart(2,'0'),'찬성','찬성',2),id:i}));b.tick();assert(b.of('hunt','risk').v>74);assert.equal(b.team('hunt'),2);assert.equal(b.team('chief'),0);
 const l=b.list('hunt');assert.equal(l[0].id,'risk');assert(l.every((x,i)=>!i||l[i-1].v>=x.v));mem[B.KEY]='{"p":{"<b>|x":9,"a1|b2":-4,"hunt|risk":1e9},"d":"x"}';b.reload();assert(b.of('hunt','risk').v<=100);assert.deepEqual(B.clean(JSON.parse(mem[B.KEY])),{p:{'hunt|risk':200},d:'',t:{}});}
assert.equal(B.eager('a',[{a:'a',b:'b',v:40}]),0);assert.equal(B.eager('a',[{a:'a',b:'b',v:100},{a:'c',b:'a',v:100}]),1);
// 경험치: 일을 한 날에만 1~2 더
{const d=(did,team)=>{const m=P.clean(null,2);P.grow(m,{day:'20260105',did,team,kpi:'',year:2026,cap:12});return m.p;};assert.deepEqual([d(2,0),d(2,1),d(9,9),d(0,2)],[4,5,12,0]);}
// 사옥의 글
{const ids=['hunt','chart','past','value','flow','scout','trend','lead','trade','risk','audit','tester','sec'],W=vm.runInNewContext(read('app/hq/talks.js')+';({THINK,NEARBY,CHAT,TOBOSS,MEET})');
 for(const id of ids){for(const k of ['desk','brew','water','read','stretch','pet','rest','music','night','rain','snow','busy','called'])assert(W.THINK[id][k],id+' '+k);if(id!=='sec')assert(W.THINK[id].right&&W.THINK[id].wrong,id);assert(W.CHAT.some(c=>c.a===id&&c.b==='*'),id+' 먼저 꺼내는 이야기');assert(W.CHAT.some(c=>c.c==='c:'+id),id+' 이야깃거리');}
 for(const k in B.FIRST)if(k!=='lead|sec'){const [a,b]=k.split('|'),has=c=>W.CHAT.some(x=>x.c===c&&[x.a,x.b].sort().join('|')===k);assert(has('low')||has(''),k);assert(W.NEARBY[a+'>'+b]||W.NEARBY[b+'>'+a]||k==='scout|trade',k);}
 const all=[...Object.values(W.THINK).flatMap(o=>Object.values(o)).flatMap(s=>s.split('|')),...Object.values(W.NEARBY).flat(),...W.CHAT.flatMap(c=>c.L),...W.TOBOSS.map(t=>t[1])];assert(all.length>450);
 for(const s of all){assert(s&&[...s].length<=38,s);assert(!/계좌|예수금|보유|순자산|잔고|주문|매수|매도|사세요|파세요|손절|목표가|수익률|오를 것|내릴 것/.test(s),s);assert(!/[—–;]/.test(s),s);}
 for(const c of W.CHAT){assert(c.L.length>=3&&c.L.length<=5,c.L[0]);assert(/^(|low|high|rain|snow|fine|night|dawn|lunch|fri|close|cup|dog|c:\w+)$/.test(c.c),c.c);assert.equal(c.L.some(l=>l.includes('{c}')),c.c.startsWith('c:'),c.L[0]);assert(!/\{c\}(가|는|를|랑|야)/.test(c.L.join()),c.L[0]);}
 // 지나가다 마주쳤을 때: 말투 넷이 모두 있고, 가장 긴 값을 넣어도 한 줄에 들어가며, 자리는 passby.js 가 채우는 것만
 const src=read('app/hq/passby.js'),long={b:'한 본부장님',c:'한 본부장님',w:'지하 라운지',t:'영하 12도',d:'12',h:'오후 10'};let n=0;const walk=(o,k)=>{if(typeof o==='string'){const q=o.split('|');assert.equal(q.length,4,k+' 말투 넷');for(const s of q.flatMap(x=>x.split('/'))){n++;const t=s.replace(/\{(\w)\}/g,(_,x)=>{assert(long[x],k+' 자리 '+x);return long[x];});assert(t&&[...t].length<=38,k+' '+t);assert(!/계좌|예수금|보유|순자산|잔고|주문|매수|매도|사세요|파세요|손절|목표가|수익률|오를 것|내릴 것/.test(t),t);assert(!/[—–;]/.test(t),t);assert(!/\{c\}(가|는|를|랑|야)/.test(s),s);}}else for(const [x,v] of Object.entries(o))if(x!=='manner')walk(v,k+'.'+x);};walk(W.MEET,'MEET');assert(n>400);
 for(const m of Object.values(W.MEET.manner))assert(m>0&&m<4);for(const k of [...src.match(/BYE_=\{(.*?)\}/)[1].matchAll(/(\w+):'(\w+)'/g)])assert(W.MEET.to[k[1]]&&W.MEET.bye[k[2]],k[0]);for(const k of [...src.match(/WHY_=\{(.*?)\}/)[1].matchAll(/(\w+):'(\w+)'/g)])assert(W.MEET.to[k[2]],k[0]);for(const k of [...src.match(/function skyKind.*?\n.*?\n.*?\n/s)[0].matchAll(/return'(\w+)'/g)])assert(W.MEET.sky[k[1]],k[0]);for(const k of ['soon','white'])assert(W.MEET.sky[k]);
 for(const [k,v] of Object.entries(W.MEET.guess)){assert.equal(v.length,2,k);assert(W.MEET.to[k]||['chill','mild'].includes(k),k);}}
// 이어지는 장면: 적힌 일과 때를 scene.js 가 모두 알고, 가장 긴 값을 넣어도 한 줄에 들어가며, 실제 기록에서 온 값 말고는 종목이나 계좌를 말하지 않음
{const V=vm.createContext({});vm.runInContext(read('app/hq/tales.js')+';this.o={TALES,SELF,SIDES,SIDEA,ENDS,DISH}',V);const {TALES,SELF,SIDES,SIDEA,ENDS,DISH}=V.o,src=read('app/hq/scene.js'),who=['hunt','chart','past','value','flow','scout','trend','lead','trade','risk','audit','tester','sec'];
 for(const id of who){const p=SELF[id];assert(p.aim&&p.how&&p.bel&&p.yes&&p.off.length===2&&p.ask.length===3,id);}
 const acts=new Set([...src.slice(src.indexOf('const DO={')).matchAll(/\n  \*(\w+)\(/g)].map(m=>m[1])),next=new Set([...src.match(/const NEXT=\{(.*?)\};/)[1].matchAll(/(\w+):p=>/g)].map(m=>m[1])),when=new Set([...src.slice(src.indexOf('function timely')).split('\n/* 셋째')[0].matchAll(/case'(\w+)'/g)].map(m=>m[1]).concat(['rain','snow','fine','night','dawn','fri','close','low','high','dog'])),slots=new Set([...src.match(/F=\{(.*?)\};\n/s)[1].matchAll(/(?:^|,)(\w+):\(\)=>/g)].map(m=>m[1]));
 assert(acts.size>12&&next.size>6&&slots.size>25,[acts.size,next.size,slots.size].join());
 const L=o=>[...Object.values(o)].flat().reduce((a,b)=>String(b).length>a.length?String(b):a,''),of=f=>L(Object.values(SELF).map(p=>f(p)||'')),long={a:'한 본부장님',b:'비서실 대리님',c:'한 본부장님',m:'삼성바이오로직스',ln:'삼성바이오로직스',todo:'조건에 가까운 종목 3개 다시 확인',ask:'결재하실 게 12건',cw:'점심 드시러 나가셨어요.',q:'코스닥 +1.6',temp:'영하 12도',bs:L(SIDES),as:L(SIDEA),end:L(ENDS),aim:of(p=>p.aim),aima:of(p=>p.aim),how:of(p=>p.how),bel:of(p=>p.bel),bela:of(p=>p.bel),off:of(p=>p.off[0]),offa:of(p=>p.off[0]),offd:of(p=>p.off[1]),yes:of(p=>p.yes),q1:of(p=>p.ask[0]),q2:of(p=>p.ask[1]),q3:of(p=>p.ask[2]),dish:L(DISH)};
 const S=TALES.trim().split(/\n\s*\n/),ids=S.map(s=>s.slice(1,s.indexOf('|')));assert(S.length>=55);assert.equal(new Set(ids).size,ids.length);
 for(const s of S){const [h,...q]=s.split('\n'),[id,w,a,b,c]=h.slice(1).split('|');for(const k of w?w.split('&'):[])assert(k.startsWith('after:')?ids.includes(k.slice(6)):when.has(k),id+' 때 '+k);for(const r of [a,b,c])assert(r===undefined||r==='*'||r==='boss'||who.includes(r),id+' 사람 '+r);
  let n=0;for(const l of q){if(l[0]==='@'){const [k,...x]=l.slice(1).split(' ');if(k==='do')assert(next.has(x[1])&&'abc'.includes(x[0]),id+' '+l);else assert(acts.has(k),id+' '+l);continue;}
   assert(/^[abc] /.test(l),id+' '+l);if(l[0]==='c')assert(c,id);n++;const t=l.slice(2).replace(/\{([a-z0-9]+)(은|이|을)?\}/g,(_,k,j)=>{assert(slots.has(k)&&long[k],id+' 자리 '+k);return long[k]+(j||'');});assert([...t].length<=38,id+' '+t);
   assert(!/계좌|예수금|보유|순자산|잔고|주문|매수|매도|사세요|파세요|손절|목표가(?! 뭐)|수익률|오를 것|내릴 것/.test(t),id+' '+t);assert(!/[—–;]/.test(t),id+' '+t);assert(!/\{(a|b|c|m|ln|todo)\}(가|는|를|랑|야)/.test(l),id+' '+l);}assert(n>=5&&n<=10,id+' '+n);
  if(/\{(m|bs|as|end)(은|이|을)?\}/.test(s))assert(/met|split|right|wrong|pre/.test(w),id+' 회의 기록이 있을 때만');}
 for(const o of Object.values(SELF).flatMap(p=>[p.aim,p.how,p.bel,p.yes,...p.off,...p.ask]))assert(!/계좌|예수금|보유|순자산|잔고|주문|매수|매도|수익률/.test(o)&&[...o].length<=38,o);
 // 남은 할 일은 계좌와 주문에 닿지 않는 것만, 종목 이름 없이
 const job=vm.runInNewContext(read('app/depts.js').match(/const jobOf=(l=>\{.*?return '';\});/)[1]);assert.equal(job(['장 전 회의에서 보고','미체결 3건 지켜보기','조건에 가까운 종목 3개 다시 확인']),'조건에 가까운 종목 3개 다시 확인');assert.equal(job(['위험이 겹친 종목 확인: 가온전자(급등)']),'위험이 겹친 종목 확인');assert.equal(job(['실계좌 조회 기다림','새 주문이 들어오면 체결 확인','대표 답 기다림']),'');assert.equal(job(['회의 2건 채점. 5거래일 뒤 종가로 계산']),'회의 2건 채점');}
console.log('bond: 사이·경험치·사옥의 글 통과');
