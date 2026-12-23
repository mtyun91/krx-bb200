"""바닥과 건물 그림의 두 배 판(@2x)을 만든다. 크게 보거나 고해상도 화면일 때 app/art.js 의 fine() 이 쓴다.
준비: pip install ncnn numpy pillow scipy, Real-ESRGAN ncnn 배포판의 models 폴더(커밋하지 않음)
쓰기: python3 tools/sharpen_art.py models폴더 [그림 이름 ...]   한 장에 3분쯤 걸림"""
import sys
from pathlib import Path
import ncnn
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter

ART = Path(__file__).resolve().parent.parent / "art"
TILE, PAD, UP = 200, 12, 4
INK = (84, 34, 34)


def enlarge(net, rgb):
    """그림을 조각으로 나눠 네 배로"""
    h, w = rgb.shape[:2]
    src = np.pad(rgb.astype(np.float32) / 255, ((PAD, PAD), (PAD, PAD), (0, 0)), "reflect")
    out = np.zeros((h * UP, w * UP, 3), np.float32)
    for y in range(0, h, TILE):
        for x in range(0, w, TILE):
            th, tw, q = min(TILE, h - y), min(TILE, w - x), PAD * UP
            ex = net.create_extractor()
            ex.input("data", ncnn.Mat(src[y:y + th + 2 * PAD, x:x + tw + 2 * PAD].transpose(2, 0, 1).copy()).clone())
            r = np.array(ex.extract("output")[1]).transpose(1, 2, 0)
            out[y * UP:(y + th) * UP, x * UP:(x + tw) * UP] = r[q:q + th * UP, q:q + tw * UP]
    return Image.fromarray((out.clip(0, 1) * 255 + .5).astype("uint8"))


def main(models, names):
    net = ncnn.Net()
    net.load_param(f"{models}/realesrgan-x4plus-anime.param")
    net.load_model(f"{models}/realesrgan-x4plus-anime.bin")
    for name in names:
        im = Image.open(ART / f"{name}.webp").convert("RGBA")
        a, size = np.asarray(im), (im.width * 2, im.height * 2)
        # 투명한 곳은 가까운 색으로 채워 가장자리에 다른 색이 번지지 않게
        near = distance_transform_edt(a[..., 3] < 200, return_distances=False, return_indices=True)
        rgb = a[..., :3][near[0], near[1]]
        out = np.asarray(enlarge(net, rgb).resize(size, Image.LANCZOS), np.float32).copy()
        old = np.asarray(Image.fromarray(rgb).resize(size, Image.BICUBIC), np.float32)
        for c in range(3):  # 색은 원래 그림에 맞춤
            out[..., c] += gaussian_filter(old[..., c] - out[..., c], 14)
        alpha = np.asarray(im.getchannel("A").resize(size, Image.LANCZOS), np.float32)
        alpha = np.clip((gaussian_filter(alpha, 2) - 127.5) * 3.2 + 127.5, 0, 255)  # 계단 같은 가장자리를 매끈하게
        edt, inside = distance_transform_edt, alpha > 127
        depth = edt(inside)
        # 잎끝에 남은 분홍 배경빛을 뺌
        spill = np.where(depth < 26, np.clip(np.minimum(out[..., 0], out[..., 2]) - out[..., 1] - 6, 0, 255), 0)
        out[..., 0] -= spill
        out[..., 2] -= spill * 1.2
        # 벽처럼 넓은 면은 바깥 선이 끊기지 않게 이어 줌
        wide = depth > 16
        wide = edt(~wide) <= 17
        thin = edt(~(inside & ~wide)) if (inside & ~wide).any() else np.full(depth.shape, 99.)
        edge = np.clip((4.6 - gaussian_filter(depth, 1)) / 1.4, 0, 1) * np.clip((thin - 4) / 6, 0, 1)
        out = out * (1 - edge[..., None]) + np.array(INK) * edge[..., None]
        # 담 위로 나온 잎처럼 가는 것은 원래 그림을 그대로 키움
        raw = np.asarray(im.convert("RGBa").resize(size, Image.BICUBIC).convert("RGBA"), np.float32)
        keep = np.clip((16 - gaussian_filter(thin, 2)) / 8, 0, 1)
        keep = np.where(inside, keep, np.clip((22 - thin) / 6, 0, 1))
        out += (raw[..., :3] - out) * keep[..., None]
        alpha += (raw[..., 3] - alpha) * keep
        full = np.dstack([out.clip(0, 255), alpha]).round().astype("uint8")
        Image.fromarray(full).save(ART / f"{name}@2x.webp", quality=86, method=6)
        print(name, size)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2:] or ["floor_1", "floor_2", "floor_3", "floor_4", "house"])
