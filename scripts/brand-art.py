"""Cuts the welcome art and the app icon out of the branding sheet (assets-src/art/branding-sheet.png)."""
import cv2, numpy as np, os
from PIL import Image, ImageDraw
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); im = cv2.imread(R + '/assets-src/art/branding-sheet.png'); out = R + '/public/art'
# --- welcome art: the presentation label goes, the scene stays
a = im[:680].copy(); m = np.zeros(a.shape[:2], np.uint8); cv2.rectangle(m, (22, 27), (364, 88), 255, -1); sky = cv2.inpaint(a, m, 9, cv2.INPAINT_TELEA)
soft = cv2.GaussianBlur(sky, (0, 0), 7); k = cv2.GaussianBlur(m, (0, 0), 2)[..., None] / 255.; sky = (sky * (1 - k) + soft * k)
src = im[0:128, 1222:1536][:, ::-1]; src = cv2.resize(src, (314, 140), interpolation=cv2.INTER_CUBIC)          # its own leaves, mirrored
b, g, r = [src[..., i].astype(float) for i in range(3)]; leaf = ((g > b * 1.12) & (g > 45)).astype(np.uint8) * 255
leaf = cv2.morphologyEx(leaf, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)); n, lab, st, _ = cv2.connectedComponentsWithStats(leaf); top = {i for i in range(1, n) if st[i, 1] < 4 and st[i, 4] > 400}; leaf = np.isin(lab, list(top)).astype(np.uint8) * 255
al = cv2.GaussianBlur(cv2.erode(leaf, np.ones((2, 2), np.uint8)), (0, 0), .8)[..., None] / 255.; h, w = src.shape[:2]; sky[:h, :w] = sky[:h, :w] * (1 - al) + src * al
art = Image.fromarray(cv2.cvtColor(np.clip(sky, 0, 255).astype(np.uint8), cv2.COLOR_BGR2RGB)); art.save(out + '/welcome.webp', quality=88, method=6)

# --- icon: square, corners filled so any platform mask works
i = im[772:1001, 1222:1469].copy(); h, w = i.shape[:2]; i = cv2.copyMakeBorder(i, w - h, 0, 0, 0, cv2.BORDER_REPLICATE); rad = 62; ok = np.zeros((w, w), np.uint8); y0 = w - h
cv2.rectangle(ok, (rad, y0), (w - rad, w), 255, -1); cv2.rectangle(ok, (0, y0 + rad), (w, w - rad), 255, -1)
for cx, cy in ((rad, y0 + rad), (w - rad, y0 + rad), (rad, w - rad), (w - rad, w - rad)): cv2.circle(ok, (cx, cy), rad, 255, -1)
i = cv2.inpaint(i, 255 - ok, 4, cv2.INPAINT_TELEA); I = Image.fromarray(cv2.cvtColor(i, cv2.COLOR_BGR2RGB)).resize((512, 512), Image.LANCZOS)
I.save(out + '/icon-512.png', optimize=True); I.resize((192, 192), Image.LANCZOS).save(out + '/icon-192.png', optimize=True); I.resize((180, 180), Image.LANCZOS).save(out + '/icon-180.png', optimize=True)
M = Image.new('L', (512, 512)); ImageDraw.Draw(M).rounded_rectangle((0, 0, 511, 511), 120, fill=255); J = I.convert('RGBA'); J.putalpha(M); J.resize((64, 64), Image.LANCZOS).save(out + '/favicon.png', optimize=True)
