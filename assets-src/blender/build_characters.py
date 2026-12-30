"""Sculpt -> skeleton -> weights -> shape keys -> .blend + GLB, for both bases.
Run: python3 build_characters.py [masc|femme|all]"""
import bpy, sys, os, json, time, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from body import *; import wardrobe as W, cast as K
from scipy.spatial import cKDTree
import mathutils
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))

CATALOG = {
  'masc': dict(hair=['bowl', 'quiff', 'buzz', 'messy', 'wavydad', 'crop', 'sidepart', 'curls', 'bun'], hijab=[], top=['jacket', 'flannel', 'rolled', 'cardigan', 'blazer', 'uniform', 'guard', 'school', 'tee', 'hoodie', 'batik', 'shirt'], bottom=['cargo', 'cuffed', 'slacks', 'knee', 'jeans', 'shorts'],
               shoes=['kicks', 'boots', 'sandals', 'loafers', 'slides'], hat=['beanie', 'cap', 'straw', 'beret', 'guardcap', 'caping', 'toga'], over=['store', 'cafe', 'toga'], extra=['headset', 'crossbag', 'satchel', 'watch', 'whiskers', 'beard', 'towel', 'waistbag', 'scarf', 'backpack', 'camera', 'nose_round', 'nose_wide', 'nose_long'], acc=['glasses', 'roundglasses', 'lanyard', 'headphones']),
  'femme': dict(hair=['pigtails', 'braid', 'wavybob', 'momwave', 'topbun', 'granbun', 'bob', 'long', 'ponytail', 'curls'], hijab=['pashmina', 'segiempat'], top=['pinafore', 'rolled', 'sweater', 'grancardi', 'jacket', 'blazer', 'uniform', 'blouse', 'dress', 'school', 'tee', 'hoodie', 'batik', 'tunic'], bottom=['cargo', 'cuffed', 'slacks', 'pleat', 'plaidskirt', 'wide', 'jeans', 'shorts'],
               shoes=['kicks', 'vkicks', 'maryjane', 'boots', 'sandals', 'loafers', 'slides'], hat=['beret', 'beanie', 'bandana', 'flower', 'toga'], over=['cafe', 'floral', 'toga'], extra=['headset', 'daisybag', 'crossbag', 'pearl', 'daisyear', 'socks', 'watch', 'scarf', 'backpack', 'camera', 'nose_round', 'nose_wide', 'nose_long'], acc=['glasses', 'roundglasses', 'lanyard', 'headphones']),
}
MAKE = dict(hair=lambda b, h, x: K.hair(h, x) if x in ('pigtails', 'braid', 'bowl', 'quiff', 'buzz', 'messy', 'wavydad', 'wavybob', 'momwave', 'topbun', 'granbun') else W.hair(h, x), hijab=W.hijab, top=lambda b, h, x: K.top(b, h, x) if x in ('jacket', 'flannel', 'rolled', 'cardigan', 'pinafore', 'sweater', 'grancardi', 'blazer', 'uniform', 'blouse', 'dress', 'guard', 'school') else W.top(b, h, x),
            bottom=lambda b, h, x: K.bottom(b, h, x) if x in ('cargo', 'cuffed', 'slacks', 'knee', 'pleat', 'plaidskirt') else W.bottom(b, h, x), shoes=lambda b, h, x: K.shoes(b, h, x) if x in ('kicks', 'vkicks', 'maryjane', 'sandals', 'boots', 'slides') else W.shoes(b, h, x), hat=K.hat, over=K.over, extra=K.extra, acc=W.accessory)
MATS = {'skin': (.62, .38, .26), 'cloth': (.45, .5, .42), 'inner': (.85, .78, .66), 'cuff': (.7, .62, .5), 'denim': (.09, .13, .22), 'batik': (.8, .7, .55), 'accent': (.12, .11, .13), 'sole': (.85, .83, .78), 'button': (.75, .68, .55), 'hair': (.03, .02, .016), 'face': (.05, .03, .03),
        **{m: (.8, .7, .5) for m in ('pat_knit', 'pat_plaid', 'pat_isle', 'pat_floral', 'c_white', 'c_cream', 'c_yellow', 'c_orange', 'c_red', 'c_brown', 'c_coffee', 'c_dark', 'c_gold', 'c_green', 'c_blue', 'c_pink', 'c_peach', 'c_taupe', 'c_gingham')}}

def material(n):
    if n in bpy.data.materials: return bpy.data.materials[n]
    m = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes['Principled BSDF']
    bs.inputs['Roughness'].default_value = {'skin': .62, 'eye_white': .25, 'iris': .25, 'eye_dark': .2, 'hair': .55, 'button': .4}.get(n, .85)
    vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; mx.inputs[6].default_value = (*MATS.get(n, MATS['hair']), 1)
    nt.links.new(vc.outputs[0], mx.inputs[7]); nt.links.new(mx.outputs[2], bs.inputs['Base Color']); return m

def clip(v, f, g):
    """Cut a triangle mesh along scalar field g(v)=0, keeping g<=0."""
    f = np.asarray(f); s = g > 0; n_out = s[f].sum(1); keep = f[n_out == 0]; mixed = f[(n_out > 0) & (n_out < 3)]
    vs = [tuple(x) for x in v]; cache = {}; nf = []
    def cut(i, j):
        key = (min(i, j), max(i, j))
        if key not in cache:
            a, b = key; t = g[a] / (g[a] - g[b]); cache[key] = len(vs); vs.append(tuple(v[a] + (v[b] - v[a]) * np.clip(t, .0, 1.)))
        return cache[key]
    for tri in mixed:
        for r in range(3):
            a, b, c = tri[r], tri[(r + 1) % 3], tri[(r + 2) % 3]
            if not s[a] and s[b] and s[c]: nf.append([a, cut(a, b), cut(a, c)]); break
            if s[a] and not s[b] and not s[c]:
                ab, ac = cut(a, b), cut(a, c); nf.append([ab, b, c]); nf.append([ab, c, ac]); break
    F2 = np.vstack([keep, np.array(nf, int).reshape(-1, 3)]); return compact(np.array(vs), F2)

def split(v, f, g):
    """Insert an edge loop where g=0 so trim lines are crisp, keeping both sides."""
    a, fa = clip(v, f, g); b_, fb = clip(v, f, -g); V = np.vstack([a, b_]); FA = np.vstack([fa, fb + len(a)])
    k = np.round(V * 2e5).astype(np.int64); _, u, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); FA = inv.reshape(-1)[FA]
    FA = FA[(FA[:, 0] != FA[:, 1]) & (FA[:, 1] != FA[:, 2]) & (FA[:, 0] != FA[:, 2])]; return V[u], FA

def compact(v, f):
    u, inv = np.unique(f, return_inverse=True); return v[u], inv.reshape(-1, 3)

def biggest(v, f, minfrac=.02):
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    n, l = connected_components(coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), shape=(len(v),) * 2), directed=False)
    cnt = np.bincount(l[f[:, 0]], minlength=n); return compact(v, f[cnt[l[f[:, 0]]] > minfrac * len(f)])

def hem(v, f, n, depth):
    """Fold the garment edge inwards so openings read as cloth with thickness."""
    e = np.sort(np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1); d = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    u, idx, cnt = np.unique(e, axis=0, return_index=True, return_counts=True); bd = d[idx[cnt == 1]]
    ids = np.unique(bd); m = {a: i + len(v) for i, a in enumerate(ids)}
    v2 = v[ids] - n[ids] * depth; nf = []
    for a, b in bd: nf += [[b, a, m[a]], [b, m[a], m[b]]]
    return np.vstack([v, v2]), np.vstack([f, np.array(nf, int).reshape(-1, 3)]), ids

def decimate(v, f, tris, keepw=None):
    if len(f) <= tris: return v, f
    me = bpy.data.meshes.new('t'); me.from_pydata(v.tolist(), [], f.tolist()); o = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(o)
    md = o.modifiers.new('d', 'DECIMATE'); md.ratio = tris / len(f)
    if keepw is not None:
        g = o.vertex_groups.new(name='k')
        for lv in np.linspace(.1, 1, 10): 
            ix = np.where((keepw > lv - .1) & (keepw <= lv))[0].tolist()
            if ix: g.add(ix, float(1 - lv * .93), 'REPLACE')
        z = np.where(keepw <= 0)[0].tolist(); g.add(z, 1.0, 'REPLACE'); md.vertex_group = 'k'; md.vertex_group_factor = 1.0
    dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg).to_mesh(); e.calc_loop_triangles()
    v2 = np.empty(len(e.vertices) * 3, np.float32); e.vertices.foreach_get('co', v2); f2 = np.empty(len(e.loop_triangles) * 3, np.int32); e.loop_triangles.foreach_get('vertices', f2)
    v2, f2 = v2.reshape(-1, 3).astype(float), f2.reshape(-1, 3).astype(int); o.evaluated_get(dg).to_mesh_clear(); bpy.data.objects.remove(o); bpy.data.meshes.remove(me); return v2, f2

def relax(fn, v, f, n=6):
    """Even out triangles along the surface so soft forms have round outlines."""
    from scipy.sparse import coo_matrix, diags
    e = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); M = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(len(v),) * 2).tocsr(); M.data[:] = 1; M = diags(1 / np.maximum(np.asarray(M.sum(1)).ravel(), 1)) @ M
    for _ in range(n):
        g = grad(fn, v, .003); d = M @ v - v; v = v + .5 * (d - g * (d * g).sum(1, keepdims=True)); v = v - grad(fn, v, .002) * np.clip(fn(v.astype(F)), -.004, .004)[:, None]
    return v

BONES = [('root', None, 'pelvis'), ('pelvis', 'root', 'spine'), ('spine', 'pelvis', 'chest'), ('chest', 'spine', 'neck'), ('neck', 'chest', 'head'), ('head', 'neck', 'head_end')]
SIDE = [('clavicle', 'chest', 'upperarm'), ('upperarm', 'clavicle', 'forearm'), ('forearm', 'upperarm', 'hand'), ('hand', 'forearm', 'hand_end'), ('thigh', 'pelvis', 'calf'), ('calf', 'thigh', 'foot'), ('foot', 'calf', 'toe'), ('toe', 'foot', 'toe_end')]
for fi in ('thumb', 'fingers'): SIDE += [(fi + '1', 'hand', fi + '2'), (fi + '2', fi + '1', fi + '_end')]
def flip(p): return A([-p[0], p[1], p[2]])

def skeleton(b, name='Armature'):
    J = {k: warp(b, v) for k, v in b.J.items()}
    ar = bpy.data.armatures.new(name); o = bpy.data.objects.new(name, ar); bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT')
    for n, par, tail in BONES:
        e = ar.edit_bones.new(n); e.head = J[n]; e.tail = J[tail] if n != 'root' else A([0, 0, .12]); e.parent = ar.edit_bones.get(par) if par else None; e.align_roll((0, -1, 0))
    for sd, fn in (('.L', lambda p: p), ('.R', flip)):
        for n, par, tail in SIDE:
            e = ar.edit_bones.new(n + sd); e.head = fn(J[n]); e.tail = fn(J[tail]); e.parent = ar.edit_bones.get(par + sd) or ar.edit_bones[par]
            e.align_roll((0, -1, 0) if n not in ('foot', 'toe') else (0, 0, 1))
    bpy.ops.object.mode_set(mode='OBJECT'); return o

class Rig: pass
def heat_weights(b, h, arm_o):
    """Blender bone-heat on a sealed proxy; every final mesh samples this one field."""
    fn = full(b, h); L = .62
    v, f = mesh(fn, [-L, -.34, -.01], [L, .34, b.H + .02], .0060); v, f = biggest(v, f, .3)
    kw = ss(.0, .05, np.abs(v[:, 0]) - (b.J['hand'][0] - .02)); v, f = decimate(v, f, 26000, kw)
    me = bpy.data.meshes.new('proxy'); me.from_pydata(warp(b, v).tolist(), [], f.tolist()); o = bpy.data.objects.new('proxy', me); bpy.context.scene.collection.objects.link(o)
    arm_o.data.bones['root'].use_deform = False
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); arm_o.select_set(True); bpy.context.view_layer.objects.active = arm_o
    bpy.ops.object.parent_set(type='ARMATURE_AUTO'); names = [x.name for x in arm_o.data.bones]; Wt = np.zeros((len(v), len(names)))
    gi = {g.index: names.index(g.name) for g in o.vertex_groups}
    for x in me.vertices:
        for g in x.groups: Wt[x.index, gi[g.group]] = g.weight
    bad = Wt.sum(1) < 1e-4; print('  heat weights: unweighted', bad.sum(), 'of', len(v))
    if bad.any(): _, j = cKDTree(v[~bad]).query(v[bad]); Wt[bad] = Wt[~bad][j]
    # smooth across joints
    from scipy.sparse import coo_matrix, diags
    e = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); M = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(len(v),) * 2).tocsr(); M.data[:] = 1
    M = diags(1 / np.asarray(M.sum(1)).ravel()) @ M
    body = np.abs(v[:, 0]) < b.J['hand'][0] - .01
    for _ in range(6): S = M @ Wt; Wt[body] = .5 * Wt[body] + .5 * S[body]
    Wt /= Wt.sum(1, keepdims=True); bpy.data.objects.remove(o)
    r = Rig(); r.names = names; r.tree = cKDTree(v); r.W = Wt; r.b = b; r.h = h; return r

def weights(r, v, mode):
    n = r.names; b = r.b; ix = n.index
    if mode.startswith('b:'): Wt = np.zeros((len(v), len(n))); Wt[:, ix(mode[2:])] = 1; return Wt
    if mode == 'head': Wt = np.zeros((len(v), len(n))); Wt[:, ix('head')] = 1; return Wt
    q = v.copy(); d, j = r.tree.query(q, k=6); w = 1 / (d + .004) ** 2; w /= w.sum(1, keepdims=True); Wt = (r.W[j] * w[..., None]).sum(1)
    legs = [i for i, x in enumerate(n) if x[:-2] in ('thigh', 'calf', 'foot', 'toe')]
    if mode == 'skirt':
        s = b.s; z = v[:, 2]; low = ss(.95 * s, .80 * s, z) * (armlen(b, v) < 0)
        lr = ss(-.11, .11, v[:, 0]); kn = ss(.60 * s, .36 * s, z) * .85; T = np.zeros_like(Wt); hipk = ss(.72 * s, .95 * s, z) * .5
        for sd, k in (('.L', lr), ('.R', 1 - lr)): T[:, ix('thigh' + sd)] += k * (1 - kn) * (1 - hipk); T[:, ix('calf' + sd)] += k * kn * (1 - hipk)
        T[:, ix('pelvis')] += hipk; Wt = Wt * (1 - low[:, None]) + T * low[:, None]
    if mode == 'drape':
        c = b.chin; z = v[:, 2]; T = np.zeros_like(Wt); hd = ss(c - .05 * b.s, c + .015, z); ch = ss(c - .02, c - .10 * b.s, z); T[:, ix('head')] = hd; T[:, ix('chest')] = ch * .92; T[:, ix('neck')] = np.clip(1 - hd - ch * .92, 0, 1)
        side = ss(.10, .19, np.abs(v[:, 0])) * ch * .55
        T = T * (1 - side[:, None]) + Wt * side[:, None]; Wt = T
    return Wt

def limit4(Wt):
    o = np.argsort(-Wt, 1)[:, :4]; w = np.take_along_axis(Wt, o, 1); w[w < .01] = 0; w /= w.sum(1, keepdims=True); return o, w

def body_shape(b, v):
    """Shared displacement field: the same morph works on skin and on every garment."""
    s = b.s; q = np.abs(v[:, 0]); z = v[:, 2]; al = armlen(b, v)
    ax = np.zeros_like(v); ax[:, 0] = 0; ax[:, 1] = .01; ax[:, 2] = z
    tr = ss(.10, .0, al) ; rad = v - ax; rad[:, 2] = 0; rad /= np.maximum(np.linalg.norm(rad, axis=1, keepdims=True), 1e-6)
    amt = (.034 * np.exp(-((z - 1.03 * s) / .13) ** 2) + .018 * np.exp(-((z - 1.27 * s) / .10) ** 2) + .022 * np.exp(-((z - .90 * s) / .10) ** 2)) * tr * (z > .72 * s)
    front = 1 + .35 * (rad[:, 1] < 0) * np.exp(-((z - 1.03 * s) / .10) ** 2); d = rad * (amt * front)[:, None]
    lc = np.stack([np.sign(v[:, 0]) * np.interp(z, [.08 * s, .485 * s, .9 * s], [b.J['foot'][0], b.J['calf'][0], b.J['thigh'][0]]), np.zeros(len(v)), z], 1)
    lr = v - lc; lr[:, 2] = 0; lr /= np.maximum(np.linalg.norm(lr, axis=1, keepdims=True), 1e-6); la = (.020 * np.exp(-((z - .72 * s) / .16) ** 2) + .009 * np.exp(-((z - .33 * s) / .10) ** 2)) * (z < .84 * s) * (al < .25) * (q < .3)
    d += lr * la[:, None]
    pr = np.stack([q, v[:, 1], z], 1); ac = b.J['upperarm'] + al[:, None] * ARM; ar = pr - ac; ar /= np.maximum(np.linalg.norm(ar, axis=1, keepdims=True), 1e-6); ar[:, 0] *= np.sign(v[:, 0])
    d += ar * (.013 * np.exp(-((al - .11 * s) / .12) ** 2) * ss(.0, .08, al) * (al < .4 * s))[:, None]
    return v + d

def make_object(name, r, arm_o, v, f, n, mats, matidx, col, wt, keys=None, uv=None, smooth=True):
    if n is not None: n = warp_normals(r.b, v, n)
    v = warp(r.b, v); keys = {k_: warp(r.b, x) for k_, x in (keys or {}).items()}
    seen, ok = set(), []
    for i, x in enumerate(f):
        kf = tuple(sorted(map(int, x))); good = len(set(kf)) == len(kf) and kf not in seen; seen.add(kf); ok.append(good)
    if not all(ok): f = [x for x, g in zip(f, ok) if g]; matidx = np.asarray(matidx)[ok]; uv = None if uv is None else uv.reshape(len(ok), 3, 2)[ok].reshape(-1, 2)
    me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], [list(map(int, x)) for x in f])
    for m in mats: me.materials.append(material(m))
    me.polygons.foreach_set('material_index', np.asarray(matidx, np.int32)); me.shade_smooth()

    a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[col, np.ones(len(v))].astype(np.float32).ravel())
    if uv is not None: l = me.uv_layers.new(name='UVMap'); l.data.foreach_set('uv', uv.astype(np.float32).ravel())
    if n is not None: me.normals_split_custom_set_from_vertices(n.tolist())
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    ids, w = limit4(wt)
    gs = {}
    for j in np.unique(ids[w > 0]): gs[j] = o.vertex_groups.new(name=r.names[j])
    for i in range(len(v)):
        for j, x in zip(ids[i], w[i]):
            if x > 0: gs[j].add([i], float(x), 'REPLACE')
    o.parent = arm_o; md = o.modifiers.new('Armature', 'ARMATURE'); md.object = arm_o
    if keys:
        o.shape_key_add(name='Basis')
        for k, kv in keys.items(): s = o.shape_key_add(name=k); s.data.foreach_set('co', kv.astype(np.float32).ravel()); s.value = 0
    o['tris'] = len(me.polygons); return o

FIT = {}; FIT_PARTS = {'hat_beanie': 2, 'hat_beret': 1, 'hat_cap': 1, 'hat_straw': 1, 'hat_guardcap': 2, 'hat_caping': 1, 'hat_bandana': 1, 'hat_toga': 2, 'acc_headphones': 1}; NA, NE = 64, 32
def unwarp(b, q):
    p = np.array(q, float)
    for _ in range(14): p += np.clip(q - warp(b, p), -.1, .1)
    return p
def fit_table(r, VV, FF, name):
    """How far hair may reach in every direction before it would show through this hat. Rays from the middle of the
    head; the runtime eases hair inside this limit, so one hairstyle sits properly under any hat, uncut."""
    if name not in FIT_PARTS: return None
    from mathutils.bvhtree import BVHTree; from mathutils import Vector
    k = r.h.k; O = warp(r.b, A([[0, .02 * k, r.b.chin + .52 * k]]))[0]; thin = name in ('hat_bandana', 'acc_headphones'); trees = []; off = 0
    for v, f in list(zip(VV, FF))[:FIT_PARTS[name]]: trees.append(BVHTree.FromPolygons(warp(r.b, v).tolist(), (f - off).tolist())); off += len(v)
    az = (np.arange(NA) / NA) * 2 * np.pi; el = np.radians(np.linspace(-60, 90, NE)); D = np.stack([np.cos(el)[:, None] * np.sin(az), -np.cos(el)[:, None] * np.cos(az), np.repeat(np.sin(el)[:, None], NA, 1)], -1).reshape(-1, 3); R = np.full(len(D), 9.)
    for i, d in enumerate(D):
        for t in trees:
            q = O + d * 2.0; h_ = t.ray_cast(Vector(q), Vector(-d), 1.75)
            if h_[0] is not None: x = 2.0 - h_[3]; R[i] = x if R[i] > 8 else max(R[i], x)
    if 'skull' not in FIT:
        fn_ = r.h.skull; ts = np.linspace(.12, .6, 160); G = np.stack([fn_(unwarp(r.b, O + D * t).astype(F)) for t in ts]); FIT['skull'] = dict(o=[], r=[int(ts[np.argmax(G[:, i] > 0)] * 1000) + 4 for i in range(len(D))])
    hit = R < 8
    if thin: hit &= np.array([(p_ := O + d * x)[2] > O[2] - .08 * k for d, x in zip(D, R)])
    lim = R[hit] - (.016 if thin else .013); ang = np.arccos(np.clip(D @ D[hit].T, -1, 1)); ang = np.maximum(ang - .075, 0); E = (lim[None] * (1 + (3.0 if thin else 1.25) * ang)).min(1); E = np.where(ang.min(1) > .9, 9, E)
    return dict(o=[round(float(x), 4) for x in (O[0], O[2], -O[1])], r=[int(min(x, 2) * 1000) for x in E])

def garment(name, parts, r, arm_o):
    VV, FF, NN, CC, WW, MI, UV = [], [], [], [], [], [], []; mats = []; off = 0; any_uv = any(p.get('uv') for p in parts)
    for p in parts:
        v, f = mesh(p['fn'], p['lo'], p['hi'], p['step'])
        if not len(f): print('EMPTY', name); continue
        for g in p['clip']: v, f = clip(v, f, g(v.astype(F)) - .032)      # rough cut, budget, then clean cut
        if p['clip'] and len(f): v, f = biggest(v, f)
        if not len(f): print('EMPTY rough clip', name); continue
        v, f = decimate(v, f, p['tris'])
        if p['mat'] == 'hair' or name.startswith('hat') or p.get('relax'): v = relax(p['fn'], v, f)
        dv = p['fn'](v.astype(F)); v = v - grad(p['fn'], v, .002) * np.clip(dv, -.004, .004)[:, None]      # snap back on to the sculpt: round silhouettes
        for g in p['clip']: v, f = clip(v, f, g(v.astype(F)))
        if p['clip'] and len(f): v, f = biggest(v, f, .05)
        if not len(f): print('EMPTY after clip', name); continue
        for g in p.get('bands') or []: v, f = split(v, f, g(v.astype(F)) + 1e-7)
        hair = p['mat'] == 'hair'; n = grad(p['fn'], v, .006 if hair else .002)
        c = np.ones((len(v), 3)) * ao(p['fn'], v, n, strength=p.get('aoS', .7) * (.8 if hair else 1))[:, None]
        if hair:      # a soft band of light round the crown, painted into the vertices
            m = grad(p['fn'], v, .030); c *= (.80 + .20 * np.exp(-((m[:, 2] - .62) / .24) ** 2))[:, None]
        nb = len(f)
        if p['hem']:
            v, f, ids = hem(v, f, n, p['hem']); n = np.vstack([n, -n[ids]]); c = np.vstack([c, c[ids] * .45])
        w = weights(r, v, p['weight'])
        if p['mat'] not in mats: mats.append(p['mat'])
        mi = np.full(len(f), mats.index(p['mat']))
        if p.get('bands'):
            if 'accent' not in mats: mats.append('accent')
            ce = v[f].mean(1).astype(F)
            for g in p['bands']: mi[g(ce) < 0] = mats.index('accent')
        if any_uv:
            b = r.b; tri = v[f]; al = armlen(b, tri.astype(F)); sl = al.mean(1) > .035
            th = np.arctan2(tri[..., 0], -tri[..., 1]); th = np.where(th - th[:, :1] > np.pi, th - 2 * np.pi, np.where(th - th[:, :1] < -np.pi, th + 2 * np.pi, th))
            u = th / (2 * np.pi) * 4; vv = warp(b, tri.reshape(-1, 3))[:, 2].reshape(-1, 3) / .26
            q = sym(tri) - b.J['upperarm']; t2 = np.arctan2(q @ PALM, q[..., 1]); t2 = np.where(t2 - t2[:, :1] > np.pi, t2 - 2 * np.pi, np.where(t2 - t2[:, :1] < -np.pi, t2 + 2 * np.pi, t2))
            u = np.where(sl[:, None], t2 / (2 * np.pi) * 2, u); vv = np.where(sl[:, None], al / .26, vv); UV.append(np.stack([u, vv], -1).reshape(-1, 2))
        VV.append(v); FF.append(f + off); NN.append(n); CC.append(c); WW.append(w); MI.append(mi); off += len(v)
    v, f, n, c, w, mi = np.vstack(VV), np.vstack(FF), np.vstack(NN), np.vstack(CC), np.vstack(WW), np.concatenate(MI)
    keys = {} if name.startswith(('hair', 'hat', 'acc_glasses', 'acc_round', 'acc_headphones', 'extra_whiskers', 'extra_nose', 'extra_beard', 'extra_pearl', 'extra_daisyear', 'extra_watch')) else {'bodyFull': body_shape(r.b, v)}
    if name.startswith('hat') or name == 'acc_headphones': FIT[name] = fit_table(r, VV, FF, name)
    return make_object(name, r, arm_o, v, f, n, mats, mi, np.clip(c, 0, 1), w, keys, np.vstack(UV) if any_uv else None)

def build(kind, only=None, out=True):
    t0 = time.time(); FIT.clear(); bpy.ops.wm.read_factory_settings(use_empty=True); b = make(kind); h = Head(b); fn = full(b, h); arm_o = skeleton(b)
    r = heat_weights(b, h, arm_o); objs = []
    cutz = b.chin - .045; J = b.J; hw = J['hand'][0]
    k = h.k; c = b.chin
    v, f = mesh(fn, [-.34, -.32, cutz - .03], [.34, .32, b.H + .02], .0072); v, f = clip(v, f, cutz - .006 - v[:, 2])
    keep = ss(-.15 * k, -.30 * k, v[:, 1]) * .5 + np.exp(-(np.linalg.norm(v - h.nose, axis=1) / (.05 * k)) ** 2) * .5
    keep = np.maximum(keep, .45 * (np.abs(v[:, 0]) > .325 * k)); v, f = decimate(v, f, 3400, np.clip(keep, 0, 1)); n = grad(fn, v, .003); col = np.ones((len(v), 3)) * ao(fn, v, n, (.02, .05, .1), strength=.45)[:, None]
    ax = np.abs(v[:, 0]); bl = np.exp(-(((ax - .245 * k) / (.080 * k)) ** 2 + ((v[:, 2] - c - .265 * k) / (.055 * k)) ** 2)) * (v[:, 1] < 0) * .55
    ea = np.exp(-(((ax - .415 * k) / (.04 * k)) ** 2 + ((v[:, 2] - c - .30 * k) / (.06 * k)) ** 2)) * .5; nz = np.exp(-(np.linalg.norm(v - h.nose, axis=1) / (.026 * k)) ** 2); col *= 1 - np.clip(bl * .75 + ea, 0, 1)[:, None] * A([.02, .22, .22]); col *= 1 - np.clip(nz * 1.5, 0, 1)[:, None] * A([.04, .34, .52])
    w = weights(r, v, 'body'); hd = ss(c - .015, c + .03, v[:, 2])[:, None]; T = np.zeros_like(w); T[:, r.names.index('head')] = 1; w = w * (1 - hd) + T * hd
    ce = v[f].mean(1); er = (np.abs(ce[:, 0]) > .380 * k) & (np.abs(ce[:, 2] - c - .29 * k) < .15 * k)      # ears come off under hijabs and long hair
    for nm, sel in (('body_head', ~er), ('body_ears', er)):
        u, iv = np.unique(f[sel], return_inverse=True); objs.append(make_object(nm, r, arm_o, v[u], iv.reshape(-1, 3), n[u], ['skin'], np.zeros(sel.sum()), np.clip(col[u], 0, 1), w[u]))
    # face decal: a thin patch floating over the skin, planar-mapped for the runtime face texture
    fv, ff = mesh(lambda p: h.skull(p, .0) if False else h.sdf(p) - .0035, [-.34, -.32, c], [.34, 0, b.H], .0072); fv, ff = decimate(fv, ff, 2600); box = lambda q: np.maximum(np.maximum(np.abs(q[:, 0]) - .300 * k, np.maximum(c + .06 * k - q[:, 2], q[:, 2] - c - .72 * k)), q[:, 1] + .12 * k)
    fv, ff = clip(fv, ff, box(fv)); fv, ff = biggest(fv, ff); fv, ff = decimate(fv, ff, 700); fn_ = grad(h.sdf, fv, .004); tri = fv[ff]; uv = np.stack([tri[..., 0] / (.60 * k) + .5, (tri[..., 2] - c - .06 * k) / (.66 * k)], -1).reshape(-1, 2)
    objs.append(make_object('body_face', r, arm_o, fv, ff, fn_, ['face'], np.zeros(len(ff)), np.ones((len(fv), 3)), weights(r, fv, 'head'), None, uv))
    # body, cut into hideable regions that share edge vertices
    v, f = mesh(fn, [-.62, -.28, -.004], [.62, .26, cutz + .02], .0070); v, f = clip(v, f, v[:, 2] - cutz); al = armlen(b, v); wr = (J['hand'] - J['upperarm']) @ ARM - .012
    v, f = clip(v, f, al - wr); v, f = biggest(v, f); v, f = decimate(v, f, 2600)
    n = grad(fn, v, .002); c = np.ones((len(v), 3)) * ao(fn, v, n, strength=.65)[:, None]; w = weights(r, v, 'body'); ce = v[f].mean(1); q = np.stack([np.abs(ce[:, 0]), ce[:, 1], ce[:, 2]], 1); al = armlen(b, ce); s = b.s
    reg = np.where(al > .185 * s, 'forearms', np.where(al > .055, 'upperarms', np.where(ce[:, 2] > 1.365 * s, 'neck', np.where(ce[:, 2] > .86 * s, 'torso', np.where(ce[:, 2] > .47 * s, 'thighs', np.where(ce[:, 2] > .115 * s, 'calves', 'feet'))))))
    reg[(ce[:, 2] < 1.25 * s) & (reg == 'upperarms') & (np.abs(ce[:, 0]) < .19)] = 'torso'; reg[(ce[:, 2] < .86 * s) & (reg == 'torso')] = 'thighs'
    reg[(reg == 'torso') & (ce[:, 2] > 1.285 * s) & (np.abs(ce[:, 0]) < .075) & (ce[:, 1] < 0)] = 'chest'
    bf = body_shape(b, v)
    for g in ('neck', 'chest', 'torso', 'upperarms', 'forearms', 'thighs', 'calves', 'feet'):
        u, inv = np.unique(f[reg == g], return_inverse=True); objs.append(make_object('body_' + g, r, arm_o, v[u], inv.reshape(-1, 3), n[u], ['skin'], np.zeros(int((reg == g).sum())), c[u], w[u], {'bodyFull': bf[u]}))
    lo = J['hand'] - A([.06, .13, .22]); hi = J['hand'] + A([.22, .11, .07]); v, f = mesh(fn, lo, hi, .0045); al = (v - J['upperarm']) @ ARM; v, f = clip(v, f, wr - .004 - al); v, f = biggest(v, f, .3); v, f = decimate(v, f, 760)
    n = grad(fn, v, .0020); c = np.ones((len(v), 3)) * ao(fn, v, n, (.004, .010, .02), strength=.6)[:, None]
    v = np.vstack([v, v * [-1, 1, 1]]); n = np.vstack([n, n * [-1, 1, 1]]); f = np.vstack([f, f[:, ::-1] + len(c)]); objs.append(make_object('body_hands', r, arm_o, v, f, n, ['skin'], np.zeros(len(f)), np.vstack([c, c]), weights(r, v, 'body')))
    print(kind, 'body done %.0fs' % (time.time() - t0), flush=True)
    cat = CATALOG[kind]; want = lambda n: only is None or n in only
    for slot, xs in cat.items():
        for x in xs:
            if want(f'{slot}_{x}'):
                try: objs.append(garment(f'{slot}_{x}', MAKE[slot](b, h, x), r, arm_o))
                except Exception as e: import traceback; print('FAILED', slot, x, repr(e), traceback.format_exc().splitlines()[-3:-1])
    print(kind, 'wardrobe done %.0fs' % (time.time() - t0), {o.name: o['tris'] for o in objs}, flush=True)
    json.dump({'az': NA, 'el': NE, 'skull': FIT['skull']['r'], 'hats': {n: t for n, t in FIT.items() if t and n != 'skull'}}, open(f'{ROOT}/public/models/fit_{kind}.json', 'w'), separators=(',', ':'))
    os.makedirs(ROOT + '/assets-src/blend', exist_ok=True); bpy.ops.wm.save_as_mainfile(filepath=f'{ROOT}/assets-src/blend/char_{kind}.blend', compress=True)
    return b, h, arm_o, objs

if __name__ == '__main__':
    which = sys.argv[1] if len(sys.argv) > 1 else 'all'
    for kd in (['masc', 'femme'] if which == 'all' else [which]): build(kd, set(sys.argv[2].split(',')) if len(sys.argv) > 2 else None)
