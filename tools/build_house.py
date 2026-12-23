"""사옥 층 그림 만들기: 분홍 배경을 지우고 침실 가구를 걷어 낸 뒤 art/ 에 넣을 webp 를 만든다.
원본은 work/art/src/house (커밋하지 않음). 쓰기: python3 tools/build_house.py [나갈 폴더, 기본 work/art/out]"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "work/art/src/house"
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "work/art/out"
INK = (74, 32, 32)
S = 3   # 덧칠은 세 배로 그린 뒤 줄여 선을 부드럽게


class Patch:
    """그림 위에 면과 선을 덧그림"""

    def __init__(self, im):
        self.im, self.lay = im, Image.new("RGBA", (im.width * S, im.height * S))
        self.d = ImageDraw.Draw(self.lay)

    def flat(self, pts, c, c2=None):
        """한 색 또는 위에서 아래로 번지는 두 색"""
        p = [(x * S, y * S) for x, y in pts]
        if not c2:
            self.d.polygon(p, fill=(*c, 255))
            return
        m = Image.new("L", self.lay.size)
        ImageDraw.Draw(m).polygon(p, fill=255)
        y0, y1 = min(q[1] for q in p), max(q[1] for q in p)
        g = Image.new("RGBA", (1, self.lay.height))
        for y in range(int(y0), int(y1) + 1):
            t = (y - y0) / max(1, y1 - y0)
            g.putpixel((0, y), (*[round(a + (b - a) * t) for a, b in zip(c, c2)], 255))
        self.lay.paste(g.resize(self.lay.size), (0, 0), m)
        self.d = ImageDraw.Draw(self.lay)

    def shade(self, pts, a=40, soft=4, clip=None):
        m = Image.new("L", self.im.size)
        ImageDraw.Draw(m).polygon([tuple(p) for p in pts], fill=a)
        m = m.filter(ImageFilter.GaussianBlur(soft))
        if clip:
            k = Image.new("L", self.im.size)
            ImageDraw.Draw(k).polygon([tuple(p) for p in clip], fill=255)
            m = Image.fromarray(np.minimum(np.array(m), np.array(k)))
        big = Image.new("RGBA", self.lay.size, (120, 90, 95, 0))
        big.putalpha(m.resize(self.lay.size))
        self.lay.alpha_composite(big)
        self.d = ImageDraw.Draw(self.lay)

    def line(self, *pts, w=2.6, c=INK):
        self.d.line([(x * S, y * S) for x, y in pts], fill=(*c, 255), width=round(w * S), joint="curve")
        for x, y in (pts[0], pts[-1]):
            r = w * S / 2
            self.d.ellipse((x * S - r, y * S - r, x * S + r, y * S + r), fill=(*c, 255))

    def done(self):
        out = self.im.convert("RGBA")
        out.alpha_composite(self.lay.convert("RGBa").resize(self.im.size, Image.BOX).convert("RGBA"))
        return out.convert("RGB")


def glass(p, c, panes):
    """유리문 안쪽을 다시 칠하고 비스듬한 빛줄기를 넣음"""
    for a, b, d, e in panes:
        p.flat([a, b, d, e], c)
        at = lambda s, t: tuple((a[i] * (1 - s) + b[i] * s) * (1 - t) + (e[i] * (1 - s) + d[i] * s) * t for i in (0, 1))
        p.flat([at(.62, .02), at(.78, .02), at(.36, .98), at(.2, .98)], tuple(min(255, v + 14) for v in c))


def big_room(im, wall, side, floor, pane, keep_tv=False):
    """안방 자리: 침대·선반·탁자를 걷어 냄. keep_tv 이면 칸막이 오른쪽과 왼쪽 벽 화면은 남김"""
    p = Patch(im)
    corner, base, left = (446, 412), (462, 508), (290, 727)
    top = lambda x: 412 + (x - 446) * .6195
    low = lambda x: 508 + (x - 462) * .6305
    if keep_tv:     # 2층: 칸막이(555,655)-(683,556) 앞은 그대로
        p.flat([(496, top(496) + 2), (684, top(684) + 2), (617, 606), (496, low(496))], wall)
        area = [base, (617, 606), (550, 657), (562, 720), (573, 759), (590, 768), (640, 800), (640, 836), (600, 821), (308, 732), left]
        p.flat(area, floor)
    else:           # 3층: 방 전체
        p.flat([corner, base, left, (217, 701)], side)
        p.flat([corner, (752, top(752)), (752, low(752)), base], wall)
        area = [base, (752, low(752)), (762, 790), (690, 850), (601, 821), (308, 732), left]
        p.flat(area, floor)
        p.shade([corner, (478, 432), (505, 535), base], 34, 5, [corner, (752, top(752)), (752, low(752)), base])
        p.line(corner, base)
        p.line(corner, (217, 701))
        p.line(corner, (756, top(756)))
    if keep_tv:
        p.flat([(300, 640), (355, 640), left, (262, 717), (272, 690)], side)
        p.flat([(305, 710), (420, 650), (430, 760), (308, 732)], floor)
        p.flat([(300, 655), (351, 643), (292, 726), (285, 722)], side)
    p.shade([base, (492, 527), (350, 712), (318, 735), left], 52, 4, area)
    p.line(base, left)
    p.line((217, 701), (304, 729), w=2.8)
    p.flat([(306, 732), (600, 821), (598, 829), (307, 741)], (206, 206, 204) if keep_tv else (232, 226, 216))
    p.line((308, 733), (600, 822), w=2.8)
    p.line((306, 739), (598, 828), w=2.2)
    p.line(base, ((617, 606) if keep_tv else (756, low(756))))
    im = p.done()
    p = Patch(im)
    glass(p, pane, [((315, 743), (395, 769), (411, 852), (335, 831)), ((407, 774), (489, 801), (504, 882), (423, 857))])
    return p.done()


def third(im):
    cream, side, floor = (246, 234, 212), (212, 196, 178), (250, 242, 230)
    im = big_room(im, cream, side, floor, (215, 229, 223))
    p = Patch(im)
    p.flat([(655, 527), (700, 552), (700, 562), (655, 537)], (249, 238, 218))   # 벽 위에 걸친 선반 끝
    p.line((640, 532), (712, 577))
    p.line((640, 517), (712, 558))
    # 작은 침실 → 리스크관리부
    a = [(800, 265), (707, 326), (801, 378), (906, 304), (832, 279)]
    p.flat([(798, 172), (800, 265), (707, 326), (630, 283)], side)
    p.flat(a, floor)
    p.shade([(800, 265), (707, 326), (740, 344), (828, 280)], 45, 4, a)
    p.line((800, 265), (707, 326))
    p.line((800, 265), (832, 279))
    p.line((798, 172), (800, 265))
    p.line((630, 283), (801, 378.5), w=2.8)
    p.line((801, 378.5), (906, 305), w=2.8)
    p.line((798, 172), (630, 283))
    # 거실 → 대표실: 낮은 탁자와 앞쪽 화면을 걷고 책상 자리를 비움
    a = [(1141, 450), (1143, 406), (1240, 392), (1287, 388), (1338, 408), (1405, 438), (1462, 466), (1466, 505), (1440, 560), (1360, 571)]
    p.flat(a, floor)
    p.line((1136, 448), (1362, 572))
    im = p.done()
    # 소파 앞면은 원본에서 되돌림
    keep = Image.new("L", im.size)
    d = ImageDraw.Draw(keep)
    d.polygon([(1278, 300), (1281, 374), (1291, 385), (1300, 382), (1312, 397), (1338, 407), (1345, 404), (1408, 441), (1419, 443), (1428, 448), (1462, 466), (1465, 505), (1480, 505), (1560, 540), (1660, 420), (1400, 280)], fill=255)
    src = Image.open(SRC / "f3.png").convert("RGB")
    im.paste(src, (0, 0), keep)
    return im


def second(im):
    side, floor = (216, 199, 175), (248, 245, 233)
    im = big_room(im, (246, 235, 212), side, floor, (214, 230, 230), True)
    p = Patch(im)
    # 칸막이 오른쪽: 책상·의자를 걷고 화분 아래쪽을 이어 그림
    a = [(576, 760), (690, 673), (735, 676), (812, 727), (800, 790), (766, 826), (735, 860), (640, 836), (596, 812)]
    p.flat([(566, 664), (640, 606), (668, 640), (690, 673), (576, 760)], side)
    p.flat(a, floor)
    p.shade([(576, 760), (690, 673), (720, 690), (612, 778)], 46, 4, a)
    p.line((576, 761), (690, 673))
    p.line((735, 681), (817, 732))
    p.flat([(680, 652), (722, 652), (720, 682), (714, 700), (704, 706), (692, 704), (684, 692)], (128, 114, 110))
    p.line((680, 652), (684, 692), (692, 704), (704, 706), (714, 700), (720, 682), (722, 652))
    p.line((566, 664), (576, 760))
    p.flat([(550, 657), (566, 665), (576, 761), (563, 753)], (245, 238, 220))
    p.flat([(550, 657), (683, 557), (692, 562), (566, 665)], (150, 148, 142))
    p.line((566, 665), (550, 657), (563, 753), (576, 761), (566, 665))
    p.line((550, 657), (683, 557))
    p.line((566, 665), (645, 603))
    # 서재 책상 위 모니터
    p.flat([(752, 283), (850, 334), (812, 362), (712, 312)], (248, 243, 232))
    p.line((750, 281), (853, 335))
    return p.done()


def first(im):
    p = Patch(im)
    tile = (203, 139, 112)
    a = [(940, 257), (890, 290), (910, 300), (913, 360), (949, 326), (965, 318), (966, 299), (1010, 297), (1009, 283)]
    p.flat([(940, 184), (940, 257), (890, 290), (831, 256)], (205, 196, 186))
    p.flat([(941, 184), (1012, 218), (1012, 284), (1009, 283), (941, 257)], (245, 238, 222))
    p.flat(a, tile)
    m = Image.new("L", (im.width * S, im.height * S))
    ImageDraw.Draw(m).polygon([(x * S, y * S) for x, y in a], fill=255)
    g = Image.new("RGBA", m.size)
    d = ImageDraw.Draw(g)
    for k in range(-12, 14):
        x, y = 940 + k * 22, 257 + k * 12.3
        d.line([((x + 200) * S, (y - 132) * S), ((x - 200) * S, (y + 132) * S)], fill=(142, 78, 60, 255), width=4)
        x, y = 940 - k * 20, 257 + k * 13.2
        d.line([((x - 200) * S, (y - 112) * S), ((x + 200) * S, (y + 112) * S)], fill=(142, 78, 60, 255), width=4)
    p.lay.paste(g, (0, 0), Image.fromarray(np.minimum(np.array(m), np.array(g)[..., 3])))
    p.d = ImageDraw.Draw(p.lay)
    p.shade([(940, 257), (890, 290), (905, 300), (965, 268)], 60, 3, a)
    p.line((940, 257), (890, 290))
    p.line((940, 257), (1010, 284))
    p.line((940, 184), (940, 257))
    p.line((831, 256), (910, 301))
    im2 = p.done()
    # 화분과 앞쪽 벽은 원본에서 되돌림
    keep = Image.new("L", im.size)
    d = ImageDraw.Draw(keep)
    d.polygon([(1002, 262), (1012, 235), (1040, 232), (1080, 250), (1080, 300), (1012, 310), (1011, 268)], fill=255)
    im2.paste(im, (0, 0), keep)
    return im2


def key(im, mark=1080):
    """분홍 배경을 투명으로. 가장자리는 섞인 분홍을 덜어 냄"""
    a = np.array(im.convert("RGB")).astype(np.float32)
    m = np.clip(np.minimum(a[..., 0], a[..., 2]) - a[..., 1], 0, 255)
    bg = Image.fromarray(((m > 150) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))
    near = (np.array(bg) > 0) | (m > 48)
    alpha = np.where(near, np.clip(1 - (m - 14) / 150, 0, 1), 1)
    k = np.clip(alpha, .02, 1)[..., None]
    c = np.where(near[..., None], (a - (1 - k) * np.array([255, 0, 255])) / k, a)
    # 반투명한 가장자리는 선 색으로
    edge = near & (alpha < .98)
    c[edge] = c[edge] * .35 + np.array(INK) * .65
    out = np.dstack([np.clip(c, 0, 255), alpha * 255]).astype(np.uint8)
    out[mark:, 1740:, 3] = 0    # 그림 도구가 남긴 표식 자리(배경)
    return Image.fromarray(out, "RGBA")


# 바깥 그림에서 밤에 켜질 수 있는 곳. 구멍 벽은 구멍만, 유리는 통째로
HOLES = [[(370, 452), (578, 545), (578, 630), (370, 540)], [(370, 632), (578, 728), (578, 812), (370, 718)],
         [(716, 628), (755, 655), (755, 748), (716, 712)], [(766, 668), (926, 642), (926, 724), (766, 752)],
         [(716, 812), (755, 838), (755, 935), (716, 900)], [(766, 858), (926, 832), (926, 912), (766, 942)],
         [(1171, 555), (1186, 555), (1186, 645), (1171, 632)], [(1171, 742), (1186, 742), (1186, 830), (1171, 818)]]
OPEN = [[(1200, 572), (1478, 572), (1478, 628), (1452, 632), (1200, 640)], [(1200, 758), (1478, 758), (1478, 814), (1452, 818), (1200, 825)],
        [(543, 890), (708, 970), (708, 1040), (620, 1000), (543, 950)], [(1228, 937), (1390, 937), (1390, 1022), (1228, 1022)], [(1490, 937), (1585, 937), (1585, 985), (1490, 1000)]]


def lit(im):
    a = np.array(im).astype(np.float32)
    lum = a[..., :3] @ np.array([.3, .59, .11])
    out = np.zeros_like(a)

    def mask(ps):
        m = Image.new("L", im.size)
        for p in ps:
            ImageDraw.Draw(m).polygon(p, fill=255)
        return np.array(m) > 0
    h = mask(HOLES) & (lum < 170)
    out[h] = [255, 208, 126, 255]
    o = mask(OPEN)
    out[o, :3] = np.clip(a[o, :3] * [1.35, 1.12, .78] + [46, 30, 6], 0, 255)
    out[o, 3] = 255
    r = (a[..., 0] - a[..., 2] > 70) & (a[..., 0] - a[..., 1] > 70)      # 붉은 이름 글자
    s = np.zeros_like(r)
    s[985:1035, 785:912] = r[985:1035, 785:912]
    out[s] = [255, 120, 96, 255]
    return Image.fromarray(out.astype(np.uint8), "RGBA")


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    load = lambda n: Image.open(SRC / f"{n}.png").convert("RGB")
    for name, im in {"floor_3": third(load("f3")), "floor_2": second(load("f2")), "floor_1": first(load("f1")), "floor_4": load("roof")}.items():
        # 네 장 모두 같은 자리(40,40)에서 1940x1280 으로 자름
        key(im).crop((40, 40, 1980, 1320)).save(OUT / f"{name}.webp", quality=88, method=6)
    out = key(load("out"), 1165)
    box = (250, 110, 1800, 1300)
    out.crop(box).save(OUT / "house.webp", quality=88, method=6)
    lit(out).crop(box).save(OUT / "house_lit.webp", quality=86, method=6)
    for f in sorted(OUT.glob("floor_*.webp")) + [OUT / "house.webp", OUT / "house_lit.webp"]:
        print(f.name, Image.open(f).size, f.stat().st_size // 1024, "KB")
