"""Hair, hijabs, garments, shoes and accessories. Each entry returns a list of parts:
   dict(fn=sdf, clip=[fields kept where <=0], lo, hi, step, tris, mat, hem=depth, weight=mode)"""
import numpy as np
from sdf import *
from body import *

def wave(p, f, seed=0):
    r = np.random.default_rng(seed); o = 0
    for _ in range(4):
        d = r.normal(size=3); d /= np.linalg.norm(d); o = o + np.sin((p @ F(d)) * f * r.uniform(.7, 1.5) + r.uniform(0, 6.3))
    return o / 4

def plane(co, no):
    co, no = A(co), unit(no); return lambda p: (p - F(co)) @ F(no)

def yaw(p, cy=0): return np.arctan2(np.abs(p[..., 0]), -(p[..., 1] - cy))      # 0 front .. pi back

# ------------------------------------------------------------------ hair
def hairline(h, a, pts):
    from scipy.interpolate import PchipInterpolator
    x = np.array([q[0] for q in pts]) * np.pi / 180; y = np.array([q[1] for q in pts])
    return h.b.chin + h.k * PchipInterpolator(x, y)(np.clip(a, x[0], x[-1])).astype(F)

def strands(h, p, amp, freq, swirl=0.0, cx=.0):
    k = h.k; x = p[..., 0] - cx * k; a = np.arctan2(x, -(p[..., 1] - .03 * k)); z = (p[..., 2] - h.b.chin) / k
    n = max(5, int(round(freq * .5))); w = wave(p / k, 2.6, 3); fade = ss(.05, .34, np.sqrt(x ** 2 + (p[..., 1] - .03 * k) ** 2) / k)
    ridge = lambda m, ph: np.sqrt(np.sin(a * m * .5 + ph) ** 2 + .06)          # round locks, soft valleys, no seam at the back
    return -amp * 2.3 * k * fade * (1.03 - ridge(n, z * swirl * .7 + w * 1.5) + .22 * (1.03 - ridge(n * 2 + 1, z * swirl - w * 1.2)))

def hair(h, style):
    k = h.k; c = h.b.chin; lo = [-.38, -.36, c - .05]; hi = [.38, .40, h.b.H + .13]; J = h.b.J
    P = lambda x, y, z: A([x * k, y * k, c + z * k])
    crop = [(0, .86), (28, .83), (48, .74), (62, .56), (76, .40), (90, .46), (104, .50), (122, .26), (150, .13), (180, .11)]
    if style == 'crop':
        def fn(p):
            z = (p[..., 2] - c) / k; hl = hairline(h, yaw(p, .02 * k), crop); t = .012 + .024 * ss(0, .22, z - (hl - c) / k) + .040 * ss(.60, .92, z)
            d = h.skull(p, 0) - t * k
            for s, (x, y, zz) in enumerate([(-.19, -.10, .94), (-.09, -.14, .975), (.02, -.15, .985), (.13, -.13, .97), (.22, -.08, .93)]):
                d = smin(d, cone(p, P(x, y, zz), P(x * 1.12 + .035, -.365 + .30 * x * x, .875 + .015 * (s % 2)), .085 * k, .026 * k), .07 * k)
            d = d - strands(h, p, .010, 26, 3)
            return smax(d, hairline(h, yaw(p, .02 * k), crop) - p[..., 2], .025 * k)
    elif style == 'sidepart':
        def fn(p):
            z = (p[..., 2] - c) / k; hl = hairline(h, yaw(p, .02 * k), crop); t = .012 + .022 * ss(0, .22, z - (hl - c) / k) + .030 * ss(.55, .9, z)
            d = h.skull(p, 0) - t * k
            for i, (y, r) in enumerate([(-.255, .070), (-.15, .085), (-.02, .090), (.12, .08)]):
                d = smin(d, chain(p, [P(-.16, y, .925 + .03 * (i > 0)), P(.05, y - .02, .985 + .012 * (i in (1, 2))), P(.24, y + .02, .905), P(.325, y + .07, .77)], [.040 * k, r * k, r * .9 * k, .030 * k], .05 * k), .08 * k)
            x = p[..., 0] / k; part = np.exp(-((x + .165) / .012) ** 2) * ss(.86, .95, z) * (p[..., 1] < .15 * k)
            d = d + .02 * k * part - .010 * k * np.sin(p[..., 1] / k * 62 + np.sin(x * 9) * 1.2) * ss(.8, .95, z)
            return smax(d, hairline(h, yaw(p, .02 * k), crop) - p[..., 2], .025 * k)
    elif style == 'curls':
        n = 150; i = np.arange(n) + .5; ph = np.arccos(1 - 2 * i / n); th = np.pi * (1 + 5 ** .5) * i
        D = np.stack([np.cos(th) * np.sin(ph), np.sin(th) * np.sin(ph), np.cos(ph)], 1)
        C0 = D * A([.395, .42, .43]) * k + A([0, .02 * k, c + .60 * k]); rr = np.random.default_rng(2)
        hl = hairline(h, yaw(C0, .02 * k), [(0, .90), (35, .84), (55, .70), (72, .58), (92, .52), (120, .28), (180, .20)])
        C0 = C0[C0[:, 2] > hl]; C0 = C0 + rr.normal(0, .012 * k, C0.shape); R0 = rr.uniform(.082, .108, len(C0)) * k
        hi[2] += .04
        def fn(p):
            d = smax(h.skull(p, .035 * k), hairline(h, yaw(p, .02 * k), crop) - p[..., 2], .02 * k)
            for a, r in zip(C0, R0):
                q = p - F(a); s = np.linalg.norm(q, axis=-1); tw = np.sin(np.arctan2(q[..., 0], q[..., 2]) + s * 60) * .005 * k
                d = smin(d, s - r - tw, .040 * k)
            return d
    elif style in ('bob', 'long'):
        L = -.02 if style == 'bob' else -.80; lo[2] = c + (L - .08) * k; lo[1] = -.38; hi[1] = .48
        w = .40 if style == 'bob' else .395
        prof = [[c + L * k, (w - .02) * k if style == 'bob' else .30 * k, .05 * k if style == 'long' else .30 * k, .20 * k if style == 'long' else .40 * k, .02 * k if style == 'bob' else .24 * k]]
        if style == 'long': prof += [[c - .35 * k, .35 * k, .12 * k, .21 * k, .23 * k], [c - .05 * k, .385 * k, .30 * k, .34 * k, .10 * k]]
        else: prof += [[c + .10 * k, .435 * k, .34 * k, .45 * k, .02 * k]]
        prof += [[c + .35 * k, (w + .03) * k, .385 * k, .475 * k, .01 * k], [c + .60 * k, (w + .025) * k, .425 * k, .485 * k, .0], [c + .80 * k, .375 * k, .385 * k, .435 * k, .0], [c + .93 * k, .27 * k, .275 * k, .33 * k, .0], [c + 1.02 * k, .12 * k, .12 * k, .15 * k, .01 * k], [c + 1.045 * k, .05 * k, .05 * k, .06 * k, .01 * k]]
        def fn(p):
            d = loft(p, prof, 0, power=2.1, cubic=True); x = p[..., 0] / k; z = (p[..., 2] - c) / k
            d = smin(d, ellipsoid(sym(p), P(.39, .05, .30), [.095 * k, .16 * k, .20 * k]), .12 * k)
            face = ellipsoid(p, P(.0, -.46, .36), [.300 * k, .34 * k, .50 * k])
            if style == 'long':
                face = smin(face, ellipsoid(p, P(0, -.38, -.25), [.36 * k, .34 * k, .55 * k]), .08 * k)
            d = smax(d, -face, .035 * k)
            d = smax(d, -cone(p, [0, .02, c - .3 * k], [0, .01, c + .12 * k], h.b.neck[0] + .006, h.b.neck[1] + .008), .02 * k)
            # swept fringe
            fr = chain(p, [P(.07, -.27, .985), P(-.10, -.375, .83), P(-.27, -.33, .62)], [.05 * k, .055 * k, .022 * k], .03 * k)
            fr = smin(fr, chain(p, [P(.09, -.27, .985), P(.24, -.345, .82), P(.335, -.26, .60)], [.05 * k, .050 * k, .025 * k], .03 * k), .015 * k)
            d = smin(d, fr, .03 * k)
            part = np.exp(-((x - .08) / .010) ** 2) * ss(.84, .96, z) * (p[..., 1] < .2 * k)
            return d + .022 * k * part - strands(h, p, .0085, 30, 2.5, .08)
    elif style in ('ponytail', 'bun'):
        hi[1] = .64; lo[2] = c - (.55 * k if style == 'ponytail' else .02)
        hl = [(0, .84), (30, .81), (50, .72), (66, .58), (80, .50), (95, .50), (110, .42), (135, .25), (180, .16)]
        def fn(p):
            z = (p[..., 2] - c) / k
            d = h.skull(p, (.030 * k)) - .022 * k * ss(.6, .9, z)
            fr = chain(p, [P(.05, -.28, .96), P(-.16, -.365, .78), P(-.325, -.235, .50)], [.045 * k, .038 * k, .010 * k], .03 * k)
            fr = smin(fr, chain(p, [P(.07, -.28, .96), P(.22, -.345, .78), P(.345, -.225, .50)], [.045 * k, .038 * k, .010 * k], .03 * k), .015 * k)
            d = d - .5 * strands(h, p, .010, 26, 2)
            d = smax(d, hairline(h, yaw(p, .02 * k), hl) - p[..., 2], .02 * k); d = smin(d, fr, .025 * k)
            if style == 'bun':
                b = P(0, .40, .86); q = p - F(b); s = np.linalg.norm(q, axis=-1)
                d = smin(d, s - .155 * k - .008 * k * np.sin(np.arctan2(q[..., 0], q[..., 2]) * 5 + s * 160), .02 * k)
            else:
                d = smin(d, sphere(p, P(0, .43, .74), .080 * k), .03 * k)
                t = tube(p, [P(0, .42, .74), P(0, .52, .76), P(0, .645, .62), P(0, .69, .30), P(.01, .64, -.06), P(0, .58, -.36), P(0, .63, -.50)], A([.075, .085, .150, .170, .135, .060, .010]) * k, .02, 4)
                d = smin(d, t - .010 * k * np.sin(np.arctan2(p[..., 0], p[..., 1] - .60 * k) * 5 + z * 4), .02 * k)
            return d
    return [dict(fn=fn, clip=[], lo=lo, hi=hi, step=.0065, tris={'ponytail': 5200, 'curls': 6200, 'long': 4600, 'bob': 4200}.get(style, 3600), mat='hair', hem=0, weight='head' if style != 'long' else 'drape', aoS=.75)]

def hijab(b, h, style):
    k = h.k; c = b.chin; s = b.s
    P = lambda x, y, z: A([x * k, y * k, c + z * k])
    bot = 1.10 * s if style == 'pashmina' else 1.16 * s
    def shell(p):
        d = h.skull(p, .055 * k); d = smin(d, ellipsoid(sym(p), P(.34, .03, .30), [.105 * k, .15 * k, .17 * k]), .06 * k); d = smin(d, ellipsoid(p, P(0, .10, .66), [.37 * k, .42 * k, .38 * k]), .05 * k)
        z = p[..., 2]
        th = loft(p, [[c - .10 * k, .30 * k, .26 * k, .30 * k, .03 * k], [c + .02 * k, .285 * k, .325 * k, .33 * k, .01 * k], [c + .25 * k, .37 * k, .33 * k, .45 * k, .01 * k]], 0)
        d = smin(d, th, .06 * k)
        sh = smin(torso(b, p, .034), arm(b, p, .034), .05)
        sh = smin(sh, cone(p, [0, .02, 1.36 * s], [0, .005, c + .02 * k], .120 * s, .085 * s), .09)
        d = smin(d, sh, .06)
        th2 = np.arctan2(p[..., 0], -(p[..., 1] - .01)); u = (c + .05 * k - z) / (.35 * s)
        m = ss(0, .3, u)
        if style == 'pashmina':
            d = d - .007 * m * np.sin(th2 * 9 + z * 26 + wave(p, 14, 5) * 1.5) - .004 * ss(-.2, .2, u) * np.sin(z * 150 + th2 * 6 + wave(p, 20, 2) * 2) * (1 - m)
            tail = chain(p, [P(.10, -.34, -.05), A([.075, -.135, 1.27 * s]), A([.085, -.145, 1.08 * s])], [.028, .040, .046], .03)
            tail = smax(tail, -(p[..., 2] - 1.045 * s), .01)
            d = smin(d, tail - .004 * np.sin(p[..., 0] * 230), .02)
        else:
            d = d - .0055 * m * np.sin(th2 * 7 + wave(p, 12, 7) * 1.4)
            d = d - .004 * np.exp(-((p[..., 0]) / .008) ** 2) * m
        return d
    def bottom(p):
        a = np.abs(np.arctan2(p[..., 0], -(p[..., 1]))); f = 1 - ss(0, 1.3, a)
        return bot + (.12 * s) * (1 - f) + (.03 * ss(1.5, 3, a)) - (.05 * s * f if style == 'segiempat' else 0) + .01 * np.sin(a * 6) - p[..., 2]
    face = lambda p: -np.where(p[..., 1] < .08 * k, np.sqrt((p[..., 0] / (.292 * k)) ** 2 + ((p[..., 2] - c - .455 * k) / (.440 * k)) ** 2) - 1, 1.) * .1
    armcut = lambda p: (np.abs(p[..., 0]) - b.J['upperarm'][0] - .035 * s) * .9 + (1.34 * s - p[..., 2]) * .35 - .4 * ss(c - .02, c + .05, p[..., 2])
    parts = [dict(fn=shell, clip=[lambda p: smax(bottom(p), armcut(p), .09), face], lo=[-.40, -.36, .98 * s], hi=[.40, .42, b.H + .10], step=.0085, tris=1700, mat='cloth', hem=.010, weight='drape', aoS=.8)]
    under = lambda p: h.skull(p, .030 * k)
    uf = lambda p: -np.where(p[..., 1] < .05 * k, np.sqrt((p[..., 0] / (.285 * k)) ** 2 + ((p[..., 2] - c - .435 * k) / (.415 * k)) ** 2) - 1, 1.) * .1
    parts.append(dict(fn=under, clip=[uf, lambda p: c + .60 * k - p[..., 2]], lo=[-.30, -.30, c], hi=[.30, .32, b.H + .03], step=.009, tris=260, mat='accent', hem=.004, weight='head', aoS=.5))
    return parts

# ------------------------------------------------------------------ garments

def top(b, h, style):
    s = b.s; m = b.kind == 'masc'; J = b.J; c = b.chin
    ln = {'tee': .140, 'batik': .148, 'hoodie': .382, 'shirt': .378, 'tunic': .380}[style] * s
    hem = {'tee': .868, 'batik': .865, 'hoodie': .868, 'shirt': .872, 'tunic': .56}[style] * s
    inf = {'tee': .013, 'batik': .015, 'hoodie': .024, 'shirt': .013, 'tunic': .017}[style]
    sl = {'tee': .017, 'batik': .019, 'hoodie': .019, 'shirt': .011, 'tunic': .015}[style]
    def fn(p):
        z = p[..., 2]; al = armlen(b, p)
        fl = .021 * ss(1.10 * s, .90 * s, z) + (.010 if style in ('hoodie',) else .004) * np.exp(-((z - .95 * s) / .05) ** 2)
        d = torso(b, p, inf) - fl
        fr = ss(.02, .16, al) if style in ('tee', 'batik') else 0
        a = arm(b, p, sl) - (.007 * fr)
        if style == 'hoodie': a = a - .006 * np.exp(-((al -   .350 * s) / .03) ** 2)
        d = smin(d, a, .045)
        if style == 'tunic':
            sk = loft(p, [[.50 * s, .268, .205, .210, .010], [.75 * s, .238, .184, .188, .010], [.93 * s, .208, .162, .164, .009], [1.02 * s, .196, .154, .150, .009]], 0)
            d = smin(d, sk, .05)
            th = np.arctan2(p[..., 0], -p[..., 1]); d = d - .007 * ss(.95 * s, .6 * s, z) * np.sin(th * 11 + wave(p, 8, 4))
        if style == 'hoodie':
            hd = chain(p, [A([-.085, .02, 1.435 * s]), A([-.055, .115, 1.425 * s]), A([0, .140, 1.405 * s]), A([.055, .115, 1.425 * s]), A([.085, .02, 1.435 * s])], [.030, .044, .052, .044, .030], .03)
            hd = smin(hd, chain(p, [A([-.085, .02, 1.435 * s]), A([-.05, -.062, 1.395 * s]), A([0, -.092, 1.365 * s]), A([.05, -.062, 1.395 * s]), A([.085, .02, 1.435 * s])], [.030, .022, .016, .022, .030], .02), .02)
            d = smin(d, hd, .018)
            d = smax(d, -cone(p, [0, .012, 1.36 * s], [0, -.004, 1.62 * s], b.neck[0] + .010, b.neck[0] + .034), .012)
            pk = np.maximum(np.abs(p[..., 0]) - .105 + .18 * np.clip(z - .99 * s, 0, 1), np.abs(z - .985 * s) - .062)
            d = d - .006 * (1 - ss(-.004, .004, pk)) * (p[..., 1] < 0)
        # folds: elbows, armpits, waist
        amp = {'tee': .0030, 'batik': .0026, 'hoodie': .0046, 'shirt': .0034, 'tunic': .0032}[style]
        g = np.exp(-((al - .21 * s) / .06) ** 2) + .8 * np.exp(-((al - .02) / .06) ** 2) + .9 * np.exp(-((z - .96 * s) / .07) ** 2) * (al < 0) + .35
        return d - amp * .5 * g * (wave(p * F([1, 1, 2.2]), 34, 11) + .6 * wave(p, 62, 5))
    nz = {'tee': (.030, 1.425), 'batik': (.012, 1.435), 'hoodie': (.02, 1.49), 'shirt': (.012, 1.435), 'tunic': (.030, 1.440)}[style]
    nr = b.neck[0] + {'tee': .020, 'batik': .009, 'hoodie': .060, 'shirt': .008, 'tunic': .012}[style]
    def neckcut(p):
        q = p - F([0, .020, 1.44 * s]); cyl = np.sqrt((q[..., 0] / nr) ** 2 + (q[..., 1] / (nr * .98)) ** 2) - 1
        up = p[..., 2] - (1.30 * s + 0)
        dip = {'tee': .030, 'batik': .050, 'hoodie': 0, 'shirt': .050, 'tunic': .016}[style]
        ytop = (1.396 if style == 'tunic' else 1.418) * s - dip * ss(.03, -.08, p[..., 1])
        if style in ('batik', 'shirt'):   # small V placket
            v = np.maximum(np.abs(p[..., 0]) - np.clip((p[..., 2] - 1.318 * s) * .42, 0, 1), p[..., 1] - .0)
            cut = np.minimum(np.where(up > 0, cyl * .05, 1), np.where(p[..., 2] > 1.318 * s, v, 1))
            return -cut
        if style == 'hoodie': return p[..., 2] - 1.60
        return -np.where(up > 0, np.maximum(cyl * .05, ytop - .018 - p[..., 2]), 1)
    cuff = lambda p: armlen(b, p) - ln
    hemf = lambda p: np.where(armlen(b, p) < .02, hem - p[..., 2], -1.)
    main = dict(fn=fn, clip=[neckcut, cuff, hemf], lo=[-.62, -.30, min(hem, .84 * s) - .03], hi=[.62, .30, 1.53 * s], step=.0065, tris=1000 if style in ('tee', 'batik') else 1350,
                mat='batik' if style == 'batik' else 'cloth', hem=.012, weight='skirt' if style == 'tunic' else 'body', bands=[], uv=style == 'batik')
    band = lambda d0, d1, f: (lambda p: np.maximum(d0 - f(p), f(p) - d1))
    if style == 'tee': main['bands'] = [lambda p: -neckcut(p) * 1.0 - .012, lambda p: (ln - .020) - armlen(b, p)]
    if style == 'hoodie': main['bands'] = [lambda p: (ln - .045) - armlen(b, p), lambda p: np.where(armlen(b, p) < 0, p[..., 2] - hem - .048, 1.)]
    if style == 'shirt': main['bands'] = [lambda p: (ln - .045) - armlen(b, p)]
    if style == 'tunic': main['bands'] = [lambda p: (ln - .045) - armlen(b, p), lambda p: np.where(armlen(b, p) < 0, p[..., 2] - hem - .035, 1.)]
    parts = [main]
    if style in ('batik', 'shirt'):
        def hole(p):   # distance outward from the neck opening
            q = p - F([0, .020, 0]); r = np.sqrt((q[..., 0]) ** 2 + (q[..., 1] / .98) ** 2) - nr
            v = np.where(p[..., 1] < 0, np.abs(p[..., 0]) - np.clip((p[..., 2] - 1.318 * s) * .42, 0, 1), 1.)
            return np.minimum(r, v)
        def col(p):    # folded collar resting on the shoulders, pointed at the front
            e = hole(p); z = p[..., 2]; fr = np.exp(-((np.abs(p[..., 0]) - .040) / .030) ** 2) * (p[..., 1] < 0)
            lift = .010 * (1 - ss(0, .018, e)); d = np.abs(fn(p) - .0052 - lift) - .0026
            lim = np.maximum(np.maximum(e - .036 - .010 * fr, -.001 - e), (1.352 - .012 * (p[..., 1] > 0)) * s - z)
            return smax(d, lim, .004)
        parts.append(dict(fn=col, clip=[], lo=[-.14, -.17, 1.33 * s], hi=[.14, .15, 1.53 * s], step=.0034, tris=360, mat='batik' if style == 'batik' else 'cloth', hem=0, weight='body', uv=style == 'batik', aoS=.5))
        zs = np.linspace(1.29, .92, 6) * s
        def plk(p):
            d = fn(p) - .0022; return np.maximum(d, np.abs(p[..., 0]) - .013)
        parts.append(dict(fn=plk, clip=[lambda p: p[..., 1] + .02, lambda p: hem + .004 - p[..., 2], lambda p: p[..., 2] - 1.322 * s], lo=[-.02, -.24, hem - .01], hi=[.02, 0, 1.34 * s], step=.005, tris=90, mat='batik' if style == 'batik' else 'cloth', hem=.002, weight='body', uv=style == 'batik'))
        from scipy.optimize import brentq
        B = []
        for z in zs:
            y = brentq(lambda y: float(fn(F([[0, y, z]]))[0]) - .0030, -.45, -.03); B.append([0, y, z])
        parts.append(dict(fn=lambda p, B=B: np.min([ellipsoid(p, q, [.0085, .0042, .0085]) for q in B], 0), clip=[], lo=[-.012, -.25, .88 * s], hi=[.012, -.04, 1.32 * s], step=.0026, tris=150, mat='button', hem=0, weight='body'))
    if style == 'hoodie':
        def cord(p):
            q = sym(p); return chain(q, [A([.022, -.100, 1.352 * s]), A([.026, -.148 if m else -.146, 1.30 * s]), A([.027, -.158 if m else -.160, 1.235 * s])], [.0045, .0045, .0058], .003)
        parts.append(dict(fn=cord, clip=[], lo=[-.05, -.2, 1.2 * s], hi=[.05, -.05, 1.38 * s], step=.003, tris=120, mat='accent', hem=0, weight='body'))
    return parts

def bottom(b, h, style):
    s = b.s; m = b.kind == 'masc'; J = b.J
    hem = {'jeans': .062, 'chinos': .075, 'shorts': .50, 'wide': .050, 'skirt': .060}[style] * s
    top_ = 1.005 * s
    if style == 'skirt':
        def fn(p):
            z = p[..., 2]; th = np.arctan2(p[..., 0], -(p[..., 1] - .01))
            d = loft(p, [[.03 * s, .265, .22, .225, .010], [.40 * s, .240, .185, .195, .010], [.72 * s, .212, .158, .162, .009], [.90 * s, .192, .142, .146, .008], [.98 * s, .186, .140, .138, .008], [1.02 * s, .182, .138, .134, .008]], 0)
            return d - .010 * ss(.95 * s, .4 * s, z) * np.sin(th * 13 + wave(p, 5, 3) * 1.2) - .0015 * wave(p, 40, 2)
        clip = [lambda p: hem - p[..., 2], lambda p: p[..., 2] - top_]
        return [dict(fn=fn, clip=clip, lo=[-.31, -.28, 0], hi=[.31, .29, 1.04 * s], step=.0075, tris=900, mat='cloth', hem=.012, weight='skirt', bands=[lambda p: top_ - .035 - p[..., 2]])]
    k = {'jeans': [.012, .012, .014, .016, .015, .024], 'chinos': [.014, .017, .020, .022, .018, .024], 'shorts': [.016, .028, .042, .04, .04, .04], 'wide': [.016, .026, .042, .052, .058, .078]}[style]
    ts = [h_ * s for h_ in (.905, .74, .485, .40, .30, .06)]
    def fn(p):
        z = p[..., 2]; inf = np.interp(z, ts[::-1], k[::-1]).astype(F)
        inf = inf * (1 - .55 * ss(.84 * s, .93 * s, z)); d = smin(leg(b, p) - inf, torso(b, p, .005), .055)
        g = np.exp(-((z - .485 * s) / .06) ** 2) + 1.1 * np.exp(-((z - .10 * s) / .05) ** 2) + .8 * np.exp(-((z - .86 * s) / .05) ** 2) + .25
        d = d - (.0018 if style != 'wide' else .0015) * g * (wave(p * F([1, 1, 2.0]), 36, 21) + .5 * wave(p, 70, 9))
        if style in ('wide', 'chinos'):
            q = sym(p); d = d - .0035 * np.exp(-((q[..., 0] - b.J['calf'][0]) / .006) ** 2) * (q[..., 1] < 0) * ss(.86 * s, .7 * s, z)
        fly = (np.abs(p[..., 0] - .012) < .002) & (z > .90 * s) & (p[..., 1] < 0)
        pk = np.abs((sym(p)[..., 0] - .115) + (z - .955 * s) * .45)
        return d + .0016 * np.exp(-(pk / .003) ** 2) * (p[..., 1] < -.02) * (z > .905 * s) * (z < .985 * s) + .0012 * fly
    clip = [lambda p: hem - p[..., 2], lambda p: p[..., 2] - top_]
    bands = [lambda p: top_ - .036 - p[..., 2]]
    if style == 'jeans': bands.append(lambda p: p[..., 2] - hem - .030)
    return [dict(fn=fn, clip=clip, lo=[-.30, -.25, hem - .03], hi=[.30, .27, 1.04 * s], step=.0065, tris=900, mat='denim' if style == 'jeans' else 'cloth', hem=.012, weight='body', bands=bands)]

def shoes(b, h, style):
    s = b.s; J = b.J; t = J['toe'][0]; parts = []
    lo = [-.22, -.25, -.005]; hi = [.22, .13, .18]
    foot_y = lambda p: (p[..., 1] - .0) / s
    def outline(p, inf):
        q = sym(p); x = q[..., 0] - t; y = q[..., 1] / s
        w = np.interp(y, [-.175, -.15, -.10, -.02, .05, .085], [.026, .052, .061, .052, .047, .032]) * s + inf
        cx = np.interp(y, [-.17, -.10, 0, .08], [-.006, .0, -.003, -.004]) * s
        d = np.maximum(np.abs(x - cx) - w, np.maximum(-.172 - y, y - .078) * s - inf)
        c1 = np.sqrt(((x - cx) / (.062 * s + inf)) ** 2 + ((y + .118) * s / (.058 * s + inf)) ** 2) - 1
        c2 = np.sqrt(((x - cx) / (.049 * s + inf)) ** 2 + ((y - .045) * s / (.040 * s + inf)) ** 2) - 1
        return np.where(y < -.118, c1 * .05, np.where(y > .045, c2 * .036, d))
    if style in ('sneakers', 'loafers'):
        def up(p):
            q = sym(p); d = foot(b, p, .009); d = smin(d, ellipsoid(q, [t, -.085 * s, .040], [.054 * s, .082 * s, .044]), .03)
            d = smin(d, cone(q, J['foot'] + A([0, .002, -.01]), J['foot'] + A([0, .004, .05]), b.leg[5] + .008, b.leg[5] + .008), .02)
            if style == 'sneakers':
                lace = (np.abs(q[..., 0] - t) < .017) & (q[..., 1] < -.03 * s) & (q[..., 1] > -.10 * s); d = d - .0022 * lace * (np.sin(q[..., 1] * 440) > .1)
            return d
        cut = (.108 if style == 'sneakers' else .092) * s
        top_c = lambda p: p[..., 2] - cut - .10 * np.clip(-p[..., 1] - .0, 0, .04) * (1 if style == 'sneakers' else -1.2) - .012 * ss(.02, .07, p[..., 1])
        parts.append(dict(fn=up, clip=[top_c, lambda p: .012 - p[..., 2]], lo=lo, hi=hi, step=.0055, tris=640, mat='cloth', hem=.006, weight='body', bands=[lambda p: p[..., 1] + .128 * s] if style == 'sneakers' else []))
        sole_t = .026 if style == 'sneakers' else .020
        def sole(p): return smax(outline(p, .010 if style == 'sneakers' else .008), np.abs(p[..., 2] - sole_t / 2) - sole_t / 2, .010)
        parts.append(dict(fn=sole, clip=[], lo=lo, hi=hi, step=.0060, tris=420, mat='sole' if style == 'sneakers' else 'accent', hem=0, weight='body'))
    else:
        def sole(p): return smax(outline(p, .006), np.abs(p[..., 2] - .001) - .011, .010)
        def strap(p):
            q = sym(p); d = np.maximum(foot(b, p, .008), -foot(b, p, .003)); return np.maximum(np.maximum(d, np.abs(q[..., 1] + .072 * s) - .030), .004 - q[..., 2])
        parts.append(dict(fn=sole, clip=[], lo=[-.2, -.25, -.03], hi=hi, step=.0060, tris=360, mat='cloth', hem=0, weight='body'))
        parts.append(dict(fn=strap, clip=[], lo=lo, hi=hi, step=.0036, tris=300, mat='accent', hem=0, weight='body'))
    return parts

def accessory(b, h, style):
    k = h.k; c = b.chin; s = b.s; e = h.eye
    if style in ('glasses', 'roundglasses'):
        rd = style == 'roundglasses'; ex = 2 if rd else 3.4; th_ = .0052 if rd else .0088; lw, lh = (.128, .128) if rd else (.142, .120)
        def fn(p):
            q = sym(p); u = q - F([e[0] + .004 * k, e[1] - .095 * k, e[2] - .008 * k]); y = u[..., 1] - .10 * u[..., 0]
            r = ((np.abs(u[..., 0]) / (lw * k)) ** ex + (np.abs(u[..., 2]) / (lh * k)) ** ex) ** (1 / ex) - 1
            rim = np.sqrt((r * .10 * k) ** 2 + y ** 2) - th_
            br = cone(q, [0, e[1] - .100 * k, e[2] + .030 * k], [e[0] - .128 * k, e[1] - .100 * k, e[2] + .024 * k], .005, .005)
            tm = chain(q, [A([e[0] + .118 * k, e[1] - .080 * k, e[2] + .02 * k]), A([.385 * k, -.15 * k, e[2] + .02 * k]), A([.405 * k, .02 * k, e[2] + .01 * k]), A([.395 * k, .10 * k, e[2] - .05 * k])], [.0055, .005, .005, .005], .003)
            return np.minimum(np.minimum(rim, br), tm)
        return [dict(fn=fn, clip=[], lo=[-.30, -.34, c + .2 * k], hi=[.30, .12, c + .6 * k], step=.0045, tris=760, mat='accent', hem=0, weight='head', aoS=0)]
    if style == 'lanyard':
        off = .040
        T = lambda p: smin(torso(b, p, off - .012), neck(b, p, .02), .05)
        def strap(p):
            q = sym(p); d = np.abs(T(p)) - .0016; z = q[..., 2]
            x = np.interp(z, [1.09 * s, 1.15 * s, 1.30 * s, 1.42 * s], [.004, .012, .046, .066]).astype(F)
            return np.maximum(np.maximum(np.maximum(d, np.abs(q[..., 0] - x) - .0062), 1.105 * s - z), np.maximum(q[..., 1] - .085, z - 1.47 * s))
        from scipy.optimize import brentq
        y = brentq(lambda y: float(T(F([[0, y, 1.06 * s]]))[0]), -.4, -.03) - .004
        def card(p): 
            q = np.abs(p - F([0, y, 1.055 * s])) - F([.029, .0010, .040]); return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - .004
        return [dict(fn=strap, clip=[], lo=[-.10, -.22, 1.08 * s], hi=[.10, .12, 1.49 * s], step=.0027, tris=320, mat='accent', hem=0, weight='body', aoS=0),
                dict(fn=card, clip=[], lo=[-.04, y - .02, .99 * s], hi=[.04, y + .02, 1.12 * s], step=.0022, tris=60, mat='sole', hem=0, weight='body', aoS=0)]
    if style == 'headphones':
        def fn(p):
            q = sym(p); u = q - F([0, .02 * k, c + .52 * k]); r = np.sqrt((u[..., 0] / (.455 * k)) ** 2 + (u[..., 2] / (.560 * k)) ** 2) - 1
            band = np.maximum(np.sqrt((r * .46 * k) ** 2 + (u[..., 1] * .32) ** 2) - .013, -u[..., 2] + .05 * k)
            cup = ellipsoid(q, [.440 * k, .03 * k, c + .32 * k], [.062 * k, .125 * k, .145 * k]); return smin(band, cup, .01)
        return [dict(fn=fn, clip=[], lo=[-.36, -.10, c + .1 * k], hi=[.36, .14, b.H + .10], step=.006, tris=420, mat='accent', hem=0, weight='head', aoS=0)]
