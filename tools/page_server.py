"""화면 서버 (127.0.0.1:8792) — 이 폴더의 최신 화면만 보여 줌

파이썬 기본 http.server 는 브라우저가 예전 화면을 보관했다가 새 프로그램 파일과 섞어 쓰게 두어 화면이 멈출 수 있다.
다른 폴더(예전에 받은 폴더)의 화면 서버가 켜져 있으면 끄고 이 폴더로 바꾼다. 같은 폴더면 그대로 둔다.
"""
import hashlib, os, subprocess, sys, time, urllib.error, urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.normcase(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PORT = int(os.environ.get("PAGE_PORT", "8792"))
with open(os.path.abspath(__file__), "rb") as _f:   # 폴더나 서버 코드가 바뀌면 새 것으로 바꿔 켬
    MARK = hashlib.sha256(HERE.encode("utf-8") + _f.read()).hexdigest()[:16]


class Page(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".css": "text/css", ".html": "text/html"}

    def end_headers(self):
        self.send_header("X-Partisan-Page", MARK)
        if "/vendor/" not in self.path:   # 글꼴·차트 라이브러리만 브라우저가 보관. 목소리는 커서 갖고 있다가 바뀌었는지만 물어봄
            self.send_header("Cache-Control", "no-cache" if "/hq/voice/" in self.path else "no-store")
        super().end_headers()

    def log_message(self, *a):   # 창 없이(pythonw) 돌면 쓸 곳이 없어 오류가 나므로 기록하지 않음
        pass


class Server(ThreadingHTTPServer):
    allow_reuse_address = os.name != "nt"   # 윈도우에서는 켜면 같은 포트를 둘이 열 수 있음

    def server_bind(self):
        import socket
        if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


def running():
    """켜져 있는 화면 서버의 폴더 표시. 꺼져 있으면 None, 예전 방식이면 빈 문자열"""
    try:
        with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(f"http://127.0.0.1:{PORT}/version.json", timeout=3) as r:
            return r.headers.get("X-Partisan-Page", "")
    except urllib.error.HTTPError as err:
        return err.headers.get("X-Partisan-Page", "")
    except OSError:
        return None


def stop_old():
    """우리 화면 서버만 끔 (명령줄로 확인). 다른 프로그램은 건드리지 않음"""
    me = os.getpid()
    if os.name == "nt":
        cmd = ("Get-CimInstance Win32_Process | Where-Object { $_.Name -like 'py*' -and $_.ProcessId -ne %d -and $_.ProcessId -ne %d -and "
               "($_.CommandLine -match 'http.server %d' -or $_.CommandLine -match 'page_server.py') } | "
               "ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }") % (me, os.getppid(), PORT)
        subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", cmd], capture_output=True, creationflags=0x08000000)
    else:
        for line in subprocess.run(["ps", "-axo", "pid=,command="], capture_output=True, text=True).stdout.splitlines():
            pid, _, what = line.strip().partition(" ")
            if int(pid) not in (me, os.getppid()) and "python" in what.split(" ")[0].lower() and (f"http.server {PORT}" in what or "page_server.py" in what):
                try:
                    os.kill(int(pid), 15)
                except OSError:
                    pass


def main():
    now = running()
    if now == MARK:
        return
    if now is not None:
        stop_old()
    os.chdir(HERE)
    for _ in range(20):
        try:
            server = Server(("127.0.0.1", PORT), Page)
            break
        except OSError:
            time.sleep(0.3)
    else:
        sys.exit(f"포트 {PORT}을(를) 다른 프로그램이 쓰고 있어 화면을 열지 못했습니다.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
