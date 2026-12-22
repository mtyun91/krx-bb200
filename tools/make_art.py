"""에셋 주문서(docs/에셋_주문서.md)를 읽어 나노 바나나로 그림을 만들어 저장한다.

python tools/make_art.py                  무엇이 있고 없는지만 봄 (요청 없음)
python tools/make_art.py P1 R1 F1         없는 것만 만듦. 한 번에 최대 3장 (--max 로 바꿈)
python tools/make_art.py R1 --redo        다시 만듦. 전 그림은 R1.이전1.png 로 남김

키는 읽지도 적지도 않는다. 클라우드 작업 환경의 Network secrets 가 요청에 붙인다.
그림과 참고 사진은 work/art(저장소 밖)에 둔다. 저장소가 비공개인 것을 확인하기 전에는 커밋하지 않는다.
"""
import argparse, base64, json, os, re, sys, urllib.error, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ART = Path(os.environ.get("PARTISAN_ART") or ROOT / "work" / "art")
API = os.environ.get("PARTISAN_ART_API") or "https://generativelanguage.googleapis.com/v1beta"
TEMPLATE = ROOT / "docs" / "asset-order" / "room-template.png"
# 그림마다 함께 보내는 그림: style 그림체 기준, photoN 처음 받은 사무실 사진, room 방 기준틀, 나머지는 먼저 만든 그림
REFS = {"P1": ["style"], "P2": ["style", "P1"], "P3": ["style", "P2"], "P4": ["style", "P1"], "P5": ["style", "P1"], "F1": ["style"], "F7": ["style"],
        "B1": ["style", "R10"], "B2": ["B1"], "B3-봄": ["B1"], "B3-가을": ["B1"], "B3-겨울": ["B1"],
        **{f"C{i}": ["P1"] for i in range(1, 13)}, **{f"F{i}": ["style", "F1"] for i in range(2, 7)},
        **{f"R{i}": ["room", *(f"photo{n}" for n in p), "style"] for i, p in enumerate([(6, 7), (6,), (1,), (3,), (2,), (4,), (7,), (8,), (5,), (1, 2)], 1)}}
SHAPE = {"P": "16:9", "C": "16:9", "R": "3:2", "F": "16:9", "B": "3:2"}
SEASON = {"봄": "spring with cherry blossoms", "가을": "autumn with orange leaves", "겨울": "winter with snow on the roof and trees"}


def orders(text):
    """주문서 → {번호: 문구}. 그림체 규칙을 모든 문구 앞에 붙임"""
    blocks = {}
    for part in re.split(r"^### ", text, flags=re.M)[1:]:
        m = re.search(r"^```\n(.*?)\n```$", part, re.M | re.S)
        if m:
            blocks[part.split("\n")[0].strip()] = m[1].strip()
    pick = lambda head: next(v for k, v in blocks.items() if k.startswith(head))
    rules = pick("S0.").split("STYLE RULES, always:")[1].replace('Reply "OK" and wait.', "").strip()
    out = {k.split(".")[0]: v for k, v in blocks.items() if re.match(r"[PFB]\d+\.", k)}
    for i, body in re.findall(r"^\d+\. ([CR]\d+) [^\n]*?`([^`]+)`$", text, re.M):
        out[i] = pick("옷 문구").replace("[OUTFIT]", body) if i[0] == "C" else pick("방 문구").replace("[ROOM]", body)
    season = out.pop("B3")
    out.update({f"B3-{k}": season.replace("[SEASON]", v) for k, v in SEASON.items()})
    return {k: f"STYLE RULES, always:\n{rules}\n\n{v}" for k, v in out.items()}


def path_of(name):
    if name == "room":
        return TEMPLATE
    return next((p for p in (ART / "ref" / f"{name}{e}" for e in (".png", ".jpg")) if p.exists()), ART / f"{name}.png")


def mime(data):
    return "image/png" if data[:4] == b"\x89PNG" else "image/jpeg"


def explain(refs, text):
    names = [f"Image {i} is " + ("the APPROVED STYLE; match its line, color and proportions, do not copy its objects." if r == "style" else "the ROOM TEMPLATE." if r == "room" else "a mood reference photo." if r.startswith("photo") else "an approved image from this set, referred to below as the attached one.") for i, r in enumerate(refs, 1)]
    return "\n".join(names) + "\n\n" + re.sub(r"^Image 1 is the ROOM TEMPLATE\. Image 2 is a mood reference photo\. ", "", text, flags=re.M)


def draw(oid, text, model, size):
    parts = [{"text": explain(REFS[oid], text)}]
    for r in REFS[oid]:
        data = path_of(r).read_bytes()
        parts.append({"inlineData": {"mimeType": mime(data), "data": base64.b64encode(data).decode()}})
    body = {"contents": [{"role": "user", "parts": parts}], "generationConfig": {"responseModalities": ["TEXT", "IMAGE"], "imageConfig": {"aspectRatio": SHAPE[oid[0]], "imageSize": size}}}
    req = urllib.request.Request(f"{API}/models/{model}:generateContent", json.dumps(body).encode(), {"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=240) as res:
            r = json.load(res)
    except urllib.error.HTTPError as e:
        try:
            why = json.load(e)["error"]["message"]
        except Exception:
            why = ""
        raise RuntimeError(f"HTTP {e.code} {why[:300]}") from None
    c = (r.get("candidates") or [{}])[0]
    got = [p for p in (c.get("content") or {}).get("parts") or [] if p.get("inlineData") and not p.get("thought")]
    if not got:
        raise RuntimeError(f"그림이 오지 않음 ({c.get('finishReason') or r.get('promptFeedback') or '이유 없음'})")
    return base64.b64decode(got[-1]["inlineData"]["data"]), r.get("usageMetadata") or {}


def save(oid, data):
    ART.mkdir(parents=True, exist_ok=True)
    f = ART / f"{oid}.png"
    if f.exists():
        n = 1
        while (ART / f"{oid}.이전{n}.png").exists():
            n += 1
        f.rename(ART / f"{oid}.이전{n}.png")
    if mime(data) != "image/png":
        import io
        from PIL import Image
        b = io.BytesIO()
        Image.open(io.BytesIO(data)).save(b, "PNG")
        data = b.getvalue()
    f.write_bytes(data)
    return f


def main(argv=None):
    a = argparse.ArgumentParser()
    a.add_argument("ids", nargs="*"); a.add_argument("--redo", action="store_true"); a.add_argument("--max", type=int, default=3)
    a.add_argument("--model", default="gemini-3.1-flash-image"); a.add_argument("--size", default="2K", choices=["1K", "2K", "4K"])
    o = a.parse_args(argv)
    book = orders((ROOT / "docs" / "에셋_주문서.md").read_text(encoding="utf-8"))
    if not o.ids:
        for k in book:
            print("있음" if path_of(k).exists() else "없음", k)
        return 0
    bad = [i for i in o.ids if i not in book]
    if bad:
        print("주문서에 없는 번호:", ", ".join(bad)); return 2
    todo = [i for i in dict.fromkeys(o.ids) if o.redo or not path_of(i).exists()]
    if len(todo) > o.max:
        print(f"{len(todo)}장은 한 번에 만드는 수({o.max}장)를 넘음. --max 를 확인하세요"); return 2
    for i in todo:
        lack = [r for r in REFS[i] if not path_of(r).exists()]
        if lack:
            print(f"{i}: 먼저 있어야 할 그림이 없음 — {', '.join(lack)}"); return 1
        try:
            data, use = draw(i, book[i], o.model, o.size)
        except (RuntimeError, OSError) as e:   # 실패하면 멈춤. 자동으로 다시 보내지 않음(요금)
            print(f"{i}: 만들지 못함 — {e}"); return 1
        print(f"{i}: {save(i, data)} · 입력 {use.get('promptTokenCount', 0)} · 출력 {use.get('candidatesTokenCount', 0)} 토큰", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
