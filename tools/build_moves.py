"""동작 그림을 한 장면씩 잘라 art/move_*.webp(그림)·move_*.png(옷과 피부 자리)·moves.json(머리 자리) 으로 만든다.
원본은 work/art/src/received (커밋하지 않음). 준비: pip install numpy pillow scipy. 쓰기: python3 tools/build_moves.py [나갈 폴더, 기본 art]
머리는 비워 두고 직원마다 자기 머리를 올린다(app/art.js 의 act). 크기는 몸 그림과 같은 점."""
import json
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from build_house import key

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / "work/art/src/received", Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "art"
# 머리 윤곽(목 밑 기준점에서 잰 점, 머리 그림 크기 1)
FACE = [(x / .66, y / .66) for x, y in [(-26, -26), (-27, -46), (-24, -55), (-16, -62), (-7, -66), (3, -66.5), (13, -64), (22, -57), (28, -46), (30, -34), (29, -18), (27, -2), (21, 7), (12, 12), (5, 12), (-5, 7), (-14, 0), (-17, -10), (-23, -12), (-28, -19)]]
NAPE = [(x / .467, y / .467) for x, y in [(-17, -31), (-13, -43), (-5, -50), (5, -51.5), (16, -49), (23, -40), (25, -29), (25, -19), (23, -10), (21, -3), (17, -1), (12, -3), (-9, -11), (-15, -20)]]
# 그림마다: 줄·칸, 머리 크기, 쓸 장면 {이름: [(칸 번호, 목 x, 목 y, 기울기, 좌우, 무엇)]}. 무엇 = f 손이 머리 앞, h 수건을 씀, b 뒷모습
SHEETS = {
    "m_pool_in": (3, 6, .66, {
        "dip": [(0, 212, 155, 0, 1), (1, 551, 219, 12, 1), (2, 835, 191, 0, 1), (3, 1135, 185, 0, 1)],
        "soak": [(6, 197, 636, -8, 1), (7, 509, 637, -14, 1), (8, 823, 637, -18, 1), (9, 1146, 636, -8, 1), (10, 1462, 636, -8, 1), (11, 1776, 636, -4, 1)],
        "float": [(12, 121, 1052, -28, 1), (13, 446, 1052, -28, 1), (14, 772, 1052, -28, 1), (15, 1077, 1052, -24, 1), (16, 1388, 1052, -26, 1)]}),
    "m_sauna": (4, 6, .515, {
        "sauna": [(0, 338, 107, 0, 1), (1, 622, 133, 4, 1), (2, 883, 132, 2, 1), (3, 1143, 133, 4, 1), (4, 1401, 132, 4, 1), (5, 1652, 116, 0, 1)],
        "wipe": [(6, 333, 420, 0, 1), (7, 595, 424, 6, 1, "f"), (8, 852, 421, -12, 1, "f"), (9, 1119, 420, 10, 1), (10, 1379, 424, 4, 1), (11, 1637, 420, 0, 1)],
        "fan": [(12, 315, 730, -16, 1), (13, 577, 730, -18, 1), (14, 836, 730, -18, 1), (15, 1096, 729, -18, 1), (16, 1358, 729, -18, 1), (17, 1619, 729, -18, 1)],
        "ladle": [(18, 334, 1033, 0, 1), (19, 600, 1039, 10, 1), (20, 850, 1036, 4, 1), (21, 1113, 1038, 10, 1), (22, 1378, 1038, 8, 1), (23, 1640, 1034, 0, 1)]}),
    "m_shower": (4, 6, .467, {
        "wash": [(0, 367, 103, 0, 1, "bf"), (1, 618, 104, 0, 1, "bf"), (2, 866, 103, 0, 1, "bf"), (3, 1111, 103, 0, 1, "bf"), (4, 1360, 102, 0, 1, "bf"), (5, 1608, 102, 0, 1, "b")],
        "towel": [(6, 375, 420, 0, 1, "h"), (7, 627, 427, 6, 1, "h"), (8, 875, 426, 12, 1, "h"), (9, 1123, 424, 0, 1, "h"), (10, 1367, 420, 0, 1), (11, 1612, 413, 0, 1)]}),
    "m_sunbed_read": (3, 6, .61, {
        "lie": [(0, 200, 155, 0, -1), (1, 503, 225, -6, -1), (2, 885, 213, -4, -1), (3, 1223, 224, 8, -1), (4, 1557, 244, 20, -1), (5, 1879, 253, 28, -1)],
        "tan": [(6, 329, 641, 28, -1), (8, 948, 641, 28, -1), (9, 1258, 641, 28, -1), (10, 1568, 641, 28, -1), (11, 1879, 641, 28, -1)],
        "read": [(12, 330, 1021, 28, -1), (13, 639, 1021, 28, -1), (14, 949, 1020, 28, -1), (15, 1259, 1020, 28, -1), (16, 1568, 1020, 28, -1), (17, 1879, 1020, 28, -1)]}),
    "m_sunbed_drink": (3, 6, .61, {
        "drink": [(6, 315, 619, 6, -1), (7, 619, 617, 4, -1, "f"), (8, 920, 616, 0, -1, "f"), (9, 1223, 618, 0, -1, "f"), (10, 1539, 618, 0, -1), (11, 1857, 618, 4, -1)],
        "prone": [(12, 326, 1090, 0, 1), (13, 638, 1091, 0, 1), (14, 949, 1096, 0, 1), (15, 1262, 1099, 0, 1), (16, 1577, 1099, 0, 1), (17, 1888, 1090, 0, 1)]}),
}
# 목에서 바지까지의 거리(머리 그림 크기 1). 몸을 굽히거나 누우면 가까워짐
HEM = {}
# 머리에 얹은 손: 목 밑 기준점에서 잰 점
HANDS = [[(9, -46), (17, -50), (27, -44), (44, -20), (30, -10), (27, -22), (20, -24), (14, -30), (11, -38)], [(-14, -40), (-8, -53), (10, -55), (6, -45), (-6, -39)]]


def turn(pts, x, y, deg, flip, s):
    c, q = np.cos(np.radians(deg)), np.sin(np.radians(deg))
    return [(x + (flip * a * c - b * q) * s, y + (flip * a * q + b * c) * s) for a, b in pts]


def poly(size, pts):
    m = Image.new("L", size)
    ImageDraw.Draw(m).polygon([(round(a), round(b)) for a, b in pts], fill=255)
    return np.array(m) > 0


def cells(fg, rows, cols):
    lab, n = nd.label(nd.binary_dilation(fg, iterations=1))
    box, size = nd.find_objects(lab), nd.sum(fg, lab, range(1, n + 1))
    big = sorted((i for i in range(n) if size[i] > 9000), key=lambda i: box[i][0].start + box[i][0].stop)
    return lab, [i + 1 for r in range(rows) for i in sorted(big[r * cols:(r + 1) * cols], key=lambda i: box[i][1].start)]


def main():
    index, sheets = {}, {}
    for name, (rows, cols, s, moves) in SHEETS.items():
        src = Image.open(SRC / f"{name}.webp").convert("RGB")
        a = np.array(src).astype(int)
        whole = np.array(key(src, 1400))
        full, order = cells(np.minimum(a[..., 0], a[..., 2]) - a[..., 1] < 120, rows, cols)
        spots = nd.find_objects(full)
        r, g, b = a[..., 0], a[..., 1], a[..., 2]
        light, sat = (r * .3 + g * .59 + b * .11), a.max(2) - a.min(2)
        skins = (r > 210) & (r - b > 38) & (r - b < 125) & (r - g > 34) & (g > 128) & (b > 96)
        cloths = (sat < 26) & (light > 120) & (light < 229)
        k = .5 / s
        for mv, frames in moves.items():
            out = []
            for cell, px, py, deg, flip, *what in frames:
                what = what[0] if what else ""
                # 그 장면 둘레만 봄
                win = tuple(slice(max(0, q.start - 40), min(n, q.stop + 40)) for q, n in zip(spots[order[cell] - 1], full.shape))
                lab, rgba, skin, cloth, shine, dull = (v[win] for v in (full, whole, skins, cloths, light, sat))
                px, py, size = px - win[1].start, py - win[0].start, lab.shape[::-1]
                me = lab == order[cell]
                me |= nd.binary_dilation(me, iterations=26) & (lab > 0) & ~np.isin(lab, order)   # 물방울처럼 떨어진 조각
                head = poly(size, turn(NAPE if "b" in what else FACE, px, py, deg, flip, s * 1.02))
                neck = nd.binary_dilation(head, iterations=2)
                front = np.zeros_like(me)
                if "f" in what and "b" in what:
                    above = np.zeros_like(me)
                    above[:int(py - 14)] = True
                    hand = np.zeros_like(me)
                    for h in HANDS if cell else []:
                        hand |= poly(size, [(px + u, py + v) for u, v in h])
                    front = me & (above & ~cloth & ~neck | hand)
                elif "f" in what:      # 얼굴 앞에 온 손·수건·잔: 살색이 아니거나 머리 밖에 있는 것
                    odd = nd.binary_opening(me & head & ~skin & (dull < 60) & (shine > 150), iterations=2)
                    odd = nd.binary_dilation(odd, iterations=4) & me
                    side = me & ~neck & ~cloth & ((np.arange(size[0])[None] - px) * flip > 45 * s)
                    lb, _ = nd.label(side)
                    near = np.unique(lb[nd.binary_dilation(head, iterations=7) & side])
                    front = odd | (np.isin(lb, near[near > 0]) & side & (np.arange(me.shape[0])[:, None] < py + 60 * s))
                if "h" in what:       # 수건을 쓴 얼굴: 얼굴 구멍만 비움
                    cx, cy = turn([(14, -42)], px, py, deg, flip, s)[0]
                    lb, _ = nd.label(skin & me)
                    seen = lb[int(cy) - 9:int(cy) + 9, int(cx) - 9:int(cx) + 9].ravel()
                    hole = nd.binary_dilation(nd.binary_fill_holes(nd.binary_closing(lb == np.bincount(seen[seen > 0]).argmax(), iterations=3)), iterations=2)
                    front, body = me & ~hole & nd.binary_dilation(hole, iterations=70), me & ~hole
                else:
                    body = me & ~neck
                    lb, n = nd.label(body)       # 머리 둘레에 남은 선 부스러기
                    by = np.unique(lb[nd.binary_dilation(head, iterations=9) & body])
                    small = [i for i in by if i and (lb == i).sum() < 900]
                    body &= ~np.isin(lb, small)
                # 옷: 목에서 가까운 덩이가 윗옷, 먼 덩이가 바지
                lc, n = nd.label(cloth & me & ~neck)
                white = nd.binary_dilation((shine > 234) & (dull < 16) & me, iterations=5)
                top, low = np.zeros_like(me), np.zeros_like(me)
                for i, sl in enumerate(nd.find_objects(lc), 1):
                    q = lc[sl] == i
                    if q.sum() < 25 or (white[sl] & q).sum() > .3 * q.sum():      # 수건 그늘은 옷이 아님
                        continue
                    yy, xx = np.nonzero(q)
                    d = np.hypot(xx.mean() + sl[1].start - px, yy.mean() + sl[0].start - py)
                    if '-v' in sys.argv and q.sum() > 300:
                        print(mv, cell, int(q.sum()), round(d / s))
                    (top if d < HEM.get((mv, cell), HEM.get(mv, 200)) * s else low)[sl] |= q
                sk = skin & body
                ys, xs = np.nonzero(body | front)
                x0, y0, x1, y1 = xs.min() - 3, ys.min() - 3, xs.max() + 4, ys.max() + 4
                soft = lambda m: nd.gaussian_filter(nd.binary_dilation(m, iterations=1).astype(np.float32), .7) * 255
                mask = np.dstack([soft(top), soft(sk), soft(low)])[y0:y1, x0:x1].clip(0, 255).astype(np.uint8)

                def layer(m):
                    c = rgba[y0:y1, x0:x1].copy()
                    c[..., 3] = (c[..., 3] * nd.gaussian_filter(nd.binary_dilation(m[y0:y1, x0:x1], iterations=1).astype(np.float32), .6)).astype(np.uint8)
                    return Image.fromarray(c)
                w, h = round((x1 - x0) * k), round((y1 - y0) * k)
                fit = lambda im: im.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA") if im.mode == "RGBA" else im.resize((w, h), Image.BILINEAR)
                foot = np.nonzero(sk[int(y1) - 16:int(y1)])[1]
                out.append(dict(pics=[fit(layer(body)), fit(layer(front)) if front.any() else None], mask=fit(Image.fromarray(mask)), w=w, h=h,
                                n=[round((px - x0) * k, 1), round((py - y0) * k, 1)], a=deg, f=flip, k=what, foot=round((float(np.median(foot)) - x0) * k, 1) if len(foot) else 0))
            sheets[mv] = out
    # 한 장에 모아 담기
    x = y = tall = 0
    W, put = 2040, []
    for mv, fs in sheets.items():
        index[mv] = []
        for f in fs:
            spot = []
            for p in f["pics"]:
                if p is None:
                    continue
                if x + f["w"] > W:
                    x, y, tall = 0, y + tall + 2, 0
                put.append((p, f["mask"], x, y))
                spot += [x, y]
                x, tall = x + f["w"] + 2, max(tall, f["h"])
            index[mv].append({"at": spot, "w": f["w"], "h": f["h"], "n": f["n"], "a": f["a"], "f": f["f"], "k": f["k"], "foot": f["foot"]})
    H = y + tall
    pic, mask = Image.new("RGBA", (W, H)), Image.new("RGB", (W, H))
    for p, m, a, b in put:
        pic.paste(p, (a, b))
        mask.paste(m, (a, b))
    pic.save(OUT / "moves.webp", quality=88, method=6)
    mask.quantize(64).save(OUT / "m_moves.png", optimize=True)
    (OUT / "moves.json").write_text(json.dumps({"cloth": [214, 217, 216], "skin": [249, 196, 166], "moves": index}, separators=(",", ":")), encoding="utf-8")
    print((W, H), *(f"{p.name} {p.stat().st_size // 1024}KB" for p in (OUT / "moves.webp", OUT / "m_moves.png", OUT / "moves.json")))


if __name__ == "__main__":
    main()
