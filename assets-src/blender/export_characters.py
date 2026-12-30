"""Bake the clip library onto each base and export char_<kind>.glb + anims_<kind>.glb."""
import bpy, sys, os, numpy as np, mathutils
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from body import *; import anim
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); FPS = 24
def bake(kind):
    bpy.ops.wm.open_mainfile(filepath=f'{ROOT}/assets-src/blend/char_{kind}.blend'); b = make(kind); J = {k: warp(b, v) for k, v in b.J.items()}
    ar = bpy.data.objects['Armature']; ar.animation_data_create(); bpy.context.scene.render.fps = FPS
    rest = {x.name: np.array(x.matrix_local.to_3x3()) for x in ar.data.bones}
    for pb in ar.pose.bones: pb.rotation_mode = 'QUATERNION'
    for name, (T, loop, fn) in anim.clips(b, J).items():
        n = int(round(T * FPS)); act = bpy.data.actions.new(name); act.use_fake_user = True; ar.animation_data.action = act; step = 1 if T < 1.2 else 2; last = {}
        for i in sorted(set(list(range(0, n + 1, step)) + [n])):
            t = i / FPS; t = 0 if loop and i == n else t
            L, pos = anim.solve(b, J, fn(t))
            for bn, R in L.items():
                pb = ar.pose.bones[bn]; q = mathutils.Matrix((rest[bn].T @ R @ rest[bn]).tolist()).to_quaternion()
                if bn in last and last[bn].dot(q) < 0: q.negate()
                last[bn] = q; pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=i)
            pb = ar.pose.bones['pelvis']; pb.location = (rest['pelvis'].T @ (pos - J['pelvis'])).tolist(); pb.keyframe_insert('location', frame=i)
    bpy.ops.wm.save_as_mainfile(filepath=f'{ROOT}/assets-src/blend/char_{kind}_anim.blend', compress=True); return ar
def export(kind, ar):
    os.makedirs(ROOT + '/assets-src/glb', exist_ok=True); common = dict(export_format='GLB', export_yup=True, export_apply=False)
    ar.animation_data.action = None
    for pb in ar.pose.bones: pb.matrix_basis.identity()
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=f'{ROOT}/assets-src/glb/char_{kind}.glb', export_animations=False, export_morph=True, export_morph_normal=False, export_skins=True, export_influence_nb=4, export_vertex_color='ACTIVE', export_all_vertex_colors=False, use_selection=True, **common)
    bpy.ops.object.select_all(action='DESELECT'); ar.select_set(True); bpy.context.view_layer.objects.active = ar
    for o in [o for o in bpy.data.objects if o.type == 'MESH']: bpy.data.objects.remove(o)
    bpy.ops.export_scene.gltf(filepath=f'{ROOT}/assets-src/glb/anims_{kind}.glb', export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=False, export_optimize_animation_size=True, use_selection=True, export_def_bones=False, **common)
if __name__ == '__main__':
    for k in ('masc', 'femme'): export(k, bake(k)); print('exported', k)
