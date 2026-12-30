"""Everything drawn on the Sosmed Life! character sheets: hair, hats, layered outfits, shoes, bags and trinkets.
Same contract as wardrobe.py: each function returns parts {fn, clip, lo, hi, step, tris, mat, hem, weight, bands, uv}."""
import numpy as np
from sdf import *
from body import *
from wardrobe import wave, strands, hairline, yaw

def part(fn, lo, hi, mat, tris, step=.0065, clip=(), hem=0, weight='body', bands=(), uv=False, aoS=.6):
    return dict(fn=fn, clip=list(clip), lo=lo, hi=hi, step=step, tris=tris, mat=mat, hem=hem, weight=weight, bands=list(bands), uv=uv, aoS=aoS)
def box(p, c, r, R=None, rnd=.006):
    q = p - F(c)
    if R is not None: q = q @ F(R)
    q = np.abs(q) - (F(r) - rnd); return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - rnd
def surf(fn, o, d, far=.6):
    """March from outside towards o along -d; returns surface point and frame (n, u right, v up)."""
    d = unit(d); t = far
    for _ in range(90): t -= max(float(fn(F([A(o) + d * t]))[0]), 0) * .7 + 1e-5
    if not 0 < t < far: raise ValueError(f'surf miss o={o} d={d} t={t}')
    q = A(o) + d * t; n = grad(fn, F([q]), .004)[0].astype(float); u = unit(np.cross(n, [0, 0, 1])) if abs(n[2]) < .98 else A([1., 0, 0]); u = -u; v = np.cross(n, u); v = v if v[2] >= 0 else -v; return q, n, u, v
def emblem(fn, o, d, shapes, weight='body', scale=1.0, mirror=False):
    """Small raised shapes on a surface: (mat, u, v, ru, rv, height, thickness)."""
    q, n, u, v = surf(fn, o, d); R = np.stack([u, v, n], 1); by = {}
    for m, a, c, ru, rv, h, t in shapes: by.setdefault(m, []).append((q + u * a * scale + v * c * scale + n * h * scale, A([ru, rv, t]) * scale))
    out = []; e = .10 * scale + .02
    for m, L in by.items():
        f = lambda p, L=L: np.min([ellipsoid(p, c, r, R) for c, r in L], 0); lo = np.min([c - r.max() for c, r in L], 0) - .01; hi = np.max([c + r.max() for c, r in L], 0) + .01; small = min(r.min() for _, r in L)
        out.append(part(f, lo, hi, m, 34 * len(L) + 20, max(.0016, min(.004, small * .7)), weight=weight, aoS=0))
    return out
def daisy(u, v, r): return [('c_white', u + r * .62 * np.cos(a), v + r * .62 * np.sin(a), r * .40, r * .40, r * .15, r * .16) for a in np.linspace(0, 2 * np.pi, 6, endpoint=False)] + [('c_yellow', u, v, r * .36, r * .36, r * .30, r * .20)]
CHICK = [('c_brown', 0, 0, .034, .037, .000, .006), ('c_white', 0, -.003, .026, .028, .005, .006), ('c_red', -.008, .026, .008, .009, .007, .005), ('c_red', .002, .029, .008, .010, .007, .005), ('c_red', .011, .025, .007, .008, .007, .005), ('c_yellow', 0, -.004, .007, .005, .012, .004), ('c_dark', -.011, .004, .0035, .0045, .011, .003), ('c_dark', .011, .004, .0035, .0045, .011, .003)]
CAT = [('c_brown', 0, 0, .040, .034, 0, .006), ('c_brown', -.024, .026, .014, .018, 0, .006), ('c_brown', .024, .026, .014, .018, 0, .006), ('c_white', 0, -.002, .031, .025, .005, .006), ('c_white', -.021, .021, .009, .013, .004, .006), ('c_white', .021, .021, .009, .013, .004, .006), ('c_dark', -.012, .003, .004, .006, .011, .003), ('c_dark', .012, .003, .004, .006, .011, .003), ('c_dark', 0, -.007, .004, .003, .011, .003)]
CUP = [('c_white', 0, 0, .024, .017, 0, .007), ('c_white', .026, .002, .009, .010, 0, .005), ('c_coffee', 0, .007, .020, .007, .005, .005), ('c_white', -.004, .030, .003, .009, 0, .004), ('c_white', .007, .033, .003, .009, 0, .004)]

# ------------------------------------------------------------------ hair
def locks(h, p, L, k=.018):
    d = None
    for pts, rad in L:
        P = A([h.at(*q) for q in pts]); r = A(rad) * h.k
        from scipy.interpolate import PchipInterpolator
        t = np.arange(len(P)); u = np.linspace(0, len(P) - 1, (len(P) - 1) * 3 + 1); c = chain(p, PchipInterpolator(t, P)(u), PchipInterpolator(t, r)(u), .012); d = c if d is None else smin(d, c, k * h.k / .65)
    return d
def rim(h, th, z, lift, zr=.13):
    """Point below the jaw line: the skull's radius at zr carried down to height z."""
    q = h.at(th, zr, lift); return A([q[0], q[1], h.b.chin + z * h.k])
def cap_hair(h, p, pts, t=.040, top=.02, groove=.008, freq=22):
    k = h.k; z = (p[..., 2] - h.b.chin) / k; d = smin(smax(h.skull(p, 0), p[..., 2] - h.b.chin - .78 * k, .06 * k), ellipsoid(p, [0, .015 * k, h.b.chin + .58 * k], [.345 * k, .385 * k, .435 * k]), .06 * k) - (t + top * ss(.55, .9, z)) * k - strands(h, p, groove, freq, 2)
    return smax(d, hairline(h, yaw(p, .02 * k), pts) - p[..., 2], .03 * k)
SHORT = [(0, .86), (28, .82), (50, .70), (66, .56), (80, .49), (100, .47), (118, .30), (145, .12), (180, .08)]
def hair(h, style):
    k = h.k; c = h.b.chin; lo = [-.36, -.36, c - .08]; hi = [.36, .42, h.b.H + .10]; tris = 3800
    two = lambda L: L + [([(-a, *r) for a, *r in pts], rad) for pts, rad in L]
    if style == 'messy':
        L = [([(-10, .87, .05), (-24, .76, .10), (-24, .64, .09), (-8, .55, .055)], [.07, .100, .078, .036]), ([(0, .88, .04), (12, .78, .085), (20, .69, .06), (14, .63, .05)], [.06, .080, .062, .034]),
             ([(8, .88, .04), (36, .76, .08), (58, .64, .09), (78, .60, .19)], [.07, .100, .080, .034]), ([(-18, .88, .04), (-42, .75, .08), (-60, .63, .09), (-80, .59, .19)], [.07, .100, .080, .034])]
        L += two([([(66, .70, .04), (74, .54, .06), (64, .42, .015)], [.07, .064, .032]), ([(112, .52, .05), (118, .36, .08), (108, .27, .17)], [.085, .072, .034]), ([(122, .40, .05), (124, .20, .09), (114, .06, .16)], [.08, .072, .034])])
        L += [([(a, .66, .0), (a, .42, .035), (a, .20, .075), (a + b, .02, .11)], [.050, .085, .080, .030]) for a, b in ((140, -5), (160, 5), (180, -6), (200, 6), (220, 4))]
        fn = lambda p: smin(cap_hair(h, p, [(0, .78)] + SHORT[1:]), locks(h, p, L, .030), .045 * k); tris = 5200
    elif style == 'wavydad':
        L = [([(-34, .78, .04), (-20, .95, .13), (12, 1.00, .17), (46, .88, .12), (70, .70, .08)], [.07, .115, .125, .100, .025]), ([(-20, .84, .05), (6, .86, .10), (36, .78, .09), (60, .64, .06)], [.05, .075, .070, .015]),
             ([(-40, .84, .04), (-62, .86, .10), (-90, .76, .09), (-108, .60, .08)], [.08, .110, .095, .02]), ([(0, .97, .06), (180, .97, .10), (180, .82, .08)], [.12, .12, .05]), ([(60, .88, .05), (96, .84, .10), (130, .70, .08)], [.09, .105, .03]),
             ([(-120, .84, .05), (-150, .74, .09), (-160, .54, .07)], [.09, .100, .03]), ([(150, .80, .06), (168, .62, .09), (160, .40, .06)], [.09, .100, .03])]
        fn = lambda p: smin(cap_hair(h, p, SHORT, .045), locks(h, p, L, .030), .045 * k); tris = 4600
    elif style in ('pigtails', 'braid'):
        HL = [(0, .84), (28, .80), (48, .66), (64, .54), (80, .48), (100, .44), (125, .26), (150, .14), (180, .10)]; lo[0] = -.52; hi[0] = .52; lo[2] = c - .34; hi[1] += .06
        L = [([(a * .4, .90, .05), (a * .85, .77, .080), (a, .60, .058)], [.06, .080, .046]) for a in ((-46, -28, -10, 8) if style == 'pigtails' else (-40, -20))] + ([([(12, .90, .05), (34, .78, .08), (54, .58, .06)], [.06, .080, .040])] if style == 'pigtails' else [([(6, .92, .05), (24, .82, .09), (46, .66, .09), (62, .46, .07)], [.06, .085, .080, .040])])
        S = h.at(104, .60, .05); TAIL = [S + A([-.02, 0, 0]), S + A([.058, .012, .026]), S + A([.112, .022, -.055]), S + A([.118, .022, -.150]), S + A([.098, .010, -.235]), S + A([.120, .000, -.300])]
        B = [A([.02 * k, .44 * k, c + .22 * k]), A([.05 * k, .46 * k, c + .02 * k]), A([.10 * k, .44 * k, c - .16 * k]), A([.14 * k, .43 * k, c - .33 * k])]
        def fn(p):
            d = smin(cap_hair(h, p, HL, .045), locks(h, p, L, .030), .045 * k)
            if style == 'pigtails':
                q = sym(p); t = tube(q, TAIL, [.036, .058, .080, .076, .050, .010], .02, 5); ax = np.arctan2(q[..., 0] - S[0] - .10, q[..., 1] - S[1] - .02); return smin(d, t + .009 * (1.03 - np.sqrt(np.sin(ax * 2.5 + (q[..., 2] - S[2]) * 7) ** 2 + .06)), .012)
            for i in range(10):
                u = i / 9 * 2.7; j = int(u); m = B[j] + (B[j + 1] - B[j]) * (u - j); r = .072 - .0034 * i; sg = (-1) ** i; th = .62 * sg; R = np.array([[np.cos(th), 0, np.sin(th)], [0, 1, 0], [-np.sin(th), 0, np.cos(th)]]).T
                d = smin(d, ellipsoid(p, m + A([.020 * sg, 0, 0]), [r * .98, r * .80, r * .60], R), .010)
            return smin(d, tube(p, [B[2] * .1 + B[3] * .9, B[3] + A([.006, 0, -.03]), B[3] + A([.012, -.004, -.085])], [.020, .036, .006], .01), .008)
        tie = (lambda p: ellipsoid(sym(p), S + A([.012, .004, .008]), [.022, .046, .046])) if style == 'pigtails' else (lambda p: ellipsoid(p, B[2] * .1 + B[3] * .9 + A([0, 0, .004]), [.032, .030, .016]))
        if style == 'braid': lo[2] = c - .42
        return [part(fn, lo, hi, 'hair', 5400, .0068, weight='drape' if style == 'braid' else 'head', aoS=.75), part(tie, lo, hi, 'c_pink', 240, .0055, weight='drape' if style == 'braid' else 'head')]
    elif style in ('bowl', 'buzz', 'quiff'):
        if style == 'bowl': HL = [(0, .60), (45, .585), (68, .52), (84, .46), (104, .42), (130, .24), (180, .16)]; fn = lambda p: cap_hair(h, p, HL, .075, .02, .010, 24)
        elif style == 'buzz': HL = [(0, .88), (30, .85), (52, .72), (68, .56), (82, .48), (102, .46), (125, .26), (180, .14)]; fn = lambda p: cap_hair(h, p, HL, .016, .006, .002, 40)
        else:
            L = [([(a, .84, .05), (a * .9, .98, .12), (a * .8 + 6, 1.03, .20), (a * .7 + 22, .97, .23)], [.075, .110, .095, .030]) for a in (-34, -14, 6, 24)] + [([(-30, .90, .05), (0, .99, .06), (180, .96, .07), (180, .80, .05)], [.09, .11, .11, .05])]
            fn = lambda p: smin(cap_hair(h, p, SHORT, .030), locks(h, p, L, .030), .045 * k)
        hi[2] += .06; tris = 4200
    elif style in ('wavybob', 'momwave'):
        bangs = style == 'wavybob'; lo[2] = c - .22; lo[0] = -.44; hi[0] = .44; hi[1] = .46; bot = -.10 if bangs else -.16
        vol = [[c + bot * k, .24 * k, .06 * k, .28 * k, .10 * k], [c + (bot + .07) * k, .43 * k, .20 * k, .44 * k, .06 * k], [c + .12 * k, .475 * k, .28 * k, .49 * k, .03 * k], [c + .34 * k, .440 * k, .34 * k, .48 * k, .0], [c + .60 * k, .405 * k, .405 * k, .470 * k, .0], [c + .80 * k, .345 * k, .350 * k, .405 * k, .0], [c + .93 * k, .23 * k, .24 * k, .29 * k, .0], [c + 1.02 * k, .10 * k, .10 * k, .13 * k, .01 * k]]
        L = two([([(62, .74, .06), (64, .46, .09), (66, .20, .09), (72, .02, .09), (58, -.06 + (0 if bangs else -.04), .06)], [.07, .075, .075, .07, .012])]) if bangs else []
        if bangs: L += [([(a * .35 + 4, .90, .05), (a * .8 + 1, .76, .085), (a, zb, .060)], [.06, .085, .050]) for a, zb in ((-44, .58), (-30, .555), (-16, .56), (-2, .57), (11, .60))] + [([(14, .90, .05), (34, .78, .08), (54, .60, .08), (62, .40, .07)], [.06, .080, .070, .03])]
        else: L += [([(6, .93, .05), (30, .84, .10), (54, .66, .11), (64, .42, .10), (70, .16, .10), (84, -.02, .19)], [.06, .100, .090, .080, .085, .012]), ([(4, .93, .05), (-24, .85, .10), (-50, .68, .11), (-64, .44, .10), (-70, .16, .10), (-84, -.02, .19)], [.06, .100, .090, .080, .085, .012])]
        n = 9; curl = [(a, i) for i, a in enumerate(np.linspace(80, 280, n))]
        def fn(p):
            z = (p[..., 2] - c) / k; d = loft(p, vol, 0, power=2.1, cubic=True)
            face = smin(ellipsoid(p, [0, -.52 * k, c + .34 * k], [.330 * k, .44 * k, .52 * k]), ellipsoid(p, [0, -.42 * k, c - .10 * k], [.33 * k, .40 * k, .34 * k]), .1 * k); d = smax(d, -face, .04 * k)
            d = smax(d, -cone(p, [0, .012, c - .3 * k], [0, .01, c + .02 * k], h.b.neck[0] + .02, h.b.neck[1] + .02), .02 * k)
            d = smin(d, ellipsoid(sym(p), [.425 * k, .01 * k, c + .29 * k], [.100 * k, .150 * k, .175 * k]), .05 * k)
            a = np.arctan2(p[..., 0], -(p[..., 1] - .03 * k)); d = d - strands(h, p, .014, 22, 0) * ss(1.0, .6, z)
            for th, i in curl:
                s_ = 1 if th < 180 else -1; e = (i % 2) * .02; d = smin(d, tube(p, [rim(h, th, .42, .02), rim(h, th, .18, .055), rim(h, th + 3 * s_, bot + .08 + e, .075), rim(h, th + 7 * s_, bot - .015 + e, .050), rim(h, th + 12 * s_, bot - .055 + e, .085)], A([.05, .098, .104, .066, .012]) * k, .012, 3), .038 * k)
            return smin(d, locks(h, p, L, .040), .085 * k)
        tris = 7600
    elif style in ('topbun', 'granbun'):
        HL = [(0, .84), (30, .80), (50, .68), (66, .54), (80, .48), (100, .44), (125, .26), (150, .14), (180, .10)]; hi[2] += .16; hi[1] += .16
        if style == 'topbun':
            B = A([.02 * k, .10 * k, c + 1.10 * k]); rb = .205 * k
            L = [([(14, .90, .05), (-8, .80, .09), (-34, .66, .085), (-52, .52, .06)], [.06, .095, .080, .015]), ([(16, .90, .05), (32, .80, .08), (50, .66, .07), (58, .52, .05)], [.06, .075, .060, .012])] + two([([(64, .62, .05), (68, .40, .07), (72, .20, .10), (62, .08, .07)], [.045, .042, .036, .008])])
        else:
            B = A([0, .52 * k, c + .40 * k]); rb = .215 * k
            L = [([(6, .92, .05), (26, .86, .10), (52, .72, .10), (72, .56, .07), (100, .46, .05)], [.06, .095, .095, .075, .03]), ([(4, .92, .05), (-22, .87, .10), (-48, .74, .10), (-70, .57, .07), (-100, .46, .05)], [.06, .095, .095, .075, .03])]
        def fn(p):
            d = cap_hair(h, p, HL, .045, .03, .010, 26); d = smin(d, locks(h, p, L, .030), .045 * k); q = p - F(B); r = np.linalg.norm(q, axis=-1); a = np.arctan2(q[..., 0], q[..., 1 if style == 'topbun' else 2])
            return smin(d, r - rb - .012 * k * np.sin(a * 4 + r * 46), .03 * k)
        tris = 4600
    return [part(fn, lo, hi, 'hair', tris, .0066, weight='drape' if style in ('wavybob', 'momwave') else 'head', aoS=.75)]

# ------------------------------------------------------------------ hats. hat_plane tells the runtime which hair to hide
def tilt(h, zf, zb):
    """Height above a brim plane running from zf at the forehead to zb at the nape (head units)."""
    k = h.k; return lambda p: p[..., 2] - (h.b.chin + k * (zf + (zb - zf) * (p[..., 1] / k + .39) / .81))
HAT_PLANE = {'beanie': (.80, .28), 'beret': (.93, .64), 'cap': (.73, .49), 'straw': (.74, .60), 'guardcap': (.84, .58), 'caping': (.97, .90)}
def hat(b, h, style):
    k = h.k; c = b.chin; P = lambda x, y, z: A([x * k, y * k, c + z * k]); lo = [-.40, -.52, c + .1 * k]; hi = [.40, .52, b.H + .20]; H = lambda *a, **q: part(*a, **{'weight': 'head', **q})
    if style == 'beanie':
        T = tilt(h, *HAT_PLANE['beanie'])
        def dome(p, inf):
            d = h.skull(p, inf * k); d = smin(d, ellipsoid(p, P(0, .13, .74), [(.345 + inf) * k, (.36 + inf) * k, (.40 + inf) * k]), .08 * k); return d - .055 * k * ss(-.05, -.30, p[..., 1] / k)
        a = lambda p: np.arctan2(p[..., 0], -(p[..., 1] - .1 * k))
        top = lambda p: smax(dome(p, .125) - .005 * k * np.sin(a(p) * 26), -(T(p) - .05 * k), .01)
        brim = lambda p: smax(dome(p, .184) - .003 * k * np.sin(a(p) * 26) * ss(.098, .05, np.abs(T(p) / k - .085)), np.abs(T(p) - .085 * k) - .098 * k, .060 * k)
        return [H(top, lo, hi, 'cloth', 1500, .009), H(brim, lo, hi, 'cloth', 2800, .0075)] + emblem(brim, P(0, 0, .80), [.58, -1, .10], CAT, 'head', 1.25)
    if style == 'beret':
        th = np.radians(24); R = np.array([[1, 0, 0], [0, np.cos(th), -np.sin(th)], [0, np.sin(th), np.cos(th)]]).T
        def fn(p):
            d = ellipsoid(p, P(0, .10, .90), [.455 * k, .52 * k, .225 * k], R); d = smin(d, ellipsoid(p, P(0, .06, .84), [.43 * k, .475 * k, .19 * k], R), .06 * k); q = (p - F(P(0, .10, .90))) @ F(R)
            return d - .004 * k * np.cos(np.arctan2(q[..., 0], q[..., 1]) * 9)
        if b.kind == 'masc': return [H(fn, lo, hi, 'cloth', 1600, .009)]
        q0, n, u, v = surf(fn, P(0, .1, .9), [.95, -.62, -.18]); bow = lambda p: np.min([ellipsoid(p, q0 + n * .012 + A(dv), r, None) for dv, r in (([.018, 0, -.048], [.030, .016, .020]), ([.050, .01, -.040], [.026, .014, .022]), ([.022, .004, -.088], [.014, .010, .034]), ([.046, .012, -.080], [.013, .010, .030]))], 0)
        return [H(fn, lo, hi, 'cloth', 1700, .010), H(lambda p: sphere(p, P(0, .20, 1.115), .018 * k * 1.4), P(-.06, .1, 1.05), P(.06, .3, 1.2), 'cloth', 60, .005), H(bow, q0 - .13, q0 + .10, 'c_gingham', 300, .005)] + emblem(fn, P(0, .1, .9), [.95, -.70, -.10], daisy(0, 0, .050), 'head')
    if style == 'caping':
        ax = P(0, .02, 1.36); f = lambda p: smax(np.abs((p[..., 2] - ax[2]) + np.sqrt((p[..., 0] - ax[0]) ** 2 + (p[..., 1] - ax[1]) ** 2 + .0012) * .68) * .83 - .010 - .0022 * np.sin(np.sqrt(p[..., 0] ** 2 + (p[..., 1] - ax[1]) ** 2) * 190), np.sqrt((p[..., 0] - ax[0]) ** 2 + (p[..., 1] - ax[1]) ** 2) - .78 * k, .014)
        return [H(f, [-.56, -.56, c + .7 * k], [.56, .58, c + 1.5 * k], 'cloth', 1100, .0095)]
    if style == 'guardcap':
        T = tilt(h, .84, .58); a = lambda p: np.arctan2(p[..., 0], -p[..., 1]); bandf = lambda p: smax(np.abs(h.skull(p, .100 * k)) - .030 * k, np.abs(T(p) - .06 * k) - .075 * k, .02 * k)
        th = np.radians(17.8); R = np.array([[1, 0, 0], [0, np.cos(th), -np.sin(th)], [0, np.sin(th), np.cos(th)]]).T; crown = lambda p: smin(ellipsoid(p, P(0, .02, .96), [.520 * k, .535 * k, .130 * k], R), ellipsoid(p, P(0, .02, .86), [.440 * k, .470 * k, .20 * k], R), .05 * k) if True else 0; vis = lambda p: smax(np.abs(p[..., 2] - P(0, 0, .805)[2] + .75 * p[..., 0] ** 2 - .25 * (p[..., 1] + .37 * k)) - .012, np.maximum(np.sqrt((p[..., 0] / (.37 * k)) ** 2 + ((p[..., 1] + .32 * k) / (.30 * k)) ** 2) * .15 - .15, p[..., 1] + .30 * k), .010)
        return [H(crown, lo, hi, 'cloth', 700, .009), H(bandf, lo, hi, 'accent', 560, .008), H(vis, [-.3, -.46, c + .6 * k], [.3, -.1, c + .95 * k], 'c_dark', 320, .0065)] + emblem(crown, P(0, 0, 1.0), [0, -1, .12], [('c_gold', 0, 0, .034, .038, .002, .009), ('c_red', 0, .002, .017, .019, .010, .006)], 'head')
    if style == 'cap':
        T = tilt(h, .79, .48); a = lambda p: np.arctan2(p[..., 0], -p[..., 1])
        dome = lambda p: smax(smin(h.skull(p, .085 * k), ellipsoid(p, P(0, .02, .74), [.415 * k, .45 * k, .40 * k]), .05 * k) - .050 * k * ss(-.05, -.30, p[..., 1] / k) + .005 * k * np.exp(-((((a(p) / (np.pi / 3)) + .5) % 1 - .5) / .03) ** 2), -(T(p) - .0 * k), .012)
        def visor(p):
            q = p - F(P(0, -.37, .785)); z = q[..., 2] + .22 * q[..., 1] * 0 + 1.0 * q[..., 0] ** 2 - .16 * np.minimum(q[..., 1], 0) * -1; r = np.sqrt((q[..., 0] / (.40 * k)) ** 2 + (q[..., 1] / (.40 * k)) ** 2) - 1
            return smax(smax(np.abs(z) - .018 * k, r * .36 * k, .02 * k), q[..., 1] - .10 * k, .01)
        return [H(dome, lo, hi, 'cloth', 1500, .009), H(visor, lo, hi, 'cloth', 420, .008)] + emblem(dome, P(0, 0, .90), [0, -1, .28], CHICK, 'head', 1.5)
    if style == 'straw':
        T = tilt(h, *HAT_PLANE['straw']); O = P(0, .02, .69)
        def rr(p): q = p - F(O); return np.sqrt((q[..., 0] / k) ** 2 * 1.44 / 1.08 + (q[..., 1] / k) ** 2)
        crown = lambda p: smax(smin(h.skull(p, .085 * k), ellipsoid(p, P(0, .02, .78), [.40 * k, .43 * k, .36 * k]), .05 * k) - .006 * k * np.sin(T(p) / k * 75), -T(p), .012)
        brim = lambda p: smax(np.abs(T(p) + .10 * k * ss(.45, .78, rr(p)) + .02 * k * np.cos(np.arctan2(p[..., 0], p[..., 1]) * 2)) - .020 * k - .005 * k * np.sin(rr(p) * 75), (rr(p) - .80) * k, .03 * k)
        band = lambda p: np.maximum(np.abs(crown(p) - .004 * k) - .018 * k, np.abs(T(p) - .085 * k) - .052 * k)
        lf = [H(lambda p, R=R, cc=cc: ellipsoid(p, cc, [.052, .012, .026], R), cc - .07, cc + .07, 'c_green', 70, .005) for cc, R in (lambda q, n, u, v: [(q + n * .02 + v * .04 + u * .02, np.stack([unit(u * .5 + v), n, unit(v * -.5 + u)], 1)), (q + n * .02 + v * .005 + u * .045, np.stack([unit(u + v * .25), n, unit(v - u * .25)], 1)), (q + n * .02 + v * .02 - u * .03, np.stack([unit(-u + v * .7), n, unit(v + u * .7)], 1))])(*surf(crown, P(0, 0, .80), [.9, -.75, .05]))]
        return [H(crown, lo, hi, 'cloth', 900, .009), H(brim, [-.50, -.60, c + .2 * k], [.50, .62, b.H], 'cloth', 900, .010), H(band, lo, hi, 'c_brown', 420, .008)] + lf
    if style == 'bandana':
        zz = lambda p: (p[..., 2] - c) / k
        g = lambda p: (p[..., 1] / k + .155 - .36 * ss(.95, .15, zz(p))) * .92 + .0 * zz(p); half = lambda p: .052 + .040 * ss(.35, .85, zz(p))
        base = lambda p: smin(h.skull(p, (.092 - .13 * ss(.42, .16, zz(p))) * k), ellipsoid(p, P(0, -.02, .60), [.420 * k, .43 * k, .505 * k]) + .10 * k * ss(.60, .30, zz(p)), .10 * k)
        fn = lambda p: smax(base(p) + .022 * k * (g(p) / half(p)) ** 2 + .004 * k * np.sin(g(p) * 75 + np.sin(zz(p) * 5)), (np.abs(g(p)) - half(p)) * k, .030 * k)
        kn = lambda p: smin(ellipsoid(p, P(0, -.17, 1.085), [.062 * k, .055 * k, .055 * k]), smin(tube(p, [P(0, -.17, 1.09), P(-.08, -.175, 1.15), P(-.165, -.185, 1.175), P(-.205, -.19, 1.160)], A([.026, .052, .056, .020]) * k, .01, 3), tube(p, [P(0, -.17, 1.09), P(.08, -.175, 1.155), P(.165, -.185, 1.185), P(.205, -.19, 1.170)], A([.026, .052, .056, .020]) * k, .01, 3), .004), .010)
        return [H(fn, lo, hi, 'cloth', 2200, .0075), H(kn, P(-.3, -.35, .95), P(.3, -.05, 1.32), 'cloth', 460, .006)]
    if style == 'toga':      # graduation cap: a snug base, a square board, a button and a tassel
        T = tilt(h, .80, .52); base_ = lambda p: smax(smin(h.skull(p, .115 * k), ellipsoid(p, P(0, .02, .74), [.43 * k, .465 * k, .38 * k]), .05 * k), -T(p), .014); O = P(0, .03, 1.135); th = np.radians(13); R1 = np.array([[1, 0, 0], [0, np.cos(th), -np.sin(th)], [0, np.sin(th), np.cos(th)]]); a = np.pi / 4; R2 = np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]]); Rb = R1 @ R2
        board = lambda p: box(p, O, (.40 * k, .40 * k, .020), Rb, .012); band = lambda p: smax(np.abs(base_(p)) - .008, np.abs(T(p) - .045 * k) - .030 * k, .005)
        e = O + Rb @ A([.0, -.40 * k, .020]) * .0 + R1 @ A([.40 * k, -.10 * k, .022]); c0 = O + R1 @ A([0, 0, .026]); cord = lambda p: chain(p, [c0, c0 * .5 + e * .5 + A([0, 0, .006]), e, e + A([.014, 0, -.030]), e + A([.016, 0, -.095])], [.0065] * 5, .004); tas = lambda p: cone(p, e + A([.016, 0, -.095]), e + A([.017, -.002, -.185]), .012, .021) - .002 * np.sin(np.arctan2(p[..., 1] - e[1], p[..., 0] - e[0] - .016) * 9)
        return [H(base_, lo, hi, 'cloth', 900, .009), H(board, O - .42, O + .42, 'cloth', 260, .0085), H(band, lo, hi, 'accent', 360, .0075), H(lambda p: sphere(p, c0, .018), c0 - .03, c0 + .03, 'c_gold', 60, .005), H(cord, c0 - .32, c0 + .32, 'c_gold', 260, .0045), H(tas, e - .26, e + .08, 'c_gold', 260, .0050)]
    if style == 'flower': return emblem(lambda p: h.skull(p, .10 * k), P(0, 0, .66), [1, .10, .35], [(m if m != 'c_white' else 'c_yellow', *r) if m == 'c_white' else ('c_orange', *r) for m, *r in daisy(0, 0, .062)], 'head')

# ------------------------------------------------------------------ layered outfits
def shells(b):
    s = b.s
    def cloth(p, ti, ai, hemz=.87, fl=.018, puff=0):
        z = p[..., 2]; al = armlen(b, p); d = torso(b, p, ti) - fl * ss(1.12 * s, .90 * s, z); a = arm(b, p, ai) - puff * np.exp(-((al - .255 * s) / .085) ** 2) - .006 * ss(.02, .12, al); return smin(d, a, .045)
    return cloth
def top(b, h, style):
    s = b.s; m = b.kind == 'masc'; J = b.J; al = lambda p: armlen(b, p); C = shells(b); lo = [-.60, -.30, .84 * s]; hi = [.60, .30, 1.53 * s]; X = lambda p: np.abs(p[..., 0]); front = lambda p: p[..., 1] < .0
    fold = lambda p, amp: amp * (wave(p * F([1, 1, 2.2]), 30, 11) + .5 * wave(p, 55, 5)) * (.4 + np.exp(-((al(p) - .20 * s) / .06) ** 2) + np.exp(-((p[..., 2] - .98 * s) / .06) ** 2) * (al(p) < 0))
    neck = lambda r, dip=0.: (lambda p: -np.where(p[..., 2] > 1.28 * s, np.maximum((np.sqrt(p[..., 0] ** 2 + (p[..., 1] - .014) ** 2) / r - 1) * .05, (1.412 - dip * 1.) * s - .018 - p[..., 2]), 1.))
    hemf = lambda z: (lambda p: np.where(al(p) < .02, z * s - p[..., 2], -1.)); cuff = lambda n: (lambda p: al(p) - n * s); g = lambda f: (lambda p: f(p))
    def hood(p):
        d = chain(p, [A([-.092, .02, 1.425 * s]), A([-.064, .118, 1.418 * s]), A([0, .150, 1.395 * s]), A([.064, .118, 1.418 * s]), A([.092, .02, 1.425 * s])], [.034, .050, .060, .050, .034], .03)
        d = smin(d, chain(p, [A([-.092, .02, 1.425 * s]), A([-.060, -.070, 1.385 * s]), A([0, -.108, 1.335 * s]), A([.060, -.070, 1.385 * s]), A([.092, .02, 1.425 * s])], [.034, .028, .020, .028, .034], .02), .02)
        return smax(d, -cone(p, [0, .012, 1.34 * s], [0, -.004, 1.62 * s], b.neck[0] + .008, b.neck[0] + .040), .012)
    def rolled(fn0, n, r, mat, inf=.012): f = lambda p: smax(np.abs(fn0(p) - inf) - .010, np.abs(al(p) - n * s) - r, .012); return part(f, lo, hi, mat, 420, .0065)
    def pocket(fn0, cx, cz, w, hh, t=.006, back=False, both=True): return lambda p: smax(smax(np.abs(fn0(p) - t * .5) - t, np.abs((X(p) if both else p[..., 0]) - cx) - w, .006), smax(np.abs(p[..., 2] - cz * s) - hh, p[..., 1] * (-1 if back else 1), .004), .006)
    def buttons(fn0, xs, zs, mat='c_brown', r=.010): return sum([emblem(fn0, [x, .0, z * s], [0, -1, 0], [(mat, 0, 0, r, r, .001, .005)]) for x, z in zip(xs, zs)], [])
    def collar(fn0, nr, mat, uv=False, w=.040):
        def f(p):
            r = np.sqrt(p[..., 0] ** 2 + (p[..., 1] - .014) ** 2) - nr; e = np.minimum(r, np.where(p[..., 1] < 0, X(p) - .004, 1.)); fr = np.exp(-((X(p) - .045) / .03) ** 2) * (p[..., 1] < 0)
            return smax(np.abs(fn0(p) - .011 - .010 * (1 - ss(0, .02, e))) - .0045, np.maximum(np.maximum(e - w - .014 * fr, -.002 - e), 1.335 * s - p[..., 2]), .005)
        return part(f, [-.16, -.20, 1.31 * s], [.16, .17, 1.53 * s], mat, 420, .0045, uv=uv)
    if style == 'jacket':
        inner = lambda p: C(p, .010, .002, fl=.016); outer = lambda p: C(p, .030, .024, fl=.022) - fold(p, .0028)
        opening = lambda p: np.where(front(p), .052 + .02 * ss(1.2 * s, 1.36 * s, p[..., 2]) - X(p), -1.)
        P = [part(inner, lo, hi, 'inner', 520, .0075, [neck(b.neck[0] + .012), lambda p: al(p) - .03, hemf(.862)], .012), part(outer, lo, hi, 'cloth', 1150, .0072, [neck(b.neck[0] + .018, .02), cuff(.300), hemf(.905), opening], .014, bands=[lambda p: np.where(al(p) < 0, p[..., 2] - .93 * s, 1.)]), rolled(outer, .292, .034, 'cloth', .010), part(hood, [-.18, -.18, 1.28 * s], [.18, .26, 1.53 * s], 'inner', 620, .0065)]
        P += [part(pocket(outer, .086, 1.25, .034, .030), lo, hi, 'accent', 260, .0050), part(pocket(outer, .125, 1.045, .042, .052), lo, hi, 'accent', 300, .0050)] + buttons(outer, [.066] * 4, [1.27, 1.18, 1.09, 1.0])
        P += emblem(outer, J['upperarm'] + ARM * .11, [1, 0, .75], [('c_peach', 0, 0, .026, .017, 0, .006)])
        return P
    if style == 'pinafore':
        knit = lambda p: C(p, .008, .012, fl=.0, puff=.034) + .010 * ss(.27 * s, .335 * s, armlen(b, p)) - .0022 * np.sin(np.arctan2(p[..., 0], p[..., 1]) * 20 + p[..., 2] * 30)
        prof = [[.42 * s, .276, .226, .226, .008], [.66 * s, .246, .202, .202, .008], [.86 * s, .216, .176, .176, .008], [1.0 * s, .196, .162, .158, .008], [1.06 * s, .186, .158, .150, .008], [1.2 * s, .164, .144, .134, .009], [1.32 * s, .142, .124, .120, .010]]
        dress = lambda p: loft(p, prof, .010, power=2.25) - .010 * ss(1.03 * s, 1.09 * s, p[..., 2]) - .004 * np.sin(np.arctan2(p[..., 0], -p[..., 1]) * 6) * ss(.95 * s, .6 * s, p[..., 2])
        bib = lambda p: np.where(p[..., 2] > 1.06 * s, np.maximum(p[..., 2] - np.where(front(p), 1.265, 1.30) * s, X(p) - (.140 - .20 * np.maximum(p[..., 2] - 1.06 * s, 0))), -1.)
        strap = lambda p: smax(smax(np.abs(smin(smin(torso(b, p, .022), dress(p), .02), knit(p), .02) - .004) - .010, np.abs(X(p) - .080 + .10 * np.maximum(p[..., 2] - 1.25 * s, 0)) - .017, .006), 1.235 * s - p[..., 2], .006)
        wb = lambda p: smax(np.abs(dress(p) - .004) - .008, np.abs(p[..., 2] - 1.055 * s) - .017, .006); seam = lambda p: smax(np.abs(dress(p)) - .004, np.maximum(np.abs(p[..., 0]) - .0035, np.maximum(p[..., 2] - 1.04 * s, p[..., 1])), .003)
        return [part(knit, lo, hi, 'pat_knit', 1050, .0072, [neck(b.neck[0] + .010), cuff(.345), hemf(1.048)], .010, uv=True), part(dress, [-.31, -.27, .46 * s], [.31, .27, 1.34 * s], 'cloth', 1000, .0078, [lambda p: .545 * s - p[..., 2], bib], .014, 'skirt', bands=[lambda p: p[..., 2] - .568 * s]),
                part(strap, [-.16, -.22, 1.2 * s], [.16, .22, 1.49 * s], 'cloth', 620, .0052), part(wb, [-.24, -.22, 1.0 * s], [.24, .22, 1.1 * s], 'accent', 360, .0062), part(seam, [-.02, -.27, .54 * s], [.02, 0, 1.05 * s], 'accent', 120, .0045, weight='skirt'), part(pocket(dress, .125, .885, .040, .046), [-.28, -.26, .8 * s], [.28, 0, .96 * s], 'accent', 260, .0052, weight='skirt'),
                part(pocket(dress, 0, 1.175, .055, .034, both=False), [-.1, -.2, 1.1 * s], [.1, 0, 1.24 * s], 'accent', 150, .0052), collar(knit, b.neck[0] + .012, 'inner', w=.034), rolled(knit, .336, .016, 'inner', .003)] + buttons(strap, [-.078, .078], [1.262, 1.262], 'c_brown', .013)
    if style in ('rolled', 'flannel'):
        mt = 'pat_plaid' if style == 'flannel' else 'cloth'; uv = style == 'flannel'; fn = lambda p: C(p, .012, .016, fl=.016) - fold(p, .0022); lb = .285 if uv else .215
        vee = lambda p: -np.where(p[..., 2] > 1.30 * s, np.minimum(np.maximum((np.sqrt(p[..., 0] ** 2 + (p[..., 1] - .014) ** 2) / (b.neck[0] + .012) - 1) * .05, -.02), np.where(front(p), X(p) - np.clip((p[..., 2] - 1.315 * s) * .5, 0, 1), 1.)), 1.)
        pl = lambda p: smax(smax(np.abs(fn(p) - .002) - .004, np.abs(p[..., 0]) - .014, .004), np.maximum(p[..., 1], np.maximum(p[..., 2] - 1.318 * s, .88 * s - p[..., 2])), .003)
        P = [part(fn, lo, hi, mt, 1050, .0072, [vee, cuff(lb), hemf(.868)], .012, uv=uv), rolled(fn, lb - .012, .026, 'accent' if not uv else 'cloth', .008), collar(fn, b.neck[0] + .013, mt if uv else 'cloth', uv), part(pl, [-.03, -.24, .85 * s], [.03, 0, 1.34 * s], mt if uv else 'cloth', 110, .0055, uv=uv)]
        if uv: P.append(part(pocket(fn, .085, 1.215, .034, .034), lo, hi, 'cloth', 240, .0052))
        return P + buttons(pl, [0] * 5, [1.28, 1.19, 1.10, 1.01, .92], 'button', .009)
    if style == 'sweater':
        fn = lambda p: C(p, .017, .017, puff=.020) - .0026 * np.sin(np.arctan2(p[..., 0], p[..., 1]) * 18 + 2 * np.sin(p[..., 2] * 60))
        return [part(fn, lo, hi, 'pat_knit', 1150, .0072, [neck(b.neck[0] + .014), cuff(.355), hemf(.90)], .012, uv=True), rolled(fn, .340, .022, 'cloth', .002), part(lambda p: smax(np.abs(fn(p) - .004) - .008, np.abs(np.sqrt(p[..., 0] ** 2 + (p[..., 1] - .014) ** 2) - b.neck[0] - .024) - .012, .006), [-.15, -.15, 1.33 * s], [.15, .15, 1.50 * s], 'cloth', 260, .0055)]
    if style == 'guard':
        fn = lambda p: C(p, .013, .017, fl=.012) - fold(p, .0016); belt = lambda p: smax(np.abs(fn(p) - .006) - .009, np.maximum(np.abs(p[..., 2] - .955 * s) - .020, al(p)), .006)
        ep = lambda p: smax(smax(np.abs(fn(p) - .008) - .006, np.abs(p[..., 1] - .012) - .024, .005), np.maximum(np.maximum(.088 - X(p), X(p) - .172), 1.30 * s - p[..., 2]), .005)
        P = [part(fn, lo, hi, 'cloth', 1050, .0072, [neck(b.neck[0] + .012), cuff(.215), hemf(.875)], .012), rolled(fn, .205, .016, 'accent', .004), collar(fn, b.neck[0] + .013, 'cloth'), part(belt, [-.24, -.24, .9 * s], [.24, .24, 1.02 * s], 'c_dark', 380, .0062), part(ep, [-.22, -.1, 1.25 * s], [.22, .1, 1.5 * s], 'accent', 200, .0055), part(pocket(fn, .085, 1.195, .034, .030), lo, hi, 'accent', 220, .0052)]
        return P + buttons(fn, [0] * 3, [1.27, 1.16, 1.05], 'c_gold', .009) + emblem(belt, [0, 0, .955 * s], [0, -1, 0], [('c_gold', 0, 0, .026, .020, .002, .007)]) + emblem(fn, [.088, 0, 1.262 * s], [.2, -1, 0], [('c_gold', 0, 0, .017, .020, .001, .006)])
    if style == 'school':
        fn = lambda p: C(p, .013, .017, fl=.012) - fold(p, .0016); tie = lambda p: smax(smax(np.abs(fn(p) - .008) - .007, np.abs(p[..., 0]) - np.interp(p[..., 2], [1.10 * s, 1.145 * s, 1.30 * s, 1.315 * s, 1.36 * s], [.004, .028, .013, .019, .024]).astype(F), .004), np.maximum(p[..., 1], np.maximum(p[..., 2] - 1.352 * s, 1.10 * s - p[..., 2])), .004)
        return [part(fn, lo, hi, 'cloth', 1000, .0072, [neck(b.neck[0] + .012), cuff(.195), hemf(.905)], .012), collar(fn, b.neck[0] + .013, 'cloth', w=.046), part(tie, [-.05, -.25, 1.08 * s], [.05, 0, 1.38 * s], 'accent', 220, .0048), part(pocket(fn, .085, 1.20, .032, .032, both=False), lo, hi, 'accent', 120, .0050)]
    if style == 'blazer':
        inner = lambda p: C(p, .010, .002, fl=.012); outer = lambda p: C(p, .026, .020, fl=.024) - fold(p, .0016)
        vee = lambda z: np.clip((z - 1.10 * s) * .42, 0, .1); opn = lambda p: np.where(front(p), .004 + vee(p[..., 2]) + .10 * np.clip(.96 * s - p[..., 2], 0, .1) - X(p), -1.)
        lap = lambda p: smax(smax(np.abs(outer(p) - .008) - .0055, np.abs(X(p) - .028 - vee(p[..., 2])) - (.012 + .022 * ss(1.12 * s, 1.27 * s, p[..., 2]) * ss(1.40 * s, 1.30 * s, p[..., 2])), .005), np.maximum(p[..., 1], np.maximum(1.115 * s - p[..., 2], p[..., 2] - 1.40 * s)), .005)
        coll = lambda p: smax(np.abs(outer(p) - .008) - .006, np.maximum(np.abs(np.sqrt(p[..., 0] ** 2 + (p[..., 1] - .014) ** 2) - b.neck[0] - .034) - .018, np.maximum(-.055 - p[..., 1], 1.33 * s - p[..., 2])), .005)
        return [part(inner, lo, hi, 'inner', 480, .0075, [neck(b.neck[0] + .010), lambda p: al(p) - .03, hemf(.90)], .012), collar(inner, b.neck[0] + .012, 'inner', w=.034), part(outer, lo, hi, 'cloth', 1150, .0072, [neck(b.neck[0] + .018, .02), cuff(.345), hemf(.835), opn], .014), part(lap, lo, hi, 'accent', 460, .0052), part(coll, [-.2, -.12, 1.3 * s], [.2, .2, 1.54 * s], 'accent', 300, .0055),
                part(pocket(outer, .125, 1.0, .036, .012), lo, hi, 'accent', 160, .0050)] + buttons(outer, [.018, .018], [1.075, .985], 'c_gold', .010)
    if style == 'uniform':
        shirt = lambda p: C(p, .012, .016, fl=.012) - fold(p, .0018); vest = lambda p: C(p, .026, -.05, fl=.016)
        opn = lambda p: np.where(front(p), np.clip((p[..., 2] - 1.16 * s) * .46, -.01, .1) - X(p), -1.); armh = lambda p: X(p) - (.150 - .10 * np.clip(p[..., 2] - 1.22 * s, 0, 1))
        tie = lambda p: smax(smax(np.abs(shirt(p) - .010) - .007, np.abs(p[..., 0]) - np.interp(p[..., 2], [1.0 * s, 1.05 * s, 1.30 * s, 1.315 * s, 1.36 * s], [.004, .024, .012, .017, .022]).astype(F), .004), np.maximum(p[..., 1], np.maximum(p[..., 2] - 1.352 * s, 1.12 * s - p[..., 2])), .004)
        return [part(shirt, lo, hi, 'inner', 1000, .0072, [neck(b.neck[0] + .010), cuff(.215), hemf(.92)], .012), rolled(shirt, .205, .024, 'inner', .008), collar(shirt, b.neck[0] + .013, 'inner'), part(vest, lo, hi, 'cloth', 700, .0072, [neck(b.neck[0] + .030), hemf(.872), opn, armh], .012), part(tie, [-.05, -.25, 1.1 * s], [.05, .0, 1.38 * s], 'accent', 200, .0048), part(pocket(vest, .100, 1.0, .036, .010), lo, hi, 'accent', 140, .0050)] + buttons(vest, [0] * 3, [1.12, 1.03, .945], 'c_gold', .009)
    if style == 'blouse':
        fn = lambda p: C(p, .012, .014, fl=.024, puff=.030) - fold(p, .002); bow = A([0, -.128, 1.325 * s]); kn = lambda p: np.min([ellipsoid(p, bow, [.014, .013, .014]), ellipsoid(sym(p), bow + A([.036, 0, .008]), [.032, .012, .020]), cone(sym(p), bow, bow + A([.026, -.014, -.085]), .008, .016)], 0)
        return [part(fn, lo, hi, 'cloth', 1050, .0072, [neck(b.neck[0] + .012), cuff(.315), hemf(.885)], .012), rolled(fn, .305, .013, 'accent', .0), collar(fn, b.neck[0] + .013, 'cloth', w=.046), part(kn, [-.11, -.2, 1.2 * s], [.11, -.08, 1.38 * s], 'accent', 340, .0045)]
    if style == 'dress':
        slv = lambda p: C(p, .010, .016, fl=.0, puff=0) - .024 * np.exp(-((al(p) - .10 * s) / .06) ** 2)
        prof = [[.42 * s, .290, .240, .240, .008], [.66 * s, .252, .206, .206, .008], [.88 * s, .206, .166, .166, .008], [1.03 * s, .178, .142, .140, .008], [1.2 * s, .164, .140, .132, .009], [1.32 * s, .142, .122, .118, .010], [1.42 * s, .09, .09, .09, .01]]
        skirt = lambda p: loft(p, prof, .006, power=2.25) - .008 * np.sin(np.arctan2(p[..., 0], -p[..., 1]) * 11) * ss(.95 * s, .6 * s, p[..., 2]); fn = lambda p: np.where(p[..., 2] > 1.05 * s, smin(skirt(p), slv(p), .03), skirt(p))
        wb = lambda p: smax(np.abs(skirt(p) - .004) - .008, np.abs(p[..., 2] - 1.035 * s) - .015, .006)
        return [part(fn, [-.52, -.29, .48 * s], [.52, .29, 1.53 * s], 'pat_floral', 1700, .0076, [neck(b.neck[0] + .012), cuff(.170), lambda p: .53 * s - p[..., 2]], .014, 'skirt', uv=True), rolled(slv, .160, .011, 'accent', .004), part(wb, [-.24, -.22, .98 * s], [.24, .22, 1.09 * s], 'accent', 360, .0062), collar(slv, b.neck[0] + .013, 'accent', w=.046)] + buttons(skirt, [0, 0], [1.24, 1.14], 'c_white', .009)
    if style in ('cardigan', 'grancardi'):
        k_ = style == 'cardigan'; inner = lambda p: C(p, .010, .002, fl=.014); outer = lambda p: C(p, .028, .022, fl=.026, puff=.010) - fold(p, .002)
        opn = lambda p: np.where(front(p), (.050 + .05 * ss(1.18 * s, 1.36 * s, p[..., 2])) - X(p), -1.); edge = lambda p: smax(np.abs(outer(p) - .003) - .009, np.maximum(np.where(front(p), np.abs(X(p) - .058 - .05 * ss(1.18 * s, 1.36 * s, p[..., 2])) - .013, np.abs(p[..., 2] - 1.405 * s) - .014), np.maximum(.855 * s - p[..., 2], al(p))), .005)
        P = [part(inner, lo, hi, 'inner', 480, .0075, [neck(b.neck[0] + .012), lambda p: al(p) - .03, hemf(.868)], .012), part(outer, lo, hi, 'pat_isle' if k_ else 'pat_knit', 1100, .0072, [neck(b.neck[0] + .020, .02), cuff(.340), hemf(.845), opn], .014, uv=True), part(edge, lo, hi, 'cloth', 420, .0065), rolled(outer, .328, .018, 'cloth', .004)] + buttons(edge, [.060] * 4, [1.19, 1.10, 1.01, .92], 'c_gold', .012)
        if not k_:
            P += [collar(inner, b.neck[0] + .012, 'inner', w=.044)]
            for sx in (-1, 1): P += emblem(outer, [sx * .105, 0, 1.16 * s], [sx * .55, -1, 0], daisy(0, 0, .034) + daisy(sx * .032, -.050, .026) + daisy(-sx * .012, -.082, .022) + [('c_green', sx * .010, -.036, .006, .030, 0, .003), ('c_green', -sx * .018, -.045, .013, .007, 0, .003)])
        else: P += buttons(inner, [0, 0, 0], [1.24, 1.12, 1.0], 'c_dark', .007)
        return P

def gown(b):
    """Graduation gown: wide bell sleeves, a flared hem and a satin stole."""
    s = b.s; C = shells(b); X = lambda p: np.abs(p[..., 0]); al = lambda p: armlen(b, p); lo = [-.62, -.34, .30 * s]; hi = [.62, .34, 1.53 * s]
    prof = [[.34 * s, .300, .256, .250, .008], [.60 * s, .272, .232, .228, .008], [.86 * s, .244, .206, .202, .008], [1.05 * s, .220, .186, .178, .008], [1.2 * s, .186, .166, .154, .009], [1.32 * s, .150, .136, .128, .010]]
    fn = lambda p: smin(C(p, .046, .040, fl=.010) - .034 * ss(.12 * s, .34 * s, al(p)), loft(p, prof, .010, power=2.2) - .007 * np.sin(np.arctan2(p[..., 0], -p[..., 1]) * 9) * ss(1.1 * s, .5 * s, p[..., 2]), .05)
    neck = lambda p: -np.where(p[..., 2] > 1.28 * s, np.minimum(np.maximum((np.sqrt(p[..., 0] ** 2 + (p[..., 1] - .014) ** 2) / (b.neck[0] + .020) - 1) * .05, 1.400 * s - p[..., 2]), np.where(p[..., 1] < 0, X(p) - np.clip((p[..., 2] - 1.24 * s) * .42, 0, 1), 1.)), 1.)
    st = lambda p: smax(smax(np.abs(fn(p) - .006) - .0075, np.where(p[..., 1] < .03, np.abs(X(p) - .088 + .16 * np.maximum(p[..., 2] - 1.24 * s, 0)) - .036, np.abs(p[..., 2] - 1.385 * s + .25 * X(p)) - .036), .006), np.maximum(np.where(p[..., 1] < .03, .74 * s - p[..., 2], -1.), al(p) - .02), .006)
    return [part(fn, lo, hi, 'cloth', 1700, .0082, [neck, lambda p: al(p) - .335 * s, lambda p: np.where(al(p) < .02, .385 * s - p[..., 2], -1.)], .016, 'skirt'), part(st, [-.30, -.34, .70 * s], [.30, .30, 1.53 * s], 'c_yellow', 900, .0062, weight='skirt')]
def over(b, h, style):
    """Aprons worn over a top."""
    if style == 'toga': return gown(b)
    s = b.s; C = shells(b); X = lambda p: np.abs(p[..., 0]); body = lambda p: C(p, .026, -.03, fl=.024); zb = {'store': .80, 'cafe': .74, 'floral': .60}[style] * s
    prof = [[.50 * s, .252, .212, .212, .008], [.72 * s, .236, .196, .196, .008], [.90 * s, .216, .178, .176, .008], [1.02 * s, .204, .170, .166, .008], [1.12 * s, .190, .164, .152, .008], [1.22 * s, .174, .154, .142, .009], [1.33 * s, .150, .128, .126, .010]]
    sk = lambda p: loft(p, prof, .010, power=2.25) - .003 * np.sin(p[..., 0] * 60) * ss(1.0 * s, .7 * s, p[..., 2]); pat = 'pat_floral' if style == 'floral' else 'cloth'; uv = style == 'floral'
    side = lambda p: np.where(p[..., 2] > 1.05 * s, X(p) - (.150 - .28 * np.maximum(p[..., 2] - 1.05 * s, 0)), p[..., 1] - .075)
    fn = lambda p: smax(smax(np.abs(sk(p)) - .0065, np.maximum(side(p), p[..., 1] - .085), .006), np.maximum(p[..., 2] - 1.27 * s, zb - p[..., 2]), .008)
    strap = lambda p: smax(smax(np.abs(smin(torso(b, p, .030), sk(p), .02) - .003) - .0075, np.where(p[..., 1] < .02, np.abs(X(p) - .078) - .016, np.abs(X(p) - np.clip((p[..., 2] - 1.10 * s) * .42, 0, .1)) - .015), .005), np.maximum(1.245 * s - p[..., 2], -1) * (p[..., 1] < .02) + np.where(p[..., 1] < .02, 0, np.maximum(1.075 * s - p[..., 2], -1)), .005)
    band = lambda p: smax(np.abs(sk(p) - .004) - .008, np.abs(p[..., 2] - 1.055 * s) - .016, .005)
    pk = lambda p: smax(smax(np.abs(sk(p) - .010) - .006, np.abs(X(p) - .078) - .060, .006), np.maximum(np.abs(p[..., 2] - .925 * s) - .055, p[..., 1]), .006)
    B = A([0, .182, 1.055 * s]); bow = lambda p: np.min([ellipsoid(sym(p), B + A([.052, .006, .012]), [.050, .016, .026]), sphere(p, B, .017), cone(sym(p), B, B + A([.036, .012, -.105]), .009, .020)], 0)
    P = [part(fn, [-.29, -.26, zb - .02], [.29, .13, 1.3 * s], pat, 900, .0070, uv=uv, weight='skirt' if style == 'floral' else 'body'), part(strap, [-.17, -.21, 1.05 * s], [.17, .22, 1.48 * s], 'accent' if style != 'floral' else 'cloth', 460, .0055), part(band, [-.24, -.22, 1.02 * s], [.24, .22, 1.09 * s], 'accent' if style != 'floral' else 'cloth', 360, .0062), part(pk, [-.2, -.25, .85 * s], [.2, 0, 1.0 * s], 'accent' if style == 'store' else pat if uv else 'cloth', 260, .0060, uv=uv), part(bow, B - A([.13, .04, .14]), B + A([.13, .05, .06]), 'accent' if style != 'floral' else 'cloth', 340, .0052)]
    if style == 'store': P += emblem(fn, [.045, 0, 1.15 * s], [.15, -1, 0], CHICK, scale=1.15) + emblem(fn, [-.062, 0, 1.17 * s], [0, -1, 0], [('c_blue', -.008, .01, .006, .034, .002, .006), ('c_orange', .010, .008, .006, .030, .002, .006)])
    if style == 'cafe': P += emblem(fn, [0, 0, 1.175 * s], [0, -1, 0], CUP, scale=1.5) + emblem(band, [.115, 0, 1.05 * s], [.45, -1, 0], [('c_cream', 0, -.012, .020, .026, .004, .007), ('c_orange', 0, .012, .005, .020, .008, .005)])
    if style != 'floral': P += emblem(strap, [.078, 0, 1.255 * s], [0, -1, 0], [('c_gold', 0, 0, .012, .012, .002, .006)]) + emblem(strap, [-.078, 0, 1.255 * s], [0, -1, 0], [('c_gold', 0, 0, .012, .012, .002, .006)])
    return P

def bottom(b, h, style):
    s = b.s; J = b.J; q = lambda p: sym(p); z = lambda p: p[..., 2]
    def pants(p, a, k, seat=.007): inf = np.interp(z(p), [.06 * s, .30 * s, .485 * s, .74 * s, .86 * s, .93 * s], [a, a, k, k * .9, k * .6, .006]).astype(F); return smin(leg(b, p) - inf, torso(b, p, seat), .05)
    lo = [-.27, -.25, 0]; hi = [.27, .26, 1.04 * s]; topc = lambda p: z(p) - 1.005 * s
    if style in ('cargo', 'cuffed', 'slacks', 'knee'):
        kk = {'cargo': (.024, .030), 'cuffed': (.020, .020), 'slacks': (.014, .017), 'knee': (.036, .034)}[style]; hm = {'cargo': .20, 'cuffed': .26, 'slacks': .13, 'knee': .46}[style] * s
        fn = lambda p: pants(p, *kk) - .0024 * (wave(p * F([1, 1, 2]), 34, 21)) * (.4 + np.exp(-((z(p) - .485 * s) / .06) ** 2)) + .0022 * np.exp(-((q(p)[..., 0] - J['calf'][0] - .02) / .004) ** 2) * (np.abs(p[..., 1]) < .03) * 0
        P = [part(fn, lo, hi, 'cloth', 1000, .0072, [lambda p: hm - z(p), topc], .012)]
        cf = lambda p: smax(np.abs(fn(p) - .006) - .011, np.abs(z(p) - hm - .030 * s) - .042 * s, .010)
        if style != 'slacks': P.append(part(cf, [-.27, -.22, hm - .05], [.27, .22, hm + .12], 'cuff' if style != 'knee' else 'accent', 460, .0065))
        if style == 'cargo':
            pk = lambda p: smax(smax(np.abs(fn(p) - .012) - .010, np.abs(z(p) - .56 * s) - .10 * s, .010), np.maximum(np.abs(p[..., 1] + .005) - .052, J['calf'][0] - q(p)[..., 0]), .010); fl = lambda p: smax(smax(np.abs(fn(p) - .020) - .010, np.abs(z(p) - .655 * s) - .035 * s, .008), np.maximum(np.abs(p[..., 1] + .005) - .058, J['calf'][0] - q(p)[..., 0]), .008)
            P += [part(pk, lo, hi, 'accent', 300, .0065), part(fl, lo, hi, 'accent', 260, .0065)]
        return P
    if style in ('pleat', 'plaidskirt'):
        n = 15 if style == 'pleat' else 0; hm = (.30 if style == 'pleat' else .26) * s
        fn = lambda p: loft(p, [[.2 * s, .272, .228, .232, .008], [.5 * s, .246, .202, .206, .008], [.74 * s, .216, .172, .176, .008], [.90 * s, .194, .150, .152, .008], [1.02 * s, .184, .143, .139, .008]], 0) - (.009 * np.sin(np.arctan2(p[..., 0], -p[..., 1]) * n) * ss(.95 * s, .5 * s, z(p)) if n else .003 * np.sin(np.arctan2(p[..., 0], -p[..., 1]) * 8) * ss(.95 * s, .5 * s, z(p)))
        return [part(fn, [-.31, -.27, hm - .04], [.31, .28, 1.04 * s], 'cloth' if n else 'pat_plaid', 1200 if n else 800, .0080, [lambda p: hm - z(p), topc], .014, 'skirt', uv=not n, bands=[lambda p: p[..., 2] - hm - .03 * s] if n else [])]

def shoes(b, h, style):
    s = b.s; J = b.J; tx = J['toe'][0] - .002; lo = [-.26, -.28, -.005]; hi = [.26, .17, .24]; q = lambda p: sym(p); a = J['foot']
    def last(p, inf, top=.100, toe=.078):
        r = q(p); d = ellipsoid(r, [tx, -.090 * s, .045], [.084 * s + inf, .118 * s + inf, toe + inf]); d = smin(d, ellipsoid(r, [tx - .004, .030 * s, .055], [.076 * s + inf, .092 * s + inf, top + inf]), .05); return d
    slab = lambda p, inf, zz, t: smax(last(p, inf, .3, .3), np.abs(p[..., 2] - zz) - t, .012)
    P = []
    if style in ('kicks', 'vkicks'):
        up = lambda p: smax(last(p, 0), .02 - p[..., 2], .006); cut = lambda p: p[..., 2] - (.128 + .30 * np.clip(p[..., 1] - .0, 0, .05)) * s
        toe = lambda p: smax(np.abs(up(p)) - .006, p[..., 1] + .118 * s + .6 * (p[..., 2] - .05), .008)
        tong = lambda p: ellipsoid(q(p), [tx, -.042 * s, .118 * s], [.034, .030, .040]); lac = lambda p: np.min([smax(np.abs(up(p) - .006) - .006, np.maximum(np.abs(q(p)[..., 0] - tx) - .044, np.abs(p[..., 1] - y * s - .25 * (p[..., 2] - .1)) - .0085), .005) for y in ((-.088, -.062, -.036) if style == 'kicks' else (-.080, -.046))], 0)
        P = [part(up, lo, hi, 'cloth', 620, .0075, [cut], .010), part(toe, lo, hi, 'sole', 330, .0062), part(lambda p: slab(p, .010, .020, .021), lo, hi, 'sole', 480, .0072), part(tong, lo, hi, 'cloth', 130, .0065), part(lac, lo, hi, 'sole', 360, .0055)]
        P.append(part(lambda p: smax(np.abs(up(p) - .003) - .006, np.maximum(.045 * s - p[..., 1], np.maximum(p[..., 2] - .105 * s, .05 - p[..., 2])), .008), lo, hi, 'accent', 200, .0065))
    elif style == 'boots':
        sh = lambda p: smin(last(p, .004), leg(b, p, .026), .05); lac = lambda p: np.min([smax(np.abs(sh(p) - .005) - .007, np.maximum(np.abs(q(p)[..., 0] - tx + .006) - .034, np.maximum(np.abs(p[..., 2] - y * s) - .008, p[..., 1] - .01)), .005) for y in (.155, .195, .235)], 0)
        P = [part(sh, lo, [.26, .17, .40 * s], 'cloth', 900, .0075, [lambda p: p[..., 2] - .300 * s, lambda p: .02 - p[..., 2]], .012), part(lambda p: smax(np.abs(sh(p) - .005) - .011, np.abs(p[..., 2] - .295 * s) - .020, .009), lo, [.26, .17, .40 * s], 'accent', 380, .0065), part(lambda p: slab(p, .014, .022, .023), lo, hi, 'c_dark', 480, .0072), part(lac, lo, [.26, .17, .3 * s], 'c_cream', 300, .0055)]
    elif style == 'maryjane':
        up = lambda p: smax(last(p, -.002, .070, .070), .014 - p[..., 2], .006); over = lambda p: smin(up(p), foot(b, p, .020), .03)
        st = lambda p: smax(smax(np.abs(over(p) - .003) - .008, np.abs(p[..., 1] + .070 * s) - .015, .006), np.maximum(.040 - p[..., 2], p[..., 2] - .125 * s), .004)
        P = [part(up, lo, hi, 'cloth', 900, .0072, [lambda p: np.maximum(p[..., 2] - .108 * s, -(np.sqrt(((q(p)[..., 0] - tx) / .058) ** 2 + ((p[..., 1] - .004) / .104) ** 2) - 1) * .05 - (p[..., 2] < .07) * .2)], .012), part(st, lo, hi, 'cloth', 460, .0056), part(lambda p: slab(p, .004, .014, .015), lo, hi, 'accent', 480, .0072)]
        P += emblem(st, [tx + .040, -.070 * s, .080], [1, 0, .5], [('c_gold', 0, 0, .009, .009, .002, .005)])
    elif style == 'slides':
        sh = lambda p: smax(np.abs(smin(foot(b, p, .012), last(p, -.012), .02)) - .012, .016 - p[..., 2], .006)
        P = [part(lambda p: slab(p, .002, .017, .019), lo, hi, 'cloth', 460, .0070), part(lambda p: smax(sh(p), np.abs(p[..., 1] + .070 * s + .15 * (p[..., 2] - .08)) - .044, .012), lo, hi, 'accent', 420, .0060)]
    elif style == 'sandals':
        sh = lambda p: smax(np.abs(foot(b, p, .010)) - .008, .012 - p[..., 2], .004)
        P = [part(lambda p: slab(p, -.004, .010, .014), lo, hi, 'cloth', 420, .0072)] + [part(lambda p, y=y, w=w: smax(sh(p), np.abs(p[..., 1] - y * s) - w, .006), lo, hi, 'accent', 240, .0065) for y, w in ((-.090, .026), (.020, .020))]
    return P

def extra(b, h, style):
    k = h.k; s = b.s; c = b.chin; J = b.J; C = shells(b); body = lambda p: C(p, .046, .0, fl=.030) - .016 * ss(.02, -.10, p[..., 1]) * ss(1.24 * s, 1.10 * s, p[..., 2]); P = lambda x, y, z: A([x * k, y * k, c + z * k])
    if style == 'headset':
        band = lambda p: tube(sym(p), [A([0, .142, 1.418 * s]), A([.070, .122, 1.430 * s]), A([.126, .055, 1.446 * s]), A([.140, -.030, 1.428 * s]), A([.120, -.105, 1.385 * s])], [.017, .017, .016, .015, .013], .01, 4)
        R0 = frame_(unit([.42, -1, .06])); cc = A([.106, -.140, 1.352 * s]); cup = lambda p, r, t, o: ellipsoid_disc(sym(p), cc + R0[:, 0] * o, R0, r, t)
        return [part(band, [-.18, -.16, 1.32 * s], [.18, .20, 1.5 * s], 'cloth', 520, .006, weight='b:chest'), part(lambda p: cup(p, .074, .026, .010), [-.24, -.26, 1.24 * s], [.24, -.02, 1.46 * s], 'cloth', 420, .006, weight='b:chest'), part(lambda p: cup(p, .070, .018, -.028), [-.24, -.26, 1.24 * s], [.24, .0, 1.46 * s], 'c_taupe', 340, .006, weight='b:chest'), part(lambda p: cup(p, .046, .007, .038), [-.24, -.27, 1.24 * s], [.24, -.05, 1.46 * s], 'c_white', 160, .005, weight='b:chest')]
    if style in ('crossbag', 'satchel', 'daisybag'):
        sx = {'crossbag': 1, 'satchel': 1, 'daisybag': -1}[style]; f = lambda p: p * F([sx, 1, 1]); hipz = {'crossbag': .97, 'satchel': .96, 'daisybag': .95}[style] * s
        n = unit([.866, 0, .50]); o = A([.035, 0, 1.195 * s])
        strap = lambda p: smax(smax(np.abs(body(p)) - .0085, np.abs((f(p)[..., 0] - .236 - .36 * p[..., 1] + .79 * (p[..., 2] - hipz)) / 1.32) - .0145, .004), np.maximum(hipz - .075 - p[..., 2], np.maximum(armlen(b, p) * 1 - .02, p[..., 2] - 1.46 * s)), .004)
        yy = -.150 if style != 'satchel' else -.02; cc = A([.186, yy - .012, hipz - .045]) if style != 'satchel' else A([.246, .03, hipz - .045]); yaw_ = np.radians(28 if style != 'satchel' else 78); R = np.array([[np.cos(yaw_), np.sin(yaw_), 0], [-np.sin(yaw_), np.cos(yaw_), 0], [0, 0, 1]]).T; R = np.array([[np.cos(yaw_), -np.sin(yaw_), 0], [np.sin(yaw_), np.cos(yaw_), 0], [0, 0, 1]])
        sz = {'crossbag': (.078, .040, .088), 'satchel': (.088, .042, .080), 'daisybag': (.086, .042, .078)}[style]; bagf = lambda p: box(f(p), cc, sz, R, .018); fl = lambda p: smax(box(f(p), cc + R @ A([0, -.004, .022]), (sz[0] + .005, sz[1] + .006, sz[2] * .72), R, .016), -(p[..., 2] - cc[2] + .006), .006)
        lo = A([-.38, -.30, hipz - .19]); hi = A([.38, .18, hipz + .09]); mid = R @ A([0, -1., 0]); T = 'b:pelvis'; fd = lambda v: v * A([sx, 1, 1])
        Q = [part(strap, [-.32, -.27, .85 * s], [.32, .27, 1.49 * s], 'cloth', 1300, .0052) | {'relax': 1}, part(bagf, lo, hi, 'cloth', 300, .0070, weight=T), part(fl, lo, hi, 'accent' if style != 'crossbag' else 'cloth', 300, .0070, weight=T)]
        if style == 'crossbag': Q.append(part(lambda p: box(f(p), cc + R @ A([0, -.046, -.010]), (.020, .008, .028), R, .006), lo, hi, 'accent', 60, .005, weight=T))
        if style == 'satchel': Q += emblem(fl, fd(cc + A([0, 0, -.0])), fd(mid), [('c_gold', 0, 0, .014, .016, .002, .007)], T)
        if style == 'daisybag':
            Q += emblem(fl, fd(cc + R @ A([-.018, 0, .026])), fd(mid), daisy(0, 0, .030), T) + emblem(bagf, fd(cc + R @ A([-.030, 0, -.036])), fd(mid), [('c_yellow', 0, 0, .016, .016, .002, .006), ('c_dark', -.005, .003, .002, .003, .007, .002), ('c_dark', .005, .003, .002, .003, .007, .002)], T)
            bc = fd(cc + R @ A([.066, -.066, -.050])); cord = lambda p: chain(p, [fd(cc + R @ A([.062, -.044, .030])), fd(cc + R @ A([.066, -.062, .022])), bc + A([0, .004, .022])], [.0045, .0045, .0045], .002); w = lambda p: smin(np.min([sphere(p, bc, .025), ellipsoid(p, bc + A([-.010, 0, .036]), [.0075, .007, .020]), ellipsoid(p, bc + A([.010, 0, .036]), [.0075, .007, .020])], 0), smin(ellipsoid(p, bc + A([0, .002, -.036]), [.020, .017, .022]), ellipsoid(sym(p - F(bc)), [.012, -.004, -.056], [.008, .010, .008]), .006), .006)
            Q += [part(cord, bc - .06, bc + .12, 'c_gold', 80, .0032, weight=T), part(w, bc - .085, bc + .075, 'c_white', 420, .0042, weight=T), part(lambda p: np.min([sphere(p, bc + A([-.009, -.023, .003]), .0035), sphere(p, bc + A([.009, -.023, .003]), .0035)], 0), bc - .04, bc + .02, 'c_dark', 40, .0016, weight=T, aoS=0), part(lambda p: ellipsoid(p, bc + A([0, -.018, -.022]), [.014, .006, .006]), bc - .05, bc + .02, 'c_pink', 40, .003, weight=T, aoS=0)]
        return Q
    if style in ('towel', 'scarf'):
        nk = b.neck[0]; tw = style == 'towel'; ring = lambda p: chain(p, [A([.088, -.075, 1.375 * s]), A([.112, .02, 1.425 * s]), A([.075, .115, 1.425 * s]), A([-.075, .115, 1.425 * s]), A([-.112, .02, 1.425 * s]), A([-.088, -.075, 1.375 * s])] + ([] if tw else [A([.0, -.135, 1.345 * s]), A([.088, -.075, 1.375 * s])]), [.030 if tw else .040] * (6 if tw else 8), .012)
        tail = lambda p: smax(smax(np.abs(body(p) - .002) - .012, np.abs((np.abs(p[..., 0]) if tw else p[..., 0]) - (.088 if tw else .040)) - .036, .010), np.maximum(p[..., 1] - .0, np.maximum(p[..., 2] - 1.375 * s, (1.13 if tw else 1.16) * s - p[..., 2])), .010)
        return [part(ring, [-.2, -.2, 1.28 * s], [.2, .2, 1.52 * s], 'cloth', 520, .0065), part(tail, [-.2, -.26, 1.05 * s], [.2, .05, 1.42 * s], 'cloth', 420, .0062, bands=[lambda p: np.abs(p[..., 2] - (1.165 if tw else 1.195) * s) - .010])]
    if style == 'waistbag':
        bl = lambda p: smax(np.abs(body(p)) - .009, np.maximum(np.abs(p[..., 2] - .965 * s) - .015, armlen(b, p) - .0), .006); cc = A([0, -.205, .945 * s]); bg = lambda p: box(p, cc, (.098, .040, .056), None, .030); zp = lambda p: smax(np.abs(bg(p)) - .004, np.abs(p[..., 2] - cc[2] - .020) - .006, .003)
        return [part(bl, [-.27, -.26, .9 * s], [.27, .26, 1.03 * s], 'accent', 420, .0064), part(bg, cc - .14, cc + .14, 'cloth', 340, .0070, weight='b:pelvis'), part(zp, cc - .14, cc + .14, 'accent', 160, .0055, weight='b:pelvis')]
    if style == 'backpack':
        T = 'b:chest'; cc = A([0, .232, 1.115 * s]); bg = lambda p: box(p, cc, (.128, .072, .150), None, .050); pk = lambda p: box(p, cc + A([0, .062, -.055]), (.092, .034, .066), None, .024); fl = lambda p: smax(box(p, cc + A([0, .006, .045]), (.133, .078, .112), None, .050), cc[2] + .030 - p[..., 2], .010)
        st = lambda p: smax(smax(np.abs(body(p) - .002) - .009, np.abs(np.abs(p[..., 0]) - .092) - .019, .006), np.maximum(np.maximum(1.03 * s - p[..., 2], armlen(b, p) - .045), p[..., 2] - 1.48 * s), .006)
        return [part(bg, cc - .22, cc + .22, 'cloth', 420, .0085, weight=T), part(fl, cc - .22, cc + .24, 'accent', 380, .0085, weight=T), part(pk, cc - .20, cc + .20, 'accent', 220, .0075, weight=T), part(st, [-.18, -.24, 1.0 * s], [.18, .24, 1.5 * s], 'accent', 620, .0062), part(lambda p: chain(p, [cc + A([-.034, -.02, .150]), cc + A([-.024, -.02, .180]), cc + A([.024, -.02, .180]), cc + A([.034, -.02, .150])], [.008] * 4, .004), cc + A([-.08, -.06, .1]), cc + A([.08, .04, .22]), 'accent', 120, .005, weight=T)] + emblem(pk, cc + A([0, .05, -.05]), A([0, 1, 0]), daisy(0, 0, .030), T)
    if style == 'camera':
        T = 'b:chest'; cc = A([0, -.226, 1.085 * s]); R0 = frame_(A([0, -1, 0])); bx = lambda p: smin(box(p, cc, (.068, .030, .042), None, .012), box(p, cc + A([0, 0, .042]), (.024, .022, .016), None, .008), .008)
        st = lambda p: smax(smax(np.abs(body(p)) - .005, np.abs(np.abs(p[..., 0]) - np.interp(p[..., 2], [1.09 * s, 1.16 * s, 1.42 * s], [.066, .074, .084]).astype(F)) - .009, .004), np.maximum(np.maximum(1.10 * s - p[..., 2], p[..., 2] - 1.48 * s), np.where(p[..., 1] > .03, np.abs(p[..., 2] - 1.43 * s) - .02, -1)), .004)
        return [part(bx, cc - .1, cc + .1, 'c_taupe', 360, .0052, weight=T), part(lambda p: smax(np.abs(box(p, cc, (.070, .032, .044), None, .012)) - .002, np.abs(p[..., 2] - cc[2] + .010) - .018, .003), cc - .1, cc + .1, 'c_dark', 260, .0050, weight=T), part(lambda p: ellipsoid_disc(p, cc + A([0, -.036, -.004]), R0, .032, .016), cc - .1, cc + .1, 'c_dark', 200, .0045, weight=T), part(lambda p: ellipsoid_disc(p, cc + A([0, -.052, -.004]), R0, .021, .005), cc - .1, cc + .1, 'c_blue', 110, .0040, weight=T), part(st, [-.18, -.24, 1.05 * s], [.18, .2, 1.5 * s], 'c_brown', 420, .0055)]
    if style.startswith('nose_'):
        n = h.nose; f = {'nose_round': lambda p: ellipsoid(p, n + A([0, -.004 * k, 0]), [.040 * k, .034 * k, .034 * k]), 'nose_wide': lambda p: smin(ellipsoid(p, n, [.034 * k, .034 * k, .028 * k]), ellipsoid(sym(p), n + A([.030 * k, .012 * k, -.006 * k]), [.024 * k, .026 * k, .020 * k]), .012 * k), 'nose_long': lambda p: cone(p, n + A([0, .016 * k, .075 * k]), n + A([0, -.008 * k, -.012 * k]), .012 * k, .030 * k)}[style]
        return [part(f, n - .08, n + .08, 'skin', 170, .0034, weight='head', aoS=.2)]
    if style == 'beard':
        f = lambda p: smax(h.skull(p, .030 * k) - .006 * k * np.sin(p[..., 0] / k * 60), np.maximum(p[..., 2] - c - (.150 + 1.5 * np.clip(np.abs(p[..., 0]) / k - .19, 0, .12)) * k, p[..., 1] + .175 * k), .03 * k); return [part(f, [-.32, -.36, c - .06], [.32, .0, c + .5 * k], 'hair_0', 900, .0062, weight='head')]
    if style == 'watch':
        w = lambda p: arm(b, p, .0); n0 = J['hand'] - ARM * .020; f = lambda p: smax(np.abs(w(p) - .004) - .007, np.maximum(np.abs((p - F(n0)) @ F(ARM)) - .016, -p[..., 0]), .004); O = lambda p: smax(w(p), -p[..., 0], .001)
        return [part(f, n0 - .09, n0 + .09, 'c_dark', 220, .0048, weight='b:forearm.L')] + emblem(w, n0, -PALM, [('c_dark', 0, 0, .026, .026, .008, .008), ('c_cream', 0, 0, .020, .020, .014, .006)], 'b:forearm.L')
    if style in ('pearl', 'daisyear'):
        e = A([.425 * k, -.020 * k, c + .185 * k]); m = 'c_white'; f = lambda p: sphere(sym(p), e, .030 * k) if style == 'pearl' else np.min([sphere(sym(p), e + A([.008, k * .034 * np.cos(a), k * .034 * np.sin(a)]), .022 * k) for a in np.linspace(0, 6.28, 5, endpoint=False)], 0)
        return [part(f, e * A([-1, 1, 1]) - .04, e + .04, m, 150 if style == 'pearl' else 260, .005, weight='head', aoS=0)] + ([part(lambda p: sphere(sym(p), e + A([.018, 0, 0]), .018 * k), e * A([-1, 1, 1]) - .04, e + .04, 'c_yellow', 80, .004, weight='head', aoS=0)] if style != 'pearl' else [])
    if style == 'socks':
        f = lambda p: smin(leg(b, p, .013), foot(b, p, .007), .02) - .0026 * ss(.345 * s, .325 * s, p[..., 2]) * np.sin(p[..., 2] * 130 + 1.2 * np.sin(np.arctan2(sym(p)[..., 0] - J['foot'][0], p[..., 1]) * 2))
        return [part(f, [-.22, -.2, .05], [.22, .14, .40 * s], 'c_cream', 900, .0070, [lambda p: p[..., 2] - .345 * s, lambda p: .07 - p[..., 2]], .014)]
    if style == 'whiskers':
        n = h.nose; f = lambda p: smin(cone(sym(p), n + A([.030 * k, .010 * k, -.062 * k]), n + A([.135 * k, .055 * k, -.098 * k]), .054 * k, .036 * k), cone(sym(p), n + A([.120 * k, .050 * k, -.096 * k]), n + A([.185 * k, .095 * k, -.070 * k]), .036 * k, .010 * k), .02 * k)
        g = lambda p: cone(sym(p), h.at(18, .585, .012), h.at(38, .575, .018), .026 * k, .022 * k); return [part(f, [-.18, -.36, c + .06 * k], [.18, -.12, c + .42 * k], 'c_white', 420, .0050, weight='head'), part(g, [-.26, -.32, c + .5 * k], [.26, -.1, c + .68 * k], 'c_white', 180, .0060, weight='head')]
def frame_(n): u = unit(np.cross([0, 0, 1], n)); return np.stack([n, u, np.cross(n, u)], 1)
def ellipsoid_disc(p, c, R, r, t):
    q = (p - F(c)) @ F(R); d = A([0]); a = np.sqrt(q[..., 1] ** 2 + q[..., 2] ** 2) - r; e = np.abs(q[..., 0]) - t; return smax(a, e, .018)
