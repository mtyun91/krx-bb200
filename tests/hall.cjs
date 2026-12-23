/* 사옥 아래 메뉴를 사람처럼 눌러 줌: 숨은 칸에 있는 것을 만지기 전에 그 칸의 메뉴를 먼저 누름 */
module.exports=(page,outside)=>{if(!outside)page.addInitScript(()=>sessionStorage.setItem('partisan.house.in','1')).catch(()=>{});   // 사옥 바깥 화면은 지나온 것으로
 const find=page.locator.bind(page),ACT=['click','fill','selectOption','check','uncheck','scrollIntoViewIfNeeded','waitFor'];
 const wrap=(l,css)=>new Proxy(l,{get(t,k){const v=t[k];if(['first','last','nth'].includes(k))return (...a)=>wrap(v.apply(t,a),css);if(ACT.includes(k))return async(...a)=>{const tab=a[0]?.state==='hidden'?'':await page.evaluate(s=>{try{const e=document.querySelector(s),b=e?.closest('[data-hall-box][hidden]');return b&&!document.querySelector('#staffPage').hidden?b.dataset.hallBox.split(' ')[0]:'';}catch(_){return '';}},css);if(tab)await find(`[data-hall=${tab}]`).click();return v.apply(t,a);};return typeof v==='function'?v.bind(t):v;}});
 page.locator=(css,...a)=>typeof css==='string'?wrap(find(css,...a),css):find(css,...a);return page;};
