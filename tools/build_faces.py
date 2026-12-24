"""보내 준 얼굴 그림(work/art/src/received/faces, 커밋하지 않음)을 새 사옥에서 쓰는 고화질 얼굴로 자름.
python3 tools/build_faces.py → app/hq/face/00.webp … 95.webp (600×660 네 칸: 사진, 몸에 얹는 앞모습, 눈 감은 앞모습, 뒷모습). 피부색 96개를 찍어 주면 app/hq/people.js 의 TONES 에 넣음"""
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
    dk = (c.sum(2) / 3 < 120) & (A > 200); long = dk[362:376, 90:175].sum() > 260 and dk[362:376, 235:330].sum() > 260
    if long: X = np.arange(W); fill |= (inner & (np.arange(H)[:, None] > 250) & (np.abs(X[None] - 205) < 62) & (np.arange(H)[:, None] < 384 + 7 * np.sin(X / 7.)[None] + 4 * np.sin(X / 3.1)[None]))
    if long:      # 긴 머리 사이로 보이던 귀와 살빛은 머리카락으로 덮음
        Y, X = np.mgrid[0:H, 0:W]; near = (np.linalg.norm(c - np.array(t[0, 0], float), axis=2) < 95) & (c.sum(2) > 300) & (Y > 130) & ((np.abs(X - 205) > 46) | (Y < 380)); fill = (fill | (cv2.dilate(near.astype(np.uint8), np.ones((9, 9), np.uint8)) & inner)).astype(np.uint8)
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
    d9 = np.ones((9, 9), np.uint8); hairy = (solid > 0) & (cv2.dilate(cv2.morphologyEx(((A > 200) & (g < 118)).astype(np.uint8), cv2.MORPH_OPEN, d9), d9) > 0) & ((np.abs(xx - 212) > 66) | (yy < 250))      # 가는 선과 수염은 머리카락이 아님
    if long: hairy |= (solid > 0) & (yy > 250) & (np.abs(xx - 205) > 46) & (np.abs(xx - 205) < 78) & (g < 118)
    if seed in HAT: hairy |= (solid > 0) & (yy > 250) & (np.linalg.norm(c - np.array(HAIR.get(seed, (44, 48, 58)), float), axis=2) < 46) & (np.abs(xx - 212) > 66); hairy &= cv2.dilate(cv2.morphologyEx(hairy.astype(np.uint8), cv2.MORPH_OPEN, d9), d9) > 0
    if not long:      # 짧은 머리: 뒷목에서 끝나고 아래는 살빛
        nape = 292 - 26 * np.abs((xx - cx) / 72) ** 2.4; low = (fill > 0) & (yy > nape); fill = ((fill > 0) & ~low).astype(np.uint8); under = cv2.GaussianBlur((low | ((yy > 262) & (np.abs(xx - 205) < 80) & ~hairy)).astype(np.float32), (0, 0), 1.2)[..., None]; sk = np.array(t[0, 0], float) * np.where(yy < nape + 13, .9, 1)[..., None]; out = out * (1 - under) + sk * under
    st_ = np.zeros((H, W), np.float32); top = np.array([cx + 4, 104.])
    for i in range(9):      # 가마에서 내려오는 굵은 결 몇 가닥
        u = (i + rng.uniform(-.35, .35)) / 8 * 2 - 1; a0 = rng.uniform(.25, .5); tt = np.linspace(a0, rng.uniform(.75, .98), 18); X = top[0] + np.sin(tt * 1.5) * u * 84 + np.sin(tt * 4 + i) * 3; Y = top[1] + tt ** 1.1 * (280 if long else 200) - (1 - tt) * 14 * (1 - u * u); cv2.polylines(st_, [np.round(np.stack([X, Y], 1) * 8).astype(np.int32)], False, -1. if i % 3 else .8, int(rng.integers(2, 4)), cv2.LINE_AA, 3)
    st_ = cv2.GaussianBlur(st_, (0, 0), .7); tex = base * (1.03 - .12 * np.clip((yy - 110) / 230, 0, 1))[..., None] * (1 + st_[..., None] * .13)
    w = cv2.GaussianBlur(fill.astype(np.float32), (0, 0), 2.2)[..., None]; w = np.minimum(w * 1.25, 1) * inner[..., None]; out = out * (1 - w) + tex * w
    neck = (np.abs(xx - 205) < 48 + 26 * (1 - np.clip((yy - 262) / 60, 0, 1)) ** 2) & (yy > 262) & (yy < 426); keep = (yy < 250) | hairy | (fill > 0) | neck
    edge = np.abs(xx - cx) > 78; body = cv2.morphologyEx(solid, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (23, 23))); keep &= ~(edge & (yy > 165) & (yy < 262) & (body == 0) & ~hairy)      # 옆으로 나온 안경다리
    add = neck & (A < 200); out[add] = np.array(t[0, 0], float); K = np.where(neck, 255, A * keep).astype(np.float32); K[int(426):] = 0
    q = (K > 128).astype(np.uint8); lowq = cv2.morphologyEx(q, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (21, 21))); q = np.where((yy > 190) & (yy < 360) & ~hairy, lowq, q).astype(np.uint8); m_, lb, st, _ = cv2.connectedComponentsWithStats(q); K *= cv2.dilate((lb == 1 + int(np.argmax(st[1:, 4]))).astype(np.uint8), np.ones((3, 3), np.uint8))
    return np.clip(out, 0, 255), cv2.GaussianBlur(K, (0, 0), .7)
# 눈동자 자리를 스스로 못 찾는 얼굴은 손으로 적음 (400×440 칸 기준)
IRIS = {0: (224, 195, 295, 195), 6: (223, 195, 292, 195), 17: (156, 208, 243, 208), 24: (210, 193, 284, 191), 25: (213, 188, 290, 188), 28: (216, 188, 289, 187), 34: (228, 203, 293, 201), 37: (225, 203, 290, 201), 42: (214, 213, 289, 211), 45: (214, 216, 290, 215), 46: (222, 211, 298, 210),
    48: (258, 187, 333, 185), 52: (220, 192, 290, 191), 58: (222, 207, 298, 205), 61: (220, 200, 291, 198), 62: (219, 200, 294, 199), 64: (230, 227, 309, 225), 66: (213, 229, 292, 226), 67: (229, 222, 305, 222), 70: (234, 229, 308, 226), 72: (222, 219, 281, 218), 73: (219, 205, 275, 204), 75: (243, 215, 292, 216),
    76: (229, 219, 284, 218), 77: (223, 222, 281, 221), 79: (218, 204, 268, 202), 81: (210, 196, 277, 194), 84: (228, 208, 299, 206)}
INK = np.array([50, 55, 74.])      # 사옥 사람의 윤곽선과 같은 색 #4a3732
def iris(c, A, n):
    if n in IRIS: q = IRIS[n]; return [q[:2], q[2:]]
    if n == 47: return []
    E = find(c, A); g = c.sum(2) / 3; out = []
    for x0, y0, x1, y1 in sorted(E): yy, xx = np.mgrid[y0 - 1:y1 + 3, x0:x1 + 1]; w = (g[y0 - 1:y1 + 3, x0:x1 + 1] < 88).astype(float) + 1e-6; out.append(((xx * w).sum() / w.sum() * .6 + (x0 + x1) * .2, (y0 + y1) / 2))
    return out
GLASS = [i for i, f in enumerate((R / 'app/hq/people.js').read_text(encoding='utf-8').split('const FACES=`')[1].split('`')[0].split('|')) if f.split()[4] != '-']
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
        ex, ey, rx, ry = ex * z, ey * z, (25 if who in GLASS else 34) * z if i == 0 else (17 if who in GLASS else 24) * z, 14.5 * z; own = cv2.GaussianBlur((((xx - ex) / ((25 if who in GLASS else 36) * z)) ** 2 + ((yy - ey) / (17 * z)) ** 2 < 1).astype(np.float32), (0, 0), 2.2 * z)[..., None]; ring = sm[int(ey + ry * 1.05):int(ey + ry * 1.35), int(ex - rx * .5):int(ex + rx * .5)].reshape(-1, 3).astype(float); lum = ring.sum(1); col = np.median(ring[lum >= np.percentile(lum, 50)], 0)
        w = cv2.GaussianBlur((((xx - ex) / rx) ** 2 + ((yy - ey) / ry) ** 2 < 1).astype(np.float32), (0, 0), 1.6 * z)[..., None]; out = out * (1 - own) + cv2.bilateralFilter(im, 5, 18, 3).astype(np.float32) * own; shut = shut * (1 - w) + col * w
        t = np.linspace(-1, 1, 20); ln = np.stack([ex + t * 11 * z, ey + (1 - t ** 2) * 5 * z - 1], 1); q = np.zeros(A.shape, np.uint8); cv2.polylines(q, [np.round(ln * 8).astype(np.int32)], False, 255, 3 * z, cv2.LINE_AA, 3); q = (q / 255)[..., None]; shut = shut * (1 - q) + INK * q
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
        c, A = front(cell); eye = iris(c, A, n); c2, A2 = front(cell, 2); o2, l2 = flat(c2, A2, eye, n); own = tone(cv2.resize(o2.astype(np.float32), (W, H), interpolation=cv2.INTER_AREA), A); (o2, to), (l2, _) = even(o2, own), even(l2, own); K = cut(c, A, n); K2 = cv2.resize(K / np.maximum(A, 1), (W * 2, H * 2), interpolation=cv2.INTER_CUBIC).clip(0, 1) * A2; shut += [n] if not eye else []
        small = lambda q: cv2.resize(q.astype(np.float32), (W, H), interpolation=cv2.INTER_AREA); b, KB = back(small(o2), A, n); b = cv2.resize(b, (W * 2, H * 2), interpolation=cv2.INTER_CUBIC).clip(0, 255); KB = cv2.resize(KB, (W * 2, H * 2), interpolation=cv2.INTER_CUBIC).clip(0, 255)
        four = [np.dstack([o2, A2]), np.dstack([rim(o2, K2, 1), K2]), np.dstack([rim(l2, K2, 1), K2]), np.dstack([rim(b, KB), KB])[:, ::-1]]; four = [cv2.resize(np.dstack([q[..., :3] * q[..., 3:] / 255, q[..., 3]]).astype(np.float32), (600, 660), interpolation=cv2.INTER_AREA) for q in four]; four = [np.dstack([q[..., :3] / np.maximum(q[..., 3:], 1) * 255, q[..., 3]]).clip(0, 255) for q in four]
        cv2.imwrite(str(O / f'{n:02d}.webp'), np.hstack(four).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88]); info.append(to); n += 1
    return info, shut
def small_():                # 프로그램 안의 작은 얼굴: 사진과, 같은 사진에 눈만 감은 것
    for f in sorted(O.glob('[0-9][0-9].webp')):
        q = cv2.imread(str(f), -1); a, b = q[:, :600], q[:, 1200:1800]; e = cv2.GaussianBlur((b[..., 3] > 250).astype(np.uint8) * 255, (0, 0), 2)[..., None] / 255.; s = a.copy(); s[..., :3] = (a[..., :3] * (1 - e) + b[..., :3] * e).astype(np.uint8)
        cv2.imwrite(str(O / f's{f.name}'), cv2.resize(np.hstack([a, s]), (600, 330), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 86])
if __name__ == '__main__':
    from multiprocessing import Pool
    import sys
    if len(sys.argv) > 1: Pool(4).map(sheet, map(int, sys.argv[1:])) if sys.argv[1] != 's' else 0; small_(); sys.exit()      # 몇 장만 다시
    O.mkdir(exist_ok=True); r = Pool(4).map(sheet, range(12)); small_(); info = [t for q in r for t in q[0]]; shut = [t for q in r for t in q[1]]; n = len(info)
    B = []                       # 보내 준 옷: 고르는 창에 쓰는 전신 그림
    for s in 'people/travel c_casual c_buffet people/drinks c_seated c_talk'.split():
        c, a = key(cv2.imread(str(S.parent / f'{s}.webp'))); h, w = a.shape; v = (c[..., 0] > c[..., 1] + 22) & (c[..., 2] > c[..., 1] + 8) & (c[..., 0] > c[..., 2]) & (c.sum(2) > 330); v[:int(h * .8)] = 0; v[:, :int(w * .85)] = 0; a = a * (1 - cv2.dilate(v.astype(np.uint8), np.ones((9, 9), np.uint8)))
        m, lab, st, ce = cv2.connectedComponentsWithStats(cv2.dilate((a > .4).astype(np.uint8), np.ones((11, 11), np.uint8))); top = sorted([i for i in range(1, m) if st[i, 4] > .002 * w * h and not (st[i, 0] > w * .9 and st[i, 1] > h * .85)], key=lambda i: -st[i, 4])[:8]
        for i in sorted(top, key=lambda i: (st[i, 1] + st[i, 3] / 2 > h / 2, st[i, 0])):
            x, y, bw, bh = st[i, :4]; q = np.dstack([c, a * (lab == i) * 255])[y:y + bh, x:x + bw]; k = min(294 / bw, 474 / bh); q[..., :3] *= q[..., 3:] / 255; q = cv2.resize(q, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); q[..., :3] = q[..., :3] / np.maximum(q[..., 3:], 1) * 255; B.append(q)
    G = np.zeros((480 * 6, 300 * 8, 4), np.float32)
    for i, q in enumerate(B): x, y = i % 8 * 300 + (300 - q.shape[1]) // 2, i // 8 * 480 + 477 - q.shape[0]; G[y:y + q.shape[0], x:x + q.shape[1]] = q
    cv2.imwrite(str(R / 'app/hq/fits.webp'), np.clip(G, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 86]); print('옷', len(B))
    print(' '.join(info)); print('눈을 감지 않는 얼굴', shut); print(n, sum(f.stat().st_size for f in O.glob('*.webp')) // 1024, 'KB')
