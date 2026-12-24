"""Cắt ảnh gốc Codex (lưới 2x2, nguon-anh-goc/) thành sprites.png + sprites.js. Chạy: python cat-sprite.py
Canh các khung theo phần thân trên để nhân vật không giật ngang khi bước."""
import json, os
import numpy as np
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(D, 'nguon-anh-goc'); N = 128  # điểm ảnh thật mỗi ô
WALK = ['tuong-do', 'tot-den', 'tuong-den']; RIDE = ['ma-do', 'xe-do', 'ma-den', 'xe-den']; BALL = ['dan-phao']
def shrink(im, n):
    a = np.asarray(im.convert('RGBA')).astype(float) / 255; a[..., :3] *= a[..., 3:]
    b = np.stack([np.asarray(Image.fromarray(a[..., i].astype('float32')).resize((n, n), Image.BOX)) for i in range(4)], -1)
    al = b[..., 3:]; b[..., :3] = np.where(al > .01, b[..., :3] / np.maximum(al, .01), 0); b[..., 3] = al[..., 0] >= .5
    return (b * 255).round().clip(0, 255).astype('uint8')
def bbox(f):
    ys, xs = np.nonzero(f[..., 3]); return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
def shift(f, dx, dy):
    o = np.zeros_like(f); h, w = f.shape[:2]
    o[max(0, dy):h + min(0, dy), max(0, dx):w + min(0, dx)] = f[max(0, -dy):h + min(0, -dy), max(0, -dx):w + min(0, -dx)]; return o
rows, meta, y = [], {}, 0
for name in WALK + RIDE + BALL:
    s = shrink(Image.open(f'{SRC}/{name}.png'), N * 2)
    fr = [np.pad(s[r * N:r * N + N, c * N:c * N + N], ((24, 24), (24, 24), (0, 0))) for r in (0, 1) for c in (0, 1)]
    x0, y0, x1, y1 = bbox(fr[0]); top = slice(y0, y0 + int((y1 - y0) * .5)); ref = fr[0][top].astype(int); out = [fr[0]]
    for f in fr[1:]:
        if name in BALL: b = bbox(f); out.append(shift(f, (x0 + x1 - b[0] - b[2]) // 2, (y0 + y1 - b[1] - b[3]) // 2)); continue
        dys = [y1 - bbox(f)[3]] if name in WALK else range(-16, 17)
        _, dx, dy = min((np.abs(shift(f, dx, dy)[top].astype(int) - ref).sum(), dx, dy) for dx in range(-20, 21) for dy in dys)
        out.append(shift(f, dx, dy))
    bs = np.array([bbox(f) for f in out]); l, t = bs[:, :2].min(0) - 1; r, b = bs[:, 2:].max(0) + 1
    out = [f[t:b, l:r] for f in out]; rows.append(np.concatenate(out, 1))
    ys, xs = np.nonzero(out[0][..., 3]); meta[name] = dict(x=0, y=y, w=int(r - l), h=int(b - t), ax=round(float(np.median(xs)), 1), n=4); y += int(b - t)
I = 48
for name, k in (('bieu-tuong', 3), ('bieu-tuong-2', 2)):  # lưới biểu tượng k x k, trải thành một hàng
    s = shrink(Image.open(f'{SRC}/{name}.png'), I * k); rows.append(s.reshape(k, I, I * k, 4).transpose(1, 0, 2, 3).reshape(I, I * k * k, 4)); meta[name] = dict(x=0, y=y, w=I, h=I, ax=I / 2, n=k * k); y += I
W = max(r.shape[1] for r in rows); sheet = np.concatenate([np.pad(r, ((0, 0), (0, W - r.shape[1]), (0, 0))) for r in rows])
Image.fromarray(sheet).save(f'{D}/sprites.png', optimize=True)
open(f'{D}/sprites.js', 'w', encoding='utf8').write('// Sinh tự động bởi cat-sprite.py\nwindow.SPRITES = ' + json.dumps(meta) + ';\n')
print(sheet.shape, os.path.getsize(f'{D}/sprites.png'), meta)
