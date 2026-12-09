"""Build the contour press model and its transparent still with Blender."""
import bpy
import math
from pathlib import Path
from mathutils import Vector

out = Path(__file__).resolve().parents[1] / "public" / "engine"
tau = math.tau
scene = bpy.data.scenes.new("Contour press studio")
window = bpy.context.window
previous_scene = window.scene
window.scene = scene

def metal(name, color, metallic, roughness):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    shader = next(n for n in material.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    for key, value in [("Base Color", (*color, 1)), ("Metallic", metallic), ("Roughness", roughness)]:
        shader.inputs[key].default_value = value
    return material

copper = metal("Turned copper", (.65, .19, .055), .62, .29)
alloy = metal("Pale titanium", (.66, .63, .52), .65, .24)
black = metal("Oxidised bronze", (.085, .12, .115), .5, .31)

def lathe(name, profile, material, z=0, contour=None, segments=128):
    vertices, faces = [], []
    for radius, height in profile:
        for i in range(segments):
            angle = tau*i/segments
            r = radius * (contour(angle) if contour and radius > .6 else 1)
            vertices.append((r*math.cos(angle), r*math.sin(angle), height))
    for j in range(len(profile)):
        for i in range(segments):
            a, b = j*segments, ((j+1)%len(profile))*segments
            k = (i+1)%segments
            faces.append((a+i,a+k,b+k,b+i))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(material)
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    obj.location.z = z
    for face in mesh.polygons:
        face.use_smooth = True
    return obj

for i in range(23):
    t = (i-11)/11
    r = .86 + .55*math.cos(t*1.35) + .17*math.sin(t*4.6)
    def wave(a):
        return 1 + .13*math.cos(3*a+t*2.5) + .064*math.sin(5*a-t*2) + .03*math.cos(9*a+t)
    lathe("Leaf_%02d"%i, [(.30,-.037),(r-.018,-.037),(r,-.018),(r,.015),
          (r-.025,.04),(.30,.04)], copper if i in (0,7,8,14,21,22) else alloy,
          t*1.32, wave)

lathe("Spindle", [(.15,-1.88),(.26,-1.88),(.29,-1.8),(.29,1.8),(.25,1.88),(.15,1.88)], black)
for side in (-1,1):
    for i in range(3):
        z=side*(1.55+i*.12)
        r=.52-i*.075
        lathe("Chuck",[(.18,-.05),(r,-.05),(r+.025,0),(r,.05),(.18,.05)],copper if i==1 else alloy,z)

# The outer index wheel has a continuous bevel and sixty individually cut divisions.
ring=lathe("IndexWheel",[(2.13,-.045),(2.21,-.045),(2.24,-.018),(2.24,.018),
                         (2.21,.045),(2.13,.045)], copper)
ring.rotation_euler.x=math.radians(68)
verts,faces=[],[]
for i in range(60):
    a=tau*i/60
    start=2.025 if i%5==0 else 2.085
    offset=len(verts)
    for r,delta in [(start,-.004),(2.17,-.004),(2.17,.004),(start,.004)]:
        verts.append((r*math.cos(a+delta),r*math.sin(a+delta),.046))
    faces.append(tuple(offset+k for k in range(4)))
mesh=bpy.data.meshes.new("Scale divisions")
mesh.from_pydata(verts,[],faces)
ticks=bpy.data.objects.new("Divisions",mesh)
scene.collection.objects.link(ticks)
ticks.parent=ring
mesh.materials.append(alloy)

try:
    bpy.ops.export_scene.gltf(filepath=str(out/"contour-press.glb"),use_active_scene=True,export_animations=False)
    def aim(obj):
        obj.rotation_euler=(-obj.location).to_track_quat('-Z','Y').to_euler()
    for pos, watts, size, rgb in [((2,-4,6),850,4,(1,.87,.7)),((-4,1,3),1100,3,(.75,.89,1)),((2,3,-1),650,2,(1,.53,.26)),((0,-5,-2),400,4,(1,1,1))]:
        data=bpy.data.lights.new("Softbox","AREA")
        light=bpy.data.objects.new("Softbox",data)
        scene.collection.objects.link(light)
        light.location=pos
        aim(light)
        data.energy=watts
        data.shape='DISK'
        data.size=size
        data.color=rgb
    cam=bpy.data.objects.new("Portrait camera",bpy.data.cameras.new("Portrait"))
    scene.collection.objects.link(cam)
    cam.location=(3,-7,3.7)
    aim(cam)
    cam.data.type='ORTHO'
    cam.data.ortho_scale=5.15
    scene.camera=cam
    scene.render.engine='CYCLES'
    scene.cycles.samples=8
    scene.render.film_transparent=True
    scene.render.resolution_x=scene.render.resolution_y=720
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='WEBP'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.filepath=str(out/"contour-press.webp")
    bpy.ops.render.render(write_still=True,scene=scene.name)
finally:
    window.scene=previous_scene
