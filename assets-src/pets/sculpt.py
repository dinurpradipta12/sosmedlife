"""Sculpts the six pets as single continuous skins (signed distance fields -> mesh), paints the coat, and binds bones.
Run: python3 assets-src/pets/sculpt.py   -> public/models/pets.glb
Vertex colour is a paint recipe, not a colour: R belly/markings, G darker coat, B pink skin, A accent. The game mixes it with the chosen coat."""
import json, struct, sys, os
import numpy as np, bpy
from skimage.measure import marching_cubes
OUT = os.path.join(os.path.dirname(__file__), '../../public/models/pets.glb')
A = lambda *v: np.array(v, float)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def smin(a, b, k): h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def rot(ax, deg):
    a = np.radians(deg); c, s = np.cos(a), np.sin(a)
    return {'x': A([1, 0, 0], [0, c, -s], [0, s, c]), 'y': A([c, 0, s], [0, 1, 0], [-s, 0, c]), 'z': A([c, -s, 0], [s, c, 0], [0, 0, 1])}[ax]
def ell(c, r, R=None):
    c, r = A(*c), A(*r)
    def f(p):
        q = p - c
        if R is not None: q = q @ R
        k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / (r * r), axis=1); return k0 * (k0 - 1) / np.maximum(k1, 1e-9)
    return f
def tube(pts, rad, flat=None, n=6):
    """A tapered, curved limb through the points (Catmull-Rom). flat=(axis, amount) squashes it along an axis about its first point."""
    P = np.array(pts, float); R = np.array(rad, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); S = np.r_[R[0], R, R[-1]]; pp, rr = [], []
    for i in range(len(P) - 1):
        for t in np.linspace(0, 1, n, endpoint=False):
            a, b, c, d = Q[i:i + 4]; pp.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)); rr.append(S[i + 1] + (S[i + 2] - S[i + 1]) * ss(0, 1, t) if False else S[i + 1] + (S[i + 2] - S[i + 1]) * t)
    pp.append(P[-1]); rr.append(R[-1]); pp, rr = np.array(pp), np.array(rr); o = P[0]
    if flat is not None: ax = A(*flat[0]); ax /= np.linalg.norm(ax); amt = flat[1]
    def sq(p): return p if flat is None else p + np.outer((p - o) @ ax, ax) * (1 / amt - 1)
    pq = sq(pp)
    def f(p):
        p = sq(p); out = np.full(len(p), 9.)
        for i in range(len(pq) - 1):
            a, b = pq[i], pq[i + 1]; ba = b - a; h = np.clip(((p - a) @ ba) / max(ba @ ba, 1e-12), 0, 1); out = np.minimum(out, np.linalg.norm(p - a - h[:, None] * ba, axis=1) - (rr[i] + (rr[i + 1] - rr[i]) * h))
        return out * (1 if flat is None else 0.75)
    return f
class Pet:
    def __init__(s, kind, tris): s.kind, s.tris = kind, tris; s.prims = []; s.cuts = []; s.bones = {}; s.paint = None; s.relief = None; s.deco = {}
    def bone(s, n, at, to=None): s.bones[n] = (A(*at), to)
    def add(s, bone, f, k=.03): s.prims.append((bone, f, k)); return s
    def cut(s, f, k=.01): s.cuts.append((f, k))
    def sdf(s, p):
        d = None
        for _, f, k in s.prims: v = f(p); d = v if d is None else smin(d, v, k)
        for f, k in s.cuts: d = smax(d, -f(p), k)
        if s.relief is not None: d = d + s.relief(p, d)
        return d
    def grad(s, p, e=.0015):
        g = np.stack([s.sdf(p + e * np.eye(3)[i]) - s.sdf(p - e * np.eye(3)[i]) for i in range(3)], 1); return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)
    def build(s, lo, hi, step=.0065):
        ax = [np.arange(lo[i], hi[i], step) for i in range(3)]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3); V = s.sdf(G).reshape([len(a) for a in ax]); assert V[0].min() > 0 and V[-1].min() > 0 and V[:, 0].min() > 0 and V[:, -1].min() > 0 and V[:, :, 0].min() > 0 and V[:, :, -1].min() > 0, (s.kind, 'does not fit the box')
        v, f, _, _ = marching_cubes(V, 0, spacing=(step,) * 3); v += np.array(lo); f = f[:, ::-1]
        me = bpy.data.meshes.new(s.kind); me.from_pydata(v.tolist(), [], f.tolist()); ob = bpy.data.objects.new(s.kind, me); bpy.context.collection.objects.link(ob); m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, s.tris / len(f)); ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); ev.calc_loop_triangles()
        v = np.array([x.co[:] for x in ev.vertices]); f = np.array([t.vertices[:] for t in ev.loop_triangles])
        for _ in range(3): v = v - s.grad(v) * np.clip(s.sdf(v), -.004, .004)[:, None]
        n = s.grad(v); fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); 
        if (fn * n[f].mean(1)).sum() < 0: f = f[:, ::-1]
        names = list(s.bones); D = np.full((len(v), len(names)), 9.)
        for b, fn_, _ in s.prims: i = names.index(b); D[:, i] = np.minimum(D[:, i], fn_(v))
        W = np.exp(-(D - D.min(1, keepdims=True)) / .013); o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w[w < .02] = 0; w /= w.sum(1, keepdims=True)
        c = np.clip(np.stack([np.broadcast_to(q, len(v)) for q in s.paint(v, n)], 1), 0, 1); print(s.kind, len(v), 'verts', len(f), 'tris'); s.mesh = dict(v=v, n=n, f=f, c=c, j=o, w=w); return s
    def join(s, o):
        m, q = s.mesh, o.mesh; q['f'] = q['f'] + len(m['v']); s.mesh = {k: np.concatenate([m[k], q[k]]) for k in m}
    # ---- things laid on the surface: crisp edges that vertex paint cannot give
    def drop(s, c, d, uv, lift):
        """Projects a flat shape onto the skin along direction d. lift: height above the skin per point."""
        c, d = A(*c), A(*d); d = d / np.linalg.norm(d); U = np.cross([0, 1, 0], d); U /= np.linalg.norm(U); V = np.cross(d, U); p = c + np.outer(uv[:, 0], U) + np.outer(uv[:, 1], V) + d * .09; t = np.zeros(len(p))
        for _ in range(60): t += np.clip(s.sdf(p - d * t[:, None]), -.02, .02) * .8
        return p - d * t[:, None] + s.grad(p - d * t[:, None]) * np.asarray(lift).reshape(-1, 1), d
    def disc(s, part, c, d, rx, ry, col, lift=.0012, bulge=0, seg=26, rings=5, shape=None, slot=None, tilt=0):
        uv, F, rr = [[0, 0]], [], [0]
        for r in range(1, rings + 1):
            for k in range(seg):
                a = 2 * np.pi * k / seg; q = r / rings * (1 if shape is None else shape(a)); x, y = np.cos(a) * rx * q, np.sin(a) * ry * q; ct, st = np.cos(tilt), np.sin(tilt); uv.append([x * ct - y * st, x * st + y * ct]); rr.append(r / rings)
                i = 1 + (r - 1) * seg + k; j = 1 + (r - 1) * seg + (k + 1) % seg
                if r == 1: F.append([0, i, j])
                else: F += [[i - seg, i, j], [i - seg, j, j - seg]]
        rr = np.array(rr); uv = np.array(uv); h = lift + bulge * np.sqrt(np.maximum(0, 1 - rr ** 2)); v, d = s.drop(c, d, uv, h); cc = np.array([col(x / rx, y / ry) if callable(col) else col for x, y in uv]); s.put(part, v, np.array(F), cc, d, slot)
    def line(s, part, c, d, pts, w, col, lift=.0016, n=8):
        P = np.array(pts, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); L = []
        for i in range(len(P) - 1):
            for t in np.linspace(0, 1, n, endpoint=False): a, b, e, g = Q[i:i + 4]; L.append(.5 * (2 * b + (e - a) * t + (2 * a - 5 * b + 4 * e - g) * t * t + (3 * b - a - 3 * e + g) * t ** 3))
        L.append(P[-1]); L = np.array(L); T = np.gradient(L, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); N = np.stack([-T[:, 1], T[:, 0]], 1); e = np.sqrt(np.clip(1 - (np.linspace(-1, 1, len(L))) ** 6, .12, 1))[:, None]; uv = np.vstack([L + N * w * e, L - N * w * e]); m = len(L); F = [[i, i + m, i + 1] for i in range(m - 1)] + [[i + 1, i + m, i + m + 1] for i in range(m - 1)]; v, d = s.drop(c, d, uv, np.full(len(uv), lift)); s.put(part, v, np.array(F), np.array([col] * len(uv)), d)
    def put(s, part, v, F, c, d=None, slot=None, n=None):
        fn = np.cross(v[F[:, 1]] - v[F[:, 0]], v[F[:, 2]] - v[F[:, 0]])
        if d is not None and (fn @ d).sum() < 0: F = F[:, ::-1]; fn = -fn
        if n is None:
            n = np.zeros_like(v); 
            for i in range(3): np.add.at(n, F[:, i], fn)
            n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12); z = np.linalg.norm(n, axis=1) < .5; n[z] = d if d is not None else (0, 0, 1)
        a = np.full(len(v), 0 if slot is None else slot); s.deco.setdefault(part, []).append((v, n, F, np.c_[c, a]))
    def solid(s, part, f, lo, hi, col, step=.004):
        ax = [np.arange(lo[i], hi[i], step) for i in range(3)]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3); v, F, _, _ = marching_cubes(f(G).reshape([len(a) for a in ax]), 0, spacing=(step,) * 3); v += np.array(lo); e = .001; n = np.stack([f(v + e * np.eye(3)[i]) - f(v - e * np.eye(3)[i]) for i in range(3)], 1); n /= np.linalg.norm(n, axis=1, keepdims=True); F = F[:, ::-1]
        if (np.cross(v[F[:, 1]] - v[F[:, 0]], v[F[:, 2]] - v[F[:, 0]]) * n[F].mean(1)).sum() < 0: F = F[:, ::-1]
        s.put(part, v, F, np.array([col] * len(v)) if not callable(col) else col(v), n=n)
    def eyes(s, x, y, z, d, rx, ry, iris=None):
        """Big glossy eyes in the style of the townspeople: dark almond, warm glow below, two lights."""
        for sd, nm in ((1, 'eyeL'), (-1, 'eyeR')):
            c = (sd * x, y, z); dd = (sd * d[0], d[1], d[2]); dark = A(.16, .10, .10)
            def col(u, v, dark=dark):
                g = ss(.15, .95, -v) * ss(1.0, .55, np.hypot(u, v)); return dark * (1 - g) + A(.52, .33, .24) * g
            s.disc(nm, c, dd, rx, ry, col, .0012, .0055, slot=None if iris is None else .5)
            U = np.cross([0, 1, 0], A(*dd)); U /= np.linalg.norm(U)
            for du, dv, r in ((-.3, .36, .3), (.34, -.34, .15)): q = A(*c) + U * du * rx + A(0, dv * ry, 0); s.disc(nm, q, dd, rx * r * 1.05, ry * r, (1, 1, 1), .0072 if r > .2 else .0062, .0008, 16, 2)
            s.disc('face', (sd * (x + rx * 1.15), y - ry * 1.28, z - .012), (dd[0] * 1.5, d[1], d[2]), rx * .85, ry * .42, (1., .58, .58), .0007, 0, 20, 2, slot=.25)
def both(f): f(1); f(-1)
def noise(p, k=1.0): return (np.sin(p[:, 0] * 61 * k + 1.3) * np.sin(p[:, 1] * 53 * k + .7) + np.sin(p[:, 2] * 67 * k + 2.1) * np.sin((p[:, 0] + p[:, 1]) * 47 * k)) * .5
def toes(P, x, z, y=.026, w=.036, dz=.05):
    for o in (-.33, .33): P.cut(tube([(x + o * w, y + .012, z + dz * 1.12), (x + o * w, y - .012, z + dz * .92)], [.0035, .0035]), .006)
LINE = (.36, .22, .2)
def muzzle(P, y, z, d, nose, nw=.017, nh=.011, w=.022, drop=.018, tongue=False):
    tri = lambda a: 1 - .2 * np.cos(3 * (a + np.pi / 2)) * 1.0
    if tongue: P.disc('face', (0, y - drop - .019, z), (d[0], d[1] - .18, d[2]), .014, .019, (.95, .5, .52), .0012, .003, 20, 4)
    P.line('face', (0, y, z), d, [(0, -.004), (0, -drop)], .0018, LINE); 
    for s in (1, -1): P.line('face', (0, y, z), d, [(0, -drop), (s * w * .45, -drop - .0075), (s * w, -drop + .001)], .002, LINE)
    P.disc('face', (0, y, z), d, nw, nh, nose, .0016, .006, 26, 5, tri)

def kucing():
    P = Pet('kucing', 10500); H = (0, .425, .165)
    P.bone('body', (0, .22, 0)); P.bone('head', (0, .335, .11)); P.bone('earL', (-.1, .52, .15), 'head'); P.bone('earR', (.1, .52, .15), 'head'); P.bone('tail', (0, .25, -.2)); P.bone('tail2', (0, .36, -.315), 'tail'); P.bone('tail3', (0, .46, -.31), 'tail2')
    for n, x, z in (('fl', .062, .1), ('fr', -.062, .1), ('bl', .07, -.13), ('br', -.07, -.13)): P.bone(n, (x, .16, z))
    P.add('body', tube([(0, .215, -.145), (0, .215, -.03), (0, .235, .085)], [.1, .098, .092])); P.add('body', ell((0, .19, -.02), (.085, .075, .13)), .04); P.add('body', tube([(0, .25, .09), (0, .34, .13)], [.075, .08]), .05); P.add('body', ell((0, .245, .165), (.055, .07, .035), rot('x', 18)), .04)
    P.add('head', ell(H, (.158, .132, .128)), .025)
    def side(s):
        P.add('head', ell((s * .078, .388, .2), (.082, .062, .075)), .05); P.add('head', tube([(s * .12, .39, .165), (s * .168, .372, .15), (s * .196, .352, .135)], [.045, .024, .004], ((0, 0, 1), .8)), .03); P.add('head', tube([(s * .13, .415, .16), (s * .172, .41, .14), (s * .196, .4, .122)], [.035, .02, .004]), .025); P.add('head', ell((s * .022, .378, .284), (.032, .027, .03)), .018)
        E = 'earL' if s < 0 else 'earR'; P.add(E, tube([(s * .088, .5, .15), (s * .112, .565, .143), (s * .13, .632, .13)], [.058, .038, .006], ((s * -.25, 0, 1), .5)), .025); P.cut(tube([(s * .094, .515, .186), (s * .112, .565, .172), (s * .126, .605, .156)], [.034, .023, .004], ((s * -.25, 0, 1), .55)), .012)
        b, f = ('bl', 'fl') if s > 0 else ('br', 'fr'); P.add(b, ell((s * .073, .165, -.135), (.05, .085, .078), rot('x', -12)), .03); P.add(b, tube([(s * .08, .12, -.13), (s * .083, .065, -.165), (s * .083, .032, -.15)], [.045, .031, .031]), .025); P.add(b, ell((s * .083, .027, -.128), (.037, .027, .05)), .015); toes(P, s * .083, -.128)
        P.add(f, ell((s * .064, .185, .095), (.043, .07, .052)), .03); P.add(f, tube([(s * .066, .15, .1), (s * .064, .085, .112), (s * .064, .035, .112)], [.041, .033, .031]), .025); P.add(f, ell((s * .064, .027, .128), (.036, .027, .046)), .015); toes(P, s * .064, .128, dz=.046)
    both(side); P.add('head', ell((0, .358, .272), (.026, .017, .022)), .015); P.add('head', tube([(0, .545, .16), (.004, .58, .18), (.018, .598, .2)], [.026, .013, .003]), .02); P.add('head', tube([(-.018, .542, .16), (-.026, .568, .178)], [.02, .003]), .015)
    P.add('tail', tube([(0, .235, -.2), (0, .285, -.29), (0, .36, -.32)], [.036, .033, .034]), .03); P.add('tail2', tube([(0, .36, -.32), (0, .41, -.33), (0, .46, -.313)], [.034, .037, .039]), .02); P.add('tail3', tube([(0, .46, -.313), (0, .515, -.27), (0, .545, -.215)], [.039, .038, .006]), .02)
    def paint(p, n):
        x, y, z = p.T; a = np.abs(x); q = noise(p) * .006
        face = ss(.012, -.012, np.hypot(a / 1.25, (y - .372) / .95) - .058 + q) * (z > .2); blaze = ss(.008, -.008, a - np.clip(.034 - (y - .4) * .22, 0, .05) + q) * (y < .5) * (z > .22); bib = ss(-.015, .02, z - .13 + q + np.abs(x) * .4) * ss(.34, .31, y) * ss(.14, .17, y) * ss(.2, .6, n[:, 2]); belly = ss(-.35, -.7, n[:, 1]) * (y > .09) * (y < .2)
        sock = ss(.066, .05, y + q); tip = ss(.0, .02, y - .505 + q) * (z < -.15); b = np.maximum.reduce([face, blaze, bib, belly, sock, tip])
        st = np.zeros(len(p))
        for z0 in (-.17, -.1, -.03, .04): w = .013 * ss(.12, .3, y); st = np.maximum(st, ss(.008, -.004, np.abs(z - z0 - (y - .25) * .25 + q) - w) * ss(.16, .22, y) * (y < .33) * (z < .08))
        for y0 in (.33, .4, .46): st = np.maximum(st, ss(.007, -.004, np.abs(y - y0 + q) - .012) * (z < -.24))
        for x0 in (0, .042): st = np.maximum(st, ss(.005, -.004, np.abs(a - x0 - (y - .5) * .15) - .0085) * ss(.482, .5, y) * (y < .57) * (z > .06) * (a < .075))
        for y0 in (.425, .395): st = np.maximum(st, ss(.005, -.003, np.abs(y - y0 + (a - .15) * .35) - .007) * ss(.133, .148, a) * (z > .02) * (y < .47))
        ear = ss(.51, .53, y) * ss(.35, .75, n[:, 2]) * ss(.07, .08, a) * ss(.014, -.006, np.abs(a - .112 - (y - .565) * .28) - .024 + (y - .515) * .16); return b, st * (1 - b), ear, np.zeros(len(p))
    P.paint = paint; P.build((-.23, -.02, -.4), (.23, .67, .36))
    P.eyes(.07, .432, .28, (.34, .06, 1), .0265, .034, iris=1); muzzle(P, .397, .3, (0, .12, 1), (.93, .52, .54), .013, .009, .021, .013)
    for s in (1, -1):
        for k in range(3): # whiskers: thin tapered blades
            b = A(s * .052, .386 - k * .009, .3); t = b + A(s * .1, .012 - k * .014, -.03); m = (b + t) / 2 + A(0, .006, .01); u = A(0, .0012, 0); v = np.array([b - u, b + u, m - u, m + u, t]); P.put('face', v, np.array([[0, 2, 1], [1, 2, 3], [2, 4, 3], [0, 1, 2], [1, 3, 2], [2, 3, 4]]), np.array([(1, 1, .98)] * 5), n=np.array([[0, .3, .95]] * 5))
    collar(P, (0, .318, .118), 34, .088, .088, (.33, .62, .6)); P.solid('body', ell((0, .272, .2), (.021, .021, .021)), (-.03, .245, .172), (.03, .3, .228), (1, .8, .32)); return P
def collar(P, c, tilt, rx, rz, col, w=.011):
    """A band that hugs the neck, found by shrinking a ring until it touches the skin."""
    R = rot('x', tilt); S = 40; ring = []
    for k in range(S):
        a = 2 * np.pi * k / S; d = R @ A(np.sin(a), 0, np.cos(a)); p = (A(*c) + d * .16)[None]
        for _ in range(60): p = p - d * np.clip(P.sdf(p), -.02, .02)[:, None] * .7
        ring.append((p[0], d))
    r = np.array([np.linalg.norm(p - A(*c)) for p, _ in ring]); r = np.array([np.mean([r[(i + o) % S] for o in (-2, -1, 0, 1, 2)]) for i in range(S)]) + .001; up = R @ A(0, 1, 0); prof = [(-w, -.004), (-w, .004), (-w * .6, .0075), (0, .0085), (w * .6, .0075), (w, .004), (w, -.004)]; m = len(prof); v = np.array([A(*c) + ring[i][1] * (r[i] + o) + up * h for i in range(S) for h, o in prof]); F = np.array([t for i in range(S) for j in range(m - 1) for t in ([i * m + j, ((i + 1) % S) * m + j, i * m + j + 1], [i * m + j + 1, ((i + 1) % S) * m + j, ((i + 1) % S) * m + j + 1])]); fn = np.cross(v[F[:, 1]] - v[F[:, 0]], v[F[:, 2]] - v[F[:, 0]])
    if (fn * (v[F].mean(1) - A(*c))).sum() < 0: F = F[:, ::-1]
    P.put('body', v, F, np.array([col] * len(v)))

def anjing():
    P = Pet('anjing', 10500)
    P.bone('body', (0, .27, 0)); P.bone('head', (0, .4, .13)); P.bone('earL', (-.125, .575, .15), 'head'); P.bone('earR', (.125, .575, .15), 'head'); P.bone('tail', (0, .33, -.2)); P.bone('tail2', (0, .43, -.29), 'tail')
    for n, x, z in (('fl', .075, .12), ('fr', -.075, .12), ('bl', .08, -.14), ('br', -.08, -.14)): P.bone(n, (x, .2, z))
    P.add('body', tube([(0, .265, -.15), (0, .262, -.03), (0, .29, .1)], [.108, .104, .115])); P.add('body', tube([(0, .31, .1), (0, .41, .15)], [.095, .09]), .05); P.add('body', ell((0, .285, .19), (.075, .085, .045), rot('x', 12)), .04)
    for x, y, s_ in ((0, .25, 1), (.035, .285, .8), (-.035, .285, .8)): P.add('body', tube([(x, y + .03, .205), (x * 1.1, y, .235), (x * 1.1, y - .03, .232)], [.03, .018, .003]), .018)
    P.add('head', ell((0, .5, .165), (.155, .135, .13)), .025); P.add('head', ell((0, .455, .27), (.06, .045, .06)), .04)
    def side(s):
        P.add('head', ell((s * .07, .45, .2), (.078, .062, .075)), .045); P.add('head', ell((s * .026, .447, .305), (.036, .032, .032)), .018); P.add('head', tube([(s * .11, .45, .15), (s * .152, .425, .13), (s * .168, .4, .12)], [.045, .022, .004]), .03)
        E = 'earL' if s < 0 else 'earR'; P.add(E, tube([(s * .105, .6, .145), (s * .165, .585, .155), (s * .2, .51, .165), (s * .197, .425, .17)], [.04, .05, .055, .02], ((s * .8, .35, .1), .42)), .02)
        b, f = ('bl', 'fl') if s > 0 else ('br', 'fr'); P.add(b, ell((s * .08, .21, -.145), (.054, .095, .085), rot('x', -12)), .03); P.add(b, tube([(s * .085, .155, -.135), (s * .088, .09, -.18), (s * .088, .035, -.165)], [.05, .035, .036]), .025); P.add(b, ell((s * .088, .031, -.138), (.043, .031, .057)), .015); toes(P, s * .088, -.138, .03, .042, .057)
        P.add(f, ell((s * .077, .24, .115), (.05, .08, .06)), .03); P.add(f, tube([(s * .078, .19, .12), (s * .076, .1, .128), (s * .076, .04, .126)], [.047, .038, .037]), .025); P.add(f, ell((s * .076, .031, .144), (.042, .031, .053)), .015); toes(P, s * .076, .144, .03, .042, .053)
    both(side); P.add('head', ell((0, .418, .278), (.034, .02, .036)), .015)
    for x, zz, h in ((0, .2, .05), (.022, .185, .035), (-.02, .19, .038)): P.add('head', tube([(x, .615, .17), (x * 1.3 + .004, .63 + h * .45, .185), (x * 1.6 + .012, .628 + h * .5, zz + .02)], [.028, .015, .003]), .018)
    P.add('tail', tube([(0, .315, -.21), (0, .38, -.275), (0, .43, -.29)], [.04, .045, .05]), .03); P.add('tail2', tube([(0, .43, -.29), (0, .49, -.27), (0, .545, -.215), (0, .56, -.16)], [.05, .054, .036, .004]), .02)
    def paint(p, n):
        x, y, z = p.T; a = np.abs(x); q = noise(p) * .007
        snout = ss(.012, -.012, np.hypot(a / 1.15, (y - .435) / .85) - .068 + q) * (z > .19); blaze = ss(.008, -.008, a - .022 - np.clip(.5 - y, 0, .05) * .5 + np.clip(y - .57, 0, 1) * .4 + q) * (z > .2) * (y > .44) * (y < .625); bib = ss(.0, .03, z - .15 + q) * (y < .41) * ss(.17, .2, y) * ss(.1, .5, n[:, 2]); belly = ss(-.3, -.7, n[:, 1]) * (y > .12) * (y < .25); sock = ss(.085, .065, y + q); tip = ss(.47, .5, y + q + (z + .22) * .2) * (z < -.12); b = np.maximum.reduce([snout, blaze, bib, belly, sock, tip])
        ear = ss(.128, .15, a + (y - .5) * .1) * (y > .38) * (z > .08) * ss(.3, .45, np.abs(n[:, 0]) + n[:, 1]); saddle = ss(.33, .36, y + q * 1.5 + (z + .05) * .1) * ss(.06, .03, z + q) * (z > -.2) * (y < .42); return b, np.maximum(ear, saddle * .75) * (1 - b), np.zeros(len(p)), np.zeros(len(p))
    P.paint = paint; P.build((-.28, -.02, -.38), (.28, .72, .42))
    P.eyes(.069, .515, .29, (.3, .05, 1), .026, .033)
    for s in (1, -1): P.disc('face', (s * .066, .57, .275), (s * .3, .5, 1), .016, .009, (1, .93, .82), .0012, .001, 18, 3, slot=.75)
    muzzle(P, .468, .33, (0, .2, 1), (.24, .16, .17), .021, .015, .026, .02, True)
    collar(P, (0, .385, .135), 30, .1, .1, (.9, .4, .36), .013); red = (.9, .4, .36); uv = []; F = []; N = 14
    for i in range(N + 1):
        t = i / N; w = .1 * (1 - t) ** .85
        for j in range(N + 1): uv.append([(j / N * 2 - 1) * w, .012 - t * .115])
    for i in range(N):
        for j in range(N): k = i * (N + 1) + j; F += [[k, k + 1, k + N + 1], [k + 1, k + N + 2, k + N + 1]]
    uv = np.array(uv); v, d = P.drop((0, .325, .25), (0, -.05, 1), uv, np.full(len(uv), .006)); dot = np.array([(1, .93, .84) if .045 < (.1 * (1 - np.clip((.012 - u[1]) / .115, 0, 1)) ** .85 - abs(u[0])) * 4 < .078 else red for u in uv]); P.put('body', v, np.array(F), dot, d); return P

def kelinci():
    P = Pet('kelinci', 9500)
    P.bone('body', (0, .17, 0)); P.bone('head', (0, .27, .08)); P.bone('earL', (-.045, .43, .09), 'head'); P.bone('earR', (.045, .43, .09), 'head'); P.bone('tail', (0, .17, -.19))
    for n, x, z in (('fl', .05, .1), ('fr', -.05, .1), ('bl', .09, -.07), ('br', -.09, -.07)): P.bone(n, (x, .1, z))
    P.add('body', tube([(0, .15, -.1), (0, .175, -.03), (0, .19, .07)], [.125, .13, .095])); P.add('body', ell((0, .19, .125), (.066, .068, .045)), .04)
    for x, y in ((0, .16), (.03, .185), (-.03, .185)): P.add('body', tube([(x, y + .025, .14), (x, y - .002, .172), (x, y - .025, .172)], [.028, .017, .003]), .016)
    P.add('head', ell((0, .345, .12), (.125, .11, .112)), .03)
    def side(s):
        P.add('head', ell((s * .055, .315, .165), (.066, .052, .06)), .04); P.add('head', ell((s * .017, .308, .222), (.026, .022, .022)), .015); P.add('head', tube([(s * .095, .315, .12), (s * .125, .295, .1), (s * .138, .277, .09)], [.036, .018, .003]), .025)
        E = 'earL' if s < 0 else 'earR'; P.add(E, tube([(s * .042, .42, .1), (s * .062, .51, .085), (s * .085, .6, .075), (s * .098, .67, .08)], [.032, .043, .041, .01], ((0, 0, 1), .48)), .02); P.cut(tube([(s * .049, .46, .122), (s * .066, .53, .109), (s * .084, .6, .1), (s * .093, .64, .102)], [.018, .026, .024, .006], ((0, 0, 1), .5)), .012)
        b, f = ('bl', 'fl') if s > 0 else ('br', 'fr'); P.add(b, ell((s * .09, .125, -.075), (.06, .09, .1), rot('x', 14)), .028); P.add(b, tube([(s * .1, .032, -.1), (s * .105, .03, .02), (s * .105, .03, .055)], [.03, .034, .03]), .02); toes(P, s * .105, .04, .028, .036, .048)
        P.add(f, tube([(s * .052, .13, .105), (s * .052, .07, .122), (s * .05, .03, .13)], [.035, .027, .026]), .022); P.add(f, ell((s * .05, .024, .143), (.029, .024, .036)), .012); toes(P, s * .05, .143, .023, .028, .036)
    both(side); P.add('head', tube([(0, .445, .13), (.006, .475, .15), (.02, .485, .172)], [.024, .013, .003]), .018); P.add('head', tube([(-.012, .445, .13), (-.022, .468, .15)], [.02, .003]), .015)
    P.add('tail', ell((0, .175, -.225), (.052, .052, .05)), .014)
    for a in np.linspace(0, 2 * np.pi, 7)[:-1]: P.add('tail', ell((np.cos(a) * .032, .177 + np.sin(a) * .032, -.238), (.027, .027, .027)), .008)
    def paint(p, n):
        x, y, z = p.T; a = np.abs(x); q = noise(p) * .005; ear = (y > .455) * ss(.3, .7, n[:, 2]) * ss(.012, -.006, np.abs(a - .07 - (y - .55) * .28) - .02 + np.abs(y - .56) * .06)
        w = np.maximum.reduce([ss(.01, -.01, np.hypot(a / 1.2, (y - .305) / .85) - .048 + q) * (z > .17), ss(.0, .03, z - .125 + q) * (y < .265) * (y > .06) * ss(.2, .6, n[:, 2]), ss(-.3, -.7, n[:, 1]) * (y < .16), ss(-.185, -.2, z + q) * (y > .1), ss(.042, .028, y + q)]); d = ss(.62, .66, y + q) * .7 + ss(.28, .31, y + q) * ss(-.02, -.05, z) * 0; return np.zeros(len(p)), d, ear * (1 - d), w * (1 - ear)
    P.paint = paint; P.build((-.2, -.02, -.31), (.2, .72, .3))
    P.eyes(.063, .355, .215, (.42, .05, 1), .0225, .029); muzzle(P, .325, .24, (0, .12, 1), (.95, .55, .6), .011, .008, .017, .011); return P

def hamster():
    P = Pet('hamster', 7500)
    P.bone('body', (0, .1, 0)); P.bone('head', (0, .165, .045)); P.bone('earL', (-.062, .245, .05), 'head'); P.bone('earR', (.062, .245, .05), 'head'); P.bone('tail', (0, .06, -.12))
    for n, x, z in (('fl', .045, .085), ('fr', -.045, .085), ('bl', .06, -.05), ('br', -.06, -.05)): P.bone(n, (x, .06, z))
    P.add('body', ell((0, .1, -.025), (.108, .098, .122))); P.add('body', ell((0, .085, .03), (.095, .078, .085)), .05); P.add('head', ell((0, .18, .06), (.092, .08, .08)), .035)
    def side(s):
        P.add('head', ell((s * .052, .155, .088), (.056, .046, .048)), .03); P.add('head', ell((s * .012, .157, .134), (.018, .015, .016)), .012); E = 'earL' if s < 0 else 'earR'; P.add(E, tube([(s * .06, .228, .052), (s * .074, .25, .046)], [.027, .0285], ((0, 0, 1), .5)), .012); P.cut(ell((s * .072, .247, .067), (.018, .0185, .012)), .008)
        b, f = ('bl', 'fl') if s > 0 else ('br', 'fr'); P.add(b, ell((s * .07, .06, -.055), (.045, .055, .06)), .03); P.add(b, ell((s * .066, .013, -.005), (.021, .013, .034)), .01); toes(P, s * .066, -.005, .012, .022, .034); P.add(f, tube([(s * .056, .105, .085), (s * .046, .085, .118), (s * .03, .092, .134)], [.022, .015, .0125]), .014)
    both(side); P.add('head', tube([(0, .25, .06), (.004, .272, .072), (.014, .277, .086)], [.018, .009, .002]), .014); P.add('tail', tube([(0, .055, -.13), (0, .06, -.158)], [.015, .008]), .012)
    def paint(p, n):
        x, y, z = p.T; a = np.abs(x); q = noise(p, 1.4) * .004; ear = (y > .228) * ss(.4, .8, n[:, 2]) * ss(.006, -.004, np.hypot(a - .072, y - .248) - .017)
        b = np.maximum.reduce([ss(.008, -.008, np.hypot(a / 1.35, (y - .143) / .9) - .055 + q) * (z > .06), ss(.0, .02, z - .055 + q + a * .25) * (y < .14), ss(.075, .05, y + q + z * .1), ss(.007, -.005, a - .011 + np.clip(y - .2, 0, 1) * .15 + q) * (z > .1) * (y < .235)]); st = ss(.006, -.004, a - .017 + q) * ss(.04, .02, z) * (y > .11); pink = np.maximum(ear, np.maximum((y < .024) * 1., ss(.02, .012, np.minimum(np.hypot(np.hypot(a - .03, y - .092), z - .137), 9)))); return b * (1 - pink), st * (1 - pink), pink, np.zeros(len(p))
    P.paint = paint; P.build((-.14, -.015, -.18), (.14, .32, .17), .005)
    P.eyes(.043, .187, .13, (.42, .1, 1), .0165, .0195); muzzle(P, .166, .148, (0, .15, 1), (.93, .52, .54), .0072, .0052, .0105, .0075); return P

def burung():
    P = Pet('burung', 8500)
    P.bone('body', (0, .15, 0)); P.bone('head', (0, .235, .01)); P.bone('wingL', (-.075, .215, -.005)); P.bone('wingR', (.075, .215, -.005)); P.bone('tail', (0, .11, -.06)); P.bone('fl', (.032, .065, .005)); P.bone('fr', (-.032, .065, .005))
    P.add('body', tube([(0, .115, -.02), (0, .16, .005), (0, .225, .012)], [.07, .086, .072])); P.add('head', ell((0, .285, .018), (.08, .076, .077)), .03); P.add('head', ell((0, .262, .052), (.055, .04, .04)), .03)
    for x, h, b in ((0, .4, .0), (.018, .385, -.004), (-.018, .388, .002)): P.add('head', tube([(x * .6, .345, .025), (x, .37, .012), (x * 1.5, h, -.016)], [.02, .012, .0025]), .012)
    def side(s):
        L = 'fl' if s > 0 else 'fr'; P.add(L, ell((s * .033, .072, .008), (.028, .026, .028)), .015); P.add(L, tube([(s * .033, .06, .01), (s * .033, .014, .012)], [.0085, .0075]), .006)
        for dx, dz in ((-.014, .036), (.004, .042), (.018, .032)): P.add(L, tube([(s * .033, .011, .012), (s * .033 + dx, .009, .012 + dz)], [.009, .0065]), .006)
        P.add(L, tube([(s * .033, .011, .012), (s * .033, .009, -.016)], [.0085, .006]), .006)
    both(side)
    for x, l in ((0, 1), (.013, .82), (-.013, .82)): P.add('tail', tube([(x * .6, .105, -.065), (x, .06, -.115), (x * 1.3, .06 - .05 * l, -.115 - .06 * l)], [.026, .022, .012], ((0, .75, -.65), .55)), .008)
    def paint(p, n):
        x, y, z = p.T; a = np.abs(x); q = noise(p, 1.4) * .004; wing = 0; feet = (y < .05) * (z > -.03) * 1.
        face = ss(.008, -.008, np.hypot(a / 1.15, (y - .283)) - .062 + q) * (z > .035); belly = ss(.012, -.01, np.hypot(a / 1.0, (y - .14) / 1.7) - .052 + q) * (z > .02); b = np.maximum(face, belly * .95) * (1 - wing); bars = ((np.sin(y * 260 + a * 40) > .45) * (z < -.0) * (y > .25) * (y < .345)) * .8; tl = (z < -.075) * (a < .035) * (y < .1); dark = np.maximum(bars, tl * .8); ac = feet; return b * (1 - ac), dark * (1 - ac), np.zeros(len(p)), ac
    P.paint = paint; P.build((-.16, -.015, -.21), (.16, .43, .15), .0048)
    for sd in (1, -1):  # wings and beak are their own pieces, so they fold and open without pulling the body
        W = Pet('sayap', 1500); W.bones = P.bones; b = 'wingL' if sd < 0 else 'wingR'; ax = ((sd, .12, .1), .3)
        W.add(b, tube([(sd * .076, .215, .012), (sd * .092, .17, -.008), (sd * .088, .115, -.045), (sd * .07, .06, -.095)], [.03, .046, .037, .008], ax), .01)
        for k, (y, z, l) in enumerate(((.15, -.045, .05), (.115, -.068, .052), (.085, -.09, .05))): W.add(b, tube([(sd * .091, y + .02, z + .012), (sd * .086, y - .008, z - .026), (sd * .076, y - .03, z - .05)], [.024, .021, .006], ax), .006)
        def wp(p, n, sd=sd):
            t = (.215 - p[:, 1]) * .75 - p[:, 2] * .6; row = ss(.2, .55, np.sin(t * 150)) * ss(.02, .05, t); tip = ss(.115, .135, t); return tip * .0, np.maximum(row * .75, tip), np.zeros(len(p)), np.zeros(len(p))
        W.paint = wp; W.build((-.17, 0, -.2), (.17, .28, .09), .0045); P.join(W)
    K = Pet('paruh', 500); K.bones = P.bones; K.add('head', tube([(0, .281, .078), (0, .276, .108), (0, .252, .112)], [.0175, .0135, .003], ((1, 0, 0), .85)), .004); K.paint = lambda p, n: (np.zeros(len(p)), np.zeros(len(p)), np.zeros(len(p)), np.ones(len(p))); K.build((-.05, .22, .04), (.05, .32, .15), .003); P.join(K)
    P.eyes(.047, .297, .08, (.62, .05, 1), .0155, .0185)
    for s in (1, -1): P.disc('face', (s * .03, .252, .1), (s * .4, -.1, 1), .0062, .0062, (.48, .5, .82), .0011, .0008, 14, 2)
    return P

def kura():
    P = Pet('kura', 9500); C = A(0, .095, -.02)
    P.bone('body', (0, .1, 0)); P.bone('head', (0, .125, .16)); P.bone('tail', (0, .08, -.21))
    for n, x, z in (('fl', .12, .11), ('fr', -.12, .11), ('bl', .115, -.14), ('br', -.115, -.14)): P.bone(n, (x, .085, z))
    dome = lambda p: smax(ell((0, .095, -.02), (.178, .155, .2))(p), .085 - p[:, 1], .018)
    P.add('body', dome); P.add('body', ell((0, .092, -.02), (.198, .024, .22)), .012); P.add('body', ell((0, .075, -.015), (.155, .035, .185)), .02)
    P.add('head', tube([(0, .1, .13), (0, .125, .2), (0, .175, .235)], [.052, .05, .055]), .012); P.add('head', ell((0, .205, .25), (.083, .074, .08)), .03); P.add('head', ell((0, .185, .3), (.052, .037, .038)), .03)
    def side(s):
        P.add('head', ell((s * .042, .185, .275), (.044, .036, .042)), .025)
        for n, z, dz in (('fl' if s > 0 else 'fr', .12, .03), ('bl' if s > 0 else 'br', -.145, .0)):
            P.add(n, tube([(s * .11, .085, z), (s * .155, .055, z + dz * .6), (s * .165, .028, z + dz)], [.045, .042, .036]), .015); P.add(n, ell((s * .168, .023, z + dz + .012), (.04, .023, .045)), .015)
    both(side); P.add('tail', tube([(0, .08, -.2), (0, .07, -.25), (.006, .058, -.285)], [.028, .018, .004]), .012)
    # scutes: a row along the spine and a ring around it, as Voronoi cells over the dome
    pts = [(0, z) for z in (-.135, -.045, .05)] + [(s * .098, z) for s in (1, -1) for z in (-.155, -.055, .035, .115)] + [(0, .135), (0, -.215)]; S = np.array([(x, .095 + .155 * np.sqrt(max(0, 1 - (x / .178) ** 2 - ((z + .02) / .2) ** 2)), z) for x, z in pts])
    def cell(p): D = np.sort(np.linalg.norm(p[:, None] - S[None], axis=2), 1); return D[:, 1] - D[:, 0], D[:, 0]
    def up(p): return ss(.118, .132, p[:, 1]) * (np.linalg.norm((p - C) / A(.178, .155, .2), axis=1) > .9) * (p[:, 2] < .19)
    def relief(p, d):
        w = up(p); out = np.zeros(len(p)); i = (w > 0) & (np.abs(d) < .03)
        if i.any(): e, _ = cell(p[i]); out[i] = w[i] * (.0065 * ss(.026, .0, e) - .003)
        return out
    P.relief = relief
    def paint(p, n):
        x, y, z = p.T; a = np.abs(x); r = np.linalg.norm((p - C) / A(.178, .155, .2), axis=1); shell = np.maximum(ss(.114, .12, y) * (r < 1.12) * (z < .185), ((np.hypot(x / .198, (z + .02) / .22) > .84) & (y > .068) & (y < .122) & (np.hypot(x / .198, (z + .02) / .22) < 1.08) & (n[:, 1] > -.55)) * 1.) * (1 - (z > .175) * (a < .06)); e, m = cell(p); w = up(p) * shell; belly = (y < .072) * (a < .15) * (n[:, 1] < -.5) * (z < .17) * (z > -.2); muz = ss(.008, -.008, np.hypot(a / 1.25, (y - .178) / .8) - .046) * (z > .27); return shell, w * ss(.022, .01, e) + w * ss(.05, .03, m) * .0, np.zeros(len(p)), np.maximum(belly, np.maximum(muz * .75, w * ss(.036, .014, m) * .6))
    P.paint = paint; P.build((-.24, -.02, -.31), (.24, .3, .37), .0058)
    P.eyes(.049, .22, .315, (.5, .1, 1), .0185, .0225)
    for s in (1, -1): P.disc('face', (s * .008, .203, .335), (s * .1, .1, 1), .0022, .003, LINE, .001, 0, 10, 1)
    P.line('face', (0, .185, .335), (0, 0, 1), [(-.026, .002), (-.013, -.007), (0, -.0095), (.013, -.007), (.026, .002)], .0019, LINE); return P

def write(pets):
    B = bytearray(); views, acc, meshes, nodes = [], [], [], []
    def push(a, comp, typ, target, norm=False, mm=False):
        while len(B) % 4: B.append(0)
        o = len(B); raw = a.tobytes(); B.extend(raw); views.append(dict(buffer=0, byteOffset=o, byteLength=len(raw), target=target, **({'byteStride': a.itemsize * a.shape[1]} if target == 34962 else {}))); acc.append(dict(bufferView=len(views) - 1, componentType=comp, count=len(a), type=typ, **({'normalized': True} if norm else {}), **({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if mm else {}))); return len(acc) - 1
    u8 = lambda a: np.round(np.clip(a, 0, 1) * 255).astype(np.uint8); i8 = lambda n: np.c_[np.round(n * 127).astype(np.int8), np.zeros(len(n), np.int8)]
    def nrm(a): i = push(i8(a), 5120, 'VEC3', 34962, True); return i
    def idx(f): return push(f.reshape(-1, 1).astype(np.uint16), 5123, 'SCALAR', 34963)
    for P in pets:
        m = P.mesh; w = np.round(m['w'] * 255).astype(int); w[:, 0] += 255 - w.sum(1); at = dict(POSITION=push(m['v'].astype(np.float32), 5126, 'VEC3', 34962, mm=True), NORMAL=nrm(m['n']), COLOR_0=push(u8(m['c']), 5121, 'VEC4', 34962, True), JOINTS_0=push(m['j'].astype(np.uint8), 5121, 'VEC4', 34962), WEIGHTS_0=push(w.astype(np.uint8), 5121, 'VEC4', 34962, True)); meshes.append(dict(primitives=[dict(attributes=at, indices=idx(m['f']))])); nodes.append(dict(name=P.kind, mesh=len(meshes) - 1, extras=dict(bones=[[n, *np.round(a, 4).tolist(), to] for n, (a, to) in P.bones.items()])))
        for part, L in P.deco.items():
            v, n, f, c, o = [], [], [], [], 0
            for a, b, F, k in L: v.append(a); n.append(b); f.append(F + o); c.append(k); o += len(a)
            v, n, f, c = map(np.concatenate, (v, n, f, c)); meshes.append(dict(primitives=[dict(attributes=dict(POSITION=push(v.astype(np.float32), 5126, 'VEC3', 34962, mm=True), NORMAL=nrm(n), COLOR_0=push(u8(c), 5121, 'VEC4', 34962, True)), indices=idx(f))])); nodes.append(dict(name=f'{P.kind}_{part}', mesh=len(meshes) - 1, extras=dict(center=np.round((v.min(0) + v.max(0)) / 2, 4).tolist())))
    while len(B) % 4: B.append(0)
    J = json.dumps(dict(asset=dict(version='2.0', generator='assets-src/pets/sculpt.py', copyright='Original work made for Sosmed Life!'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes, accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(B))]), separators=(',', ':')).encode(); J += b' ' * (-len(J) % 4)
    open(OUT, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(J) + len(B)) + struct.pack('<II', len(J), 0x4E4F534A) + J + struct.pack('<II', len(B), 0x004E4942) + B); print('pets.glb', (28 + len(J) + len(B)) // 1024, 'KB')
if __name__ == '__main__': write([f() for f in (kucing, anjing, kelinci, hamster, burung, kura)])
