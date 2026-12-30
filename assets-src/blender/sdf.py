"""Small signed-distance-field sculpting kit. All characters, hair and clothes in
Sosmed Life! are sculpted from these primitives, so every mesh is original work.
Units are metres, Blender axes: +X = character's left, -Y = forward, +Z = up."""
import numpy as np
from skimage.measure import marching_cubes
from scipy.ndimage import zoom

F = np.float32

def smin(a, b, k):
    if k <= 0: return np.minimum(a, b)
    h = np.clip(k - np.abs(a - b), 0, None) / k
    return np.minimum(a, b) - h * h * h * k / 6

def smax(a, b, k): return -smin(-a, -b, k)

def sphere(p, c, r): return np.linalg.norm(p - F(c), axis=-1) - r

def ellipsoid(p, c, r, R=None):
    q = p - F(c)
    if R is not None: q = q @ F(R)
    r = F(r)
    k0 = np.linalg.norm(q / r, axis=-1)
    k1 = np.linalg.norm(q / (r * r), axis=-1)
    return np.where(k1 > 1e-6, k0 * (k0 - 1) / np.maximum(k1, 1e-6), -r.min())

def cone(p, a, b, ra, rb):
    """Capsule whose radius blends from ra to rb."""
    a, b = F(a), F(b); ab = b - a
    t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(p - a - t[..., None] * ab, axis=-1) - (ra + (rb - ra) * t)

def chain(p, pts, radii, k=0.01):
    d = None
    for i in range(len(pts) - 1):
        c = cone(p, pts[i], pts[i + 1], radii[i], radii[i + 1])
        d = c if d is None else smin(d, c, k)
    return d

def _cr(ts, vs, t, cubic=False):
    """Smooth interpolation of profile control points."""
    from scipy.interpolate import PchipInterpolator, Akima1DInterpolator
    if cubic: return Akima1DInterpolator(ts, vs, method='makima')(np.clip(t, ts[0], ts[-1])).astype(F)
    return PchipInterpolator(ts, vs, extrapolate=False)(np.clip(t, ts[0], ts[-1])).astype(F)

def loft(p, prof, infl=0.0, cx=0.0, power=2.0, cubic=False):
    """Generalised vertical cylinder. prof rows: z, halfwidth, front depth, back depth, centre y."""
    prof = np.asarray(prof, float); prof = prof[np.argsort(prof[:, 0])]
    z = p[..., 2]; zs = prof[:, 0]
    w = _cr(zs, prof[:, 1], z, cubic) + infl; f = _cr(zs, prof[:, 2], z, cubic) + infl; b = _cr(zs, prof[:, 3], z, cubic) + infl
    cy = _cr(zs, prof[:, 4], z)
    x = p[..., 0] - cx; y = p[..., 1] - cy
    dy = np.where(y < 0, f, b)
    if power == 2.0:
        k0 = np.sqrt((x / w) ** 2 + (y / dy) ** 2)
    else:
        k0 = (np.abs(x / w) ** power + np.abs(y / dy) ** power) ** (1 / power)
    k1 = np.sqrt((x / (w * w)) ** 2 + (y / (dy * dy)) ** 2)
    d = np.where(k1 > 1e-5, k0 * (k0 - 1) / np.maximum(k1, 1e-5), -np.minimum(w, dy))
    d = np.maximum(d, -np.minimum(w, dy))
    over = np.maximum(zs[0] - z, z - zs[-1])
    return smax(d, over.astype(F), 0.02)

def mesh(fn, lo, hi, step, coarse=4):
    """Narrow-band marching cubes: evaluates finely only near the surface."""
    lo, hi = np.array(lo, float), np.array(hi, float)
    n = np.ceil((hi - lo) / (step * coarse)).astype(int) + 1
    ax = [lo[i] + np.arange(n[i]) * step * coarse for i in range(3)]
    G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).astype(F)
    C = fn(G.reshape(-1, 3)).reshape(n)
    m = (n - 1) * coarse + 1
    fx = [lo[i] + np.arange(m[i]) * step for i in range(3)]
    V = zoom(C, m / n, order=1, grid_mode=False, mode='nearest').astype(F)
    idx = np.argwhere(np.abs(V) < step * coarse * 1.9)
    P = np.stack([fx[i][idx[:, i]] for i in range(3)], -1).astype(F)
    out = np.empty(len(P), F)
    for s in range(0, len(P), 400000): out[s:s + 400000] = fn(P[s:s + 400000])
    V[tuple(idx.T)] = out
    v, f, _, _ = marching_cubes(V, 0.0, spacing=(step,) * 3)
    return v + lo, f

def grad(fn, p, e=0.0012):
    p = p.astype(F); g = np.zeros_like(p)
    for i in range(3):
        d = np.zeros(3, F); d[i] = e
        g[:, i] = fn(p + d) - fn(p - d)
    return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)

def ao(fn, p, n, dists=(0.008, 0.02, 0.045, 0.09), strength=1.0):
    """Ambient occlusion straight from the distance field; baked to vertex colour."""
    occ = np.zeros(len(p), F); w = 1.0; tot = 0
    for d in dists:
        occ += w * np.clip((d - fn((p + n * d).astype(F))) / d, 0, 1); tot += w; w *= 0.8
    return 1 - strength * occ / tot

def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
