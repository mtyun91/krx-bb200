"""프로그램 업데이트 — 화면의 '업데이트' 버튼과 실행기가 같이 씀. GitHub main 을 이 폴더로 받는다.

이 PC에서 고친 파일이 있으면 덮어쓰지 않고 멈춘다. ZIP 으로 받은 폴더는 버튼을 처음 누를 때 GitHub 에 연결한다.
"""
import glob
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import threading
import time

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = "https://github.com/mtyun91/krx-bb200.git"
LOCK = threading.Lock()
seen = 0.0   # 마지막으로 GitHub 를 확인한 시각


class UpdateError(RuntimeError):
    pass


def find_git():
    """git 이 따로 없으면 GitHub Desktop 에 들어 있는 것을 씀"""
    g = shutil.which("git")
    if g:
        return g
    base = os.environ.get("LOCALAPPDATA", "")
    found = glob.glob(os.path.join(base, "GitHubDesktop", "app-*", "resources", "app", "git", "cmd", "git.exe")) if base else []
    return max(found, key=os.path.getmtime) if found else ""


def git(*a, timeout=60, ask=False):
    exe = find_git()
    if not exe:
        raise UpdateError("이 PC에 git 이 없습니다. GitHub Desktop 을 설치하면 됩니다")
    kw = dict(cwd=HERE, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=timeout, stdin=subprocess.DEVNULL,
              env=dict(os.environ, GIT_TERMINAL_PROMPT="0", GCM_INTERACTIVE="auto" if ask else "never"))
    if os.name == "nt":
        kw["creationflags"] = 0x08000000   # 창 없음
    return subprocess.run([exe, *a], **kw)


def linked():
    return os.path.exists(os.path.join(HERE, ".git")) and git("rev-parse", "-q", "--verify", "HEAD").returncode == 0


def _fetch(ask):
    global seen
    helper = [] if git("config", "credential.helper").stdout.strip() or os.name != "nt" else ["-c", "credential.helper=manager"]
    try:
        r = git(*helper, "fetch", "-q", "origin", "main", timeout=75 if ask else 40, ask=ask)
    except subprocess.TimeoutExpired:
        raise UpdateError("GitHub 응답이 없습니다. PC에 GitHub 로그인 창이 떠 있으면 로그인한 뒤 다시 누르세요")
    if r.returncode:
        e = r.stderr.lower()
        if any(w in e for w in ("authentication", "could not read", "403", "not found", "credential", "terminal prompts")):
            raise UpdateError("GitHub 로그인이 필요합니다. PC에서 업데이트를 누르고 로그인 창에서 로그인하세요")
        raise UpdateError("GitHub 에 연결하지 못했습니다. 인터넷을 확인하세요")
    seen = time.time()


def _version(rev=None):
    try:
        if rev:
            return json.loads(git("show", rev + ":version.json").stdout)["version"]
        with open(os.path.join(HERE, "version.json"), encoding="utf-8") as f:
            return json.load(f)["version"]
    except (OSError, ValueError, KeyError):
        return ""


def _edited():
    return [l[3:] for l in git("-c", "core.quotepath=off", "status", "--porcelain", "--untracked-files=no").stdout.splitlines()]


PAPERS = os.path.join("docs", "주문서")   # 저장소 안의 결과물 폴더
LIST = ".파르티잔 목록.json"


def _documents():
    """이 PC의 내 문서. 원드라이브로 옮겨 두었으면 그 자리"""
    if os.environ.get("PARTISAN_PAPERS"):
        return os.environ["PARTISAN_PAPERS"]
    if os.name == "nt":
        import ctypes
        buf = ctypes.create_unicode_buffer(600)
        return buf.value if ctypes.windll.shell32.SHGetFolderPathW(None, 5, None, 0, buf) == 0 else ""
    return os.path.expanduser("~/Documents") if sys.platform == "darwin" else ""


def papers():
    """주문서를 내 문서의 '파르티잔 주문서'에 맞춰 둠. 코드 폴더와 섞이지 않게 따로 둔 사본이라, 여기서 놓은 파일만 고치고 지운다.
    사용자가 고친 파일과 '받은 그림' 폴더는 건드리지 않음. 실패해도 업데이트를 막지 않음"""
    try:
        home, src = _documents(), os.path.join(HERE, PAPERS)
        if not home or not os.path.isdir(home) or not os.path.isdir(src):
            return ""
        out = os.path.join(home, "파르티잔 주문서")
        os.makedirs(os.path.join(out, "받은 그림"), exist_ok=True)
        try:
            with open(os.path.join(out, LIST), encoding="utf-8") as f:
                old = {k: v for k, v in json.load(f).items() if k == os.path.basename(k)}
        except (OSError, ValueError, AttributeError):
            old = {}
        sha = lambda p: hashlib.sha256(open(p, "rb").read()).hexdigest() if os.path.isfile(p) else ""
        new = {}
        for name in sorted(os.listdir(src)):
            a, b = os.path.join(src, name), os.path.join(out, "주문서 열기.html" if name == "index.html" else name)
            if not os.path.isfile(a):
                continue
            key, want, have = os.path.basename(b), sha(a), sha(b)
            if have and have != want and old.get(key) != have:   # 내가 놓은 그대로가 아니면 사용자가 고친 것
                continue
            if have != want:
                shutil.copyfile(a, b)
            new[key] = want
        for key, was in old.items():
            if key not in new and sha(os.path.join(out, key)) == was:
                os.remove(os.path.join(out, key))
        if new != old:
            with open(os.path.join(out, LIST), "w", encoding="utf-8") as f:
                json.dump(new, f, ensure_ascii=False)
        return out
    except Exception:
        return ""


def check():
    """새 버전이 있는지만 봄 — 코드는 바꾸지 않음"""
    papers()
    if not linked():
        return {"state": "unlinked", "version": _version()}
    with LOCK:
        _fetch(False)
        n = int(git("rev-list", "--count", "HEAD..origin/main").stdout.strip() or 0)
        return {"state": "available" if n else "latest", "version": _version(), "next": _version("origin/main") if n else "",
                "notes": git("log", "-10", "--format=%s", "HEAD..origin/main").stdout.splitlines() if n else []}


def log(n=6):
    """최근 버전마다 바뀐 것. 커밋 글의 꼬리표(이름: 값)는 뺌"""
    if not linked():
        return []
    out = []
    for row in git("log", f"-{n}", "--format=%H%x1f%s%x1f%b%x1e").stdout.split("\x1e"):
        part = row.strip("\n").split("\x1f")
        if len(part) == 3:
            lines = [x.strip().removeprefix("- ") for x in part[2].splitlines() if x.strip() and not re.match(r"[A-Za-z][A-Za-z-]*: ", x)]
            out.append({"version": _version(part[0]), "title": part[1][:200], "lines": [x[:300] for x in lines[:12]]})
    return out


# ── 지난 버전으로 되돌리기(IT부). 되돌린 버전은 .git 안에 적어 두고, 화면에서 업데이트를 누를 때까지 켤 때 저절로 최신으로 가지 않게 함
HOLD, KEEP = "partisan-hold.json", 3


def _head():
    return git("rev-parse", "HEAD").stdout.strip()


def held():
    """되돌려 둔 상태면 {rev, top}. 그 뒤 다른 방법으로 버전이 바뀌었으면 없는 것으로 봄"""
    try:
        with open(os.path.join(HERE, ".git", HOLD), encoding="utf-8") as f:
            d = json.load(f)
        return d if d["rev"] == _head() and re.fullmatch(r"[0-9a-f]{40}", d["top"]) else None
    except (OSError, ValueError, KeyError, TypeError):
        return None


def _hold(d):
    path = os.path.join(HERE, ".git", HOLD)
    if d:
        with open(path, "w", encoding="utf-8") as f:
            json.dump(d, f)
    elif os.path.exists(path):
        os.remove(path)


def olds():
    """되돌릴 수 있는 버전 셋. 되돌린 뒤에는 원래 쓰던 버전도 들어감. stay 가 거짓인 옛 버전은 다음에 켤 때 최신으로 돌아감"""
    if not linked():
        return []
    h, now, out, names = held(), _head(), [], {_version()}
    for row in git("log", "--first-parent", "-20", "--date=format:%Y%m%d", "--format=%H%x1f%cd%x1f%s", h["top"] if h else now).stdout.splitlines():
        rev, day, title = (row.split("\x1f") + ["", ""])[:3]
        v = _version(rev)
        if rev != now and v and v not in names and len(out) < KEEP:
            names.add(v)
            out.append({"rev": rev, "version": v, "day": day, "title": title[:120], "stay": "partisan-hold" in git("show", rev + ":tools/updater.py").stdout})
    return out


def rollback(rev):
    """olds() 에 있는 버전으로만. 이 PC에서 고친 파일이나 이 PC에만 있는 커밋이 있으면 멈춤"""
    if not LOCK.acquire(timeout=45):
        raise UpdateError("이미 업데이트 중입니다")
    try:
        row = next((x for x in olds() if x["rev"] == rev), None)
        if not row:
            raise UpdateError("되돌릴 수 있는 버전이 아닙니다")
        mine = _edited()
        if mine:
            raise UpdateError("이 PC에서 고친 파일이 있어 멈췄습니다: " + ", ".join(mine[:3]))
        now, h, before, files = _head(), held(), _version(), _stamp()
        if git("merge-base", "--is-ancestor", now, "origin/main").returncode:
            raise UpdateError("이 PC에만 있는 커밋이 있어 되돌리지 않았습니다")
        top = h["top"] if h else now
        if git("reset", "-q", "--keep", rev).returncode or _head() != rev:
            raise UpdateError("파일이 잠겨 있어 되돌리지 못했습니다")
        _hold(None if rev == top else {"rev": rev, "top": top})
        new = _stamp()
        return {"state": "updated", "before": before, "version": _version(), "restart": any(files[k] != new[k] for k in files if "page_server" not in k)}
    finally:
        LOCK.release()


def _link():
    """ZIP 폴더를 GitHub 에 연결. 다른 부분은 지우지 않고 git stash 에 보관"""
    fresh = not os.path.exists(os.path.join(HERE, ".git"))
    if git("init", "-q", "-b", "main").returncode:
        raise UpdateError("이 폴더를 GitHub 에 연결하지 못했습니다")
    try:
        git("remote", "add", "origin", URL)
        _fetch(True)
    except BaseException:
        if fresh:   # 방금 만든 빈 연결만 지움
            shutil.rmtree(os.path.join(HERE, ".git"), ignore_errors=True)
        raise
    git("reset", "-q", "origin/main")
    git("branch", "-q", "-u", "origin/main")
    if _edited():
        r = git("-c", "user.name=partisan", "-c", "user.email=partisan@localhost", "stash", "push", "-q", "-m", "ZIP 폴더와 다른 부분 보관")
        if r.returncode or _edited():
            raise UpdateError("폴더를 최신으로 맞추지 못했습니다. 프로그램을 끄고 다시 시도하세요")


def _stamp():
    out = {}
    for rel in ("nh_bridge_core.py", "nh_bridge.py", "tools/updater.py", "tools/page_server.py"):
        try:
            with open(os.path.join(HERE, rel), "rb") as f:
                out[rel] = f.read()
        except OSError:
            out[rel] = b""
    return out


def apply(link=True, ask=True):
    """최신 코드를 받음. restart 가 참이면 실행기가 중계기를 스스로 다시 켬"""
    if not LOCK.acquire(timeout=45):
        raise UpdateError("이미 업데이트 중입니다")
    try:
        before, files = _version(), _stamp()
        if not ask and linked() and held():   # 되돌려 둔 버전은 켤 때 그대로 둠
            return {"state": "held", "before": before, "version": before, "restart": False}
        if not linked():
            if not link:
                raise UpdateError("GitHub 와 연결되지 않은 폴더입니다. 화면의 업데이트를 누르면 연결합니다")
            _link()
        else:
            mine = _edited()
            if mine:
                raise UpdateError("이 PC에서 고친 파일이 있어 멈췄습니다: " + ", ".join(mine[:3]) + (f" 외 {len(mine) - 3}개" if len(mine) > 3 else ""))
            # 버튼에 새 버전이 이미 떠 있으면 방금 받아 둔 것이므로 다시 받지 않음
            if time.time() - seen > 600 or git("rev-list", "--count", "HEAD..origin/main").stdout.strip() in ("", "0"):
                _fetch(ask)
            if git("merge", "--ff-only", "-q", "origin/main").returncode:
                raise UpdateError("이 PC에만 있는 커밋이 있거나 파일이 잠겨 있어 받지 못했습니다")
        _hold(None)
        papers()
        after = _version()
        now = _stamp()
        return {"state": "latest" if before == after and files == now else "updated", "before": before, "version": after, "restart": any(files[k] != now[k] for k in files if "page_server" not in k)}
    finally:
        LOCK.release()
