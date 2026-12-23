"""직원 그림 만들기 — 제미나이로 만든 원본(work/art/src/*.png, 자홍 배경)을 화면용 그림(work/art/out/*.webp)으로 바꿈

  python3 tools/build_art.py        (Pillow, numpy, scipy 필요. 개발할 때만 씀)

원본 이름: hair(머리 6종 앞·뒤) prop(소품) 그리고 옷 이름마다 동작 8칸 한 장.
사옥(층과 바깥)은 tools/build_house.py 가 만든다.
옷 그림은 모두 같은 자리에 그려져 있어, 여러 벌에서 겹치는 살색으로 머리와 손 자리를 찾는다.
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / "work/art/src", ROOT / "work/art/out"
# 옷마다 색을 바꿀 겉옷과, 겉옷이 아닌 것(바지·신발·속옷·넥타이)의 대표색
WEAR = {
    "shirt": ("eeeee9", ["5f7050", "c08850"]), "blazer": ("e2694c", ["5d7486", "4a3a3c", "fbfbfb"]),
    "shirttie": ("f3f3ee", ["d9594c", "5d7486", "7b4f3a"]), "hoodie": ("ef7f66", ["5b7a92", "fbfbfb"]),
    "vest": ("c69b30", ["b4d3e6", "596b48", "b98044"]), "cardigan": ("dd664b", ["5b6d7f", "fbfbfb"]),
    "workjacket": ("55595a", ["d0643f", "44566a", "37403f"]), "trench": ("d2623a", ["474c52", "363e3e"]),
    "denim": ("6d8ca4", ["cdbd9c", "fbfbfb"]), "coat": ("ded1b8", ["46505a", "6a7a8b", "5a4a42"]),
    "sweater": ("345068", ["53565a", "f4f8fb", "3e3a3a"]), "overshirt": ("86a88a", ["cfbd9e", "fbfbfb", "7d5846"]),
}
CELLS = ["stand", "walk", None, "sit", "back", "type", "read", "talk"]   # 셋째 칸은 둘째 칸과 같은 그림
K = 0.5   # 사람 그림 축소 비율


def key(im):
    """자홍 배경을 투명하게. 둘레에 번진 분홍빛은 지우고 유리처럼 비치는 곳은 반투명으로 남김"""
    a = np.asarray(im.convert("RGB")).astype(np.float32)
    k = np.clip((np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) / 255, 0, 1)
    k[k < .06] = 0
    lab, _ = nd.label(k > .45)
    sizes = np.bincount(lab.ravel())
    bg = (sizes > 400)[lab] & (lab > 0)
    near = nd.binary_dilation(bg, iterations=3)
    k = np.where(bg, 1, np.where(near, k, np.where(k > .2, k, 0)))
    rgb = (a - k[..., None] * np.array([255, 0, 255])) / np.maximum(1 - k[..., None], .02)
    out = np.dstack([np.clip(rgb, 0, 255), (1 - k) * 255])
    out[k >= .98] = 0
    h, w = k.shape
    out[int(h * .88):, int(w * .925):] = 0   # 오른쪽 아래 제미나이 별표
    return out


def lab(rgb):
    c = np.asarray(rgb, np.float32) / 255
    c = np.where(c > .04045, ((c + .055) / 1.055) ** 2.4, c / 12.92)
    xyz = c @ np.array([[.4124, .3576, .1805], [.2126, .7152, .0722], [.0193, .1192, .9505]]).T / np.array([.9505, 1, 1.089])
    f = np.where(xyz > .008856, np.cbrt(np.maximum(xyz, 1e-9)), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


hexc = lambda s: [int(s[i:i + 2], 16) for i in (0, 2, 4)]


def small(a, k):
    """투명도를 곱해 줄여 가장자리에 색이 번지지 않게"""
    p = a.copy(); p[..., :3] *= p[..., 3:] / 255
    im = Image.merge("RGBA", [Image.fromarray(np.clip(p[..., i], 0, 255).astype(np.uint8)) for i in range(4)])
    p = np.asarray(im.resize((round(a.shape[1] * k), round(a.shape[0] * k)), Image.LANCZOS)).astype(np.float32)
    p[..., :3] = np.where(p[..., 3:] > 0, p[..., :3] * 255 / np.maximum(p[..., 3:], 1), 0)
    return np.clip(p, 0, 255)


def save(a, name, q=90):
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA").save(OUT / f"{name}.webp", quality=q, method=6, alpha_quality=95)


def skinish(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    return (a[..., 3] > 200) & (r > 195) & (g > 150) & (b > 120) & (r - g > 9) & (r - g < 62) & (r - b > 14) & (r - b < 105)


def people():
    src = {n: key(Image.open(SRC / f"{n}.png")) for n in WEAR}
    h, w = next(iter(src.values())).shape[:2]
    cw, ch = w // 4, h // 2
    vote = sum(skinish(a).astype(int) for a in src.values())
    seed = nd.binary_opening(vote >= 10, iterations=2)
    info, boxes = {}, {}
    for i, name in enumerate(CELLS):
        if not name:
            continue
        x0, y0 = (i % 4) * cw, (i // 4) * ch
        cell = np.s_[y0:y0 + ch, x0:x0 + cw]
        # 머리: 살색이 겹치는 덩어리 가운데 맨 위
        l, n = nd.label(seed[cell])
        ob = nd.find_objects(l)
        top = min((o[0].start, j + 1) for j, o in enumerate(ob) if (l[o] == j + 1).sum() > 1500)[1]
        skull = l == top
        ys, xs = np.nonzero(skull)
        back = name in ("back", "type")
        # 정수리부터 턱까지. 머리 높이는 모든 칸에서 같음
        ty, chin = ys.min() - 4, ys.min() + 112
        # 얼굴 아래 목은 남기고 머리만 지울 틀
        head = nd.binary_fill_holes(nd.binary_dilation(skull, iterations=5))
        yy, xx = np.mgrid[0:ch, 0:cw]
        cx = (xs[ys < ty + 70].min() + xs[ys < ty + 70].max()) / 2
        boxes[name] = dict(cell=cell, head=head, ty=ty, chin=chin, cx=cx, yy=yy, xx=xx, back=back)
    W, pad = 0, 40
    paper = src["sweater"][boxes["read"]["cell"]]; paper = nd.binary_dilation(nd.binary_opening((paper[..., :3].min(-1) > 236) & (paper[..., 3] > 200), iterations=4), iterations=5)
    crop = {}
    for name, b in boxes.items():   # 모든 옷이 들어가는 상자
        al = np.any([a[b["cell"]][..., 3] > 40 for a in src.values()], 0)
        ys, xs = np.nonzero(al)
        crop[name] = (max(0, xs.min() - pad), max(0, ys.min() - 30), min(cw, xs.max() + pad), min(ch, ys.max() + 8))
    x = 0
    H = max(round((c[3] - c[1]) * K) for c in crop.values())
    for name, c in crop.items():
        b = boxes[name]
        wd = round((c[2] - c[0]) * K)
        al = src["shirt"][b["cell"]][..., 3] > 40
        ys, xs = np.nonzero(al)
        foot = xs[ys > ys.max() - 90]
        info[name] = dict(x=x, w=wd, h=round((c[3] - c[1]) * K), hx=round((b["cx"] - c[0]) * K, 1), hy=round((b["ty"] - c[1]) * K, 1),
                          fx=round(((foot.min() + foot.max()) / 2 - c[0]) * K, 1), fy=round((ys.max() - 22 - c[1]) * K, 1))
        x += wd + 4
    W = x
    for wear, a in src.items():
        sheet, mask = np.zeros((H, W, 4), np.float32), np.zeros((H, W, 4), np.float32)
        refs = np.array([lab(hexc(c)) for c in [WEAR[wear][0], *WEAR[wear][1]]])
        for name, c in crop.items():
            b = boxes[name]; q = a[b["cell"]].copy()
            sk = skinish(q); l, _ = nd.label(sk)
            hit = np.unique(l[seed[b["cell"]]]); hit = hit[hit > 0]
            skin = np.isin(l, hit)
            if wear in ("coat", "vest", "overshirt"):   # 옷 색이 살색과 비슷하면 다른 옷들의 손 자리 근처만
                skin &= nd.binary_dilation(vote[b["cell"]] >= 7, iterations=8)
            # 머리 지우기: 이 옷의 살색 가운데 머리 덩어리 + 둘레 선. 턱 아래는 살색 선만
            up = (b["yy"] < b["chin"] - 16) & (np.abs(b["xx"] - b["cx"]) < 72) & (b["yy"] < b["ty"] + 128)
            q[up] = 0
            d = lab(q[..., :3]); w8 = np.array([.35, 1, 1])
            dist = np.stack([(((d - r) * w8) ** 2).sum(-1) for r in refs], -1)
            line = (d[..., 0] < 27) & (refs[0][0] > 40) | ((q[..., 0] - q[..., 1] > 38) & (q[..., 2] < 75) & (q[..., 0] < 135))
            top = (dist.argmin(-1) == 0) & ~skin & ~line & (q[..., 3] > 60) & (dist.min(-1) < 900)
            if name == "read":
                top &= ~paper
            core = nd.binary_opening(top, iterations=2); top &= nd.binary_dilation(core, iterations=3)
            lt, n = nd.label(top); size = np.bincount(lt.ravel()); high = np.array([ch] + [o[0].start for o in nd.find_objects(lt)])
            top = ((size > 300) & (high < b["ty"] + 400) & (np.arange(n + 1) > 0))[lt]
            m = np.zeros_like(q); m[..., 0] = top * 255.; m[..., 1] = (skin & ~up) * 255.; m[..., 3] = 255
            s = small(q[c[1]:c[3], c[0]:c[2]], K); mm = np.asarray(Image.fromarray(m[c[1]:c[3], c[0]:c[2]].astype(np.uint8)).resize((s.shape[1], s.shape[0]), Image.BILINEAR))
            x = info[name]["x"]
            sheet[:s.shape[0], x:x + s.shape[1]] = s; mask[:s.shape[0], x:x + s.shape[1]] = mm
        save(sheet, "w_" + wear)
        Image.fromarray(mask[..., :3].astype(np.uint8)).save(OUT / f"m_{wear}.png", optimize=True)
    skin = {}
    for wear, a in src.items():
        b = boxes["stand"]; q = a[b["cell"]]
        skin[wear] = [int(v) for v in np.median(q[b["head"] & skinish(q)][:, :3], 0)]
    return dict(k=K, poses=info, skin=skin, ref={w: hexc(c[0]) for w, c in WEAR.items()})


# 원본 첫 칸에서 귀 아래부터 턱을 지나 볼까지의 선. 칸마다 머리가 조금씩 왼쪽으로 밀려 있음
JAW = [(-60, 440), (188, 462), (212, 508), (252, 534), (298, 549), (328, 549), (350, 530), (371, 494), (384, 440), (520, 440), (520, -60), (-60, -60)]
SHIFT = [0, -17, -31, -43, -54, -68]
CHIN = [(299, 362), (284, 342), (268, 326), (90, 124), (82, 131), (74, 124)]   # 뒷모습에서 턱이 보이는 가로 범위


def jaw(c, i):
    """목과 어깨를 지움. 앞모습은 턱선을 따라, 뒷모습은 목덜미에서 자르고 옆으로 보이는 턱은 남김"""
    z = 1.0435; h, w = c.shape[:2]; im = Image.new("L", (w, h)); d = ImageDraw.Draw(im); base = 0 if i < 6 else h / z
    if i < 6:
        d.polygon([((x + SHIFT[i]) * z, y * z) for x, y in JAW], fill=255)
    else:
        a, b = CHIN[i - 6]; d.rectangle((0, 0, w, (1109 - base) * z), fill=255); d.rectangle((a * z, 0, b * z, (1134 - base) * z), fill=255)
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    hair = (c[..., 3] > 60) & (r > 78) & (r < 205) & (r - b > 38) & (g > 48) & (g < 160); hair = nd.binary_opening(hair, iterations=3)
    l, _ = nd.label(hair); hair &= (np.bincount(l.ravel()) > 900)[l]
    c[..., 3] *= np.maximum(np.asarray(im) / 255., nd.binary_dilation(hair, iterations=6)); c[c[..., 3] == 0] = 0
    return c


def heads():
    """머리 6종 앞·뒤. 목과 어깨는 몸 그림 뒤에 숨고, 긴 머리는 따로 떼어 몸 앞에 다시 얹음"""
    a = key(Image.open(SRC / "hair.png")); h, w = a.shape[:2]
    cw, ch = w // 6, h // 2; k = .345 * K * 1.0; out = []
    for i in range(12):
        c = a[(i // 6) * ch:(i // 6 + 1) * ch, (i % 6) * cw:(i % 6 + 1) * cw].copy()
        l, n = nd.label(c[..., 3] > 60); big = np.bincount(l.ravel())[1:].argmax() + 1
        c[nd.binary_dilation(l == big, iterations=2) == 0] = 0
        out.append(jaw(c, i))
    cells = []; pos = []
    for i, c in enumerate(out):
        if 6 <= i < 9:
            c = c[:, ::-1]
        c = small(c, k * 2); r, g, b = c[..., 0], c[..., 1], c[..., 2]
        hair = (c[..., 3] > 60) & (r > 78) & (r < 205) & (r - b > 38) & (g > 48) & (g < 160)
        hair = nd.binary_opening(hair) | hair & nd.binary_dilation(nd.binary_opening(hair, iterations=2), iterations=2)
        hair |= nd.binary_dilation(hair, iterations=2) & (r < 150) & (g < 90) & (c[..., 3] > 60)   # 머리칼 안의 선도 머리색을 따라감
        skin = skinish(c); al = c[..., 3] > 60; ys, xs = np.nonzero(al)
        top = ys.min()
        face = xs[(ys > top + 40) & (ys < top + 90)]
        cells.append((c, hair, skin)); pos.append([round((face.min() + face.max()) / 2, 1), int(top)])
    hh, ww = cells[0][0].shape[:2]
    sheet, mask = np.zeros((hh * 2, ww * 6, 4), np.float32), np.zeros((hh * 2, ww * 6, 3), np.uint8)
    for i, (c, hair, skin) in enumerate(cells):
        at = np.s_[(i // 6) * hh:(i // 6 + 1) * hh, (i % 6) * ww:(i % 6 + 1) * ww]
        sheet[at] = c; mask[at][..., 2] = hair * 255; mask[at][..., 1] = skin * 255
    save(sheet, "hair"); Image.fromarray(mask).save(OUT / "m_hair.png", optimize=True)
    return dict(w=ww, h=hh, pos=pos, ref=[139, 90, 68], skin=[238, 210, 197])


def props():
    a = key(Image.open(SRC / "prop.png")); h, w = a.shape[:2]; cw, ch = w // 6, h // 2; res = {}
    for i, n in enumerate(["round", "square", "headset", "cap", "beanie", "badge"]):
        for j, side in enumerate(["f", "b"]):
            c = a[j * ch:(j + 1) * ch, i * cw:(i + 1) * cw]; ys, xs = np.nonzero(c[..., 3] > 60)
            c = small(c[ys.min():ys.max() + 1, xs.min():xs.max() + 1], .36); save(c, f"p_{n}_{side}"); res[f"{n}_{side}"] = [c.shape[1], c.shape[0]]
    return res


if __name__ == "__main__":
    from concurrent.futures import ProcessPoolExecutor
    OUT.mkdir(exist_ok=True); steps = dict(people=people, heads=heads, props=props)
    f = OUT / "index.json"; info = json.loads(f.read_text()) if f.exists() else {}
    with ProcessPoolExecutor(3) as pool:
        for n, job in {n: pool.submit(steps[n]) for n in sys.argv[1:] or steps}.items():
            info[n] = job.result(); print(n)
    f.write_text(json.dumps(info), encoding="utf-8")
