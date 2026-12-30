"""All props: chunky, rounded, vertex-coloured, one shared material. python3 furniture.py -> props.glb"""
import bpy, bmesh, sys, os, math, numpy as np, mathutils
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
V = mathutils.Vector; PROPS = {}
def hexc(h): h = h.lstrip('#'); return tuple(((int(h[i:i + 2], 16) / 255) ** 2.2) for i in (0, 2, 4))
WOOD, WOOD2, DARK, CREAM, SAGE, PLUM, ORANGE = '#c98f5c', '#a86f43', '#5b4636', '#fbf0dc', '#8fae84', '#96799f', '#f0924a'
WHITE, GREY, PINK, SKY, LEAF, LEAF2, STEEL = '#fffaf0', '#8b8580', '#f2b0a5', '#a8d4de', '#7fb069', '#5e9455', '#cfcac2'

class K:
    """Collects primitive parts into one mesh."""
    def __init__(s): s.v, s.f, s.c = [], [], []
    def _bm(s, bm, col, M=None, shade=.10):
        if M is not None: bm.transform(M)
        bm.verts.ensure_lookup_table(); zs = [v.co.z for v in bm.verts]; lo, hi = min(zs), max(zs); o = len(s.v); base = hexc(col)
        for v in bm.verts: s.v.append(tuple(v.co)); k = 1 - shade * (1 - (v.co.z - lo) / max(hi - lo, 1e-4)); s.c.append([x * k for x in base])
        bm.faces.ensure_lookup_table(); s.f += [[v.index + o for v in f.verts] for f in bm.faces]; bm.free(); return s
    @staticmethod
    def M(c, r): return mathutils.Matrix.Translation(c) @ mathutils.Euler([math.radians(x) for x in r]).to_matrix().to_4x4()
    def box(s, c, size, col, b=.025, r=(0, 0, 0), seg=2, taper=1.0):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            t = taper if v.co.z > 0 else 1; v.co = V((v.co.x * size[0] * t, v.co.y * size[1] * t, v.co.z * size[2]))
        b = min(b, min(size) * .48)
        if b > 0: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=seg, affect='EDGES', profile=.5)
        return s._bm(bm, col, K.M(c, r))
    def cyl(s, c, rad, h, col, r=(0, 0, 0), r2=None, n=14, b=.012):
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=rad, radius2=rad if r2 is None else r2, depth=h)
        if b > 0: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if len(e.link_faces) == 2 and any(len(f.verts) > 4 for f in e.link_faces)], offset=min(b, h * .4, rad * .4), segments=2, affect='EDGES', profile=.5)
        return s._bm(bm, col, K.M(c, r))
    def ball(s, c, size, col, sub=2, noise=0, seed=0, r=(0, 0, 0), shade=.28):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); g = np.random.default_rng(seed); ph = g.uniform(0, 6, 3); sz = (size,) * 3 if isinstance(size, (int, float)) else size
        for v in bm.verts:
            k = 1 + noise * (math.sin(v.co.x * 4 + ph[0]) + math.sin(v.co.y * 4.6 + ph[1]) + math.sin(v.co.z * 4.2 + ph[2])) / 3; v.co = V((v.co.x * sz[0] * k, v.co.y * sz[1] * k, v.co.z * sz[2] * k))
        return s._bm(bm, col, K.M(c, r), shade)
    def tube(s, pts, rad, col, n=8, closed=False):
        pts = [V(p) for p in pts]; bm = bmesh.new(); rings = []; m = len(pts); rr = rad if isinstance(rad, (list, tuple)) else [rad] * m; up = V((0, 0, 1))
        for i, p in enumerate(pts):
            t = ((pts[(i + 1) % m] - pts[i - 1]) if closed else (pts[min(i + 1, m - 1)] - pts[max(i - 1, 0)])).normalized(); a = t.cross(up if abs(t.z) < .95 else V((1, 0, 0))).normalized(); b = t.cross(a)
            rings.append([bm.verts.new(p + (a * math.cos(k * 2 * math.pi / n) + b * math.sin(k * 2 * math.pi / n)) * rr[i]) for k in range(n)])
        for i in range(m if closed else m - 1):
            A_, B_ = rings[i], rings[(i + 1) % m]
            for k in range(n): bm.faces.new([A_[k], B_[k], B_[(k + 1) % n], A_[(k + 1) % n]])
        if not closed: bm.faces.new(rings[0]); bm.faces.new(rings[-1][::-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.verts.index_update(); return s._bm(bm, col)
    def leaf(s, base, tip, w, col, droop=.0, n=5):
        a, b = V(base), V(tip); bm = bmesh.new(); d = b - a; sd = d.cross(V((0, 0, 1))).normalized(); R = []
        for i in range(n + 1):
            t = i / n; p = a + d * t + V((0, 0, -droop * t * t + droop * .5 * math.sin(math.pi * t))); k = w * math.sin(math.pi * min(.98, .12 + t * .88)) ** .8
            R.append((bm.verts.new(p - sd * k + V((0, 0, k * .35))), bm.verts.new(p), bm.verts.new(p + sd * k + V((0, 0, k * .35)))))
        for x, y in zip(R, R[1:]):
            for q in ([x[0], x[1], y[1], y[0]], [x[1], x[2], y[2], y[1]]): bm.faces.new(q); 
        geom = bmesh.ops.duplicate(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:]); fs = [g for g in geom['geom'] if isinstance(g, bmesh.types.BMFace)]
        for f in fs: f.normal_flip()
        bm.verts.index_update(); return s._bm(bm, col, None, .2)
    def quad(s, c, w, h, col, r=(90, 0, 0)):
        bm = bmesh.new(); vs = [bm.verts.new((x * w / 2, y * h / 2, 0)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; bm.faces.new(vs); bm.verts.index_update(); return s._bm(bm, col, K.M(c, r), 0)

def prop(fn): k = K(); fn(k); PROPS[fn.__name__] = k; return fn
def legs(k, w, d, h, col, r=.022, ins=.05):
    for x in (-1, 1):
        for y in (-1, 1): k.cyl((x * (w / 2 - ins), y * (d / 2 - ins), h / 2), r, h, col, n=8, b=0)

# ---- room -----------------------------------------------------------------
@prop
def bed(k):
    k.box((0, 0, .13), (.98, 1.98, .16), WOOD, .04); k.box((0, .97, .34), (1.0, .08, .56), WOOD2, .04); k.box((0, 0, .27), (.92, 1.88, .16), CREAM, .06, seg=3)
    k.box((0, -.30, .305), (.98, 1.30, .15), SAGE, .06, seg=3); k.box((0, .33, .372), (.97, .20, .05), WHITE, .025); k.box((0, .70, .385), (.60, .32, .13), WHITE, .06, seg=3)
@prop
def bed_nice(k):
    k.box((0, 0, .14), (1.14, 2.02, .20), '#e9d3b2', .06); k.box((0, .97, .46), (1.18, .12, .78), PLUM, .06, seg=3); k.box((0, 0, .29), (1.06, 1.90, .17), WHITE, .07, seg=3)
    k.box((0, -.28, .325), (1.14, 1.34, .16), PLUM, .07, seg=3); k.box((0, .36, .40), (1.12, .22, .05), PINK, .025)
    for x in (-.27, .27): k.box((x, .72, .41), (.46, .32, .14), WHITE, .06, seg=3)
    k.box((0, .58, .46), (.30, .22, .13), ORANGE, .06, r=(18, 0, 0), seg=3)
@prop
def desk(k):
    k.box((0, 0, .54), (1.30, .56, .045), WOOD, .02); legs(k, 1.30, .56, .52, WOOD2, .028); k.box((.44, .02, .40), (.34, .46, .22), WOOD2, .02); k.ball((.44, -.225, .42), .018, CREAM, 1)
@prop
def desk_wide(k):
    k.box((0, 0, .54), (1.62, .62, .05), '#f3e3c6', .022)
    for x in (-.62, .62): k.box((x, 0, .26), (.32, .54, .50), SAGE, .03)
    for x in (-.62, .62):
        for z in (.14, .37): k.box((x, -.275, z), (.26, .02, .18), '#a9c49d', .01); k.ball((x, -.292, z), .018, CREAM, 1)
@prop
def chair(k):
    k.box((0, 0, .28), (.36, .34, .04), WOOD, .02); legs(k, .36, .34, .27, WOOD2, .02, .04); k.box((0, .155, .52), (.34, .035, .20), WOOD, .017)
    for x in (-.13, .13): k.cyl((x, .155, .36), .016, .22, WOOD2, n=8, b=0)
@prop
def chair_ergo(k):
    k.box((0, 0, .27), (.42, .40, .07), PLUM, .034, seg=3); k.box((0, .20, .56), (.38, .07, .42), PLUM, .034, seg=3, r=(-6, 0, 0)); k.cyl((0, 0, .15), .025, .18, GREY, n=8, b=0)
    for i in range(5): a = i * math.tau / 5; k.tube([(0, 0, .07), (.20 * math.sin(a), .20 * math.cos(a), .045)], .018, GREY, 6); k.ball((.20 * math.sin(a), .20 * math.cos(a), .025), .026, DARK, 1)
    for x in (-.235, .235): k.box((x, .02, .40), (.05, .22, .03), DARK, .014); k.cyl((x, .06, .33), .014, .13, GREY, n=6, b=0)
def laptop_(k, body, scr, w, d, h):
    k.box((0, 0, .008), (w, d, .016), body, .007); k.box((0, .01, .0165), (w * .86, d * .48, .004), '#3a3638', 0); k.box((0, d / 2 + .028, h / 2 + .012), (w, .012, h), body, .006, r=(-12, 0, 0)); k.quad((0, d / 2 + .0205, h / 2 + .013), w * .92, h * .88, scr, (78, 0, 0))
prop(type(laptop_)(laptop_.__code__, globals(), 'laptop_old')) if False else None
@prop
def laptop_old(k): laptop_(k, '#6f6a6d', SKY, .30, .20, .19); k.box((.10, .127, .15), (.05, .004, .035), ORANGE, 0, r=(-12, 0, 0))
@prop
def laptop_pro(k): laptop_(k, '#e8e3db', '#b9e0d6', .36, .23, .23)
@prop
def monitor(k): k.cyl((0, .02, .012), .10, .02, GREY); k.cyl((0, .03, .10), .018, .18, GREY, n=8, b=0); k.box((0, 0, .30), (.56, .035, .33), '#46414a', .015); k.quad((0, -.019, .305), .52, .28, '#a8d4de')
@prop
def wardrobe(k):
    k.box((0, 0, .72), (.86, .46, 1.36), WOOD, .04)
    for x in (-.205, .205): k.box((x, -.225, .74), (.375, .03, 1.18), '#dba873', .02)
    for x in (-.05, .05): k.ball((x, -.25, .74), .022, CREAM, 1)
    for x in (-.34, .34): k.cyl((x, 0, .03), .035, .06, WOOD2, n=8, b=0)
@prop
def shelf(k):
    k.box((0, .10, .55), (.70, .03, 1.08), WOOD2, .01)
    for x in (-.35, .35): k.box((x, 0, .55), (.04, .26, 1.10), WOOD, .015)
    for z in (.05, .40, .75, 1.09): k.box((0, 0, z), (.72, .27, .04), WOOD, .015)
    g = np.random.default_rng(4); cs = [ORANGE, PLUM, SAGE, PINK, SKY, CREAM, '#e2c15c']
    for z in (.42, .77):
        x = -.29
        while x < (.12 if z < .5 else .02): w = g.uniform(.035, .06); h = g.uniform(.18, .26); k.box((x + w / 2, -.01, z + h / 2), (w * .92, .17, h), cs[g.integers(7)], .006); x += w
    k.ball((.20, -.02, .49), .075, PINK, 2); k.cyl((.20, 0, .84), .06, .10, ORANGE, r2=.075); k.ball((.20, 0, .94), (.09, .09, .08), LEAF, 2, .15); k.box((.0, 0, .17), (.50, .20, .18), '#e9d3b2', .03)
@prop
def rug(k):
    k.cyl((0, 0, .008), .85, .016, PLUM, n=36, b=.006); k.cyl((0, 0, .012), .72, .016, CREAM, n=36, b=.004); k.cyl((0, 0, .016), .60, .016, '#b79bbf', n=36, b=.004)
@prop
def rug_batik(k):
    k.box((0, 0, .008), (2.0, 1.3, .016), ORANGE, .007); k.box((0, 0, .012), (1.84, 1.14, .016), CREAM, .007)
    for x in range(5):
        for y in range(3):
            for a in (45, -45): k.box((-.72 + x * .36, -.36 + y * .36, .0205), (.24, .075, .004), SAGE if (x + y) % 2 else PLUM, 0, r=(0, 0, a))
@prop
def lamp_floor(k): k.cyl((0, 0, .02), .13, .04, WOOD2); k.cyl((0, 0, .60), .016, 1.14, WOOD, n=8, b=0); k.cyl((0, 0, 1.20), .20, .26, '#ffe2a6', r2=.13, n=18)
@prop
def plant(k):
    k.cyl((0, 0, .13), .12, .26, '#d9825b', r2=.16); k.cyl((0, 0, .262), .135, .01, DARK, b=0)
    for i in range(9): a = i * 2.4; r_ = .20 + .05 * (i % 3); h = .52 + .05 * (i % 4); k.tube([(0, 0, .26), (math.sin(a) * r_ * .5, math.cos(a) * r_ * .5, h * .85), (math.sin(a) * r_ * .8, math.cos(a) * r_ * .8, h)], .008, LEAF2, 5); k.leaf((math.sin(a) * r_ * .7, math.cos(a) * r_ * .7, h), (math.sin(a) * (r_ + .22), math.cos(a) * (r_ + .22), h - .04), .095, LEAF if i % 2 else LEAF2, .06)
@prop
def dispenser(k): k.box((0, 0, .34), (.32, .30, .66), WHITE, .04); k.cyl((0, 0, .84), .13, .34, SKY, n=18, b=.05); k.box((0, -.155, .44), (.20, .02, .14), '#d8d2c8', .01); k.cyl((-.05, -.17, .47), .014, .05, SKY, (90, 0, 0), n=8, b=0); k.cyl((.05, -.17, .47), .014, .05, PINK, (90, 0, 0), n=8, b=0)
@prop
def kitchenette(k):
    k.box((0, 0, .30), (.96, .46, .56), '#efe0c4', .03); k.box((0, 0, .595), (1.0, .50, .045), WOOD, .02)
    for x in (-.24, .24): k.box((x, -.235, .29), (.42, .02, .44), SAGE, .012); k.ball((x + (.15 if x < 0 else -.15), -.252, .42), .018, CREAM, 1)
    k.box((-.22, 0, .64), (.36, .32, .05), '#54505a', .015); k.cyl((-.22, 0, .675), .09, .02, DARK); k.cyl((-.22, 0, .75), .12, .12, ORANGE); k.cyl((-.22, 0, .82), .125, .02, '#d97a35'); k.ball((-.22, 0, .84), .02, DARK, 1); k.tube([(-.10, 0, .77), (.02, -.02, .78)], .014, DARK, 6)
    k.cyl((.24, .06, .69), .04, .14, SAGE); k.cyl((.36, .02, .66), .045, .09, PINK)
@prop
def fan(k):
    k.cyl((0, 0, .02), .14, .04, SAGE); k.cyl((0, 0, .32), .02, .58, STEEL, n=8, b=0); k.tube([(.19 * math.cos(a), 0, .74 + .19 * math.sin(a)) for a in np.linspace(0, math.tau, 20, endpoint=False)], .013, SAGE, 6, True); k.cyl((0, .03, .74), .06, .10, SAGE, (90, 0, 0))
    for i in range(3): k.box((.09 * math.cos(i * math.tau / 3), -.01, .74 + .09 * math.sin(i * math.tau / 3)), (.15, .012, .07), CREAM, .005, r=(0, -math.degrees(i * math.tau / 3), 0))
    for i in range(6): a = i * math.tau / 6; k.tube([(0, -.05, .74), (.19 * math.cos(a), -.012, .74 + .19 * math.sin(a))], .004, STEEL, 4)
@prop
def ringlight(k):
    for i in range(3): a = i * math.tau / 3; k.tube([(0, 0, .32), (.20 * math.sin(a), .20 * math.cos(a), .012)], .012, '#46414a', 6)
    k.cyl((0, 0, .70), .012, .80, '#46414a', n=6, b=0); k.tube([(.17 * math.cos(a), 0, 1.24 + .17 * math.sin(a)) for a in np.linspace(0, math.tau, 24, endpoint=False)], .026, '#fff3cf', 8, True); k.box((0, 0, 1.24), (.07, .015, .13), DARK, .006)
@prop
def camera_kit(k):
    for i in range(3): a = i * math.tau / 3 + .5; k.tube([(0, 0, .72), (.24 * math.sin(a), .24 * math.cos(a), .012)], .015, '#46414a', 6)
    k.box((0, 0, .82), (.20, .12, .14), '#3c383d', .025); k.cyl((0, -.10, .82), .05, .11, '#575159', (90, 0, 0)); k.cyl((0, -.158, .82), .038, .01, SKY, (90, 0, 0), b=0); k.box((0, .0, .905), (.07, .07, .04), '#3c383d', .012); k.box((.07, -.055, .86), (.03, .02, .02), ORANGE, .005)
@prop
def mic(k): k.cyl((0, 0, .01), .05, .02, '#46414a'); k.cyl((0, 0, .07), .008, .11, STEEL, n=6, b=0); k.cyl((0, 0, .17), .032, .12, PLUM, n=12, b=.02)
@prop
def phone(k): k.box((0, 0, 0), (.075, .014, .145), '#3a3540', .006); k.quad((0, -.0085, 0), .064, .128, '#bfe3dc')
@prop
def bowl(k): k.cyl((0, 0, .03), .045, .06, ORANGE, r2=.08); k.cyl((0, 0, .058), .070, .012, '#f7d98a', b=0); k.ball((.02, .01, .066), (.03, .025, .015), WHITE, 1); k.ball((-.03, -.01, .066), (.02, .02, .014), LEAF, 1)
@prop
def clipboard(k): k.box((0, 0, .125), (.180, .014, .250), '#a8714a', .008); k.quad((0, -.0085, .115), .150, .200, '#fffaf0'); k.box((0, -.010, .235), (.070, .020, .030), '#8d8177', .006); [k.box((-.012 * (i % 2), -.0095, .185 - i * .032), (.105 - .024 * (i % 2), .002, .008), '#cbb7a4', 0) for i in range(5)]
@prop
def book(k): k.box((0, 0, .105), (.150, .040, .210), '#7f9f8c', .008); k.box((.006, 0, .105), (.146, .030, .200), '#fbefd9', .004); k.box((0, -.0205, .130), (.090, .003, .050), '#f6cf78', 0)
@prop
def tablet(k): k.box((0, 0, .105), (.165, .014, .215), '#4a434d', .010); k.quad((0, -.0085, .108), .142, .180, '#cfe4e0'); k.box((-.02, -.0095, .150), (.070, .002, .040), '#f0a878', 0); k.box((.0, -.0095, .080), (.110, .002, .012), '#b094ae', 0)
@prop
def walkie(k): k.box((0, 0, .070), (.058, .036, .140), '#3f3a44', .012); k.cyl((.016, 0, .175), .007, .080, '#2f2a33', n=8, b=0); k.box((0, -.019, .095), (.036, .003, .030), '#a9c49d', 0); k.box((0, -.019, .045), (.036, .003, .030), '#6d6673', 0)
@prop
def lollipop(k): k.cyl((0, 0, .070), .006, .140, '#fffaf0', n=8, b=0); k.cyl((0, 0, .175), .050, .024, '#f08f8a', (90, 0, 0), n=20, b=.010); k.cyl((0, -.006, .175), .028, .020, '#fbdca0', (90, 0, 0), n=16, b=.006)
@prop
def takeaway(k): k.cyl((0, 0, .055), .032, .110, '#fbefd9', r2=.042, n=16); k.cyl((0, 0, .055), .038, .044, '#a8714a', r2=.041, n=16, b=0); k.cyl((0, 0, .116), .045, .016, '#5a3d32', n=16, b=.005)
@prop
def skewer(k): k.cyl((0, 0, .075), .004, .200, '#d9b88a', n=6, b=0); [k.ball((0, 0, .095 + i * .036), (.022, .022, .019), c, 1) for i, c in enumerate(('#e2a25c', '#d98d4e', '#e2a25c'))]
@prop
def mug(k): k.cyl((0, 0, .045), .036, .09, CREAM, r2=.04); k.cyl((0, 0, .086), .033, .006, '#7a4e33', b=0); k.tube([(.036, 0, .07), (.066, 0, .065), (.066, 0, .03), (.036, 0, .025)], .008, CREAM, 6)
@prop
def window(k):
    k.box((0, 0, 0), (1.10, .07, .90), WHITE, .025); k.quad((0, -.037, 0), .96, .76, '#bfe6f2'); k.box((0, -.04, 0), (.035, .02, .78), WHITE, .006); k.box((0, -.04, 0), (.98, .02, .035), WHITE, .006); k.box((0, -.06, -.47), (1.22, .16, .05), WOOD, .02)
    for x in (-1, 1):
        for i in range(3): k.box((x * (.43 + i * .075), -.085 - .012 * (i % 2), .02), (.085, .045, .98), PINK if i % 2 else '#f6c3b8', .02)
    k.tube([(-.70, -.09, .54), (.70, -.09, .54)], .015, WOOD2, 6); k.cyl((.30, -.07, -.39), .045, .09, ORANGE, r2=.055); k.ball((.30, -.07, -.31), .07, LEAF, 2, .2)
@prop
def door(k): k.box((0, 0, .74), (.86, .08, 1.52), WOOD2, .03); k.box((0, -.03, .72), (.70, .06, 1.40), SAGE, .03); k.box((0, -.065, 1.06), (.46, .02, .44), '#a9c49d', .015); k.box((0, -.065, .42), (.46, .02, .52), '#a9c49d', .015); k.ball((.27, -.085, .70), .032, '#f2cf6b', 2)
@prop
def poster(k):
    k.box((0, 0, 0), (.46, .02, .60), CREAM, .006); k.quad((0, -.012, .04), .40, .44, ORANGE); k.cyl((0, -.013, .08), .12, .004, '#ffe2a6', (90, 0, 0), b=0); k.box((0, -.014, -.12), (.40, .002, .10), PLUM, 0); k.box((-.05, -.013, -.235), (.26, .002, .025), DARK, 0)
@prop
def corkboard(k):
    k.box((0, 0, 0), (.80, .03, .54), WOOD2, .012); k.quad((0, -.017, 0), .72, .46, '#dcae78')
    for x, z, w, h, c, a in ((-.23, .09, .16, .16, '#ffe9a8', 5), (-.02, .11, .15, .15, PINK, -4), (.20, .08, .18, .13, SKY, 3), (-.20, -.12, .18, .12, WHITE, -3), (.04, -.10, .14, .16, '#cfe3bd', 6), (.24, -.12, .13, .15, '#ffe9a8', -5)): k.box((x, -.02, z), (w, .004, h), c, 0, r=(0, a, 0)); k.ball((x, -.026, z + h * .42), .010, ORANGE, 1)
@prop
def string_lights(k):
    pts = [(x, 0, -.16 * (1 - (((x + 1.2) % .8 - .4) / .4) ** 2)) for x in np.linspace(-1.2, 1.2, 25)]; k.tube(pts, .005, DARK, 4)
    for i in range(1, 25, 2): x, y, z = pts[i]; k.ball((x, y, z - .035), (.022, .022, .03), '#ffdf8a', 1, shade=0)
@prop
def cushion(k): k.box((0, 0, .07), (.44, .44, .14), ORANGE, .065, seg=3)
# ---- cafe -----------------------------------------------------------------
@prop
def counter(k):
    k.box((0, 0, .34), (2.3, .52, .66), '#efe0c4', .03); k.box((0, 0, .69), (2.42, .62, .055), WOOD, .025)
    for i in range(9): k.box((-1.02 + i * .255, -.265, .34), (.225, .025, .56), SAGE if i % 2 else '#a9c49d', .012)
@prop
def espresso(k):
    k.box((0, 0, .16), (.50, .34, .28), ORANGE, .05, seg=3); k.box((0, -.02, .015), (.52, .40, .03), STEEL, .012); k.box((0, 0, .32), (.46, .30, .04), STEEL, .015)
    for x in (-.12, .12): k.cyl((x, -.19, .17), .032, .05, DARK); k.tube([(x, -.20, .15), (x, -.30, .145)], .011, WOOD2, 6)
    for x in (-.14, 0, .14): k.cyl((x, .02, .375), .035, .07, CREAM, r2=.042)
    k.cyl((0, -.175, .25), .03, .01, WHITE, (90, 0, 0))
@prop
def cake_display(k):
    k.box((0, 0, .04), (.56, .36, .08), WOOD2, .02); k.box((0, 0, .33), (.56, .36, .03), WOOD2, .012)
    for x in (-.26, .26):
        for y in (-.16, .16): k.cyl((x, y, .2), .01, .24, STEEL, n=6, b=0)
    for i, c in enumerate((PINK, '#7a4e33', '#f2cf6b')): k.cyl((-.17 + i * .17, 0, .115), .065, .07, c, n=14); k.ball((-.17 + i * .17, 0, .165), .018, ORANGE if i else '#d9534f', 1)
@prop
def cafe_table(k): k.cyl((0, 0, .535), .36, .045, WOOD, n=24, b=.018); k.cyl((0, 0, .27), .035, .50, WOOD2, n=10, b=0); k.cyl((0, 0, .02), .20, .04, WOOD2, n=18)
@prop
def stool(k):
    k.cyl((0, 0, .275), .17, .05, PLUM, n=18, b=.02)
    for i in range(4): a = i * math.tau / 4 + .8; k.tube([(.09 * math.sin(a), .09 * math.cos(a), .26), (.15 * math.sin(a), .15 * math.cos(a), .0)], .017, WOOD2, 6)
@prop
def menu_board(k):
    k.box((0, 0, 0), (1.10, .05, .66), WOOD2, .02); k.quad((0, -.027, 0), 1.0, .56, '#4b5a4c')
    for i in range(4):
        for s_ in (-1, 1): k.box((s_ * .25 - .04, -.03, .10 - i * .10), (.26, .004, .022), '#f3ead6', 0); k.box((s_ * .25 + .17, -.03, .10 - i * .10), (.06, .004, .022), '#f2cf6b', 0)
    k.box((0, -.03, .21), (.42, .004, .04), ORANGE, 0)
@prop
def pendant(k): k.cyl((0, 0, .28), .006, .50, DARK, n=6, b=0); k.cyl((0, 0, 0), .16, .16, '#ffcf85', r2=.05, n=18); k.ball((0, 0, -.07), .045, '#fff3cf', 1, shade=0)
@prop
def banner_soon(k):
    k.box((0, 0, 0), (1.5, .02, .34), ORANGE, .008); k.box((0, -.012, .03), (1.05, .004, .07), WHITE, 0); k.box((0, -.012, -.08), (.6, .004, .04), '#ffe2a6', 0)
# ---- neighbourhood --------------------------------------------------------
def roof(k, z, w, d, h, col, col2):
    for s_ in (-1, 1): L = math.hypot(d / 2, h); a = math.degrees(math.atan2(h, d / 2)); k.box((0, s_ * d / 4, z + h / 2), (w, L + .14, .12), col, .05, r=(-s_ * a, 0, 0)) ; 
    for s_ in (-1, 1):
        for i in range(1, 4): t = i / 4; k.box((0, s_ * (d / 2) * t, z + h * (1 - t) + .065), (w + .02, .05, .05), col2, .02, r=(-s_ * math.degrees(math.atan2(h, d / 2)), 0, 0))
    k.cyl((0, 0, z + h + .05), .09, w + .08, col2, (0, 90, 0), n=10)
def gable(k, z, w, d, h, col):
    for x in (-w / 2, w / 2):
        bm = bmesh.new(); vs = [bm.verts.new((x + t, y, zz)) for t in (-.04, .04) for y, zz in ((-d / 2, z), (d / 2, z), (0, z + h))]
        for q in ((0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)): bm.faces.new([vs[i] for i in q])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.verts.index_update(); k._bm(bm, col)
def win(k, x, y, z, w=.62, h=.62, c='#ffe9b0'): k.box((x, y, z), (w, .08, h), WHITE, .03); k.quad((x, y - .042, z), w - .14, h - .14, c); k.box((x, y - .045, z), (.03, .015, h - .1), WHITE, 0); k.box((x, y - .045, z), (w - .1, .015, .03), WHITE, 0); k.box((x, y - .08, z - h / 2 - .02), (w + .10, .16, .05), WOOD, .02)
@prop
def house_kos(k):
    k.box((0, 0, 1.0), (4.4, 2.8, 2.0), '#fbe7c6', .06); k.box((0, 0, .14), (4.5, 2.9, .28), '#c9b8a0', .05); gable(k, 2.0, 4.3, 2.7, 1.05, '#f3d7a8'); roof(k, 1.95, 4.9, 3.3, 1.15, '#d9775a', '#c4644a')
    k.box((-.95, -1.42, .78), (.94, .10, 1.56), WOOD2, .03); k.box((-.95, -1.46, .76), (.76, .08, 1.42), SAGE, .03); k.ball((-.66, -1.52, .74), .035, '#f2cf6b', 2); win(k, .45, -1.42, 1.02); win(k, 1.45, -1.42, 1.02)
    k.box((-.95, -1.72, .05), (1.3, .66, .10), '#d8c9b2', .03); k.box((-.95, -1.75, 1.72), (1.4, .75, .08), '#d9775a', .03, r=(14, 0, 0))
    for x in (-1.52, -.38): k.cyl((x, -2.02, .82), .035, 1.60, WHITE, n=8, b=0)
    k.box((.95, -1.47, 1.62), (1.1, .05, .26), PLUM, .03)
    for i in range(6): k.box((.58 + i * .15, -1.50, 1.62), (.08, .01, .09), CREAM, .0)
@prop
def cafe_building(k):
    k.box((0, 0, 1.1), (4.2, 3.0, 2.2), '#a9c49d', .06); k.box((0, 0, .14), (4.3, 3.1, .28), '#c9b8a0', .05); k.box((0, 0, 2.28), (4.5, 3.3, .20), CREAM, .06); k.box((0, -1.2, 2.62), (3.3, .22, .60), WOOD2, .05); k.box((0, -1.32, 2.62), (3.1, .04, .46), CREAM, .03)
    k.cyl((-1.18, -1.36, 2.60), .13, .05, ORANGE, (90, 0, 0)); 
    for i, w in enumerate((.20, .14, .22, .12, .18, .20)): k.box((-.80 + i * .33, -1.35, 2.62), (w, .02, .16), DARK, .008)
    k.box((-1.1, -1.52, .82), (.96, .10, 1.62), WOOD2, .03); k.box((-1.1, -1.56, .80), (.78, .06, 1.48), ORANGE, .03); k.quad((-1.1, -1.592, 1.08), .54, .66, '#ffe9b0'); k.ball((-.80, -1.62, .74), .035, CREAM, 2)
    k.box((.75, -1.52, 1.05), (1.9, .08, 1.10), WHITE, .03); k.quad((.75, -1.562, 1.05), 1.74, .94, '#ffe9b0'); [k.box((.75 + x, -1.565, 1.05), (.04, .02, .98), WHITE, 0) for x in (-.45, .45)]
    for i in range(8): k.box((-1.75 + i * .50, -1.85, 1.86), (.50, .80, .06), ORANGE if i % 2 else WHITE, .02, r=(20, 0, 0)); k.cyl((-1.75 + i * .50, -2.23, 1.70), .25, .03, ORANGE if i % 2 else WHITE, (90, 0, 0), n=16, b=0)
    k.box((1.3, -1.95, .12), (.9, .30, .22), WOOD, .03); [k.ball((.98 + i * .21, -1.95, .30), .12, c, 2, .15, i) for i, c in enumerate((LEAF, PINK, LEAF2, '#f2cf6b'))]
@prop
def warung(k):
    k.box((0, .3, .95), (2.6, 1.4, 1.9), SKY, .05); k.box((0, -.55, .38), (2.6, .42, .74), WOOD, .03); k.box((0, -.58, .77), (2.74, .54, .06), CREAM, .025); k.box((0, -.395, 1.28), (2.3, .04, .90), '#6d5548', .02)
    k.box((0, -.55, 2.0), (3.0, 1.9, .10), '#d9775a', .04, r=(10, 0, 0)); k.box((0, -1.30, 1.70), (2.4, .05, .30), '#f2cf6b', .02); [k.box((-.8 + i * .32, -1.33, 1.70), (.18, .01, .12), '#c4644a', 0) for i in range(6)]
    for x in (-1.25, 1.25): k.cyl((x, -1.2, .9), .035, 1.8, WOOD2, n=8, b=0)
    g = np.random.default_rng(1); cs = [ORANGE, PINK, '#f2cf6b', LEAF, PLUM, WHITE]
    for i in range(9): k.cyl((-1.05 + i * .26, -.62, .88), .06, .17, cs[i % 6], n=10)
    for i in range(10): k.box((-1.0 + i * .22, -.42, 1.52 - .06 * (i % 2)), (.13, .03, .20), cs[(i * 5 + 1) % 6], .01)
def trunk(k, pts, r0, r1, col=WOOD2): n = len(pts); k.tube(pts, [r0 + (r1 - r0) * i / (n - 1) for i in range(n)], col, 8)
@prop
def tree(k):
    trunk(k, [(0, 0, -.05), (.03, 0, .5), (0, .02, 1.0), (.02, 0, 1.4)], .17, .10); k.ball((0, 0, 1.85), (.80, .80, .66), LEAF, 2, .16, 1); k.ball((.42, -.22, 1.60), (.46, .46, .38), LEAF2, 2, .16, 2); k.ball((-.42, -.10, 1.62), (.48, .46, .40), '#8fbd74', 2, .16, 3); k.ball((.05, .30, 2.22), (.46, .46, .36), '#98c67c', 2, .16, 4)
@prop
def mango_tree(k):
    trunk(k, [(0, 0, -.05), (-.04, 0, .5), (.02, 0, 1.1), (0, 0, 1.6)], .22, .12, '#8c6242'); k.ball((0, 0, 2.15), (1.05, 1.05, .80), LEAF2, 2, .14, 5); k.ball((.60, -.30, 1.85), (.55, .55, .45), LEAF, 2, .15, 6); k.ball((-.60, -.15, 1.88), (.56, .55, .46), LEAF, 2, .15, 7); k.ball((0, .25, 2.65), (.60, .60, .45), '#8fbd74', 2, .15, 8)
@prop
def mango_fruit(k):
    for x, y, z in ((.45, -.80, 1.62), (-.30, -.98, 1.90), (-.82, -.55, 1.62), (.10, -.95, 1.52)): k.tube([(x, y, z + .18), (x, y, z + .08)], .010, WOOD2, 5); k.ball((x, y, z), (.085, .075, .11), '#f7b045', 2, shade=.1)
@prop
def palm(k):
    trunk(k, [(0, 0, -.05), (.06, 0, .8), (.16, 0, 1.6), (.32, 0, 2.4)], .14, .085, '#b38a62')
    for i in range(6): z = .3 + i * .36; k.tube([(.02 + .30 * (z / 2.4) ** 1.6 + .135 * math.cos(a) * (1 - z * .14), .135 * math.sin(a) * (1 - z * .14), z) for a in np.linspace(0, math.tau, 8, endpoint=False)], .018, '#9a744f', 4, True)
    for i in range(9): a = i * math.tau / 9; L = 1.05; k.leaf((.32, 0, 2.42), (.32 + L * math.cos(a), L * math.sin(a), 2.42 - .22 + .12 * (i % 2)), .17, LEAF if i % 2 else LEAF2, .42, 6)
    for a in (0.4, 2.4, 4.4): k.ball((.32 + .13 * math.cos(a), .13 * math.sin(a), 2.30), .095, '#8a5e3c', 2)
@prop
def banana(k):
    trunk(k, [(0, 0, -.05), (0, 0, .5), (.02, 0, 1.05)], .12, .07, '#a9b86a')
    for i in range(7): a = i * 2.4; k.leaf((0, 0, 1.0), (.62 * math.cos(a), .62 * math.sin(a), 1.35 + .1 * (i % 3)), .17, ['#9cc868', LEAF, '#86b85c'][i % 3], .32, 6)
@prop
def frangipani(k):
    trunk(k, [(0, 0, -.05), (0, 0, .5), (.05, 0, .85)], .11, .07, '#a89a86')
    for i, a in enumerate((0, 2.1, 4.2)): x, y = .42 * math.cos(a), .42 * math.sin(a); k.tube([(.05, 0, .8), (x * .6, y * .6, 1.1), (x, y, 1.35)], [.06, .05, .04], '#a89a86', 7); k.ball((x, y, 1.50), (.36, .36, .24), LEAF, 2, .15, i)
    g = np.random.default_rng(3)
    for i in range(13):
        a = g.uniform(0, 6.28); c = (0, 2.1, 4.2)[i % 3]; x, y = .42 * math.cos(c) + .28 * math.cos(a), .42 * math.sin(c) + .28 * math.sin(a); k.ball((x, y, 1.60 + .06 * math.sin(i)), (.065, .065, .035), WHITE, 1, shade=0); k.ball((x, y, 1.635 + .06 * math.sin(i)), .022, '#f7c948', 1, shade=0)
@prop
def bush(k): k.ball((0, 0, .20), (.40, .34, .30), LEAF2, 2, .18, 9); k.ball((.26, -.05, .15), (.25, .23, .21), LEAF, 2, .15, 2); [k.ball((.32 * math.cos(a), .28 * math.sin(a), .32 + .05 * math.sin(a * 3)), .035, PINK, 1, shade=0) for a in np.linspace(3.3, 6.2, 5)]
def flower_(k, c):
    for x, y, h in ((0, 0, .20), (.09, .05, .16), (-.08, .06, .15)):
        k.tube([(x, y, 0), (x, y, h)], .008, LEAF2, 4); [k.ball((x + .032 * math.cos(a), y + .032 * math.sin(a), h), (.026, .026, .012), c, 1, shade=0) for a in np.linspace(0, math.tau, 5, endpoint=False)]; k.ball((x, y, h + .008), .016, '#f7c948', 1, shade=0)
    k.leaf((0, 0, .02), (.12, -.08, .07), .03, LEAF, 0, 2); k.leaf((0, 0, .02), (-.12, -.06, .07), .03, LEAF, 0, 2)
@prop
def flower_pink(k): flower_(k, '#f29a9a')
@prop
def flower_white(k): flower_(k, WHITE)
@prop
def flower_purple(k): flower_(k, '#b48cc4')
@prop
def fence(k):
    for x in np.linspace(-.8, .8, 5): k.box((x, 0, .24), (.11, .05, .50), CREAM, .02)
    for z in (.16, .34): k.box((0, .03, z), (2.0, .035, .06), '#e9d8b8', .012)
@prop
def bench(k):
    k.box((0, 0, .285), (1.1, .34, .05), WOOD, .02); k.box((0, .17, .50), (1.1, .04, .18), WOOD, .018, r=(-8, 0, 0)); [k.box((x, .02, .13), (.06, .34, .27), WOOD2, .02) for x in (-.44, .44)]; [k.box((x, .17, .36), (.05, .04, .24), WOOD2, .01) for x in (-.44, .44)]
@prop
def lamp_post(k): k.cyl((0, 0, .06), .11, .12, '#5d6b60'); k.cyl((0, 0, .95), .035, 1.75, '#5d6b60', n=8, b=0); k.cyl((0, 0, 1.92), .10, .22, '#fff0be', r2=.14, n=12, b=.02); k.cyl((0, 0, 2.07), .18, .08, '#5d6b60', r2=.05, n=12)
@prop
def sign_post(k): k.cyl((0, 0, .55), .035, 1.10, WOOD2, n=8, b=0); k.box((.10, -.03, .95), (.60, .05, .20), CREAM, .03, r=(0, 4, 0)); k.box((-.08, -.03, .68), (.56, .05, .20), ORANGE, .03, r=(0, -4, 0)); k.box((.08, -.06, .95), (.34, .01, .05), DARK, 0, r=(0, 4, 0)); k.box((-.08, -.06, .68), (.32, .01, .05), CREAM, 0, r=(0, -4, 0))
@prop
def scooter(k):
    for y in (-.42, .42): k.cyl((0, y, .16), .16, .09, '#4a4448', (0, 90, 0), n=16, b=.025); k.cyl((0, y, .16), .08, .10, STEEL, (0, 90, 0), n=12)
    k.box((0, .28, .36), (.26, .56, .24), SAGE, .09, seg=3); k.box((0, .24, .51), (.22, .54, .08), DARK, .035, seg=3); k.box((0, -.06, .19), (.24, .36, .07), '#a9c49d', .03); k.box((0, -.30, .42), (.30, .09, .46), SAGE, .04, r=(-16, 0, 0), seg=3); k.tube([(-.24, -.24, .76), (0, -.27, .74), (.24, -.24, .76)], .02, DARK, 6); k.ball((0, -.36, .66), .07, '#fff0be', 2); k.box((0, -.52, .33), (.12, .22, .05), SAGE, .02)
@prop
def food_cart(k):
    k.box((0, 0, .50), (1.10, .56, .44), '#f2cf6b', .03); k.box((0, 0, .74), (1.18, .64, .05), CREAM, .02); k.box((0, 0, 1.50), (1.36, .84, .08), ORANGE, .035); [k.cyl((x, y, 1.12), .018, .74, WOOD2, n=6, b=0) for x in (-.52, .52) for y in (-.24, .24)]
    for x in (-.36, .36): k.cyl((x, -.30, .20), .20, .06, WOOD2, (90, 0, 0), n=16); k.cyl((x, -.335, .20), .05, .03, STEEL, (90, 0, 0), n=10, b=0)
    k.cyl((-.28, 0, .86), .15, .20, STEEL); k.cyl((-.28, 0, .97), .155, .03, '#e8e3db'); [k.cyl((.10 + i * .15, -.05, .82), .05, .12, c, n=10) for i, c in enumerate((PINK, WHITE, SAGE))]; k.box((0, -.29, .52), (.66, .01, .18), '#c4644a', 0)
@prop
def cat(k):
    k.box((0, 0, .11), (.15, .28, .15), ORANGE, .065, seg=3); k.ball((0, -.17, .22), (.105, .09, .09), ORANGE, 2, shade=.1); [k.cyl((x, -.16, .315), .035, .07, ORANGE, r2=.004, n=6, b=0) for x in (-.062, .062)]; k.ball((0, -.245, .200), (.045, .03, .030), WHITE, 1, shade=0); k.ball((0, -.272, .212), .011, '#d9775a', 1, shade=0)
    [k.ball((x, -.246, .245), (.012, .010, .018), '#3a2c28', 1, shade=0) for x in (-.042, .042)]; k.tube([(0, .13, .13), (.02, .22, .16), (.03, .25, .27), (0, .23, .34)], [.024, .024, .022, .018], ORANGE, 6); [k.ball((x, y, .03), (.032, .042, .03), WHITE, 1) for x in (-.05, .05) for y in (-.10, .09)]
@prop
def stone(k): k.ball((0, 0, .03), (.22, .17, .09), '#b9afa3', 2, .15, 3)
@prop
def pot_plants(k): [(k.cyl((x, 0, .09), .08, .18, c, r2=.10), k.ball((x, 0, .27), (.14, .13, .13), l, 2, .2, i)) for i, (x, c, l) in enumerate(((-.27, '#d9825b', LEAF), (0, PLUM, LEAF2), (.27, CREAM, '#98c67c')))]
@prop
def cane(k): k.tube([(0, 0, .0), (0, 0, .30), (0, 0, .56), (0, .012, .605), (0, .045, .625), (0, .080, .605), (0, .085, .57)], .017, '#6d4632', 8); k.cyl((0, 0, .015), .022, .03, '#4b3a35', n=8, b=0)
@prop
def mailbox(k): k.cyl((0, 0, .32), .03, .64, WOOD2, n=8, b=0); k.box((0, 0, .72), (.24, .34, .20), PLUM, .08, seg=3); k.box((.13, .0, .82), (.015, .06, .16), ORANGE, .005)

if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); mt = bpy.data.materials.new('prop'); mt.use_nodes = True; nt = mt.node_tree; vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; bs = nt.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value = .9; nt.links.new(vc.outputs[0], bs.inputs['Base Color']); tot = {}
    for i, (n, k) in enumerate(PROPS.items()):
        me = bpy.data.meshes.new(n); me.from_pydata(k.v, [], k.f); me.materials.append(mt); me.validate(); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(48)); a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[np.array(k.c), np.ones(len(k.c))].astype(np.float32).ravel())
        o = bpy.data.objects.new(n, me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = True; me.calc_loop_triangles(); tot[n] = len(me.loop_triangles)
    print(tot, sum(tot.values()))
    bpy.ops.wm.save_as_mainfile(filepath=ROOT + '/assets-src/blend/props.blend', compress=True)
    bpy.ops.export_scene.gltf(filepath=ROOT + '/assets-src/glb/props.glb', export_format='GLB', export_apply=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_texcoords=False)
    if len(sys.argv) > 1:
        import preview as P; co = P.scene(1500, 1150, 12); xs = {}; x = y = 0
        for n in PROPS:
            o = bpy.data.objects[n]; w = max(o.dimensions.x, .5) + .35
            if x + w > 17: x = 0; y += 3.4
            o.location = (x + w / 2, y, .6 if n in ('window', 'poster', 'corkboard', 'menu_board', 'banner_soon', 'string_lights', 'pendant', 'phone') else 0); x += w
        bpy.data.objects['k'].location = (2, -8, 14); bpy.data.objects['k'].data.energy = 1800; bpy.data.objects['k'].data.size = 8; P.shot(co, '/tmp/props.png', (8, y / 2, .5), 27, 0, 32, 50)
