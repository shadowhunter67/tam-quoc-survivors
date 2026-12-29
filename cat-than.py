"""Cắt bốn thần thú (nguon-anh-goc/than-*.png, mỗi tệp lưới 2x2 là 4 khung) thành anh/than.png: mỗi con một hàng, 4 cột. Chạy: python cat-than.py
Yên luôn ở giữa ô theo bề ngang. Số đo cỡ và độ cao yên nằm ở THAN trong ky-duyen.js."""
import os
import numpy as np
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__)); W, H = 292, 166; Q = W / 808  # một ô: 808 x 459 điểm ảnh gốc
# Huyền Vũ: hàng điểm ảnh gốc trùng với đáy ô. Ba con vẽ lại 2026-12-29: (giữa yên x, y ở khung đầu, yên cách đỉnh ô bao nhiêu, tỉ lệ); ba khung sau tự dò theo vùng yên cho người cưỡi khỏi giật
DAY = {'huyenvu': 434, 'bachho': (388, 200, 200, 1), 'chutuoc': (430, 236, 180, .93), 'thanhlong': (385, 215, 215, 1)}
def lech(im, k, x, y):  # yên của khung k lệch bao nhiêu so với khung đầu (tính trong ô 768x512)
    a = np.asarray(Image.fromarray(im).convert('RGBa')).astype(int)[..., :3]; mau = a[y - 20:y + 90, x - 75:x + 75]; ox, oy = k % 2 * 768 + x, k // 2 * 512 + y
    return min((np.abs(a[oy + v - 20:oy + v + 90:2, ox + u - 75:ox + u + 75:2] - mau[::2, ::2]).sum(), u, v) for u in range(-60, 61, 2) for v in range(-90, 41, 2))[1:]
def mang(m):  # đánh số các mảng dính liền, làm trên lưới thu nhỏ 4 lần cho nhanh
    b = m.reshape(m.shape[0] // 4, 4, m.shape[1] // 4, 4).any((1, 3)); lab = np.zeros(b.shape, int); n = 0
    for y, x in zip(*np.nonzero(b)):
        if lab[y, x]: continue
        n += 1; lab[y, x] = n; st = [(y, x)]
        while st:
            q, p = st.pop()
            for u in range(max(0, q - 1), min(b.shape[0], q + 2)):
                for v in range(max(0, p - 1), min(b.shape[1], p + 2)):
                    if b[u, v] and not lab[u, v]: lab[u, v] = n; st.append((u, v))
    return lab.repeat(4, 0).repeat(4, 1) * m, n
hang = []
for ten, day in DAY.items():
    im = np.asarray(Image.open(f'{D}/nguon-anh-goc/than-{ten}.png').convert('RGBA')).copy(); im[im[..., 3] < 128] = 0; im[..., 3] = np.where(im[..., 3] > 0, 255, 0)
    lab, n = mang(im[..., 3] > 0); V = [np.nonzero(lab == i + 1) for i in range(n)]; co = [len(v[0]) for v in V]; tam = [(v[0].mean(), v[1].mean()) for v in V]; khung = []
    for k in range(4):  # mảng nào có tâm nằm trong ô nào thì thuộc ô đó, nên đuôi lấn sang ô bên cạnh không bị cụt; mảng quá nhỏ thì bỏ
        giu = [i + 1 for i in range(n) if co[i] >= 150 and int(tam[i][0] >= 512) * 2 + int(tam[i][1] >= 738) == k]
        f = np.where(np.isin(lab, giu)[..., None], im, 0); f = np.pad(f, ((500, 500), (500, 500), (0, 0))); x, y = 500 + k % 2 * 768 + 384 - 404, 500 + k // 2 * 512 + (0 if isinstance(day, tuple) else day) - 459
        if isinstance(day, tuple):
            sx, sy, dinh, tl = day; u, v = (0, 0) if k == 0 else lech(im, k, sx, sy); print(ten, k, u, v); w, h = round(808 / tl), round(459 / tl)
            x = 500 + k % 2 * 768 + sx + u - w // 2; y = 500 + k // 2 * 512 + sy + v - round(dinh / tl); t = f.copy(); t[max(0, y):y + h, max(0, x):x + w] = 0; print('  bị cắt', int((t[..., 3] > 0).sum())); f = np.asarray(Image.fromarray(f[y:y + h, x:x + w]).convert('RGBa').resize((808, 459), Image.LANCZOS).convert('RGBA')); y = x = 0
        f = f[y:y + 459, x:x + 808].astype(float) / 255; f[..., :3] *= f[..., 3:]
        b = np.stack([np.asarray(Image.fromarray(f[..., i].astype('float32')).resize((W, H), Image.BOX)) for i in range(4)], -1); al = b[..., 3:]; b[..., :3] = np.where(al > .01, b[..., :3] / np.maximum(al, .01), 0); b[..., 3] = al[..., 0] >= .5
        khung.append((b * 255).round().clip(0, 255).astype('uint8'))
    hang.append(np.concatenate(khung, 1))
Image.fromarray(np.concatenate(hang)).quantize(256, method=Image.FASTOCTREE, dither=Image.NONE).save(f'{D}/anh/than.png', optimize=True); print(os.path.getsize(f'{D}/anh/than.png'))
