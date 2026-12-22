"""나노 바나나 도구 — 가짜 서버로만 시험 (외부 요청 없음)"""
import base64, io, json, os, sys, tempfile, threading, contextlib
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
PNG = b"\x89PNG\r\n\x1a\n" + b"0" * 20
seen, mode = [], {"v": "ok"}
class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_POST(self):
        b = json.loads(self.rfile.read(int(self.headers["Content-Length"]))); seen.append((self.path, b, dict(self.headers)))
        r = {"candidates": [{"content": {"parts": [{"text": "x"}, {"inlineData": {"mimeType": "image/png", "data": base64.b64encode(PNG).decode()}}]}}]} if mode["v"] == "ok" else {"error": {"message": "quota"}} if mode["v"] == "429" else {"candidates": [{"finishReason": "SAFETY"}]}
        self.send_response(429 if mode["v"] == "429" else 200); self.end_headers(); self.wfile.write(json.dumps(r).encode())
srv = HTTPServer(("127.0.0.1", 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
art = Path(tempfile.mkdtemp()); os.environ.update(PARTISAN_ART=str(art), PARTISAN_ART_API=f"http://127.0.0.1:{srv.server_port}", NO_PROXY="127.0.0.1", no_proxy="127.0.0.1")
sys.path.insert(0, str(ROOT / "tools")); import make_art as M
def run(*a):
    o = io.StringIO()
    with contextlib.redirect_stdout(o): c = M.main(list(a))
    return c, o.getvalue()
book = M.orders((ROOT / "docs" / "에셋_주문서.md").read_text(encoding="utf-8"))
assert set(book) == set(M.REFS) and len(book) == 39, set(book) ^ set(M.REFS)
assert all("#6B2427" in v and "Reply" not in v and not any(k in v for k in ("[OUTFIT]", "[ROOM]", "[SEASON]")) for v in book.values())
c, t = run(); assert c == 0 and t.count("없음") == 39 and not seen
c, t = run("P1"); assert c == 1 and "style" in t and not seen
(art / "ref").mkdir(); (art / "ref" / "style.png").write_bytes(PNG)
for i in range(1, 9): (art / "ref" / f"photo{i}.jpg").write_bytes(b"\xff\xd8jpg")
c, t = run("P1", "R1"); assert c == 0 and (art / "P1.png").read_bytes() == PNG and len(seen) == 2
g = seen[1][1]; assert [("inlineData" in p) for p in g["contents"][0]["parts"]] == [False, True, True, True, True] and g["contents"][0]["parts"][2]["inlineData"]["mimeType"] == "image/jpeg" and g["contents"][0]["parts"][0]["text"].count("ROOM TEMPLATE.") == 1 and g["generationConfig"]["imageConfig"]["aspectRatio"] == "3:2"
assert not any("key" in k.lower() for _, _, h in seen for k in h)
run("P1"); assert len(seen) == 2, "있는 그림은 다시 만들지 않음"
run("P1", "--redo"); assert (art / "P1.이전1.png").exists() and len(seen) == 3
c, t = run("C1", "C2", "C3", "C4"); assert c == 2 and len(seen) == 3, "한 번에 3장까지"
mode["v"] = "429"; c, t = run("F1", "F7"); assert c == 1 and "quota" in t and len(seen) == 4, "실패하면 멈추고 다시 보내지 않음"
mode["v"] = "none"; c, t = run("F1"); assert c == 1 and "SAFETY" in t and not (art / "F1.png").exists()
print("ART PASS")
