"""
나무 PLUG 중계기 실행기 — 키는 처음 한 번만 입력하고, 중계기 본체(nh_bridge_core.py)가 바뀌면 본체만 자동으로 다시 띄운다.

- 앱키·시크릿은 이 실행기의 메모리에만 두고, 본체에는 환경변수로만 넘긴다 (파일에 저장하지 않음).
- 본체 코드를 고치면 1초 안에 알아채서 문법을 먼저 확인하고, 문제없을 때만 본체를 다시 시작한다.
  문법 오류가 있으면 지금 돌던 본체를 그대로 둔다.
- 본체가 갑자기 죽으면 3초 뒤 다시 띄운다.

    python nh_bridge.py --ask           (실제 시세 — 앱키·시크릿 입력)
    python nh_bridge.py --ask --trade   (+ 실계좌 주문 — 계좌번호·환경 입력)
    python nh_bridge.py --demo          (가짜 시세)
    python nh_bridge.py --ask --background   (키를 입력한 뒤 창 없이 뒤에서 돎 — 창을 닫아도 계속, 끄기는 윈도우_중계기_끄기.bat)
    python nh_bridge.py --setup-autostart    (키를 이 PC에 암호화 저장 + 윈도우 로그인 때 자동으로 켜기)
    python nh_bridge.py --remove-autostart   (자동 켜기 끄기)   ·   --forget (저장된 키 지우기)

키 저장: 사용자가 고른 경우에만, 윈도우는 DPAPI(이 윈도우 사용자 계정으로만 풀림), 맥은 키체인에 저장한다.
저장 위치는 저장소 밖(사용자 폴더 .partisan_keys / 키체인)이라 git 에 들어가지 않는다. 값은 화면·기록에 찍지 않는다.
종료: Ctrl+C
"""
import base64
import json
import os
import py_compile
import socket
import subprocess
import sys
import threading
import time

HERE = os.path.dirname(os.path.abspath(__file__))
CORE = os.path.join(HERE, "nh_bridge_core.py")
UPDATER = os.path.join(HERE, "tools", "updater.py")
PAGE = os.path.join(HERE, "tools", "page_server.py")
sys.path.insert(0, os.path.join(HERE, "tools"))
import updater


def hidden_input(prompt):
    """콘솔 에코를 끈 채 한 줄 입력 — 내장 터미널(ConPTY)에서도 동작하도록 표준입력으로 읽음"""
    print(prompt, end="", flush=True)
    if os.name == "nt":
        import ctypes
        import ctypes.wintypes
        k32 = ctypes.windll.kernel32
        handle = k32.GetStdHandle(-10)
        mode = ctypes.wintypes.DWORD()
        if k32.GetConsoleMode(handle, ctypes.byref(mode)):
            k32.SetConsoleMode(handle, mode.value & ~0x0004)  # ENABLE_ECHO_INPUT 끔
            try:
                line = sys.stdin.readline()
            finally:
                k32.SetConsoleMode(handle, mode.value)
                print()
            return line.strip()
    import getpass
    return getpass.getpass("").strip()


# ── 키 저장 (사용자가 고른 경우에만) ─────────────────────────────────────────
KEY_FIELDS = ("NH_APPKEY", "NH_APPSECRET", "ANTHROPIC_API_KEY", "GEMINI_API_KEY", "NOTION_TOKEN", "CLAUDE_FIRE_URL", "CLAUDE_FIRE_TOKEN", "NH_ACCT_NO", "NH_TRADE_ENV", "NH_MAX_ORDER", "NH_MAX_DAY", "PARTISAN_BROKERS")
KEY_FILE = os.path.join(os.path.expanduser("~"), ".partisan_keys")
MAC_SERVICE, MAC_ACCOUNT = "partisan-bridge", "keys"


def _dpapi(data, protect):
    """윈도우 DPAPI — 이 윈도우 사용자 계정으로 로그인한 상태에서만 풀리는 암호화"""
    import ctypes
    import ctypes.wintypes as wt

    class BLOB(ctypes.Structure):
        _fields_ = [("cbData", wt.DWORD), ("pbData", ctypes.POINTER(ctypes.c_char))]

    buf = ctypes.create_string_buffer(data, len(data))
    src = BLOB(len(data), ctypes.cast(buf, ctypes.POINTER(ctypes.c_char)))
    out = BLOB()
    crypt = ctypes.windll.crypt32
    if protect:
        ok = crypt.CryptProtectData(ctypes.byref(src), ctypes.c_wchar_p("partisan"), None, None, None, 0x1, ctypes.byref(out))
    else:
        ok = crypt.CryptUnprotectData(ctypes.byref(src), None, None, None, None, 0x1, ctypes.byref(out))
    if not ok:
        raise OSError("윈도우 암호화(DPAPI) 실패")
    try:
        return ctypes.string_at(out.pbData, out.cbData)
    finally:
        ctypes.windll.kernel32.LocalFree(out.pbData)


def can_save_keys():
    return os.name == "nt" or sys.platform == "darwin"


def save_keys(values):
    raw = json.dumps({k: v for k, v in values.items() if k in KEY_FIELDS and v}).encode("utf-8")
    if os.name == "nt":
        with open(KEY_FILE, "w", encoding="ascii") as f:
            f.write("dpapi:" + base64.b64encode(_dpapi(raw, True)).decode("ascii"))
    elif sys.platform == "darwin":
        subprocess.run(["security", "add-generic-password", "-U", "-s", MAC_SERVICE, "-a", MAC_ACCOUNT,
                        "-w", base64.b64encode(raw).decode("ascii")], check=True, capture_output=True)
    else:
        raise OSError("이 운영체제에서는 키 저장을 지원하지 않아요")


def load_keys():
    try:
        if os.name == "nt":
            with open(KEY_FILE, encoding="ascii") as f:
                text = f.read().strip()
            if not text.startswith("dpapi:"):
                return None
            raw = _dpapi(base64.b64decode(text[6:]), False)
        elif sys.platform == "darwin":
            r = subprocess.run(["security", "find-generic-password", "-s", MAC_SERVICE, "-a", MAC_ACCOUNT, "-w"],
                               capture_output=True, text=True)
            if r.returncode != 0:
                return None
            raw = base64.b64decode(r.stdout.strip())
        else:
            return None
        data = json.loads(raw.decode("utf-8"))
        return {k: str(v) for k, v in data.items() if k in KEY_FIELDS and v} or None
    except (OSError, ValueError):
        return None


def forget_keys():
    if os.name == "nt":
        try:
            os.remove(KEY_FILE)
        except OSError:
            pass
    elif sys.platform == "darwin":
        subprocess.run(["security", "delete-generic-password", "-s", MAC_SERVICE, "-a", MAC_ACCOUNT], capture_output=True)


# ── 윈도우 로그인 때 자동으로 켜기 (시작프로그램 폴더의 바로가기) ─────────────
SHORTCUT_NAME = "Partisan bridge.lnk"


def _startup_dir():
    return os.path.join(os.environ.get("APPDATA", ""), "Microsoft", "Windows", "Start Menu", "Programs", "Startup")


def _ps_quote(p):
    return "'" + p.replace("'", "''") + "'"


def install_autostart():
    pyw = os.path.join(os.path.dirname(sys.executable), "pythonw.exe")
    if not os.path.exists(pyw):
        pyw = sys.executable
    lnk = os.path.join(_startup_dir(), SHORTCUT_NAME)
    args = '"' + os.path.abspath(__file__) + '" --auto --background --serve'
    script = ("$s=(New-Object -ComObject WScript.Shell).CreateShortcut(" + _ps_quote(lnk) + ");"
              "$s.TargetPath=" + _ps_quote(pyw) + ";$s.Arguments=" + _ps_quote(args) + ";"
              "$s.WorkingDirectory=" + _ps_quote(HERE) + ";$s.WindowStyle=7;$s.Description='Partisan bridge';$s.Save()")
    subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", script], check=True)
    return lnk


def install_desktop_icon(only_existing=False):
    """바탕화면 '파르티잔' 아이콘 — 꺼져 있으면 켜고, 켜져 있으면 화면만 엶. only_existing: 이미 있는 아이콘의 그림·폴더만 맞춤"""
    pyw = os.path.join(os.path.dirname(sys.executable), "pythonw.exe")
    target, opts = (pyw, '"' + os.path.abspath(__file__) + '" --open') if os.path.exists(pyw) else (os.path.join(HERE, "윈도우_뒤에서_켜기.bat"), "")
    script = ("$d=[Environment]::GetFolderPath('Desktop');$p=Join-Path $d '파르티잔.lnk';" + ("if(-not(Test-Path $p)){exit 3};" if only_existing else "") +
              "$s=(New-Object -ComObject WScript.Shell).CreateShortcut($p);"
              "$s.TargetPath=" + _ps_quote(target) + ";$s.Arguments=" + _ps_quote(opts) + ";$s.WorkingDirectory=" + _ps_quote(HERE) + ";$s.IconLocation=" + _ps_quote(os.path.join(HERE, "app", "img", "partisan.ico")) + ";$s.WindowStyle=7;$s.Save()")
    try:
        return subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", script], capture_output=True, stdin=subprocess.DEVNULL, creationflags=0x08000000).returncode == 0
    except OSError:
        return False


def remove_autostart():
    try:
        os.remove(os.path.join(_startup_dir(), SHORTCUT_NAME))
        return True
    except OSError:
        return False


def port_open(port):
    with socket.socket() as s:
        s.settimeout(0.5)
        return s.connect_ex(("127.0.0.1", port)) == 0


def serve_page():
    """화면 서버(8792)를 창 없이 켬. 이 폴더의 서버가 이미 켜져 있으면 스스로 끝남"""
    kw = dict(cwd=HERE, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, close_fds=True)
    if os.name == "nt":
        kw["creationflags"] = 0x00000008 | 0x00000200 | 0x08000000
    else:
        kw["start_new_session"] = True
    subprocess.Popen([sys.executable, PAGE], **kw)


# ── 켤 때 GitHub 최신 코드 받기 (켜져 있는 동안에는 화면의 '업데이트' 버튼으로만) ──
def pull_on_start():
    if os.environ.get("PARTISAN_AUTO_PULL") == "0" or os.environ.get("NH_RELAUNCH"):
        return
    try:
        r = updater.apply(link=False, ask=False)
        log(f"최신 버전 {r['version']}" if r["state"] == "latest" else f"되돌려 둔 {r['version']} 버전으로 켭니다" if r["state"] == "held" else f"업데이트했습니다: {r['before']} → {r['version']}")
    except (updater.UpdateError, OSError, subprocess.SubprocessError) as err:
        log(f"업데이트를 확인하지 못했습니다 — {err}")


def yes(prompt, default=True):
    a = input(prompt + (" [Y/n]: " if default else " [y/N]: ")).strip().lower()
    return default if not a else a in ("y", "yes", "ㅛ", "예", "네")


def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] [실행기] {msg}", flush=True)


def ask_trade(env):
    """실계좌 주문 설정 — 계좌번호는 메모리·환경변수에만"""
    print("\n── 실계좌 주문 설정 ── (주문은 화면에서 매번 직접 눌러 확인해야 나가고, 중계기를 켤 때마다 '정지' 상태로 시작합니다)", flush=True)
    acct = hidden_input("계좌번호 11자리 붙여넣고 Enter (화면에 안 보임 · '-' 있어도 됨): ").replace("-", "").replace(" ", "")
    if not (acct.isdigit() and len(acct) == 11):
        print("  → 계좌번호가 11자리 숫자가 아니라서 실계좌 주문 없이 실행합니다.", flush=True)
        return
    print(f"  → 계좌번호 입력됨 (끝 4자리 {acct[-4:]})", flush=True)
    if input("실계좌 주문은 실제 돈으로 체결됩니다. 계속하려면 '실전' 이라고 입력: ").strip() != "실전":
        print("  → 확인 문구가 달라서 주문 기능 없이 실행합니다 (시세·잔고 화면은 그대로).", flush=True)
        return
    env["NH_ACCT_NO"] = acct
    env["NH_TRADE_ENV"] = "live"
    print("  → 실전 · 금액 한도 없음\n", flush=True)


LOG_DIR = os.path.join(HERE, "logs")
PID_FILE = os.path.join(LOG_DIR, "bridge.pid")


def go_background(env, args):
    """키 입력이 끝난 실행기를 창 없는 새 프로세스로 다시 띄우고 이 창은 끝냄 — 키는 그 프로세스의 메모리(환경변수)에만"""
    os.makedirs(LOG_DIR, exist_ok=True)
    log_path = os.path.join(LOG_DIR, "bridge.log")
    try:   # 기록이 5MB를 넘으면 한 번 밀어 둠
        if os.path.getsize(log_path) > 5_000_000:
            os.replace(log_path, log_path + ".old")
    except OSError:
        pass
    env = dict(env)
    env["NH_BG"] = "1"
    logf = open(log_path, "a", encoding="utf-8")
    logf.write(f"\n===== {time.strftime('%Y-%m-%d %H:%M:%S')} 뒤에서 켜기 =====\n")
    logf.flush()
    cmd = [sys.executable, "-u", os.path.abspath(__file__)] + args
    kw = dict(env=env, stdin=subprocess.DEVNULL, stdout=logf, stderr=subprocess.STDOUT, cwd=HERE, close_fds=True)
    if os.name == "nt":
        w = os.path.join(os.path.dirname(sys.executable), "pythonw.exe")
        if os.path.exists(w):
            cmd[0] = w
        kw["creationflags"] = 0x00000008 | 0x00000200 | 0x08000000   # DETACHED_PROCESS · 새 프로세스 그룹 · 창 없음
    else:
        kw["start_new_session"] = True
    p = subprocess.Popen(cmd, **kw)
    with open(PID_FILE, "w", encoding="utf-8") as f:
        f.write(str(p.pid))
    time.sleep(5)
    if p.poll() is not None:
        print(f"\n중계기가 켜지자마자 멈췄어요 (코드 {p.returncode}). 기록: {log_path}", flush=True)
        return 1
    print("\n중계기를 뒤에서 켰어요. 이제 이 창을 닫아도 계속 돌아요.", flush=True)
    print(f"  · 기록: {log_path}", flush=True)
    print("  · 끄기: 윈도우_중계기_끄기.bat 더블클릭 (또는 컴퓨터를 끄면 꺼짐)", flush=True)
    if load_keys():
        print("  · 키는 이 PC에 암호화 저장돼 있어요. 자동 켜기는 윈도우_자동시작_켜기.bat", flush=True)
    else:
        print("  · 키를 저장하지 않아서 컴퓨터를 다시 켜면 키를 다시 넣어야 해요", flush=True)
    return 0


def gemini_key_ok(key):
    """키가 맞는지 모델 목록으로 확인 (사용량에 들어가지 않음). 인터넷이 안 되면 일단 통과"""
    import urllib.error
    import urllib.request
    req = urllib.request.Request("https://generativelanguage.googleapis.com/v1beta/models?pageSize=1", headers={"x-goog-api-key": key})
    try:
        with urllib.request.urlopen(req, timeout=15):
            return True
    except urllib.error.HTTPError as err:
        return err.code not in (400, 401, 403)
    except OSError:
        return True


def notion_check(token):
    """토큰이 맞는지와 회의록 데이터베이스가 보이는지. (토큰 정상, 데이터베이스 보임)"""
    import urllib.error
    import urllib.request
    req = urllib.request.Request("https://api.notion.com/v1/search", method="POST",
                                 data=json.dumps({"query": "파르티잔 회의록", "filter": {"property": "object", "value": "data_source"}}).encode("utf-8"),
                                 headers={"Authorization": "Bearer " + token, "Notion-Version": "2025-09-03", "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            got = json.loads(r.read()).get("results") or []
        return True, any("".join(t.get("plain_text", "") for t in x.get("title") or []) == "파르티잔 회의록" for x in got)
    except urllib.error.HTTPError as err:
        return err.code not in (400, 401, 403), False
    except (OSError, ValueError):
        return True, False


def tell(text):
    """창 없이 켤 때 알릴 일이 생기면 작은 알림 창으로"""
    if os.name == "nt":
        import ctypes
        ctypes.windll.user32.MessageBoxW(None, text, "파르티잔", 0x40)
    else:
        print(text, flush=True)


CLAUDE_CHAT = "https://claude.ai/code/session_01HndQq7Yro96ZGUSQH3e1j5"   # 비서실장과 이어 가는 대화 (app/staff.js chiefLink 와 같음)


CALL_FILE = os.path.join(os.path.expanduser("~"), ".partisan_call")   # 화면의 구간 말하기가 부름 (nh_bridge_core.py claude_call)


class ClaudeKey(threading.Thread):
    """포즈(Pause) 키: 어느 화면에서든 Claude 앱을 앞으로 올리고 음성 대화를 켬. 다시 누르면 끊고 하던 창으로 돌아감.
    대화 단추(Talk to Claude)는 이름으로 찾아 누름(tools/claude_talk.ps1). 못 찾으면 예전처럼 윈도우 받아쓰기(Win+H)를 켬. 보내기(엔터)는 누르지 않음.
    앱이 꺼져 있으면 켜고, 설치돼 있지 않을 때만 브라우저로 비서실장 대화를 엶. 다른 프로그램의 키 입력은 보지 않고 이 키 하나만 받음"""

    def __init__(self, desk=None, link=None, go=None):
        super().__init__(daemon=True)
        self.desk, self.link, self.back, self.tid, self.mine, self.clip, self.on = desk, link, 0, 0, False, 0, False
        self.turn, self.typing = 0, False   # turn: 단추를 찾는 사이 다시 눌렀으면 앞의 것은 그만둠
        self.go = go or (lambda f: threading.Thread(target=f, daemon=True).start())

    def call(self):
        """구간 말하기: 포즈 키를 누른 것과 같이 부르고, 화면이 복사해 둔 구간 그림을 붙임.
        윈도우는 키를 받은 프로그램에게만 창을 올리게 해 주므로 포즈 키를 대신 눌러 같은 길로 감"""
        self.clip = time.time()
        if self.on:
            self.desk.pause()
        elif self.desk:
            self.press()

    def talk(self, h, clip, turn):
        """음성 대화를 켬. 그림은 대화가 켜진 다음에 붙임"""
        ok = self.desk.talk(h, True)
        if turn != self.turn:   # 그새 다시 눌러 끊었음
            if ok:
                self.desk.talk(h, False)
            return
        if clip:
            self.desk.paste(h)
        if not ok:
            self.typing = True
            self.desk.mic(h)

    def wake(self, clip, turn):
        """앱 창이 없음. 앱을 켜고 창이 뜨면 대화를 켬"""
        d = self.desk
        h = d.start()
        if turn != self.turn:
            return
        if not h:
            self.mine = False
            return self.link(CLAUDE_CHAT)
        d.show(h)
        self.talk(h, clip, turn)

    def press(self):
        d, front = self.desk, self.desk.front()
        wins, clip, self.clip = d.claude(), time.time() - self.clip < 3, 0
        self.turn += 1
        turn = self.turn
        if front in wins and self.mine and not clip:
            self.mine = False
            if self.typing:
                self.typing = False
                if not self.back:
                    d.mic(front)
            else:
                self.go(lambda: d.talk(front, False))
            if self.back:   # 하던 창으로. 이미 Claude 를 보던 중이었으면 창은 그대로 둠
                d.hide(front)
                d.show(self.back)
            self.back = 0
            return
        self.back, self.mine = 0 if front in wins else front, True
        if wins:
            h = front if front in wins else wins[0]
            if h != front:
                d.show(h)
            self.go(lambda: self.talk(h, clip, turn))
        else:
            self.go(lambda: self.wake(clip, turn))

    def run(self):
        import ctypes
        import ctypes.wintypes as wt
        import webbrowser
        u = ctypes.WinDLL("user32", use_last_error=True)
        self.desk, self.link = self.desk or ClaudeDesk(), self.link or webbrowser.open
        self.tid = ctypes.windll.kernel32.GetCurrentThreadId()
        if not u.RegisterHotKey(None, 1, 0x4000, 0x13):   # 누르고 있어도 한 번만, VK_PAUSE
            print("포즈 키를 다른 프로그램이 쓰고 있어 비서실장 부르기 키를 켜지 못했습니다.", flush=True)
            return
        self.on = True
        msg = wt.MSG()
        while u.GetMessageW(ctypes.byref(msg), None, 0, 0) > 0:
            if msg.message == 0x0312:
                try:
                    self.press()
                except OSError:
                    pass
        self.on = False
        u.UnregisterHotKey(None, 1)

    def stop(self):
        """새 실행기가 키를 이어받게 놓아 줌"""
        if self.tid:
            import ctypes
            ctypes.windll.user32.PostThreadMessageW(self.tid, 0x0012, 0, 0)
            self.join(2)


class ClaudeDesk:
    """윈도우의 창 다루기"""

    def __init__(self):
        import ctypes
        import ctypes.wintypes as wt
        self.c, self.wt, self.u, self.k = ctypes, wt, ctypes.WinDLL("user32"), ctypes.WinDLL("kernel32")
        self.proc = ctypes.WINFUNCTYPE(wt.BOOL, wt.HWND, wt.LPARAM)
        for f, args, res in ((self.u.GetForegroundWindow, [], wt.HWND), (self.u.EnumWindows, [self.proc, wt.LPARAM], wt.BOOL), (self.u.IsWindowVisible, [wt.HWND], wt.BOOL),
                             (self.u.GetWindowTextLengthW, [wt.HWND], ctypes.c_int), (self.u.GetWindowThreadProcessId, [wt.HWND, ctypes.POINTER(wt.DWORD)], wt.DWORD),
                             (self.u.IsIconic, [wt.HWND], wt.BOOL), (self.u.ShowWindow, [wt.HWND, ctypes.c_int], wt.BOOL), (self.u.SetForegroundWindow, [wt.HWND], wt.BOOL),
                             (self.k.OpenProcess, [wt.DWORD, wt.BOOL, wt.DWORD], wt.HANDLE), (self.k.CloseHandle, [wt.HANDLE], wt.BOOL),
                             (self.k.QueryFullProcessImageNameW, [wt.HANDLE, wt.DWORD, wt.LPWSTR, ctypes.POINTER(wt.DWORD)], wt.BOOL)):
            f.argtypes, f.restype = args, res

    def front(self):
        return self.u.GetForegroundWindow() or 0

    def claude(self):
        """Claude 앱의 보이는 창. 앞에 있는 것부터"""
        out = []

        def each(h, _):
            if self.u.IsWindowVisible(h) and self.u.GetWindowTextLengthW(h):
                pid = self.wt.DWORD()
                self.u.GetWindowThreadProcessId(h, self.c.byref(pid))
                p = self.k.OpenProcess(0x1000, False, pid.value)
                if p:
                    buf, n = self.c.create_unicode_buffer(1024), self.wt.DWORD(1024)
                    if self.k.QueryFullProcessImageNameW(p, 0, buf, self.c.byref(n)) and buf.value.lower().endswith("\\claude.exe"):
                        out.append(h)
                    self.k.CloseHandle(p)
            return True
        self.u.EnumWindows(self.proc(each), 0)
        return out

    def show(self, h):
        if self.u.IsIconic(h):
            self.u.ShowWindow(h, 9)
        self.u.SetForegroundWindow(h)

    def hide(self, h):
        self.u.ShowWindow(h, 6)

    def keys(self, h, keys, wait=.15):
        """그 창이 앞에 나온 것을 확인한 다음에만 키를 보냄. 다른 창에 적거나 붙이지 않게 함"""
        for _ in range(20):
            if self.front() == h:
                break
            time.sleep(.05)
        else:
            return
        time.sleep(wait)   # 입력칸이 잡힐 시간
        for k in keys:
            self.u.keybd_event(k, 0, 0, 0)
        for k in reversed(keys):
            self.u.keybd_event(k, 0, 2, 0)

    def run(self, do, h=0, wait=6):
        """tools/claude_talk.ps1. 대화 단추 하나만 이름으로 찾아 누름"""
        try:
            return subprocess.call(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden", "-File", os.path.join(HERE, "tools", "claude_talk.ps1"), "-Do", do, "-Window", str(h), "-Wait", str(wait)],
                                   stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=wait + 20, creationflags=0x08000000) == 0
        except (OSError, subprocess.SubprocessError):
            return False

    def talk(self, h, on):
        """음성 대화를 켜거나 끊음. 단추를 찾았으면 True"""
        return self.run("start" if on else "end", h, 6 if on else 2)

    def start(self):
        """Claude 앱을 켜고 창이 뜨기를 기다림. 설치돼 있지 않으면 0"""
        if not self.run("find"):
            return 0
        for _ in range(60):
            wins = self.claude()
            if wins:
                time.sleep(1.5)   # 대화 화면이 그려질 시간
                return wins[0]
            time.sleep(.5)
        return 0

    def mic(self, h):
        """윈도우 받아쓰기(Win+H)를 켜고 끔"""
        self.keys(h, (0x5B, 0x48))

    def paste(self, h):
        """복사해 둔 구간 그림을 붙임(Ctrl+V). 보내는 엔터는 누르지 않음"""
        self.keys(h, (0x11, 0x56), .4)
        time.sleep(.6)   # 그림이 올라갈 시간

    def pause(self):
        self.u.keybd_event(0x13, 0, 0, 0)
        self.u.keybd_event(0x13, 0, 2, 0)


def open_app():
    """검은 창 없이 켜기 (바탕화면 아이콘 · 윈도우에서_실행.bat). 이미 켜져 있으면 화면만 엶"""
    import webbrowser
    hide = {"creationflags": 0x08000000} if os.name == "nt" else {}
    ready = port_open(8766)
    if not ready and not load_keys():   # 키를 넣어야 할 때만 창을 보임
        if os.name == "nt":
            subprocess.Popen(["cmd", "/c", os.path.join(HERE, "윈도우_뒤에서_켜기.bat"), "--keys"], cwd=HERE, creationflags=0x00000010)
            return 0
        tell("저장된 키가 없습니다.")
        return 1
    serve_page()
    code = 0 if ready else subprocess.call([sys.executable, os.path.abspath(__file__), "--auto", "--background"], cwd=HERE, stdin=subprocess.DEVNULL,
                                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, **hide)
    for _ in range(20):
        if port_open(8792) and (code or port_open(8766)):
            break
        time.sleep(0.5)
    webbrowser.open(f"http://127.0.0.1:8792/partisan_investment.html?open={int(time.time())}")
    if code:
        tell("중계기를 켜지 못했습니다.\n기록: " + os.path.join(LOG_DIR, "bridge.log"))
    return code


def main():
    if "--open" in sys.argv:
        sys.exit(open_app())
    flags = ("--ask", "--trade", "--background", "--auto", "--serve", "--forget", "--setup-autostart", "--remove-autostart", "--new-keys", "--link-account", "--link-claude", "--link-gemini", "--link-notion", "--link-phone", "--link-broker", "--open", "--keys")
    args = [a for a in sys.argv[1:] if a not in flags]
    env = os.environ.copy()
    env["PYTHONIOENCODING"] = "utf-8"
    env["NH_LAUNCHER"] = "1"
    if "--forget" in sys.argv:
        forget_keys()
        removed = os.name == "nt" and remove_autostart()
        print("저장된 키를 지웠어요." + (" 자동 켜기도 껐어요." if removed else ""), flush=True)
        return
    if "--remove-autostart" in sys.argv:
        print("자동 켜기를 껐어요." if remove_autostart() else "자동 켜기가 설정돼 있지 않아요.", flush=True)
        return
    if "--link-account" in sys.argv:   # 저장된 키에 실계좌만 새로 연결 (윈도우_실계좌_연결.bat)
        saved = load_keys() or {}
        if not (saved.get("NH_APPKEY") and saved.get("NH_APPSECRET")):
            print("저장된 앱키가 없어요. 먼저 윈도우_자동시작_켜기.bat 으로 키를 저장하세요.", flush=True)
            sys.exit(1)
        for k in ("NH_ACCT_NO", "NH_TRADE_ENV", "NH_MAX_ORDER", "NH_MAX_DAY"):
            saved.pop(k, None)
        ask_trade(saved)
        if not saved.get("NH_ACCT_NO"):
            sys.exit(1)
        save_keys(saved)
        print("실계좌를 저장했어요. 중계기를 다시 켜면 적용돼요.", flush=True)
        return
    if "--link-claude" in sys.argv:   # 저장된 키에 Claude API 키만 추가 (윈도우_클로드_연결.bat)
        saved = load_keys() or {}
        if not (saved.get("NH_APPKEY") and saved.get("NH_APPSECRET")):
            print("저장된 앱키가 없어요. 먼저 윈도우_자동시작_켜기.bat 으로 키를 저장하세요.", flush=True)
            sys.exit(1)
        k = hidden_input("Claude API 키 붙여넣고 Enter (화면에 안 보임 · sk-ant- 로 시작): ").strip()
        if not k.startswith("sk-ant-"):
            print("  → Claude API 키가 아닌 것 같아요 (sk-ant- 로 시작해야 해요). 저장하지 않았어요.", flush=True)
            sys.exit(1)
        saved["ANTHROPIC_API_KEY"] = k
        save_keys(saved)
        print(f"  → Claude 키를 이 PC에 암호화해서 저장했어요 ({len(k)}자). 중계기를 다시 켜면 적용돼요.", flush=True)
        return
    if "--link-gemini" in sys.argv:   # 저장된 키에 Gemini API 키만 추가 (윈도우_제미나이_연결.bat)
        saved = load_keys() or {}
        if not (saved.get("NH_APPKEY") and saved.get("NH_APPSECRET")):
            print("저장된 앱키가 없어요. 먼저 윈도우_자동시작_켜기.bat 으로 키를 저장하세요.", flush=True)
            sys.exit(1)
        k = hidden_input("Gemini API 키 붙여넣고 Enter (화면에 안 보임): ").strip()
        if len(k) < 20 or not k.isascii() or any(c.isspace() for c in k):
            print("  → Gemini API 키가 아닌 것 같아요. 저장하지 않았어요.", flush=True)
            sys.exit(1)
        if not gemini_key_ok(k):
            print("  → 구글이 이 키를 받아 주지 않아요. 키 전체를 복사했는지 확인하세요. 저장하지 않았어요.", flush=True)
            sys.exit(1)
        saved["GEMINI_API_KEY"] = k
        save_keys(saved)
        print(f"  → Gemini 키를 이 PC에 암호화해서 저장했어요 ({len(k)}자).", flush=True)
        return
    if "--link-notion" in sys.argv:   # 저장된 키에 노션 연결 키만 추가 (윈도우_노션_연결.bat)
        saved = load_keys() or {}
        if not (saved.get("NH_APPKEY") and saved.get("NH_APPSECRET")):
            print("저장된 앱키가 없어요. 먼저 윈도우_자동시작_켜기.bat 으로 키를 저장하세요.", flush=True)
            sys.exit(1)
        k = hidden_input("노션 연결 키 붙여넣고 Enter (화면에 안 보임 · ntn_ 또는 secret_ 로 시작): ").strip()
        if not k.startswith(("ntn_", "secret_")) or not k.isascii() or any(c.isspace() for c in k):
            print("  → 노션 연결 키가 아닌 것 같아요. 저장하지 않았어요.", flush=True)
            sys.exit(1)
        ok, seen = notion_check(k)
        if not ok:
            print("  → 노션이 이 키를 받아 주지 않아요. 키 전체를 복사했는지 확인하세요. 저장하지 않았어요.", flush=True)
            sys.exit(1)
        saved["NOTION_TOKEN"] = k
        save_keys(saved)
        print(f"  → 노션 키를 이 PC에 암호화해서 저장했어요 ({len(k)}자).", flush=True)
        print("  → '파르티잔 회의록'을 찾았어요. 회의가 끝날 때마다 올라가요." if seen else
              "  → 아직 '파르티잔 회의록'이 보이지 않아요. 노션에서 그 페이지를 열고 오른쪽 위 ··· → 연결에서 방금 만든 이름을 추가하세요. 추가하면 저절로 올라가요.", flush=True)
        return
    if "--link-broker" in sys.argv:   # 나무증권 말고 다른 증권사를 조회용으로 더 연결 (윈도우_증권사_연결.bat)
        saved = load_keys() or {}
        if not (saved.get("NH_APPKEY") and saved.get("NH_APPSECRET")):
            print("저장된 앱키가 없어요. 먼저 윈도우_자동시작_켜기.bat 으로 키를 저장하세요.", flush=True)
            sys.exit(1)
        import nh_bridge_core as core
        links = [r for r in core.broker_rows(saved.get("PARTISAN_BROKERS")) if not (r["kind"] == "nh" and r["key"] == saved["NH_APPKEY"])]
        kinds = list(core.BROKERS)
        for i, r in enumerate(links, 1):
            print(f"  연결됨 {i}. {r['who'] or '대표 본인'} · {core.BROKERS[r['kind']].name}", flush=True)
        for i, k in enumerate(kinds, 1):
            print(f"  {i}. {core.BROKERS[k].name} 연결하기", flush=True)
        pick = input("연결할 증권사 번호 (연결을 끊으려면 '연결됨' 번호 앞에 - ): ").strip()
        n, cut = pick.lstrip("-"), pick.startswith("-")
        if not n.isdigit() or not 1 <= int(n) <= len(links if cut else kinds):
            print("  → 번호가 맞지 않아요. 바꾼 것이 없어요.", flush=True)
            sys.exit(1)
        if cut:
            gone = links.pop(int(n) - 1)
            saved["PARTISAN_BROKERS"] = json.dumps(links) if links else ""
            save_keys(saved)
            print(f"  → {gone['who'] or '대표 본인'} · {core.BROKERS[gone['kind']].name} 연결을 끊고 키를 지웠어요.", flush=True)
            return
        kind = kinds[int(n) - 1]
        b = core.BROKERS[kind]
        who = " ".join(input("계좌 주인 이름 (대표 본인이면 그냥 Enter): ").split())[:20]
        if kind == "nh" and not who:
            print("  → 대표 본인의 나무증권 계좌는 이미 연결돼 있어요. 고객 계좌만 이름을 적고 연결하세요.", flush=True)
            sys.exit(1)
        if who:
            print("  고객의 앱키는 증권사 약관에 걸릴 수 있어요. 토스증권 오픈 API 약관 5조는 앱키를 본인 아닌 사람에게 맡기거나 알리는 것을 금해요.", flush=True)
            if input("  계좌 주인이 동의했고 약관을 확인했으면 '확인' 을 적고 Enter: ").strip() != "확인":
                print("  → 저장하지 않았어요.", flush=True)
                sys.exit(1)
        print(f"  키 만드는 곳: {b.where}", flush=True)
        row = {"kind": kind, "who": who}
        for left in (2, 1, 0):   # 키가 틀리면 창을 다시 열지 않고 세 번까지 다시 받음
            for label, field in b.ask:
                row[field] = core.broker_key(hidden_input(f"{b.name} {label} 붙여넣고 Enter (화면에 안 보임): "))
                print(f"  {len(row[field])}글자를 받았어요.", flush=True)
            bad = next((label for label, field in b.ask if len(row[field]) < 8 or not row[field].isascii() or " " in row[field]), "")
            if row["key"] == saved["NH_APPKEY"]:   # 같은 키를 두 번 쓰면 시세·주문 토큰이 서로 끊김
                print("  → 이미 시세와 주문에 쓰는 대표의 앱키예요. 저장하지 않았어요.", flush=True)
                sys.exit(1)
            why = f"{bad} 값이 아닌 것 같아요" if bad else "두 칸에 같은 값이 들어왔어요" if row["key"] == row["secret"] else ""
            if not why:
                try:
                    got = b(row["key"], row["secret"]).accounts()
                    break
                except core.BrokerError as err:
                    why = str(err)
                    if err.code != 401:   # 키가 아니라 인터넷 주소나 연결 문제면 다시 넣어도 같음
                        left = 0
            print(f"  → {why}. 저장하지 않았어요." + (" 키 두 개를 처음부터 다시 넣어 주세요." if left else ""), flush=True)
            if not left:
                sys.exit(1)
        print("  → 계좌를 확인했어요: " + (", ".join("끝 " + a["tail"] for a in got) or "쓸 수 있는 계좌 없음"), flush=True)
        links = [r for r in links if (r["kind"], r["who"]) != (kind, who) and r["key"] != row["key"]] + [row]
        saved["PARTISAN_BROKERS"] = json.dumps(links)
        save_keys(saved)
        print("  → 이 PC에 암호화해서 저장했어요.", flush=True)
        return
    if "--link-phone" in sys.argv:   # 회의가 끝나면 휴대폰에 알림 (윈도우_휴대폰알림_연결.bat)
        saved = load_keys() or {}
        if not saved.get("NOTION_TOKEN"):
            print("노션이 아직 연결되지 않았어요. 윈도우_노션_연결.bat 을 먼저 실행하세요.", flush=True)
            sys.exit(1)
        import nh_bridge_core as core
        url = input("Fire URL 붙여넣고 Enter: ").strip()
        if not core.FIRE_URL.fullmatch(url):
            print("  → Fire URL 이 아닌 것 같아요 (https://api.anthropic.com 으로 시작하고 /fire 로 끝나요). 저장하지 않았어요.", flush=True)
            sys.exit(1)
        k = hidden_input("Token 붙여넣고 Enter (화면에 안 보임 · sk-ant-oat01- 로 시작): ").strip()
        if not k.startswith("sk-ant-oat") or not k.isascii() or any(c.isspace() for c in k):
            print("  → 알림 토큰이 아닌 것 같아요. 저장하지 않았어요.", flush=True)
            sys.exit(1)
        try:
            core.phone_fire(url, k, "연결 확인")
        except core.FireError as err:
            print(f"  → {err}. 저장하지 않았어요.", flush=True)
            sys.exit(1)
        saved.update(CLAUDE_FIRE_URL=url, CLAUDE_FIRE_TOKEN=k)
        save_keys(saved)
        print("  → 토큰을 이 PC에 암호화해서 저장했어요. 1~2분 안에 휴대폰에 연결 확인 알림이 오는지 보세요.", flush=True)
        return
    setup = "--setup-autostart" in sys.argv
    if setup and os.name != "nt":
        print("자동 켜기 설정은 윈도우에서만 돼요.", flush=True)
        sys.exit(1)
    loaded = False
    if "--demo" not in args and not env.get("NH_BG") and "--new-keys" not in sys.argv and not env.get("NH_APPKEY"):
        saved = load_keys()
        if saved:
            loaded = True
            if saved.get("NH_ACCT_NO") and saved.get("NH_TRADE_ENV") != "live":   # 예전 모의투자 설정은 쓰지 않음
                for k in ("NH_ACCT_NO", "NH_TRADE_ENV"):
                    saved.pop(k, None)
                print("예전 모의투자 계좌 설정은 더 이상 쓰지 않아요. 실계좌는 윈도우_실계좌_연결.bat 으로 연결하세요.", flush=True)
            env.update(saved)
            acct = saved.get("NH_ACCT_NO", "")
            print("이 PC에 저장된 키로 켭니다" + (f" (주문 계좌 끝 4자리 {acct[-4:]})" if acct else " (시세만)") +
                  ". 키를 바꾸려면 윈도우_저장된_키_지우기.bat 후 다시 켜세요.", flush=True)
        elif "--auto" in sys.argv:
            print("저장된 키가 없어서 자동으로 켜지 못했어요. 윈도우_자동시작_켜기.bat 으로 키를 한 번 넣으세요.", flush=True)
            sys.exit(1)
    asked = False
    if "--demo" not in args and not (env.get("NH_APPKEY") and env.get("NH_APPSECRET")):
        asked = True
        env["NH_APPKEY"] = env.get("NH_APPKEY") or hidden_input("나무 PLUG 앱키 붙여넣고 Enter (화면에 안 보임): ")
        print(f"  → 앱키 입력됨 ({len(env['NH_APPKEY'])}자)", flush=True)
        env["NH_APPSECRET"] = env.get("NH_APPSECRET") or hidden_input("나무 PLUG 앱시크릿 붙여넣고 Enter (화면에 안 보임): ")
        print(f"  → 앱시크릿 입력됨 ({len(env['NH_APPSECRET'])}자)", flush=True)
        if not (env["NH_APPKEY"] and env["NH_APPSECRET"]):
            print("앱키·시크릿이 비어 있습니다. 다시 실행하세요.")
            sys.exit(1)
    if ("--ask" in sys.argv or setup) and asked and not env.get("ANTHROPIC_API_KEY"):
        k = hidden_input("(선택) Claude API 키 — 리서치 센터 AI 코멘트용, 없으면 그냥 Enter (화면에 안 보임): ")
        if k:
            env["ANTHROPIC_API_KEY"] = k
            print(f"  → Claude API 키 입력됨 ({len(k)}자)", flush=True)
        else:
            print("  → AI 코멘트 없이 실행", flush=True)
    if "--demo" not in args and not env.get("NH_ACCT_NO") and not env.get("NH_BG") and (
            "--trade" in sys.argv or (setup and yes("실계좌 주문 기능도 켤까요? (주문은 화면에서 매번 확인해야 나가요)", False))):
        ask_trade(env)
        asked = asked or bool(env.get("NH_ACCT_NO"))
    if asked and "--demo" not in args and can_save_keys() and (setup or yes(
            "\n입력한 키를 이 PC에 암호화해서 저장할까요? 다음부터 입력 없이 켜집니다 (이 사용자 계정에서만 풀림)", True)):
        try:
            save_keys(env)
            loaded = True
            print("  → 저장했어요. 지우려면 윈도우_저장된_키_지우기.bat", flush=True)
        except (OSError, subprocess.CalledProcessError) as err:
            print(f"  → 저장하지 못했어요: {err}", flush=True)
    if setup:
        if not loaded:
            print("키가 저장되지 않아서 자동 켜기를 설정하지 않았어요.", flush=True)
            sys.exit(1)
        lnk = install_autostart()
        icon = install_desktop_icon()
        if icon:
            print("\n바탕화면에 '파르티잔' 아이콘을 만들었어요. 더블클릭하면 화면이 열려요.", flush=True)
        print(f"\n자동 켜기를 설정했어요. 이제 윈도우에 로그인하면 중계기와 화면 서버가 창 없이 켜져요.\n  · 바로가기: {lnk}", flush=True)
        if port_open(8766):
            print("  · 중계기가 이미 켜져 있어서 지금은 새로 켜지 않았어요.", flush=True)
            return
        print("  · 지금 바로 뒤에서 켭니다.", flush=True)
        serve_page()
        sys.exit(go_background(env, args))
    if "--serve" in sys.argv:
        serve_page()
    if loaded:
        env["NH_SAVED"] = "1"
    if env.get("NH_BG"):   # 뒤에서 도는 실행기 자신의 번호 — 끄기 파일이 이 번호로 정확히 끔
        os.makedirs(LOG_DIR, exist_ok=True)
        with open(PID_FILE, "w", encoding="utf-8") as f:
            f.write(str(os.getpid()))
    if "--background" in sys.argv and not env.get("NH_BG"):
        sys.exit(go_background(env, args))

    child = None
    out = {}
    if env.get("NH_BG"):   # 창 없이 돌 때는 출력할 곳을 스스로 엶 — 넘겨받은 출력이 닫혀 있으면 중계기가 켜지자마자 죽음
        logf = open(os.path.join(LOG_DIR, "bridge.log"), "a", encoding="utf-8", buffering=1)
        sys.stdout = sys.stderr = logf
        out = dict(stdout=logf, stderr=subprocess.STDOUT)
        if os.name == "nt":
            out["creationflags"] = 0x08000000   # pythonw 가 없어도 검은 창이 뜨지 않게

    def start():
        nonlocal child
        child = subprocess.Popen([sys.executable, "-u", CORE] + args, env=env, stdin=subprocess.DEVNULL, **out)
        return time.time()

    def stop():
        if child and child.poll() is None:
            child.terminate()
            try:
                child.wait(5)
            except subprocess.TimeoutExpired:
                child.kill()
                child.wait(5)

    log(("키는 이 PC에 암호화 저장돼 있습니다. " if env.get("NH_SAVED") else "키는 이 창의 메모리에만 있습니다. ") + "nh_bridge_core.py 를 고치면 중계기만 자동으로 다시 시작합니다 (키 재입력 불필요).")
    def times(*files):
        return tuple(os.path.getmtime(f) for f in files)

    def settle():
        """파일이 다 바뀔 때까지 최대 3초. 업데이트 버튼이면 중계기가 답을 보내고 스스로 끝나므로 바로 넘어감"""
        for _ in range(30):
            if child.poll() is not None:
                return
            time.sleep(0.1)

    me, page = times(os.path.abspath(__file__)), times(PAGE)
    pull_on_start()
    updater.papers()
    if os.name == "nt":   # 새 로고 등이 이미 만든 바탕화면 아이콘에도 반영되게
        threading.Thread(target=install_desktop_icon, args=(True,), daemon=True).start()
    hotkey = ClaudeKey()
    if os.name == "nt":
        hotkey.start()
    mtime = times(CORE, UPDATER)
    started = start()
    broken_mtime = None   # 시작하자마자 죽은 버전 — 파일이 다시 바뀔 때까지 재시작하지 않음
    quick = 0             # 시작 직후 연속 종료 횟수
    try:
        while True:
            time.sleep(0.3)
            try:
                if os.path.exists(CALL_FILE):
                    late = time.time() - os.path.getmtime(CALL_FILE) > 5
                    os.remove(CALL_FILE)
                    if not late:
                        hotkey.call()
                if times(PAGE) != page:   # 화면 서버가 켜져 있을 때만 새 것으로 바꿈
                    page = times(PAGE)
                    if port_open(8792):
                        serve_page()
                if times(os.path.abspath(__file__)) != me:
                    settle()
                    me = times(os.path.abspath(__file__))
                    py_compile.compile(os.path.abspath(__file__), doraise=True)
                    log("실행기가 바뀌었습니다 → 다시 시작 (키 재입력 불필요)")
                    stop()
                    hotkey.stop()
                    # 키는 새 실행기의 메모리(환경변수)로만 넘김. 이 창은 새 실행기가 끝날 때까지 그대로 있음
                    began = time.time()
                    code = subprocess.call([sys.executable, "-u", os.path.abspath(__file__)] + args, env=dict(env, NH_RELAUNCH="1"),
                                           **(dict(out, stdin=subprocess.DEVNULL) if out else {}))
                    if code == 0 or time.time() - began > 20:
                        sys.exit(code)
                    log(f"새 실행기가 켜지지 않아 지금 실행기로 계속합니다 (코드 {code})")
                    mtime, started, hotkey = times(CORE, UPDATER), start(), ClaudeKey()
                    if os.name == "nt":
                        hotkey.start()
                    continue
                m = times(CORE, UPDATER)
            except py_compile.PyCompileError as err:
                log(f"실행기 코드에 문법 오류가 있어 그대로 둡니다: {str(err).splitlines()[-1]}")
                continue
            except OSError:
                continue
            if m != mtime:
                settle()
                mtime = m = times(CORE, UPDATER)
                try:
                    py_compile.compile(CORE, doraise=True)
                    py_compile.compile(UPDATER, doraise=True)
                except py_compile.PyCompileError as err:
                    log(f"코드에 문법 오류가 있어 지금 중계기를 그대로 둡니다: {str(err).splitlines()[-1]}")
                    continue
                log("코드 변경 감지 → 중계기 다시 시작")
                stop()
                started, broken_mtime, quick = start(), None, 0
                continue
            if child.poll() is not None and broken_mtime != mtime:
                code = child.returncode
                if code == 75:   # 업데이트를 마치고 스스로 끝남
                    started = start()
                    continue
                if time.time() - started < 5:
                    quick += 1
                    if quick < 3:   # 포트가 아직 안 풀렸을 수 있음 → 잠깐 뒤 다시
                        time.sleep(2)
                        started = start()
                        continue
                    broken_mtime, quick = mtime, 0
                    log(f"중계기가 시작하자마자 종료됐습니다 (코드 {code}). 코드를 고치면 다시 시작합니다.")
                else:
                    quick = 0
                    log(f"중계기가 종료됐습니다 (코드 {code}) → 3초 뒤 다시 시작")
                    time.sleep(3)
                    started = start()
    except KeyboardInterrupt:
        pass
    finally:
        stop()
        log("종료")


if __name__ == "__main__":
    main()
