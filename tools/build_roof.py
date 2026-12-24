"""옥상 그림 만들기: 받은 옥상 그림에 태양광 지붕을 기둥 자리에 맞춰 얹고, 식물 끝이 잘리지 않게 조금 줄여 art/floor_4 로 만든다.
원본은 work/art/src/received (커밋하지 않음). 쓰기: python3 tools/build_roof.py [나갈 폴더, 기본 art]"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from build_house import key

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "work/art/src/received"
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "art"
K, DX, DY = .97, 30, 36          # plan.js 의 옥상 좌표와 같은 값
CUT = (40, 40, 1980, 1320)
FEET = [(410, 868), (1098, 1246), (1600, 963)]          # 태양광 그림의 기둥 발(왼쪽, 앞, 오른쪽)
POST = [(285, 806), (516, 942), (694, 795)]             # 옥상 그림의 받침 자리


def affine(a, b):
    """a 의 세 점을 b 의 세 점으로 보내는 변환 (2x3)"""
    m = np.array([[x, y, 1] for x, y in a], float)
    return np.linalg.solve(m, np.array(b, float)).T


def place(im, m, size):
    q = np.linalg.inv(np.vstack([m, [0, 0, 1]]))[:2]
    # 줄일 때 선이 끊기지 않게 네 배로 그린 뒤 줄임
    big = im.convert("RGBa").transform((size[0] * 3, size[1] * 3), Image.AFFINE, (q @ np.diag([1 / 3, 1 / 3, 1])).ravel(), Image.BICUBIC)
    return big.resize(size, Image.BOX).convert("RGBA")


def build(scale=1):
    fit = np.array([[K, 0, DX - CUT[0]], [0, K, DY - CUT[1]]]) * scale
    size = ((CUT[2] - CUT[0]) * scale, (CUT[3] - CUT[1]) * scale)
    # 분홍 배경이 비친 사우나 유리는 유리색으로 되돌림
    roof = np.array(key(Image.open(SRC / "roof.webp")))
    src = np.array(Image.open(SRC / "roof.webp").convert("RGB")).astype(int)
    yy, xx = np.mgrid[:roof.shape[0], :roof.shape[1]]
    pane = (xx > 540) & (xx < 652) & (yy > 215) & (yy < 330) & (src[..., 1] > 60) & (src[..., 0] - src[..., 1] > 20) & (src[..., 2] > 180)
    roof[pane] = [214, 232, 232, 150]
    out = place(Image.fromarray(roof), fit, size)
    solar = key(Image.open(SRC / "solar.webp"))
    m = affine(FEET, POST)
    out.alpha_composite(place(solar, (np.vstack([fit, [0, 0, 1]]) @ np.vstack([m, [0, 0, 1]]))[:2], size))
    return out


if __name__ == "__main__":
    for s, name in ((1, "floor_4.webp"), (2, "floor_4@2x.webp")):
        build(s).save(OUT / name, quality=88 if s == 1 else 82, method=6)
        print(name, (OUT / name).stat().st_size // 1024, "KB")
