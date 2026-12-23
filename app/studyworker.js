/* 전략 연구 계산. 모아 둔 일봉을 한 종목씩 읽어 기준마다 매매를 만듦. 화면과 떨어져 돎 */
importScripts('rule.js','engine.js','study.js');
const T=PartisanStudy,E=PartisanEngine;
self.onmessage=async e=>{const {mode,rules,kind,cuts,from,amount}=e.data;try{
 const d=await T.open(),get=k=>T.wrap(d.transaction('bars').objectStore('bars').get(k)),keys=(await T.wrap(d.transaction('bars').objectStore('bars').getAllKeys())).filter(k=>String(k).startsWith(mode+':')),step=(s,i)=>{if(i%50===0)self.postMessage({step:`${s} ${i.toLocaleString()} / ${keys.length.toLocaleString()}종목`});};
 let c=cuts,breadth=null;
 if(kind==='try'&&!c){const n=new Map();for(let i=0;i<keys.length;i++){step('기간 확인',i);for(const t of (await get(keys[i])).t)n.set(t,(n.get(t)||0)+1);}c=T.split([...n].filter(([,k])=>k>=keys.length*.2).map(([t])=>String(t)).sort());if(!c){self.postMessage({ok:true,out:{cuts:null}});return;}}
 if(rules.some(r=>r.breadth!=null)){const m=new Map();for(let i=0;i<keys.length;i++){step('시장 체력',i);const b=await get(keys[i]);let s=0;for(let k=0;k<b.t.length;k++){s+=b.c[k];if(k>=200)s-=b.c[k-200];if(k<199)continue;const x=m.get(b.t[k])||[0,0];x[0]++;if(b.c[k]>s/200)x[1]++;m.set(b.t[k],x);}}breadth=new Map([...m].filter(([,x])=>x[0]>=30).map(([t,x])=>[String(t),x[1]/x[0]*100]));}
 const trades=rules.map(()=>[]),by=rules.map(()=>({}));
 for(let i=0;i<keys.length;i++){step('계산',i);const bars=E.indicators(T.unpack(await get(keys[i]))),code=String(keys[i]).slice(mode.length+1);
  if(kind==='watch')rules.forEach((r,k)=>trades[k].push(...T.simulate(code,bars,[r],{from:String(+from[k]+1),breadth,amount})[0]));
  // 앞뒤 기간을 셀 때는 마지막 기간의 봉을 아예 보지 않음
  else{const span=kind==='last'?{from:c.last,breadth,amount}:{from:c.from,to:c.last,last:prev(bars,c.last),breadth,amount};T.simulate(code,bars,rules,span).forEach((L,k)=>trades[k].push(...L));T.control(code,bars,rules,span).forEach((m,k)=>T.gather(by[k],m));}}
 trades.forEach(L=>L.sort((a,b)=>a.sig<b.sig?-1:1));self.postMessage({ok:true,out:{cuts:c,codes:keys.length,trades,by}});
}catch(x){self.postMessage({ok:false,error:x.message});}};
const prev=(bars,t)=>{let p='0';for(const b of bars){if(b.t>=t)break;p=b.t;}return p;};
