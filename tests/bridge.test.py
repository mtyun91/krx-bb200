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

# 주문 결과: 접수 · 거부 확정 · 확인 불가 (모두 가짜 응답). 한도는 거부 확정일 때만 되돌림
B.TRADE_DAY_FILE = os.path.join(tempfile.mkdtemp(), "day.json")
B.trade_available = lambda: True
B.trade_check_acct = lambda: None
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


used = lambda: B._day_used()[1]
assert result({"Output_0": {"mkt_orr_no": "5"}}, "a") == "ok" and used() == 1000 and calls[-1][1]["rmt_mkt_cd"] == "KRX"
n = len(calls)
assert result({"Output_0": {"mkt_orr_no": "6"}}, "a") == "unknown" and len(calls) == n and used() == 1000, "같은 요청은 다시 보내지 않음"
assert result({"rsp_msg": "증거금 부족"}, "b") == "rejected" and used() == 1000
assert result(boom(RuntimeError("HTTP 400: x")), "c") == "rejected" and used() == 1000
assert result(boom(RuntimeError("HTTP 500: x")), "d") == "unknown" and used() == 2000
assert result(boom(TimeoutError("t")), "e") == "unknown" and used() == 3000
assert result({}, "f") == "unknown" and used() == 4000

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
assert B.STAFF_FILE.startswith(os.environ["HOME"]) and B.staff_list() == {"items": [], "notes": []}
meet = {"id": "m1", "at": "2026-11-05 09:40:00", "day": "20261105", "code": "111111", "name": "가상", "price": 100, "items": [{"who": "risk", "stance": "매수!", "conf": 9, "text": "x" * 9000}]}
B.staff_add(meet); B.staff_add(meet); B.staff_add({**meet, "id": "m2"})
got = B.staff_list()["items"]
assert [m["id"] for m in got] == ["m2", "m1"] and got[0]["items"][0]["stance"] == "" and got[0]["items"][0]["conf"] is None and len(got[0]["items"][0]["text"]) == 4000
for bad in (None, {}, {**meet, "id": "m3", "code": "../x"}, {**meet, "id": "m3", "day": "x"}):
    try:
        B.staff_add(bad); raise SystemExit("형식 오류가 나야 함")
    except RuntimeError:
        pass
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
B.market_index = lambda sym, rng="": {"bars": IDX}
asked = []
B.nh_daily = lambda code, n: (asked.append(code), {"bars": PX})[1]
r = B.staff_settle()
assert r["graded"] == 2 and asked == ["111111"] and all(m["grade"]["to"] == "20261112" for m in r["items"])
assert B.staff_settle()["graded"] == 0 and asked == ["111111"], "이미 채점한 회의는 다시 묻지 않음"
B.staff_add({**meet, "id": "m5", "code": "222222"})
B.nh_daily = lambda code, n: boom(RuntimeError("시세 오류"))(0)
assert B.staff_settle()["failed"] == "시세 오류" and not B.staff_list()["items"][0].get("grade")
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
print("BRIDGE PASS")
