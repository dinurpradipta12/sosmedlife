"""Small shop thumbnails rendered from the real game assets."""
import bpy, json, os, sys, math, mathutils; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import preview as P
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); OUT = ROOT + '/public/thumbs'; os.makedirs(OUT, exist_ok=True); items = json.load(open(ROOT + '/src/content/items.json'))
def go(objs, name, az):
    pts = [o.matrix_world @ mathutils.Vector(c) for o in objs for c in o.bound_box]; lo = mathutils.Vector([min(p[i] for p in pts) for i in range(3)]); hi = mathutils.Vector([max(p[i] for p in pts) for i in range(3)]); c = (lo + hi) / 2; r = (hi - lo).length / 2
    bpy.data.objects['k'].location = c + mathutils.Vector((-1.5, -2.4, 2.4)) * max(r, .3); L = bpy.data.objects['k'].data; L.energy = 170 * max(r, .3) ** 2; L.size = 2 * r; P.shot(co, '/tmp/th.png', c, r * 5.4, az, 16, 90); Image.open('/tmp/th.png').save(f'{OUT}/{name}.webp', quality=82)
def setup():
    global co; co = P.scene(176, 176, 24); s = bpy.context.scene; s.render.film_transparent = True; s.world.node_tree.nodes['Background'].inputs[1].default_value = 1.0
bpy.ops.wm.open_mainfile(filepath=ROOT + '/assets-src/blend/props.blend'); setup()
for i in items:
    if i.get('prop') and i['prop'] in bpy.data.objects:
        for o in bpy.data.objects:
            if o.type == 'MESH': o.hide_render = o.name != i['prop']
        go([bpy.data.objects[i['prop']]], i['id'], 180 + 28 if False else 28)
Image.open(OUT + '/plant.webp').size
import look
import re
FIX = dict(re.findall(r"(c_\w+|sole|button): '(#\w+)'", open(ROOT + '/src/render/character.ts').read()))
lin = lambda h: tuple((int(h[k:k + 2], 16) / 255) ** 2.2 for k in (1, 3, 5)) + (1,)
C = {'top_blazer': '#8a7a9c', 'top_uniform': '#5a6f8c', 'top_blouse': '#f3d6d0', 'top_dress': '#f6e3cf', 'shoes_boots': '#a8714a', 'extra_backpack': '#e0b96a', 'extra_camera': '#8d8177', 'acc_lanyard': '#6f9470', 'top_hoodie': '#d97a48', 'top_shirt': '#f0e0c0', 'top_tunic': '#b094ae', 'top_batik': '#c98a6a', 'top_jacket': '#5a7ba6', 'top_rolled': '#f8ebd3', 'top_pinafore': '#b094ae', 'top_sweater': '#b98ba0', 'top_flannel': '#8ba06f', 'bottom_cargo': '#8f8a68', 'bottom_slacks': '#7d5a46', 'bottom_wide': '#6f9470', 'bottom_pleat': '#825547', 'bottom_plaidskirt': '#c08a5a', 'shoes_loafers': '#7d4f38', 'shoes_maryjane': '#6a4334', 'acc_headphones': '#e9803a', 'hat_beanie': '#e9d9c3', 'hat_beret': '#f0ddcd', 'hat_cap': '#e3c7a6', 'hat_straw': '#e8bf74', 'hat_bandana': '#f6cf78', 'hat_flower': '#f7c83e', 'extra_crossbag': '#ead9bd', 'extra_daisybag': '#7d4f38', 'extra_satchel': '#7b4c37', 'extra_headset': '#f1e7da'}
for kind in ('masc', 'femme'):
    bpy.ops.wm.open_mainfile(filepath=f'{ROOT}/assets-src/blend/char_{kind}.blend'); setup()
    for i in items:
        if i.get('wear') and (i.get('base', 'masc') == kind):
            w = i['wear']; n = f"{'extra' if w['part'] in ('bag', 'neck') else w['part']}_{w['value']}"; main = lin(C[n])
            for m in bpy.data.materials:
                if not m.use_nodes: continue
                c = lin(FIX[m.name]) if m.name in FIX else lin('#fbefd9') if m.name == 'inner' or (m.name == 'pat_knit' and n == 'top_pinafore') else tuple(x * .8 for x in main[:3]) + (1,) if m.name == 'cuff' else tuple(x * .55 for x in main[:3]) + (1,) if m.name == 'accent' and not n.startswith('acc') else main if m.name in ('cloth', 'batik', 'accent') or m.name.startswith('pat_') else None
                if c:
                    for k in m.node_tree.nodes:
                        if k.type == 'MIX': k.inputs[6].default_value = c
            for o in bpy.data.objects:
                if o.type == 'MESH': o.hide_render = o.name != n
            go([bpy.data.objects[n]], i['id'], 25)
keep = {i['id'] for i in items}
for f in os.listdir(OUT):
    if f.rsplit('.', 1)[0] not in keep: os.remove(OUT + '/' + f)
for i in items:
    if not i.get('prop') and not i.get('wear'):
        im = Image.new('RGBA', (176, 176)); from PIL import ImageDraw; d = ImageDraw.Draw(im); [d.rounded_rectangle((34 + k * 16, 30 + k * 14, 114 + k * 16, 118 + k * 14), 12, fill=c) for k, c in enumerate(('#7d6189', '#7ea07a', '#f0924a'))]; d.rounded_rectangle((78, 72, 134, 96), 6, fill='#fff6e2'); d.rounded_rectangle((78, 104, 116, 112), 4, fill='#fff6e2'); im.save(f"{OUT}/{i['id']}.webp")
