"""얼굴·머리·소품·바지 틀 만들기 — 사용자가 준 부품 그림(work/art/src/avatar/*.webp)을 지금 직원 그림에 맞춤

  python3 tools/build_avatar.py     (tools/build_art.py 를 먼저 돌린 뒤. 결과는 work/art/out)

원본: hair2(머리 8종) parts(얼굴형·눈·코·입) prop2(안경·모자·가방·장신구). 원본은 커밋하지 않음.
머리 자리는 모두 같은 기준(cx, cy)에 맞춤: 얼굴 앞쪽 가장자리 cx+45, 턱 cy+128, 눈 cy+78.
"""
import json
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from build_art import ROOT, SRC, OUT, WEAR, K, key, lab, hexc, small, save, skinish

AV = SRC / "avatar"
W, H, CX, CY = 210, 270, 110, 70      # 머리 한 칸의 크기와 기준점
TX, TY, TW, TH = -22, 52, 76, 84      # 눈·코·입 한 칸이 놓이는 자리(기준점에서)
SKIN = np.array([238, 210, 197.])
lum = lambda a: a[..., 0] * .3 + a[..., 1] * .59 + a[..., 2] * .11


def put(dst, src, x, y):
    """src 를 (x, y)에 겹쳐 그림"""
    x, y = round(x), round(y); h, w = src.shape[:2]; H_, W_ = dst.shape[:2]
    a, b, c, d = max(0, y), min(H_, y + h), max(0, x), min(W_, x + w)
    if a >= b or c >= d:
        return
    s, t = src[a - y:b - y, c - x:d - x], dst[a:b, c:d]
    sa, ta = s[..., 3:] / 255, t[..., 3:] / 255; oa = sa + ta * (1 - sa)
    t[..., :3] = (s[..., :3] * sa + t[..., :3] * ta * (1 - sa)) / np.maximum(oa, 1e-4); t[..., 3:] = oa * 255


def biggest(m):
    l, n = nd.label(m); return l == np.bincount(l.ravel())[1:].argmax() + 1 if n else m


def old_heads():
    """처음 받은 머리 6종: 눈코입을 살색으로 메워 빈 얼굴로"""
    o = np.asarray(Image.open(OUT / "hair.webp").convert("RGBA")).astype(np.float32); m = np.asarray(Image.open(OUT / "m_hair.png")).astype(np.float32)
    I = json.loads((OUT / "index.json").read_text())["heads"]; w, h = I["w"], I["h"]; res = []; feat = None
    for i in range(6):
        pair = []
        for b in (0, 1):
            cx, cy = I["pos"][i + 6 * b]; c, k = o[b * h:(b + 1) * h, i * w:(i + 1) * w], m[b * h:(b + 1) * h, i * w:(i + 1) * w]
            t, q = np.zeros((H, W, 4), np.float32), np.zeros((H, W, 3), np.float32); x, y = round(CX - cx), round(CY - cy)
            ys, xs = np.nonzero(c[..., 3] > 0)
            for Y, X in zip(ys, xs):
                if 0 <= Y + y < H and 0 <= X + x < W: t[Y + y, X + x] = c[Y, X]; q[Y + y, X + x] = k[Y, X]
            pair.append((t, q))
        t, q = pair[0]; im = Image.new("L", (W, H)); ImageDraw.Draw(im).polygon([(CX + a, CY + b) for a, b in [(-12, 56), (6, 48), (40, 48), (42.5, 58), (42.5, 84), (40, 100), (33, 113), (20, 117), (0, 112), (-12, 92)]], fill=255)
        hole = (np.asarray(im) > 0) & (nd.binary_dilation(biggest(nd.binary_opening(q[..., 2] > 90, iterations=2)), iterations=3) == 0) & (t[..., 3] > 200)
        if i == 0: feat = t.copy(); feat[~hole] = 0
        flat = np.median(t[hole & (q[..., 1] > 200)][:, :3], 0); t[hole, :3] = flat; q[hole] = (0, 255, 0); res.append((pair, I["ref"], [int(v) for v in flat]))
    return res, line_only(feat, SKIN if feat is None else res[0][2])


def line_only(a, skin, soft=16, hard=70):
    """살색 바탕을 빼고 선과 음영만 남김 → 어떤 피부색에도 얹힘"""
    d = np.sqrt(((a[..., :3] - np.array(skin)) ** 2).sum(-1)); al = np.clip((d - soft) / (hard - soft), 0, 1)
    c = a.copy(); c[..., :3] = np.clip(np.array(skin) + (a[..., :3] - np.array(skin)) / np.maximum(al, .2)[..., None], 0, 255); c[..., 3] = a[..., 3] * al
    return c


def new_heads(old):
    a = key(Image.open(AV / "hair2.webp")); h, w = a.shape[:2]; res = []
    for i in range(8):
        c = a[(i // 4) * (h // 2):(i // 4 + 1) * (h // 2), (i % 4) * w // 4:(i % 4 + 1) * w // 4].copy()
        if i in (2, 3, 7): c = c[:, ::-1].copy()
        c[~biggest(c[..., 3] > 60)] = 0
        r, g, b = c[..., 0], c[..., 1], c[..., 2]; on = c[..., 3] > 60
        cream = on & (r > 225) & (g > 205) & (b > 180) & (r - b < 50)
        yy, xx = np.mgrid[0:c.shape[0], 0:c.shape[1]]
        mid = nd.binary_erosion(cream, iterations=3); face = biggest(mid); fy, fx = np.nonzero(face)
        chin = None; ex = fx.max()   # 얼굴 앞쪽 가장자리
        col = face[:, int(np.median(fx)) + 25]; chin = np.nonzero(col)[0].max()
        near = lambda s, t: (np.abs(c[..., :3] - np.array(s)).max(-1) < t)
        tan = on & (yy > chin + 12) & (near((222, 181, 122), 26) | near((196, 152, 100), 24) | near((208, 166, 110), 22))
        tan = nd.binary_closing(tan, iterations=3) & (yy > chin + 12)
        rough = on & ~cream & ~tan & ~((r > 200) & (g > 170) & (b > 150))
        ink = on & (r - b > 18) & (lum(c) < 62) & (r - g > 22)
        seed = rough & ~ink & ~((r > 165) & (g > 120) & (b > 110) & (r - b < 75) & (r - g < 62)); seed = nd.binary_opening(seed, iterations=2)
        l, n = nd.label(seed); size = np.bincount(l.ravel()); size[0] = 0; hair = (size > 500)[l]
        ref = np.median(c[hair][:, :3], 0)
        # 얼굴과 귀: 턱선 위쪽 살. 목·받침은 지움
        k = .38; X0, Y0 = ex + 5, chin + 6
        im = Image.new("L", (c.shape[1], c.shape[0])); U = lambda x, y: (X0 + (x - 45) / k, Y0 + (y - 128) / k)
        ImageDraw.Draw(im).polygon([U(*p) for p in [(-60, -40), (70, -40), (70, 90), (46, 108), (30, 132), (12, 131), (-4, 124), (-18, 113), (-25, 103), (-60, 98)]], fill=255)
        keep = np.asarray(im) > 0; body = nd.binary_dilation(hair, iterations=5) & on & ~tan
        c[~(keep | body)] = 0
        if i == 7: c[(yy > chin + 6) & (r - b > 26)] = 0
        hm = nd.binary_dilation(hair, iterations=4) & ~cream & ~ink & (c[..., 3] > 60)
        q = np.zeros((*hm.shape, 4), np.float32); q[..., 3] = 255; q[..., 2] = hm * 255.; q[..., 1] = (cream | (c[..., 3] > 60) & ~hm & ~ink & (r > 165)) * 255.
        res.append((c, q, k, X0, Y0, ref, np.median(c[face][:, :3], 0)))
    out = []
    for i, (c, q, k, X0, Y0, ref, skin) in enumerate(res):
        s = small(c, k); m = small(q, k); t, p = np.zeros((H, W, 4), np.float32), np.zeros((H, W, 4), np.float32)
        x, y = CX + 45 - X0 * k, CY + 128 - Y0 * k; put(t, s, x, y); put(p, m, x, y); l, n = nd.label(t[..., 3] > 40)
        t[~nd.binary_dilation(l == np.bincount(l.ravel())[1:].argmax() + 1)] = 0; p = p[..., :3] * (t[..., 3:] > 40); pair = [(t, p)]
        pair.append(rear(i, pair[0], [int(v) for v in ref], old)); out.append((pair, [int(v) for v in ref], [int(v) for v in skin]))
    return out


def crop(src, box, dst, x, y, flip=False, round_=False):
    """기준점에서 잰 네모 조각을 다른 칸의 (x, y)로 옮김. src·dst 는 (그림, 틀)"""
    a, b, c, d = box; cut = np.s_[CY + b:CY + d, CX + a:CX + c]; t, q = src[0][cut].copy(), src[1][cut].copy(); on = (t[..., 3] > 0) & (q[..., 2] > 60); on = nd.binary_dilation(on, iterations=1)
    if round_: yy, xx = np.mgrid[-1:1:on.shape[0] * 1j, -1:1:on.shape[1] * 1j]; on &= xx ** 2 + yy ** 2 < 1
    l, n = nd.label(on); on = l == np.bincount(l.ravel())[1:].argmax() + 1; t[~on] = 0; q[~on] = 0
    if flip: t, q = t[:, ::-1], q[:, ::-1]
    put(dst[0], t, CX + x, CY + y); put(dst[1], np.dstack([q, t[..., 3]]), CX + x, CY + y)


def tint(pair, frm, to):
    """머리칼 색을 다른 그림의 기준색으로"""
    t, q = pair[0].copy(), pair[1].copy(); a = (q[..., 2:3] / 255); L = (lum(t) / lum(np.array(frm, np.float32)))[..., None]
    t[..., :3] = np.clip(t[..., :3] * (1 - a) + np.array(to, np.float32) * L * a, 0, 255); return t, q


def rear(i, front, ref, old):
    """새 머리의 뒷모습. 0 흐트러진 1 스포츠 2 보브 3 웨이브 4 높은 포니테일 5 양갈래 6 곱슬 7 생머리"""
    base = {0: 2, 1: 1, 2: 3, 3: 4, 4: 5, 5: 5, 6: 3, 7: 4, 3: 4}[i]; t, q = tint(old[base][0][1], old[0][1], ref); four = lambda q: np.dstack([q, t[..., 3]]); yy, xx = np.mgrid[0:H, 0:W]; X, Y = xx - CX, yy - CY
    q = four(q).astype(np.float32)
    nape = [v.copy() for v in tint(old[1][0][1], old[0][1], ref)]; nape[1] = np.dstack([nape[1], nape[0][..., 3]]); cut = (Y < 74) | (X > 11); nape[0][cut] = 0; nape[1][cut] = 0
    def over(T, Q): put(nape[0], T, 0, 0); put(nape[1], Q, 0, 0); return nape[0], nape[1][..., :3]
    if i == 6: nape = [np.zeros((H, W, 4), np.float32), np.zeros((H, W, 4), np.float32)]; P = [(CX + x, CY + y) for x, y in [(-25, 60), (-22, 120), (14, 120), (17, 60)]]; paint(nape[0], P, np.median(front[0][front[1][..., 1] > 200][:, :3], 0), INK, 1.8); paint(nape[1], P, (0, 255, 0), (0, 0, 0), 1.6)
    if i in (4, 5):   # 묶은 꼬리를 지우고 목덜미를 이어 붙임
        tail = (q[..., 2] > 60) & (Y > 88) & (X > 6) | (Y > 118); t[tail] = 0; q[tail] = 0; t, q = over(t, q); q = np.dstack([q, t[..., 3]])
    if i == 4: crop(front, (-88, -34, -20, 190), (t, q), 6, -30, True)
    if i == 5: crop(front, (-84, 3, -30, 57), (t, q), 26, -6, True, True); crop(front, (12, -8, 50, 30), (t, q), -46, -12, True, True)
    if i == 6:   # 둥근 곱슬: 왼쪽 절반을 거울처럼 옮기고, 얼굴이 있던 자리는 곱슬로 채움
        T, Q = front[0].copy(), np.dstack([front[1], front[0][..., 3]]).astype(np.float32); hair = Q[..., 2] > 60; xs = np.nonzero(hair.any(0))[0]; mid = (xs.min() + xs.max()) // 2; n = min(mid, W - mid - 1)
        ear = (Q[..., 2] < 60) & nd.binary_erosion(T[..., 3] > 60, iterations=3) & (Y > 0) | (Y > 84) & (X > -30); T[ear] = 0; Q[ear] = 0; T[:, mid:mid + n] = T[:, mid - n:mid][:, ::-1]; Q[:, mid:mid + n] = Q[:, mid - n:mid][:, ::-1]; T[:, mid + n:] = 0; Q[:, mid + n:] = 0
        full = nd.binary_fill_holes(nd.binary_closing(np.pad(T[..., 3] > 60, 40), iterations=34))[40:-40, 40:-40] & (Y < 104); hole = full & (T[..., 3] < 200); T[hole] = (*ref, 255); Q[hole] = (0, 0, 255, 255); rng = np.random.default_rng(4); im = Image.new("RGBA", (W * 3, H * 3)); d = ImageDraw.Draw(im); P = np.argwhere(nd.binary_dilation(hole, iterations=3))
        for y, x in P[rng.permutation(len(P))[:150]]: r = rng.uniform(3.5, 6) * 3; a = rng.uniform(0, 360); d.arc([x * 3 - r, y * 3 - r, x * 3 + r, y * 3 + r], a, a + rng.uniform(110, 210), fill=(*[int(v * (.62 if rng.random() < .75 else 1.25)) for v in ref], 255), width=4)
        L = small(np.asarray(im).astype(np.float32), 1 / 3); L[~nd.binary_erosion(full, iterations=2)] = 0; put(T, L, 0, 0); rim = full & ~nd.binary_erosion(full, iterations=2) & hole; T[rim, :3] = np.array(ref) * .45; return over(T, Q)
    return t, q[..., :3]


def parts(base):
    a = key(Image.open(AV / "parts.webp")); k0 = 292.7; ref = np.array([250, 203, 168.])
    ref = np.median(a[590:660, 235:280][:, :, :3].reshape(-1, 3), 0); tiles = {"eyes": [], "nose": [], "mouth": []}
    blank = lambda: np.zeros((TH * 2, TW * 2, 4), np.float32)   # 두 배로 만들어 줄임
    def place(t, s, x, y, kx, ky, flip=False, soft=22):
        s = line_only(s, ref, soft, 78); s = s[:, ::-1] if flip else s; s = small(s, ky * 2)
        if kx != ky: s = np.asarray(Image.fromarray(s.astype(np.uint8), "RGBA").resize((max(1, round(s.shape[1] * kx / ky)), s.shape[0]), Image.LANCZOS)).astype(np.float32)
        put(t, s, (x - TX) * 2 - s.shape[1] / 2, (y - TY) * 2 - s.shape[0] / 2)
    def yolk(c):   # 조각 가장자리의 옅은 테는 지움
        on = c[..., 3] > 200; edge = on & ~nd.binary_erosion(on, iterations=4); c = c.copy(); c[(edge | ~on) & (lum(c) > 130)] = 0; return c
    for i in range(5):
        t = blank(); x = k0 * i
        for ex, px, py, kx in ((213, 9, 77.5, .38), (300, 36, 75, .31)):
            c = yolk(a[573:676, round(x + ex - 43):round(x + ex + 43)]); place(t, c, px, py - 5, kx, .38)
        tiles["eyes"].append(t)
    for i in range(6):
        t = blank(); x = round(k0 * i + 259); place(t, yolk(a[832:960, x - 62:x + 62]), 28, 88, .25, .27, True, 44); tiles["nose"].append(t)
    for i in range(6):
        t = blank(); x = round(k0 * i + 259); place(t, yolk(a[1118:1216, x - 62:x + 62]), 22, 109, .23, .27, True, 30); tiles["mouth"].append(t)
    half = lambda t: small(t, .5); order = [f"{n}{i}" for n in tiles for i in range(len(tiles[n]))]
    # 처음 얼굴의 눈·코·입도 한 칸씩 (0번)
    f = base[CY + TY:CY + TY + TH, CX + TX:CX + TX + TW]; yy, xx = np.mgrid[0:TH, 0:TW]; xx = xx + TX; yy = yy + TY
    mouth = yy > 99; nose = ~mouth & (xx > 22) & (yy > 72) & ((xx < 31.5) | (yy > 86)); zones = {"eyes": ~mouth & ~nose, "nose": nose, "mouth": mouth}
    def tidy(t, light=True):
        t = t.copy(); l, _ = nd.label(t[..., 3] > 40); z = np.bincount(l.ravel()); z[0] = 0; t[~nd.binary_dilation((z > 7)[l])] = 0
        if light: t[..., 3] *= np.clip((205 - lum(t)) / 45, 0, 1)
        return t
    f = tidy(f); tiles["eyes"] = [tidy(t, i != 2) for i, t in enumerate(tiles["eyes"])]
    rows = [[np.where(zones[n][..., None], f, 0)] + [half(t) for t in tiles[n]] for n in tiles]
    s = np.zeros((TH * 3, TW * 7, 4), np.float32)
    for r, row in enumerate(rows):
        for i, t in enumerate(row): s[r * TH:(r + 1) * TH, i * TW:(i + 1) * TW] = t
    save(s, "face")
    # 얼굴형: 눈 아래 턱만. 뒤집어 앞쪽 가장자리를 cx+45 에 맞춤
    jaw = np.zeros((70, 100 * 6, 4), np.float32); mask = np.zeros((70, 100 * 6, 3), np.uint8); chins = []
    for i in range(6):
        c = a[125:410, round(k0 * i + 150):round(k0 * i + 372)][:, ::-1].copy(); c[~biggest(c[..., 3] > 60)] = 0; on = c[..., 3] > 60; line = 272 - 125
        dark = on & (lum(c) < 110); edge = np.nonzero(on[line])[0].max(); under = c.shape[0] - 1
        # 턱선 아래(목)는 지움: 열마다 가장 낮은 진한 선
        low = np.full(c.shape[1], line, float)
        for x in range(max(0, edge - 128), c.shape[1]):
            ys = np.nonzero(dark[:, x])[0]; ys = ys[ys > line]
            if len(ys): low[x] = ys[-1]
        at = slice(max(0, edge - 128), edge + 1); low[at] = np.minimum(low[at], nd.median_filter(low[at], 31, mode="nearest") + 2)
        for x in range(c.shape[1]): c[int(low[x]) + 1:, x] = 0
        d = c[..., 3] > 60; ys, xs = np.nonzero(d & (np.arange(c.shape[1]) > edge - 128)); chin = ys.max(); k = .47
        flat = np.clip((lum(c) - 60) / 90, 0, 1)[..., None]; c[..., :3] = np.array([92, 38, 38]) * (1 - flat) + SKIN * flat
        s = small(c, k); t = np.zeros((70, 100, 4), np.float32); put(t, s, 45 + 45 - edge * k, -line * k + 2)
        t[:, :3] = 0; t[:9][:, :26] = 0
        for y in range(2, 28):   # 귀 앞쪽 빈 곳
            x = np.nonzero(t[y, :, 3] > 200)[0].min(); t[y, 20:x + 2] = (*SKIN, 255)
        jaw[:, i * 100:(i + 1) * 100] = t; mask[:, i * 100:(i + 1) * 100, 1] = (lum(t) > 150) * (t[..., 3] > 60) * 255; chins.append(round((chin - line) * k + 2 + 78))
    save(jaw, "jaw"); Image.fromarray(mask).save(OUT / "m_jaw.png", optimize=True)
    return chins


def heads():
    old, base = old_heads(); all_ = old + new_heads(old); n = len(all_)
    s, m = np.zeros((H * 2, W * n, 4), np.float32), np.zeros((H * 2, W * n, 3), np.float32); yy, xx = np.mgrid[0:H, 0:W]
    for i, (pair, _, _) in enumerate(all_):
        for b, (t, q) in enumerate(pair):
            q = q.copy()
            if not b:   # 빨강: 얼굴형을 바꿀 때 지울 턱
                on = nd.binary_dilation(q[..., 2] > 110, iterations=2)
                q[..., 0] = ((yy > CY + 80) & (yy < CY + 134) & (xx > CX - 24 - (yy - CY - 100).clip(0) * .1) & (xx < CX + 52) & ~on & (t[..., 3] > 0)) * 255.
            s[b * H:(b + 1) * H, i * W:(i + 1) * W] = t; m[b * H:(b + 1) * H, i * W:(i + 1) * W] = q
    save(s, "head"); Image.fromarray(m.clip(0, 255).astype(np.uint8)).save(OUT / "m_head.png", optimize=True)
    return dict(w=W, h=H, cx=CX, cy=CY, ref=[r for _, r, _ in all_], skin=[k for _, _, k in all_], tile=[TX, TY, TW, TH], chin=parts(base), jaw=SKIN.astype(int).tolist())


def brim(c, edge):
    """모자 안쪽을 지워 머리에 씌워지게. edge 는 접힌 단의 아래 가장자리"""
    c = c.copy(); c[poly(c.shape, edge + [(200, 300), (-50, 300)]) > .5] = 0; paint(c, edge[1:-1], None, INK, 1.8, False); on = nd.binary_dilation(biggest(c[..., 3] > 60)); c[~on] = 0; return c


def props():
    a = key(Image.open(AV / "prop2.webp")); h, w = a.shape[:2]; res = {}
    for i, n in enumerate(["gold", "tortoise", "knit", "ball", "tote", "hip", "ring", "watch"]):
        c = a[(i // 4) * h // 2:(i // 4 + 1) * h // 2, (i % 4) * w // 4:(i % 4 + 1) * w // 4].copy()
        if i in (0, 1, 3): c = c[:, ::-1]
        if n == "knit": c = c[:, ::-1].copy()
        if n != "ring": c[~nd.binary_dilation(biggest(c[..., 3] > 30), iterations=2)] = 0
        ys, xs = np.nonzero(c[..., 3] > 60); c = c[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        c = small(c, {"tote": .3, "hip": .3, "ring": .1, "watch": .12}.get(n, .36)); c = c if n != "knit" else brim(c, [(-9, 108), (7, 92), (27, 77), (52, 67), (82, 64), (112, 67)]); save(c, f"p_{n}"); res[n] = [c.shape[1], c.shape[0]]
    f = OUT / "p_beanie_f.webp"; save(brim(np.asarray(Image.open(f).convert("RGBA")).astype(np.float32), [(-9, 108), (8, 95), (16, 86), (30, 73), (55, 61), (80, 54), (112, 50)]), "p_beanie_f"); return res


# ── 몸: 같은 동작이면 어느 옷이든 몸의 자리가 같아 상의·하의·신발을 떼어 섞을 수 있음. 좌표는 옷 그림 한 칸 안의 점
INK = (91, 37, 38)
NEAR = {"stand": [[14, 96], [33, 86], [47, 104], [47, 130], [44, 152], [43, 178], [41, 194], [14, 196]], "back": [[14, 98], [40, 84], [57, 104], [56, 122], [53, 146], [50, 163], [43, 176], [40, 192], [14, 194]],
        "sit": [[8, 96], [26, 84], [41, 104], [44, 128], [62, 144], [103, 176], [102, 200], [80, 200], [40, 170], [12, 152]], "type": [[112, 84], [128, 100], [118, 128], [100, 148], [72, 152], [18, 126], [18, 98], [66, 104], [76, 122], [96, 108]],
        "read": [[12, 96], [29, 86], [43, 104], [43, 126], [58, 131], [74, 130], [84, 126], [100, 129], [100, 142], [84, 150], [60, 160], [12, 154]]}
FAR = {"stand": [[99, 92], [103, 80], [139, 80], [139, 214], [101, 214], [102, 186], [100, 160]], "back": [[107, 88], [102, 116], [98, 140], [99, 200], [102, 208], [139, 210], [139, 84]],
       "sit": [[92, 90], [96, 78], [104, 92], [112, 130], [146, 163], [146, 186], [120, 182], [98, 152], [92, 130]], "type": [[60, 86], [98, 86], [104, 104], [84, 114], [62, 104]], "talk": [[96, 90], [104, 78], [112, 98], [122, 108], [140, 70], [182, 70], [182, 100], [140, 147], [110, 147], [100, 128]]}
POSE = ["stand", "back", "sit", "type", "talk"]; UY, UH, LY, LH = 56, 200, 150, 204
LONG = ("coat", "trench")


def poly(shape, pts, k=4):
    im = Image.new("L", (shape[1] * k, shape[0] * k)); ImageDraw.Draw(im).polygon([(x * k, y * k) for x, y in pts], fill=255); return np.asarray(im.resize((shape[1], shape[0]), Image.BOX)) / 255.


def paint(a, pts, fill, line=None, w=1.5, close=True, k=4):
    """매끈한 도형 하나를 a 위에 그림. fill·line 은 색, 틀에 그릴 때는 채널 값"""
    im = Image.new("RGBA", (a.shape[1] * k, a.shape[0] * k)); d = ImageDraw.Draw(im); p = [(x * k, y * k) for x, y in pts]
    if fill is not None: d.polygon(p, fill=(*map(int, fill), 255))
    if line is not None: d.line(p + ([p[0], p[1]] if close else []), fill=(*map(int, line), 255), width=round(w * k), joint="curve")
    p = np.asarray(im).astype(np.float32); s = small(p, 1 / k); put(a, s, 0, 0)


def curve(p, n=14):
    """세 점을 지나는 부드러운 선들을 이어 붙임"""
    out = []
    for i in range(0, len(p) - 2, 2):
        a, b, c = map(np.array, p[i:i + 3]); out += [tuple((1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c) for t in np.linspace(0, 1, n)]
    return out


def cells():
    I = json.loads((OUT / "index.json").read_text())["people"]["poses"]; res = {}
    for wear in WEAR:
        s = np.asarray(Image.open(OUT / f"w_{wear}.webp").convert("RGBA")).astype(np.float32); m = np.asarray(Image.open(OUT / f"m_{wear}.png")).astype(np.float32)
        s, m = (np.pad(v, ((0, 10), (0, 0), (0, 0))) for v in (s, m))
        res[wear] = {n: (s[:, p["x"]:p["x"] + p["w"]].copy(), m[:, p["x"]:p["x"] + p["w"]].copy()) for n, p in I.items()}
    return I, res


def legs(C, I):
    """바지와 신발이 차지하는 자리. 넥타이 차림은 셔츠를 넣어 입어 허리부터 다 보임"""
    P = lab(np.array(hexc(WEAR["shirttie"][1][1]))); out = {}
    for n in POSE:
        s, m = C["shirttie"][n]; on = s[..., 3] > 60; L = lab(s[..., :3]); yy = np.arange(s.shape[0])[:, None]; free = on & (m[..., 0] < 60) & (m[..., 1] < 60)
        pants = nd.binary_opening(free & (((L - P) ** 2 * np.array([.35, 1, 1])).sum(-1) < 420) & (yy > I[n]["hy"] + 118)); l, _ = nd.label(pants); pants = (np.bincount(l.ravel()) > 80)[l] & pants
        red = s[..., 0] - s[..., 2]; feet = free & ~pants & (yy > I[n]["fy"] - 62) & (red > 22) & (lum(s) > 26) & (lum(s) < 150); feet = nd.binary_opening(feet, iterations=2); l, _ = nd.label(feet); z = np.bincount(l.ravel()); z[0] = 0; feet = (z > 70)[l]
        if n == "type":
            white = free & ~pants & (yy > I[n]["fy"] - 30) & (lum(s) > 150); l, _ = nd.label(white); z = np.bincount(l.ravel()); z[0] = 0; white = nd.binary_dilation((z > 40)[l], iterations=3) & free & ~pants; feet |= nd.binary_fill_holes(white | feet)
        body = nd.binary_fill_holes(nd.binary_closing(pants, iterations=3)); cols = np.where(body.any(0), body.argmax(0), 999); out[n] = dict(pants=pants, body=body, feet=feet, top=cols)
    return out


def shoe_of(s, feet, pants):
    """신발 조각: 색 자리 둘레의 선까지"""
    z = nd.binary_fill_holes(nd.binary_dilation(feet, iterations=2)) & (s[..., 3] > 0) & ~pants; q = s.copy(); q[~z] = 0; return q


def upper(s, m, n, wear, G):
    """상의만 남김: 바지·신발·발목을 지우고 옷·손·속옷과 그 둘레 선은 남김"""
    on = s[..., 3] > 0; yy = np.arange(s.shape[0])[:, None]; cloth = nd.binary_fill_holes(nd.binary_closing(np.pad(m[..., 0] > 90, 9), iterations=3))[9:-9, 9:-9]; hand = nd.binary_fill_holes(m[..., 1] > 90)
    core = cloth | hand; line = lum(s) < 118; near = nd.binary_dilation(core, iterations=2) & line; top = G["top"][None]; P = np.stack([lab(np.array(hexc(c))) for c in WEAR[wear][1]]); L = lab(s[..., :3]); W8 = np.array([.35, 1, 1])
    k = {"shirt": 0, "blazer": 0, "shirttie": 1, "hoodie": 0, "vest": 1, "cardigan": 0, "workjacket": 1, "trench": 1, "denim": 0, "coat": 1, "sweater": 0, "overshirt": 0}[wear]; pants = ((L - P[k]) ** 2 * W8).sum(-1) < 330
    low = (yy > top + 1) & (pants | (yy > top + 9)); low |= yy > top + 40; keep = on & (core | near | ~low); keep &= ~((yy > 256) & ~cloth)
    if wear in ("overshirt", "denim", "cardigan", "hoodie", "workjacket"):
        j = 0 if wear == "workjacket" else 1; inner = nd.binary_opening(on & (((L - P[j]) ** 2 * W8).sum(-1) < 420) & ((lum(s) > 208) | (wear == "workjacket")) & (yy < top + 30) & ~core); l, _ = nd.label(inner); z = np.bincount(l.ravel()); z[0] = 0; inner = nd.binary_fill_holes(nd.binary_closing((z > 60)[l], iterations=3)); keep |= on & (inner | nd.binary_dilation(inner, iterations=2) & line)
    if wear in ("sweater", "trench"): keep &= core | near | (yy < top + (3 if wear == "trench" else -3))
    if n in ("type", "sit"): keep &= yy < G["feet"].argmax(0)[G["feet"].any(0)].min() - 6
    l, _ = nd.label(keep); z = np.bincount(l.ravel()); z[0] = 0; keep = (z > 90)[l]; q = s.copy(); q[~keep] = 0; r = m.copy(); r[~keep] = 0; return q, r


def whole(t, m, ref):
    L, R_ = lab(t[..., :3]), lab(np.array(ref, float)); c0 = np.hypot(R_[1], R_[2]); near = nd.binary_dilation(m[..., 0] > 90, iterations=9) & (t[..., 3] > 60) & (m[..., 1] < 60)
    if c0 > 18:
        c = np.hypot(L[..., 1], L[..., 2]); turn = np.abs((np.arctan2(L[..., 2], L[..., 1]) - np.arctan2(R_[2], R_[1]) + np.pi) % (2 * np.pi) - np.pi); ok = near & (turn < .42) & (c > c0 * .5) & (lum(t) > 34)
    else: ok = near & (((L - R_) ** 2 * np.array([.12, 1, 1])).sum(-1) < 130) & (lum(t) > 30)
    m = m.copy(); m[ok, 0] = np.maximum(m[ok, 0], 235); return m


def trim(a, m=None, r=2, least=60):
    on = a[..., 3] > 40; keep = nd.binary_dilation(nd.binary_opening(on, iterations=r), iterations=r + 1) & (a[..., 3] > 0); l, _ = nd.label(keep, np.ones((3, 3))); z = np.bincount(l.ravel()); z[0] = 0; off = ~(z > least)[l]; a[off] = 0
    if m is not None: m[off] = 0


def neck(t, m, n, I, kind):
    """깃을 지우고 둥근 목선(crew)이나 접은 목(turtle)을 그림"""
    back = n in ("back", "type"); dx = I[n]["hx"] - (70 if back else 73); g = np.median(t[m[..., 0] > 200][:, :3], 0); at = lambda p: [(x + dx, y) for x, y in p]; sk = (240, 208, 194)
    M = np.dstack([m, np.where(m.any(-1), 255, 0)]).astype(np.float32); both = lambda p, c, ch, line=None, w=1.4: (paint(t, at(p), c, line, w), paint(M, at(p), ch, (0, 0, 0) if line else None, w))
    if back: wipe = [(50, 82), (57, 71), (84, 71), (92, 80), (86, 87), (70, 90), (56, 88)]
    else: wipe = [(55, 84), (60, 71), (86, 71), (93, 82), (88, 100), (76, 106), (62, 100)]
    zone = poly(t.shape, at(wipe)) > 0; z2 = nd.binary_dilation(zone, iterations=2); bright = z2 & ((m[..., 0] < 128) | zone) & (t[..., 3] > 0) & (np.arange(t.shape[0])[:, None] > 70); t[bright, :3] = g; M[bright] = (255, 0, 0, 255)
    if kind == "turtle":
        r = [(58, 66), (59, 80), (63, 86), (74, 90), (85, 87), (89, 80), (89, 66)] if not back else [(56, 66), (56, 78), (62, 83), (72, 84), (82, 82), (86, 77), (86, 66)]
        both(r, g, (255, 0, 0), INK); paint(t, at(curve([(r[1][0], 77), (74 if not back else 71, 86 if not back else 80), (r[5][0], 77)])), None, INK, 1.1, False)
    elif back:
        both([(57, 63), (57, 74), (71, 78), (85, 74), (85, 63)], sk, (0, 255, 0)); paint(t, at(curve([(56, 72), (71, 81), (86, 72)])), None, INK, 1.4, False); paint(t, at(curve([(53, 76), (71, 87), (89, 76)])), None, INK, 1.0, False)
    else:
        e = curve([(60, 74), (64, 92), (76, 92), (87, 91), (88, 74)]); both([(60, 63), *e, (88, 63)], sk, (0, 255, 0)); paint(t, at([(60, 64), *e, (88, 64)]), None, INK, 1.4, False)
        paint(t, at([(62, 66), (67, 78), (80, 80), (87, 70), (87, 64), (62, 64)]), (214, 168, 156)); paint(t, at(curve([(56, 77), (61, 98), (76, 97.5), (91, 97), (92, 77)])), None, INK, 1.0, False)
    r = M[..., :3] * (M[..., 3:] / 255); r[t[..., 3] < 30] = 0; t[(np.arange(t.shape[0]) < 64)] = 0; r[(np.arange(t.shape[0]) < 64)] = 0; return t, r


def recolor(t, m, frm, to):
    a = m[..., :1] / 255; t = t.copy(); t[..., :3] = np.clip(t[..., :3] * (1 - a) + np.array(to) * (lum(t) / lum(np.array(frm, np.float32)))[..., None].clip(0, 1.12) * a, 0, 255); return t


def stripes(t, m, n, I):
    """몸에는 가로로, 팔에는 팔을 따라 감기는 줄무늬"""
    yy, xx = np.mgrid[0:t.shape[0], 0:t.shape[1]]; dx = I[n]["hx"] - 73; v = yy + .1 * (xx - dx) + 5 * np.sin((xx - dx - 40) / 60 * np.pi) * .6
    for part, ax in [(NEAR.get(n), None), (FAR.get(n), None)]:
        if not part: continue
        z = poly(t.shape, part) > .5; w = {("sit", 0): (.72, .7), ("sit", 1): (.6, .8), ("type", 0): (-.86, .5), ("type", 1): (-.9, .4), ("talk", 1): (.65, -.76), ("read", 0): (.95, .3)}.get((n, 0 if part is NEAR.get(n) else 1))
        if w:   # 굽힌 아래팔
            elbow = {"sit": 140, "type": 112, "talk": 128, "read": 126}[n]; fore = z & ((yy > elbow) if n in ("sit", "read") else (yy > elbow if n == "talk" else xx < 108)); v = np.where(fore, xx * w[0] + yy * w[1], np.where(z, yy - .12 * xx, v))
        else: v = np.where(z, yy - .12 * xx, v)
    hem = nd.distance_transform_edt(np.pad(m[..., 0] > 90, 1))[1:-1, 1:-1]; on = (m[..., 0] > 90) & (np.mod(v, 10) < 4) & (yy > 90) & (hem > .5); r = m.copy(); r[on] = (0, 0, 255); return t, r


def pants_sheets(I, C, G):
    """하의 6종과 신발. 칸은 stand back sit type, 세로 LY 부터 LH"""
    ref = np.array(hexc("5d7486"), np.float32); pw = [I[n]["w"] for n in POSE[:4]]; xs = np.cumsum([0] + pw); W_ = int(xs[-1]); sheets, masks = {}, {}
    SPLIT = {"stand": lambda y: np.interp(y, [166, 192, 206, 222, 350], [81, 79, 75, 73, 73]), "back": lambda y: np.interp(y, [168, 200, 222, 288, 304, 350], [76, 75, 73, 74, 71, 71]), "sit": lambda y: 118, "type": lambda y: 72}; FARX = {"type": 104}
    KNEE = {"stand": (238, 232), "back": (238, 232), "sit": (218, 206), "type": (196, 182)}
    def leg(n, side):   # 무릎 아래 바지의 줄마다 [y, 왼쪽, 오른쪽]
        g = G[n]; rows = []
        for y in range(KNEE[n][side] - 8, 340):
            x = np.nonzero(nd.binary_dilation(g["body"], iterations=1)[y])[0]; c = SPLIT[n](y); x = x[x < c] if side == 0 else x[(x >= c) & (x < FARX.get(n, 999))]
            if len(x) > 9: rows.append((y, x.min(), x.max() + 1))
        r = np.array(rows, float); end = np.nonzero(np.diff(r[:, 0]) > 1)[0]; r = r[:end[0] + 1] if len(end) else r
        for j in (1, 2): r[:, j] = nd.gaussian_filter1d(r[:, j], 4, mode="nearest")
        return r
    for kind in ["slacks", "jeans", "chino", "wide", "shorts", "skirt"]:
        S, M = np.zeros((LH, W_, 4), np.float32), np.zeros((LH, W_, 3), np.float32); SK, SM = S.copy(), M.copy()
        for i, n in enumerate(POSE[:4]):
            s, m = C["shirttie"][n]; g = G[n]; t = s.copy(); r = np.zeros((*s.shape[:2], 4), np.float32); yy, xx = np.mgrid[0:s.shape[0], 0:s.shape[1]]; hull = nd.binary_dilation(g["body"], iterations=2)
            ank = (yy > I[n]["fy"] - 64) & skinish(s) & ~hull; zone = (hull | nd.binary_dilation(ank, iterations=1) & (yy > I[n]["fy"] - 64)) & (yy > g["top"][None] - 1) & (s[..., 3] > 0) & ~g["feet"]; t[~zone] = 0
            hidden = g["body"] & ~nd.binary_dilation(g["pants"], iterations=1) & ((m[..., 1] > 40) | nd.binary_dilation(m[..., 1] > 90, iterations=2)); hidden |= (m[..., 1] > 40) & hull & (yy < I[n]["fy"] - 64); hidden = nd.binary_dilation(hidden, iterations=2) & hull
            if n in ("stand", "back"):   # 손에 가려 있던 바지 옆선
                rows = [y for y in range(168, 232)]; low_ = np.median([np.nonzero(g["body"][y])[0].min() for y in range(238, 246)]); side = lambda y: np.interp(y, [168, 238], [43.5 if n == "stand" else 44.5, low_ - .3])
                for y in rows: hidden[y, int(side(y)):int(side(y)) + 12] |= t[y, int(side(y)):int(side(y)) + 12, 3] < 200; hidden[y, int(side(y)):int(side(y)) + 14] |= (m[y, int(side(y)):int(side(y)) + 14, 1] > 20)
            t[hidden] = (*ref * .93, 255); r[..., 0] = (nd.binary_dilation(g["pants"]) & ~g["feet"] | hidden) * 255; r[..., 1] = (ank & ~hidden) * 255; r[..., 3] = 255 * (t[..., 3] > 30)
            if n == "sit":
                z = (poly(t.shape, [(46, 172), (56, 148), (112, 160), (112, 204), (72, 200)]) > .5) & (t[..., 3] < 200); t[z] = (*ref * .93, 255); r[z] = (255, 0, 0, 255)
            if n in ("stand", "back"): paint(t, [(side(y), y) for y in range(170, 233, 4)], None, INK, 1.5, False); paint(r, [(side(y) - .4, y) for y in range(170, 233, 4)], None, (0, 0, 0), 1.2, False)
            L = [leg(n, 1), leg(n, 0)]; stitch = np.clip(ref * 1.35, 0, 255); dark = ref * .84
            if kind == "jeans":
                for R in L:
                    a, b = R[-1][1:]; y = R[-1][0]; paint(t, [(a, y - 9), (b, y - 7.5), (b + .8, y + 1), (a - .8, y)], np.clip(ref * 1.28, 0, 255), INK, 1.2); paint(r, [(a, y - 9), (b, y - 7.5), (b, y + 1), (a, y)], (255, 0, 0))
                    mid = R[:, 2] - 4.2; paint(t, [(x, y) for x, (y, _, _) in zip(mid[6:-10], R[6:-10])], None, stitch, .8, False)
            if kind == "chino":
                for R in L:
                    a, b = R[-1][1:]; y = R[-1][0]; paint(t, [(a - .6, y - 12), (b + .6, y - 10), (b + 1, y + 1), (a - 1, y)], ref * 1.12, INK, 1.4); paint(r, [(a, y - 12), (b, y - 10), (b, y + 1), (a, y)], (255, 0, 0)); paint(t, [(a, y - 6), (b, y - 4.5)], None, dark, 1, False)
            if kind in ("wide", "shorts", "skirt"):
                kn = KNEE[n]; cut = np.zeros(t.shape[:2], bool)
                for side_, R in ((1, L[0]), (0, L[1])):
                    c = SPLIT[n](yy[:, 0])[:, None] if n in ("stand", "back") else SPLIT[n](0); cut |= ((xx < c) if side_ == 0 else (xx >= c)) & (yy > kn[side_] - (6 if kind == "wide" else 0)) & (yy > kn[side_] - 8)
                up = t.copy(); ur = r.copy(); up[cut] = 0; ur[cut] = 0; t[:] = 0; r[:] = 0
                for side_, R in ((1, L[0]), (0, L[1])):
                    y, a, b = R[:, 0], R[:, 1], R[:, 2]; T_ = (y - y[0]) / (y[-1] - y[0]); mid = (a + b) / 2; half = (b - a) / 2
                    if kind == "wide":
                        h = half * (1 + .34 * T_ ** 1.2); y2 = np.append(y, y[-1] + 6); lx, rx = np.append(mid - h, mid[-1] - h[-1] - .6), np.append(mid + h, mid[-1] + h[-1] + .6); P = list(zip(lx, y2)) + [(mid[-1], y2[-1] + 3)] + list(zip(rx, y2))[::-1]
                        paint(t, P, ref, INK, 1.6); paint(r, P, (255, 0, 0), (0, 0, 0), 1.4); sh = list(zip(lx + .9, y2)) + list(zip(lx + 1 + h[-1] * .5 * np.append(T_, 1), y2))[::-1]; paint(t, sh, dark); paint(t, list(zip(mid[8:] + 2, y[8:])), None, ref * .72, .9, False)
                    else:   # 맨다리
                        h = half * np.interp(T_, [0, .3, .55, 1], [.66, .7, .62, .43]); y2 = np.append(y, [y[-1] + 5, y[-1] + 11]); lx, rx = np.append(mid - h, [mid[-1] - h[-1]] * 2), np.append(mid + h, [mid[-1] + h[-1]] * 2); P = list(zip(lx, y2)) + list(zip(rx, y2))[::-1]
                        paint(t, P, SKIN, INK, 1.5); paint(r, P, (0, 255, 0), (0, 0, 0), 1.3); paint(t, list(zip(lx + .9, y2)) + list(zip(lx + 1 + .5 * np.append(h, [h[-1]] * 2), y2))[::-1], SKIN * np.array([.9, .85, .85]))
                if kind != "skirt":
                    put(t, up, 0, 0); put(r, ur, 0, 0)
                    if kind == "shorts":
                        for side_, R in ((1, L[0]), (0, L[1])):
                            y, a, b = R[8]; a -= 1; b += 1; paint(t, [(a, y - 9), (b, y - 8), (b + .8, y + 1), ((a + b) / 2, y + 2.5), (a - .8, y)], ref, INK, 1.5); paint(r, [(a, y - 9), (b, y - 8), (b + .8, y + 1), ((a + b) / 2, y + 2.5), (a - .8, y)], (255, 0, 0), (0, 0, 0), 1.2); paint(t, [(a + 1, y - 8.6), (b - 1, y - 7.6)], None, ref, 2.4, False); paint(r, [(a + 1, y - 8.6), (b - 1, y - 7.6)], None, (255, 0, 0), 2.4, False); paint(t, [(a + 1, y - 3), (b - 1, y - 2)], None, ref * .74, .9, False)
                else:
                    from scipy.spatial import ConvexHull
                    if n in ("stand", "back"):
                        l0, r0 = (43.5, 102.5) if n == "stand" else (44.5, 101); P = [(l0, 168)] + curve([(l0, 168), (l0 - 3, 210), (l0 - 8, 250)]) + curve([(l0 - 8, 250), (73, 260), (r0 + 7, 247)]) + curve([(r0 + 7, 247), (r0 + 2, 208), (r0, 168)])
                        shade = [(l0 + 1, 170)] + curve([(l0 + 1, 170), (l0 - 2, 210), (l0 - 7, 249)]) + [(l0 + 5, 252)] + curve([(l0 + 5, 252), (l0 + 9, 210), (l0 + 9, 170)]); folds = [[(66, 200), (62, 251)], [(88, 196), (92, 250)]]
                    else:
                        z = g["body"] & (((yy < kn[0] + 12) & (xx < SPLIT[n](0))) | ((yy < kn[1] + 12) & (xx >= SPLIT[n](0)))); q = np.argwhere(z)[:, ::-1]; h = q[ConvexHull(q).vertices].astype(float); c = h.mean(0); h = c + (h - c) * 1.03; P = [tuple(p) for p in h]; shade = None; folds = []
                    k_, km = np.zeros_like(t), np.zeros_like(r); paint(k_, P, ref, INK, 1.6); paint(km, P, (255, 0, 0), (0, 0, 0), 1.4)
                    if shade: paint(k_, shade, dark)
                    else:
                        low = [p for p in P if p[1] > np.mean([q[1] for q in P])]; top_ = g["body"] & (yy < g["top"][None] + 9999); inner = poly(t.shape, P) > .9; band = inner & ~np.roll(inner, -9, 0); band = nd.binary_erosion(band); k_[band, :3] = dark
                    for f in folds: paint(k_, f, None, ref * .74, .9, False)
                    SK[:, xs[i]:xs[i + 1]] = k_[LY:LY + LH]; SM[:, xs[i]:xs[i + 1]] = km[LY:LY + LH, :, :3]
            S[:t[LY:LY + LH].shape[0], xs[i]:xs[i + 1]] = t[LY:LY + LH]; M[:t[LY:LY + LH].shape[0], xs[i]:xs[i + 1]] = r[LY:LY + LH, :, :3] * (r[LY:LY + LH, :, 3:] / 255)
        sheets[kind], masks[kind] = S, M
        if kind == "skirt": sheets["skirt2"], masks["skirt2"] = SK, SM
    for k in sheets: save(sheets[k], "l_" + k); Image.fromarray(masks[k].clip(0, 255).astype(np.uint8)).save(OUT / f"b_{k}.png", optimize=True)
    # 신발: 뒷모습은 옷 그림의 신발, 앞모습은 받은 신발 그림
    A = key(Image.open(AV / "shoes.webp")); H_, WW = A.shape[:2]; info = {}
    names = ["sneaker", "derby", "chelsea", "runner", "loafer", "sandal", "high", "mary"]; BACK = {"chelsea": "workjacket", "high": "workjacket"}
    base = {n: feet2(G[n]["feet"]) for n in POSE[:4]}
    for j, nm in enumerate(names):
        c = A[(j // 4) * H_ // 2:(j // 4 + 1) * H_ // 2, (j % 4) * WW // 4:(j % 4 + 1) * WW // 4].copy(); gray = (c[..., 3] > 60) & (np.abs(c[..., 0] - c[..., 2]) < 34) & (c[..., 0] > c[..., 1] + 4) & (lum(c) > 140) & (lum(c) < 200)   # 바닥 그림자
        one = front_shoe(c, gray, nm); ys, xs_ = np.nonzero(one[..., 3] > 60); one = one[ys.min():ys.max() + 1, xs_.min():xs_.max() + 1][:, ::-1]; body = np.median(one[(one[..., 3] > 200) & (lum(one) > 45)][:, :3], 0)
        S, M = np.zeros((LH, W_, 4), np.float32), np.zeros((LH, W_, 3), np.float32)
        for i, n in enumerate(POSE[:4]):
            wear = BACK.get(nm, "shirttie"); s, m = C[wear][n]; g = G[n]
            if n in ("stand", "sit"):
                t = np.zeros_like(s); wd = 41
                for p in (base[n][1], base[n][0]):
                    q = small(one, wd / one.shape[1]); y1 = p[:, 0].max() + 1; x0 = p[:, 1].min(); near_ = p is base[n][0]; put(t, q, x0 - (1 if near_ else 1), y1 - q.shape[0] + (1 if near_ else 2))
                on = t[..., 3] > 60; k_ = on & (lum(t) > 34)
            else:
                z = np.zeros(s.shape[:2], bool); L_ = lab(s[..., :3]); yy = np.arange(s.shape[0])[:, None]; lp = lab(np.array(hexc(WEAR[wear][1][{"hoodie": 0, "sweater": 0, "workjacket": 1, "shirttie": 1}[wear]]))); isp = ((L_ - lp) ** 2 * np.array([.35, 1, 1])).sum(-1) < 160
                near_ = nd.binary_dilation(g["feet"], iterations=5 if wear == "workjacket" else 3); z = near_ & (s[..., 3] > 0) & ~skinish(s) & ~(isp & ~nd.binary_dilation(g["feet"], iterations=1)); z &= nd.binary_dilation(g["feet"], iterations=2) | (wear == "workjacket")
                z = nd.binary_opening(z); t = s.copy(); t[~z] = 0; src = np.median(t[z & (lum(t) > (28 if wear != "hoodie" else 150))][:, :3], 0); k_ = z & (lum(t) > (24 if wear != "hoodie" else 110)); t[lum(t) > 150, :3] *= .55; t = recolor(t, np.dstack([k_ * 255.] * 3), src, body)
            trim(t, r=1, least=80); S[:, xs[i]:xs[i + 1]] = t[LY:LY + LH] if t.shape[0] >= LY + LH else np.pad(t[LY:], ((0, LH - t.shape[0] + LY), (0, 0), (0, 0))); mm = (k_ & (t[..., 3] > 0))[LY:LY + LH] * 255.; M[:mm.shape[0], xs[i]:xs[i + 1], 0] = mm
        save(S, "s_" + nm); Image.fromarray(M.astype(np.uint8)).save(OUT / f"t_{nm}.png", optimize=True); info[nm] = [int(v) for v in body]
    a, m = (np.asarray(Image.open(OUT / f)).astype(np.float32) for f in ("s_loafer.webp", "t_loafer.png")); z = a[..., 3] > 60; edge = z & ~nd.binary_erosion(z, iterations=1); shade = z & ~np.roll(z, -4, 0); t = np.zeros_like(a); t[z] = (*SKIN, 255); t[shade, :3] = SKIN * .88; t[edge, :3] = INK; t[..., 3] = a[..., 3]
    save(t, "s_bare"); q = np.zeros(m.shape, np.uint8); q[..., 1] = (z & ~edge) * 255; Image.fromarray(q).save(OUT / "t_bare.png", optimize=True); info["bare"] = SKIN.astype(int).tolist()
    return dict(x={n: int(xs[i]) for i, n in enumerate(POSE[:4])}, y=LY, h=LH, ref=[int(v) for v in ref], shoe=info)


def split(m, x):
    xx = np.arange(m.shape[1])[None]; return m & (xx < x), m & (xx >= x)


def feet2(m):
    """발 두 짝을 왼쪽부터"""
    l, _ = nd.label(nd.binary_opening(m, iterations=2)); z = np.bincount(l.ravel()); z[0] = 0; return sorted((np.argwhere(l == i) for i in z.argsort()[-2:]), key=lambda p: p[:, 1].mean())


def front_shoe(c, gray, nm):
    """켤레 가운데 앞에 온전히 보이는 한 짝(오른쪽 아래)"""
    on = (c[..., 3] > 60) & ~nd.binary_opening(gray, iterations=2); on = biggest(nd.binary_opening(on, iterations=2)); ys, xs = np.nonzero(on); w = xs.max() - xs.min(); x0 = xs.min(); bot = np.array([np.nonzero(on[:, x])[0].max() if on[:, x].any() else 0 for x in range(on.shape[1])])
    # 앞짝 앞코: 아래 가장자리가 갑자기 내려오는 곳
    span = range(x0 + int(w * .12), x0 + int(w * .42)); toe = max(span, key=lambda x: bot[min(x + 5, len(bot) - 1)] - bot[x - 5]); return cut_front(c, on, toe, xs.max(), bot, nm)


def cut_front(c, on, toe, right, bot, nm):
    """앞짝 윤곽을 따라 뒤짝을 잘라냄. 점은 앞코에서 잰 신발 길이의 비율"""
    ty = bot[toe + 6]; w = right - toe
    top = {"chelsea": [(.30, -.36), (.45, -.50), (.525, -.64), (.53, -1.3), (1.05, -1.3)], "high": [(.34, -.45), (.5, -.70), (.6, -.88), (.63, -1.02), (1.05, -1.02)], "sandal": [(.30, -.35), (.44, -.55), (.62, -.60), (.70, -.66), (1.05, -.7)]}.get(nm, [(.30, -.43), (.42, -.60), (.52, -.665), (.63, -.69), (.72, -.80), (1.05, -.86)])
    P = [(toe - 2, ty + 9), (toe - 3, ty - w * .19), (toe + w * .10, ty - w * .27), *[(toe + w * x, ty + w * y) for x, y in top], (right + 9, c.shape[0]), (toe + 4, c.shape[0])]
    im = Image.new("L", (c.shape[1], c.shape[0])); ImageDraw.Draw(im).polygon([tuple(map(float, p)) for p in P], fill=255); z = on & (np.asarray(im) > 0); z = biggest(nd.binary_opening(z, iterations=2)); q = c.copy(); q[~z] = 0
    rim = z & ~nd.binary_erosion(z, iterations=5); q[rim, :3] = q[rim, :3] * .3 + np.array(INK) * .7; return q


TOPS = {"shirt": "shirt", "shirttie": "shirttie", "sweater": "sweater", "stripe": "sweater", "turtle": "sweater", "tee": "sweater", "hoodie": "hoodie", "cardigan": "cardigan", "vest": "vest", "blazer": "blazer", "overshirt": "overshirt", "denim": "denim", "workjacket": "workjacket", "coat": "coat", "trench": "trench"}


def body():
    I, C = cells(); G = legs(C, I); low = pants_sheets(I, C, G); slots = {}; x = 0
    for n in POSE: slots["T_" + n] = [x, 0, I[n]["w"], 0]; x += I[n]["w"] + 2
    W_ = x; x = 0
    for k, n, a, b in [("N_stand", "stand", 10, 62), ("N_back", "back", 10, 66), ("N_sit", "sit", 4, 112), ("N_type", "type", 14, 134), ("N_phone", "read", 8, 106), ("F_stand", "stand", 90, 138), ("F_back", "back", 92, 138)]: slots[k] = [x, UH, b - a, a]; x += b - a + 2
    G["read"] = dict(G["stand"]); d = I["read"]["w"] - I["stand"]["w"]; G["read"]["top"] = np.pad(np.roll(G["stand"]["top"], -3), (0, max(0, d)), constant_values=999)[:I["read"]["w"]]; ref = {}
    white = hexc("f3f3ee")
    for name, wear in TOPS.items():
        S, M = np.zeros((UH * 2, W_, 4), np.float32), np.zeros((UH * 2, W_, 3), np.float32); cur = hexc(WEAR[wear][0])
        for n in POSE + ["read"]:
            t, m = upper(*C[wear][n], n, wear, G[n])
            m = whole(t, m, cur)
            arms = [NEAR.get(n, NEAR["stand"])] + ([FAR[n]] if n in FAR else [])
            if name in ("tee", "gilet"):
                t2, m2 = upper(*C["shirttie"][n], n, "shirttie", G[n])
                if name == "tee": t = recolor(t, m, cur, white)
                near = n if n in NEAR else "stand"; z = np.zeros(t.shape[:2], bool)
                for p in arms: z |= poly(t.shape, p) > .5
                yy = np.arange(t.shape[0])[:, None]; z |= (m2[..., 1] > 60) & (yy > 100) | nd.binary_dilation(m2[..., 1] > 90, iterations=2) & (yy > 118)
                if name == "gilet": m2 = m2.copy(); m2[..., 2] = m2[..., 0]; m2[..., 0] = 0
                a0 = z & (yy > 84); a0 &= nd.binary_dilation((m2[..., 0] > 90) | (m2[..., 1] > 90), iterations=2) | ~((m2[..., 0] > 90) | (m2[..., 1] > 90) | (t2[..., 3] > 0)); belt = ((lab(t2[..., :3]) - lab(np.array(hexc("7b4f3a")))) ** 2).sum(-1) < 500; a0 &= ~(belt & (m2[..., 0] < 60) & (m2[..., 1] < 60) & (yy > 150)); keep = (m[..., 0] > 90) & ~a0; t[a0] = t2[a0]; m[a0] = m2[a0]
            if name in ("tee", "stripe", "turtle"): t, m = neck(t, m, n, I, "turtle" if name == "turtle" else "crew")
            if name == "stripe": t, m = stripes(t, m, n, I)
            skin = nd.binary_dilation(m[..., 1] > 90, iterations=3) & ((m[..., 1] > 90) | (lum(t) < 130)); yy, xx = np.mgrid[0:t.shape[0], 0:t.shape[1]]; hx = I[n]["hx"]
            def lay(k, z):
                sx, sy, w, ox = slots[k]; a = t * z[..., None] if z.dtype != bool else np.where(z[..., None], t, 0); b = m * (a[..., 3:] > 0); trim(a := a.copy(), b); S[sy:sy + UH, sx:sx + w] = a[UY:UY + UH, ox:ox + w]; M[sy:sy + UH, sx:sx + w] = b[UY:UY + UH, ox:ox + w]
            np_ = NEAR.get(n, NEAR["stand"]); near = poly(t.shape, np_) > .5
            if n in ("stand", "back", "talk"): near |= skin & (yy > 150) & (xx < 58) & (t[..., 3] > 0)
            if n == "read": near &= ~((xx > 66) & ~skin)
            if n == "sit": near &= ~((yy > 166) & ~skin & (xx > 40)) | (m[..., 0] > 90)
            if n == "read": lay("N_phone", near); continue
            if n != "talk": lay("N_" + n, near)
            far = np.zeros_like(near)
            if n in ("stand", "back") and wear not in LONG:
                far = poly(t.shape, FAR[n]) > .5; far |= skin & (yy > 150) & (xx > 100); lay("F_" + n, far)
            if n in ("stand", "back", "talk", "sit") :   # 팔이 가리던 옆구리
                e = {"back": [(42, 88), (57, 104), (56, 122), (53, 146), (50, 163)]}.get(n, [(33, 89), (47, 104), (47, 130), (44, 152), (43, 176)]); dx = 0 if n != "sit" else -6.5; e = [(x + dx, y) for x, y in e]
                if wear in LONG and n != "sit": e = e[:4] + [(e[3][0] - 5, 200), (e[3][0] - 10, 238)]
                hole = near & (poly(t.shape, [(x - 2, y) for x, y in e] + [(e[-1][0] + 30, e[-1][1]), (e[0][0] + 30, e[0][1])]) > .3); base = np.array(white if name == "tee" else cur, float); t, m = t.copy(), m.copy(); keepT, keepM = t.copy(), m.copy()
                t[near] = 0; m[near] = 0; t[hole] = (*base * .84, 255); m[hole] = (255, 0, 0); lowest = np.nonzero((m[..., 0] > 90).any(1))[0].max(); e = [p for p in e if p[1] < min(lowest, 172 if wear not in LONG else 240)]
                paint(t, [(x - 1.6, y) for x, y in e[1:]], None, INK, 1.5, False)
                if n == "sit":
                    if wear not in LONG: rag = (yy > 160) & (xx < 70); t[rag] = 0; m[rag] = 0
                    hem = [(35, 128), (34, 170), (46, 178), (68, 176), (90, 165), (94, 158), (84, 146), (62, 138)]; u, v = np.zeros_like(t), np.zeros((*t.shape[:2], 4), np.float32); paint(u, hem, base * .9, INK, 1.5); paint(v, hem, (255, 0, 0), (0, 0, 0), 1.5); q = np.dstack([m, t[..., 3]]).astype(np.float32); put(u, t, 0, 0); put(v, q, 0, 0); t, m = u, v[..., :3]
                l_, _ = nd.label(t[..., 3] > 30); z_ = np.bincount(l_.ravel()); z_[0] = 0; t[~(z_ > 60)[l_]] = 0; lay("T_" + n, ~far)
            else: lay("T_" + n, ~near)
        save(S, "u_" + name); Image.fromarray(M.clip(0, 255).astype(np.uint8)).save(OUT / f"v_{name}.png", optimize=True); ref[name] = white if name == "tee" else cur
    P = json.loads((OUT / "index.json").read_text())["people"]["skin"]
    return dict(poses={n: {k: I[n][k] for k in ("w", "hx", "hy", "fx", "fy")} for n in POSE + ["read"]}, slots=slots, uy=UY, uh=UH, ref=ref, skin={n: P["shirttie"] if n in ("tee", "gilet") else P[w] for n, w in TOPS.items()}, low=low)


if __name__ == "__main__":
    f = OUT / "index.json"; info = json.loads(f.read_text()); info["face"] = heads(); info["wear"] = props(); info["body"] = body(); info["gear"] = sorted(["round_f", "square_f", "headset_f", "headset_b", "cap_f", "cap_b", "beanie_f", "beanie_b"] + list(info["wear"]))
    f.write_text(json.dumps(info), encoding="utf-8")
