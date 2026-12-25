"""업데이트 버튼 — 가짜 원격 저장소(임시 폴더)만 사용"""
import os, sys, subprocess, tempfile, shutil, json
T = tempfile.mkdtemp()
os.environ.update(HOME=T, GIT_CONFIG_NOSYSTEM="1")
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "tools"))
import updater as U

remote, dev = T + "/remote.git", T + "/dev"
def g(d, *a): subprocess.run(["git", "-C", d, "-c", "user.name=t", "-c", "user.email=t@t", *a], check=True, capture_output=True)
def put(d, name, text):
    os.makedirs(os.path.dirname(f"{d}/{name}"), exist_ok=True)
    with open(f"{d}/{name}", "w") as f: f.write(text)
def release(v, **files):
    put(dev, "version.json", json.dumps({"version": v}))
    for k, t in files.items(): put(dev, k.replace("__", "/") + ".py", t)
    g(dev, "add", "-A"); g(dev, "commit", "-qm", "버전 " + v); g(dev, "push", "-q", "origin", "HEAD:main")
def fails(word, **kw):
    try: U.apply(**kw)
    except U.UpdateError as e: assert word in str(e), e; return
    raise SystemExit("오류가 나야 함: " + word)

subprocess.run(["git", "init", "-q", "--bare", "-b", "main", remote], check=True); subprocess.run(["git", "init", "-q", "-b", "main", dev], check=True)
g(dev, "remote", "add", "origin", remote); put(dev, ".gitignore", "krx_state*.json\n"); release("1.0", nh_bridge_core="a=1")

# 연결된 폴더
pc = U.HERE = T + "/pc"; U.URL = remote
subprocess.run(["git", "clone", "-q", remote, pc], check=True)
assert U.check()["state"] == "latest" and U.apply()["state"] == "latest"
release("1.1", other="x=1"); r = U.check()
assert r["state"] == "available" and r["next"] == "1.1" and r["notes"] == ["버전 1.1"] and U._version() == "1.0", r
r = U.apply(); assert r["state"] == "updated" and r["version"] == "1.1" and r["restart"] is False
# 버전 점검이 읽는 바뀐 것: 커밋 글의 꼬리표는 빼고 버전마다
put(dev, "version.json", json.dumps({"version": "1.15"})); g(dev, "add", "-A"); g(dev, "commit", "-qm", "제목\n\n- 첫째\n- 둘째: 설명\n\nCo-Authored-By: a <a@a>\nClaude-Session: https://x"); g(dev, "push", "-q", "origin", "HEAD:main"); U.apply()
L = U.log(2); assert L[0] == {"version": "1.15", "title": "제목", "lines": ["첫째", "둘째: 설명"]} and L[1]["version"] == "1.1", L
release("1.2", nh_bridge_core="a=2"); assert U.apply()["restart"] is True
# 지난 버전 셋으로 되돌리기: 켤 때 그대로, 업데이트를 누르면 최신으로
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "tools", "updater.py"), encoding="utf-8") as f: code_ = f.read()
def stops(word, rev):
    try: U.rollback(rev)
    except U.UpdateError as e: assert word in str(e), e; return
    raise SystemExit("멈춰야 함: " + word)
release("1.21", tools__updater=code_); release("1.22", nh_bridge_core="a=3"); release("1.23", other="x=2"); U.apply()
L = U.olds(); assert [(x["version"], x["stay"]) for x in L] == [("1.22", True), ("1.21", True), ("1.2", False)] and len(L[0]["day"]) == 8, L
put(pc, "krx_state.json", "mine"); r = U.rollback(L[1]["rev"]); assert r["version"] == "1.21" == U._version() and r["restart"] is True and open(pc + "/nh_bridge_core.py").read() == "a=2" and open(pc + "/krx_state.json").read() == "mine"
assert [x["version"] for x in U.olds()] == ["1.23", "1.22", "1.2"] and U.held()
assert U.apply(link=False, ask=False)["state"] == "held" and U._version() == "1.21" and U.check()["next"] == "1.23"
for bad in ("HEAD", "0" * 40, "--hard"): stops("버전이 아닙니다", bad)
r = U.apply(); assert r["version"] == "1.23" and r["restart"] is True and not U.held()
U.rollback(U.olds()[0]["rev"]); U.rollback(U.olds()[0]["rev"]); assert U._version() == "1.23" and not U.held(), "원래 버전으로 돌아오면 고정이 풀림"
put(pc, "other.py", "mine"); stops("other.py", U.olds()[0]["rev"]); assert open(pc + "/other.py").read() == "mine"
g(pc, "checkout", "--", "other.py"); g(pc, "commit", "-q", "--allow-empty", "-m", "내 커밋"); stops("커밋", U.olds()[0]["rev"]); g(pc, "reset", "-q", "--hard", "origin/main")
# 고친 파일은 덮어쓰지 않음
put(pc, "other.py", "mine"); release("1.3", other="x=3"); fails("other.py"); assert open(pc + "/other.py").read() == "mine"
g(pc, "checkout", "--", "other.py"); assert U.apply()["version"] == "1.3"

# ZIP 폴더: 켤 때는 건드리지 않고, 버튼을 누르면 연결. 다른 파일·개인 파일은 남음
z = U.HERE = T + "/zip"; shutil.copytree(pc, z, ignore=shutil.ignore_patterns(".git")); put(z, "other.py", "old zip"); put(z, "krx_state.json", "{}")
release("1.4", new="n=1"); assert U.check()["state"] == "unlinked"; fails("연결되지 않은", link=False); assert not os.path.exists(z + "/.git")
U.URL = T + "/none.git"; fails("GitHub"); assert not os.path.exists(z + "/.git"), "실패하면 되돌림"
U.URL = remote; r = U.apply(); assert r["version"] == "1.4" and os.path.exists(z + "/new.py") and os.path.exists(z + "/krx_state.json") and not U._edited()
assert "old zip" in U.git("stash", "show", "-p").stdout
release("1.5"); assert U.apply()["version"] == "1.5"
# 새 버전이 이미 확인돼 있으면 다시 받지 않고 바로 적용
release("1.6"); assert U.check()["next"] == "1.6"; real, U._fetch = U._fetch, None; assert U.apply()["version"] == "1.6"; U._fetch = real

# 창 없이 도는 실행기: 넘겨받은 출력이 닫혀 있어도 중계기가 켜지고, 키 없이 기록 파일에 남음
import time, urllib.request, urllib.error, socket
src, w = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."), T + "/bg"
os.makedirs(w + "/tools")
for f in ("nh_bridge.py", "nh_bridge_core.py", "tools/updater.py", "tools/page_server.py"): shutil.copy(os.path.join(src, f), w + "/" + f)
with socket.socket() as k: k.bind(("127.0.0.1", 0)); port = str(k.getsockname()[1])
r_, w_ = os.pipe(); os.close(r_)
p = subprocess.Popen([sys.executable, "-u", w + "/nh_bridge.py", "--demo"], env=dict(os.environ, NH_BG="1", NH_RELAUNCH="1", BRIDGE_PORT=port, PYTHONIOENCODING="utf-8"), stdin=subprocess.DEVNULL, stdout=w_, stderr=w_); os.close(w_)
def up():
    try: urllib.request.build_opener(urllib.request.ProxyHandler({})).open(f"http://127.0.0.1:{port}/health", timeout=2)
    except urllib.error.HTTPError: return True
    except OSError: return False
for _ in range(50):
    if up(): break
    time.sleep(.2)
alive = up() and p.poll() is None
subprocess.run(["pkill", "-f", w + "/"])
assert alive, "창 없이 켜지지 않음"
assert "실행기" in open(w + "/logs/bridge.log", encoding="utf-8").read()
# 창 없이 켜기: 켜져 있으면 화면만, 꺼져 있으면 뒤에서 켜고 화면을 엶. 키가 없으면 켜지 않음
sys.path.insert(0, src)
import nh_bridge as L, webbrowser
ran, opened, on, said = [], [], {8792}, []
webbrowser.open = opened.append; L.serve_page = lambda: None; L.tell = said.append; L.port_open = lambda p: p in on; L.time.sleep = lambda s: None
class Fake:
    DEVNULL = subprocess.DEVNULL
    @staticmethod
    def call(cmd, **k): ran.append(cmd); on.add(8766); return code
L.subprocess, code = Fake, 0
L.load_keys = lambda: None; assert L.open_app() == 1 and said and not opened
L.load_keys = lambda: {"NH_APPKEY": "x"}; assert L.open_app() == 0 and ran[0][-2:] == ["--auto", "--background"] and len(opened) == 1
assert L.open_app() == 0 and len(ran) == 1 and len(opened) == 2, "켜져 있으면 다시 켜지 않음"
on.discard(8766); code = 1; said.clear(); assert L.open_app() == 1 and "bridge.log" in said[0]
# git 없음 → 안내
U.find_git = lambda: ""; fails("GitHub Desktop")
shutil.rmtree(T); print("UPDATE PASS")

# 주문서는 내 문서의 따로 둔 폴더로. 사용자가 고친 것과 받은 그림은 그대로, 없어진 것은 내가 놓은 것만 지움
doc = T + "/doc"; os.makedirs(doc); U.HERE = T + "/src"; put(U.HERE, "docs/주문서/index.html", "1"); put(U.HERE, "docs/주문서/a.md", "가"); put(U.HERE, "docs/주문서/b.jpg", "그림")
assert U.papers() == "" and not os.listdir(doc); os.environ["PARTISAN_PAPERS"] = doc; o = U.papers(); rd = lambda n: open(f"{o}/{n}").read()
assert o == doc + "/파르티잔 주문서" and rd("주문서 열기.html") == "1" and os.path.isdir(o + "/받은 그림")
put(o, "a.md", "내가 고침"); put(o, "받은 그림/1.png", "x"); put(o, "b2.jpg", "내 것"); put(U.HERE, "docs/주문서/index.html", "2"); put(U.HERE, "docs/주문서/a.md", "나"); os.remove(U.HERE + "/docs/주문서/b.jpg"); U.papers()
assert rd("주문서 열기.html") == "2" and rd("a.md") == "내가 고침" and rd("b2.jpg") == "내 것" and rd("받은 그림/1.png") == "x" and not os.path.exists(o + "/b.jpg")
print("주문서 폴더 통과")
