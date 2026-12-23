// 레벨과 연봉, 시장 날씨, 프로필 동작의 계산
const assert=require('node:assert/strict'),P=require('../app/pay.js'),M=require('../app/market.js'),G=require('../app/stage.js');
assert.deepEqual([P.rankOf('퀀트분석부 차장 · 차트'),P.rankOf('운용본부장'),P.rankOf('투자전략부장'),P.rankOf('IT부 주임')],[4,6,5,1]);
assert.deepEqual([1,3,5,7,9,11,13].map(l=>P.salary(l)),P.RANKS.map(r=>r[1]));for(let l=2;l<14;l++)assert(P.salary(l)>P.salary(l-1),'레벨이 오르면 연봉도 오름');
assert.equal(P.salary(1,2027),5140,'2026년 물가 2.7%');assert.equal(P.salary(1,2028),5260);assert.equal(P.salary(1,2040),P.salary(1,2028),'모르는 해의 물가는 지어내지 않음');
assert.equal(P.money(10400),'1억 400만원');assert.equal(P.money(5000),'5,000만원');
{const m=P.clean(null,2),d=(day,did,kpi='')=>P.grow(m,{day,did,kpi,year:2026,cap:12});assert.equal(m.lv,5);d('20260102',2);d('20260102',2);assert.equal(m.p,4,'같은 일을 두 번 세지 않음');d('20260102',99);assert.equal(m.p,10,'하루 한도');
 assert(d('20260103',0,'달성').some(x=>x.includes('성과급')));assert.equal(m.p,110);assert.deepEqual(d('20260104',0,'달성'),[],'한 달에 한 번');d('20260201',0,'달성');assert.equal(m.bonus.length,1,'성과급은 분기에 한 번');
 m.p=299;assert(d('20260202',1)[0].startsWith('레벨 6'));assert.equal(m.gift,1);m.p=300;d('20260203',0);assert.equal(m.lv,6,'직급이 바뀌는 레벨은 결재가 있어야 함');assert(P.ready(m,12));assert(P.promote(m,12));assert.equal(m.lv,7);assert(!P.promote(m,12));m.lv=12;m.p=300;assert(!P.ready(m,12));}
assert.deepEqual(P.clean({lv:99,p:-3,stocks:['<b>','111111'],slots:9},0),{...P.clean(null,0),lv:14,stocks:['111111'],slots:3});
// 시장 날씨
{const t=M.tiles([{cap:3},{cap:2},{cap:1},{cap:1}],100,50),a=t.reduce((s,x)=>s+(x.w*x.h),0);assert.equal(t.length,4);assert(Math.abs(a-5000)<1);}
assert(M.scene('rain').includes('sky-rain')&&M.scene('sun').includes('sky-sun')&&M.scene('storm').includes('sky-bolt'));
// 책상에서 일하고 걸어감: 한 번에 멀리 뛰지 않음
assert.equal(typeof G.next,'function');
console.log('pay: 레벨·연봉·시장 날씨 통과');
