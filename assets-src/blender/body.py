"""Anatomy for the two base bodies. One parameter set per base, one sculpt function."""
import numpy as np
from sdf import *

A = np.array
def unit(v): v = np.asarray(v, float); return v / np.linalg.norm(v)
ARM = unit([.70, 0.0, -.714])          # A-pose arm direction (left side)
THUMB = A([0, -1, 0.0]); PALM = unit([-.714, 0, -.70])

class Base: pass

def make(kind):
    b = Base(); b.kind = kind; m = kind == 'masc'
    s = 1.0 if m else .965; b.s = s                 # sculpt-space scale
    b.chin = 1.425 * s; b.hh = .65; b.H = b.chin + b.hh   # cosy ~3-head proportions after warp()
    J = {}
    J['root'] = A([0, 0, 0.]); J['pelvis'] = A([0, .005, .955 * s]); J['spine'] = A([0, .008, 1.055 * s])
    J['chest'] = A([0, .012, 1.19 * s]); J['neck'] = A([0, .018, 1.415 * s]); J['head'] = A([0, .006, b.chin + .03])
    J['head_end'] = A([0, 0, b.H])
    sh = .150 if m else .142
    J['clavicle'] = A([.022, .012, 1.385 * s]); J['upperarm'] = A([sh, .018, 1.372 * s])
    J['forearm'] = J['upperarm'] + ARM * .205 * s + A([0, .006, 0]); J['hand'] = J['forearm'] + ARM * .185 * s + A([0, -.008, 0])
    J['hand_end'] = J['hand'] + ARM * .08 * s
    hx = .102 if m else .098
    J['thigh'] = A([hx, .006, .905 * s]); J['calf'] = A([hx + .004, -.004, .485 * s]); J['foot'] = A([hx + .008, .018, .082 * s])
    J['toe'] = A([hx + .014, -.105 * s, .022]); J['toe_end'] = A([hx + .016, -.165 * s, .018])
    hs = 1.22 if m else 1.12; b.hs = hs; H = J['hand']
    d1 = unit(ARM + PALM * .10); d2 = unit(d1 + PALM * .30)
    J['fingers1'] = H + ARM * .066 * hs; J['fingers2'] = J['fingers1'] + d1 * .036 * hs; J['fingers_end'] = J['fingers2'] + d2 * .034 * hs
    t0 = H + (ARM * .020 + THUMB * .026 + PALM * .008) * hs
    J['thumb1'] = t0; J['thumb2'] = t0 + unit(ARM * .72 + THUMB * .66 + PALM * .25) * .036 * hs; J['thumb_end'] = J['thumb2'] + unit(ARM * .9 + THUMB * .35 + PALM * .2) * .024 * hs
    b.J = J
    z = lambda k: k * s
    w = 1.0 if m else .95; hip = .0 if m else .004
    b.torso = [[z(.86), .165 + hip, .122, .126, .008], [z(.92), .180 + hip, .134, .136, .008], [z(1.0), .178 + hip, .138, .134, .008], [z(1.10), .166 * w, .134, .124, .008],
               [z(1.20), .152 * w, .124, .114, .009], [z(1.29), .138 * w, .108, .102, .010], [z(1.35), .116 * w, .088, .088, .012], [z(1.40), .086, .068, .072, .012], [z(1.45), .060, .056, .058, .012]]
    b.neck = (.058, .058) if m else (.054, .054)
    b.arm = [.052, .052, .050, .050, .047, .042] if m else [.049, .049, .047, .047, .044, .040]; b.leg = [.090, .086, .080, .078, .072, .062] if m else [.086, .082, .076, .074, .068, .058]
    return b

def tube(p, pts, radii, k=.02, n=4):
    """Resample a limb with smoothly interpolated radii so it reads as one muscle form."""
    from scipy.interpolate import PchipInterpolator
    pts = np.array(pts, float); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]
    u = np.unique(np.r_[t, np.linspace(0, t[-1], n * (len(pts) - 1) + 1)])
    return chain(p, PchipInterpolator(t, pts)(u), PchipInterpolator(t, radii)(u), k)

def sym(p):
    q = p.copy(); q[..., 0] = np.abs(q[..., 0]); return q

def armlen(b, p):
    """Distance along the arm from the shoulder joint; strongly negative away from the arm."""
    q = sym(p) - F(b.J['upperarm']); al = q @ F(ARM); perp = np.linalg.norm(q - al[..., None] * F(ARM), axis=-1)
    return al - 9 * np.maximum(perp - .108, 0)

def torso(b, p, infl=0.0):
    d = loft(p, b.torso, infl, power=2.25)
    q = sym(p)
    s = b.s
    d = smin(d, ellipsoid(q, [.066, .050, .915 * s], [.078 + infl, .060 + infl, .075 + infl]), .07)
    d = smin(d, cone(q, [.030, .022, 1.43 * s], b.J['upperarm'] + A([-.012, 0, .008]), .046 + infl, .043 * (1 if b.kind == 'masc' else .88) + infl), .05)  # trapezius/shoulder
    return d

def neck(b, p, infl=0.0):
    return cone(p, [0, .024, 1.40 * b.s], [0, .010, b.chin + .05], b.neck[0] + infl, b.neck[1] + infl)

def arm(b, p, infl=0.0, hand=False):
    q = sym(p); J = b.J; r = [x + infl for x in b.arm]
    up, el, wr = J['upperarm'], J['forearm'], J['hand']
    d = tube(q, [up, up + (el - up) * .45, el - (el - up) * .06, el + (wr - el) * .25, wr - (wr - el) * .25, wr + (wr - el) * .06], r, .02)
    d = smin(d, sphere(q, up + A([.004, 0, -.002]), r[0] * 1.06), .03)
    return d

def leg(b, p, infl=0.0):
    q = sym(p); J = b.J; r = [x + infl for x in b.leg]; h, k, a = J['thigh'], J['calf'], J['foot']
    d = tube(q, [h, h + (k - h) * .35, k, k + (a - k) * .10, k + (a - k) * .32 + A([0, .012, 0]), a], r, .03)
    return smin(d, ellipsoid(q, k + A([0, -.020, .008]), [.040 + infl, .034 + infl, .048 + infl]), .03)

def foot(b, p, infl=0.0):
    q = sym(p); J = b.J; s = b.s; a, t = J['foot'], J['toe']
    d = chain(q, [a, a + A([.001, .030, -.040])], [b.leg[5] + infl, .031 + infl], .02)
    d = smin(d, ellipsoid(q, [t[0] - .002, -.045 * s, .030], [.064 * s + infl, .118 * s + infl, .052 + infl]), .035)
    d = smin(d, ellipsoid(q, [t[0] + .001, -.108 * s, .018], [.070 * s + infl, .066 * s + infl, .042 + infl]), .02)
    if infl == 0:
        for i, (dx, dy, r) in enumerate([] and [(-.026, -.152, .0135), (-.007, -.156, .0105), (.009, -.149, .0095), (.022, -.139, .0088), (.033, -.126, .0080)]):
            c = A([t[0] + dx * s, dy * s, .013]); d = smin(d, cone(q, c + A([0, .03, .004]), c, r * .9, r), .006)
    return smax(d, -(q[..., 2] - .0015), .006)

def hand(b, p):
    """Round toy-like fist with a small thumb, as on the character sheets."""
    q = sym(p); J = b.J; H = J['hand']; r = .066 if b.kind == 'masc' else .061; R = np.stack([ARM, THUMB, np.cross(ARM, THUMB)], 1)
    d = ellipsoid(q, H + ARM * .048, [r * 1.06, r * 1.02, r * .92], R)
    d = smin(d, cone(q, H - ARM * .03, H + ARM * .01, b.arm[5] * .95, b.arm[5]), .02)
    d = smin(d, ellipsoid(q, H + ARM * .072 + PALM * r * .10, [r * .82, r * .90, r * .74], R), .03)          # soft mitten of fingers
    return smin(d, cone(q, H + ARM * .016 + THUMB * r * .50 + PALM * r * .10, H + ARM * .066 + THUMB * r * .98 + PALM * r * .20, r * .40, r * .30), .026)

def warp(b, p):
    """Final cosy proportions: short legs, wide round head. Applied to every vertex and joint alike."""
    p = np.array(p, float); s = b.s; z = p[..., 2]
    zs = np.linspace(-.1, 3, 1551); slope = 1 - .50 * (ss(.09 * s, .17 * s, zs) * (1 - ss(.80 * s, .90 * s, zs))); zz = np.r_[0, np.cumsum((slope[1:] + slope[:-1]) / 2 * np.diff(zs))]; zz += -np.interp(0, zs, zz)
    hd = ss(b.chin - .03, b.chin + .10, z) * (np.abs(p[..., 0]) < .5)
    out = p.copy(); out[..., 2] = np.interp(z, zs, zz); out[..., 0] *= 1 + .20 * hd; out[..., 1] *= 1 + .04 * hd; return out

def warp_normals(b, p, n, e=1e-3):
    Jm = np.stack([(warp(b, p + np.eye(3)[i] * e) - warp(b, p - np.eye(3)[i] * e)) / (2 * e) for i in range(3)], -1)
    m = np.einsum('nij,nj->ni', np.linalg.inv(np.transpose(Jm, (0, 2, 1))), n); return m / np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-9)

# ---------------------------------------------------------------- head
class Head:
    """Rounded storybook head. Eyes, brows and mouth are drawn on a texture at runtime."""
    def __init__(h, b):
        k = b.hh; h.k = k; h.b = b; c = b.chin; m = b.kind == 'masc'; j = 1.0 if m else .96
        h.eye = A([.175 * k, -.330 * k, c + .405 * k]); h.nose = A([0, -.402 * k, c + .335 * k])
        h.prof = [[c + .000 * k, .150 * k * j, .215 * k, .08 * k, .0], [c + .035 * k, .262 * k * j, .312 * k, .19 * k, .0], [c + .10 * k, .336 * k * j, .372 * k, .29 * k, .0], [c + .20 * k, .366 * k * j, .392 * k, .37 * k, 0],
            [c + .32 * k, .372 * k, .390 * k, .41 * k, .0], [c + .46 * k, .368 * k, .384 * k, .425 * k, .0], [c + .60 * k, .358 * k, .374 * k, .420 * k, .0], [c + .72 * k, .334 * k, .346 * k, .394 * k, .0],
            [c + .82 * k, .290 * k, .296 * k, .345 * k, .003 * k], [c + .90 * k, .228 * k, .230 * k, .278 * k, .006 * k], [c + .96 * k, .152 * k, .152 * k, .186 * k, .01 * k], [c + .99 * k, .080 * k, .08 * k, .10 * k, .01 * k]]
    def skull(h, p, infl=0.0): return loft(p, h.prof, infl, power=2.3, cubic=True)
    def sdf(h, p, detail=True):
        k = h.k; q = sym(p); c = h.b.chin; d = h.skull(p)
        d = smin(d, ellipsoid(q, [.190 * k, -.250 * k, c + .215 * k], [.120 * k, .108 * k, .095 * k]), .14 * k)
        d = smin(d, cone(p, h.nose + A([0, .006 * k, .018 * k]), h.nose + A([0, 0, -.012 * k]), .010 * k, .026 * k), .012 * k)
        e = A([.420 * k, .010 * k, c + .290 * k]); th = .42; Re = np.array([[np.cos(th), np.sin(th), 0], [-np.sin(th), np.cos(th), 0], [0, 0, 1]]).T
        ear = ellipsoid(q, e, [.056 * k, .095 * k, .118 * k], Re); ear = smax(ear, -ellipsoid(q, e + A([.052 * k, -.046 * k, .008 * k]), [.034 * k, .056 * k, .076 * k], Re), .045 * k)
        return smin(d, ear, .055 * k)
    def at(h, th, z, lift=0.0):
        """Point on the skull: yaw in degrees (0 front, + character's left), height and lift in head units."""
        k = h.k; a = np.radians(th); zz = np.array([h.b.chin + z * k]); P = np.asarray(h.prof); g = lambda i: np.interp(np.clip(zz, P[0, 0], P[-1, 0]), P[:, 0], P[:, i])[0]
        dy = g(2) if np.cos(a) > 0 else g(3); w = g(1); r = 1 / np.sqrt((np.sin(a) / w) ** 2 + (np.cos(a) / dy) ** 2) + lift * k
        return A([np.sin(a) * r, -np.cos(a) * r, zz[0]])

def full(b, h):
    def fn(p):
        d = smin(torso(b, p), neck(b, p), .05)
        d = smin(d, h.sdf(p), .028)
        d = smin(d, arm(b, p), .035)
        lg = leg(b, p); d = smin(d, lg, .07)
        d = smin(d, foot(b, p), .02)
        return smin(d, hand(b, p), .012)
    return fn
