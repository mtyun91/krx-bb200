# 코드 지도 (자동 생성)

생성: `python tools/make_handoff.py`. 현재 UI와 보존된 이전 UI를 구분한다.

## partisan_investment.html

36줄


## app/signals.js (정밀 신호)
- `check(bars,i,settings)` 세 신호(BRK·PB·EXIT)의 조건별 충족·수치·진입·손절·목표
- `scan(bars,settings)` 차트 표시용 발생 목록 · `tradesFor` 신호별 거래 시뮬레이션 · `report(series,settings)` 성적표(앞 70%/뒤 30%)
- 화면 연결: app.js `signalSection`·`sigTicket`·`sigFacts`(AI 근거)·`runSignalReport`·`renderSigReport`, tvchart.js 표시, worker.js `type:'signals'`
- 시험: tests/signals.test.cjs

## app/indicators.js · app/realtime.js (차트 공용 지표 · 실시간)
- `DEFS` 지표 목록(기간·색·칸·계산) · `load/save/make` 설정 · `parseTf`·`baseOf`·`groupMinutes`·`groupDays`·`toStart` 봉 주기 · `applyMinute` 체결→분봉
- `LiveFeed` 스트림 수신·구독·재접속. app.js `liveTick`(반영)·`liveFlush`(0.5초마다 그리기)·`livePoll`(3초 조회)·`syncMinutes`(30초 보정)
- 중계기: `Targets`(기기별 구독 합치기), `_ask_stream`(/ai/ask 조각 답변), 목적 `lens_ask`, `LENS_ACTIONS`(차트 명령 형식), `_ask_gemini_any`(한도에 걸리면 다음 모델). 화면: app.js `askSend`·`askRun`(차트 명령)·`chartShot`(차트 그림)·`voiceToggle`, app/voice.js `VoiceTalk`
- 시험: tests/live.test.cjs

## app/engine.js

202줄

- `normalize`: 11
- `indicators`: 19
- `context`: 38
- `recovery`: 71
- `analyze`: 89
- `segments`: 119
- `timeline`: 120
- `createPosition`: 121
- `manage`: 126
- `minuteAnalysis`: 148
- `sizeOrder`: 159
- `backtest`: 169
- `similarity`: 197

## app/app.js

240줄

- `now`: 10
- `notify`: 11
- `name`: 12
- `save`: 13
- `load`: 14
- `log`: 21
- `db`: 22
- `cached`: 23
- `cache`: 24
- `bridge`: 26
- `installData`: 28
- `loadCode`: 35
- `loadMinutes`: 39
- `minuteEvidence`: 40
- `price`: 41
- `equity`: 42
- `activeAnalysis`: 43
- `currentAnalysis`: 44
- `entryCandidate`: 45
- `phaseBadge`: 50
- `renderWatch`: 51
- `renderChart`: 54
- `renderFlow`: 56
- `renderDecision`: 57
- `showMinuteSelection`: 72
- `select`: 73
- `page`: 74
- `getFreshQuote`: 75
- `inspect`: 77
- `addAgenda`: 78
- `evaluateCode`: 79
- `evaluateAll`: 94
- `renderPortfolio`: 95
- `openApproval`: 101
- `updateApproval`: 103
- `executeApproval`: 104
- `openAnnotation`: 112
- `renderLab`: 113
- `settingsDialog`: 117
- `refreshWatch`: 119
- `setMaster`: 120
- `runResearch`: 121
- `download`: 128
- `sanitizeNote`: 129
- `importFile`: 130
- `connectDialog`: 135
- `loadScreener`: 192
- `saveScreener`: 193
- `renderScreener`: 194
- `cachedUniverse`: 204
- `scanMarket`: 205
- `clockTick`: 232
- `init`: 235

## app/chart.js

59줄

- `FlowChart`: 2

## app/worker.js

3줄


## app/screener.js

26줄

- `marketKey`: 4
- `universe`: 5
- `inspect`: 8
- `filter`: 19

## app/terminal.js

119줄

- `render`: 8
- `refresh`: 21
- `confirm`: 36
- `updateConfirm`: 42
- `validate`: 43
- `review`: 57
- `submit`: 63
- `stop`: 94
- `prepare`: 100
- `amount`: 103
- `reset`: 104

## app/cases.js

8줄


## app/style.css

9줄


## nh_bridge_core.py

2,042줄

- `_load_token`: 40
- `origin_allowed`: 73
- `_throttle`: 84
- `access_token`: 93
- `token_invalidate`: 117
- `nh_post`: 131
- `_num`: 156
- `_period_rows`: 167
- `_bars`: 181
- `nh_chart`: 193
- `nh_daily`: 203
- `nh_components`: 221
- `_krx_finder`: 251
- `krx_master`: 260
- `krx_caps`: 311
- `krx_sectors`: 367
- `_yahoo_chart`: 422
- `market_index`: 429
- `market_quotes`: 462
- `news_search`: 487
- `news_top`: 522
- `_tg_token_ok`: 552
- `_tg_call`: 557
- `telegram_send`: 575
- `telegram_chat`: 583
- `_tg_poll`: 599
- `tg_start`: 628
- `tg_stop`: 642
- `ai_available`: 670
- `_ask_claude`: 679
- `_ask_gemini`: 713
- `gemini_tts`: 793
- `gemini_models`: 844
- `_clean_history`: 860
- `_claude_msgs`: 877
- `_ask`: 881
- `ai_brief`: 889
- `ai_test`: 902
- `ai_ask`: 1043
- `demo_daily`: 1069
- `_hash01`: 1101
- `demo_chart`: 1109
- `px`: 1134
- `Hub`: 1164
- `__init__`: 1167
- `add`: 1172
- `remove`: 1179
- `publish`: 1184
- `_tick_size`: 1203
- `_tick_msg`: 1210
- `_book_msg`: 1220
- `Realtime`: 1229
- `__init__`: 1233
- `set_targets`: 1243
- `_connect`: 1253
- `_send_frame`: 1272
- `_fill`: 1286
- `_read_frame`: 1303
- `_reg`: 1328
- `_sync`: 1333
- `_handle`: 1343
- `run`: 1357
- `DemoRealtime`: 1410
- `__init__`: 1414
- `set_targets`: 1419
- `run`: 1424
- `_state_path`: 1463
- `state_read`: 1477
- `state_write`: 1486
- `state_backup`: 1507
- `trade_available`: 1539
- `acct_mask`: 1543
- `_day_used`: 1547
- `_day_add`: 1556
- `nh_trade_post`: 1573
- `_msg`: 1593
- `_block`: 1600
- `trade_check_acct`: 1605
- `trade_status`: 1627
- `trade_log`: 1636
- `trade_order`: 1642
- `trade_cancel`: 1698
- `trade_balance`: 1714
- `trade_orders`: 1735
- `Handler`: 1754
- `_cors`: 1755
- `_json`: 1764
- `_guard`: 1773
- `do_OPTIONS`: 1782
- `do_GET`: 1787
- `_stream`: 1798
- `do_POST`: 1819
- `log_message`: 1969
- `ExclusiveServer`: 1973
- `server_bind`: 1977
- `hidden_input`: 1984
- `main`: 2005

## 이전 버전

`partisan_legacy.html` 및 `docs/LEGACY_GUIDE.md`는 이전 구현이다. 이전 성과를 새 전략 성과로 해석하지 않는다.
