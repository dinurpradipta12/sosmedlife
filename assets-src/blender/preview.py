import bpy, sys, math, numpy as np
def scene(w=700, h=700, samples=24):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = samples; s.cycles.use_denoising = True
    s.render.resolution_x = w; s.render.resolution_y = h; s.view_settings.view_transform = 'Standard'
    wd = bpy.data.worlds.new('w'); s.world = wd; wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs[0].default_value = (.75, .72, .70, 1); wd.node_tree.nodes['Background'].inputs[1].default_value = .55
    l = bpy.data.lights.new('k', 'AREA'); l.energy = 95; l.size = 1.6; o = bpy.data.objects.new('k', l); o.location = (-1.6, -2.4, 2.9); s.collection.objects.link(o)
    import mathutils; o.rotation_euler = (mathutils.Vector((0, 0, 1.2)) - o.location).to_track_quat('-Z', 'Y').to_euler()
    c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); s.collection.objects.link(co); s.camera = co; return co
def shot(co, path, target, dist, az, el=5, lens=70):
    import mathutils
    t = mathutils.Vector(target); a = math.radians(az); e = math.radians(el)
    co.location = t + mathutils.Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * dist
    co.rotation_euler = (t - co.location).to_track_quat('-Z', 'Y').to_euler(); co.data.lens = lens
    bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)
def add(name, v, f, col=(.8, .6, .5, 1), n=None):
    m = bpy.data.meshes.new(name); m.from_pydata(v.tolist(), [], f.tolist()); m.shade_smooth()
    o = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(o)
    mt = bpy.data.materials.new(name); mt.use_nodes = True; bs = mt.node_tree.nodes['Principled BSDF']; bs.inputs['Base Color'].default_value = col; bs.inputs['Roughness'].default_value = .75
    m.materials.append(mt); return o
