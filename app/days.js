/* 한국거래소가 쉬는 날. 평일 휴장일은 연말마다 다음 해를 더하고, 임시공휴일은 정해지면 더함.
   nh_bridge_core.py KRX_OFF 와 같은 표 (tests/duty.test.cjs 가 대조). 주문은 이 표로 막지 않음. 쉬는 날의 주문은 증권사가 거절함 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanDays=api;})(globalThis,function(){
'use strict';
const OFF=new Set('20261225 20261231 20270101 20270208 20270209 20270301 20270503 20270505 20270513 20270719 20270816 20270914 20270915 20270916 20271004 20271011 20271227 20271231'.split(' '));
const at=day=>new Date(`${day.slice(0,4)}-${day.slice(4,6)}-${day.slice(6,8)}T00:00:00Z`),text=d=>d.toISOString().slice(0,10).replaceAll('-','');
const rest=day=>OFF.has(day)||[0,6].includes(at(day).getUTCDay());
const shift=(day,n)=>{const d=at(day);d.setUTCDate(d.getUTCDate()+n);return text(d);};
// day가 거래일이면 그날, 쉬는 날이면 way 쪽(1 뒤, -1 앞)으로 가장 가까운 거래일
const open=(day,way=1)=>{while(rest(day))day=shift(day,way);return day;};
// 바로 앞 거래일에서 며칠이 지났는가. 보통 1, 월요일 3, 금요일이 휴장이면 월요일은 4
const since=day=>Math.round((at(day)-at(open(shift(day,-1),-1)))/864e5);
return {OFF,rest,shift,open,since};
});
