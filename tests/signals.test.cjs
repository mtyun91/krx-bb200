// 정밀 신호 검사: 조건 수치, 미래 봉 미사용, 손절·갭·본전·이탈 청산, 성적표 분할
const assert=require('assert');const path=require('path');const root=path.resolve(__dirname,'..');
const E=require(root+'/app/engine.js');const S=require(root+'/app/signals.js');
function days(n){const out=[];let d=new Date('2024-01-02T00:00:00Z');while(out.length<n){if(![0,6].includes(d.getUTCDay()))out.push(d.toISOString().slice(0,10).replaceAll('-',''));d.setUTCDate(d.getUTCDate()+1);}return out;}
// 완만한 상승 + 박스권 뒤 거래량 돌파
function breakout(){const t=days(140),rows=[];let p=10000;
 for(let i=0;i<130;i++){p*=i<100?1.003:1;const wob=i>=100?Math.sin(i)*40:0;const c=Math.round(p+wob);rows.push({t:t[i],o:c-20,h:c+60,l:c-60,c,v:100000});}
 const last=rows[129].c,hi=Math.max(...rows.slice(110,130).map(r=>r.h));rows.push({t:t[130],o:last,h:hi+260,l:last-10,c:hi+240,v:300000});
 for(let i=131;i<140;i++){const c=rows[i-1].c+30;rows.push({t:t[i],o:c-10,h:c+50,l:c-40,c,v:120000});}
 return rows;}
let n=0;const test=(name,fn)=>{fn();n++;console.log('PASS',name);};
test('breakout rule fires with exact numbers',()=>{const bars=E.indicators(breakout());const c=S.check(bars,130,{minValue:0});const brk=c.items[0];
 assert.equal(brk.id,'BRK');assert(brk.hit,JSON.stringify(brk.conds));assert(brk.conds.every(x=>typeof x.value==='string'&&x.value.length));
 assert(Math.abs(brk.stop-(bars[130].c-S.P.stopAtr*bars[130].atr))<1e-6);assert(Math.abs(brk.target-(brk.entry+2*(brk.entry-brk.stop)))<1e-6);
 const before=S.check(bars,129,{minValue:0}).items[0];assert(!before.hit,'no breakout before the bar');});
test('liquidity condition uses settings.minValue',()=>{const bars=E.indicators(breakout());const c=S.check(bars,130,{minValue:1e9});assert(!c.items[0].hit);assert.equal(c.items[0].conds.at(-1).ok,false);});
test('no lookahead: future bars do not change a past check',()=>{const rows=breakout();const a=S.check(E.indicators(rows.slice(0,131)),130,{minValue:0}),b=S.check(E.indicators(rows),130,{minValue:0});
 assert.deepEqual(a.items.map(s=>[s.hit,s.met,s.stop]),b.items.map(s=>[s.hit,s.met,s.stop]));});
test('exit rule: close under 10-day low',()=>{const rows=breakout();const last=rows.at(-1),low=Math.min(...rows.slice(-10).map(r=>r.l));rows.push({t:'20240801',o:last.c,h:last.c,l:low-300,c:low-200,v:100000});
 const bars=E.indicators(rows),c=S.check(bars,bars.length-1,{minValue:0});assert(c.items[2].hit);assert(c.items[2].conds[0].ok);});
test('backtest: stop, gap-down fill, costs and credit interest',()=>{const rows=breakout();const entry=rows[130].c+5;rows[131]={...rows[131],o:entry,h:entry+20,l:entry-10,c:entry};
 const bars0=E.indicators(rows),stop=S.check(bars0,130,{minValue:0}).items[0].stop;rows[132]={...rows[132],o:Math.round(stop-100),h:Math.round(stop-50),l:Math.round(stop-150),c:Math.round(stop-120)};
 const bars=E.indicators(rows),r=S.tradesFor('X',bars,{minValue:0,feePct:0,taxPct:0,slipPct:0,creditRate:0});const t=r.trades.find(x=>x.rule==='BRK'&&x.t===rows[131].t);
 assert(t,'trade exists');assert.equal(t.exit,rows[132].o,'gap below stop fills at open');assert.equal(t.why,'손절');assert(t.R<-1,'gap loss beyond 1R');assert.equal(t.R,t.Rc);
 const r2=S.tradesFor('X',bars,{minValue:0,feePct:.01,taxPct:.2,slipPct:.05,creditRate:9}).trades.find(x=>x.rule==='BRK'&&x.t===rows[131].t);assert(r2.R<t.R&&r2.Rc<r2.R,'costs and interest reduce R');});
test('report splits periods and needs enough samples',()=>{const rep=S.report([{code:'X',bars:E.indicators(breakout())}],{minValue:0});assert.equal(rep.codes,1);assert(['표본 부족','검증 기간 표본 부족'].includes(rep.rules.BRK.verdict));assert(rep.limits.length>=4);});
test('scan marks first bar of a run only',()=>{const bars=E.indicators(breakout());const list=S.scan(bars,{minValue:0});for(let k=1;k<list.length;k++)if(list[k].id===list[k-1].id)assert(list[k].i-list[k-1].i>1);});
console.log(`SIGNALS PASS: ${n} tests`);
