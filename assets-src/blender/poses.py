"""Contact sheet of every clip, for visual QA. Adds a chair, desk, keyboard and floor at runtime contact heights."""
import bpy, sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import preview as P, look, anim
from PIL import Image
kind = sys.argv[1]; sel = sys.argv[2].split(',') if len(sys.argv) > 2 else None
bpy.ops.wm.open_mainfile(filepath=f'{look.ROOT}/assets-src/blend/char_{kind}_anim.blend'); co = P.scene(300, 380, 8)
look.dress(['hair_crop', 'top_hoodie', 'bottom_jeans', 'shoes_sneakers'] if kind == 'masc' else ['hijab_pashmina', 'top_tunic', 'bottom_wide', 'shoes_sneakers'])
bpy.data.objects['body_face'].hide_render = False
import numpy as np
def box(c, h, col):
    bpy.ops.mesh.primitive_cube_add(size=2, location=c); o = bpy.context.object; o.scale = h; m = bpy.data.materials.new('b'); m.diffuse_color = col; m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs[0].default_value = col; o.data.materials.append(m); return o
floor = box((0, 0, -.01), (2, 2, .01), (.5, .42, .33, 1)); chair = box((0, .02, anim.SEAT - .02), (.17, .17, .02), (.6, .3, .15, 1)); desk = box((0, -.44, anim.DESK - .02), (.45, .24, .02), (.4, .25, .15, 1)); kb = box((0, -.36, anim.DESK + .008), (.16, .055, .008), (.1, .1, .1, 1))
ar = bpy.data.objects['Armature']; out = []
for name, act in sorted(((a.name, a) for a in bpy.data.actions)):
    if sel and name not in sel: continue
    ar.animation_data.action = act
    if hasattr(ar.animation_data, 'action_slot') and act.slots: ar.animation_data.action_slot = act.slots[0]
    e = act.frame_range[1]; seat = name in ('sitDown', 'standUp', 'seatedIdle', 'typing', 'eat'); chair.hide_render = not seat; kb.hide_render = desk.hide_render = name not in ('typing', 'eat')
    for k, fr in enumerate((0, .25, .5, .75)):
        bpy.context.scene.frame_set(int(e * fr)); p = f'/tmp/ps_{k}.png'; P.shot(co, p, (0, -.08, .75), 4.3, 62 if name in ('typing', 'eat', 'sitDown', 'standUp', 'walk', 'run', 'sleep') else 28, 8, 70); out.append(Image.open(p).copy())
W = 8; S = Image.new('RGB', (300 * W, 380 * ((len(out) + W - 1) // W)))
for i, im in enumerate(out): S.paste(im, (i % W * 300, i // W * 380))
S.save(f'/tmp/poses_{kind}.png'); print(sorted(a.name for a in bpy.data.actions))
