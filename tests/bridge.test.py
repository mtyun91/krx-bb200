"""중계기 새 조회·통보 — 나무 PLUG 명세의 필드 이름으로 만든 가짜 응답만 사용 (외부 접속 없음)"""
import os, sys, json, tempfile, io, contextlib
os.environ.update(HOME=tempfile.mkdtemp(), NH_ACCT_NO="12345678901", NH_TRADE_ENV="live", BRIDGE_PORT="18999")
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import nh_bridge_core as B

calls = []
reply = {}


def fake(path, payload, cts="", base=None, retry=True):
    calls.append((path, payload["Input_0"]))
    r = reply[path]
    return (r(payload["Input_0"]) if callable(r) else r), ""


B.nh_trade_post = fake
Q, I = "/krstock/quote/v1/", "/krstock/inquiry/v1/"

# 웹소켓 등록은 체결·호가·통보를 합쳐 30건을 넘지 않음
T, codes = B.Targets(), [f"{i:06d}" for i in range(40)]
rt = B.Realtime()
assert {("d2", ""), ("d3", "")} <= rt.want, "계좌가 있으면 화면이 없어도 통보를 등록"
assert rt.set_targets(*T.put("a", codes, "000001")) == 30
for k in range(9):
    n = rt.set_targets(*T.put(f"c{k}", codes, f"00000{k}"))
    assert n <= 30, n
assert ("oc", "000000") in rt.want
# 파이썬 스레드 내부 이름과 겹치면 체결을 받을 때마다 죽음 (3.13 의 _handle)
import threading
base = set(dir(threading.Thread())) | set(vars(threading.Thread()))
for cls in (B.Realtime, B.DemoRealtime):
    own = {k for k in vars(cls) if not k.startswith("__")} | {k for k in vars(cls()) if k not in vars(threading.Thread())}
    assert not (own & base) - {"run", "daemon"}, (cls, own & base)
rt._on_message(json.dumps({"header": {"tr_cd": "oc", "tr_key": "005930"}, "body": {"price": "70000"}}))

# 통보: 계좌번호·원문이 화면에도 기록 창에도 나가지 않음
out, log = [], io.StringIO()
B.HUB.publish = out.append
with contextlib.redirect_stdout(log):
    rt._on_message(json.dumps({"header": {"tr_cd": "d2", "tr_type": "1", "rsp_cd": "00000", "rsp_msg": "정상"}, "body": {"tr_key": ["SECRETID"]}}))
    rt._on_message(json.dumps({"header": {"tr_cd": "d2", "tr_key": "SECRETID"}, "body": {"userid": "SECRETID", "accountno": "12345678901", "issuecd": "A005930", "concgty": "3"}}))
    rt._on_message(json.dumps({"header": {"tr_cd": "d3", "tr_key": ""}, "body": {"accountno": "12345678901", "issuecd": "005930"}}))
    rt._on_message(json.dumps({"header": {"tr_cd": "d2", "tr_key": ""}, "body": {"accountno": "99999999999", "issuecd": "005930"}}))
assert out == [{"type": "fill", "code": "005930"}, {"type": "order", "code": "005930"}], out
assert "SECRETID" not in log.getvalue() and "12345678901" not in log.getvalue()

# 종목 상태: VI 는 통합(UNT) 조회의 Output_2, 경보 코드는 명세 값
reply[Q + "currentPrice"] = {"Output_0": {"iem_cd": "005930", "stck_prpr": "70000", "lstn_stcn_unit0": "1000", "mrkt_alrm_code": "2", "short_over_code": "2", "invt_epmd_yn": "N",
                                         "sltr_yn": "N", "per": "12.5", "vi_antc_mxpr": "77000", "market1": "관리종목"}, "Output_2": {"vi_type_code": "1"}}
r = B.quote_info("005930")
assert calls[-1][1]["market_cd"] == "UNT" and [f["text"] for f in r["flags"]] == ["투자경고", "단기과열", "VI 발동"] and r["cap"] == 70_000_000 and r["notice"] == "관리종목"
reply[Q + "currentPrice"] = {"Output_0": {"mrkt_alrm_code": "0", "stck_prpr": "1"}, "Output_2": {"vi_type_code": "0"}}
assert B.quote_info("005930")["flags"] == []

reply[Q + "currentInvestor"] = {"Output_0": [{"bsop_date1": "20261221", "invest": "-1,200", "gigwan": "300", "person": "900", "program": "5"}, {"bsop_date1": "20261222", "invest": "10"}]}
r = B.quote_flow("005930")["items"]
assert r[0]["date"] == "20261222" and r[1]["foreign"] == -1200 and r[1]["inst"] == 300
reply[Q + "currentExecution"] = {"Output_0": [{"bsop_hour": "10:01:02", "stck_prpr": "100", "cntg_vol": "7", "askp": "100", "bidp": "99", "cttr": "98.5", "shnu_cntg_smtn": "5"}], "Output_1": [{"cttr": "101.5"}]}
r = B.quote_trades("005930")
assert r["power"] == 101.5 and r["items"][0]["qty"] == 7

reply[I + "realizedPnl"] = {"Output_0": {"sby_pls_amt": "-5000", "sdr_xps": "120", "pft_rt2": "-1.2"},
                            "Output_1": [{"iem_cd": "028050", "tdt_sll_qty": "3", "rzt_pls_amt": "-5000"}, {"iem_cd": "005930", "tdt_sll_qty": "0"}]}
r = B.trade_pnl()
assert r["pnl"] == -5000 and len(r["items"]) == 1
reply[I + "realizedPnl"] = {"rsp_msg": "조회 오류", "rsp_cd": "X"}
try:
    B.trade_pnl(); raise SystemExit("빈 응답을 0원으로 보이면 안 됨")
except RuntimeError as e:
    assert "조회 오류" in str(e)

# 기간 체결: 평일만, 지난 날은 보관하되 빈 날은 다시 조회
from datetime import datetime, timedelta
today = datetime.now(B.KST).date()
row = lambda q: {"Output_0": [{"itg_orr_no": "11", "iem_cd": "028050", "sby_dit_cd_nm": "매도", "tot_cns_qty": "3", "cns_avg_uit_pr": "27500", "cns_amt": "82500"}]} if q["orr_dt"] in some else {"rsp_msg": "내역 없음"}
days = [today - timedelta(days=i) for i in range(1, 15)]
work = [d.strftime("%Y%m%d") for d in days if d.weekday() < 5]
some = {work[0], work[1]}
reply[I + "dailyOrderExecution"] = row
q = {"from": work[-1], "to": work[0]}
calls.clear()
r = B.trade_history(q)
assert len(r["items"]) == 2 and r["items"][0]["date"] == work[0] and r["items"][0]["amount"] == 82500 and r["notes"] == ["내역 없음"], r
n = len(calls); assert n == len(work) and all(c[1]["ost_cns_dit"] == "1" for c in calls)
B.trade_history(q); assert len(calls) - n == len(work) - 2, "보관한 날은 다시 묻지 않음"
for bad in ({"from": "x", "to": "y"}, {"from": "20200101", "to": "20200110"}, {"from": (today - timedelta(days=60)).strftime("%Y%m%d"), "to": today.strftime("%Y%m%d")}):
    try:
        B.trade_history(bad); raise SystemExit("기간 확인 실패")
    except RuntimeError:
        pass
assert B.trade_orders()["items"] == []
assert not any("/order/" in c[0] for c in calls)

# 잔고: KRX 시세 기준, 빈 응답은 0원이 아니라 오류
reply[I + "balance"] = {"Output_0": {"dca": "1000"}, "Output_1": []}
assert B.trade_balance()["cash"] == 1000 and calls[-1][1]["qut_dit_cd"] == "KRX"
reply[I + "balance"] = {"rsp_msg": "점검 중"}
try:
    B.trade_balance(); raise SystemExit("빈 잔고를 0원으로 표시")
except RuntimeError as e:
    assert "점검 중" in str(e)

# 주문 결과: 접수 · 거부 확정 · 확인 불가 (모두 가짜 응답). 금액 한도 없음
B.trade_available = lambda: True
B.trade_check_acct = lambda: None
# 주문은 늘 켜져 있고, 정지는 다시 켤 때까지 파일로 남음
assert B.TRADE["armed"] or os.path.exists(B.STOP_FILE)
B.STOP_FILE = os.path.join(tempfile.mkdtemp(), "stop")
B.TRADE["armed"] = True
B.trade_arm(False)
assert not B.TRADE["armed"] and (B.DEMO or os.path.exists(B.STOP_FILE))
B.trade_arm(True)
assert B.TRADE["armed"] and not os.path.exists(B.STOP_FILE)
B.TRADE.update(armed=True, acct_ok=True)
BUY = "/krstock/order/v1/cashBuy"
o = lambda cid: {"code": "005930", "side": "BUY", "type": "LMT", "qty": 1, "price": 1000, "cid": cid}


def boom(err):
    def f(_):
        raise err
    return f


def result(resp, cid):
    reply[BUY] = resp
    try:
        return "ok" if B.trade_order(o(cid))["orderNo"] else "?"
    except B.OrderUnknown:
        return "unknown"
    except RuntimeError:
        return "rejected"


assert result({"Output_0": {"mkt_orr_no": "5"}}, "a") == "ok" and calls[-1][1]["rmt_mkt_cd"] == "KRX"
reply[BUY] = {"Output_0": {"mkt_orr_no": "50"}}; assert B.trade_order({**o("big"), "qty": 100000, "price": 100000})["amount"] == 10 ** 10, "금액 한도 없음"
n = len(calls)
assert result({"Output_0": {"mkt_orr_no": "6"}}, "a") == "unknown" and len(calls) == n, "같은 요청은 다시 보내지 않음"
assert result({"rsp_msg": "증거금 부족"}, "b") == "rejected"
assert result(boom(RuntimeError("HTTP 400: x")), "c") == "rejected"
assert result(boom(RuntimeError("HTTP 500: x")), "d") == "unknown"
assert result(boom(TimeoutError("t")), "e") == "unknown"
assert result({}, "f") == "unknown"

# 시세 조회는 한 번만 다시 시도
import urllib.request
tries = []


class Res(io.BytesIO):
    headers = {}


def flaky(req, timeout=0):
    tries.append(1)
    if len(tries) == 1:
        raise TimeoutError("t")
    return Res(b'{"rsp_cd":"00000","Output_1":[]}')


B.access_token = lambda: "t"
B.time.sleep = lambda s: None
urllib.request.urlopen = flaky
assert B.nh_post("/x", {})[0]["Output_1"] == [] and len(tries) == 2
urllib.request.urlopen = lambda req, timeout=0: (tries.append(1), boom(TimeoutError("t"))(0))
tries.clear()
try:
    B.nh_post("/x", {}); raise SystemExit("오류가 나야 함")
except RuntimeError:
    assert len(tries) == 2
# 직원 회의 기록: 저장·중복 방지·형식 검사, 깨진 파일은 덮어쓰지 않음
assert B.STAFF_FILE.startswith(os.environ["HOME"]) and B.staff_list() == {"items": [], "notes": [], "briefs": [], "mail": [], "cases": []}
meet = {"id": "m1", "at": "2026-11-05 09:40:00", "day": "20261105", "code": "111111", "name": "가상", "price": 100, "items": [{"who": "risk", "stance": "매수!", "conf": 9, "text": "x" * 9000}]}
B.staff_add(meet); B.staff_add(meet); B.staff_add({**meet, "id": "m2"})
got = B.staff_list()["items"]
assert [m["id"] for m in got] == ["m2", "m1"] and got[0]["items"][0]["stance"] == "" and got[0]["items"][0]["conf"] is None and len(got[0]["items"][0]["text"]) == 4000
for bad in (None, {}, {**meet, "id": "m3", "code": "../x"}, {**meet, "id": "m3", "day": "x"}):
    try:
        B.staff_add(bad); raise SystemExit("형식 오류가 나야 함")
    except RuntimeError:
        pass
# 대표 참석·근거·결정이 함께 남음
B.staff_add({**meet, "id": "q1", "boss": True, "sec": "x", "found": True, "brief": "요약", "qs": [{"who": "risk", "q": "몇 %?", "a": "5%"}, 3], "news": [{"title": "t", "at": "x", "key": "수주"}], "flow": [["20261105", 1, 2], ["x"]], "info": [["PER", 9]]})
q = B.staff_list()["items"][0]
assert q["qs"] == [{"who": "risk", "q": "몇 %?", "a": "5%"}] and "sec" not in q and q["found"] and q["news"][0]["key"] == "수주" and q["flow"] == [["20261105", 1, 2]] and q["info"] == [["PER", "9"]] and q["brief"] == "요약"
assert B.staff_note({"op": "decide", "meeting": "q1", "decision": {"side": "매수", "entry": 11060, "at": "2026-11-05 09:41"}})["items"][0]["decision"]["entry"] == 11060
# 대표가 까닭과 함께 확정한 것은 주문창을 열어도 남고, 뜻이 바뀌면 지워짐
_one = lambda: B.staff_list()["items"][0]
B.staff_note({"op": "talk", "meeting": "q1", "talk": [{"who": "boss", "side": "매수", "text": "눌림이 얕다", "at": "2026-11-05 16:00"}, {"who": "risk", "text": "10,200원 아래면 틀린 것"}, {"who": "몰라", "text": "x"}, 3]})
assert [x["who"] for x in _one()["talk"]] == ["boss", "risk"]
B.staff_note({"op": "decide", "meeting": "q1", "decision": {"side": "매수", "final": True, "why": "눌림이 얕다", "at": "2026-11-05 16:00"}})
B.staff_note({"op": "decide", "meeting": "q1", "decision": {"side": "매수", "entry": 11060, "at": "2026-11-06 09:41"}})
assert _one()["decision"] == {"side": "매수", "at": "2026-11-05 16:00", "entry": 11060, "stop": None, "target": None, "final": True, "why": "눌림이 얕다"} or _one()["decision"]["why"] == "눌림이 얕다", _one()["decision"]
assert "눌림이 얕다" in json.dumps(B.notion_decision(_one()), ensure_ascii=False) and B.Notion.fixed(_one()) == "매수|2026-11-05 16:00"
_day = lambda i, o, h, l, c: {"t": f"202611{i:02d}", "o": o, "h": h, "l": l, "c": c}
_dec = lambda at, side="매수": {"decision": {"side": side, "at": at, "final": True}}
_up = [_day(5, 90, 95, 89, 94), _day(6, 100, 105, 99, 104), _day(9, 104, 111, 103, 110)]
assert B.staff_path(_dec("2026-11-05 16:00"), _up, "20261109") == {"way": "오름", "ret": 10.0, "days": 2, "from": "20261106", "to": "20261109", "buy": 100}
assert B.staff_path(_dec("2026-11-05 16:00"), _up, "20261106") is None and B.staff_path(_dec("2026-11-05 16:00"), _up[:1], "20261109") is None
assert B.staff_path(_dec("2026-11-05 10:00"), _up, "20261109")["buy"] == 94 and B.staff_path(_dec("2026-11-06 08:30"), _up, "20261109")["buy"] == 100
assert B.staff_path(_dec("2026-11-05 16:00"), [*_up[:1], _day(6, 100, 111, 91, 100)], "20261109")["way"] == "내림", "같은 날 둘 다면 내린 것이 먼저"
assert "void" in B.staff_path(_dec("2026-11-05 16:00"), [*_up[:2], _day(9, 50, 51, 49, 50)], "20261109")
assert B.staff_path(_dec("2026-11-05 16:00"), [_up[0], *[_day(6 + i, 100, 101, 99, 101) for i in range(20)]], "20261130") == {"way": "오름", "ret": 1.0, "days": 20, "from": "20261106", "to": "20261125", "buy": 100}
B.staff_note({"op": "decide", "meeting": "q1", "decision": {"side": "관망", "at": "2026-11-06 09:50"}})
assert "final" not in _one()["decision"]
for bad in ({"op": "talk", "meeting": "q1"}, {"op": "decide", "meeting": "없음", "decision": {"side": "매수"}}, {"op": "decide", "meeting": "q1", "decision": {"side": "주문"}}):
    try:
        B.staff_note(bad); raise SystemExit("형식 오류가 나야 함")
    except RuntimeError:
        pass
with B._staff_lock:
    d = B._staff_read(); d["meetings"] = [x for x in d["meetings"] if x["id"] != "q1"]; B._staff_write(d)
# 채점: 회의 뒤 첫 종가 → 5거래일 뒤, 코스피와 비교
IDX = [{"t": f"202611{d:02d}", "c": 100 + k} for k, d in enumerate([4, 5, 6, 9, 10, 11, 12, 13])]
PX = [{"t": b["t"], "c": 200 + 4 * k} for k, b in enumerate(IDX)]
g = B.staff_grade(meet, PX, IDX, "20261112")
assert (g["from"], g["to"]) == ("20261105", "20261112") and g["ret"] == round((224 / 204 - 1) * 100, 2) and g["mkt"] == round((106 / 101 - 1) * 100, 2) and abs(g["ex"] - (g["ret"] - g["mkt"])) < .011
assert B.staff_grade(meet, PX, IDX, "20261111") is None, "확정되지 않은 종가로 채점하지 않음"
assert B.staff_grade({**meet, "at": "2026-11-05 15:35:00"}, PX, IDX, "20261113")["from"] == "20261106", "장 마감 뒤 회의는 다음 종가부터"
assert B.staff_grade({**meet, "day": "20261107", "at": "2026-11-07 10:00:00"}, PX, IDX, "20261130") is None
long = IDX + [{"t": f"202612{d:02d}", "c": 110} for d in range(1, 20)]
assert B.staff_grade(meet, PX[:3], long, "20261230") == {"void": "그 기간 종가 없음"} and B.staff_grade(meet, PX[:3], IDX, "20261113") is None
real_index = B.market_index; B.market_index = lambda sym, rng="": {"bars": IDX}
# 코스닥 종목은 코스닥 지수와 비교. 목록에 없으면 코스피
real_master = B.krx_master; B.krx_master = lambda: {"items": [["111111", "가", "코스피"], ["222222", "나", "코스닥"]]}
assert [B.staff_index(c) for c in ("111111", "222222", "999999")] == [("^KS11", "코스피"), ("^KQ11", "코스닥"), ("^KS11", "코스피")] and g["idx"] == "코스피"
# 자료에 없는 가격: 화면(app/staff.js strange·given)과 같은 답
odd_in = [["11,300원에서 10,250원 지지, 12500원 저항", {"현재가": 11300, "지지": 10250.4, "저항": "12,500"}], ["목표 13,000원, 다시 13,000원", {"현재가": 11300}], ["500원 오르고 거래대금 1,234억 원, 3만 원, 5000주", {}],
          ["정리\n- 선택: 매수 | 11300 | 9,900원 | 12500 | 5000주\n선택: 관망 | 0 | 0 | 0 | 대기", {"현재가": 11300}], ["13,000원", {"앞선의견": [{"직원": "차트", "내용": "13,000원"}, {"직원": "종목 발굴", "내용": "x"}]}], ["13,000원", {"앞선의견": "아직 없음 13,000"}]]
import subprocess
odd_js = json.loads(subprocess.run(["node", "-e", "const S=require('./app/staff.js');console.log(JSON.stringify(JSON.parse(require('fs').readFileSync(0)).map(([t,f])=>S.strange(t,S.given(f)))))"], input=json.dumps(odd_in), capture_output=True, text=True, check=True, cwd=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))).stdout)
assert odd_js == [B.staff_odd(*x) for x in odd_in] == [[], [13000], [], [9900, 12500], [13000], []], odd_js
asked = []
# 501~1000봉: 오래된 봉은 그날 한 번만 받고, 다음부터는 최근 500봉만. 새 봉이 생겨도 빈 날이 없어야 함
real_rows, pages, hist = B._period_rows, [], [{"bsop_date": str(20230000 + i), "stck_oprc": 100 + i, "stck_hgpr": 102 + i, "stck_lwpr": 99 + i, "stck_prpr": 101 + i, "vol": 10 + i} for i in range(1000, 1900)]
B._period_rows = lambda inp, count: (pages.append(count), (hist[::-1][:count], {"iem_nm": "가"}))[1]
want = B.nh_daily("111111", 720)["bars"]
hist = hist + [{**hist[-1], "bsop_date": "20239999", "vol": 7}]
again = B.nh_daily("111111", 720)["bars"]
assert pages == [720, 500] and len(want) == len(again) == 720 and again == want[1:] + [again[-1]] and again[-1]["v"] == 7
B.nh_daily("111111", 500), B.nh_daily("111111", 3000)
assert pages[2:] == [500, 3000]
B._OLD_BARS["111111"] = ("20000101", 720, B._OLD_BARS["111111"][2])
B.nh_daily("111111", 720)
assert pages[-1] == 720, "어제 기억한 봉은 쓰지 않음 (수정주가가 바뀔 수 있음)"
B._period_rows = real_rows
B.nh_daily = lambda code, n: (asked.append(code), {"bars": PX})[1]
r = B.staff_settle()
assert r["graded"] == 2 and asked == ["111111"] and all(m["grade"]["to"] == "20261112" for m in r["items"])
B.staff_add({**meet, "id": "odd1", "items": [{"who": "chart", "stance": "찬성", "conf": 3, "text": "x", "odd": [13000, "x"]}, {"who": "risk", "text": "y", "odd": []}]}); assert [o.get("odd") for o in B.staff_list()["items"][0]["items"]] == [[13000], None]
with B._staff_lock:
    d = B._staff_read(); d["meetings"] = [x for x in d["meetings"] if x["id"] != "odd1"]; B._staff_write(d)
assert B.staff_settle()["graded"] == 0 and asked == ["111111"], "이미 채점한 회의는 다시 묻지 않음"
B.staff_add({**meet, "id": "m5", "code": "222222"})
B.nh_daily = lambda code, n: boom(RuntimeError("시세 오류"))(0)
assert B.staff_settle()["failed"] == "시세 오류" and not B.staff_list()["items"][0].get("grade")
# AI 비교 시험: 따로 저장, 회의와 같은 기준으로 채점, 회의 목록에 섞이지 않음
B.nh_daily = lambda code, n: {"bars": PX} if code == "333333" else boom(RuntimeError("시세 오류"))(0)
T = {"id": "t1", "at": "2026-11-05 10:00:00", "day": "20261105", "code": "333333", "name": "가상감마", "price": 100, "앱키": "x", "runs": [{"ai": "claude-haiku-5-5", "ms": 900, "use": {"calls": 4, "usd": .01}, "items": [{"who": "lead", "stance": "찬성", "conf": 4, "text": "글", "odd": [99]}, {"who": "risk", "stance": "아무말", "conf": 9}]}]}
n = len(B.staff_list()["items"])
r = B.staff_trial(T)["trials"]
assert len(r) == 1 and "앱키" not in r[0] and [o["stance"] for o in r[0]["runs"][0]["items"]] == ["찬성", ""] and r[0]["runs"][0]["items"][1]["conf"] is None and r[0]["runs"][0]["items"][0]["odd"] == [99]
assert len(B.staff_trial(T)["trials"]) == 1 and len(B.staff_list()["items"]) == n and "trials" not in B.staff_list()
B.staff_settle()
assert B.staff_trial()["trials"][0]["grade"]["to"] == "20261112" and len(B.staff_list()["items"]) == n
for bad in ("x", {**T, "code": "../"}, {**T, "runs": 1}):
    try:
        B.staff_trial(bad); raise SystemExit("형식 오류가 나야 함")
    except RuntimeError:
        pass
# 업무 수첩: 교훈은 승인 전까지 적용 안 됨, 복기는 한 번만
r = B.staff_note({"op": "review", "meeting": "m1", "lessons": [{"who": "chart", "text": "가"}, {"who": "scout", "text": "나"}, {"who": "risk", "text": ""}]})
assert [(n["who"], n["on"], n["kind"]) for n in r["notes"]] == [("chart", False, "lesson")]
assert len(B.staff_note({"op": "review", "meeting": "m1", "lessons": [{"who": "chart", "text": "또"}]})["notes"]) == 1
nid = r["notes"][0]["id"]
assert B.staff_note({"op": "on", "id": nid, "text": "고친 교훈"})["notes"][0] == {**r["notes"][0], "on": True, "text": "고친 교훈"}
assert B.staff_note({"op": "boss", "who": "lead", "text": "짧게"})["notes"][0]["on"] is True
B.staff_add({**meet, "id": "m6"})
assert len(B.staff_list()["notes"]) == 2, "회의를 더해도 수첩은 그대로"
assert len(B.staff_note({"op": "delete", "id": nid})["notes"]) == 1
for bad in ({"op": "boss", "who": "x", "text": "a"}, {"op": "boss", "who": "lead", "text": " "}, {"op": "review", "meeting": "m5"}, {"op": "?"}):
    try:
        B.staff_note(bad); raise SystemExit("오류가 나야 함")
    except RuntimeError:
        pass
# 1.67 기록(수첩 없음)도 그대로 읽음
old = json.load(open(B.STAFF_FILE)); old.pop("notes"); json.dump({**old, "version": 1}, open(B.STAFF_FILE, "w"))
assert B.staff_list()["notes"] == [] and len(B.staff_list()["items"]) == 4
# 상시 근무: 장 마감 뒤 조건검색 → 품질 높은 순으로 모두 회의. 주문 함수는 부르지 않음
from datetime import datetime
import subprocess
os.remove(B.STAFF_FILE)
at = lambda s: datetime.strptime(s, "%Y%m%d %H:%M").replace(tzinfo=B.KST)
assert [B.duty_session(at(x)) for x in ("20261105 08:49", "20261105 08:50", "20261105 15:39", "20261105 15:40", "20261107 12:00", "20261109 07:00")] == ["20261104", None, None, "20261105", "20261106", "20261106"]
rows = json.loads(subprocess.check_output(["node", "-e", "process.argv=['node','x'];const l=console.log;console.log=()=>{};const {fixtures}=require('./tests/engine.test.cjs');l(JSON.stringify(fixtures(701)))"], cwd=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))).decode().strip().splitlines()[-1])
KEY = rows[-1]["t"]
D0 = at(KEY + " 16:00") if at(KEY + " 16:00").weekday() < 5 else None
assert D0
B._last_call = 0
names = [["000001", "가", "코스피"], ["000002", "나", "코스닥"], ["000003", "정지", "코스피"], ["000004", "무신호", "코스피"], ["000005", "KODEX 200", "ETF"], ["000006", "오류", "코스피"], ["000007", "다", "코스피"]]
B.krx_master = lambda: {"items": names}
flat = [{**b, "o": 100, "h": 101, "l": 99, "c": 100} for b in rows]
loads, counts, asks, orders, real_ask = [], [], [], [], B.ai_ask


def daily(code, n):
    loads.append(code)
    counts.append((code, n))
    if code == "000006":
        raise RuntimeError("없음")
    return {"bars": rows[:-1] if code == "000003" else flat if code == "000004" else rows, "quote": {}}


real_daily = daily
daily = lambda code, n: (lambda r: {**r, "bars": r["bars"][-n:]})(real_daily(code, n))
B.nh_daily = daily
B.news_search = lambda q, n: [{"title": "가상 뉴스", "source": "가상", "at": 1793000000000}]
B.quote_info = lambda c: {"flags": [], "cap": 1e12, "sector": "가상", "per": 1, "pbr": 1, "creditRate": 1}
B.quote_flow = lambda c: boom(RuntimeError("x"))(0)
for k in [k for k in dir(B) if k.startswith("trade_") and callable(getattr(B, k))]:
    setattr(B, k, lambda *a, _k=k, **kw: orders.append(_k))
work = []
B.ai_ask = lambda purpose, facts, q, provider, key, model: (asks.append((purpose, facts)), work.append(B.DUTY.work), {"text": "의견: 찬성 · 확신 4\n글", "model": "m"})[2]
duty = B.Duty()
assert duty.step(D0) == 30 and not loads, "켜기 전에는 아무것도 하지 않음"
B.duty_ai = lambda p: False
try:
    B.staff_duty({"on": True}); raise SystemExit("AI 키 없이 켜지면 안 됨")
except RuntimeError as err:
    assert "AI 키" in str(err)
B.duty_ai = lambda p: True
r = B.staff_duty({"on": True, "minValue": 0, "view": "지지 우선", "signal": {"brkLook": 30, "x": 1}, "rule": {**B.RULE_BASE, "vol": 2, "x": 1, "drop": 999}})["duty"]
assert r["on"] and "limit" not in r and r["minValue"] == 0 and r["provider"] == "gemini"
assert B._staff_read()["duty"]["signal"] == {"brkLook": 30.0}
assert B._staff_read()["duty"]["rule"] == {**B.RULE_BASE, "vol": 2, "drop": 90}, "범위 밖은 자르고 모르는 값은 버림"
assert B.staff_duty({"rule": B.RULE_BASE})["duty"]["on"] and B._staff_read()["duty"]["rule"] == B.RULE_BASE, "켜 둔 채로 기준만 바꿈"
B.staff_note({"op": "boss", "who": "chart", "text": "지시"})
assert duty.step(at(KEY + " 10:00")) == 30 and not loads and duty.status == "장 마감 뒤 시작", "장중에는 조회하지 않음"
real_duty, B.DUTY, seen_work = B.DUTY, duty, set()
for _ in range(20):
    duty.step(D0)
    x = B.staff_duty({})["duty"]
    seen_work.add(x["phase"])
    assert 0 <= x["progress"] <= 1
# 사무실 화면: 실제로 하는 일만 알림
assert seen_work == {"scan", "meet", ""} and duty.work is None
assert [(w["who"], w["said"]) for w in work][1] == ("flow", {"scout": "찬성", "chart": "찬성"}) and len(work[3]["said"]) == 4
B.DUTY = real_duty
got = B.staff_list()["items"]
assert [n for c, n in counts if c == "000004"] == [500] and [n for c, n in counts if c == "000001"] == [500, 720, 720], "맞을 수 있는 종목만 더 받음"
assert loads.count("000006") == 2 and "000005" not in loads 
assert len(got) == 3 and got[-1]["auto"] == KEY and got[-1]["code"] == "000001" and [o["stance"] for o in got[-1]["items"]] == ["찬성"] * 5, "찾은 종목은 모두 회의"
assert len(asks) == 12 and [a[0] for a in asks[:4]] == ["staff_chart", "staff_flow", "staff_risk", "staff_lead"]
chart, flow, risk, lead = [a[1] for a in asks[:4]]
assert chart["업무수첩"]["대표지시"] == ["지시"] and "뉴스" not in chart and chart["매매기준"]["매수신호"] == "상단 돌파" and not chart["매매기준"]["안맞는조건"] and list(chart["이탈신호"]) == ["추세 이탈"] and chart["내관점"] == "지지 우선"
assert flow["투자자순매수"] == "받지 못함" and flow["뉴스"][0].startswith("2026-10-2") and "최근30봉" not in flow
assert len(risk["앞선의견"]) == 3 and len(lead["직원의견"]) == 4 and lead["직원성적"]["차트"] == "표본 부족" and "보지 않음" in lead["보유"]
json.dumps(lead)
d = B.staff_duty({})["duty"]
assert d["last"] == f"{KEY[4:6]}.{KEY[6:]} 포착 3 · 준비 0 · 회의 3 · 조회 실패 1" and d["count"] == 3
n = len(loads)
assert B.Duty().step(D0) == 60 and len(loads) == n, "끝난 거래일은 중계기를 다시 켜도 반복하지 않음"
# 준비 종목: 넘은 종목 회의가 끝나면 가까운 순으로 이어서 회의하고 채점에서는 뺌
_ready, _save = B.rule_ready, B._staff_read()
B.rule_ready = lambda bars, i, rule=None: {"ok": True, "near": True, "met": 5, "n": 5, "miss": [], "left": 1.0, "atr": .5, "px": 100.0, "vol": 1e6}
st = B._staff_read(); st["duty"]["done"] = ""; B._staff_write(st)
duty = B.Duty()
for _ in range(40):
    if duty.step(D0) == 60:
        break
_prep = [m for m in B.staff_list()["items"] if m.get("prep")]
assert 1 <= len(_prep) <= B.PREP_MEET and "준비 " in B.staff_duty({})["duty"]["last"], (len(_prep), B.staff_duty({})["duty"]["last"])
assert any("준비단계" in a[1] for a in asks), "직원이 준비단계임을 앎"
assert B.staff_score([{**m, "grade": {"from": m["day"], "ex": 5}} for m in _prep], "chart") == "표본 부족"
B.rule_ready = _ready; B._staff_write(_save)
# 최근 7일 안에 회의한 종목은 건너뜀 · AI가 계속 막히면 세 번 뒤 그날은 그만 · 근무를 끄면 회의를 남기지 않음
st = B._staff_read(); st["duty"].update(done=""); st["meetings"] = st["meetings"][-1:]; st["meetings"][0]["day"] = KEY; B._staff_write(st)
B.ai_ask = lambda *a: boom(RuntimeError("한도"))(0)
duty = B.Duty()
waits = [duty.step(D0) for _ in range(12)]
assert waits.count(600) == 2 and "중단: 한도" in B.staff_duty({})["duty"]["last"] and len(B.staff_list()["items"]) == 1
st = B._staff_read(); st["duty"]["done"] = ""; B._staff_write(st)
B.ai_ask = lambda *a: (B.staff_duty({"on": False}), {"text": "의견: 찬성", "model": "m"})[1]
duty = B.Duty()
for _ in range(12):
    duty.step(D0)
assert len(B.staff_list()["items"]) == 1 and not B.staff_duty({})["duty"]["on"]
# 휴장이면 회의 없이 끝 · 시세가 끊기면 기다렸다가 이어서
B.staff_duty({"on": True, "minValue": 0})
B.krx_master = lambda: {"items": [[f"{k:06d}", "가", "코스피"] for k in range(40)]}
B.nh_daily = lambda c, n: {"bars": rows[:-1], "quote": {}}
duty = B.Duty()
for _ in range(31):
    duty.step(D0)
assert B.staff_duty({})["duty"]["last"].endswith("휴장")
st = B._staff_read(); st["duty"]["done"] = ""; B._staff_write(st)
B.nh_daily = lambda c, n: boom(RuntimeError("끊김"))(0)
duty = B.Duty()
assert [duty.step(D0) for _ in range(5)][-1] == 300 and "시세 연결 대기" in duty.status and len(duty.todo) == 40
assert orders == [], "상시 근무는 주문·계좌 함수를 부르지 않음"
B.ai_ask = real_ask
open(B.STAFF_FILE, "w").write("{broken")
try:
    B.staff_add({**meet, "id": "m4"}); raise SystemExit("깨진 파일 오류가 나야 함")
except RuntimeError:
    assert open(B.STAFF_FILE).read() == "{broken"
# 직원별 지시가 모두 있고 실제로 전달됨
seen = []
B._ask = lambda provider, system, prompt, *a, **k: (seen.append(system), ("의견: 중립 · 확신 2\n가", "m", ""))[1]
for who in ("chart", "flow", "risk", "lead"):
    assert B.ai_ask("staff_" + who, {"종목": "가상"}, "", "gemini", "", "")["text"].startswith("의견: 중립")
assert len(set(seen)) == 4 and all("의견: 찬성 · 확신 3" in x for x in seen)
n = len(seen)
# 주제 회의: 제목과 전문 직원까지 남고, 보유 종목이 들어간 회의는 노션에 올리지 않음
_t = {"id": "topic-1", "kind": "topic", "title": "시장 분석", "day": "20261105", "at": "2026-11-05 10:00:00", "items": [{"who": "value", "stance": "긍정", "text": "가"}, {"who": "lead", "stance": "중립", "text": "나"}, {"who": "x", "text": "다"}]}
_old = (B._staff_read, B._staff_write)
_box = {"meetings": [], "notes": [], "briefs": []}
B._staff_read, B._staff_write = lambda: _box, lambda d: None
assert B.staff_brief_add(_t) and B.staff_brief_add({**_t, "id": "topic-2", "title": "보유 점검", "private": True})
_r = next(x for x in _box["briefs"] if x["id"] == "topic-1")
assert [o["who"] for o in _r["items"]] == ["value", "lead"] and _r["title"] == "시장 분석" and _box["briefs"][0]["private"] is True
assert "시장 분석" in str(B.notion_brief_props(_r)["제목"]) and "기업 분석" in str(B.notion_brief_blocks(_r))
B._staff_read, B._staff_write = _old
# 부서 비율 판정: 기술 60 · 리서치 20 · 리스크 20. 화면(JS)과 모든 의견 조합에서 같아야 함
import itertools
combo = [{"way": 2, **({"block": "정리매매"} if bl else {}), "items": [{"who": w, "stance": st, "conf": cf} for w, st, cf in (("scout", a, None), ("chart", b, c1), ("flow", c, 3), ("risk", d, 4), ("lead", e, 3)) if st]}
         for a, b, c1, c, d, e, bl in itertools.product(("찬성", "중립"), ("찬성", "중립", "반대"), (2, 4), ("찬성", "중립", "반대", ""), ("찬성", "반대", ""), ("찬성", "중립", "반대", ""), (0, 1))]
pairs = [{"종목상태": "투자경고", "손절계산": {}}, {"종목상태": "투자유의, 정리매매", "손절계산": {}}, {"종목상태": "없음", "손절계산": "지지 아래이거나 지지를 계산하지 못함"}]
pairs += [{"종목상태": "없음", "손절계산": "지지를 계산하지 못함", "리스크점검": {"5일선거리%": g}} for g in (1.2, -1.2)]   # 5일선 위면 5일선이 나올 자리
js = json.loads(subprocess.run(["node", "-e", "const S=require('./app/staff.js');let s='';process.stdin.on('data',x=>s+=x).on('end',()=>{const [c,p]=JSON.parse(s);console.log(JSON.stringify([c.map(m=>[S.classify(m),S.weigh(m.items)]),p.map(S.block)]))})"], input=json.dumps([combo, pairs]), capture_output=True, text=True, check=True).stdout)
assert js == [[[B.staff_kind(m), B.staff_weigh(m["items"])] for m in combo], [B.staff_block(f) for f in pairs]] and js[1] == ["", "정리매매", "손절가를 정할 수 없음", "", "손절가를 정할 수 없음"]
V = lambda *st, **k: B.staff_kind({"way": 2, "items": [{"who": w, "stance": s, "conf": 4} for w, s in zip(("scout", "chart", "flow", "risk", "lead"), st)], **k})
assert [V("찬성", "찬성", "중립", "반대", "찬성"), V("찬성", "찬성", "반대", "반대", "찬성"), V("중립", "중립", "찬성", "찬성", "찬성"), V("중립", "반대", "중립", "중립", "중립"), V("찬성", "찬성", "찬성", "찬성", "찬성", block="정리매매")] == ["괜찮음", "지켜보기", "지켜보기", "제외", "제외"], "리스크 반대 하나로는 막지 못하고, 기술 근거 없이 괜찮음이 되지 않음"
# 노션 회의록: 제목 · 분류 · 한 번만 올리기 · 결정과 복기 이어 적기 (가짜 노션)
def M(id, code, name, st, **k):
    return {"id": id, "at": k.pop("at", "2026-11-05 09:40:00"), "day": "20261105", "code": code, "name": name, "price": 100, "items": [{"who": w, "stance": s, "conf": 4, "text": t, "model": "", "error": "", "notes": []} for w, s, t in zip(("chart", "flow", "risk", "lead"), st, ("가", "나\n뉴스: 1 | 호재 | 4", "다", "결론\n선택: 매수 | 100 | 90 | 120 | 눌림"))], **k}
assert [B.staff_kind(M("x", "1", "", st)) for st in (("찬성", "중립", "중립", "찬성"), ("찬성", "찬성", "반대", "찬성"), ("찬성", "중립", "중립", "중립"), ("반대", "반대", "중립", "찬성"), ("찬성", "찬성", "찬성", "반대"))] == ["괜찮음", "지켜보기", "지켜보기", "제외", "제외"], "app/staff.js classify 와 같은 결과"
sent, pages, fail, box = [], {}, [], []
def nt(method, path, body=None):
    sent.append((method, path, body))
    if fail:
        raise fail.pop()
    if path == "search":
        return {"results": [{"id": "ds", "title": [{"plain_text": "파르티잔 회의록"}]}]}
    if path.endswith("/query") and "and" in body["filter"]:
        sent.pop()
        assert body["filter"]["and"][0]["select"]["equals"] == "비서실장"
        return {"results": [r for r in box if r["properties"]["처리"]["select"]["name"] == "대기"]}
    if path.startswith("pages/box"):
        next(r for r in box if "pages/" + r["id"] == path)["properties"]["처리"] = body["properties"]["처리"]
        return {}
    if path.endswith("/query"):
        k = body["filter"]["rich_text"]["equals"]
        return {"results": [{"id": pages[k]}] if k in pages else []}
    if path == "pages":
        k = body["properties"]["회의번호"]["rich_text"][0]["text"]["content"]
        pages[k] = "p-" + k
        return {"id": pages[k]}
    return {}
B.notion_call, B.time.sleep = nt, lambda s: None
B.NOTE_BOOK.call = lambda *a: nt(*a)
# 승인한 IT부 제안: 제안함에 승인으로 올리고, 같은 제목은 두 장 만들지 않음
got = []; had = []; shelf = [{"id": "ds-it", "title": [{"plain_text": "IT부 제안함"}]}]
def it(method, path, body=None):
    got.append((method, path, body))
    return {"results": shelf} if path == "search" else {"results": had} if path.endswith("/query") else {}
keep, B.NOTE_BOOK.call = B.NOTE_BOOK.call, it; os.environ["NOTION_TOKEN"] = "ntn_FAKE"
P = {"version": "2.2", "kind": "grow", "title": "가상 제안", "why": "까닭", "size": "큼"}
assert B.NOTE_BOOK.propose(P)["ok"]; pr = got[-1][2]["properties"]
assert got[-1][:2] == ("POST", "pages") and pr["상태"]["select"]["name"] == "승인" and pr["종류"]["select"]["name"] == "새 기능" and pr["드는 일"]["select"]["name"] == "큼"
had.append({"id": "old"}); B.NOTE_BOOK.propose(P); assert got[-1] == ("PATCH", "pages/old", {"properties": {"상태": {"select": {"name": "승인"}}}})
for bad in ({**P, "kind": "order"}, {**P, "title": ""}):
    try: B.NOTE_BOOK.propose(bad); raise SystemExit("막아야 함")
    except RuntimeError: pass
shelf.clear()
try: B.NOTE_BOOK.propose(P); raise SystemExit("알려야 함")
except RuntimeError as e: assert "연결을 추가" in str(e)
B.NOTE_BOOK.call = keep
os.environ["NOTION_TOKEN"] = "ntn_FAKE"
with B._staff_lock:
    d = {"version": 2, "notes": []}; d["meetings"] = [M("b", "222222", "코스,B", ("중립",) * 4, at="2026-11-05 10:10:00"), M("a", "028050", "삼성E&A", ("찬성", "찬성", "중립", "찬성"), sec=True, brief="요약", news=[{"title": "대형 수주", "source": "신문", "at": 1, "link": "https://e.com", "key": "수주"}, {"title": "x", "source": "y", "at": 1, "link": "javascript:1"}])]; B._staff_write(d)
fail.append(B.NotionError(0, "끊김")); assert B.NOTE_BOOK.step() == 60 and B.NOTE_BOOK.status()["error"] == "끊김" and not pages
sent.clear(); B.NOTE_BOOK.step()
made = [b["properties"]["제목"]["title"][0]["text"]["content"] for m, p, b in sent if p == "pages"]
assert made == ["2026-11-05 · 삼성E&A · 수주 · 괜찮음", "2026-11-05 · 삼성E&A(수주)", "2026-11-05 · 코스,B · 지켜보기"], made
last = [b for m, p, b in sent if p == "pages/p-day-20261105"][-1]["properties"]
assert last["제목"]["title"][0]["text"]["content"] == "2026-11-05 · 삼성E&A(수주), 코스,B" and [x["name"] for x in last["종목"]["multi_select"]] == ["삼성E&A", "코스 B"]
text = json.dumps([b for m, p, b in sent if p == "pages"][0], ensure_ascii=False)
assert "매수 · 가격 100 · 손절 90" in text and "뉴스: 1" not in text and "javascript" not in text and "https://e.com" in text
sent.clear(); B.NOTE_BOOK.step(); assert sent == [], "올린 회의는 다시 보내지 않음"
with B._staff_lock:
    d = B._staff_read(); d["meetings"][1].update(decision={"side": "매수"}, grade={"from": "20261105", "ret": -3.0, "mkt": 1.0, "ex": -4.0}, review={"miss": "늦게 샀다", "next": "눌림"}); B._staff_write(d)
B.NOTE_BOOK.step(); assert [(m, p) for m, p, b in sent] == [("PATCH", "pages/p-a"), ("PATCH", "blocks/p-a/children")] and sent[0][2]["properties"]["결과"]["select"]["name"] == "코스피보다 내림" and "늦게 샀다" in json.dumps(sent[1][2], ensure_ascii=False)
sent.clear(); os.remove(B.NOTION_FILE); B.NOTE_BOOK.step(); assert not [1 for m, p, b in sent if p == "pages"], "기록 파일이 없어도 두 장을 만들지 않음"
assert "ntn_FAKE" not in open(B.NOTION_FILE).read()
# 전체 회의: 자동은 하루 하나 · 회사 자금과 일정은 노션에 올리지 않음
BR = {"id": "brief-1", "kind": "pre", "day": "20261105", "at": "2026-11-05 08:10:00", "auto": True, "usDay": "20261104", "items": [{"who": "lead", "stance": "긍정", "text": "미국 증시 한 줄\n- 반도체 강세"}, {"who": "risk", "stance": "이상함", "text": "x"}, {"who": "hacker", "text": "x"}],
      "focus": [{"name": "삼성E&A", "issue": "수주", "why": "이유"}], "market": [["미국 지수", "S&P500", 5000, 1.2], ["깨짐"]], "news": [{"title": "뉴욕증시", "source": "신문", "link": "https://e.com/n"}], "own": [{"who": "risk", "text": "순자산 비밀금액"}]}
assert B.staff_brief_add(BR) and not B.staff_brief_add({**BR, "id": "brief-2"}) and B.staff_brief_add({**BR, "id": "brief-3", "auto": False}) and not B.staff_brief_add({**BR, "id": "brief-3", "auto": False})
kept = B.staff_list()["briefs"]; assert [b["id"] for b in kept] == ["brief-3", "brief-1"] and [o["who"] for o in kept[0]["items"]] == ["lead", "risk"] and kept[0]["items"][1]["stance"] == "" and len(kept[0]["market"]) == 1 and kept[0]["own"]
sent.clear(); B.NOTE_BOOK.step(); up = [b for m, p, b in sent if p == "pages"]; raw = json.dumps(up, ensure_ascii=False)
assert len(up) == 2 and up[0]["properties"]["제목"]["title"][0]["text"]["content"] == "2026-11-05 · 장 전 회의 · 삼성E&A(수주)" and up[0]["properties"]["구분"]["select"]["name"] == "장 전 회의" and "비밀금액" not in raw and "반도체 강세" in raw and "S&P500 +1.20%" in raw
sent.clear(); B.NOTE_BOOK.step(); assert sent == [] and B.NOTE_BOOK.left == 0
try: B.staff_brief_add({**BR, "kind": "x"}); assert 0
except RuntimeError: pass
# 화면과 중계기의 계산값이 같음
import subprocess
bars = B.demo_daily("005930", 300)["bars"]; fl = [{"foreign": f, "inst": i, "vol": 1000} for f, i in ((10, -5), (20, -7), (5, 0), (-3, 8), (1, 1), (9, 9))]
js = json.loads(subprocess.run(["node", "-e", "const B=require('./app/briefing.js');let s='';process.stdin.on('data',x=>s+=x).on('end',()=>{const d=JSON.parse(s),f=B.figures(d.bars),c=d.bars.at(-1).c;console.log(JSON.stringify([f,B.flowSum(d.fl),B.stopFacts(c,c*.93,c*1.2,f),B.stopFacts(c,c*1.1,0,f)]))})"], input=json.dumps({"bars": bars, "fl": fl}), capture_output=True, text=True, check=True, cwd=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))).stdout)
c, f = bars[-1]["c"], B.staff_figures(bars); py = [f, B.staff_flow_sum(fl), B.staff_stop(c, c * .93, c * 1.2, f), B.staff_stop(c, c * 1.1, 0, f)]
assert js == py, (js, py)
assert js[1]["외국인연속일"] == 3 and js[1]["기관연속일"] == -2 and js[1]["외국인5일합"] == 33
# 리스크 점검(5일선 이격·20일선·배열·거래량): 화면과 같고, 걸리는 것이 맞게 나옴
def shape(closes, vols): return [{"o": c, "h": c * 1.01, "l": c * .99, "c": c, "v": v} for c, v in zip(closes, vols)]
up, dn, flat = [1000 + 3 * i for i in range(80)], [2000 - 8 * i for i in range(80)], [1000] * 80
cases = [[bars, 55.5], [shape(up, [1000] * 80), 100], [shape(up[:-1] + [up[-2] * 1.25], [1000] * 80), 100], [shape(dn, [1000] * 75 + [400] * 5), 12], [shape(flat, [0] * 80), None], [shape(up[:40], [1] * 40), 9]]
js = json.loads(subprocess.run(["node", "-e", "const B=require('./app/briefing.js');let s='';process.stdin.on('data',x=>s+=x).on('end',()=>console.log(JSON.stringify(JSON.parse(s).map(([b,v])=>B.riskFacts(b,v)))))"], input=json.dumps(cases), capture_output=True, text=True, check=True).stdout)
assert js == [B.staff_check(b, v) for b, v in cases], js
assert [x.get("걸리는것") for x in js[1:]] == [[], ["5일선에서 멂"], ["5일선 아래", "20일선 아래", "역배열", "거래량이 그전보다 적음", "거래대금 적음"], [], None] and js[1]["배열"] == "정배열", js
# 미국 자료: 일부가 막혀도 나머지는 줌
def yahoo(sym, rng, iv):
    if sym == "XLK": raise OSError("막힘")
    t0 = 1761917400; return {"meta": {"gmtoffset": -18000}, "timestamp": [t0 + i * 86400 for i in range(30)], "indicators": {"quote": [{k: [100 + i for i in range(30)] for k in ("open", "high", "low", "close", "volume")}]}}
old_naver, B.naver_index = B.naver_index, lambda s, count=12: []
old_demo, old_y, B.DEMO, B._yahoo_chart = B.DEMO, B._yahoo_chart, False, yahoo
us = B.market_us()
# 지수 일봉에서 전 거래일이 비어 오면 분봉으로 채우고, 못 채우면 그날을 알림. 이틀 전과 견주지 않음
def hole(fill):
    at = lambda day, h=0: int(datetime(2026, 11, day, h, tzinfo=timezone.utc).timestamp())
    def get(sym, rng, iv):
        if iv == "5m":
            if not fill: raise OSError("막힘")
            return {"meta": {}, "timestamp": [at(11, 1), at(11, 2), at(11, 3), at(12, 1)], "indicators": {"quote": [{"open": [101, 103, None, 1], "high": [104, 109, None, 1], "low": [99, 102, None, 1], "close": [103, 107, None, 1], "volume": [5, 6, None, 1]}]}}
        v = [100, 101, 102, 103, 104, 105, 106, None, 110]
        return {"meta": {"regularMarketPrice": 110}, "timestamp": [at(d) for d in (2, 3, 4, 5, 6, 9, 10, 11, 12)], "indicators": {"quote": [{k: v for k in ("open", "high", "low", "close", "volume")}]}}
    return get
from datetime import datetime, timezone
for fill in (True, False):
    B._yahoo_chart = hole(fill); B.MARKET_CACHE.clear(); x = real_index("^KS11", "1y")
    assert ([b["c"] for b in x["bars"][-3:]], x["gap"]) == (([106, 107, 110], []) if fill else ([105, 106, 110], ["20261111"])), x
    assert not fill or x["bars"][-2] == {"t": "20261111", "o": 101, "h": 109, "l": 99, "c": 107, "v": 11}
day = B._yahoo_chart("^KS11", "1y", "1d"); last = B.yahoo_days("^KS11", "1y")[1][-1]   # 최근 값은 네이버 지수로 덮어씀
B.naver_index = lambda s, count=12: [{"t": last["t"], "o": 1.0, "h": 3.0, "l": 1.0, "c": 2.0}]
assert B.yahoo_days("^KS11", "1y")[1][-1]["c"] == 2.0 and B.yahoo_days("^KS11", "1y")[0]["regularMarketPrice"] == 2.0
B.MARKET_CACHE.clear(); B.DEMO, B._yahoo_chart, B.naver_index = old_demo, old_y, old_naver
assert len(us["items"]) == 35 and sum("error" in x for x in us["items"]) == 1 and us["items"][0]["chg"] == 0.78 and us["items"][0]["diff"] == 1 and us["items"][0]["fig"]["연속상승하락일"] == 29 and us["day"] and us["live"] is False
# 비서실장(Claude): 의견 · 지시 · 회의 요청만 받고, 한 번만 처리하고, 결과를 노션에 적음
def letter(kind, text="", who="", code="", name="", meeting=""):
    rt = lambda v: {"rich_text": [{"plain_text": v}] if v else []}
    box.append({"id": f"box{len(box)}", "properties": {"전달": {"select": {"name": kind} if kind else None}, "담당": {"select": {"name": who} if who else None}, "처리": {"select": {"name": "대기"}}, "종목코드": rt(code), "대상 회의": rt(meeting), "내용": rt(text), "종목": {"multi_select": [{"name": name}] if name else []}}})
    B.NOTE_BOOK.step()
    return next(x for x in B.staff_list()["mail"] if x["id"] == box[-1]["id"])
B.krx_master = lambda: {"items": [["028050", "삼성E&A", "코스피"], ["111111", "가상", "코스피"]]}
orders.clear()
x = letter("의견", "수주 규모를 더 확인할 것", meeting="a"); assert (x["state"], x["code"], x["sent"]) == ("완료", "028050", True)
assert letter("의견", "?", meeting="없음")["state"] == "거절"
x = letter("지시", "거래량부터 볼 것", who="차트"); n0 = B.staff_list()["notes"][0]; assert x["state"] == "완료" and (n0["who"], n0["text"], n0["on"]) == ("chart", "거래량부터 볼 것", True)
assert letter("지시", "담당 없음")["state"] == letter("지시", "가" * 301, who="차트")["state"] == letter("매수", "100주", code="028050")["state"] == letter("", "x")["state"] == letter("회의", name="없는종목")["state"] == letter("회의", code="028050", name="가상")["state"] == "거절"
count = len(B.staff_list()["notes"]); box[2]["properties"]["처리"] = {"select": {"name": "대기"}}; B.NOTE_BOOK.step(); assert len(B.staff_list()["notes"]) == count and box[2]["properties"]["처리"]["select"]["name"] == "완료", "알리지 못한 지시를 두 번 적지 않음"
class Clock(datetime):
    at = "20261105 10:30"
    @classmethod
    def now(cls, tz=None): return datetime.strptime(cls.at, "%Y%m%d %H:%M").replace(tzinfo=B.KST)
def days(last, n=720):
    d, out = datetime.strptime(last, "%Y%m%d"), []
    while len(out) < n:
        if d.weekday() < 5: out.append(d.strftime("%Y%m%d"))
        d -= B.timedelta(days=1)
    return out[::-1]
old = B.datetime, B.nh_daily, B.duty_ai, B.ai_ask, B.DEMO; heard = {}
B.datetime, B.DEMO, B.duty_ai = Clock, False, lambda p: True
halls = []; B.ai_ask = lambda purpose, facts, *a, **k: (heard.__setitem__(purpose, facts), halls.append(B.staff_duty({})["duty"]["work"]), {"text": "의견: 중립 · 확신 3\n글", "model": "m"})[-1]
B.nh_daily = lambda c, n: {"bars": [{"t": t, "o": 100, "h": 101, "l": 99, "c": 100, "v": 10} for t in days("20261104", n)], "quote": {"date": "20261105", "price": 107, "open": 100, "high": 108, "low": 100, "vol": 5}}
B._staff_read().get("duty"); before = len(B.staff_list()["items"]); x = letter("회의", "지금 들어가도 되는지", name="삼성E&A"); m = B.staff_list()["items"][0]
assert m["way"] == 2 and heard["staff_lead"]["판정"]["점수"]["합"] == 0 and "판정" not in heard["staff_risk"] and halls and all(w["chief"] and w["name"] == "삼성E&A" for w in halls) and halls[-1]["who"] == "lead" and B.staff_duty({})["duty"]["work"] is None, halls
assert x["state"] == "완료" and x["meeting"] == m["id"] and m["chief"] and "auto" not in m and m["price"] == 107 and len(B.staff_list()["items"]) == before + 1, (x, m)
assert "장중" in heard["staff_lead"] and [v["내용"] for v in heard["staff_lead"]["비서실장의견"]] == ["지금 들어가도 되는지", "수주 규모를 더 확인할 것"] and "비서실장의견" not in heard["staff_chart"] and m["items"][0]["stance"] == "중립" and "맞지 않음" in m["items"][0]["text"]
B.NOTE_BOOK.step(); assert m["id"] in pages and len(B.staff_list()["items"]) == before + 1
e = B.Errand(); Clock.at = "20261105 08:30"; assert e.load("028050")[-1]["t"] == "20261104" and not e.live, "장 시작 전 예상 가격은 쓰지 않음"
Clock.at = "20261105 16:00"; assert e.load("028050")[-1]["c"] == 107 and not e.live
Clock.at = "20261130 16:00"
try: e.load("028050"); assert 0
except RuntimeError as err: assert "멈춘" in str(err)
Clock.at = "20261105 10:40"; B.ai_ask = lambda *a, **k: boom(RuntimeError("한도"))(0); assert "한도" in letter("회의", code="028050")["out"]
with B._staff_lock:
    d = B._staff_read(); d["mail"][0]["state"] = "진행 중"; B._staff_write(d)
B.NOTE_BOOK.first = True; B.NOTE_BOOK.step(); assert "꺼져" in B.staff_list()["mail"][0]["out"], "꺼졌던 회의를 저절로 다시 열지 않음"
# 질문: 담당 한 사람이 맡은 자료로 답하고, 그 답이 노션으로 돌아감. 회의 기록은 늘지 않음
asked = []; B.ai_ask = lambda purpose, facts, q, *a, **k: (asked.append((purpose, facts, q)), {"text": "107원 위에서 버팁니다", "model": "m"})[-1]; n1 = len(B.staff_list()["items"])
x = letter("질문", "지금 자리를 어떻게 보나", who="차트", name="삼성E&A"); assert (x["state"], x["out"], x["who"]) == ("완료", "107원 위에서 버팁니다", "chart") and asked[-1][0] == "staff_talk" and asked[-1][2] == "지금 자리를 어떻게 보나" and asked[-1][1]["종목자료"]["현재가"] == 107 and "뉴스" not in asked[-1][1]["종목자료"] and len(B.staff_list()["items"]) == n1, x
x = letter("질문", "요즘 배운 점", who="성과평가"); assert x["state"] == "완료" and "종목자료" not in asked[-1][1] and asked[-1][1]["직원"]["담당"] == "성과평가"
assert letter("질문", "가")["state"] == letter("질문", "가", who="전 직원")["state"] == letter("질문", "가" * 501, who="차트")["state"] == "거절" and len(asked) == 2
# 결정: 고다은과 이야기해 정한 것을 회의에 적기만 하고, 주문 함수는 부르지 않음. 승인 표시(sent)는 한 번만
real_order = B.trade_order; B.trade_order = lambda *a, **k: (_ for _ in ()).throw(AssertionError("노션 결정으로 주문이 나감"))
now_ = B.datetime.now(B.KST)
for i_, extra in (("d1", {"step": "now"}), ("d2", {"sell": "지지선이 깨졌습니다"})):
    B.staff_add({"id": i_, "at": now_.strftime("%Y-%m-%d %H:%M:%S"), "day": now_.strftime("%Y%m%d"), "code": "111111" if i_ == "d1" else "222222", "name": "가상", "price": 100, "items": [{"who": "lead", "stance": "찬성", "text": "결론"}], **extra})
one_ = lambda i_: next(m for m in B.staff_list()["items"] if m["id"] == i_)
assert one_("d1")["step"] == "now" and one_("d2")["sell"] == "지지선이 깨졌습니다"
x = letter("결정", "산다 12,300원 10주: 선 위에서 버팀", code="111111"); c_ = one_("d1")["decision"]; assert x["state"] == "완료" and "승인" in x["out"] and (c_["side"], c_["entry"], c_["qty"], c_["by"], c_["why"], c_["final"]) == ("매수", 12300, 10, "chief", "선 위에서 버팀", True) and "sent" not in c_, (x, c_)
assert letter("결정", "판다: 까닭", code="111111")["state"] == letter("결정", "그냥 사자", code="111111")["state"] == letter("결정", "산다: 까닭", code="333333")["state"] == "거절"
x = letter("결정", "더 본다: 종가를 보고", code="222222"); assert x["state"] == "완료" and one_("d2")["decision"]["side"] == "관망", x
def fails(req):
    try: B.staff_note(req)
    except RuntimeError: return True
assert fails({"op": "sent", "meeting": "d2"}) and fails({"op": "sent", "meeting": "없음"}), "사거나 팔기로 확정한 것만"
B.staff_note({"op": "sent", "meeting": "d1", "at": "2026-11-05 10:41"}); assert fails({"op": "sent", "meeting": "d1"}) and letter("결정", "안 산다: 까닭", code="111111")["state"] == "거절", "두 번 보내지 않음"
B.staff_note({"op": "sent", "meeting": "d1", "undo": True}); assert "sent" not in one_("d1")["decision"]
Clock.at = "20261106 10:00"; assert fails({"op": "sent", "meeting": "d1"}), "어제 정한 것은 다시 정해야 함"; Clock.at = "20261105 10:40"
B.staff_note({"op": "talk", "meeting": "d2", "talk": [{"who": "boss", "side": "매도", "text": "팔자"}, {"who": "risk", "ok": "맞음", "text": "그렇습니다", "marks": [{"t": "지지", "v": 95}, {"t": "나쁨", "v": "x"}]}]}); t_ = one_("d2")["talk"]; assert t_[0]["side"] == "매도" and t_[1]["ok"] == "맞음" and t_[1]["marks"] == [{"t": "지지", "v": 95}], t_
B.trade_order = real_order
B.datetime, B.nh_daily, B.duty_ai, B.ai_ask, B.DEMO = old
real_box = B.NOTE_BOOK.inbox; B.NOTE_BOOK.inbox = lambda: boom(B.NotionError(400, "no property"))(0); B.NOTE_BOOK.step(); s_ = B.NOTE_BOOK.status(); assert "칸이 없습니다" in s_["mailError"] and not s_["error"]; B.NOTE_BOOK.inbox = real_box
js = json.loads(subprocess.run(["node", "-e", "const s=require('fs').readFileSync('app/staff.js','utf8'),f=/const chiefOf=(.*?);\\n/.exec(s)[1];const h={now:()=>({day:'20261105'})},mail=JSON.parse(require('fs').readFileSync(0));console.log(JSON.stringify(eval(f)('028050')))"], input=json.dumps(B.staff_list()["mail"]), capture_output=True, text=True, check=True, cwd=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))).stdout)
Clock.at = "20261105 12:00"; assert js == B.staff_chief(B.staff_list()["mail"], "028050", Clock.now()) and js, js
# 기조는 전 직원에게, 복기는 그날 자료를 붙여 저장하고 노션에 올림. 비서실장이 보태면 이어서 적음
x = letter("지시", "남들이 다 좋다고 할 때를 조심", who="전 직원"); n0 = B.staff_list()["notes"][0]; assert x["state"] == "완료" and n0["who"] == "all", x
keep = B.nh_daily; B.nh_daily = lambda c, n: {"bars": [{"t": t, "o": 100, "h": 101 + i % 7, "l": 99, "c": 100 + i % 5, "v": 10 + i % 3} for i, t in enumerate(days("20261104", n))]}
got = B.staff_note({"op": "case", "code": "028050", "name": "삼성E&A", "day": "20261008", "kind": "skip", "why": "거래량이 없음"}); c0 = got["cases"][0]
assert c0["id"].startswith("case-") and c0["chief"] == "" and any("200일 볼린저 상단" in v for v in c0["then"]) and c0["after"][0].startswith("5거래일 뒤") and not any("뒤" in v for v in c0["then"]), c0
for bad in ({"day": "20261010"}, {"kind": "x"}, {"why": " "}, {"code": "../x"}):
    try: B.staff_note({"op": "case", "code": "028050", "day": "20261008", "kind": "buy", "why": "가", **bad}); assert 0, bad
    except RuntimeError: pass
B.NOTE_BOOK.step(); assert c0["id"] in pages, "복기도 회의록에 올림"
x = letter("복기", "고점을 세 번 시험했고 거래량이 줄었음", meeting=c0["id"]); assert x["state"] == "완료" and B.staff_list()["cases"][0]["chief"].startswith("고점을"); B.NOTE_BOOK.step(); assert B.NOTE_BOOK.read()["m"][c0["id"]]["chief"].startswith("고점을")
x = letter("복기", "대표: 바닥에서 모였음\n비서실장: 이평선 간격이 좁음", code="028050", meeting="2026-10-12 사야 할 때"); c1 = B.staff_list()["cases"][0]; assert (x["state"], c1["kind"], c1["day"], c1["why"], c1["chief"]) == ("완료", "buy", "20261012", "바닥에서 모였음", "이평선 간격이 좁음"), (x, c1)
assert letter("복기", "가", meeting="case-없음")["state"] == letter("복기", "가", code="028050")["state"] == "거절"
near = B.case_near([{**c0, "code": "1", "name": "먼"}, {**c1, "code": "2", "name": "같은종목", "feat": [9, 9, 9, 9]}], "2", c0["feat"]); assert [v["종목"] for v in near] == ["같은종목", "먼"]
g_ = [{"id": f"g{i}", "code": str(i), "name": f"가{i}", "day": "20260101", "items": [{"who": "chart", "stance": "찬성" if i < 12 else "반대", "conf": 5 if i % 2 else 3, "text": "의견\n다르게 보면: 생각 " + str(i)}], "grade": {"from": "20260101", "ex": 1 if i % 3 else -1 if i % 2 else 0}} for i in range(20)]
h_ = [{**m, "code": "h" + m["code"], "grade": {**m["grade"], "ex": (1 if i % 5 == 0 else -1) * (1 if i < 12 else -1)}} for i, m in enumerate(g_)]
js = json.loads(subprocess.run(["node", "-e", "const S=require('./app/staff.js'),[g,c,f,h]=JSON.parse(require('fs').readFileSync(0));console.log(JSON.stringify([S.grow(g,'chart'),S.caseNear(c,'028050',f),S.grow(h,'chart')]))"], input=json.dumps([g_, B.staff_list()["cases"], c1["feat"], h_]), capture_output=True, text=True, check=True, cwd=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))).stdout)
assert js == [B.staff_grow(g_, "chart"), B.case_near(B.staff_list()["cases"], "028050", c1["feat"]), B.staff_grow(h_, "chart")] and "교육" in js[2], js
B.staff_note({"op": "case-del", "id": c1["id"]}); assert all(v["id"] != c1["id"] for v in B.staff_list()["cases"]); B.nh_daily = keep
assert not orders, "비서실장이 적은 것은 주문으로 이어지지 않음"
# 휴대폰 알림: 처음에는 지난 회의를 알리지 않음 · 대표 회의는 바로 · 직원 회의는 묶음 · 밤에는 모음 · 두 번 보내지 않음
fired, real_fire = [], B.phone_fire
def fire(url, token, text):
    fired.append(text)
    if fire.err: raise fire.err
fire.err, B.phone_fire, B.PHONE_FILE = None, fire, os.path.join(tempfile.mkdtemp(), "p.json")
P = lambda at: (setattr(Clock, "at", at), B.NOTE_BOOK.step(), len(fired))[2]
def meet(i, at, **k):
    with B._staff_lock:
        d = B._staff_read(); d["meetings"].insert(0, M(i, "111111", "알림주", ("찬성",) * 4, at=at, **k)); B._staff_write(d)
assert P("20261105 12:00") == 0 and not os.path.exists(B.PHONE_FILE), "토큰이 없으면 아무 일도 없음"
B.datetime = Clock
os.environ.update(CLAUDE_FIRE_URL="https://api.anthropic.com/v1/claude_code/routines/trig_1/fire", CLAUDE_FIRE_TOKEN="sk-ant-oat01-FAKE")
assert P("20261105 12:01") == 0 and os.path.exists(B.PHONE_FILE), "지난 회의는 알리지 않음"
meet("ph1", "2026-11-05 12:02:00", boss=True); assert P("20261105 12:03") == 1 and "알림주 · 괜찮음 · 대표 참석" in fired[0] and "회의번호 ph1" in fired[0] and "notion.so/pph1" in fired[0], fired
assert P("20261105 12:04") == 1
assert "회의 본문" in fired[0] and "## 직원 의견" in fired[0] and "### " in fired[0], "알림 대화에 노션이 없어도 읽을 수 있게 본문도 보냄"
sent_ = B._staff_read(); big = {"meetings": [{**sent_["meetings"][0], "id": f"b{i}", "brief": "가" * 9000} for i in range(20)], "briefs": [{"id": "br", "kind": next(iter(B.BRIEF_NAME)), "day": "20261105", "items": [], "own": {"cash": "비밀자금"}}]}
out_ = B.phone_body(big, {x["id"] for x in big["meetings"]} | {"br"}); assert len(out_) < B.PHONE_TEXT + 5000 and out_.count("(뒤는 노션에 있음)") == 20 and "비밀자금" not in out_, "길이 한도 · 회사 자금은 빠짐"
assert B.phone_body(big, {"b1"}).count("[회의번호") == 1
hid_ = B.phone_hide("손익비가 0.5로 불리하다. 이미 가나다로 자금이 쏠린 상태에서 신용 비중 10%를 안고 있다.\n신용잔고율은 1%로 낮다. 외국인이 100주 샀다."); assert hid_ == "손익비가 0.5로 불리하다.\n신용잔고율은 1%로 낮다. 외국인이 100주 샀다.", hid_
meet("ph2", "2026-11-05 12:05:00"); meet("ph3", "2026-11-05 12:06:00"); meet("ph4", "2026-11-05 12:07:00", stopped=True); assert P("20261105 12:30") == 1 and P("20261105 13:04") == 2 and fired[1].startswith("끝난 회의 2건") and "ph4" not in fired[1], fired
meet("ph5", "2026-11-05 22:10:00"); assert P("20261105 23:00") == 2 and P("20261106 07:01") == 3, "밤에는 모아 둠"
fire.err = B.FireError(429, "한도", 600); meet("ph6", "2026-11-06 09:00:00", boss=True); assert P("20261106 09:01") == 4 and B.NOTE_BOOK.status()["phoneError"] == "한도" and P("20261106 09:05") == 4; fire.err = None; assert P("20261106 09:12") == 5 and not B.NOTE_BOOK.status()["phoneError"], "거절되면 쉬었다 다시"
fire.err = B.FireError(0, "모름"); meet("ph7", "2026-11-06 09:13:00", boss=True); assert P("20261106 09:14") == 6; fire.err = None; assert P("20261106 09:15") == 6, "보냈는지 모르면 다시 보내지 않음"
st_ = json.load(open(B.PHONE_FILE)); assert "FAKE" not in json.dumps(st_); B.NOTE_BOOK.phone_save({**st_, "n": B.PHONE_DAY}); meet("ph8", "2026-11-06 09:16:00", boss=True); assert P("20261106 09:17") == 6, "하루 한도"
for bad in ("http://api.anthropic.com/v1/claude_code/routines/trig_1/fire", "https://evil.com/v1/claude_code/routines/trig_1/fire", "https://api.anthropic.com/v1/claude_code/routines/trig_1/fire@evil.com"):
    try: real_fire(bad, "x", "y"); raise SystemExit("막지 않음")
    except B.FireError: pass
for k in ("CLAUDE_FIRE_URL", "CLAUDE_FIRE_TOKEN"): del os.environ[k]
assert B.NOTE_BOOK.status()["phone"] is False; B.datetime, B.phone_fire, Clock.at = old[0], real_fire, "20261105 12:00"
del os.environ["NOTION_TOKEN"]; assert B.NOTE_BOOK.step() == 3600 and B.staff_duty({})["notion"]["on"] is False
# AI 사용량: 회의 하나로 묶임 · 깨진 파일은 옆에 남김 · 기록 실패가 답을 막지 않음 · 질문 글은 남기지 않음
old_demo, B.DEMO, B.USAGE_FILE = B.DEMO, False, os.path.join(tempfile.mkdtemp(), "u.json"); B.USD.update(at=B.time.time(), rate=1400)
# Claude 요청 모양: 음성은 생각을 줄이고, Haiku 에는 넘기기 옵션을 보내지 않음. 말을 끊어도 쓴 만큼 셈
import types as _T
_seen, _use0 = [], B.usage_note
class _S:
    text_stream = ["가", "나"]
    current_message_snapshot = _T.SimpleNamespace(usage=_T.SimpleNamespace(input_tokens=7, output_tokens=1))
    def __enter__(s): return s
    def __exit__(s, *a): return False
    def get_final_message(s): return _T.SimpleNamespace(stop_reason="end_turn", model="claude-haiku-5-5", usage=_T.SimpleNamespace(input_tokens=9, output_tokens=2), content=[_T.SimpleNamespace(type="text", text="가나")])
_fake = _T.ModuleType("anthropic")
for _n in ("AuthenticationError", "PermissionDeniedError", "NotFoundError", "RateLimitError", "APIStatusError", "APIConnectionError"): setattr(_fake, _n, type(_n, (Exception,), {}))
_fake.Anthropic = lambda **k: _T.SimpleNamespace(beta=_T.SimpleNamespace(messages=_T.SimpleNamespace(stream=lambda **a: (_seen.append(a), _S())[1])))
_old = sys.modules.get("anthropic"); sys.modules["anthropic"] = _fake; _count = []; B.usage_note = lambda *a: _count.append(a)
assert B._ask_claude("s", "p", "k", "claude-haiku-5-5", 100, None, lambda t: None, None, True)[0].strip() == "가나"
B._ask_claude("s", "p", "k", "claude-opus-5-6", 100, None, lambda t: None, None, False)
assert _seen[0]["output_config"] == {"effort": "low"} and "fallbacks" not in _seen[0] and _seen[1]["fallbacks"] == "default" and _seen[1]["output_config"] == {"effort": "medium"}
def _cut(t): raise OSError
try: B._ask_claude("s", "p", "k", "claude-haiku-5-5", 100, None, _cut, None, True); assert False
except OSError: pass
assert _count[-1] == ("claude-haiku-5-5", 7, 1)
B.usage_note = _use0; sys.modules.pop("anthropic"); _old and sys.modules.__setitem__("anthropic", _old)
B.usage_tag("staff_chart", {"id": "m-1", "name": "종목 회의 · 가상\n알파"}); B.usage_note("claude-opus-5-6", 1000, 200); B.usage_note("claude-opus-5-6", 500, None)
B.usage_tag("chat", {"id": "나쁜 번호"}); B.usage_note("gemini-3.8-flash", 7, 3); u = B.ai_usage(); day = u["days"][u["today"]]
assert day == {"claude-opus-5-6|staff_chart": [2, 1500, 200], "gemini-3.8-flash|chat": [1, 7, 3]} and u["rate"] == 1400
assert len(u["runs"]) == 1 and u["runs"][0]["name"] == "종목 회의 · 가상 알파" and u["runs"][0]["use"] == {"claude-opus-5-6": [2, 1500, 200]}
open(B.USAGE_FILE, "w").write("{깨짐"); B.usage_note("m", 1, 1); assert os.path.exists(B.USAGE_FILE + ".bad") and len(B.ai_usage()["days"]) == 1
good, B.USAGE_FILE = B.USAGE_FILE, "/없는/폴더/u.json"; B.usage_note("m", 1, 1); B.USAGE_FILE = good
# 유튜브: 공개 목록만, 막힌 채널은 그 채널만 오류, 일주일 지난 영상은 뺌, 주소는 youtube.com 으로만
from datetime import datetime, timedelta, timezone
A, Z = "UC" + "a" * 22, "UC" + "z" * 22; iso = lambda d: (datetime.now(timezone.utc) - timedelta(days=d)).isoformat(timespec="seconds")
def feed(path):
    if Z in path: raise OSError("HTTP Error 404")
    if path.startswith("@"): return f'"externalId":"{A}"'.encode()
    if path.startswith("results?"): return f'"channelRenderer":{{"channelId":"{A}","title":{{"simpleText":"가상 \\"채널\\""'.encode()
    e = lambda v, d: f'<entry><yt:videoId>{v}</yt:videoId><title>제목 {v}</title><published>{iso(d)}</published><media:group><media:description>설명</media:description><media:community><media:statistics views="12"/></media:community></media:group></entry>'
    return f'<feed xmlns="http://www.w3.org/2005/Atom" xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/"><title>가상채널</title>{e("aaaaaaaaaaa", 2)}{e("bbbbbbbbbbb", 1)}{e("ccccccccccc", 30)}{e("bad id", 0)}</feed>'.encode()
B._yt_get = feed; y = B.yt_list([A, Z, A, "../x", 3]); assert [c["id"] for c in y["channels"]] == [A, Z] and "error" in y["channels"][1] and [v["id"] for v in y["items"]] == ["bbbbbbbbbbb", "aaaaaaaaaaa"] and y["items"][0]["views"] == 12
assert B.yt_find("https://www.youtube.com/@가상")["items"] == [{"id": A, "name": "가상채널"}] and B.yt_find("가상")["items"][0]["name"] == '가상 "채널"'
for bad in ("https://evil.com/x", ""):
    try: B.yt_find(bad); assert 0, bad
    except RuntimeError: pass
try: B.yt_watch("../../x"); assert 0
except RuntimeError: pass
B.DEMO = old_demo; assert "partisan.trend" in B.SETTINGS_KEYS and {"TECHNOLOGY", "WORLD", "SCIENCE"} <= set(B.TOP_NEWS_URL) and "staff_trend" in B.ASK_PURPOSE

# 더 연결한 증권사 — 토스증권 명세의 필드 이름으로 만든 가짜 응답만. 조회 요청만 나가고 주문·계좌번호 전체·키는 나오지 않음
import gzip
import urllib.error
posts = []
sent, state = [], {"tok": 0, "dead": True, "deny": False}
def toss(req, timeout=0):   # 진짜 토스처럼 답도 오류도 gzip 으로 보냄
    try:
        return io.BytesIO(gzip.compress(toss_plain(req).read()))
    except urllib.error.HTTPError as err:
        raise urllib.error.HTTPError(err.url, err.code, "", {}, io.BytesIO(gzip.compress(err.read())))
def toss_plain(req):
    url, head = req.full_url, {k.lower(): v for k, v in req.header_items()}
    sent.append((req.get_method(), url, head))
    path = url.split("tossinvest.com")[1].split("?")[0]
    def bad(code, body): raise urllib.error.HTTPError(url, code, "", {}, io.BytesIO(json.dumps(body).encode()))
    if req.get_method() == "POST" and path.startswith("/api/v1/orders"):
        posts.append((path, json.loads(req.data), head))
        if state.get("order") == "down": raise OSError("끊김")
        if state.get("order"): bad(*state["order"])
        return io.BytesIO(json.dumps({"result": {"orderId": "ord-1", "clientOrderId": None}}).encode())
    if path == "/oauth2/token":
        if state.get("wrong"): bad(401, {"error": "invalid_client", "error_description": "Client authentication failed: " + state["wrong"]})
        if state["deny"]: bad(403, {"error": "access_denied"})
        state["tok"] += 1
        return io.BytesIO(json.dumps({"access_token": f"T{state['tok']}", "token_type": "Bearer", "expires_in": 86400}).encode())
    if path == "/api/v1/holdings" and state["dead"]:
        state["dead"] = False
        bad(401, {"error": {"code": "expired-token", "message": "만료"}})
    amt = lambda k, u=None: {"krw": k, "usd": u}
    out = {"/api/v1/accounts": [{"accountNo": "100-20-3456789", "accountSeq": 7, "accountType": "BROKERAGE"}],
           "/api/v1/holdings": {"totalPurchaseAmount": amt("1000000", "100"), "marketValue": {"amount": amt("1100000", "120.5"), "amountAfterCost": amt("1090000")},
                                "profitLoss": {"amount": amt("100000", "20.5"), "amountAfterCost": amt("90000"), "rate": "0.1077", "rateAfterCost": "0.09"}, "dailyProfitLoss": {"amount": amt("0"), "rate": "0"},
                                "items": [{"symbol": "111111", "name": "가상전자", "marketCountry": "KR", "currency": "KRW", "quantity": "10", "lastPrice": "110000", "averagePurchasePrice": "100000", "marketValue": {"purchaseAmount": "1000000", "amount": "1100000", "amountAfterCost": "1090000"},
                                           "profitLoss": {"amount": "100000", "amountAfterCost": "90000", "rate": "0.1", "rateAfterCost": "0.09"}, "dailyProfitLoss": {"amount": "0", "rate": "0"}, "cost": {"commission": "0", "tax": None}}]},
           "/api/v1/stocks/111111/short-selling": {"nextUntil": None, "records": [{"date": f"2026-11-{30 - i:02d}", "updatedAt": "", "shortSellingVolume": "1", "shortSellingAmount": "1", "shortSellingVolumeRate": None if i == 24 else "0.03215"} for i in range(25)]},
           "/api/v1/stocks/111111/credit-trades": {"records": [{"date": f"2026-11-{29 - i:02d}", "updatedAt": "", "marginLoan": {"newQuantity": "1", "returnQuantity": "1", "balanceQuantity": str(1100 - i * 20), "balanceRate": "0.0042", "tradingRate": "0.09"} if i != 2 else None, "stockLoan": None} for i in range(25)]},
           "/api/v1/stocks/111111/securities-lending": {"records": []},
           "/api/v1/sectors/rankings": {"rankings": [{"rank": 1, "sectorId": "100", "name": "가상 업종", "changeRate": "0.0179", "tradingAmount": None, "marketCapitalization": "1", "currency": "KRW"}]},
           "/api/v1/commissions": [{"marketCountry": "KR", "commissionRate": "0.0001", "startDate": "2020-01-01", "endDate": "2020-12-31"}, {"marketCountry": "KR", "commissionRate": "0.00015", "startDate": "2026-01-01", "endDate": None}, {"marketCountry": "US", "commissionRate": "0.001", "startDate": None, "endDate": None}],
           "/api/v1/buying-power": {"currency": "KRW", "cashBuyingPower": "250000"},
           "/api/v1/orders": {"orders": [{"orderId": "x", "symbol": "111111", "side": "BUY", "orderType": "LIMIT", "timeInForce": "DAY", "status": "PENDING", "price": "99000", "quantity": "3", "currency": "KRW", "orderedAt": "2026-11-05T09:30:00+09:00", "execution": {"filledQuantity": "1"}}], "nextCursor": None, "hasNext": False},
           "/api/v1/transactions": {"transactions": [{"transactionType": k, "currency": c, "assetClass": a, "amount": m, "settlementDate": "2026-10-0" + str(i + 1), "isCancellation": x} for i, (k, c, a, m, x) in enumerate((("DEPOSIT", "KRW", None, "5000000", False), ("WITHDRAWAL", "KRW", None, "1000000", False), ("DEPOSIT", "KRW", "BOND", "70", False), ("DEPOSIT", "KRW", None, "900", True), ("SECURITIES_TRANSFER_IN", "KRW", "STOCK", "0", False)))], "nextCursor": "c2" if "cursor" not in url else None, "hasNext": "cursor" not in url}}[path]
    return io.BytesIO(json.dumps({"result": out}).encode())
real_open, B.urllib.request.urlopen = B.urllib.request.urlopen, toss
try:
    assert B.broker_links("깨짐") == [] and B.broker_links('[{"kind":"none","key":"a","secret":"b"},5,{"kind":"toss"}]') == []
    B.LINKS = B.broker_links(json.dumps([{"kind": "toss", "key": "KEYKEYKEY", "secret": "SECRETSECRET"}]))
    got = B.broker_list()
    assert got["items"] == [{"id": "toss-6789", "broker": "토스증권", "tail": "6789", "order": True}], got
    v = B.broker_view("toss-6789")
    b = v["balance"]
    assert (b["total"], b["totalUsd"], b["pnl"], b["rate"], b["orderable"]) == (1100000, 120.5, 100000, 10.77, 250000), b
    assert b["holdings"][0]["qty"] == 10 and b["holdings"][0]["rate"] == 10 and v["orders"][0]["filled"] == 1 and v["orders"][0]["side"] == "매수"
    assert v["fee"] == .015, v["fee"]
    n = len(sent); B.broker_view("toss-6789"); assert not any("commissions" in u for _, u, _ in sent[n:]), "수수료율은 하루 한 번"
    assert state["tok"] == 2, "만료된 토큰은 한 번만 다시 받음"
    assert all(m == "GET" for m, u, h in sent if "/api/v1/" in u) and all(h["x-tossinvest-account"] == "7" for m, u, h in sent if "/api/v1/" in u and "accounts" not in u)
    assert not any(w in json.dumps([got, v], ensure_ascii=False) for w in ("KEYKEY", "SECRET", "3456789", "T2"))
    # 입출금: 쪽을 넘겨 다 읽고, 취소·채권·주식 옮김은 원금에서 뺌
    F = B.broker_flows("toss-6789")
    assert sum(r["amt"] * (1 if r["in"] else -1) for r in F["items"] if r["use"]) == 8000000 and F["moved"] == 2 and len(F["items"]) == 4, F
    n = len(sent); B.broker_flows("toss-6789"); assert len(sent) == n, "여섯 시간 안에는 다시 묻지 않음"
    # 주문: 대표 본인 토스 계좌만, 정규장만, 같은 번호표는 한 번만. 거절과 모름을 나눔
    J = lambda n, **x: {"id": "toss-6789", "code": "111111", "side": "BUY", "type": "LMT", "qty": 2, "price": 99000, "cid": n, **x}
    def fails(f, kind, word):
        try: f()
        except RuntimeError as e: assert isinstance(e, B.OrderUnknown) == (kind == "모름") and word in str(e), (type(e), e); return
        assert 0, word
    real_open_day = B.krx_regular
    B.krx_regular = lambda: False; fails(lambda: B.broker_order(J("cid-00001")), "거절", "정규장"); B.krx_regular = lambda: True
    assert B.broker_order(J("cid-00001"))["orderNo"] == "ord-1" and len(posts) == 1
    assert posts[0][:2] == ("/api/v1/orders", {"clientOrderId": "cid-00001", "symbol": "111111", "side": "BUY", "orderType": "LIMIT", "timeInForce": "DAY", "quantity": "2", "price": "99000"}) and posts[0][2]["x-tossinvest-account"] == "7"
    fails(lambda: B.broker_order(J("cid-00001")), "모름", "이미 처리한"); assert len(posts) == 1
    B.broker_order(J("cid-00002", type="MKT", price=0, ref=99000, side="SELL", qty=1000)); assert "price" not in posts[1][1] and posts[1][1]["confirmHighValueOrder"] is True and posts[1][1]["side"] == "SELL"
    state["order"] = (422, {"error": {"code": "insufficient-buying-power", "message": "금액 부족"}}); fails(lambda: B.broker_order(J("cid-00003")), "거절", "금액 부족")
    state["order"] = (409, {"error": {"code": "request-in-progress", "message": "처리 중"}}); fails(lambda: B.broker_order(J("cid-00004")), "모름", "응답을 받지")
    state["order"] = "down"; fails(lambda: B.broker_order(J("cid-00005")), "모름", "응답을 받지"); assert len(posts) == 5, "다시 보내지 않음"
    state["order"] = None
    for x in ({"credit": "AA"}, {"qty": 0}, {"cid": ""}, {"price": 0}, {"id": "toss-0000"}): fails(lambda: B.broker_order(J("cid-00006", **x)), "거절", "")
    B.TRADE["armed"] = False; fails(lambda: B.broker_order(J("cid-00007")), "거절", "정지"); B.TRADE["armed"] = True; assert len(posts) == 5
    B.broker_cancel({"id": "toss-6789", "orderNo": "ord-1"}); assert posts[-1][0] == "/api/v1/orders/ord-1/cancel"
    # 수급: 본인 토스 연결로만 공매도·신용·대차와 업종 순위를 조회. 계좌 번호를 붙이지 않음
    seen = len(sent)
    L = B.quote_lend("111111")
    assert L["items"][0] == {"date": "20261130", "short": 3.22} and L["items"][1]["credit"] == .42 and len(L["items"]) == 20, L["items"][:2]
    assert L["sum"] == {"공매도비중%": 3.22, "공매도비중5일평균%": 3.22, "공매도비중20일평균%": 3.22, "신용잔고율%": .42, "신용잔고5일변화%": 12.24, "신용잔고20일변화%": 61.76}, L["sum"]
    assert len(sent) == seen + 3 and not any("x-tossinvest-account" in h for _, _, h in sent[seen:])
    B.quote_lend("111111"); assert len(sent) == seen + 3, "30분 안에는 다시 묻지 않음"
    assert B.sector_ranks()["1개월"] == [{"name": "가상 업종", "chg": 1.79}]
    del sent[seen:]
    mine = B.LINKS; B.LINKS = B.broker_links(json.dumps([{"kind": "toss", "key": "K2", "secret": "S2", "who": "가상 고객"}])); B.LEND.clear()
    assert B.quote_lend("111111") is None and B.sector_ranks() is None and len(sent) == seen, "고객 키는 시세 조회에 쓰지 않음"
    assert "order" not in B.broker_list()["items"][0]; fails(lambda: B.broker_order(J("cid-00008")), "거절", "고객 계좌"); fails(lambda: B.broker_cancel({"id": "toss-6789", "orderNo": "ord-1"}), "거절", ""); assert len(posts) == 6
    # 이름이 붙었어도 대표가 본인 명의라고 켜면 주문됨. 끄면 다시 막힘
    B.MINE_FILE = os.path.join(tempfile.mkdtemp(), "mine.json"); assert B.broker_list()["items"][0]["claim"]
    B.broker_mine("toss-6789", True); assert B.broker_list()["items"][0]["order"] and B.broker_order(J("cid-00009", side="SELL"))["orderNo"] and len(posts) == 7
    assert B.quote_lend("111111") is None and "가상 고객" not in open(B.MINE_FILE, encoding="utf-8").read()
    B.broker_mine("toss-6789", False); fails(lambda: B.broker_order(J("cid-00010")), "거절", "고객 계좌"); assert len(posts) == 7; fails(lambda: B.broker_mine("toss-0000", True), "거절", "")
    B.LINKS, B.krx_regular = mine, real_open_day
    for x in ("", "toss", "toss-0000", "namu-8901", None):
        try: B.broker_view(x); assert 0, x
        except RuntimeError: pass
    state["deny"], B.LINKS = True, B.broker_links('[{"kind":"toss","key":"KEYKEYKEY","secret":"SECRETSECRET"}]')
    assert "허용 IP" in B.broker_list()["items"][0]["error"] and "허용 IP" in B.quote_lend("111111")["error"]
    for w in ("client_id", "client_secret"):
        state["wrong"] = w
        assert f"{w} 값을 받아 주지" in B.broker_list()["items"][0]["error"]
    assert B.broker_key(' "\ufeffab\x16c-1"\r\n') == "abc-1"
    # 연결 창: 틀리면 그 자리에서 다시 받고, 맞은 키만 저장함. 키 값은 화면에 나오지 않음
    import contextlib, builtins
    import nh_bridge as N
    def window(keys, wrong):
        kept, keys, out = [], iter(keys), io.StringIO()
        old = N.load_keys, N.save_keys, N.hidden_input, builtins.input, sys.argv
        def ask(prompt): state["wrong"], v = (wrong.pop(0) if wrong and "client_secret" in prompt else state["wrong"]), next(keys); return v
        N.load_keys, N.save_keys, N.hidden_input, builtins.input, sys.argv = (lambda *a: {"NH_APPKEY": "NHKEY", "NH_APPSECRET": "x"}), (lambda d: kept.append(dict(d))), ask, (lambda p="": "1" if "번호" in p else ""), ["nh_bridge.py", "--link-broker"]
        try:
            with contextlib.redirect_stdout(out): N.main()
        except SystemExit as e: out.write(f"exit{e.code}")
        finally: N.load_keys, N.save_keys, N.hidden_input, builtins.input, sys.argv = old
        return kept, out.getvalue()
    state["deny"] = False
    kept, out = window(["WRONGWRONG", "SECRETSECRET", "KEYKEYKEY", "SECRETSECRET"], ["client_id", ""])
    assert len(kept) == 1 and "KEYKEYKEY" in kept[0]["PARTISAN_BROKERS"] and "client_id 값을 받아" in out and "끝 6789" in out and "SECRET" not in out and "KEYKEY" not in out, out
    kept, out = window(["WRONGWRONG", "SECRETSECRET"] * 3, ["client_secret"] * 3)
    assert not kept and out.count("client_secret 값을 받아") == 3 and out.endswith("exit1"), out
finally:
    B.urllib.request.urlopen, B.LINKS = real_open, []
# 고객 계좌: 나무증권은 앱키마다 토큰을 따로 쓰고 조회 요청만 나감. 대표의 앱키는 두 번 쓰지 않음
nh_sent, blocked = [], set()
class NhRes(io.BytesIO):
    headers = {}
def nh(req, timeout=0):
    path, body, auth = req.full_url.split(":8443")[1], req.data.decode(), {k.lower(): v for k, v in req.header_items()}.get("authorization", "")
    nh_sent.append((path, auth))
    if path == "/oauth2/token":
        key = urllib.parse.parse_qs(body)["appkey"][0]
        if key in blocked: raise urllib.error.HTTPError(req.full_url, 401, "", {}, io.BytesIO(b"{}"))
        return NhRes(json.dumps({"access_token": "TOK-" + key, "expires_in": 86400}).encode())
    no = "20100001111" if "CUSTOMERONE" in auth else "20100002222"
    if path != "/n2/acctinfo": assert json.loads(body)["Input_0"]["act_no"] == no
    out = {"/n2/acctinfo": {"Output_0": [{"acct_no": no, "acct_type": "01"}, {"acct_no": "99900009999", "acct_type": "03"}]},
           "/krstock/inquiry/v1/balance": {"Output_0": {"tot_eal_amt": "1100000", "nas_amt": "1500000", "tot_eal_pls": "100000", "orr_pbl_amt4": "400000"}, "Output_1": [{"iem_cd": "A111111", "iem_nm": "가상전자", "itg_bnc_qty": "10", "phs_pr": "100000", "now_pr": "110000", "eal_amt": "1100000", "eal_pls_amt": "100000", "pft_rt": "10"}]},
           "/krstock/inquiry/v1/dailyOrderExecution": {"Output_0": [{"iem_cd": "A111111", "sby_dit_cd_nm": "매수", "orr_qty": "3", "ny_cns_qty": "2", "orr_pr": "99000", "tot_cns_qty": "1"}, {"iem_cd": "A111111", "orr_qty": "1", "ny_cns_qty": "0"}]},
           "/common/inquiry/v1/depositWithdrawal": {"Output_0": [{"trd_dt": body.split('"iqr_sta_dt": "')[1][:4] + "0302", "trd_amt": "1000000", "sps_cd_krl_anm": k, "opi_cus_fnm": "가상 상대"} for k in ("이체입금", "배당금")]} if '"AA"' in body and '"iqr_sta_dt": "2026' in body else {"rsp_msg": "내역 없음"}}[path]
    return NhRes(json.dumps(out).encode())
old_key, B.APPKEY, B.urllib.request.urlopen = B.APPKEY, "BOSSKEYBOSS", nh
try:
    rows = [{"kind": "nh", "key": k, "secret": "SECRETSECRET", "who": w} for k, w in (("CUSTOMERONE", "가상 고객"), ("CUSTOMERTWO", "가상 둘"), ("BOSSKEYBOSS", ""))]
    B.LINKS = B.broker_links(json.dumps(rows))
    got = B.broker_list()["items"]
    assert got == [{"id": "nh-1111", "broker": "나무증권", "tail": "1111", "who": "가상 고객"}, {"id": "nh-2222", "broker": "나무증권", "tail": "2222", "who": "가상 둘"}], got
    v = B.broker_view("nh-1111")
    assert (v["balance"]["net"], v["balance"]["pnl"], v["balance"]["holdings"][0]["rate"]) == (1500000, 100000, 10) and [o["filled"] for o in v["orders"]] == [1], v
    B.broker_view("nh-2222")
    F = B.broker_flows("nh-1111"); assert [(r["note"], r["use"], r["in"]) for r in F["items"]] == [("이체입금", True, True), ("배당금", False, True)] and "가상 상대" not in str(F), F
    try: B.broker_order({"id": "nh-1111", "code": "111111", "side": "BUY", "type": "LMT", "qty": 1, "price": 1000, "cid": "cid-nh-0001"}); assert 0
    except RuntimeError: pass
    assert {p for p, _ in nh_sent} == {"/oauth2/token", *B.Namu.PATHS} and not any("BOSSKEY" in a for _, a in nh_sent)
    try: B.LINKS[0]._post("/krstock/order/v1/buy", {}); assert 0
    except B.BrokerError: pass
    assert not any(w in json.dumps([got, v], ensure_ascii=False) for w in ("CUSTOMER", "SECRET", "2010000", "TOK-"))
    blocked.add("CUSTOMERTWO"); B.LINKS = B.broker_links(json.dumps(rows))
    got = B.broker_list()["items"]
    assert got[0]["tail"] == "1111" and "앱키" in got[1]["error"] and B.broker_view("nh-1111")["balance"]["net"] == 1500000
    if os.name != "nt":
        try: B.broker_window(); assert 0
        except RuntimeError as e: assert "윈도우 PC" in str(e)
finally:
    B.APPKEY, B.urllib.request.urlopen, B.LINKS = old_key, real_open, []
assert "partisan.accounts" in B.SETTINGS_KEYS and "PARTISAN_BROKERS" not in os.environ
# 틱봉: 문서에 있는 항목(gubun 7 · xtick)만 보내고, 같은 초에 끝난 봉도 순서를 지킴
sent, real_rows = [], B._period_rows
try:
    B._period_rows = lambda inp, n: (sent.append(inp) or [{"bsop_date": "20261224", "bsop_time": t, "stck_oprc": "10", "stck_hgpr": "11", "stck_lwpr": "9", "stck_prpr": "10", "vol": "5"} for t in ("090002", "090001", "090001", "90000")], {})
    assert [b["t"][8:] for b in B.nh_chart("111111", "T100", 4)["bars"]] == ["090000", "090001", "090002", "090003"]
    assert sent[0]["gubun"] == "7" and sent[0]["xtick"] == "100"
finally:
    B._period_rows = real_rows
assert len(B.demo_chart("111111", "T30", 50)["bars"]) == 50
# 기록 백업: 목록·저장·되돌리기. 키와 토큰 파일은 담지 않고, 되돌리기 전에 지금 기록을 따로 남김
if not B.DEMO:
    parts = B._backup_parts()
    assert set(parts) == {"staff", "settings", "usage"} and not any(w in p for p in parts.values() for w in ("key", "token", "phone", "notion"))
    with open(parts["staff"], "w", encoding="utf-8") as f:
        json.dump({"mark": 1}, f)
    name = B.backup_run({"do": "now"})["saved"]
    assert name in B._backup_files()
    with open(parts["staff"], "w", encoding="utf-8") as f:
        json.dump({"mark": 2}, f)
    try:
        B.backup_run({"do": "restore", "file": "../" + name})
        raise SystemExit("목록에 없는 파일을 받음")
    except (ValueError, RuntimeError):
        pass
    B.backup_run({"do": "restore", "file": name})
    assert json.load(open(parts["staff"], encoding="utf-8"))["mark"] == 1 and len(B._backup_files()) >= 2
# 과거 시장 담당: 모양 견주기는 같은 모양이면 1, 겹친 때는 하나만. 날마다 1928년까지 거슬러 본 뒤 종목으로 넘어가고, 한 바퀴를 마치면 다음 달까지 쉼
import math, random
wave = [math.log(100 + 20 * math.sin(i / 40) + i * .01) for i in range(900)]
a = B.past_shape(wave, 400)
assert abs(B.past_like(a, a) - 1) < 1e-9 and B.past_like(a, B.past_shape([-x for x in wave], 400)) < -.99 and B.past_shape(wave, 100) is None and B.past_shape([1.0] * 300, 299) is None
assert B.past_near([(.9, "A", 500)], [(.95, "A", 560), (.8, "A", 900), (.7, "B", 500)]) == [(.95, "A", 560), (.8, "A", 900), (.7, "B", 500)]
assert B.past_after([0.0] * 10 + [math.log(.8)] * 5 + [math.log(1.1)] * 200, 5) == {"after": [10.0, 10.0, 10.0], "dip": -20.0}
days = [str(20070101 + i) for i in range(5)]; fall = B.past_crisis({"^KS11": (["200711%02d" % (i % 28 + 1) for i in range(60)] + ["20100101"], [math.log(v) for v in [100] * 20 + [50] * 40] + [math.log(101)])}, {})
assert [(c["name"], c["drop"], c["fell"], c["back"], c["like"]) for c in fall] == [("2008 금융위기", -50.0, 20, 40, None)], fall
old_demo, B.DEMO, P = B.DEMO, True, B.Past()
now, n = datetime(2026, 12, 24, 3, tzinfo=B.KST), 0
while P.d["day"] != "20261224":
    P.step(now); n += 1
assert n == 2026 - 1928 + 2 and P.d["near"]["코스피"]["list"] and P.d["usual"]["from"] and "예측이 아니라" in P.facts()["주의"]
while not P.d["last"]:
    P.step(now)
assert P.step(now) == 1800 and P.view()["eras"] and P.view()["phase"] == "" and "다음 달" in P.status
assert P.step(datetime(2027, 1, 2, 3, tzinfo=B.KST)) in (0, 12, 2, 5) and P.year
# 돌파를 사서 이탈 경고나 추세 이탈에 판 결과. 뒤 날짜를 잘라도 앞의 셈은 같고, 맞은 개수와 줄 이름이 매매 기준의 조건 수를 따름
box, short = {}, {}
rows = []
random.seed(4); px = 1000.0
for i in range(3000):
    o = px; px = max(50, px * (1 + random.gauss(.0004, .025))); rows.append({"t": (datetime(2012, 1, 1) + timedelta(days=i)).strftime("%Y%m%d"), "o": o, "h": max(o, px) * 1.01, "l": min(o, px) * .99, "c": px, "v": 5e6 * random.uniform(.5, 3)})
R7, every = B.rule_use(None), {x["t"] for x in rows}
B.past_breaks(B.eng_indicators(rows), {**R7, "drop": 5, "value": 1}, box, every); B.past_breaks(B.eng_indicators(rows[:2400]), {**R7, "drop": 5, "value": 1}, short, every)
assert box and all(x[0] >= x[1] and x[0] >= x[3] and abs(x[4] - x[5] - x[2]) < .1 for x in box.values()) and all(box[k][0] >= short[k][0] for k in short)
assert [x["name"] for x in B.past_break_rows({"old|0": [2, 1, 3.0, 2, 5.0, 2.0], "new|1": [1, 0, -2.0, 0, 0, 2.0]}, 7)] == ["돌파 7/7 (매수)", "돌파 6/7"] and B.past_break_rows({"old|0": [2, 1, 3.0, 2, 5.0, 2.0]}, 7)[0] == {"name": "돌파 7/7 (매수)", "n": 2, "win": 50, "hit5": 100, "avg": 1.5, "pf": 2.5, "old": 1.5, "new": None}
assert isinstance(P.view()["breaks"], list) and "돌파를사서경고나이탈까지" in P.facts()
assert {"soon", "rest"} & {k.split("|")[1] for k in box} and [x["name"] for x in B.past_break_rows({"new|rest": [2, 1, 3.0, 2, 5.0, 2.0], "new|full": [1, 0, -2.0, 0, 0, 2.0]}, 7)] == ["21~40일 쉬고 더 높은 값에서 다시", "5/7·6/7 뒤에 7/7"]
# 다 맞은 돌파(매수)는 차트처럼 돌파한 날 저가나 매도선 아래 종가, 또는 이탈 경고에서 팖
ind, want, hold, few, R2 = B.eng_indicators(rows), [], 0, {}, B.rule_use({"value": 1, "vol": 1.2, "buy": 1, "stop": 1, "ma": 20})
sm = B._sums(ind); B.past_breaks(ind, R2, few, every)
for i in range(B.RULE_FIRST, len(ind) - 122):
    if i > hold and B.rule_signal(ind, i, R2):
        j = next((j for j in range(i + 1, i + 121) if ind[j]["c"] < ind[i]["l"] or ind[j]["c"] < B._avg_at(sm, 20, j) or ind[j]["c"] < ind[j]["ma5"] and ind[j]["o"] - ind[j]["c"] > 1.2 * ind[j]["atr"] and ind[j]["v"] > ind[j - 1]["vol20"]), None)
        hold = j + 1 if j else i + 120
        want.append((ind[hold]["o" if j else "c"] / ind[i + 1]["o"] - 1) * 100 - .35)
seven = [sum(v) for v in zip(*(few.get(e + "|0", [0] * 6) for e in ("old", "new")))]
assert len(want) > 2 and seven[0] == len(want) and abs(seven[2] - sum(want)) < .05, (seven, len(want), sum(want))
# 파는 표시 뒤 거래가 멈췄다가 감자로 값이 20배가 되어 열려도 번 것으로 치지 않음
halt = rows[666:1566] + [{**x, **{z: rows[1565]["c"] for z in "ohlc"}, "v": 0} for x in rows[1566:1569]] + [{**x, **{z: x[z] * 20 for z in "ohlc"}} for x in rows[1569:1696]]; box = {}
L6 = B.past_six(B.eng_indicators(rows), {**R7, "drop": 5, "value": 1}, every); six = {}; B.past_six_add(six, L6); print("6/7", len(L6), B.past_six_rows(six)[:1])
assert all(x[1] >= -100 and x[3][0] == "all" for x in L6) and sum(v[0] for k, v in six.items() if k.endswith("|all")) == len(L6)
assert B.past_six(B.eng_indicators(rows[:-5]), {**R7, "drop": 5, "value": 1}, every) == [x for x in L6 if x[0] < rows[-5 - 61]["t"]]   # 뒤 날짜가 앞의 결과를 바꾸지 않음
B.past_breaks(B.eng_indicators(halt), {**R7, "drop": 5, "value": 1}, box, every); assert box and max(x[4] for x in box.values()) < 200, box
# 장이 끝나면 퀀트분석부 세 사람이 나눠 보고, 장중에는 윤가람 혼자
assert B.PAST_TEAM == ("past", "chart", "hunt") and set(P.view()["team"]) <= set(B.PAST_TEAM)
P.d["on"] = False; assert P.step(now) == 60 and P.view()["phase"] == ""
# 1970년 앞의 음수 시각도 날짜로
old_open, B.DEMO = B.urllib.request.urlopen, False
class Res:
    def __init__(s, d): s.d = json.dumps(d).encode()
    def __enter__(s): return s
    def __exit__(s, *a): return False
    def read(s, *a): return s.d
B.urllib.request.urlopen = lambda *a, **k: Res({"chart": {"result": [{"meta": {"gmtoffset": 0}, "timestamp": [-1325583000, -1325496600], "indicators": {"quote": [{"open": [0, None], "high": [17.6, None], "low": [17.6, None], "close": [17.6, None], "volume": [0, None]}]}}]}})
assert B.yahoo_long("^GSPC") == [{"t": "19271230", "o": 17.6, "h": 17.6, "l": 17.6, "c": 17.6, "v": 0}]
B.urllib.request.urlopen, B.DEMO = old_open, True
# 시장 위험: 200일선 위 비율과 1년 가운데 자리. 매수 신호에는 쓰이지 않음
up, dn = [("%04d" % i, 100 + i) for i in range(260)], [("%04d" % i, 1000 - i) for i in range(260)]
W = B.risk_width([up, dn, dn, up[:150]])
assert W[0]["t"] == "0199" and W[-1]["n"] == 3 and round(W[-1]["above"]) == 33 and W[-1]["top"] == 0, W[-1]
assert B.risk_place(list(range(100)), 50) == 50 and B.risk_place([1], 2) is None and [B.risk_level(x) for x in (None, 10, 50, 90)] == ["", "약함", "보통", "넓음"]
B.quote_flow = lambda c: {"items": [{"date": "202612%02d" % (28 - i), "close": 10000, "foreign": -100000} for i in range(20)]}
B._risk_work(); x = B.RISK_MARKET["out"]
assert x["foreign"]["sum5"] == -50 * x["foreign"]["n"] and x["foreign"]["sum20"] == 4 * x["foreign"]["sum5"], x["foreign"]
assert x["width"]["level"] and x["fx"]["price"] > 0 and x["foreign"]["n"] and not B.RISK_MARKET["error"]
B.DEMO = old_demo
import inspect
for f in (B.rule_signal, B.rule_table, B.eng_analyze, B.sig_check):
    assert not any(k in inspect.getsource(f) for k in ("RISK_MARKET", "PAST", "risk_market")), f.__name__

# 포즈 키: 누르면 Claude 앱이 앞으로 오고 음성 대화가 켜짐. 다시 누르면 끊고 하던 창으로. 앱이 꺼져 있으면 켜고, 설치돼 있지 않을 때만 비서실장 대화 주소를 엶
import nh_bridge as N_
class Desk:
    wins, now, log, voice, app = [7], 3, [], True, 0
    def front(self): return self.now
    def claude(self): return self.wins
    def show(self, h): self.now = h; self.log.append(("show", h))
    def hide(self, h): self.now = 0; self.log.append(("hide", h))
    def mic(self, h): self.log.append(("mic", h))
    def paste(self, h): self.log.append(("paste", h))
    def pause(self): self.log.append("pause")
    def talk(self, h, on): self.log.append(("talk" if on else "end", h)); return self.voice
    def start(self): self.log.append("start"); return self.app
urls = []; k_ = N_.ClaudeKey(Desk(), urls.append, lambda f: f())
k_.press(); k_.press(); k_.press(); k_.press(); assert k_.desk.log == [("show", 7), ("talk", 7), ("end", 7), ("hide", 7), ("show", 3)] * 2 and not urls, k_.desk.log
k_.desk.now = 7; k_.desk.log.clear(); k_.press(); k_.press(); assert k_.desk.log == [("talk", 7), ("end", 7)]   # 이미 Claude 를 보던 중이면 창은 그대로 두고 대화만 켜고 끊음
k_.press(); k_.desk.now = 3; k_.desk.log.clear(); k_.press(); assert k_.desk.log == [("show", 7), ("talk", 7)]   # 그새 다른 창으로 갔으면 다시 부름
k_.press(); k_.desk.voice = False; k_.desk.now = 3; k_.desk.log.clear(); k_.press(); k_.press(); assert k_.desk.log == [("show", 7), ("talk", 7), ("mic", 7), ("hide", 7), ("show", 3)], k_.desk.log   # 대화 단추가 없으면 받아쓰기로
k_.desk.voice = True; k_.desk.wins = []; k_.desk.app = 9; k_.desk.log.clear(); k_.press(); assert k_.desk.log == ["start", ("show", 9), ("talk", 9)] and not urls   # 앱이 꺼져 있으면 웹이 아니라 앱을 켬
k_.desk.app = 0; k_.desk.now = 3; k_.press(); assert urls == [N_.CLAUDE_CHAT]; k_.desk.wins = [7]
late = []; k_.go = late.append; k_.mine = False; k_.desk.now = 3; k_.press(); k_.press(); k_.desk.log.clear(); [f() for f in late]; assert k_.desk.log[-1] == ("end", 7) and ("mic", 7) not in k_.desk.log, k_.desk.log   # 켜지는 사이 다시 누르면 끊음
k_.go = lambda f: f()
ps = open(os.path.join(os.path.dirname(N_.__file__), "tools", "claude_talk.ps1"), "rb").read(); assert ps.startswith(b"\xef\xbb\xbf") and b"Talk to Claude" in ps and b"SendKeys" not in ps
sent = []; d_ = N_.ClaudeDesk.__new__(N_.ClaudeDesk); d_.u = type("U", (), {"keybd_event": staticmethod(lambda *a: sent.append(a[0]))})()
d_.front = lambda: 3; d_.mic(7); assert not sent; d_.front = lambda: 7; d_.mic(7); assert sent == [0x5B, 0x48, 0x48, 0x5B]   # 다른 창에는 키를 보내지 않음
sent.clear(); d_.paste(7); assert sent == [0x11, 0x56, 0x56, 0x11]; sent.clear(); d_.front = lambda: 3; d_.paste(7); assert not sent   # 그림도 Claude 창이 앞에 있을 때만 붙임
# 구간 말하기: 끌면 포즈 키와 같은 길로 부르고 그림을 붙인 다음 받아쓰기. 이미 올라와 있어도 내리지 않음. 그다음 포즈 키는 전처럼
k_.on = True; k_.desk.now = 3; k_.mine = False; k_.desk.log.clear(); k_.call(); assert k_.desk.log == ["pause"]; k_.press(); assert k_.desk.log[1:] == [("show", 7), ("talk", 7), ("paste", 7)], k_.desk.log
k_.desk.log.clear(); k_.call(); k_.press(); assert k_.desk.log == ["pause", ("talk", 7), ("paste", 7)]; k_.desk.log.clear(); k_.press(); assert ("paste", 7) not in k_.desk.log
k_.on = False; k_.desk.now = 3; k_.mine = False; k_.desk.log.clear(); k_.call(); assert ("paste", 7) in k_.desk.log and "pause" not in k_.desk.log
import tempfile as tf_
os_name, was_call, was_env = B.os.name, B.CALL_FILE, os.environ.get("NH_LAUNCHER"); B.CALL_FILE = os.path.join(tf_.mkdtemp(), "call"); assert N_.CALL_FILE == was_call
assert B.claude_call("127.0.0.1:8766") is False and not os.path.exists(B.CALL_FILE)   # 윈도우가 아니면 부르지 않음
os.environ["NH_LAUNCHER"] = "1"
try:
    B.os.name = "nt"; got = [B.claude_call(h) for h in ("pc.tail.ts.net", None, "127.0.0.1:8766")]
finally:
    B.os.name = os_name
    os.environ.pop("NH_LAUNCHER") if was_env is None else None
assert got == [False, False, True] and os.path.exists(B.CALL_FILE); B.CALL_FILE = was_call
assert N_.CLAUDE_CHAT in open("app/staff.js", encoding="utf-8").read()
print("BRIDGE PASS")
