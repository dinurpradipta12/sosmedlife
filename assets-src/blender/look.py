"""Preview renders from a built .blend: python3 look.py kind out.png az cam 'top_tee,bottom_jeans,...' [action frame]"""
import bpy, sys, numpy as np, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import preview as P
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
HIDE = {'top_tee': ['torso', 'chest'], 'top_batik': ['torso'], 'top_hoodie': ['torso', 'chest', 'upperarms', 'forearms'], 'top_shirt': ['torso', 'upperarms', 'forearms'], 'top_tunic': ['torso', 'upperarms', 'forearms', 'thighs'],
        'bottom_jeans': ['thighs', 'calves'], 'bottom_chinos': ['thighs', 'calves'], 'bottom_wide': ['thighs', 'calves'], 'bottom_skirt': ['thighs', 'calves'], 'bottom_shorts': [], 'shoes_sneakers': ['feet'], 'hijab_pashmina': ['neck', 'chest'], 'hijab_segiempat': ['neck', 'chest']}
def dress(items):
    hide = set(sum([HIDE.get(i, []) for i in items], []))
    for o in bpy.data.objects:
        if o.type != 'MESH': continue
        o.hide_render = not ((o.name.startswith('body_') and o.name[5:] not in hide) or o.name in items)
TINT = {'cloth': (.30, .38, .30, 1), 'accent': (.75, .30, .12, 1), 'batik': (.42, .25, .42, 1)}
def shots(kind, jobs, action=None):
    bpy.ops.wm.open_mainfile(filepath=f'{ROOT}/assets-src/blend/char_{kind}.blend'); co = P.scene(420, 620, 12)
    for m in bpy.data.materials:
        if m.name in TINT:
            for n in m.node_tree.nodes:
                if n.type == 'MIX': n.inputs[6].default_value = TINT[m.name]
    for path, items, az, tgt, dist, w, hh in jobs:
        dress(items); bpy.context.scene.render.resolution_x = w; bpy.context.scene.render.resolution_y = hh; P.shot(co, path, tgt, dist, az, 3, 70)
if __name__ == '__main__':
    J = []; full = lambda n, it, az: J.append((f'/tmp/lk_{n}.png', it, az, (0, 0, .80), 4.1, 420, 620)); hd = lambda n, it, az: J.append((f'/tmp/lk_{n}.png', it, az, (0, 0, 1.28), 2.0, 420, 420))
    for k in ('masc', 'femme'):
        J.clear()
        if k == 'masc':
            sets = [['hair_crop', 'top_tee', 'bottom_jeans', 'shoes_sneakers'], ['hair_sidepart', 'top_hoodie', 'bottom_shorts', 'shoes_slides', 'acc_headphones'], ['hair_curls', 'top_batik', 'bottom_chinos', 'shoes_loafers', 'acc_glasses'], ['hair_bun', 'top_shirt', 'bottom_chinos', 'shoes_loafers', 'acc_lanyard']]
        else:
            sets = [['hair_bob', 'top_tee', 'bottom_jeans', 'shoes_sneakers'], ['hijab_pashmina', 'top_tunic', 'bottom_wide', 'shoes_loafers'], ['hair_long', 'top_batik', 'bottom_skirt', 'shoes_loafers', 'acc_glasses'], ['hijab_segiempat', 'top_shirt', 'bottom_wide', 'shoes_sneakers', 'acc_lanyard'], ['hair_ponytail', 'top_hoodie', 'bottom_shorts', 'shoes_slides', 'acc_headphones']]
        for i, s in enumerate(sets):
            full(f'{k}{i}a', s, 25)
            hd(f'{k}{i}h', s, 30); hd(f'{k}{i}b', s, 140)
        shots(k, list(J))
