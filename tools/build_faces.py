"""보내 준 얼굴 그림(work/art/src/received/faces, 커밋하지 않음)을 새 사옥에서 쓰는 고화질 얼굴로 자름.
python3 tools/build_faces.py → app/hq/face/00.webp … 95.webp (600×660 네 칸: 사진, 몸에 얹는 앞모습, 눈 감은 앞모습, 뒷모습. 몸에 얹는 세 칸은 목을 지움. 목은 몸에 하나만 있음). 피부색 96개를 찍어 주면 app/hq/people.js 의 TONES 에 넣음"""
import json, cv2, numpy as np
from pathlib import Path
R = Path(__file__).resolve().parents[1]; S = R / 'work/art/src/received/faces'; O = R / 'app/hq/face'
SHEETS = 'korean1 korean2 korean3 age clean mixed moods edgy beanie hat summer sun'.split()
W, H, BX, BY = 400, 440, 200, 432      # 한 얼굴의 크기와 목 아래 가운데
def key(p):
    p = p.astype(np.float32); b, g, r = p[..., 0], p[..., 1], p[..., 2]
    m = np.clip((np.minimum(r, b) - g - 8) / 236, 0, 1); a = 1 - m; a[a < .06] = 0
    k = np.maximum(a, .08)[..., None]; c = np.clip((p - (1 - a)[..., None] * np.array([255, 0, 255], np.float32)) / k, 0, 255)
    lim = c[..., 1] + 10; both = (c[..., 0] > lim) & (c[..., 2] > lim)      # 남은 분홍 기
    for i in (0, 2): c[..., i] = np.where(both, np.minimum(c[..., i], lim + 6), c[..., i])
    return c, np.clip((a - .1) / .85, 0, 1)
def cells(n):
    c, a = key(cv2.imread(str(S / f'f_{n}.webp'))); h, w = a.shape; out = []
    num, lab, st, ce = cv2.connectedComponentsWithStats((a > .35).astype(np.uint8), connectivity=8)
    big = sorted([i for i in range(1, num) if st[i, 4] > 12000], key=lambda i: (ce[i][1] > h / 2, ce[i][0]))
    for i in big[:8]:
        x, y, bw, bh, _ = st[i]; near = np.zeros((h, w), np.uint8); near[lab == i] = 1; near = cv2.dilate(near, np.ones((9, 9), np.uint8))
        out.append((c, a * near, x, y, bw, bh))
    assert len(out) == 8, (n, len(out)); return out
def front(cell, z=1):
    c, a, x, y, bw, bh = cell; m = a > .5; rows = m[y + bh - 26:y + bh - 4, x:x + bw]; xs = np.where(rows.any(0))[0]; bx = x + (xs.min() + xs.max()) / 2
    k = .78 * z; M = np.float32([[k, 0, BX * z - bx * k], [0, k, BY * z - (y + bh) * k]]); f = dict(flags=cv2.INTER_AREA)
    pm = np.dstack([c * a[..., None], a * 255]).astype(np.float32); pm = cv2.GaussianBlur(pm, (0, 0), .45); q = cv2.warpAffine(pm, M, (W * z, H * z), flags=cv2.INTER_CUBIC)
    A = np.clip(q[..., 3], 0, 255); return np.clip(q[..., :3] / np.maximum(A, 1)[..., None] * 255, 0, 255), A
def skin(c, A):
    hsv = cv2.cvtColor(c.astype(np.uint8), cv2.COLOR_BGR2HSV); h, s, v = [hsv[..., i].astype(int) for i in range(3)]
    return (A > 200) & (h > 2) & (h < 20) & (s > 28) & (s < 165) & (v > 95)
def tone(c, A):
    m = skin(c, A); m[:215] = 0; m[345:] = 0; px = c[m]; l = px.sum(1); px = px[l >= np.percentile(l, 55)]; b, g, r = np.median(px, 0); return '#%02x%02x%02x' % (int(r), int(g), int(b))
HAIR = {32: (150, 196, 218), 33: (46, 62, 88), 45: (45, 75, 120), 50: (42, 72, 132), 81: (72, 100, 135), 82: (52, 76, 112), 85: (92, 140, 180)}
HAT = {32, 33, 42, 45, 46, 50, 52, 55, 81, 82, 85, 86, *range(64, 80), *range(88, 96)}      # 모자나 머리띠: 얼굴 아래쪽만 덮음
def back(c, A, seed):
    """앞모습에서 얼굴만 머리카락으로 덮어 뒷모습을 만듦"""
    t = tone(c, A); t = np.uint8([[[int(t[5:7], 16), int(t[3:5], 16), int(t[1:3], 16)]]]); lab_ = lambda q: cv2.cvtColor(q, cv2.COLOR_BGR2LAB).astype(int); d = lab_(c.astype(np.uint8)) - lab_(t)[0, 0]
    hsv = cv2.cvtColor(c.astype(np.uint8), cv2.COLOR_BGR2HSV); m = ((A > 200) & (hsv[..., 0] < 24) & (np.hypot(d[..., 1], d[..., 2]) < (14 if seed in HAT else 20)) & (np.abs(d[..., 0]) < 80)).astype(np.uint8); split = seed in (82, 85, *range(64, 72), *range(88, 96)); m[:156 if seed in (67, 69, 71, 89, 91, 95) else 176 if split else 140 if seed in HAT else 96] = 0; xx_ = np.arange(W)[None] - 205; m[np.arange(H)[:, None] > 322 - 24 * (xx_ / 75) ** 2] = 0; m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)); n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    cheek = set(np.unique(lab[225:300, 170:250])) - {0}; keep = np.isin(lab, [i for i in range(1, n) if (st[i, 4] > (110 if split else 250) and (split or i in cheek) if seed in HAT else st[i, 4] > 700)]); p = np.argwhere(keep)[:, ::-1].astype(np.int32); hull = np.zeros((H, W), np.uint8); cv2.fillConvexPoly(hull, cv2.convexHull(p), 1); hull = cv2.dilate(hull, np.ones((9, 9), np.uint8))
    solid = (A > 120).astype(np.uint8); inner = cv2.erode(solid, np.ones((7, 7), np.uint8)); fill = hull & inner & (np.arange(H)[:, None] < 326 - 24 * ((np.arange(W)[None] - 205) / 75) ** 2)
    dk = (c.sum(2) / 3 < 120) & (A > 200); long = seed not in WORN and dk[362:376, 90:175].sum() > 260 and dk[362:376, 235:330].sum() > 260
    end, half = 384, 62
    if seed in BOB:      # 단발: 양옆 머리끝 높이까지 뒤도 머리카락으로 이음
        low_ = lambda a, b: int(np.where(((c.sum(2) / 3 < 130) & (A > 200))[:, a:b].sum(1) > 9)[0].max()); end, half, long = min(low_(95, 165), low_(245, 330)) - 5, 84, True; Y, X = np.mgrid[0:H, 0:W]; solid |= ((Y > 240) & (Y < end + 6) & (np.abs(X - 205) < half)).astype(np.uint8); inner = cv2.erode(solid, np.ones((7, 7), np.uint8))
    if long: X = np.arange(W); fill |= (inner & (np.arange(H)[:, None] > 250) & (np.abs(X[None] - 205) < half) & (np.arange(H)[:, None] < end + (7 * np.sin(X / 7.)[None] + 4 * np.sin(X / 3.1)[None]) * (.35 if seed in BOB else 1)))
    if long:      # 긴 머리 사이로 보이던 귀와 살빛은 머리카락으로 덮음
        Y, X = np.mgrid[0:H, 0:W]; near = (np.linalg.norm(c - np.array(t[0, 0], float), axis=2) < 95) & (c.sum(2) > 300) & (Y > 130) & ((np.abs(X - 205) > 46) | (Y < end - 4)) & ((Y < end - 3) | (seed not in BOB)); fill = (fill | (cv2.dilate(near.astype(np.uint8), np.ones((9, 9), np.uint8)) & inner)).astype(np.uint8)
    g = c.sum(2) / 3; hair = (solid > 0) & (hull == 0) & (np.arange(H)[:, None] < 330) & (g < 165)
    out = c.copy(); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); cx = p[:, 0].mean() - 22; rng = np.random.default_rng(seed)
    if seed in HAT and seed in HAIR: base = np.ones((H, W, 3)) * np.array(HAIR[seed], float)
    elif seed in HAT: base = np.ones((H, W, 3)) * np.array((44, 48, 58), float)
    else:      # 둘레의 머리카락 빛깔이 그대로 이어지게
        q = cv2.erode(hair.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(np.float32); mid = np.median(c[hair], 0); w = cv2.GaussianBlur(q, (0, 0), 24)[..., None]; base = (cv2.GaussianBlur(c.astype(np.float32) * q[..., None], (0, 0), 24) + mid * .02) / (w + .02); base = base * .5 + mid * .5
    if seed in HAT:      # 모자 아래 남은 얼굴까지 덮음
        wide = cv2.dilate(hull, np.ones((9, 45), np.uint8)); wide[:int(np.argwhere(hull)[:, 0].min()) + 26] = 0; top_ = int(np.argwhere(hull)[:, 0].min()); hat = np.linalg.norm(c - np.median(c[(A > 200) & (yy < 130)], 0), axis=2); face = np.linalg.norm(c - np.array(t[0, 0], float), axis=2) + 99 * (c[..., 2] - c[..., 0] < .6 * (float(t[0, 0, 2]) - float(t[0, 0, 0])))
        gap = (face < 62) & (face < hat * .8) & (yy > top_ - 46) & (yy < top_ + 40) & (xx > cx - 58) & (xx < cx + 104) & (inner > 0); fill = cv2.morphologyEx((fill | (wide & inner & (hat > 40) & ((face < 62) | (g < 96) & (np.abs(xx - cx) < 84))) | gap).astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17))) & inner; cap = cv2.morphologyEx(((hat < 40) & (yy < top_ + 60)).astype(np.uint8), cv2.MORPH_OPEN, np.ones((7, 7), np.uint8)); fill &= 1 - (cap & (1 - cv2.erode(hull, np.ones((9, 9), np.uint8))))
    else:      # 이마의 남은 살빛 줄
        top_ = int(np.argwhere(hull)[:, 0].min()); face = np.linalg.norm(c - np.array(t[0, 0], float), axis=2); gap = (face < 80) & (g > 105) & (yy > top_ - 50) & (yy < top_ + 60) & (np.abs(xx - cx) < 96) & (inner > 0); fill = (fill | (cv2.dilate(gap.astype(np.uint8), np.ones((7, 7), np.uint8)) & inner)).astype(np.uint8)
    if seed in FORE:      # 모자와 머리띠 아래로 남은 이마
        near = np.linalg.norm(c - np.array(t[0, 0], float), axis=2) < FORE[seed]; near = cv2.morphologyEx((near & (yy > 100) & (yy < 236) & (np.abs(xx - cx) < 112) & (solid > 0)).astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)); fill = (fill | (cv2.dilate(near, np.ones((9, 9), np.uint8)) & solid)).astype(np.uint8); inner = inner | (fill & cv2.dilate(near, np.ones((9, 9), np.uint8)))
    d9 = np.ones((9, 9), np.uint8); hairy = (solid > 0) & (cv2.dilate(cv2.morphologyEx(((A > 200) & (g < 118)).astype(np.uint8), cv2.MORPH_OPEN, d9), d9) > 0) & ((np.abs(xx - 212) > 66) | (yy < 250))      # 가는 선과 수염은 머리카락이 아님
    if long: hairy |= (solid > 0) & (yy > 250) & (np.abs(xx - 205) > 46) & (np.abs(xx - 205) < 78) & (g < 118)
    if seed in HAT: hairy |= (solid > 0) & (yy > 250) & (np.linalg.norm(c - np.array(HAIR.get(seed, (44, 48, 58)), float), axis=2) < 46) & (np.abs(xx - 212) > 66); hairy &= cv2.dilate(cv2.morphologyEx(hairy.astype(np.uint8), cv2.MORPH_OPEN, d9), d9) > 0
    if not long:      # 짧은 머리: 뒷목에서 끝나고 아래는 살빛
        nape = 292 - 26 * np.abs((xx - cx) / 72) ** 2.4; low = (fill > 0) & (yy > nape); fill = ((fill > 0) & ~low).astype(np.uint8); under = cv2.GaussianBlur((low | ((yy > 262) & (np.abs(xx - 205) < 80) & ~hairy)).astype(np.float32), (0, 0), 1.2)[..., None]; sk = np.array(t[0, 0], float) * np.where(yy < nape + 13, .9, 1)[..., None]; out = out * (1 - under) + sk * under
    st_ = np.zeros((H, W), np.float32); top = np.array([cx + 4, 104.])
    for i in range(9):      # 가마에서 내려오는 굵은 결 몇 가닥
        u = (i + rng.uniform(-.35, .35)) / 8 * 2 - 1; a0 = rng.uniform(.25, .5); tt = np.linspace(a0, rng.uniform(.75, .98), 18); X = top[0] + np.sin(tt * 1.5) * u * 84 + np.sin(tt * 4 + i) * 3; Y = top[1] + tt ** 1.1 * (end - 104 if long else 200) - (1 - tt) * 14 * (1 - u * u); cv2.polylines(st_, [np.round(np.stack([X, Y], 1) * 8).astype(np.int32)], False, -1. if i % 3 else .8, int(rng.integers(2, 4)), cv2.LINE_AA, 3)
    st_ = cv2.GaussianBlur(st_, (0, 0), .7); tex = base * (1.03 - .12 * np.clip((yy - 110) / 230, 0, 1))[..., None] * (1 + st_[..., None] * .13)
    w = cv2.GaussianBlur(fill.astype(np.float32), (0, 0), 2.2)[..., None]; w = np.minimum(w * 1.25, 1) * inner[..., None]; out = out * (1 - w) + tex * w
    keep = (yy < 250) | hairy | (fill > 0)
    edge = np.abs(xx - cx) > 78; body = cv2.morphologyEx(solid, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (23, 23))); keep &= ~(edge & (yy > 165) & (yy < 262) & (body == 0) & ~hairy)      # 옆으로 나온 안경다리
    K = np.where((fill > 0) & (yy > 240), 255, A * keep).astype(np.float32); K[426:] = 0      # 목은 그리지 않음(몸의 목 하나만)
    q = (K > 128).astype(np.uint8); lowq = cv2.morphologyEx(q, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (21, 21))); q = np.where((yy > 190) & (yy < 360) & ~hairy, lowq, q).astype(np.uint8); m_, lb, st, _ = cv2.connectedComponentsWithStats(q); K *= cv2.dilate((lb == 1 + int(np.argmax(st[1:, 4]))).astype(np.uint8), np.ones((3, 3), np.uint8))
    return np.clip(out, 0, 255), cv2.GaussianBlur(K, (0, 0), .7)
# 눈동자 자리를 스스로 못 찾는 얼굴은 손으로 적음 (400×440 칸 기준)
IRIS = {0: (224, 195, 295, 195), 2: (223, 196, 293, 194), 6: (223, 195, 292, 195), 18: (220, 215, 287, 214), 54: (214, 191, 290, 192), 68: (229, 230, 303, 227), 74: (198, 192, 260, 192), 17: (156, 208, 243, 208), 24: (210, 193, 284, 191), 25: (213, 188, 290, 188), 28: (216, 188, 289, 187), 34: (228, 203, 293, 201), 37: (225, 203, 290, 201), 42: (214, 213, 289, 211), 45: (214, 216, 290, 215), 46: (222, 211, 298, 210),
    48: (258, 187, 333, 185), 52: (220, 192, 290, 191), 58: (222, 207, 298, 205), 61: (220, 200, 291, 198), 62: (219, 200, 294, 199), 64: (230, 227, 309, 225), 66: (213, 229, 292, 226), 67: (229, 222, 305, 222), 70: (234, 229, 308, 226), 72: (222, 219, 281, 218), 73: (219, 206, 270, 205), 75: (243, 215, 292, 216),
    76: (229, 219, 284, 218), 77: (223, 222, 281, 221), 79: (218, 204, 268, 202), 81: (210, 196, 277, 194), 84: (228, 208, 295, 207)}
INK = np.array([50, 55, 74.])      # 사옥 사람의 윤곽선과 같은 색 #4a3732
def iris(c, A, n):
    if n in IRIS: q = IRIS[n]; return [q[:2], q[2:]]
    if n == 47: return []
    E = find(c, A); g = c.sum(2) / 3; out = []
    for x0, y0, x1, y1 in sorted(E): yy, xx = np.mgrid[y0 - 1:y1 + 3, x0:x1 + 1]; w = (g[y0 - 1:y1 + 3, x0:x1 + 1] < 88).astype(float) + 1e-6; out.append(((xx * w).sum() / w.sum() * .6 + (x0 + x1) * .2, (y0 + y1) / 2))
    return out
GLASS = [i for i, f in enumerate((R / 'app/hq/people.js').read_text(encoding='utf-8').split('const FACES=`')[1].split('`')[0].split('|')) if f.split()[4] != '-']
SIDE = {54: ((177, 311), (207, 306))}      # 색안경에 가려 찾지 못하는 얼굴은 손으로 적음 (위 y x, 아래 y x)
def side(c, A, ex, ey, z, who):
    """먼 쪽 눈 옆에서 얼굴이 끝나는 선: 눈 위와 아래에서 살이 끝나는 자리를 이음 [살빛, 위 (y, x), 아래 (y, x)]"""
    lab = cv2.cvtColor(np.clip(c, 0, 255).astype(np.uint8), cv2.COLOR_BGR2LAB).astype(np.float32); yy, xx = np.mgrid[0:A.shape[0], 0:A.shape[1]]
    px = lab[(xx > 254 * z) & (xx < 262 * z) & (yy > 182 * z) & (yy < 200 * z) if who in SIDE else (np.abs(xx - ex + z) < 5 * z) & (yy > ey + 9 * z) & (yy < ey + 18 * z) & (A > 200)]; s = np.median(px[px[:, 0] >= np.percentile(px[:, 0], 60)], 0); col = cv2.cvtColor(np.uint8([[s]]), cv2.COLOR_LAB2BGR)[0, 0].astype(float)
    if who in SIDE: return col, *[(q[0] * z, q[1] * z) for q in SIDE[who]]
    ok = (np.hypot(np.hypot((lab[..., 0] - s[0]) * .4, lab[..., 1] - s[1]), lab[..., 2] - s[2]) < 20) & (lab[..., 0] > s[0] * .66) & (A > 200)
    def run(y):               # 눈 가운데에서 바깥쪽으로 살이 이어지는 데까지
        end = None; gap = 0
        for x in range(int(ex - 3 * z), min(A.shape[1] - 1, int(ex + 44 * z))):
            if ok[int(y), x]: end = x; gap = 0; continue
            gap += 1
            if end is not None and gap > 2.4 * z and end > ex - z or gap > 11 * z: break
        return end
    def at(a, b): v = [(y, run(y)) for y in np.arange(ey + a * z, ey + b * z)]; v = [q for q in v if q[1] is not None]; return (np.mean([q[0] for q in v]), np.percentile([q[1] for q in v], 65)) if len(v) > 2 else None
    u, l = at(-17, -12), at(12, 19); return col, (ey - 15 * z, l[1] - z) if not u or u[1] < l[1] - 4 * z else u, l
def still(c, ex, ey, z, far, who):
    """눈을 감아도 그대로 있어야 하는 선: 눈썹과, 먼 쪽 눈 앞을 지나는 콧대 [그대로 둘 정도 0~1, 눈높이에서 콧대가 있는 x]"""
    g = cv2.GaussianBlur(c.astype(np.float32).sum(2) / 3, (0, 0), .35 * z); H_, W_ = g.shape; yy, xx = np.mgrid[0:H_, 0:W_]; L = np.median(g[int(ey + 11 * z):int(ey + 18 * z), int(ex - 3 * z):int(ex + 4 * z)]) if who not in SIDE else 190; K = np.zeros(g.shape, np.float32); at = None
    thick = cv2.morphologyEx(((g < L * .56) & (np.abs(xx - ex) < 44 * z) & (yy < ey + 6 * z) & (yy > ey - 44 * z)).astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(3.4 * z), int(3.4 * z)))); n, lb, st, ce = cv2.connectedComponentsWithStats(thick, connectivity=4)
    for k in range(1, n):
        if ce[k][1] < ey - 12.5 * z and st[k][1] + st[k][3] < ey - 5 * z: K[cv2.dilate((lb == k).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0] = 1
    if far:                   # 눈 아래 콧대에서 시작해 한 줄씩 위로 따라감. 끊기면 거기까지
        ink = g < L * .74; y = int(ey + 17 * z); q = np.where(ink[y, int(ex - 27 * z):int(ex + 6 * z)])[0]
        if len(q):
            x = q[0] + int(ex - 27 * z); miss = 0; road = []
            while y > ey - 24 * z and miss < 3 * z:
                r = np.where(ink[y, int(x - 1.6 * z):int(x + 1.7 * z)])[0]; miss = 0 if len(r) else miss + 1; x = r[0] + int(x - 1.6 * z) if len(r) else x; road += [(y, x)] if len(r) else []; y -= 1
            if len(road) > 12 * z:
                for a, b in road: K[a, max(0, b - int(1.2 * z)):b + int(3.2 * z)] = 1
                on = [b for a, b in road if abs(a - ey - 2 * z) < 3 * z]; at = np.mean(on) + 2 * z if on else None
    return cv2.GaussianBlur(K, (0, 0), .35 * z), at
NARROW = {}                   # 얼굴 옆선과 콧대 사이가 좁아 감은 눈을 짧게 그린 얼굴: shape.js 의 NARROW 와 같음
def flat(c, A, eye, who=0, z=2):
    """사옥 그림체로: 색을 몇 단으로 납작하게, 잔주름과 결은 없애고, 눈은 보내 준 그림의 눈 그대로, 바깥선은 몸과 같은 굵기로"""
    im = np.clip(np.where(A[..., None] > 40, c, 235), 0, 255).astype(np.uint8); sm = im
    for _ in range(5): sm = cv2.bilateralFilter(sm, 0, 26, 5)
    sm = cv2.medianBlur(sm, 9); lab = cv2.cvtColor(sm, cv2.COLOR_BGR2LAB).astype(np.float32); m = A > 120; px = lab[m]; rng = np.random.default_rng(1); q = px[rng.choice(len(px), 9000)]; cv2.setRNGSeed(3)
    _, _, ce = cv2.kmeans(q * np.float32([.8, 1.25, 1.25]), 11, None, (3, 40, .4), 3, cv2.KMEANS_PP_CENTERS); ce /= np.float32([.8, 1.25, 1.25])
    soft = cv2.GaussianBlur(lab, (0, 0), 1.6); d = ((soft[:, :, None] - ce[None, None]) ** 2 * np.float32([.6, 1.5, 1.5])).sum(3); w = np.exp(-(d - d.min(2, keepdims=True)) / 14.); w /= w.sum(2, keepdims=True); pal = (w[..., None] * ce[None, None]).sum(2)
    out = cv2.cvtColor(np.clip(pal, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR).astype(np.float32)
    g = cv2.GaussianBlur(im.astype(np.float32).sum(2) / 3, (0, 0), .9); loc = cv2.GaussianBlur(cv2.dilate(g, np.ones((13, 13), np.uint8)), (0, 0), 4); a = np.clip((loc - g - 46) / 34, 0, 1) * np.clip((132 - g) / 30, 0, 1)      # 진한 붓선만 남김
    lo = (a > .4).astype(np.uint8); n, lb, st, _ = cv2.connectedComponentsWithStats(lo, connectivity=8); small = np.isin(lb, [i for i in range(1, n) if st[i, 4] < 70]); a[cv2.dilate(small.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0] = 0
    out = out * (1 - a[..., None]) + INK * a[..., None]; shut = out.copy(); yy, xx = np.mgrid[0:H * z, 0:W * z]
    for i, (ex, ey) in enumerate(eye):
        ex, ey, g = ex * z, ey * z, who in GLASS and who != 54; own = cv2.GaussianBlur((((xx - ex) / ((25 if g else 36) * z)) ** 2 + ((yy - ey) / (17 * z)) ** 2 < 1).astype(np.float32), (0, 0), 2.2 * z)[..., None]; out = out * (1 - own) + cv2.bilateralFilter(im, 5, 18, 3).astype(np.float32) * own
        # 감은 눈: 살은 얼굴 안쪽에만 칠하고(머리카락과 모자, 바깥선은 그대로), 감은 선은 그 안에 들어오는 만큼만
        col, u, l = side(shut, A, ex, ey, z, who); w = cv2.GaussianBlur((((xx - ex) / ((17 if g else 24) * z if i else (25 if g else 34) * z)) ** 2 + ((yy - ey) / (14.5 * z)) ** 2 < 1).astype(np.float32), (0, 0), 1.6 * z); lo, hi = ex - 11 * z, ex + 11 * z; keep, nose = still(im, ex, ey, z, i, who)
        if i: k = (u[1] - l[1]) / (u[0] - l[0]); w *= np.clip((l[1] + k * (yy - l[0]) - .7 * z - xx) / z + .5, 0, 1); hi = min(hi, l[1] + k * (ey - l[0]) - 3 * z); lo = max(lo, nose + 3.4 * z) if nose else lo; NARROW.update({who: (round((lo + hi) / 2 / z - ex / z, 1), round((hi - lo) / 2 / z, 1))} if hi - lo < 21.6 * z else {})
        if who == 54: w *= np.clip((ey + 7 * z - yy) / z, 0, 1)      # 내려 쓴 색안경 위로 보이는 눈
        w *= 1 - keep; hw, cx = (hi - lo) / 2, (lo + hi) / 2; shut = shut * (1 - w[..., None]) + col * w[..., None]; t = np.linspace(-1, 1, 20); ln = np.stack([cx + t * hw, ey + (1 - t ** 2) * 5 * z * (hw / 11 / z) ** .8 - 1], 1); q = np.zeros(A.shape, np.uint8); cv2.polylines(q, [np.round(ln * 8).astype(np.int32)], False, 255, 3 * z, cv2.LINE_AA, 3); q = (q / 255)[..., None]; shut = shut * (1 - q) + INK * q
    out = np.where(np.isfinite(out), out, 0); solid = (A > 128).astype(np.uint8); rim = cv2.GaussianBlur((solid - cv2.erode(solid, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3 * z + 1, 3 * z + 1)))).astype(np.float32), (0, 0), .8)[..., None]
    return [np.clip(v * (1 - rim) + INK * rim, 0, 255) for v in (out, shut)]
MARKS = [list(map(int, q.split())) for q in (R / 'app/hq/shape.js').read_text(encoding='utf-8').split('MARKS="')[1].split('"')[0].split('|')]
RAMP = np.array([[int(q[i:i + 2], 16) for i in (5, 3, 1)] for q in (R / 'app/hq/shape.js').read_text(encoding='utf-8').split('RAMP=[')[1].split(']')[0].replace("'", '').split(',')], float)
def even(c, own):
    """얼굴마다 다른 살빛을 한 줄의 피부색(RAMP) 가운데 가장 가까운 빛으로 맞춤"""
    lin = lambda q: np.where(q / 255. <= .04045, q / 255. / 12.92, ((np.maximum(q, 0) / 255. + .055) / 1.055) ** 2.4); t = np.array([int(own[i:i + 2], 16) for i in (5, 3, 1)], float); u = np.linspace(0, len(RAMP) - 1, 281); i = np.minimum(u.astype(int), len(RAMP) - 2); row = RAMP[i] + (RAMP[i + 1] - RAMP[i]) * (u - i)[:, None]; to = row[np.abs(row - t).sum(1).argmin()]
    p, a, b = lin(c), lin(t), lin(to); h = p[..., :2] / np.maximum(p[..., 2:], .004) - a[:2] / a[2]; h = np.where(h < 0, h * .38, h); lum = np.array([.1, .6, .3]); l = (p @ lum) / (a @ lum); s = lambda x, y, v: (lambda q: q * q * (3 - 2 * q))(np.clip((v - x) / (y - x), 0, 1)); w = ((1 - s(.1, .24, np.hypot(h[..., 0], h[..., 1]))) * s(.16, .28, l))[..., None]; o = p * (1 + w * (b / a - 1)); o = np.where(o <= .0031308, o * 12.92, 1.055 * np.maximum(o, 1e-9) ** (1 / 2.4) - .055)
    return np.clip(o * 255, 0, 255), '#%02x%02x%02x' % tuple(int(round(v)) for v in to[::-1])
def cut(c, A, who=0):
    """어깨는 몸이 따로 있으므로 목만 남기고 긴 머리는 그대로 둠"""
    dark = ((c.sum(2) / 3 < 112) & (A > 90)).astype(np.uint8); dark = cv2.dilate(cv2.morphologyEx(dark, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8)), np.ones((5, 5), np.uint8))
    yy, xx = np.mgrid[0:H, 0:W]; ease = lambda a, b: 1 - (lambda t: t * t * (3 - 2 * t))(np.clip((yy - a) / (b - a), 0, 1)); half = np.where(xx < 205, 60 + 46 * ease(306, 345), 45 + 60 * ease(320, 350)); neck = np.abs(xx - 205) < half
    low = yy > np.where(xx < 205, 312, max(345, MARKS[who][6] + 9)); keep = ((~low | neck | (dark > 0)) & (yy < 426)).astype(np.uint8); return A * cv2.GaussianBlur(keep.astype(np.float32), (0, 0), .8)
BASE = np.interp(np.arange(125.), np.arange(0, 125, 8), [172, 169, 163, 156, 148, 142, 138, 136, 136, 139, 144, 149, 154, 158, 162, 167])      # 입에서 턱 선까지의 어림 거리 (62도부터 1도씩, 800×880 기준)
TH = np.radians(np.arange(62, 187, 1.)); EL = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1)); BGR = lambda s: np.array([int(s[i:i + 2], 16) for i in (5, 3, 1)], float)
CHIN = {17: [(277, 255), (262, 298), (250, 311), (221, 340), (200, 344), (180, 340), (156, 321), (135, 290), (118, 230)], 57: [(286, 300), (278, 338), (262, 346), (244, 349), (220, 345), (187, 325), (160, 300), (150, 280), (140, 247)]}      # 정면 얼굴과 입을 크게 벌린 얼굴은 손으로 적음
FORE = {46: 60, 82: 60, 93: 60, 94: 30, 65: 30}
BOB = {0, 8, 22, 24, 42, 44, 54, 62, 84}      # 단발: 뒤도 양옆 머리끝까지
WORN = {33, 35, 37, 39, 73, 79, 81}      # 목에 걸친 옷깃과 헤드폰까지 그려진 얼굴
FAIR = {32, 82}                          # 머리카락이 살빛과 가까운 얼굴
def jawline(c, K, who, L):
    """입 둘레에서 바깥으로 보며 턱의 붓선을 차례로 이음. 선이 끊긴 곳은 양쪽을 잇는 매끄러운 곡선이 됨"""
    if who in CHIN: return np.array(CHIN[who], float) * 2
    m = MARKS[who]; cx, cy = 2 * (m[4] - 42.), 2 * (m[6] - 78.); ink = cv2.GaussianBlur((np.clip((L * .78 - c.sum(2) / 3) / (L * .3), 0, 1) * (K > 110)).astype(np.float32), (0, 0), 1.2); r = np.arange(300.)[None]
    P = cv2.remap(ink, (cx + np.cos(TH)[:, None] * r).astype(np.float32), (cy + np.sin(TH)[:, None] * r).astype(np.float32), cv2.INTER_LINEAR); far = np.zeros_like(P); far[:, :-18] = cv2.blur(P, (9, 1))[:, 18:]; P = (P * (1 - .85 * np.clip(far * 1.3, 0, 1)))[:, :280]      # 바깥이 온통 짙으면 머리카락
    n, w = P.shape; d = (np.arange(w)[None] - BASE[:, None]) / 22.; d = np.where(d < 0, d * 1.5, d * np.interp(np.degrees(TH), [140, 160], [1, 1.5])[:, None]); D = -P + np.where(np.abs(d) < 1, .1 * d ** 2, .1 + .55 * (np.abs(d) - 1)); D[:, :60] = 9; B = np.zeros((n, w), int)
    for i in range(1, n):
        best = np.full(w, 1e9)
        for s in range(-5, 6): q = np.full(w, 1e9); a, b = max(s, 0), w + min(s, 0); q[a:b] = D[i - 1][a - s:b - s] + .018 * s * s; hit = q < best; best[hit] = q[hit]; B[i][hit] = (np.arange(w) - s)[hit]
        D[i] += best
    j = [int(D[-1].argmin())]
    for i in range(n - 1, 0, -1): j.append(B[i][j[-1]])
    j = np.array(j[::-1], float); return np.stack([cx + np.cos(TH) * j, cy + np.sin(TH) * j], 1)
def fleshy(c, t, a, lo, hi):
    lab = lambda q: cv2.cvtColor(q, cv2.COLOR_BGR2LAB).astype(int); d = lab(c.clip(0, 255).astype(np.uint8)) - lab(np.uint8([[t]]))[0, 0]; return (np.hypot(d[..., 1], d[..., 2]) < a) & (d[..., 0] > lo) & (d[..., 0] < hi)
def jaw(c, K, own, who):
    """앞모습에서 목을 지움: 목 아래에서 살빛을 따라 올라가 턱 선에서 멈춤 (800×880)"""
    c = c.astype(np.float32); t = BGR(own); L = t.mean(); sol = K > 110; yy, xx = np.mgrid[0:H * 2, 0:W * 2]; ink = (c.sum(2) / 3 < L * .62) & sol; P = jawline(c, K, who, L); top = (MARKS[who][6] - 138) * 2; u8 = lambda q: q.astype(np.uint8)
    face = np.zeros((H * 2, W * 2), np.uint8); line = face.copy(); q = np.round(P * 8).astype(np.int32); cv2.fillPoly(face, [np.vstack([[[q[0][0] + 32, top * 8]], q, [[q[-1][0], top * 8]]])], 255, cv2.LINE_AA, 3); cv2.polylines(line, [q], False, 255, 5, cv2.LINE_AA, 3); inside = ((face > 100) | (line > 60)) & sol
    free = sol & (cv2.morphologyEx(u8(ink), cv2.MORPH_CLOSE, EL(3)) == 0) & (face < 100) & (line < 60) & (yy > 492); n, lab, st, _ = cv2.connectedComponentsWithStats(u8(free), connectivity=4); low = lab[2 * MARKS[who][6] + 28:850, 312:488]; side = xx < P[0][0] + (60 if who in CHIN else 0)
    off = cv2.dilate(u8(np.isin(lab, np.unique(low[low > 0]))), EL(3)) > 0; off |= (who not in FAIR) & fleshy(c, t, 13, -70, 30) & (yy > 532) & (np.abs(xx - 410) < 220) & side; off &= ~ink; off |= (who in WORN) & (yy > 516) & (side | (yy > 2 * MARKS[who][6] + 12)); off &= sol & ~inside
    rest = sol & ~off; near = cv2.dilate(u8(off), EL(9)) > 0; core = cv2.morphologyEx(u8(rest & ~inside), cv2.MORPH_OPEN, EL(5)); keep = inside | rest & (~near | (cv2.dilate(core, EL(3)) > 0)); keep[:480] = rest[:480]
    n, lab, st, _ = cv2.connectedComponentsWithStats(u8(keep), connectivity=8); return np.minimum(K.astype(np.float32), cv2.GaussianBlur(np.isin(lab, [i for i in range(1, n) if st[i, 4] > 700]).astype(np.float32), (0, 0), 1.) * 255)
def nape(c, K, own, who):
    """뒷모습에서 목과 뺨 자투리를 지움. 귀는 뒤에서 본 살빛 한 겹으로 (400×440)"""
    c = c.astype(np.float32).copy(); K = K.astype(np.float32); t = BGR(own); yy, xx = np.mgrid[0:H, 0:W]; sol = K > 110; skn = fleshy(c, t, 15, -78, 34) & sol; u8 = lambda q: q.astype(np.uint8); far = np.linalg.norm(c - t, axis=2); mine = np.ones_like(sol)
    if who in HAT:      # 살빛과 비슷한 모자와 머리카락은 남김
        for q in [np.array(HAIR.get(who, (44, 48, 58)), float)] + ([np.median(c[sol & (yy < 140)], 0)] if (sol & (yy < 140)).any() else []): mine &= far < np.linalg.norm(c - q, axis=2)
        skn &= mine & (yy > 205)
    skn = cv2.morphologyEx(u8(skn), cv2.MORPH_CLOSE, EL(2)) > 0; n, lab, st, ce = cv2.connectedComponentsWithStats(u8(skn), connectivity=4); ear = np.zeros_like(sol); speck = ear.copy(); void = cv2.dilate(u8(~sol), EL(3)) > 0
    for i in range(1, n):
        x, y, w, h, a = st[i]; m = lab == i
        if 120 < a < 2600 and ce[i][0] < 170 and 165 < ce[i][1] < 262 and y + h < 275 and w < 62 and h < 90: ear |= m
        elif y + h < 246 and not (m & void).any(): speck |= m
    if speck.any(): c = cv2.inpaint(c.clip(0, 255).astype(np.uint8), cv2.dilate(u8(speck), EL(3)), 5, cv2.INPAINT_TELEA).astype(np.float32); skn &= ~speck
    if ear.any(): e = cv2.morphologyEx(u8(ear), cv2.MORPH_CLOSE, EL(8)) & u8(sol); ear = e > 0; f = cv2.GaussianBlur(e.astype(np.float32), (0, 0), 1.)[..., None]; c = c * (1 - f) + t * .93 * f
    off = skn & ~ear | (yy > 262) & (np.abs(xx - 205) < 50) & (far < 70) & mine; rest = sol & (cv2.dilate(u8(off), EL(2)) == 0) | ear; near = cv2.dilate(u8(off), EL(7)) > 0; keep = u8(rest & ~near | (cv2.dilate(cv2.morphologyEx(u8(rest), cv2.MORPH_OPEN, EL(4)), EL(2)) > 0) & rest | ear)
    side = (xx > 258) & (yy > (200 if who in HAT else 130)) & (yy < 330) & near; keep = np.where(side, cv2.medianBlur(cv2.morphologyEx(keep, cv2.MORPH_OPEN, EL(7)), 17), keep).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(cv2.dilate(keep, EL(4)), connectivity=8); keep &= u8(lab == 1 + int(np.argmax(st[1:, 4]))); n, lab, st, _ = cv2.connectedComponentsWithStats(keep, connectivity=8); keep = cv2.morphologyEx(u8(np.isin(lab, [i for i in range(1, n) if st[i, 4] > 160])), cv2.MORPH_CLOSE, EL(2)); n, lab, st, _ = cv2.connectedComponentsWithStats(1 - keep, connectivity=4); keep |= u8(np.isin(lab, [i for i in range(1, n) if st[i, 4] < 900]))      # 머리카락 속 작은 구멍은 메움
    return c, np.minimum(K, cv2.GaussianBlur(keep.astype(np.float32), (0, 0), .8) * 255)
def ends(c, K, n):
    """뒷모습 마무리: 긴 머리는 머리끝을 한 줄로 잇고, 뒷머리에 남은 작은 점(안경다리·이마)과 떨어진 조각을 없앰"""
    c = c.astype(np.float32); q = K > 128; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    if q[346:368, 172:238].mean() > .9 and q[388:].any() and n not in (66, 86, 90):      # 90 · 66 · 86 은 땋은 머리
        cols = np.where(q[340:372].any(0))[0]; xl, xr = int(cols[0]), int(cols[-1]); bot = np.array([np.where(q[300:, x])[0].max() + 300 if q[300:, x].any() else 0 for x in range(W)], np.float32); x1 = xl + int(np.argmax(bot[xl:xl + 74])); x2 = xr - 73 + int(np.argmax(bot[xr - 73:xr + 1])); lo = min(bot[x1], bot[x2]); X = np.arange(W)
        line = np.interp(X, [x1, x2], [min(bot[x1], lo + 9), min(bot[x2], lo + 9)]) + 5 * np.sin((X - x1) / max(1, x2 - x1) * np.pi).clip(0, 1) - 9 * (1 - np.abs(np.sin(X / 12.5 + n)) ** .55) - 3 * (1 - np.abs(np.sin(X / 5.3)) ** .7)
        want = (X >= x1) & (X <= x2); grow = want[None] & (yy > 340) & (yy <= line[None]) & ~q; row = cv2.GaussianBlur(c[352:372].mean(0)[None], (0, 0), 2.2)[0]; c = np.where(grow[..., None], row[None] * (1 - .16 * ((yy - 360) / 60).clip(0, 1))[..., None], c); f = cv2.GaussianBlur((want[None] & (yy > 366)).astype(np.float32), (0, 0), 5)[..., None] * (yy <= line[None] + 2)[..., None]; c = c * (1 - f) + row[None] * (1 - .16 * ((yy - 360) / 60).clip(0, 1))[..., None] * f
        K = np.where(want[None] & (yy > 340) & (yy <= line[None]), 255, K); K = np.where(want[None] & (yy > line[None]) | (yy > np.maximum(line, lo)[None] + 4), 0, K); K = cv2.GaussianBlur(K.astype(np.float32), (0, 0), .7)
    if n not in HAT:
        med = cv2.medianBlur(c.clip(0, 255).astype(np.uint8), 21).astype(np.float32); d = c - med; m = ((d.max(2) > 26) & (np.abs(d).sum(2) > 62) & (cv2.erode((K > 200).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0) & (yy > 96)).astype(np.uint8); k, lab, st, _ = cv2.connectedComponentsWithStats(m); m = np.isin(lab, [i for i in range(1, k) if st[i, 4] < 90]).astype(np.uint8); red = (c[..., 2] - c[..., 0] - med[..., 2] + med[..., 0] > 16) | (d.max(2) > 70); m = cv2.dilate((m & cv2.dilate((m & red).astype(np.uint8), np.ones((5, 5), np.uint8))), np.ones((5, 5), np.uint8)); c = cv2.inpaint(c.clip(0, 255).astype(np.uint8), m, 4, cv2.INPAINT_TELEA).astype(np.float32) if m.any() else c
    k, lab, st, _ = cv2.connectedComponentsWithStats((K < 236).astype(np.uint8), connectivity=4); hole = np.isin(lab, [i for i in range(1, k) if st[i, 4] < 160 and K[lab == i].size and not (cv2.dilate((lab == i).astype(np.uint8), np.ones((9, 9), np.uint8)) & (cv2.GaussianBlur(K.astype(np.float32), (0, 0), 6) < 170)).any()]); m = cv2.dilate(hole.astype(np.uint8), np.ones((5, 5), np.uint8)); K = np.where(m > 0, 255, K)      # 비쳐 보이던 작은 구멍
    c = cv2.inpaint(c.clip(0, 255).astype(np.uint8), m, 4, cv2.INPAINT_TELEA).astype(np.float32) if m.any() else c; k, lab, st, _ = cv2.connectedComponentsWithStats((K > 150).astype(np.uint8), connectivity=4); big = 1 + int(np.argmax(st[1:, 4])); near = cv2.dilate(np.isin(lab, [big] + [i for i in range(1, k) if st[i, 4] > 700]).astype(np.uint8), np.ones((5, 5), np.uint8)); return c, K * near
def eyes(c, A, sat=48, val=176):
    hsv = cv2.cvtColor(c.astype(np.uint8), cv2.COLOR_BGR2HSV).astype(int); g = c.sum(2) / 3; w = ((hsv[..., 1] < sat) & (hsv[..., 2] > val) & (A > 240)).astype(np.uint8); w[:168] = 0; w[246:] = 0; w[:, :180] = 0; w[:, 330:] = 0
    ink = ((g < 92) & (A > 240)).astype(np.uint8); n, lab, st, ce = cv2.connectedComponentsWithStats(w); b = []
    for i in range(1, n):
        x, y, bw, bh, a = st[i]
        if a < 9 or bw > 34 or bh > 18: continue
        near = ink[max(0, y - 2):y + bh + 2, max(0, x - 9):x + bw + 9]
        if near.sum() < 26: continue
        b.append([x, y, x + bw, y + bh])
    m = True
    while m:
        m = False
        for i in range(len(b)):
            for j in range(i + 1, len(b)):
                p, q = b[i], b[j]
                if abs((p[1] + p[3]) - (q[1] + q[3])) < 18 and max(p[0], q[0]) - min(p[2], q[2]) < 17 and max(p[2], q[2]) - min(p[0], q[0]) < 50: b[i] = [min(p[0], q[0]), min(p[1], q[1]), max(p[2], q[2]), max(p[3], q[3])]; b.pop(j); m = True; break
            if m: break
    return [e for e in b if 12 < e[2] - e[0] < 50]
def find(c, A):
    return next((e for e in (eyes(c, A, *q) for q in ((48, 176), (62, 170), (40, 205), (76, 150), (30, 215))) if len(e) == 2 and abs(e[0][1] - e[1][1]) < 14 and abs(e[0][0] - e[1][0]) > 45), [])
def rim(c, A, low=0):
    solid = (A > 128).astype(np.uint8); solid[840:] = solid[838:840].max(0); w = cv2.GaussianBlur((solid - cv2.erode(solid, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))).astype(np.float32), (0, 0), .8)[..., None]
    if low: w[:600] = 0
    return c * (1 - w) + INK * w
def sheet(k):
    n = k * 8; info = []; shut = []
    for cell in cells(SHEETS[k]):
        c, A = front(cell); eye = iris(c, A, n); c2, A2 = front(cell, 2); o2, l2 = flat(c2, A2, eye, n); own = tone(cv2.resize(o2.astype(np.float32), (W, H), interpolation=cv2.INTER_AREA), A); (o2, to), (l2, _) = even(o2, own), even(l2, own); K = cut(c, A, n); K2 = jaw(o2, cv2.resize(K / np.maximum(A, 1), (W * 2, H * 2), interpolation=cv2.INTER_CUBIC).clip(0, 1) * A2, to, n); shut += [n] if not eye else []
        small = lambda q: cv2.resize(q.astype(np.float32), (W, H), interpolation=cv2.INTER_AREA); b, KB = ends(*nape(*back(small(o2), A, n), to, n), n); b = cv2.resize(b, (W * 2, H * 2), interpolation=cv2.INTER_CUBIC).clip(0, 255); KB = cv2.resize(KB, (W * 2, H * 2), interpolation=cv2.INTER_CUBIC).clip(0, 255)
        four = [np.dstack([o2, A2]), np.dstack([rim(o2, K2, 1), K2]), np.dstack([rim(l2, K2, 1), K2]), np.dstack([rim(b, KB), KB])[:, ::-1]]; four = [cv2.resize(np.dstack([q[..., :3] * q[..., 3:] / 255, q[..., 3]]).astype(np.float32), (600, 660), interpolation=cv2.INTER_AREA) for q in four]; four = [np.dstack([q[..., :3] / np.maximum(q[..., 3:], 1) * 255, q[..., 3]]).clip(0, 255) for q in four]
        cv2.imwrite(str(O / f'{n:02d}.webp'), np.hstack(four).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88]); info.append(to); n += 1
    return info, shut
def small_():                # 프로그램 안의 작은 얼굴: 사진과, 같은 사진에 눈만 감은 것
    for f in sorted(O.glob('[0-9][0-9].webp')):
        q = cv2.imread(str(f), -1); a, b = q[:, :600], q[:, 1200:1800]; e = cv2.GaussianBlur((b[..., 3] > 250).astype(np.uint8) * 255, (0, 0), 2)[..., None] / 255.; s = a.copy(); s[..., :3] = (a[..., :3] * (1 - e) + b[..., :3] * e).astype(np.uint8)
        cv2.imwrite(str(O / f's{f.name}'), cv2.resize(np.hstack([a, s]), (600, 330), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 86])
def apart(m):                # 손끝이 닿아 한 덩어리가 된 두 사람을 둘로
    for e in (13, 17, 21, 27, 33, 41):
        n, lab, st, _ = cv2.connectedComponentsWithStats(cv2.erode(m, np.ones((e, e), np.uint8))); two = [i for i in range(1, n) if st[i, 4] > .2 * m.sum()]
        if len(two) > 1: near = np.argmin([cv2.distanceTransform((lab != i).astype(np.uint8), cv2.DIST_L2, 5) for i in two], 0); return [((near == i) & (m > 0)).astype(np.uint8) for i in range(len(two))]
    return [m]
def fits_():                 # 보내 준 옷: 고르는 창에 쓰는 전신 그림. 순서는 app/hq/people.js 의 FITS 와 같음
    B = []
    for s in 'people/travel c_casual c_buffet people/drinks c_seated c_talk'.split():
        c, a = key(cv2.imread(str(S.parent / f'{s}.webp'))); h, w = a.shape; v = (c[..., 0] > c[..., 1] + 22) & (c[..., 2] > c[..., 1] + 8) & (c[..., 0] > c[..., 2]) & (c.sum(2) > 330); v[:int(h * .8)] = 0; v[:, :int(w * .85)] = 0; a = a * (1 - cv2.dilate(v.astype(np.uint8), np.ones((9, 9), np.uint8)))
        m, lab, st, ce = cv2.connectedComponentsWithStats(cv2.dilate((a > .4).astype(np.uint8), np.ones((11, 11), np.uint8))); L = [(lab == i).astype(np.uint8) for i in range(1, m) if st[i, 4] > .002 * w * h and not (st[i, 0] > w * .9 and st[i, 1] > h * .85)]
        if s in ('people/drinks', 'c_talk'): L = [q for o in L for P in [apart(o)] if s != 'c_talk' or len(P) < 2 for q in P]      # c_talk 의 두 사람은 손과 발이 얽혀 있어 뺌
        L = [(o, cv2.boundingRect(o)) for o in sorted(L, key=lambda o: -int(o.sum()))[:8]]
        for o, (x, y, bw, bh) in sorted(L, key=lambda q: (q[1][1] + q[1][3] / 2 > h / 2, q[1][0])):
            q = np.dstack([c, a * o * 255])[y:y + bh, x:x + bw]; k = min(294 / bw, 474 / bh); q[..., :3] *= q[..., 3:] / 255; q = cv2.resize(q, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); q[..., :3] = q[..., :3] / np.maximum(q[..., 3:], 1) * 255; m = (q[..., 3] > 185).astype(np.uint8)
            if s == 'people/drinks': m &= cv2.dilate(cv2.morphologyEx(m, cv2.MORPH_OPEN, EL(3)), EL(3))      # 난간의 가는 줄
            n, lb, sz, _ = cv2.connectedComponentsWithStats(m, connectivity=8); m = np.isin(lb, [i for i in range(1, n) if sz[i, 4] > 500 and not (sz[i, 4] < 2600 and q[lb == i][:, :3].mean() > 195)]).astype(np.uint8)      # 둘레의 작은 조각
            q[..., 3] *= cv2.dilate(m, EL(1)); B.append(q)
    G = np.zeros((480 * 6, 300 * 8, 4), np.float32)
    for i, q in enumerate(B): x, y = i % 8 * 300 + (300 - q.shape[1]) // 2, i // 8 * 480 + 477 - q.shape[0]; G[y:y + q.shape[0], x:x + q.shape[1]] = q
    cv2.imwrite(str(R / 'app/hq/fits.webp'), np.clip(G, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 86]); print('옷', len(B))
if __name__ == '__main__':
    from multiprocessing import Pool
    import sys
    if sys.argv[1:] == ['o']: fits_(); sys.exit()
    if len(sys.argv) > 1: Pool(4).map(sheet, map(int, sys.argv[1:])) if sys.argv[1] != 's' else 0; small_(); sys.exit()      # 몇 장만 다시
    O.mkdir(exist_ok=True); r = Pool(4).map(sheet, range(12)); small_(); info = [t for q in r for t in q[0]]; shut = [t for q in r for t in q[1]]; n = len(info)
    fits_()
    print(' '.join(info)); print('눈을 감지 않는 얼굴', shut); print(n, sum(f.stat().st_size for f in O.glob('*.webp')) // 1024, 'KB')
