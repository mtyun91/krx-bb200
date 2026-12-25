/* 상시 근무 판정 대조 — 중계기(파이썬)의 조건검색·정밀 신호가 화면(JS)과 같은 답을 내는지. 외부 접속 없음 */
const assert=require('node:assert/strict'),{spawnSync}=require('node:child_process'),path=require('node:path');
const {fixtures}=require('./engine.test.cjs'),E=require('../app/engine.js'),G=require('../app/signals.js'),S=require('../app/screener.js'),R=require('../app/rule.js'),T=require('../app/staff.js');
let seed=7;const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;},gs=()=>(rnd()+rnd()+rnd()+rnd()-2)*1.2;
// 상승 시도 → 좁은 정리 → 돌파를 섞은 가짜 시세
function series(n){let c=20000+rnd()*40000;const rows=[],days=fixtures(n).map(x=>x.t);let left=0,drift=0,vol=.02,v=1e6;
 for(let i=0;i<n;i++){if(!left--){const k=rnd();left=10+Math.floor(rnd()*50);if(k<.45){drift=0;vol=.004+rnd()*.006;v=3e5;}else if(k<.7){drift=.004+rnd()*.01;vol=.018;v=2.5e6;}else if(k<.85){drift=-.006;vol=.018;v=8e5;}else{drift=0;vol=.025;v=1e6;}}
  const o=c*(1+gs()*vol*.3),z=Math.max(100,c*(1+drift+gs()*vol));rows.push({t:days[i],o:Math.round(o),h:Math.round(Math.max(o,z)*(1+rnd()*vol*.6))+1,l:Math.round(Math.min(o,z)*(1-rnd()*vol*.6))-1,c:Math.round(z),v:Math.round(v*(.4+rnd()*1.6))});c=z;}
 return rows;}
const all=[fixtures(730),...Array.from({length:60},()=>series(760))],mins=[0,10],pickRule=()=>{const r={};for(const [k,p] of [['value',.3],['drop',.3],['bottom',.15],['baseRange',.3],['width',.3],['mesh',.15],['align',.2],['peak',.3],['prior',.15],['vol',.4],['close',.2],['obv',.15],['half',.4],['hold',.4],['breadth',.2]])if(rnd()<p){const [,lo,hi]=R.FIELDS[k],u=rnd();r[k]=lo+(hi-lo)*(['drop','value','bottom','prior','vol','obv','close'].includes(k)?u*u*.3:.4+u*.6);}return {...r,buy:1+Math.floor(rnd()*3),stop:1+Math.floor(rnd()*2),ma:5+Math.floor(rnd()*60)};},sig=G.params({signal:{brkLook:30,stopAtr:2}});all[3][400].c=0;all[4]=[...all[4],{...all[4][300],v:1}];for(const i of [310,455,620]){all[5][i].h=Math.max(all[5][i].o,all[5][i].c)-1;all[6][i].l=Math.min(all[6][i].o,all[6][i].c)+1;}all[7][500].h=Math.round(Math.max(all[7][500].o,all[7][500].c)*.95);
const rules=all.map((_,k)=>k?pickRule():R.BASE);
const py=`import sys,json
sys.path.insert(0,${JSON.stringify(path.join(__dirname,'..'))})
import nh_bridge_core as B
d=json.load(sys.stdin);out=[]
for k,rows in enumerate(d["all"]):
    bars=B.eng_indicators(rows);r=[]
    for i in range(60,len(bars)):
        a=B.eng_analyze(bars,i,d["mins"][i%2],d["rules"][k]);r.append([a["phase"],a["signal"],a.get("recovery") or "",a.get("quality"),a.get("support"),a.get("resistance"),a.get("reasons"),[[s[1],[c[1] for c in s[2]],s[4],s[5]] for s in B.sig_check(bars,i,d["sig"],10)],(lambda q:q and [q["kind"],q["at"],q["stop"],q["vol"]])(a.get("buy")),B.rule_table(bars,i,d["rules"][k]) if i%9==0 or a["signal"] else None,(lambda z:z and [z['near'],z['met'],z['left'],z['px'],z['vol']])(B.rule_ready(bars,i,d["rules"][k])) if i%5==0 else 0,B.rule_careful(bars,i) if i>=120 and i%7==0 else 0])
    out.append(r)
print(json.dumps({"out":out,"uni":B.duty_universe(d["uni"]),"parse":[B.staff_parse(x) for x in d["parse"]],"score":[B.staff_score(x,"chart") for x in d["score"]],"off":sorted(B.KRX_OFF),"rest":[int(B.krx_rest(B.datetime.strptime(x,"%Y%m%d"))) for x in d["days"]],"last":[[B.duty_session(B.datetime.strptime(x+h,"%Y%m%d%H%M")) for h in ("0700","1000","1600")] for x in d["days"]]}))`;
const uni=[['005930','삼성전자','코스피'],['005935','삼성전자우','코스피'],['069500','KODEX 200','ETF'],['000001','가상스팩','코스닥'],['00088K','한화3우B','코스피'],['111110','우리바이오','코스닥'],['12345','짧음','코스피'],['100010','가상리츠금융','코스피'],['100020','가상성우','코스닥'],['100030','스팩테크','코스닥'],['100060','가상위탁리츠','코스피'],['100070','가상12호스팩','코스닥'],['100080','가상스팩3호','코스닥'],['100090','가상제14호기업인수목적','코스닥'],['10002K','가상4우(전환)','코스피'],['10003K','가상홀딩스3우C','코스피'],['100120','가상 ETN','코스피']];
// 휴장일 표와 지난 거래일도 화면과 중계기가 같아야 함
const D=require('../app/days.js'),days=[];for(let d='20261201';d<'20280115';d=D.shift(d,1))days.push(d);
const parse=['의견: 찬성 · 확신 3\n글','**의견: 반대** (확신: 5)\n둘째\n셋째','의견: 중립','찬성합니다','\n# 의견 : 찬성 · 확신 12\n글',''];
const mk=(i,st,ex)=>({id:''+i,code:'C'+(i%23),items:[{who:'chart',stance:st}],...(ex==null?{}:{grade:ex==='void'?{void:'x'}:{from:'2026010'+(i%3),ex}})});
const score=[Array.from({length:60},(_,i)=>mk(i,['찬성','반대','중립','찬성'][i%4],i%11?Math.sin(i)*5:i%2?'void':null)),[mk(1,'찬성',1)]];
const r=spawnSync(process.platform==='win32'?'python':'python3',['-c',py],{input:JSON.stringify({rules,all,mins,sig,uni,parse,score,days}),maxBuffer:1<<28,encoding:'utf8',env:{...process.env,BRIDGE_TOKEN:'test-only'}});assert.equal(r.status,0,r.stderr);const got=JSON.parse(r.stdout);
const C=require('../app/core.js');let pres=0,nears=0,whys=0,holds=0;let kinds={breakout:0,retest:0},tables=0,hits=0,rec=0,sigs=0,n=0;const close=(a,b,m)=>assert(a==null?b==null:Math.abs(a-b)<=Math.abs(a)*1e-9,`${m} ${a} ${b}`);
all.forEach((rows,k)=>{const bars=E.indicators(rows);assert.equal(got.out[k].length,bars.length-60);
 for(let i=60;i<bars.length;i++){const a=E.analyze(bars,i,{...E.DEFAULTS,minValue:mins[i%2],rule:rules[k]}),[phase,signal,recovery,quality,support,resistance,reasons,sg,buy,table,pre,careful]=got.out[k][i-60],m=`${k}:${i}`;n++;
  assert.equal(phase,a.phase,m);assert.equal(signal,a.signal,m);assert.equal(recovery,a.recovery?.reason||'',m);if(a.context){assert.equal(quality,a.context.quality,m);close(a.support,support,m);close(a.resistance,resistance,m);assert.deepEqual(reasons,a.reasons,m);}
  assert.equal(!!buy,!!a.buy,m);if(buy){kinds[buy[0]]++;assert.equal(buy[0],a.buy.kind,m);assert.equal(buy[1],a.buy.at,m);close(a.buy.stop,buy[2],m);close(a.buy.vol,buy[3],m);}
  if(i%5===0){const z=R.ready(bars,i,rules[k]);assert.equal(!!pre,!!z,m+' 준비');if(z){pres++;assert.equal(pre[0],z.near,m);assert.equal(pre[1],z.met,m);close(z.left,pre[2],m);close(z.px,pre[3],m);close(z.vol,pre[4],m);nears+=z.near;}}
  if(i>=120&&i%7===0){const w=C.careful(bars,i).why;assert.deepEqual(careful,w,m+' 보류');whys+=w.length>0;holds+=!w.length;}
  if(table){const c=R.check(bars,i,rules[k]);tables++;if(!c)assert.equal(table,'계산 불가',m);else{const L=c.conds.slice(1),row=x=>`${x.label} (${x.value})`;assert.equal(table.매수신호,c.signal?S.KIND[c.signal.kind]:'없음',m);assert.deepEqual(table.맞는조건,L.filter(x=>x.ok).map(row),m);assert.deepEqual(table.안맞는조건,L.filter(x=>x.ok===false).map(row),m);}}
  hits+=a.signal;rec+=!!a.recovery;const c=G.check(bars,i,{minValue:10,signal:sig});assert.equal(sg.length,c?3:0,m);
  if(c)c.items.forEach((s,j)=>{sigs+=s.hit;assert.equal(sg[j][0],s.hit,m+s.id);assert.deepEqual(sg[j][1],s.conds.map(x=>x.ok),m+s.id);if(s.entry!=null){close(s.stop,sg[j][2],m);close(s.target,sg[j][3],m);}});}});
assert(pres>1000&&nears>10&&whys>100&&holds>5,`${pres}/${nears}/${whys}/${holds}`);assert(kinds.breakout>30&&kinds.retest>10&&rec>5&&sigs>100,`신호가 충분히 나온 자료여야 함 ${JSON.stringify(kinds)}/${rec}/${sigs}`);
assert.deepEqual(got.uni.map(x=>x[0]),S.universe(uni.map(([code,name,market])=>({code,name,market}))).map(x=>x.code));
assert(got.uni.length===5&&got.uni.some(x=>x[1]==='가상성우'));
assert.deepEqual(got.off,[...D.OFF].sort());assert.deepEqual(got.rest,days.map(d=>+D.rest(d)));assert.deepEqual(got.last,days.map(d=>{const was=D.open(D.shift(d,-1),-1);return D.rest(d)?[was,was,was]:[was,null,d];}));
assert.deepEqual(got.parse,parse.map(x=>T.parse(x)));
const s=T.score(score[0],'chart');assert(s.n>=20);assert.deepEqual(got.score[0],{채점:s.n,'적중률%':Math.round(s.hit/s.n*100),'찬성평균차이%p':+s.yesAvg.toFixed(2),'반대평균차이%p':+s.noAvg.toFixed(2)});assert.equal(got.score[1],'표본 부족');
console.log(`DUTY PASS · 봉 ${n} · 매수 신호 ${hits}(지지 확인 ${kinds.retest}) · 조건표 ${tables} · 정밀 신호 ${sigs}`);
