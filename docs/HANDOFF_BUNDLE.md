# 파르티잔 개발 안내 — 2세대 대응 워크스페이스

## 1. 현재 구조

사용자가 2026-11-05에 전체 UI·전략 재작성과 불필요 기능 정리를 요청했다. 현재 기본 화면은 `partisan_investment.html`이다. 이후 전체 시장 조건검색과 애플 스타일 HTS, 기존 증권사 주문 기능의 새 화면 연결 요청을 반영했다. 예전 단일 파일은 `partisan_legacy.html`에 그대로 보존했다. 이전 안내와 성과 표는 `docs/LEGACY_GUIDE.md`, `docs/STRATEGY.md`의 과거 기록이다. **그 성과를 새 엔진 성과로 인용하지 않는다.**

- `partisan_investment.html`: 새 화면 뼈대, 외부 의존성 없는 클래식 스크립트 로딩.
- `app/rule.js`: 대표 매매 기준. 매수 신호를 판정하는 유일한 곳(규칙 65). 브라우저·작업자·Node 공용.
- `app/engine.js`: 순수 함수 기반 지표·흐름 단계·지지와 저항·보유 관리·위험 수량·백테스트. 매수 신호는 `rule.js`를 부른다. 브라우저/Node 공용.
- `app/chart.js`: 분석 차트(Canvas). 인과적인 구간 설명, 봉 선택, 드래그 구간 기록.
- `app/tvchart.js` + `app/vendor/lightweight-charts.standalone.production.js`: 기본 차트. TradingView Lightweight Charts(Apache-2.0, 라이선스 파일 동봉)에 우리 시세·신호를 그림. 차트 위 "TradingView에서 열기"는 tradingview.com의 KRX 종목을 엶.
- `tradingview/파르티잔_BB200.pine`: 엔진 진입 규칙의 Pine Script 판(쌍바닥 생략). 엔진 규칙을 바꾸면 이 파일도 맞춘다. 안내는 `tradingview/안내.md`.
- `app/indicators.js`: 두 차트가 같이 쓰는 봉 주기 묶기(N분·주·월)와 보조지표(이평·지수이평·그물망·볼린저·엔벨로프·일목·VWAP·거래량·RSI·MACD·스토캐스틱·CCI·OBV·ATR·이격도) 계산·설정(`partisan.v2.chartind`). 화면 표시용이며 매수 판단은 rule.js, 흐름과 보유 대응은 engine.js 만 쓴다.
- `app/voice.js`: 음성 대화(듣기 → 묻기 → 읽기 → 다시 듣기, 끊고 말하기).
- `app/realtime.js`: `/rt/stream` 수신과 `/rt/subscribe` 구독(기기별 목록은 중계기가 합침, 최대 30종목). 반영은 app.js `liveTick`·`liveFlush`, 체결이 없을 때 3초 조회는 `livePoll`.
- `app/app.js`: 시세 조회, 전체 시장 검색 제어, 실계좌 잔고 연동(관심 종목·차트 선·전략 안건), 안건→주문창, IndexedDB, UI 이벤트.
- `app/screener.js`: 엄격한 진입 신호 후보 추출, 시장·이름·유형 필터와 정렬.
- `app/livescan.js`: 차트 왼쪽 관심 종목 아래의 실시간 조건검색. 판정은 `screener.js`와 같다.
- `app/sync.js`: 설정 자동 저장(중계기 PC 파일과 맞춤). `app/texts.js`: 화면 글자 편집.
- `app/briefing.js`: 장 전·장 마감 전체 회의(부서별 자료 나누기, 계산값).
- `app/patrol.js`: 직원 보고(위험·회사 자금·차트 신호·뉴스·다음 거래일 가격).
- `app/evidence.js`: 회의 근거 그림과 선택지.
- `app/stafftalk.js`: 직원에게 한 말 읽기(누구에게·어느 종목·무슨 일).
- `app/staff.js`: 직원 5명과 비서의 종목 회의와 의견 기록. AI 지시문은 중계기 `ASK_PURPOSE`의 `staff_*`.
- `app/terminal.js`: 기존 중계기를 통한 계좌·주문 조회, 매번 확인하는 지정가 주문/취소, 주문 허용/정지. 실계좌 자동 주문은 아직 연결하지 않았다.
- `app/desk.js`: 종목 상태(시장경보·VI)·수급·체결 목록, 당일 실현손익·기간 체결 내역, 체결 알림(주문별 누적 체결 비교), 가격 알림. 조회와 알림만 하며 주문 경로가 없다.
- `app/cases.js`: 보존된 여섯 참고 설명. 현재 UI에서 로드하지 않는다. 기본 관심종목은 비어 있다.
- `app/worker.js`: 백테스트 전용 Worker.
- `app/style.css`: 반응형 화면. 빌드·CDN 없음.
- `nh_bridge.py`, `nh_bridge_core.py`: 중계기(시세·주문·실시간 스트림·AI 질문).

## 2. 실행·검증

기존 실행 파일로 실행하고 `partisan_investment.html`을 연다. Node는 앱 실행에 필요 없다. 시세와 조건검색은 `/health`, `/krx/master`, `/krx/daily`, `/krx/chart`를 호출한다. 주문 · 잔고 화면은 기존 `/trade/status`, `/trade/balance`, `/trade/orders`, `/trade/arm`, `/trade/order`, `/trade/cancel`을 연결한다. `/state/put`은 호출하지 않는다. 전략 감시가 실주문을 보내지는 않는다.

- 새 엔진: `node tests/engine.test.cjs`
- 이전 엔진 보존 확인: `node tools/test_strategy.cjs`
- UI: `npm install` → `npx playwright install chromium` → `npm run test:ui`
- 가상 중계기 결재 흐름: `npm run test:trading`
- 브라우저 테스트는 모든 중계기 응답을 가로채 가짜 응답으로 시험한다. 실제 중계기·계좌를 시험에 쓰지 않는다.
- 테스트 스크린샷은 `work/test-output/`에 저장한다. `PLAYWRIGHT_MODULE`, `PLAYWRIGHT_BROWSERS_PATH` 환경변수로 기존 설치를 사용할 수 있다.
- 실시간·봉 주기·지표·Claude 대화: `npm run test:live`
- 체결 알림·종목 정보·손익·가격 알림: `npm run test:desk`, 중계기 조회·통보: `npm run test:bridge`, 업데이트 버튼: `npm run test:update`
- 조건검색: `npm run test:screener`
- HTS 통합: `npm run test:hts` (모든 증권사 응답을 가로채며 실제 요청 없음)
- 사옥·AI 비용·유튜브 동향: `node tests/hq.test.cjs`
- 매매 채점·놓친 매매·팀 KPI: `node tests/kpi.test.cjs`
- 그림 사옥·빛·직원 성격: `node tests/art.test.cjs` (그림 파일이 없으면 계산만 확인)
- 함수 지도: `python tools/make_handoff.py`

## 3. 전략·기록의 의미

5일선 이탈은 점검 시작 신호다. 가격 지지, 고저점 진행, 매도 거래량, 누적 흐름, 분봉 회복 실패를 함께 본다. 작은 봉의 조정/쌍바닥/1~3일 회복은 재진입 후보가 될 수 있지만 기존 지지 구조 붕괴를 무시하지 않는다.

사용자가 보낸 차트의 드래그 날짜는 대략적이다. 종목명·날짜로 신호를 하드코딩하거나 구간 끝의 수익으로 진입 정답을 만들지 않는다. 구간 기록은 진입·보유·대기·회피·청산·참고를 분리한다. 유사 사례는 설명·결재 근거에 반영하지만 학습했다고 승률을 꾸미거나 자동으로 규칙을 바꾸지 않는다.

## 4. 지켜야 할 규칙

1. 증권 앱키·시크릿·계좌번호는 사용자가 기존 실행기에만 입력한다. AI가 읽거나 기록하지 않는다. 사용자가 저장을 고르면 실행기가 OS 암호화(윈도우 DPAPI → 사용자 폴더 `.partisan_keys`, 맥 키체인)로만 저장한다(2026-12-21 사용자 결정). 저장소 안·로그·화면에 값을 남기지 않는다.
2. AI가 실제 주문을 넣지 않는다. 새 주문 화면은 사용자가 직접 사용할 기능이며 개발 검증은 가상 응답만 사용한다. 실주문은 `app/terminal.js`의 확인·지연·최신 시세·한도·비상정지 흐름을 유지한다. 응답 미확인은 자동 재전송하지 않고 재접속 후에도 잠금을 유지한다. 자동 매매는 최종 목표이며 기능 자리(전략 · 보유 화면의 스위치)는 두되 꺼진 상태로 개발한다. 사용자가 켜라고 하기 전에는 자동 주문 경로를 연결하지 않는다(2026-12-21 사용자 결정).
3. 모의투자는 없앴다(2026-12-21 사용자 결정). 모의 장부·모의 체결·나무증권 모의투자 서버를 다시 넣지 않는다. 전략 안건은 실계좌 주문창으로 넘기기만 하고, 주문은 주문창의 읽음 확인·이유·1.5초 지연·최신 시세 재검사를 거친다. 자동 관찰은 자동 주문이 아니다. 예전 모의 기록(localStorage)은 지우지 않고 쓰지 않는다.
4. 중계기 토큰은 사용자가 "이 기기에서 기억"을 켠 경우에만 그 브라우저 localStorage `partisan.v2.bridge`에 두고, 끄면 지운다(2026-12-21 사용자 결정). 내보내기·로그·git에 토큰이나 키를 넣지 않는다.
5. 기존 `krx_state.json`, 기존 localStorage 계좌·설정, 기존 서버 동기화는 건드리지 않는다. 새 저장소 `partisan.v2.real` / `partisan.v2.demo`를 분리한다. 일봉 캐시 `krx-bars`는 재사용한다.
6. 켜져 있는 사용자 중계기(8766)를 끄거나 재시작하지 않는다. 시험은 가상 응답 또는 별도 데모 포트로만 한다.
7. 새 엔진은 인과적으로 계산한다. 확인에 필요한 오른쪽 봉이 아직 없으면 저점을 확정하지 않는다. 분봉 결과를 일봉 백테스트로 검증했다고 하지 않는다.
8. GitHub 저장소는 비공개 유지. 작성자 이메일은 GitHub noreply. 작업을 마치면 검증 후 한국어 커밋·`git push`(main). 사용자 결정(2026-12-21): 모든 작업은 GitHub(main)와 윈도우 PC 내 문서 폴더에 함께 반영한다. 그 폴더에 직접 접근할 수 있으면 거기서도 받고, 없으면 중계기의 5분 자동 받기와 `윈도우_GitHub_연결.bat`로 맞추도록 안내한다.
9. 화면 버전과 업데이트 시각(한국 시각)은 pre-commit 훅이 `partisan_investment.html`과 `version.json`에 함께 적는다. 손으로 올리지 않는다. 화면은 1분마다 `version.json`을 확인해 버전이 바뀌면 스스로 새로고침한다(주문 확인 중·입력 중이면 미룸). 중계기는 켤 때 main을 받고, 켜져 있는 동안에는 화면의 `업데이트` 버튼(`/update/apply`, `tools/updater.py`)으로만 받는다. 매매 중에 중계기가 저절로 다시 켜지지 않게 하기 위해서다.
10. 사용자가 실제 운용 판단을 이해할 수 있도록 한국어로 근거·반대 근거·무효화 가격을 함께 보여준다. 수익이나 특정 패턴의 성공을 보장하지 않는다.
11. 화면·버튼·안내 문구는 HTS처럼 기능을 그대로 말한다. 광고 문구·슬로건("다음 기회를 찾는 곳.", "가격보다 먼저, 흐름을 보세요."), "A보다, B" 식 대비 문구, 장식용 영어 라벨(MARKET SCREENER 등), 사용자에게 묻는 척하는 제목("지금 어떤 상황인가요?")을 쓰지 않는다. 제목은 메뉴 이름이나 내용 이름("조건검색", "현재 판단"), 빈 화면은 상태와 할 일("불러온 시세가 없습니다.")로 쓴다. 문서·커밋 메시지·답변도 같은 기준이다.

12. 방향(2026-12-21 사용자 결정): 차트 기능은 TradingView(Lightweight Charts)를 따른다. 조건검색은 이 프로그램 안에서 계속 개발하고 차트와 연동한다. 나무증권 실계좌 잔고(보유 종목·평균가·미체결)를 관심 종목·차트·전략 화면에 연동하고, 실계좌 연결은 `윈도우_실계좌_연결.bat`(실행기 `--link-account`)로 한다. 이체·출금 API는 나무 PLUG 명세(261218)에 없다. 넣지 않는다.
13. 신용거래(2026-12-21 사용자 요청): 사용자는 주로 신용으로 거래한다. 주문창은 HTS처럼 호가(10단계) · 매수/매도/정정·취소 탭 · 현금/신용 구분 · 상환할 대출 건 · 지정가/시장가 · 가능 수량을 둔다. 신용 매수는 `creditBuy`(cfd_lon_cd `AA`), 신용 상환 매도는 `creditSell`(+대출일 `lon_dt`), 정정은 `modify`. 잔고는 대출 건별(대출일·만기·대출금), 계좌는 담보비율·대출금·미수금을 보여준다. 필드 이름의 정본은 https://www.nhplug.com/openapi-docs/krstock/llms-full.txt 이다. 추측한 필드로 주문을 만들지 않는다.
14. AI 운영 방향(2026-12-21 사용자 결정): 이 프로그램의 핵심은 사람이 정한 규칙 하나를 기계적으로 따르는 시스템 트레이딩이 아니라, AI가 실시간 상황을 분석해 사용자가 고를 수 있는 선택지(가격·손절·목표·근거·무효 조건)를 제시하는 것이다. 종목 화면의 "AI 분석" 창은 종합·선택지/차트/뉴스/위험 탭으로 나눠 분석하고, 사용자가 적은 "내 관점"을 기준으로 한다(중계기 `ASK_PURPOSE`의 `lens_*`). 엔진의 수치 신호(`app/signals.js` 정밀 신호와 신호 성적표, 정의는 docs/STRATEGY.md)는 AI에 근거로 주는 재료다. AI 결과로 주문을 내지 않는다.
15. 화면(2026-12-21 사용자 요청): 전체 검정 배경(남색 금지), 글꼴은 로고·메뉴·화면 제목·간판만 Chewy(한글은 글자가 없어 Jua), 나머지는 모두 Noto Sans KR이다(2026-12-22 사용자 결정, `app/vendor/fonts`, 숫자는 폭을 맞춘다). 매매에 쓰지 않는 안내 문구·카드는 넣지 않는다.
16. 차트·실시간·Claude 대화(2026-12-22 사용자 요청): 시세는 체결이 오는 대로 현재가·차트·관심 종목·호가·잔고 평가에 반영한다. 분석 차트와 TradingView 차트는 봉 주기(직접 입력 1~390분 포함)와 지표 설정을 같이 쓴다. 지표는 차트 위 목록에서 바로 바꾼다. 차트 옆 `AI 대화`는 `lens_ask`로 묻는다.
17. AI 연결과 음성 대화(2026-12-22 사용자 결정): 기본 AI는 Gemini API 무료 등급이고 Claude는 선택이다. 키는 `윈도우_제미나이_연결.bat`·`윈도우_클로드_연결.bat`에서만 입력한다(크롬 Claude는 39번). AI는 지금 보는 차트 그림을 함께 받고, `askRun`에 있는 차트 보기 설정(봉·지표·모양·가격선·종목)만 바꾼다. 이 목록에 주문·계좌 명령을 넣지 않는다. 음성은 `app/voice.js`(브라우저 인식·읽기 먼저, 안 되면 Gemini). `보유·잔고 보내기`를 끄면 데이터와 그림 모두에서 뺀다.
18. 계좌 통보와 등록 한도(2026-12-22): 웹소켓은 체결·호가·통보를 합쳐 30건까지다(넘으면 오류 없이 끊김). `d2`·`d3` 통보는 계좌를 다시 조회하라는 신호로만 쓰고, 알림의 수량·가격은 주문내역 조회값으로 만든다. 통보 원문·계좌번호·사용자ID는 화면과 기록 창에 내보내지 않는다. `Realtime`의 이름은 파이썬 `threading.Thread` 내부 이름과 겹치면 안 된다(`_handle`이 겹쳐 3.13에서 실시간이 끊겼음).
19. 거래 범위(2026-12-22 사용자 결정): KRX 정규장만 다룬다. 시간외 거래와 NXT(대체거래소)는 시세·주문 모두 넣지 않는다. 기능 수를 늘리기보다 시세·차트·주문·잔고 같은 기본 기능을 탄탄하게 하는 것이 우선이다.
20. 주문 결과는 셋으로 나눈다: 접수(주문번호 있음), 거부 확정(`rejected`), 확인 불가(`OrderUnknown`). 확인 불가면 잠금을 유지한다. 거부 확정도 주문내역에 새 주문이 없을 때만 잠그지 않는다.
21. 화면 서버는 `tools/page_server.py`로만 켠다(기본 `http.server`는 브라우저가 예전 화면과 새 프로그램 파일을 섞어 쓰게 해 버튼이 모두 멈춘 적이 있다). 화면의 `app/*.js`·`css` 주소에는 커밋 훅이 `?v=버전`을 붙인다.
22. 실시간 조건검색(2026-12-22 사용자 요청): 나무 API에는 시장 전체 시세나 조건검색 요청이 없다(종목별 조회만, 초당 5회 한도, 실시간 등록 30개). 그래서 전 종목을 거래일마다 한 번씩 받아 상한가까지 올라도 조건에 맞을 수 없는 종목을 빼고, 남은 종목만 계속 다시 확인한다. 조건에 가까운 종목은 15초마다, 앞의 8종목은 체결로 판정한다. 주문·계좌·차트 조회가 있으면 기다린다. 조회만 하며 주문을 만들지 않는다. 휴대폰에서는 기본으로 꺼져 있다.
23. AI 직원(2026-12-22 사용자 결정): 사용자가 대표이고, 직원(탐색·차트·수급뉴스·위험·팀장)이 맡은 자료만 보고 의견을 낸다. 탐색은 AI가 아니라 조건검색 결과다. 위험 담당은 늘 반대 이유를 찾는다. 회의는 읽기 전용이며 주문·주문 허용과 연결하지 않는다. 의견 첫 줄 `의견: 찬성 · 확신 3`은 `app/staff.js`의 `parse`가 읽어 기록하고, 형식이 다르면 짐작하지 않고 의견 없음으로 둔다. 기록은 중계기 PC 사용자 폴더 `.partisan_staff.json`에만 두고 저장소에 넣지 않는다. 순서: ① 회의·기록(1.67) ② 자동 채점·성적표·업무 수첩(1.68) ③ 상시 근무(1.69) — 아래 25번. ④ 움직이는 사무실 화면(1.70). 참고한 구조: TauricResearch/TradingAgents 0.7.1, virattt/ai-hedge-fund, pablodelucca/pixel-agents(코드·그림은 가져오지 않음).
24. 직원 채점과 훈련(1.68): 회의 뒤 첫 종가(장 마감 뒤 회의는 다음 거래일 종가)부터 5거래일 뒤 확정 종가까지의 수익률을 코스피(`^KS11`)와 비교한다(`staff_grade`). 찬성은 차이가 +, 반대는 −이면 맞음이고 중립은 채점하지 않는다. 같은 종목·같은 기준일은 첫 회의만 센다. 20건 전에는 적중률을 보이거나 팀장에게 주지 않는다. 직원에게는 대표 지시와 대표가 승인한 교훈만 `업무수첩`으로 준다. 복기는 채점된 회의에서 대표가 누를 때만 AI를 한 번 부른다. 채점이 끝나지 않은 결과를 미리 보여 주거나 승인 안 된 교훈을 쓰지 않는다.
25. 직원 상시 근무(1.69): 대표가 켤 때만 중계기의 `Duty` 스레드가 돈다. 평일 15:40 뒤 확정 종가로 전 종목 조건검색 → 넘은 날 거래량이 큰 순으로 찾은 종목 모두 회의(횟수 한도 없음, 2026-12-22 사용자 결정) → 채점. 장중(08:50~15:40)에는 아무 요청도 하지 않고, 최근 7일 안에 회의한 종목은 건너뛴다. 주문·계좌 함수는 부르지 않으며 직원에게 보유·잔고를 주지 않는다. AI 키는 중계기에 저장된 것만 쓰고 기록 파일에 넣지 않는다. 판정은 `app/engine.js`·`app/signals.js`를 파이썬으로 옮긴 것(`eng_*`, `sig_check`)이므로 한쪽을 고치면 반드시 같이 고치고 `npm run test:duty`로 대조한다.
26. 직원 사무실(1.70, `app/office.js`): 직원의 실제 상태만 움직임으로 보여 준다. 회의 중이면 회의 탁자, 조건검색 중이면 탐색 직원의 모니터와 벽의 진행 막대, 승인할 교훈이 있으면 화면 오른쪽 앞에 선다. 일하지 않을 때 일하는 척하는 말풍선을 넣지 않는다. 그림은 사용자가 만든 그림(`art/`)을 쓰고, 없으면 직접 그린 도트를 쓴다. 외부 그림을 가져오지 않는다. 화면에 안 보이면 멈추고, 움직임 줄이기 설정을 따른다.
27. 사옥은 로고(`#brandBtn`)를 한 번 누르면 열린다(2026-12-22 사용자 결정, `직원` 메뉴 없음). 여기에 부서 아홉 곳의 방, 담당, 마지막 의견이 모이고 방을 누르면 그 부서로 들어간다. 직책은 종목발굴부 대리(종목 발굴), 기술분석부 과장(차트 분석), 리서치부 대리(수급·뉴스), 리스크관리부장, 운용본부장, 매매부 대리(주문·체결 확인), 성과평가부 차장(채점·복기)이다. 대표실은 4층에 있고 누르면 상황판(`#staffTeam`)으로 간다. 직원 AI 지시문 앞에는 `STAFF_FIRM`(파르티잔 스튜디오 투자 부문의 조직과 매매 방식)을 붙인다. 종목발굴부 대리의 상태와 찾아온 종목은 실시간 조건검색(`app/livescan.js`)의 실제 결과만 쓴다.
28. 글자 편집(로고 5번, `app/texts.js`)은 글자와 캐릭터 모습만 바꾸고 기능은 그대로 둔다. 캐릭터는 `app/looks.js`의 정한 목록에서만 고르고 `partisan.looks`에 저장한다. 매수·매도·정정·취소·주문 정지 같은 주문 글자, 숫자, 종목 이름은 바꿀 수 없게 둔다. HTML로 넣지 않는다.
29. 설정 자동 저장(`app/sync.js` ↔ 중계기 `/settings/sync`, 파일 `~/.partisan_settings.json`): 정한 항목(`KEYS`=`SETTINGS_KEYS`)만 보낸다. 중계기 토큰, AI 키, 주문 잠금(`partisan.execution.pending`)은 넣지 않는다. 새 설정 저장 키를 만들면 두 목록에 같이 넣는다. 여러 기기가 고치면 항목별로 합치고, 깨진 파일은 덮어쓰지 않는다. 데모는 저장하지 않는다. 시험은 `npm run test:sync`.
30. 직원 보고와 지시(2026-12-22 사용자 결정): 말풍선과 보고 창(`report`)에는 실제로 일어난 일만 올린다. 이름을 불러 글이나 말로 시키면 회의·검색·상시 근무·차트 열기·수첩 적기는 화면이 실행하고, 나머지는 `staff_talk`로 그 직원이 답한다. 지시로 주문하거나 주문을 허용하지 않는다. 받아쓰기가 비슷하게 적은 이름(태오→태호)은 부르는 말이 붙었을 때만 알아듣는다. 같은 종목을 하루에 거듭 회의하거나 회의가 많거나 의견이 뚜렷하지 않으면 `advise`로 알린다(회의를 막지 않는다).
31. 비서(`staff_sec`)는 일정과 다른 업무를 맡고, `비서 대신 참석`인 회의에는 앉아 있다가 `staff_brief`로 요약과 정하실 것을 보고한다(2026-12-22 사용자 결정). 일정은 `partisan.plans`에 두고 AI 답의 `<<실행>>`은 일정 추가·변경·완료·삭제만 받는다. 일정 대화에는 계좌·보유·종목 자료를 보내지 않고, 회의 보고에는 직원의견과 분류만 보낸다.
32. 직원 보고(2026-12-22 사용자 결정, `app/patrol.js`): 화면이 열려 있는 동안 보유·관심 종목(최대 30개)을 4초에 한 번씩 돌아가며 확인하고 새로 생긴 일만 보고한다. 장중에는 태오가 지지 이탈·급락·시장경보·신용 만기·담보비율과 회사 자금(`fund`), 서진이 새로 맞은 매매 기준과 이탈 신호, 하린이 새 뉴스와 수급을 본다. 장이 끝나면 다음 거래일 지지·저항을 정리하고 뉴스는 30분마다 본다. 위험과 자금 비중은 정해진 계산이고 AI는 뉴스 제목 해석(`staff_news`)에만 쓴다. 같은 일은 하루 한 번만 말한다. 주문과 연결하지 않는다.
33. 자동 검토(2026-12-22 사용자 결정): 켜 두면 평일에 도윤이 찾은 종목, 그다음 보유·관심 종목을 하루 한 번씩 팀이 회의하고 `classify`의 정해진 기준으로 괜찮음·지켜보기·제외로 나눈다. 할 회의가 없으면 채점이 끝난 회의를 복기한다. AI가 막히면 20분 쉰다. 켜짐은 기기마다 따로 두고(`partisan.staff.auto`) 휴대폰에서는 처음에 꺼 둔다.
34. 대표 참석 회의는 `staff_ask`가 모은 질문에 답할 때까지 결론을 내지 않는다. 답은 `대표답변`으로 결론에 들어가고 회의 기록(`qs`)에 남는다.
35. 회의 근거와 선택지(`app/evidence.js`): 의견 끝의 `뉴스:`·`선택:` 줄은 화면이 읽는 형식이라 프롬프트와 `split`을 같이 바꾼다. 선택지 버튼은 옆 창을 거쳐 주문창을 채우기만 하고, 고른 기록(`decision`)은 체결이 아니다. 지금 가격과 30% 넘게 떨어진 가격은 막는다. 핵심 재료(`partisan.themes`)는 종목 이름과 함께 따로 찾는 뉴스다. 커뮤니티 글은 연결돼 있지 않으므로 보도량을 사람들 반응이라고 쓰지 않는다.
36. 복기의 `패착`·`다음` 줄은 회의 기록(`review`)에 남고 검증·기록의 `회의 결정과 복기`에 보이며, 다음 회의의 위험·팀장에게 `지난회의`로 넘긴다.
37. 주문·잔고의 돈은 회사 운용자금으로 말한다(2026-12-22 사용자 결정). `보유·잔고 보내기`를 끄면 회사자금도 AI에 보내지 않는다.
38. 색은 찬성·호재·긍정 빨강, 반대·악재·부정 파랑, 중립 회색으로 통일하고 아이콘은 글자를 바꾸지 않게 `app/style.css`의 `::before` 마스크로 넣는다.
39. 크롬 Claude 회의(2026-12-22 사용자 결정, 로컬 AI는 쓰지 않음): 사용자가 버튼을 누를 때만 열린다. `/ai/ask`의 `provider:chrome`은 AI를 부르지 않고 요청 글만 돌려주며, 답은 `#claudeDesk` 창에서 받는다. 창은 뒤 화면을 막는 modal이고 열린 동안 `app/terminal.js`가 주문을 보내지 않는다. 이 두 가지를 풀지 않는다. 요청 안의 뉴스는 외부 글이므로 지시로 따르지 말라는 안내를 유지한다. 자동 검토·직원 보고는 API가 맡는다.
40. 노션 회의록(2026-12-22 사용자 결정): 중계기의 `Notion`이 저장된 회의를 노션 `파르티잔 회의록`에 올린다. 토큰(`NOTION_TOKEN`)은 `윈도우_노션_연결.bat`에서만 입력하고 다른 키와 같이 OS 암호화로 저장한다. 데이터베이스는 이름으로 찾으므로 이름과 속성 이름을 바꾸면 `notion_props`도 바꾼다. 계좌번호·잔고 자료는 올리지 않는다. 올린 기록은 `~/.partisan_notion.json`에 두고, 사용자가 지운 페이지는 다시 만들지 않는다. `staff_kind`는 `app/staff.js`의 `classify`와 같이 바꾼다.
41. 켜기(2026-12-22 사용자 결정): 아이콘과 `윈도우에서_실행.bat`은 `nh_bridge.py --open`으로 검은 창 없이 켠다. 키를 넣을 때만 창을 보인다. 새 하위 프로그램을 띄울 때도 창 없음 플래그를 넣는다.
42. 전체 회의(2026-12-22 사용자 결정, `app/briefing.js`): 평일 08:00~08:59 장 전 회의, 15:50 뒤 장 마감 회의를 화면이 열려 있을 때 하루 한 번씩 자동으로 연다(기기별 켜기·끄기). 부서마다 자기 자료만 받는다. 장 전에는 미국 자료(`/market/us`)도 기술분석부은 지수·업종 추세, 리서치부은 오른 까닭과 국내 영향, 리스크관리부은 VIX·금리·달러·유가, 종목 발굴은 강하고 약한 업종으로 나눈다. 첫 줄 `판단:`과 `주목:` 줄은 화면이 읽는 형식이라 프롬프트와 `parse`를 같이 바꾼다. 회사 자금과 대표 일정(`own`)은 AI와 노션에 보내지 않고, 보유 여부도 자료에 넣지 않는다. 기록은 `~/.partisan_staff.json`의 `briefs`다.
43. 직원에게 주는 `계산`·`수급계산`·`손절계산`은 화면(`app/briefing.js`)과 중계기(`staff_figures`·`staff_flow_sum`·`staff_stop`)가 같은 식이다. 같이 바꾸고 `tests/bridge.test.py`가 비교한다.
44. 부서(2026-12-22 사용자 결정, `app/depts.js`): 상단 메뉴는 종목발굴부(조건검색)·기술분석부(차트)·리서치부(뉴스·유튜브)·운용부(전략·보유)·리스크관리부(위험·손절)·매매부(주문·잔고)·성과평가부(검증·기록)·IT부(AI 비교, 2026-12-22 사용자 결정)이고 비서실은 로고 화면에 있다. 새 업무는 메뉴를 늘리지 말고 맡을 부서에 넣는다. 대표가 더한 직원(`partisan.crew`, 부서마다 3명)은 이름과 업무 글만 가지며 `staff_dept`로 말만 한다. 매매부 직원도 주문하지 못하고 주문 상황은 `보유·잔고 보내기`가 켜져 있을 때만 받는다. 방은 실제 상태만 움직임으로 보이며 인테리어(`STYLE`)는 사용자가 고른 사진 8장의 분위기다. 방 그림만 밝게 두고 나머지 화면은 검정을 유지한다. 차트와 주문·잔고 화면의 방은 접힌 채로 시작한다. 여러 방이 하나의 타이머를 같이 쓴다.
45. 이름(2026-12-22 사용자 결정): 회사 전체는 파르티잔 스튜디오, 이 프로그램은 그 투자 부문인 파르티잔 인베스트먼트다. 로고는 Chewy 글자에 STUDIO / INVESTMENT를 붙인다.
46. 사옥(`app/hq.js`, `app/depts.js`): 처음 열면 앞벽을 걷어 낸 건물 전체(투시도, `app/cutaway.js`)가 보이고 바깥 모습은 `사옥 밖` 단추로 본다(2026-12-22 사용자 결정). 방 열두 칸이 벌집처럼 맞물리며 넓은 화면은 3·4·5칸, 좁은 화면은 다섯 층이다. 사람 머리 위 말풍선은 지금 하는 일이나 방금 한 보고만 적는다. 두 곳에 동시에 그리지 않는다. 밤에는 실제로 일하는 부서 창만 켠다. 새로고침하면 보던 화면을 그대로 연다. 그림체는 모락모락 타운(적갈색 잉크 선, 크림·산호색)을 따르고, 새로 그릴 사옥은 르코르뷔지에풍 모던 건축, 가구는 전부 미드센추리·바우하우스다. 방은 단순하게 둔다. 직원 수만큼의 책상, 그 부서를 알아볼 벽 하나, 일에 쓰는 물건 하나까지이고 화분·깔개·장식 의자는 놓지 않으며 가구를 겹치지 않는다(2026-12-22 사용자 결정, `tests/art.test.cjs`가 확인). 사용자가 만들 그림은 `docs/에셋_주문서.md`에 있다. 비공개 저장소 morak-town의 그림과 사용자가 보낸 참고 사진은 이 저장소에 넣지 않는다.
47. AI 비용(`app/cost.js`, 중계기 `/ai/usage`): 모델이 알려 준 토큰 수만 사용자 폴더 `.partisan_usage.json`에 센다. 질문과 답은 적지 않는다. 무료 등급은 '유료라면'으로 적는다. 단가를 바꾸면 `AS_OF`도 바꾼다. 여러 번 부르는 일은 같은 `run`을 붙여 회의 하나로 묶는다.
48. 유튜브 동향(`app/trend.js`, 중계기 `/yt/*`): 리서치부 주임이 맡는다. 채널이 공개한 영상 목록만 읽고, 영상 요약(Gemini)과 동향 정리는 사용자가 누를 때만 AI를 부른다. 유튜버의 말은 의견이며 사실·뉴스와 섞지 않고 회의의 찬반에 자동으로 넣지 않는다. 주문과 연결하지 않는다.
49. 그림 만들기(2026-12-22 사용자 결정): 그림은 사용자가 이미 결제한 제미나이 앱에서 `docs/에셋_주문서.md`대로 만들어 구글 드라이브 `사옥 에셋` 폴더에 넣는다. 돈이 따로 드는 그림 API는 쓰지 않는다. 어느 번호 그림인지 알아보고 배경 지우기·자르기·넣기·올리기는 AI가 한다. 완성된 사옥 그림(`art/`)은 저장소가 공개여도 올린다(2026-12-22 사용자 결정). 원본, 참고 사진, morak-town 그림은 올리지 않는다.
50. 그림 사옥(1.81): `art/index.json`이 비어 있으면(`{}`) 예전 도트 사무실, 그림이 있으면 `app/rooms.js`(방)와 `app/facade.js`(바깥)가 나온다. 두 쪽 모두 `app/office.js`가 고르는 같은 입구(`create`, `room`)를 쓴다. 그림은 `python3 tools/build_art.py`가 원본(`work/art/src`, 커밋하지 않음)에서 `work/art/out`에 만들고, 완성본만 `art/`로 옮겨 커밋한다. 가구는 `app/furniture.js`가 임시로 그리며 사용자가 가구 그림을 주면 `index.json`의 `furniture`로 바꾼다.
51. 빛(1.81): 창밖 하늘, 햇살 자리, 건물 벽의 밝기와 그림자는 `app/art.js`의 `sun()`으로 서울의 지금 해 위치를 계산해 정한다(2026-12-22 사용자 결정). 시각을 꾸미지 않는다. 구름·새·눈은 장식이다.
52. 걷기(1.81): 정지 그림을 바꿔 끼우지 않는다. 팔·다리·머리를 따로 움직이고, 곡선 길을 따라 서서히 빨라졌다 느려지며, 발은 움직인 거리만큼만 나간다(2026-12-22 사용자 결정). 까닭 없는 움직임은 넣지 않는다(2026-12-22 사용자 결정). 자리에서 일어나는 때는 회의, 스스로 알아낸 새 소식을 이어받을 부서에 전하러 갈 때(`depts.js`의 `bring`), 점심(12:00~12:40)뿐이고, 자판은 실제로 일할 때만 친다. 걸을 때는 가는 쪽을 본다.
53. 직원 창(1.81): 누구를 누르든 성격, 맡은 일과 안 하는 일, 시킬 수 있는 일, 지금 하는 일, 한 일, 할 일을 보여 준다(2026-12-22 사용자 결정). 시킬 수 있는 일(`staff.js`의 `CAN`)은 이미 있는 기능만 부르고, AI를 쓰는 단추에는 AI라고 적으며, 답은 그 창에 바로 나온다. 새 기능을 만들면 맡은 직원의 `CAN`에도 넣는다. 한 일은 보고 기록, 할 일은 셀 수 있는 자료에서만 만들고 지어내지 않는다. 성격은 `app/persona.js`이고 `nh_bridge_core.py`의 `PERSONA`와 같은 글이어야 한다(`tests/art.test.cjs`가 비교). 성격은 말투와 말하는 순서에만 쓰고 사실·수치·판단 기준·첫 줄 형식은 바꾸지 않는다.
54. 성과와 KPI(2026-12-22 사용자 결정, `app/kpi.js`, 성과평가부 화면): 대표의 매매는 대표가 적지 않고 직원들이 채점한다. 장이 끝난 뒤(15:40~) 하루 한 번 `/trade/history`를 읽기만 하고 차트=산 자리, 수급=사기 전 5일, 위험=손절, 매매=체결가, 본부장=회의 결론과 비교, 성과평가=판 뒤를 본다. 장중에는 조회하지 않는다. 손절 기준은 회의에서 고른 손절, 없으면 사기 전날의 구조 지지다. 매매 기록(`partisan.kpi`)은 이 기기에만 두고 설정 동기화·내보내기·노션에 넣지 않는다. AI에는 비율만, 대표 매매 비율은 `보유·잔고 보내기`가 켜진 때만 준다. KPI는 사람마다 하나이며 표본이 모자라면 달성·미달을 말하지 않는다. 목표값은 `GOAL`에 있다. 하지 않은 매매는 채점된 회의 중 열흘 안에 사지 않은 종목이다.
55. 조직도(2026-12-22 사용자 결정, `app/persona.js`의 `FLOW`·`WHO`): 증권사를 본뜬 부서(리테일, 자산관리, 투자은행, 준법감시 따위)는 두지 않는다. 일이 흐르는 순서(찾기→따지기→정하기→확인하기→돌아보기, 돕기)로 보여 주고, 직원마다 맡은 일(`does`), 내놓는 것(`out`), 넘기는 사람(`to`)이 서로 달라야 한다. 새 업무는 맡을 직원의 `does`에 넣는다. 할 일이 없는 부서나 직원은 만들지 않는다. 대표가 더한 직원은 성격과 말투를 적을 수 있고 그대로 AI에 전달한다.
56. 직원과 음성 대화(2026-12-22 사용자 결정, `app/staff.js`의 `dial`·`hangUp`): 직원 창의 `음성 대화`로 걸고, 답은 만들어지는 대로 읽는다. 이름을 부르면 그 직원으로 바뀌고 화면을 옮겨도 이어진다. 사용자는 이 기능에 유료 Claude API를 쓰기로 했고 비용을 가장 적게 들이길 원한다. Claude가 연결되면 Haiku 5.5가 기본이고, 더 비싼 모델은 사용자가 창에서 고를 때만 쓴다. 듣기와 읽기는 브라우저 기능(무료)이 먼저다. 대화 한 번은 같은 `run`으로 묶어 비용을 보여 준다. 주문은 말로도 하지 않는다. 목소리는 직원마다 다르고 성별이 맞아야 한다(`persona.js`의 `VOICE`, 2026-12-22 사용자 결정). 자동은 브라우저에 맞는 성별의 목소리가 있으면 무료로 읽고, 없으면 연결된 Gemini 음성으로 읽는다.
57. AI 비교 시험(2026-12-22 사용자 결정, `app/compare.js`, IT부 화면, 담당 `tester`): 같은 종목의 자료를 한 번만 받아 고른 AI들이 각자 회의한다(`staff.js`의 `trialFacts`·`trial`, 실제 회의와 자료·순서가 같아야 하므로 회의를 바꾸면 함께 바꾼다). 버튼을 누를 때만 돌고 시작 전에 어림 비용을 보인다. 저장은 `/staff/trial`(`.partisan_staff.json`의 `trials`)로 따로 하며 회의 기록·직원 성적·KPI·노션·주문에 넣지 않는다. 채점은 `staff_grade`를 같이 쓰고 성과평가부가 알린다. AI마다 결론 20건이 채점되기 전에는 우열을 말하지 않는다. 저장된 답을 다시 쓰지 않도록 `fresh`를 보내고, 비용 묶음 이름은 `AI 비교 · `로 시작한다. IT부 방 그림은 따로 그린 것이 올 때까지 리스크관리부 방을 같이 쓴다(`rooms.js`의 `SHELL`).
58. 전략 연구(2026-12-22 사용자 결정, `app/study.js`·`app/studyworker.js`, 운용부 화면, 후보는 `lead`, 판정은 `audit`): 기본 매매는 많이 내린 종목이 바닥 확인과 횡보를 거쳐 이평선·그물망이 정리된 뒤 높은 거래량으로 200일 밴드 상단을 넘을 때 사서 대응하는 것이다. 매수 시점은 정하지 않고 시험으로 비교한다. AI는 `FIELDS`의 이름과 범위로 된 후보와 허점만 내고 성적은 프로그램이 계산한다. 앞 50%·뒤 30% 기간을 모두 통과한 후보만 마지막 20%를 후보마다 한 번 열고, 그 뒤 새 시세의 신호 20건이 이익이어야 대표가 직원 기준(`연구기준`)으로 올릴 수 있다. 시험한 후보 수가 늘면 통과 선도 오른다. 기간 경계 `cuts`를 바꾸거나 떨어진 기록을 지우지 않는다. 일봉은 IndexedDB `partisan-study`에 따로 두고 장중(08:40~15:40)에는 받지 않는다. 외국인·기관은 20일치만 받을 수 있어 과거 시험에 넣지 않는다. 주문·자동 매매와 연결하지 않는다.
59. 회사 상황(2026-12-22 사용자 결정, `staff.js`의 `company`, `app.js`의 `withCompany`): 직원 AI에게 묻는 모든 말에 `회사`(나의 이름·자리·맡은 일, 동료의 일과 지금 하는 일, 오늘 결론과 보고)를 붙인다. 비교 시험과 뉴스 한 줄 풀이는 뺀다. 계좌가 드러나는 말은 운용·위험·매매 담당에게만, `보유·잔고 보내기`가 켜졌을 때만 넣으며, 전략 연구에는 넣지 않는다. 대표의 일정은 비서만 안다.
60. 종목 이름 듣기(`stafftalk.js`의 `sound`): 영문과 &가 든 이름은 소리로 견준다(삼성E&A = 이앤에이 = 이엔에이 = ENA = 옛 이름 삼성엔지니어링). 글자로 견주는 곳을 새로 만들지 않는다.
61. **장이 닫힌 동안 결론 고정** (2026-12-23): 장 시작 전과 휴장일에 오늘 날짜로 온 일봉·현재가는 예상 가격일 수 있어 쓰지 않는다(`installData`). 회의 기록의 `base`(기준일|종가)가 같으면 AI를 다시 부르지 않고 그 결론을 보여 준다. `다시 회의`를 누르면 `같은시세내의견`을 같이 보내고, 새 자료가 있을 때만 바꾸고 까닭을 밝힌다. 직원 대화에도 `종목결론`을 보낸다.
62. **본부장이 대신 참석** (2026-12-23 사용자 요청): 회의 기본값 `mgr`. 직원 셋에게 동시에 묻고 본부장(지안)이 `staff_report`로 누가 어떻게 보는지 보고한 뒤 대표 뜻을 묻는다. 대표 말은 `staff_relay`의 `전달: 차트 | …` 줄로 맡은 직원에게만 가고, `이대로 마무리`를 고르면 결론을 낸다. 직원에게 찬반을 바꾸라고 시키지 않으며 주문과 이어지지 않는다. 본부장만 `cfg.manager`의 Claude(기본 Opus 5.6)를 쓰고, 대표가 연 회의·대화가 아니면(자동 검토·상시 근무) 팀 AI를 쓴다. Claude가 막히면 팀 AI로 이어 간다.
63. **바로 답하기**: 글 대화와 대신 참석은 `quick`(생각 단계 최소)으로 보내고 답을 오는 대로 보여 준다. 부서 화면의 대화는 고른 직원 한 명만 답한다. 전원 보고는 `부서 전체 보고`. 시험은 `node tests/proxy.test.cjs`.
64. **부서 위는 직원 프로필** (2026-12-23 사용자 결정): 부서 화면 위에는 방 그림을 두지 않고 직원 사진, 지금 하는 일, 마지막 보고, 시킬 수 있는 일을 한 줄로 놓는다(`depts.js`의 `man`). 단추는 `staff.js`의 `CAN`을 그대로 쓰므로 새 기능은 `CAN`에만 넣는다. 말로 답하는 일은 그 부서 대화에 답이 나온다. 방 그림은 사옥에만 있다.
65. 매매 기준은 하나다(2026-12-23 사용자 결정, `app/rule.js`). 조건검색·실시간 조건검색·차트 표시와 오른쪽 판단·매수 안건·직원 회의와 보고·상시 근무·매매 채점·전략 연구가 모두 `PartisanRule`(파이썬은 `rule_*`)로 판정한다. 다른 파일에 매수 조건을 새로 만들지 않는다. 쓰는 기준은 `PartisanStudy.live`: 전략 연구에서 검증을 거쳐 대표가 올린 기준(`adopt`), 없으면 대표가 말한 처음 기준(`BASE`)이다. 출발 기준(`base`)을 바꿔도 매매 기준은 바뀌지 않는다. `state.settings.rule`은 여기서 읽어 넣은 값이라 저장하지 않는다. 신호는 넘은 날(`breakout`)과, 사는 방법이 2·3일 때 지지를 확인한 날(`retest`)이고 연구의 `trade`와 같은 식을 쓴다. 손절은 기준의 손절 가격이다. 보유 종목 대응(지지선 이탈, `E.manage`)과 이탈 신호는 매수 기준과 따로 둔다. 판정에는 720봉이 필요하고 한 번에 500봉까지 받으므로, 500봉으로 이미 안 되는 종목은 더 받지 않는다(`fetchBars`, `Duty.scan`). 시장 체력은 한 종목 자료로 잴 수 없어 `확인 못 함`으로 보인다. `signals.js`의 거래량 돌파·추세 눌림은 예전 성적표에만 남기고 판단에 쓰지 않는다. 관심 종목 일봉 검증은 연구가 닫아 둔 마지막 기간을 보지 않는다(`sealed`). JS와 파이썬을 같이 고치고 `npm run test:rule`, `npm run test:duty`로 대조한다.
66. 비서실장은 Claude다(2026-12-23 사용자 결정). 사용자가 휴대폰 등 어디서든 Claude와 말하면 프로그램과 이어진다. 길은 노션 `파르티잔 회의록` 하나다: 회의는 `Notion.upload`가 올리고, Claude가 `구분=비서실장`, `처리=대기`로 적은 줄을 `Notion.inbox`가 1분마다 가져온다. 받는 것은 `CHIEF_KIND`(의견·지시·회의) 셋뿐이다. 주문·주문 허용·설정·계좌로 이어지는 종류를 더하지 않는다. 의견은 본부장에게만 `비서실장의견`으로 7일 동안 보내며 `staff.js`의 `chiefOf`와 `staff_chief`를 같이 바꾼다. 지시는 업무 수첩에 바로 적히므로 Claude는 대표가 직접 말한 것만 적는다. 회의 요청(`Errand`)은 상시 근무가 꺼져 있어도, 장중에도 그 종목 하나만 조회한다. 처리한 줄은 PC에 먼저 적어 두 번 하지 않고, 회의 도중 꺼진 요청은 다시 열지 않는다. 노션 칸 이름을 바꾸면 `chief_read`도 바꾼다. 비서실장 칸은 실제로 오간 말과 연결 상태만 보인다. 시험은 `npm run test:chief`, `npm run test:bridge`.
67. 관심 종목 단계와 추천(2026-12-23 대표 요청, `app/picks.js`): 관심 종목은 보유·긍정·지켜보기·부정으로 묶고 섹션마다 오늘 평균과 담은 뒤 평균(보유는 평균 매수가 기준)을 보인다. 최근 7일 회의에서 `괜찮음`이 나오면 저절로 관심 종목에 들어가고, 처리한 회의는 `state.met`에 적어 대표가 뺀 종목을 되돌리지 않는다. 직원 추천은 직원마다 정해진 계산으로 세 종목까지이며 AI를 부르지 않는다. 주문과 이어지지 않는다.
68. 다른 매매법(2026-12-23 대표 요청): 종목발굴부 차장(`hunt`)이 우리 기준 밖의 네 자리를 본다. 전 종목 검색이 이미 받은 일봉을 쓰고 따로 조회하지 않는다. 지난 사례가 100번보다 적으면 확률을 말하지 않고, 늘 아무 날이나 샀을 때와 견준다. `rule.js`의 매수 신호와 섞지 않는다.
69. 리서치부(2026-12-23 대표 요청, `app/market.js`): 국내 증시 현황판이 먼저이고 미국 증시는 접어 둔다. 오른 종목 수와 업종은 중계기 `/market/breadth`의 마감 자료라 날짜를 같이 적는다. 리서치부장(`value`)의 저평가 기준은 PER·PBR과 거기서 어림한 ROE뿐이며, 재무제표를 봤다고 쓰지 않는다.
70. 이름과 호칭(2026-12-23 대표 결정): 직원 이름에 성을 붙이고, 직원끼리 존댓말을 쓰며 '박 과장님'처럼 성과 직급에 '님'을 붙인다. 비서실장(Claude)의 이름은 고다온이다. IT부의 점검과 개선 제안은 노션 `IT부 제안함`에 쌓이고, 대표가 승인한 것만 고친다.
71. 업무 순서 점검(2026-12-23 사용자 요청, `app/audit.js`): 성과평가부가 준비 → 찾기 → 따지기 → 정하기 → 대표 결정 → 확인 → 돌아보기 → 다음에 반영의 여덟 단계마다 최근 30일 기록에서 빠진 것을 세고 추가할 일을 보인다. 모두 정해진 계산이고 AI를 부르지 않는다. 지시와 할 일은 대표가 누를 때만 들어간다. 기록이 없는 날은 휴장인지 알 수 없어 세지 않고, 자료가 없으면 이상 없음이라고 쓰지 않는다. 평일 16시 뒤 하루 한 번 빠진 것이 있을 때만 보고한다. 시험은 `npm run test:audit`.
72. 휴대폰 알림(2026-12-23 사용자 요청): 회의가 노션에 올라간 뒤 `Notion.phone`이 Claude 예약 작업 `파르티잔 회의 알림`을 깨운다. 휴대폰 알림을 누르면 그 회의를 읽은 비서실장과 대화가 열린다. 대표·비서실장이 연 회의와 전체 회의는 바로, 직원끼리 한 회의는 한 시간에 한 번 묶고 밤 10시~아침 7시에는 모아 둔다. 깨울 때마다 Claude 구독 사용량이 들어 하루 `PHONE_DAY`번까지다. 종목 이름, 결론, 회의번호, 노션 주소와 함께 노션에 올린 본문을 그대로 보낸다(`phone_body`). API로 깨운 대화에는 노션 도구가 없을 수 있어서다. 노션에 올리지 않는 보유·잔고, 회사 자금·일정은 여기에도 넣지 않고, 직원 의견에 섞인 보유·신용 문장은 `phone_hide`로 뺀다. 토큰은 `윈도우_휴대폰알림_연결.bat`으로만 받는다. 답을 못 받은 알림은 다시 보내지 않는다. 시험은 `npm run test:bridge`.
73. 회의 순서와 부서 비율(2026-12-23 대표 결정): 종목발굴·기술분석 60(매매 기준 20 + 차트 40) · 리서치 20 · 리스크관리 20. 합이 +40 이상이면 `괜찮음`(기술 점수가 0보다 크고 본부장이 반대하지 않을 때), -40 이하면 `제외`, 나머지는 `지켜보기`다. 리스크관리부는 살지 말지보다 얼마나 살지와 나올 자리를 정하고, 혼자 막는 경우는 `block`(거래정지·정리매매·관리종목, 손절가를 정할 수 없음)뿐이다. 순자산 대비 손실 한도는 쓰지 않는다(대표가 중요하지 않다고 함). 단기 매매라 위험은 `riskFacts`(중계기 `staff_check`)로 본다: 5일선과의 이격을 먼저, 이어 20일선·역배열·그전 대비 거래량·거래대금. `걸리는것`이 하나면 크기를 줄이고 겹칠수록 의견을 낮춘다. 나올 자리는 5일선 종가 이탈이 먼저이고 지지는 마지막 선이라, 지지가 없어도 5일선 위면 막지 않는다. 기준값(하루 변동폭 2배, 거래량 0.7배, 거래대금 30억)은 출발안이며 새 매수 조건이 아니다. 계좌의 쏠림·신용은 종목 의견이 아니라 크기에만 쓴다. 회사의 매매 방식은 `STAFF_STYLE` 하나로 모든 직원에게 같이 보낸다. 이 기준의 회의에는 `way:2`를 적으며, 표시가 없는 예전 회의는 예전 기준으로 읽는다(지난 결론과 관심 종목이 바뀌지 않게). `app/staff.js`의 `weigh`·`block`·`classify`와 중계기의 `staff_weigh`·`staff_block`·`staff_kind`를 같이 바꾼다. 비율은 출발안이며 검증된 수치가 아니다. 비서실장이 회의를 열면 `Errand.work`가 화면에 전해져 모든 직원과 비서실장이 회의실로 걸어와 모이고, 끝나면 돌아간다.
74. 지수 일봉은 `yahoo_days`로만 받는다. 야후 일봉은 전 거래일이 비어 올 때가 있어 분봉으로 채우고, 채우지 못한 날(`gap`)이 있으면 등락률을 내지 않는다. 이틀 전 값과 견준 등락률을 직원에게 주지 않는다.

## 5. 구현 원칙

불필요 기능을 다시 얹지 않는다. 새 조건은 공통 엔진·시각화·실계좌 안건·백테스트의 적용 범위를 명시한다. 기본 규칙을 바꾸기 전에는 가설과 독립 검증을 분리하고 테스트한다. UI는 입력 중인 값을 주기 렌더링으로 지우지 않는다. 실제 시장 데이터가 없는 테스트는 반드시 가상 자료 검증이라고 보고한다.

현재 HTS 안내: `docs/HTS.md`. 과거 문서의 “새 화면 실주문 없음”은 HTS 개편 이전 설명이다.


---

# 파르티잔 HTS — 조건검색과 주문 워크스페이스

## 이번 변경

시작 화면을 전체 시장 조건검색으로 바꿨다. 애플 스타일의 시스템 글꼴, 밝은 회색 바탕, 흰 패널, 파란 주요 버튼을 사용한다. 조건검색 → 차트 → 주문·잔고 순서로 이동하며 전략의 모의 운용 장부는 별도 메뉴에 남긴다.

참고용 여섯 종목은 기본 목록·차트 아래·검증 화면에서 제거했다. 초기 관심종목은 비어 있다. 기존 저장 목록이 여섯 기본 종목뿐이고 기록·보유·거래가 없으면 초기 예시 목록도 정리한다. 사용자 기록이나 보유 내역이 있는 기존 목록은 보존한다.

## 전체 종목 조건검색

1. 상단 **연결**에서 시세 중계기를 연결한다.
2. **조건검색 → 전체 종목 검색**을 실행한다.
3. 결과 안에서 종목명·코드를 검색하거나 코스피/코스닥, 상단 돌파/지지 확인으로 필터링한다.
4. 넘은 날 거래량, 손절 거리, 거래대금, 분석 기준일을 비교한다.
5. **차트 분석**으로 흐름과 분봉을 확인하거나 **＋**로 관심종목에 넣는다.

전체 시장 마스터의 ETF·ETN 상품 분류와 이름을 함께 확인하고 스팩·리츠·우선주 등에 해당하는 이름도 제외한다. 이름 기준 제외가 일부 포함돼 있어 모든 상품 유형을 정확히 분류한다고 보장하지는 않는다. 일봉 500개를 순차 조회하고 기준에 맞을 수 있는 종목만 720개까지 더 받으며 오류 종목 수와 진행률을 표시한다. 중단하면 이후 응답은 결과에 추가하지 않는다. 재검색은 새 결과 집합으로 시작한다. 실패/중단한 검색을 전체 검색 성공으로 표시하지 않는다.

`signal=true`인 종목만 진입 검토에 넣는다. 판정은 매매 기준(`app/rule.js`) 하나로 하고 차트·안건·직원도 같은 답을 쓴다. 검색은 일봉 후보 선별이며 분봉 확인 완료나 주문 실행을 뜻하지 않는다. 장중 일봉은 미확정으로 표시하고 과거 날짜의 후보는 최신 확인이 필요하다고 표시한다.

결과와 검색 조건은 브라우저에 저장한다. 설정을 변경하면 재검색 필요 표시가 나온다. 저장 시세 검색은 해당 브라우저에 저장된 자료 범위에서만 검색하며 전체 시장을 조회했다고 표시하지 않는다. 시세 모드별로 결과가 분리된다. 결과는 50개씩 표시한다.

## 실제 주문 연결

맥에서 주문 기능을 사용하려면 터미널에서 프로그램 폴더의 실행기를 다음과 같이 실행한다.

```bash
bash ~/Downloads/krx-bb200-main/맥에서_실행.command --trade
```

앱키·시크릿·계좌·주문 서버·한도는 기존 실행기에 직접 입력한다. 이미 실행 중인 중계기를 이 개발 작업에서 종료하거나 재시작하지 않았다.

**주문 · 잔고**에서 서버(실전/증권사 모의/데모), 마스킹된 계좌, 주문 허용 여부, 주문 가능 금액, 잔고, 당일 주문과 미체결을 확인한다. 열려 있는 주문 화면은 30초마다 조회하며 새 주문 전에도 다시 조회한다. 연결만 했다고 주문을 허용하지 않는다.

차트의 **증권사 주문창으로**를 누르면 선택 종목과 기준 가격을 채운다. 수량과 지정가는 직접 검토한다. 현재 주문 유형은 지정가이다. 호가 단위는 증권사가 검증하며 자동으로 가격을 반올림하지 않는다. 주문 허용과 실제 주문·미체결 취소는 각각 확인창을 거친다. 실제 주문은 정규장 최신 시세, 주문 한도, 주문 가능 금액 또는 미체결 매도를 뺀 보유 수량을 검사한다.

주문 접수와 체결은 구분한다. 주문이 접수돼도 미체결일 수 있다. 실패·응답 없음은 자동 재전송하지 않는다. 주문 응답 미확인 잠금은 같은 브라우저에서 새로고침해도 유지되며, 증권사 주문내역을 대조한 후 직접 해제해야 한다. 이 잠금은 다른 기기까지 공유되는 서버 측 멱등성 장치가 아니다.

상단 또는 확인창의 **주문 정지**는 전략 감시를 멈추고 중계기에 신규 주문 정지를 요청한다. 서버 응답을 받지 못하면 정지 미확인으로 표시한다. 이미 접수된 미체결 주문은 별도로 취소해야 한다.

## 자동매매 범위

실계좌 주문 경로는 연결했지만 **무인 자동 주문 엔진은 아직 연결하지 않았다**. 전략운용 메뉴의 자동 관찰은 모의 대응 안건을 만들며, 실제 계좌로 자동 주문을 보내지 않는다. 기존 중계기 역시 전략을 지속 실행하는 서버가 아니다.

실전 자동 운용을 완성하려면 서버 상주 전략 실행, 서버 측 주문 멱등성, 부분 체결·재접속 대사, 계좌 위험 예산을 실제 체결과 연결하는 작업이 필요하다. 브라우저의 관찰 타이머를 실전 자동매매 엔진이라고 표시하지 않는다.

## 검증

- 기존 새 엔진 18개 및 이전 엔진 18개 테스트 유지.
- 조건검색: 엄격한 신호, 미래 봉 제외, 장중 표시, 상품 이름 제외, 필터·정렬.
- UI: 시세 가져오기, 구간 기록, 검증 Worker, 설정 저장, 반응형 화면.
- HTS 통합: 전체 시장 검색, 실패 집계, 중단 후 응답 무시, 결과 저장, 차트에서 주문창 이동, 확인 전 주문 없음, 한도 초과/오래된 시세 차단, 주문·취소, 응답 미확인 잠금과 새로고침, 확인창에서 정지.
- 모든 증권사 응답을 가로챈 가상 중계기로 검증했다. 실제 계좌 주문·체결이나 수익성은 검증하지 않았다.

실행: `npm run test:screener`, `npm run test:hts`, `npm run test:ui`, `npm run test:trading`. Playwright 설치가 필요하다. 앱 실행 자체에는 Node나 빌드가 필요 없다.


---

# 코드 지도 (자동 생성)

생성: `python tools/make_handoff.py`. 현재 UI와 보존된 이전 UI를 구분한다.

## partisan_investment.html

78줄


## app/rule.js

77줄

- `clean`: 19
- `sums`: 25
- `features`: 29
- `conds`: 38
- `trade`: 42
- `signal`: 63
- `waiting`: 68
- `check`: 70

## app/engine.js

208줄

- `normalize`: 11
- `indicators`: 19
- `context`: 38
- `recovery`: 71
- `analyze`: 89
- `segments`: 118
- `timeline`: 119
- `createPosition`: 120
- `manage`: 125
- `minuteAnalysis`: 147
- `sizeOrder`: 158
- `backtest`: 169
- `similarity`: 197

## app/app.js

685줄

- `now`: 10
- `notify`: 12
- `name`: 13
- `save`: 14
- `readRule`: 16
- `syncRule`: 17
- `load`: 18
- `log`: 27
- `db`: 28
- `cached`: 29
- `cache`: 30
- `bridge`: 35
- `installData`: 37
- `loadCode`: 45
- `loadMinutes`: 50
- `minuteEvidence`: 51
- `price`: 52
- `account`: 54
- `holdings`: 56
- `holding`: 60
- `brokerCash`: 61
- `equity`: 62
- `holdPos`: 64
- `heldPositions`: 67
- `activeAnalysis`: 68
- `currentAnalysis`: 69
- `entryCandidate`: 70
- `phaseBadge`: 75
- `watchRows`: 78
- `staffPicks`: 83
- `renderWatch`: 85
- `takeMeetings`: 89
- `extraScan`: 92
- `othersNow`: 93
- `renderOthers`: 94
- `saveTf`: 107
- `renderTf`: 108
- `view`: 111
- `loadTf`: 113
- `syncMinutes`: 118
- `changeTf`: 120
- `customTf`: 123
- `setEngine`: 124
- `chartOpts`: 125
- `renderPrice`: 126
- `renderChart`: 127
- `applyCfg`: 133
- `renderInd`: 134
- `indPanel`: 136
- `indOpen`: 138
- `indMenu`: 140
- `indStyle`: 141
- `indAction`: 147
- `renderFlow`: 156
- `renderDecision`: 157
- `select`: 172
- `page`: 173
- `getFreshQuote`: 174
- `inspect`: 176
- `addAgenda`: 177
- `evaluateCode`: 178
- `evaluateAll`: 193
- `renderHoldBoard`: 195
- `riskOf`: 197
- `renderPortfolio`: 198
- `toTicket`: 205
- `ticket`: 207
- `openAnnotation`: 208
- `renderLab`: 209
- `settingsDialog`: 213
- `refreshWatch`: 215
- `setMaster`: 216
- `runResearch`: 217
- `download`: 225
- `sanitizeNote`: 226
- `importFile`: 227
- `remembered`: 232
- `autoConnect`: 233
- `reconnect`: 235
- `connectDialog`: 236
- `loadScreener`: 305
- `saveScreener`: 306
- `saveUi`: 310
- `loadUi`: 311
- `renderScreener`: 313
- `cachedUniverse`: 323
- `scanMarket`: 324
- `renderScan`: 358
- `liveTick`: 374
- `refreshBars`: 387
- `liveStatus`: 388
- `liveFlush`: 391
- `livePoll`: 398
- `watchLink`: 406
- `aiCfg`: 416
- `aiView`: 417
- `aiFacts`: 418
- `aiOpen`: 430
- `aiShow`: 431
- `aiLoadNews`: 436
- `aiRun`: 437
- `staffFacts`: 447
- `themeSet`: 471
- `themeNews`: 472
- `aiPick`: 509
- `aiHide`: 515
- `askSave`: 516
- `sideTab`: 517
- `askSetup`: 518
- `askShow`: 519
- `askClear`: 523
- `askFacts`: 524
- `chartShot`: 530
- `askSplit`: 532
- `askRun`: 535
- `askUndoRun`: 547
- `askStream`: 549
- `talkPick`: 555
- `askSend`: 556
- `voiceToggle`: 576
- `sigFresh`: 582
- `sigStat`: 583
- `ruleSection`: 586
- `ruleTicket`: 592
- `ruleFacts`: 595
- `ruleLine`: 597
- `signalSection`: 600
- `sigFacts`: 603
- `runSignalReport`: 605
- `renderSigReport`: 612
- `sigParamsFill`: 622
- `sigParamsDialog`: 623
- `sigFormValues`: 624
- `sigPreview`: 625
- `brokerSync`: 628
- `tradeLines`: 633
- `updateTrade`: 638
- `clockTick`: 640
- `init`: 643
- `showVersion`: 650
- `checkUpdate`: 651
- `checkRemote`: 657
- `runUpdate`: 658

## app/chart.js

72줄

- `FlowChart`: 3

## app/worker.js

3줄


## app/screener.js

26줄

- `marketKey`: 4
- `universe`: 5
- `inspect`: 8
- `filter`: 18

## app/livescan.js

83줄

- `session`: 9
- `gap`: 11
- `fetchBars`: 23
- `LiveScan`: 28

## app/staff.js

412줄

- `parse`: 15
- `score`: 19
- `weigh`: 26
- `classify`: 31
- `autopsy`: 35
- `orders`: 37
- `questions`: 39
- `lessons`: 40
- `advise`: 42
- `planRun`: 50
- `create`: 60
- `post`: 68
- `report`: 69
- `nextBubble`: 72
- `place`: 73
- `paintFeed`: 74
- `say`: 78
- `savePlans`: 107
- `secretary`: 109
- `remind`: 113
- `voiceOf`: 121
- `callFace`: 126
- `dial`: 127
- `hangUp`: 132
- `company`: 141
- `paintDeal`: 148
- `paintChief`: 157
- `targets`: 162
- `openCard`: 165
- `paintOffice`: 166
- `paintDuty`: 168
- `dutySet`: 171
- `dutyPoll`: 173
- `news`: 175
- `scanned`: 180
- `render`: 181
- `runBrief`: 194
- `briefView`: 205
- `says`: 231
- `canDo`: 232
- `whoIs`: 233
- `did`: 234
- `tasks`: 236
- `dayOf`: 245
- `card`: 246
- `card0`: 247
- `found`: 252
- `decide`: 255
- `manager`: 261
- `byManager`: 262
- `managerBox`: 263
- `quickAi`: 265
- `stock`: 267
- `proxy`: 271
- `redo`: 280
- `lab`: 285
- `note`: 288
- `review`: 289
- `settle`: 293
- `load`: 294
- `paintAsk`: 296
- `paintProxy`: 298
- `reply`: 299
- `answer`: 300
- `autoSet`: 304
- `tallyBy`: 305
- `tally`: 306
- `autoStep`: 307
- `deskState`: 321
- `deskShow`: 322
- `deskAsk`: 323
- `runClaude`: 328
- `trialFacts`: 335
- `trial`: 337
- `run`: 339
- `deptFacts`: 391

## app/art.js

67줄

- `sun`: 7
- `light`: 14
- `dye`: 25
- `body`: 29
- `limbs`: 37
- `bend`: 42
- `foot`: 44
- `person`: 47
- `portrait`: 65

## app/furniture.js

78줄

- `shape`: 11
- `box`: 15
- `tube`: 17
- `cyl`: 18
- `monitor`: 26
- `build`: 68
- `bounds`: 76

## app/rooms.js

147줄

- `grid`: 52
- `beside`: 55
- `route`: 56
- `h`: 59
- `beat`: 68
- `stage`: 72
- `size`: 74
- `move`: 84
- `draw1`: 93
- `lights`: 95
- `screenArt`: 107
- `draw`: 114
- `show`: 130
- `create`: 137
- `room`: 142

## app/office.js

158줄

- `layout`: 7
- `plan`: 16
- `windowAt`: 54
- `ceiling`: 61
- `hang`: 66
- `pose`: 72
- `beat`: 76
- `engine`: 78
- `size`: 82
- `route`: 85
- `step`: 86
- `person`: 93
- `chairAt`: 95
- `deskAt`: 96
- `bubble`: 100
- `scene`: 102
- `draw`: 117
- `show`: 127
- `dress`: 137
- `create`: 142
- `room`: 149

## app/looks.js

48줄

- `base`: 29
- `pixels`: 31
- `create`: 37
- `paint`: 40

## app/hq.js

47줄

- `tree`: 13
- `svg`: 15
- `mix`: 45

## app/facade.js

58줄

- `hull`: 14
- `face`: 16
- `shade`: 17
- `create`: 18
- `build`: 21
- `sign`: 36
- `draw`: 42
- `loop`: 54

## app/cutaway.js

18줄

- `frame`: 7
- `mass`: 11
- `talk`: 15

## app/persona.js

37줄


## app/kpi.js

90줄

- `trades`: 8
- `judge`: 15
- `graded`: 39
- `skipped`: 41
- `measure`: 45
- `summary`: 54
- `create`: 56
- `seeTrend`: 62
- `rows`: 63
- `run`: 64
- `paint`: 78

## app/audit.js

61줄

- `check`: 11
- `create`: 45
- `paint`: 48
- `run`: 52
- `daily`: 54

## app/compare.js

53줄

- `strange`: 9
- `check`: 14
- `table`: 18
- `create`: 22
- `load`: 24
- `start`: 29
- `detail`: 40
- `paint`: 42

## app/study.js

114줄

- `simulate`: 10
- `account`: 16
- `stats`: 18
- `judge`: 24
- `join`: 35
- `parse`: 37
- `live`: 49
- `create`: 51
- `count`: 55
- `collect`: 57
- `calc`: 66
- `work`: 67
- `test`: 69
- `last`: 74
- `look`: 75
- `think`: 80
- `row`: 88
- `paint`: 92
- `show`: 101

## app/studyworker.js

16줄


## app/cost.js

38줄

- `sum`: 16
- `report`: 20
- `create`: 25
- `load`: 26
- `paint`: 27

## app/trend.js

35줄

- `create`: 13
- `paint`: 16
- `getNews`: 21
- `load`: 22
- `ask`: 23

## app/depts.js

132줄

- `clean`: 18
- `create`: 20
- `last`: 28
- `raise`: 34
- `cutaway`: 36
- `resting`: 40
- `bring`: 43
- `travel`: 45
- `grid`: 52
- `outside`: 60
- `facade`: 61
- `man`: 67
- `stocks`: 70
- `bar`: 71
- `talk`: 75
- `paint`: 78
- `put`: 79
- `meet`: 81
- `chat`: 92
- `manage`: 100
- `research`: 107
- `readAll`: 111
- `risk`: 115
- `check`: 118

## app/patrol.js

69줄

- `risks`: 9
- `signs`: 17
- `fresh`: 21
- `money`: 23
- `fund`: 25
- `fundText`: 29
- `fundRisks`: 30
- `Patrol`: 31

## app/briefing.js

71줄

- `figures`: 8
- `flowSum`: 14
- `riskFacts`: 19
- `stopFacts`: 22
- `parse`: 25
- `recent`: 31
- `scoutText`: 33
- `run`: 38
- `due`: 69

## app/evidence.js

29줄

- `split`: 7
- `check`: 11
- `candles`: 12
- `news`: 16
- `flow`: 20
- `gap`: 26
- `cards`: 27

## app/stafftalk.js

47줄

- `far`: 6
- `who`: 8
- `sound`: 24
- `stock`: 27
- `intent`: 32

## app/sync.js

36줄

- `list`: 10
- `merge`: 13
- `create`: 20
- `run`: 24

## app/texts.js

34줄

- `create`: 9
- `fix`: 13
- `walk`: 14
- `apply`: 16
- `save`: 17
- `bar`: 18
- `pick`: 19
- `open`: 25

## app/terminal.js

252줄

- `dueSoon`: 15
- `stats`: 16
- `accountView`: 24
- `live`: 31
- `paintAccount`: 38
- `liveBook`: 39
- `paintBook`: 40
- `render`: 41
- `ticketView`: 54
- `capView`: 72
- `capQty`: 81
- `loadCapacity`: 82
- `renderBook`: 92
- `loadBook`: 101
- `refresh`: 109
- `refreshOnce`: 110
- `confirm`: 125
- `updateConfirm`: 131
- `refPrice`: 132
- `estimate`: 133
- `validate`: 134
- `payload`: 152
- `describe`: 157
- `review`: 158
- `submit`: 169
- `stop`: 206
- `setSide`: 212
- `setCredit`: 213
- `prepare`: 215
- `amount`: 226
- `reset`: 227

## app/desk.js

94줄

- `fillDiff`: 6
- `cleanAlerts`: 12
- `PartisanDesk`: 14
- `load`: 18
- `paintFlags`: 24
- `paint`: 25
- `paintInfo`: 26
- `select`: 38
- `show`: 39
- `tick`: 42
- `tell`: 48
- `push`: 50
- `openAlerts`: 53
- `paintAlerts`: 54
- `addAlert`: 57
- `notice`: 60
- `orders`: 62
- `loadPnl`: 69
- `paintPnl`: 70
- `paintHist`: 72
- `loadHist`: 78
- `reset`: 81
- `status`: 83
- `facts`: 85

## app/cases.js

8줄


## app/style.css

311줄


## nh_bridge_core.py

4,717줄

- `_load_token`: 43
- `origin_allowed`: 76
- `_throttle`: 87
- `access_token`: 96
- `token_invalidate`: 120
- `nh_post`: 134
- `_num`: 167
- `_period_rows`: 178
- `_bars`: 192
- `nh_chart`: 204
- `nh_daily`: 217
- `nh_components`: 248
- `_krx_finder`: 278
- `krx_master`: 287
- `krx_caps`: 338
- `krx_sectors`: 394
- `_yahoo_chart`: 449
- `yahoo_days`: 456
- `read`: 459
- `market_index`: 491
- `market_quotes`: 511
- `market_breadth`: 536
- `breadth_of`: 584
- `market_us`: 607
- `one`: 613
- `_r2`: 639
- `staff_figures`: 643
- `staff_check`: 667
- `staff_stop`: 693
- `staff_flow_sum`: 706
- `news_search`: 723
- `news_top`: 759
- `_yt_get`: 794
- `yt_feed`: 800
- `yt_list`: 822
- `one`: 824
- `yt_find`: 836
- `yt_watch`: 867
- `_tg_token_ok`: 892
- `_tg_call`: 897
- `telegram_send`: 915
- `telegram_chat`: 923
- `_tg_poll`: 939
- `tg_start`: 968
- `tg_stop`: 982
- `ai_available`: 1010
- `_ask_claude`: 1019
- `_usage_read`: 1077
- `usage_tag`: 1093
- `usage_note`: 1100
- `add`: 1105
- `ai_usage`: 1133
- `GeminiBusy`: 1153
- `gemini_key`: 1157
- `_gemini_read`: 1161
- `_ask_gemini_any`: 1187
- `push`: 1192
- `_ask_gemini`: 1204
- `gemini_tts`: 1290
- `gemini_models`: 1344
- `_clean_history`: 1361
- `_claude_msgs`: 1378
- `_clean_image`: 1383
- `_ask`: 1393
- `ai_brief`: 1402
- `ai_test`: 1415
- `in_character`: 1478
- `settings_sync`: 1682
- `_staff_text`: 1728
- `_staff_read`: 1732
- `_staff_write`: 1747
- `staff_list`: 1757
- `staff_brief_add`: 1767
- `staff_add`: 1791
- `staff_trial`: 1833
- `staff_grade`: 1858
- `staff_settle`: 1872
- `staff_note`: 1906
- `ai_ask`: 1946
- `demo_daily`: 1980
- `_hash01`: 2012
- `demo_chart`: 2020
- `px`: 2045
- `Hub`: 2075
- `__init__`: 2078
- `add`: 2083
- `remove`: 2090
- `publish`: 2095
- `_tick_size`: 2114
- `_tick_msg`: 2121
- `_book_msg`: 2131
- `_notice_msg`: 2144
- `Targets`: 2153
- `__init__`: 2158
- `put`: 2162
- `Realtime`: 2181
- `__init__`: 2185
- `_fixed`: 2195
- `set_targets`: 2199
- `_connect`: 2207
- `_send_frame`: 2226
- `_fill`: 2240
- `_read_frame`: 2257
- `_reg`: 2282
- `_sync`: 2287
- `_on_message`: 2297
- `run`: 2318
- `DemoRealtime`: 2371
- `__init__`: 2375
- `set_targets`: 2380
- `run`: 2385
- `_state_path`: 2424
- `state_read`: 2438
- `state_write`: 2447
- `state_backup`: 2468
- `trade_available`: 2501
- `acct_mask`: 2505
- `_day_used`: 2509
- `_day_add`: 2518
- `nh_trade_post`: 2535
- `_msg`: 2555
- `_block`: 2562
- `trade_check_acct`: 2567
- `trade_status`: 2589
- `trade_log`: 2598
- `_updater`: 2604
- `update_check`: 2612
- `update_apply`: 2616
- `OrderUnknown`: 2631
- `_once`: 2638
- `_order_failed`: 2650
- `trade_order`: 2659
- `trade_cancel`: 2724
- `trade_modify`: 2740
- `_inquiry`: 2786
- `trade_capacity`: 2796
- `quote_book`: 2839
- `quote_info`: 2867
- `_rows`: 2902
- `quote_flow`: 2907
- `quote_trades`: 2926
- `trade_pnl`: 2942
- `trade_history`: 2971
- `trade_balance`: 3000
- `lot`: 3021
- `trade_orders`: 3036
- `_orders_of`: 3046
- `Handler`: 3064
- `_cors`: 3065
- `_json`: 3074
- `_guard`: 3083
- `do_OPTIONS`: 3092
- `do_GET`: 3097
- `_stream`: 3108
- `_ask_stream`: 3129
- `send`: 3137
- `do_POST`: 3156
- `log_message`: 3359
- `ExclusiveServer`: 3363
- `server_bind`: 3368
- `hidden_input`: 3375
- `_avg`: 3400
- `eng_indicators`: 3407
- `eng_context`: 3459
- `eng_recovery`: 3493
- `rule_clean`: 3533
- `rule_use`: 3554
- `rule_loose`: 3561
- `_sums`: 3565
- `_avg_at`: 3572
- `rule_crossed`: 3576
- `rule_features`: 3581
- `hi`: 3584
- `lo`: 3587
- `rule_conds`: 3609
- `add`: 3616
- `_rule_pass`: 3635
- `_rule_stop`: 3639
- `_rule_retest`: 3643
- `blocked`: 3647
- `rule_signal`: 3674
- `out`: 3680
- `rule_table`: 3695
- `eng_analyze`: 3706
- `sig_check`: 3745
- `staff_parse`: 3777
- `staff_score`: 3784
- `duty_session`: 3801
- `duty_universe`: 3815
- `duty_ai`: 3821
- `DutyStop`: 3825
- `Errand`: 3829
- `load`: 3833
- `Duty`: 3849
- `__init__`: 3852
- `begin`: 3858
- `run`: 3863
- `finish`: 3873
- `step`: 3880
- `_step`: 3887
- `load`: 3916
- `scan`: 3928
- `meet`: 3960
- `staff_meet`: 3988
- `get`: 3996
- `ask`: 4030
- `staff_duty`: 4061
- `NotionError`: 4101
- `__init__`: 4102
- `notion_call`: 4107
- `staff_weigh`: 4127
- `v`: 4129
- `staff_block`: 4136
- `staff_kind`: 4145
- `notion_issues`: 4161
- `_nt`: 4175
- `_nb`: 4182
- `_notion_day`: 4186
- `notion_props`: 4190
- `_notion_body`: 4205
- `notion_blocks`: 4220
- `notion_review`: 4245
- `notion_day_props`: 4253
- `notion_brief_props`: 4267
- `notion_brief_blocks`: 4276
- `notion_line`: 4295
- `chief_read`: 4306
- `chief_stock`: 4315
- `staff_chief`: 4323
- `FireError`: 4337
- `__init__`: 4338
- `phone_fire`: 4343
- `phone_rows`: 4362
- `phone_hide`: 4381
- `phone_body`: 4386
- `Notion`: 4401
- `__init__`: 4402
- `status`: 4410
- `read`: 4414
- `write`: 4422
- `call`: 4427
- `find`: 4431
- `make`: 4438
- `patch`: 4445
- `push`: 4455
- `sig`: 4481
- `step`: 4484
- `phone`: 4499
- `phone_save`: 4529
- `mark`: 4534
- `inbox`: 4549
- `take`: 4570
- `upload`: 4612
- `run`: 4657
- `main`: 4671

## 이전 버전

`partisan_legacy.html` 및 `docs/LEGACY_GUIDE.md`는 이전 구현이다. 이전 성과를 새 전략 성과로 해석하지 않는다.
