/* 주제 회의 — 종목 하나가 아니라 자주 여쭤보는 주제로 바로 여는 회의. 주제마다 들어오는 직원과 물어볼 말이 정해져 있음.
   직원은 동시에 답하고 본부장이 묶음(AI 네다섯 번). 조회만 하며 주문과 무관. own: 보유 종목이 들어가므로 노션에 올리지 않고 보유·잔고 보내기를 켠 때만 엶 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanTopics=api;})(globalThis,function(){
'use strict';
const PICKS=4;
const LIST=[
 {id:'market',name:'시장 분석',tip:'지금 시장이 사기 좋은 때인지',who:['value','trend','past','risk'],q:'지금 국내 시장이 새로 사기 좋은 때인지, 조심할 때인지 말해 줘. 강한 업종과 약한 업종도 짚어 줘'},
 {id:'fresh',name:'새 종목',tip:'찾은 종목 가운데 무엇부터 볼지',fresh:true,who:['hunt','chart','flow','risk'],q:'새종목에 있는 종목마다 어떻게 보는지, 무엇부터 볼지 순서를 말해 줘'},
 {id:'own',name:'보유 점검',tip:'들고 갈 것과 정리할 것',own:true,who:['chart','flow','risk'],q:'보유종목마다 들고 갈지, 줄일지, 정리할지와 그 기준 가격을 말해 줘'},
 {id:'theme',name:'업종 · 테마',tip:'돈이 몰리는 곳과 지나간 곳',who:['trend','value','flow'],q:'지금 돈이 몰리는 업종과 테마, 이미 과열된 곳, 아직 덜 오른 곳을 말해 줘'},
 {id:'risk',name:'위험 점검',tip:'지금 가장 조심할 것',who:['risk','past','flow'],q:'지금 가장 조심할 것과 그 일이 생겼을 때 먼저 할 일을 말해 줘'},
 {id:'learn',name:'복기',tip:'요즘 왜 틀렸고 무엇을 고칠지',who:['audit','chart','risk'],q:'최근 결과에서 되풀이되는 잘못과 다음부터 고칠 것을 말해 줘'},
 {id:'pre',name:'장 전 회의',tip:'미국 증시와 오늘 준비',brief:'pre'},
 {id:'close',name:'장 마감 회의',tip:'오늘 결과와 내일 준비',brief:'close'},
 {id:'ask',name:'질문',tip:'',who:['chart','flow','risk']}];
const of=id=>LIST.find(t=>t.id===id)||null;
// 직원에게 하는 말. 본부장은 정해진 줄로 답해 화면이 색과 종목 칸으로 보여 줌
function say(t,who,q=''){q=q||t.q;return who==='lead'?`${q}\n앞선보고를 묶어 답해 줘. 첫 줄은 '판단: 긍정 | 한 문장 결론' 꼴로 긍정, 중립, 부정 가운데 하나를 고르고, 눈여겨볼 종목이 있으면 '주목: 종목 이름 | 재료 | 까닭' 줄을 셋까지 적어. 마지막에 대표가 정할 것을 두 줄 이내로 적어.`:`${q}\n첫 줄은 '판단: 긍정 | 한 문장 결론' 꼴로 긍정, 중립, 부정 가운데 하나를 고르고, 이어서 네 자료에 있는 근거만 세 줄 이내로 말해 줘.`;}
// 종목 이름만 적었는지. '회의', '어때' 같은 말은 빼고 봄
const only=(q,name)=>{const f=s=>String(s).toLowerCase().replace(/[\s?.!]/g,'');return f(q).replace(f(name),'').replace(/(종목)?(회의|어때|어떄|봐줘|분석|어떻게생각해|어떻게생각하냐)*(해줘|해)?$/,'').length<=1;};
return {PICKS,LIST,of,say,only};
});
