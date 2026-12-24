/* 영어 과외 문장. 시사·경제(news)는 송유나 주임, 일상 회화(daily)는 김도윤 대리. [영어, 뜻, 짚어 줄 말]. 모두 직접 지은 문장이며 실제 시세나 기사가 아님 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartisanEnglish=api;})(globalThis,function(){
'use strict';
const BANK={news:[
['Stocks closed higher after a volatile session.','주식은 출렁인 끝에 올라서 마감했습니다.','volatile은 값이 크게 오르내린다는 뜻입니다'],
['Investors are waiting for the inflation report.','투자자들은 물가 발표를 기다리고 있습니다.','inflation은 물가 상승입니다'],
['The company beat earnings expectations.','그 회사는 실적이 예상보다 좋았습니다.','beat expectations는 예상을 넘는다는 뜻입니다'],
['The central bank left interest rates unchanged.','중앙은행은 금리를 그대로 두었습니다.','leave unchanged는 바꾸지 않고 둔다는 뜻입니다'],
['Chip stocks led the rally.','반도체 주식이 상승을 이끌었습니다.','rally는 크게 오르는 흐름입니다'],
['The dollar strengthened against major currencies.','달러는 주요 통화보다 강해졌습니다.','strengthen은 값이 오른다는 뜻으로 씁니다'],
['Gold prices rose as investors looked for safety.','투자자들이 안전한 곳을 찾으면서 금값이 올랐습니다.','look for safety는 안전한 자산을 찾는다는 말입니다'],
['The shares fell sharply in early trading.','그 주식은 장 초반에 급하게 떨어졌습니다.','sharply는 급하게라는 뜻입니다'],
['The company raised its guidance for next quarter.','그 회사는 다음 분기 전망을 올려 잡았습니다.','guidance는 회사가 내놓는 실적 전망입니다'],
['Analysts warned that valuations look stretched.','분석가들은 값이 너무 비싸 보인다고 경고했습니다.','stretched는 무리하게 늘어났다는 말입니다'],
['Oil slipped on concerns about weak demand.','수요가 약할 것이라는 걱정에 유가가 조금 내렸습니다.','slip은 조금 내린다는 뜻입니다'],
['The index broke above its previous high.','지수가 앞선 고점을 넘었습니다.','break above는 뚫고 올라간다는 뜻입니다'],
['Trading volume was twice the average.','거래량이 평소의 두 배였습니다.','twice는 두 배입니다'],
['The stock has been moving sideways for months.','그 주식은 몇 달째 옆으로 움직이고 있습니다.','move sideways는 횡보한다는 말입니다'],
['The support level held for the third time.','지지선이 세 번째로 지켜졌습니다.','hold는 버틴다는 뜻으로 씁니다'],
['He decided to cut his losses early.','그는 일찍 손절하기로 했습니다.','cut losses는 손절한다는 말입니다'],
['The merger still needs approval from regulators.','그 합병은 아직 규제 당국의 승인이 필요합니다.','merger는 합병입니다'],
['The government announced new tariffs on imports.','정부는 수입품에 새 관세를 발표했습니다.','tariff는 관세입니다'],
['Supply chain problems delayed the launch.','공급망 문제로 출시가 늦어졌습니다.','launch는 제품을 내놓는 것입니다'],
['The company plans to buy back its own shares.','그 회사는 자사주를 사들일 계획입니다.','buy back shares는 자사주 매입입니다'],
['Unemployment stayed near a record low.','실업률은 가장 낮은 수준 가까이에 머물렀습니다.','record low는 역대 최저입니다'],
['The startup is preparing to go public.','그 신생 회사는 상장을 준비하고 있습니다.','go public은 상장한다는 말입니다'],
['Foreign investors were net buyers this week.','외국인은 이번 주에 순매수했습니다.','net buyer는 산 양이 더 많은 쪽입니다'],
['The market has already priced in the news.','시장은 그 소식을 이미 값에 반영했습니다.','price in은 값에 미리 반영한다는 뜻입니다'],
['Housing prices are cooling down.','집값이 식고 있습니다.','cool down은 열기가 식는다는 말입니다'],
['The firm reported a surprise loss.','그 회사는 뜻밖의 손실을 발표했습니다.','surprise는 예상하지 못한이라는 뜻입니다'],
['Bond yields climbed to a two-month high.','채권 금리가 두 달 만에 가장 높이 올랐습니다.','yield는 채권의 수익률입니다'],
['The deal is worth about three billion dollars.','그 거래는 약 30억 달러 규모입니다.','billion은 10억입니다'],
['Demand for electric cars is slowing.','전기차 수요가 느려지고 있습니다.','demand는 수요입니다'],
['We are watching how long the trend can last.','우리는 이 추세가 얼마나 이어질지 보고 있습니다.','last는 이어진다는 뜻도 있습니다']],
daily:[
['How was your day?','오늘 하루 어떠셨어요?','저녁에 가장 많이 쓰는 인사입니다'],
['I am running a little late.','조금 늦을 것 같아요.','run late는 늦고 있다는 말입니다'],
['Could you say that again, please?','다시 한번 말씀해 주시겠어요?','못 알아들었을 때 씁니다'],
['What do you recommend here?','여기서는 무엇을 추천하세요?','식당에서 바로 쓸 수 있습니다'],
['Let me think about it.','생각해 볼게요.','바로 답하기 어려울 때 씁니다'],
['It depends on the weather.','날씨에 따라 달라요.','depend on은 무엇에 달려 있다는 뜻입니다'],
['I have a meeting this afternoon.','오늘 오후에 회의가 있어요.','this afternoon은 오늘 오후입니다'],
['Do you mind if I sit here?','여기 앉아도 될까요?','괜찮으면 Not at all이라고 답합니다'],
['I will get back to you tomorrow.','내일 다시 연락드릴게요.','get back to는 나중에 답을 준다는 말입니다'],
['That sounds great to me.','저는 아주 좋아요.','제안에 찬성할 때 씁니다'],
['How long does it take to get there?','거기까지 얼마나 걸려요?','How long은 걸리는 시간을 묻습니다'],
['I am just looking around, thank you.','그냥 둘러보는 중이에요, 고마워요.','가게에서 점원에게 씁니다'],
['Can I get the bill, please?','계산서 주시겠어요?','미국에서는 check라고도 합니다'],
['I used to live near the sea.','예전에는 바다 근처에 살았어요.','used to는 지금은 아니라는 뜻이 들어 있습니다'],
['What are you doing this weekend?','이번 주말에 뭐 하세요?','약속을 잡을 때 먼저 묻는 말입니다'],
['I am not feeling well today.','오늘 몸이 좀 안 좋아요.','feel well은 몸 상태가 좋다는 뜻입니다'],
['Take your time.','천천히 하세요.','서두르지 말라는 다정한 말입니다'],
['I forgot to charge my phone.','휴대폰 충전하는 걸 잊었어요.','forget to는 할 일을 잊는 것입니다'],
['Would you like some coffee?','커피 드실래요?','Do you want보다 공손합니다'],
['It is on the tip of my tongue.','생각날 듯 말 듯 해요.','말이 혀끝에서 맴돈다는 표현입니다'],
['I am looking forward to seeing you.','만나 뵙기를 기다리고 있어요.','to 뒤에는 seeing처럼 ing를 씁니다'],
['Could you help me with this?','이것 좀 도와주시겠어요?','help with는 무엇을 돕는다는 말입니다'],
['I totally agree with you.','전적으로 동의해요.','totally를 빼면 담담한 말이 됩니다'],
['Is this seat taken?','이 자리 누가 있나요?','taken은 이미 차지했다는 뜻입니다'],
['Let us keep in touch.','계속 연락하고 지내요.','헤어질 때 씁니다'],
['I would rather stay home tonight.','오늘 밤은 집에 있는 게 낫겠어요.','would rather는 차라리 하고 싶다는 말입니다'],
['What time works for you?','몇 시가 괜찮으세요?','work for는 형편에 맞는다는 뜻입니다'],
['I made a reservation for two.','두 사람 자리로 예약했어요.','make a reservation은 예약한다는 말입니다'],
['I could not sleep well last night.','어젯밤에 잠을 잘 못 잤어요.','sleep well은 푹 잔다는 뜻입니다'],
['It was nice talking to you.','이야기 나눠서 즐거웠어요.','대화를 마칠 때 씁니다']]};
const SIZE=6,num=day=>Math.floor(Date.UTC(+day.slice(0,4),+day.slice(4,6)-1,+day.slice(6))/864e5);
// 그날 읽을 문장. 날마다 여섯 개씩 넘어가고 다섯 날마다 되풀이
const today=(kind,day)=>{const a=BANK[kind],i=num(day)*SIZE%a.length;return Array.from({length:SIZE},(_,k)=>a[(i+k)%a.length]);};
// 따라 말한 것 견주기. 낱말마다 맞았는지와 맞은 비율
const words=t=>String(t).toLowerCase().replace(/[’']/g,"'").match(/[a-z']+|\d+/g)||[];
function compare(want,said){const a=words(want),b=words(said),m=a.length,n=b.length,T=Array.from({length:m+1},()=>Array(n+1).fill(0));for(let i=m-1;i>=0;i--)for(let j=n-1;j>=0;j--)T[i][j]=a[i]===b[j]?T[i+1][j+1]+1:Math.max(T[i+1][j],T[i][j+1]);
 const ok=[];let i=0,j=0;while(i<m){if(j<n&&a[i]===b[j]){ok.push([a[i],true]);i++;j++;}else if(j<n&&T[i][j+1]>=T[i+1][j])j++;else{ok.push([a[i],false]);i++;}}return {words:ok,rate:m?Math.round(T[0][0]/m*100):0};}
// AI가 만든 줄: 영어 | 뜻 | 짚을 말
const parse=t=>String(t).split('\n').map(l=>l.replace(/^[\s•*\-\d.]+/,'').split('|').map(x=>x.trim())).filter(x=>x.length>=2&&/[A-Za-z]{2}/.test(x[0])&&!/[가-힣]/.test(x[0])&&/[가-힣]/.test(x[1])).slice(0,8).map(x=>[x[0].slice(0,200),x[1].slice(0,200),(x[2]||'').slice(0,120)]);
return {BANK,SIZE,today,compare,parse};
});
