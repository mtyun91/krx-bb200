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
