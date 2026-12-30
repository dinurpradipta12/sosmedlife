"""Animation library. Poses are described in character space (hand/foot targets, spine angles), solved with
two-bone IK, then baked to the deform skeleton as plain bone rotations. No constraints reach the runtime."""
import numpy as np, math
from body import *

SEAT, DESK = .30, .56          # contact heights shared with furniture.py and environments.json
D = math.pi / 180

def Rx(a): c, s = math.cos(a * D), math.sin(a * D); return A([[1, 0, 0], [0, c, -s], [0, s, c]])
def Ry(a): c, s = math.cos(a * D), math.sin(a * D); return A([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def Rz(a): c, s = math.cos(a * D), math.sin(a * D); return A([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def eul(v): return Rz(v[2]) @ Ry(v[1]) @ Rx(v[0])      # x: + leans forward (towards -Y), z: + turns to the character's left
def frame(d, h): d = unit(d); h = unit(np.asarray(h) - d * np.dot(h, d)); return np.stack([d, h, np.cross(d, h)], 1)
def axis(ax, a):
    ax = unit(ax); K = A([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + math.sin(a) * K + (1 - math.cos(a)) * K @ K

def ik(root, target, l1, l2, pole):
    v = target - root; d = np.linalg.norm(v); d = min(max(d, abs(l1 - l2) + 1e-3), (l1 + l2) * .9985); u = v / max(np.linalg.norm(v), 1e-6); target = root + u * d
    a = (l1 * l1 - l2 * l2 + d * d) / (2 * d); h = math.sqrt(max(l1 * l1 - a * a, 0)); p = unit(pole - u * np.dot(pole, u)); m = root + u * a + p * h
    return unit(m - root), unit(target - m), np.cross(u, p)

REST = dict(pelvis=[0, 0, 0], prot=[0, 0, 0], spine=[0, 0, 0], chest=[0, 0, 0], neck=[0, 0, 0], head=[0, 0, 0],
            hl=[.300, -.030, .690], hr=[-.300, -.030, .690], pl=[-1, -.25, 0], pr=[1, -.25, 0], dl=[.30, -.10, -1], dr=[-.30, -.10, -1], el=[.35, 1, -.1], er=[-.35, 1, -.1],
            fl=[0, 0, 0], fr=[0, 0, 0], pil=0., pir=0., kl=[.10, -1, 0], kr=[-.10, -1, 0], cl=16., cr=16., tl=10., tr=10., shl=0., shr=0., local=1., yawl=6., yawr=-6.)
def P(**k): q = {a: np.array(b, float) for a, b in REST.items()}; q.update({a: np.array(b, float) for a, b in k.items()}); return q
def mix(a, b, t): return {k: a[k] * (1 - t) + b[k] * t for k in a}
def ease(t): t = min(max(t, 0), 1); return t * t * (3 - 2 * t)
def keys(t, ks):
    """ks: [(time, pose), ...] with smooth interpolation."""
    if t <= ks[0][0]: return ks[0][1]
    for (t0, a), (t1, b) in zip(ks, ks[1:]):
        if t <= t1: return mix(a, b, ease((t - t0) / (t1 - t0)))
    return ks[-1][1]
def add(p, **k):
    q = dict(p)
    for a, b in k.items(): q[a] = q[a] + np.array(b, float)
    return q

SIT = P(pelvis=[0, 0, 0], prot=[-4, 0, 0], spine=[3, 0, 0], chest=[3, 0, 0], neck=[0, 0, 0], head=[0, 0, 0], fl=[.012, -.265, 0], fr=[-.012, -.265, 0], kl=[.25, -1, .6], kr=[-.25, -1, .6],
        hl=[.140, -.215, .490], hr=[-.140, -.215, .490], pl=[0, 0, -1], pr=[0, 0, -1], dl=[-.15, -1, -.15], dr=[.15, -1, -.15], el=[.9, .6, -.3], er=[-.9, .6, -.3], cl=22, cr=22, local=0)
SIT['pelvis'] = A([0, 0, 0.]); SEATED = 1

def clips(b, J):
    s = b.s; ph = J['pelvis'][2]; sitz = SEAT + .100 - ph       # pelvis drop that puts the seat of the trousers on the chair
    sin, cos, pi = math.sin, math.cos, math.pi
    sit = add(SIT, pelvis=[0, 0, sitz]); stand0 = P(pelvis=[0, -.265, 0], fl=[0, -.265, 0], fr=[0, -.265, 0]); C = {}
    def idle(t): w = 2 * pi * t / 4; return P(pelvis=[.006 * sin(w), 0, -.004 - .004 * cos(w * 2)], spine=[1.0 + .8 * sin(w * 2), 0, 0], chest=[1.2 * sin(w * 2 + .5), .6 * sin(w), 0], head=[-1.0 * sin(w * 2), 1.6 * sin(w), 2 * sin(w + 1)], hl=[.302, -.035, .690 + .004 * sin(w * 2)], hr=[-.302, -.035, .690 + .004 * sin(w * 2)])
    C['idle'] = (4, True, idle)
    def loco(T, stride, lift, bob, lean, arm, elbow):
        def f(t):
            u = t / T
            def foot(u):
                u %= 1
                if u < .5: k = u / .5; return -stride / 2 + stride * k, 0., (8 * (1 - k / .15) if k < .15 else (-28 * ((k - .7) / .3) if k > .7 else 0))
                k = (u - .5) / .5; e = .5 - .5 * cos(pi * k); return stride / 2 - stride * e, lift * sin(pi * k) ** 1.1, -28 * (1 - k) ** 1.5 + 8 * k ** 3 if True else 0
            yl, zl, pl_ = foot(u); yr, zr, pr_ = foot(u + .5); w = 2 * pi * u; sw = cos(w)
            hy = arm * sw
            return P(pelvis=[.012 * sin(w), -.006, -bob * 1.1 - bob * cos(2 * w + .3)], prot=[lean * .5, -2.5 * sin(w), 7 * sw], spine=[lean * .3, 0, -5 * sw], chest=[lean * .3, 1.5 * sin(w), -7 * sw], neck=[-lean * .2, 0, 2 * sw], head=[-lean * .3, 0, 3 * sw],
                     fl=[-.012, yl, zl], fr=[.012, yr, zr], pil=pl_, pir=pr_, hl=[.285, -.03 + hy, .695 + elbow + abs(hy) * .30], hr=[-.285, -.03 - hy, .695 + elbow + abs(hy) * .30], dl=[.05, -.35 - (elbow > .05) * 1.0 + 1.2 * hy, -1 + (elbow > .05) * .7], dr=[-.05, -.35 - (elbow > .05) * 1.0 - 1.2 * hy, -1 + (elbow > .05) * .7], cl=30, cr=30)
        return f
    C['walk'] = (.8, True, loco(.8, .40, .060, .012, 4, .13, .0)); C['run'] = (.52, True, loco(.52, .56, .11, .022, 13, .17, .12))
    def turn(t): u = t / .6; l = max(0, sin(pi * min(u * 2, 1))) if u < .5 else 0; r = max(0, sin(pi * (u - .5) * 2)) if u >= .5 else 0; return P(pelvis=[.012 * sin(2 * pi * u), 0, -.008], prot=[0, 0, 6 * sin(pi * u)], fl=[0, 0, .045 * l], fr=[0, 0, .045 * r], pil=-8 * l, pir=-8 * r, head=[0, 0, 12 * sin(pi * u)])
    C['turn'] = (.6, True, turn)
    crouch = mix(stand0, sit, .55); crouch.update(prot=A([26., 0, 0]), spine=A([10., 0, 0]), head=A([-20., 0, 0]), pelvis=A([0, -.075, sitz * .55]), hl=A([.24, -.22, .60]), hr=A([-.24, -.22, .60]))
    C['sitDown'] = (1.1, False, lambda t: keys(t, [(0, stand0), (.5, crouch), (.95, add(sit, pelvis=[0, 0, -.006])), (1.1, sit)]))
    C['standUp'] = (.95, False, lambda t: keys(t, [(0, sit), (.4, crouch), (.95, stand0)]))
    C['seatedIdle'] = (4, True, lambda t: add(sit, spine=[1 * sin(pi * t), 0, 0], chest=[1.2 * sin(pi * t + .5), 0, 0], head=[-1 * sin(pi * t), 2 * sin(pi * t / 2), 4 * sin(pi * t / 2 + 1)]))
    ty = add(sit, prot=[6, 0, 0], spine=[2, 0, 0], chest=[2, 0, 0], head=[4, 0, 0]); ty.update(hl=A([.095, -.290, DESK + .070]), hr=A([-.095, -.290, DESK + .070]), pl=A([.1, 0, -1.]), pr=A([-.1, 0, -1.]), dl=A([-.05, -1, -.20]), dr=A([.05, -1, -.20]), el=A([.8, .5, -.6]), er=A([-.8, .5, -.6]))
    def typing(t):
        w = 2 * pi * t / 2; a = sin(w * 5); b_ = sin(w * 5 + 2.2); g = .5 + .5 * sin(w); return add(ty, hl=[.012 * sin(w * 2), .004 * sin(w * 3), .006 * a], hr=[.012 * sin(w * 2 + 1), .004 * sin(w * 3 + 2), .006 * b_], cl=12 * a, cr=12 * b_, head=[1.5 * sin(w * 2), 0, 5 * sin(w)], chest=[.8 * sin(w * 2), 0, 0], tl=6 * b_, tr=6 * a)
    C['typing'] = (2, True, typing)
    def talk(t): w = 2 * pi * t / 3; return P(pelvis=[.008 * sin(w), 0, -.006], spine=[2, 0, 2 * sin(w)], chest=[1.5 * sin(w * 2), 0, 3 * sin(w)], head=[2 * sin(w * 3), 3 * sin(w * 2), 5 * sin(w)], hl=[.22, -.23 - .03 * sin(w * 2), .80 + .045 * sin(w * 2)], hr=[-.23, -.21 + .03 * sin(w * 2 + 1), .77 + .05 * sin(w * 2 + 1.4)], pl=[-.5, .3, .9], pr=[.5, .3, .9], dl=[.15, -1, .25], dr=[-.15, -1, .25], el=[.9, .5, -.8], er=[-.9, .5, -.8], cl=20, cr=20)
    C['talk'] = (3, True, talk)
    def listen(t): w = 2 * pi * t / 3; n = max(0, sin(w * 2)) ** 2 * (t < 1.5); return P(pelvis=[.01, 0, -.005], prot=[0, 0, 0], chest=[1 * sin(w), 0, 0], head=[2 + 8 * n, 5 + sin(w), 0], hl=[.085, -.215, .700], hr=[-.085, -.215, .700], pl=[-1, .2, .1], pr=[1, .2, .1], dl=[-.55, -.5, -.8], dr=[.55, -.5, -.8], el=[1, .5, 0], er=[-1, .5, 0], cl=30, cr=30)
    C['listen'] = (3, True, listen)
    def phone(t): w = 2 * pi * t / 4; return P(chest=[3 + sin(w), 0, 0], neck=[8, 0, 0], head=[10 + 1.5 * sin(w), 0, 2 * sin(w)], hr=[-.075, -.270, .840 + .004 * sin(w)], pr=[.15, 1, .35], dr=[.42, -.35, 1], er=[-.9, .3, -.8], cr=38, tr=22 + 14 * sin(w * 4), hl=[.300, -.035, .690])
    C['phone'] = (4, True, phone)
    def cam(t): w = 2 * pi * t / 3; return P(spine=[2, 0, 2 * sin(w)], chest=[0, 0, 3 * sin(w)], head=[2, 0, 0], hl=[.105, -.360, .985], hr=[-.105, -.360, .985], pl=[-1, .15, 0], pr=[1, .15, 0], dl=[-.15, -.45, 1], dr=[.15, -.45, 1], el=[.9, .2, -.9], er=[-.9, .2, -.9], cl=42, cr=42, fl=[.03, .03, 0], fr=[-.03, -.04, 0])
    C['holdCamera'] = (3, True, cam)
    def present(t):
        w = 2 * pi * t / 4; o = ease(sin(w) * .5 + .5); return P(chest=[0, 0, 10 * o - 4], head=[-2 + 2 * sin(w * 3), 3 * sin(w), 14 * o - 7], hl=[.31 + .06 * o, -.17, .84 + .10 * o], pl=[-.1, -.4, 1], dl=[.75, -.7, .25], el=[.8, .8, -.7], hr=[-.14, -.24, .76], pr=[.7, .3, .7], dr=[.2, -1, .1], er=[-.9, .6, -.5], cl=8, cr=24)
    C['present'] = (4, True, present)
    lie = P(pelvis=[0, 0, .135 - ph], prot=[-88, 0, 0], neck=[4, 0, 0], head=[6, 0, 10], local=2, fl=[0, -.52, .075], fr=[0, -.50, .075], kl=[.3, -.2, 1], kr=[-.3, -.2, 1], pil=-75, pir=-75, hl=[.10, .10, .275], hr=[-.300, .07, .090], pl=[-.2, 0, -1], pr=[.1, 0, -1], dl=[-1, .1, -.25], dr=[-.25, -1, 0], el=[1, 0, .1], er=[-1, 0, .1], cl=26, cr=20)
    C['sleep'] = (5, True, lambda t: add(lie, chest=[1.6 * sin(2 * pi * t / 5), 0, 0], hl=[0, 0, .006 * sin(2 * pi * t / 5)], head=[0, 0, 2 * sin(2 * pi * t / 5)]))
    lp = add(lie, head=[8, 0, -10], neck=[8, 0, 0]); lp.update(hl=A([.060, .330, .490]), hr=A([-.060, .330, .490]), pl=A([-1, .1, 0]), pr=A([1, .1, 0]), dl=A([-.15, .45, .9]), dr=A([.15, .45, .9]), el=A([1, -.4, -.3]), er=A([-1, -.4, -.3]), cl=A(34.), cr=A(34.), fl=A([.02, -.36, .02]), kl=A([.15, -.3, 1]), pil=A(-8.))
    C['scroll'] = (4, True, lambda t: add(lp, tr=8 + 12 * abs(sin(pi * t / 1.0)) ** 4, head=[1.2 * sin(pi * t / 2), 0, 0], hl=[0, 0, .003 * sin(pi * t / 2)], hr=[0, 0, .003 * sin(pi * t / 2)]))
    bowl = add(sit, prot=[6, 0, 0]); bowl.update(hl=A([.13, -.285, DESK + .075]), pl=A([-1, 0, -.1]), dl=A([-.2, -1, 0]), hr=A([-.095, -.29, DESK + .12]), pr=A([.6, .2, -.8]), dr=A([.35, -1, -.35]), cr=A(40.), cl=A(30.), er=A([-1, .4, -.3]))
    bite = dict(bowl); bite.update(hr=A([-.095, -.330, .885]), pr=A([.4, .8, -.2]), dr=A([.75, .15, .5]), er=A([-1, .2, -.5]), head=A([5., 0, 0]), chest=A([4., 0, 0]))
    C['eat'] = (2.4, True, lambda t: keys(t, [(0, bowl), (.7, bite), (1.1, bite), (1.7, bowl), (2.4, bowl)]))
    def happy(t):
        u = t / 1.0 % 1; h = abs(sin(pi * u)); w = 2 * pi * t / 2; return P(pelvis=[0, 0, .055 * h - .02 * (1 - h) ** 4], fl=[.01, 0, .050 * h], fr=[-.01, 0, .050 * h], pil=-22 * h, pir=-22 * h, chest=[-5, 0, 0], head=[-7, 7 * sin(w), 0], hl=[.445, -.08, 1.17 + .05 * h], hr=[-.445, -.08, 1.17 + .05 * h], pl=[-.3, -1, 0], pr=[.3, -1, 0], dl=[.35, -.1, 1], dr=[-.35, -.1, 1], el=[1, .4, -.4], er=[-1, .4, -.4], cl=6, cr=6)
    C['happy'] = (2, True, happy)
    def frus(t): w = 2 * pi * t / 2.4; return P(spine=[6, 0, 0], chest=[8, 0, 0], head=[12, 0, 9 * sin(w * 3) * (.4 + .6 * abs(sin(w / 2)))], hl=[.375, -.17, 1.12], hr=[-.375, -.17, 1.12], pl=[-1, 0, -.2], pr=[1, 0, -.2], dl=[-.45, -.1, 1], dr=[.45, -.1, 1], el=[1, -.5, .1], er=[-1, -.5, .1], cl=26, cr=26, pelvis=[0, 0, -.015])
    C['frustrated'] = (2.4, True, frus)
    def exh(t): w = 2 * pi * t / 4; return P(pelvis=[.012 * sin(w), .012, -.028], prot=[6, 0, 0], spine=[11 + 2 * sin(w), 0, 0], chest=[9 + 2 * sin(w), 3 * sin(w), 0], neck=[8, 0, 0], head=[8 + 3 * sin(w), 4, 0], hl=[.24, -.15, .650], hr=[-.24, -.15, .650], dl=[-.05, -.1, -1], dr=[.05, -.1, -1], cl=10, cr=10, fl=[.012, 0, 0], fr=[-.012, 0, 0], kl=[.2, -1, 0], kr=[-.2, -1, 0])
    C['exhausted'] = (4, True, exh)
    def hold(t): w = 2 * pi * t / 4; return P(pelvis=[.006 * sin(w), 0, -.004], chest=[1.2 * sin(w * 2), 0, 0], head=[1.5 * sin(w), 0, 5 * sin(w * .5 * 2)], hr=[-.150, -.265, .800 + .004 * sin(w)], pr=[.25, .9, .35], dr=[.12, -.30, 1], er=[-.9, .3, -.8], cr=40, tr=18, hl=[.302, -.035, .690])
    C['hold'] = (4, True, hold)
    def work(t): w = 2 * pi * t / 3; a = sin(w * 4) * (sin(w) > -.4); return P(chest=[4 + sin(w), 0, 0], neck=[6, 0, 0], head=[9 + 1.5 * sin(w), 0, 5 + 2 * sin(w)], hl=[.120, -.265, .775], pl=[.1, .35, 1], dl=[-.55, -.75, .15], el=[.9, .3, -.7], cl=24, hr=[-.045 + .014 * a, -.300, .845 + .006 * sin(w * 8)], pr=[.35, .3, -1], dr=[.55, -.8, -.25], er=[-.9, .2, -.5], cr=40)
    C['work'] = (3, True, work)
    def interact(t): return keys(t, [(0, stand0), (.45, P(pelvis=[0, -.010, -.010], spine=[4, 0, 6], chest=[5, 0, 10], head=[6, 0, -4], hr=[-.120, -.400, .860], pr=[.2, .1, -1], dr=[.05, -1, .05], er=[-.9, .3, -.6], cr=14)), (.85, P(pelvis=[0, -.012, -.014], spine=[5, 0, 6], chest=[6, 0, 10], head=[8, 0, -4], hr=[-.110, -.415, .835], pr=[.2, .1, -1], dr=[.05, -1, -.05], er=[-.9, .3, -.6], cr=30)), (1.4, stand0)])
    C['interact'] = (1.4, True, interact)
    def wave(t): w = 2 * pi * t / 1.6; return P(chest=[0, -2, 0], head=[-2, 5, 0], hl=[.43 + .035 * sin(w * 2), -.10, 1.10], pl=[-.1, -1, 0], dl=[.12 + .45 * sin(w * 2), -.05, 1], el=[1, .4, -.5], cl=4, tl=0)
    C['wave'] = (1.6, True, wave)
    def thumb(t): w = 2 * pi * t / 2; return P(chest=[0, 3, 0], head=[-2, -5 + sin(w), 0], hr=[-.31, -.21, .93 + .012 * sin(w * 2)], pr=[1, .1, 0], dr=[.25, -1, .15], er=[-.9, .3, -.8], cr=30, tr=-50)
    C['thumbsUp'] = (2, True, thumb)
    def cheer(t): w = 2 * pi * t / 2; return P(chest=[-2, -3, 0], head=[-3, 6 + sin(w), 0], hl=[.42, -.14, 1.05 + .03 * abs(sin(w * 2))], pl=[-.2, -1, 0], dl=[.1, -.1, 1], el=[1, .4, -.6], cl=30, tl=20, hr=[-.26, -.15, .72])
    C['cheer'] = (2, True, cheer)
    return C

def solve(b, J, p):
    """Pose dict -> {bone: 3x3 rotation in parent-aligned character axes}, pelvis position."""
    s = b.s; L = {}; W = {'root': np.eye(3)}; X = {'root': np.zeros(3)}
    def joint(n, par, R, pos=None): L[n] = R; W[n] = W[par] @ R; X[n] = X[par] + W[par] @ (J[n] - J[par]) if pos is None else pos
    joint('pelvis', 'root', eul(p['prot']), J['pelvis'] + p['pelvis']); joint('spine', 'pelvis', eul(p['spine'])); joint('chest', 'spine', eul(p['chest'])); joint('neck', 'chest', eul(p['neck'])); joint('head', 'neck', eul(p['head']))
    M = np.diag([-1., 1, 1])
    for sd, sg in (('l', 1), ('r', -1)):
        S = '.L' if sg > 0 else '.R'; jj = lambda n: J[n] if sg > 0 else flipv(J[n]); m = lambda v: v if sg > 0 else M @ v
        W_ = W['chest']; xc = X['chest'] + W_ @ (jj('clavicle') - J['chest']); L['clavicle' + S] = np.eye(3)
        sh = xc + W_ @ (jj('upperarm') - jj('clavicle')); t = p['h' + sd].copy()
        if p['local'] == 1: t = X['chest'] + (np.eye(3) * .35 + W_ * .65) @ (t * A([1, 1, s]) - J['chest'])     # free hands ride with the torso
        l1, l2 = np.linalg.norm(J['forearm'] - J['upperarm']), np.linalg.norm(J['hand'] - J['forearm']); u, f, hg = ik(sh, t, l1, l2, p['e' + sd])
        r1, r2 = unit(jj('forearm') - jj('upperarm')), unit(jj('hand') - jj('forearm')); h0 = np.cross(m(ARM), A([0, 1., 0]))
        Du = frame(u, hg) @ frame(r1, h0).T; Df = frame(f, hg) @ frame(r2, h0).T
        pal = p['p' + sd]; hd = p['d' + sd]; Dh = frame(hd, pal) @ frame(m(ARM), m(PALM)).T
        # share half of the wrist twist with the forearm so the cuff does not pinch
        tw = (Df.T @ Dh) ; q = tw @ np.cross(m(ARM), m(PALM)); ax = m(ARM); q0 = np.cross(m(ARM), m(PALM)); q = q - ax * np.dot(q, ax); ang = math.atan2(np.dot(np.cross(q0, q), ax), np.dot(q0, q)) if np.linalg.norm(q) > .2 else 0
        Df = Df @ axis(ax, np.clip(ang, -1.9, 1.9) * .55)
        L['upperarm' + S] = W_.T @ Du; L['forearm' + S] = Du.T @ Df; L['hand' + S] = Df.T @ Dh
        fa = np.cross(m(ARM), m(PALM)); c = float(p['c' + sd]); L['fingers1' + S] = axis(fa, c * D); L['fingers2' + S] = axis(fa, c * 1.25 * D); th = float(p['t' + sd]); L['thumb1' + S] = axis(np.cross(m(THUMB), m(PALM)), th * D) @ axis(m(ARM), 0); L['thumb2' + S] = axis(np.cross(m(ARM), m(PALM)), th * .8 * D)
        hip = X['pelvis'] + W['pelvis'] @ (jj('thigh') - J['pelvis']); ank = jj('foot') + p['f' + sd]; k1, k2 = np.linalg.norm(J['calf'] - J['thigh']), np.linalg.norm(J['foot'] - J['calf'])
        if p['local'] == 2: ank = p['f' + sd] + A([jj('foot')[0], 0, 0])
        u, f, hg = ik(hip, ank, k1, k2, p['k' + sd]); r1, r2 = unit(jj('calf') - jj('thigh')), unit(jj('foot') - jj('calf')); h0 = np.cross(A([0, 0, -1.]), A([0, -1., 0]))
        Dt = frame(u, hg) @ frame(r1, h0).T; Dc = frame(f, hg) @ frame(r2, h0).T; Dfo = Rz(p['yaw' + sd]) @ Rx(-float(p['pi' + sd]))
        L['thigh' + S] = W['pelvis'].T @ Dt; L['calf' + S] = Dt.T @ Dc; L['foot' + S] = Dc.T @ Dfo; L['toe' + S] = Rx(float(min(0, p['pi' + sd])) * .5 if p['local'] != 2 else 0)
    return L, X['pelvis']
def flipv(v): return v * A([-1, 1, 1])
