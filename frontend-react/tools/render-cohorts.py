"""Render the three feature portraits of the churn fixture in backend/scripts/seed.js."""
from pathlib import Path
import math
import bpy
from mathutils import Vector

out = Path(__file__).resolve().parents[1] / 'public' / 'engine'
scene = bpy.data.scenes.new('Churn study')
bpy.context.window.scene = scene

def material(name, rgb, metal):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    node = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    node.inputs['Base Color'].default_value = (*rgb, 1)
    node.inputs['Metallic'].default_value = metal
    node.inputs['Roughness'].default_value = .24
    return m

colors = [material('Celadon', (.22,.66,.53),.58), material('Champagne',(.80,.65,.38),.62),
          material('Vermilion',(.89,.19,.065),.50)]
edge = material('Cut edges', (.84,.81,.63),.7)
# Each of the 20 sectors contains fourteen individual account marks.
cohorts = [(14,0,(45.2,1,82)), (4,1,(75,3,45.5)), (2,2,(110.5,7,18))]
marks = []
for sectors, group, values in cohorts:
    start = sum(c[0] for c in cohorts[:group])
    for j in range(sectors):
        angle = math.radians(16+(start+j)*16.2 + group*9)
        for i in range(14):
            r = .76+i*.115
            coords = []
            for h in (0, .98, 1):
                for rad,theta in [(r,-.112),(r+.098,-.112),(r+.098,.112),(r,.112)]:
                    # The narrow chamfer catches light along the relief.
                    if h == 1:
                        rad += .007 if rad==r else -.007
                        theta *= .95
                    coords.append((rad*math.cos(angle+theta),rad*math.sin(angle+theta),h))
            faces = [(k+4*n,(k+1)%4+4*n,(k+1)%4+4*(n+1),k+4*(n+1))
                     for n in range(2) for k in range(4)] + [(8,9,10,11)]
            mesh=bpy.data.meshes.new('Facet')
            mesh.from_pydata(coords,[],faces)
            mesh.materials.append(colors[group])
            mesh.materials.append(edge)
            for face in list(mesh.polygons)[4:8]: face.material_index=1
            ob=bpy.data.objects.new('Account',mesh)
            scene.collection.objects.link(ob)
            marks.append((ob,values))

def aim(obj):
    obj.rotation_euler=(Vector((0,0,.57))-obj.location).to_track_quat('-Z','Y').to_euler()

cam=bpy.data.objects.new('Study camera',bpy.data.cameras.new('Camera'))
scene.collection.objects.link(cam)
scene.camera=cam
cam.location=(5.3,-6.8,6.2)
aim(cam)
cam.data.type='ORTHO'
cam.data.ortho_scale=5.25
for xyz,power,size,color in [((1,-4,7),750,5,(1,.93,.82)),((-4,-1,3),600,3,(.59,.94,.86)),((2,4,4),1000,4,(1,.73,.50))]:
    light=bpy.data.lights.new('Panel','AREA')
    lamp=bpy.data.objects.new('Panel',light)
    scene.collection.objects.link(lamp)
    lamp.location=xyz
    aim(lamp)
    light.energy,light.size,light.color=power,size,color
scene.render.engine='CYCLES'
scene.cycles.samples=10
scene.render.film_transparent=True
scene.render.resolution_x, scene.render.resolution_y = 1000,760
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.color_mode='RGBA'
for idx,(name,maximum) in enumerate([('charge',110.5),('tickets',7),('usage',82)]):
    for ob,v in marks: ob.scale.z=1.5*v[idx]/maximum
    scene.render.filepath=str(out/('cohort-'+name+'.webp'))
    bpy.ops.render.render(write_still=True,scene=scene.name)
