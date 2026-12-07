"""Render the looping, illustrative density contours for the landing page."""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

OUT = Path(__file__).resolve().parents[1] / "public" / "engine"
scene = bpy.data.scenes.new("Distribution study")
bpy.context.window.scene = scene
tau = math.tau
frames = 144


def alloy(name, rgb):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    surface = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    surface.inputs["Base Color"].default_value = (*rgb, 1)
    surface.inputs["Metallic"].default_value = .66
    surface.inputs["Roughness"].default_value = .27
    return mat


ivory = alloy("Reference / palladium", (.65,.76,.71))
copper = alloy("Generated / burnt orange", (.88,.26,.073))


def contour(t, angle, generated, phase):
    # Each transverse section comprises a pair of illustrative radial densities.
    # The lobes separate at the tails, while the centre of the form stays aligned.
    bend = -2.55 + 4.85*t
    axis = Vector((1.70*math.sin(bend), 1.08*math.cos(bend), .70*math.sin(1.52*bend)+.16*math.sin(phase+5*t)))
    normal = Vector((math.sin(bend), math.cos(bend), 0))
    up = Vector((0,0,1))
    lobe = math.exp(2.1*(math.cos(angle-4*t-.33*math.sin(phase))-1))
    second = math.exp(3.3*(math.cos(angle+2.2*t+1.5)-1))
    envelope = .48+.59*math.sin(math.pi*t)**.72
    r = envelope*(.45 + .74*lobe + .34*second)
    if generated:
        r += .16*math.sin(angle+3*t+phase)*(.35+.65*math.sin(math.pi*t))
        axis += Vector((.18*math.cos(phase),-.14,.20*math.sin(phase+3*t)))
    twist = angle+2.9*t-.75 + .13*math.sin(phase+t*3)
    return axis + normal*(r*math.cos(twist)) + up*(r*math.sin(twist))


def ribbons(generated, phase):
    points = []
    for i in range(64):
        t = (i+.20+generated*.43)/64
        for j in range(80):
            a = tau*j/80
            for dt in (-.0023,.0023):
                points.append(contour(t+dt,a,generated,phase))
    return points


def shell(generated, material):
    faces = []
    for i in range(64):
        for j in range(80):
            a = 160*i+2*j
            b = 160*i+2*((j+1)%80)
            faces.append((a,b,b+1,a+1))
    mesh=bpy.data.meshes.new(material.name)
    mesh.from_pydata(ribbons(generated,0),[],faces)
    mesh.materials.append(material)
    for f in mesh.polygons: f.use_smooth=True
    obj=bpy.data.objects.new(material.name,mesh)
    scene.collection.objects.link(obj)
    obj.shape_key_add(name="Rest")
    # Periodic samples, blended with smooth interpolation around the loop.
    for i in range(1,8):
        key=obj.shape_key_add(name=f"Pose {i}")
        for p,co in zip(key.data,ribbons(generated,tau*i/8)): p.co=co
        for step in range(9):
            key.value=float(step==i)
            key.keyframe_insert(data_path="value",frame=1+frames*step/8)
    return obj


for generated,mat in enumerate((ivory,copper)):
    shell(generated,mat)

def aim(obj):
    obj.rotation_euler=(Vector((0,0,-.04))-obj.location).to_track_quat("-Z","Y").to_euler()

camera=bpy.data.objects.new("Portrait",bpy.data.cameras.new("Portrait"))
scene.collection.objects.link(camera)
camera.location=(2.85,-6.5,4.8)
aim(camera)
camera.rotation_euler.rotate_axis('Z',-.34)
camera.data.type="ORTHO"
camera.data.ortho_scale=6.1
scene.camera=camera
for loc,power,size,rgb in [((1,-4,6),900,4,(1,.92,.8)),((-4,2,4),1450,3,(.68,.92,1)),((4,3,1),1200,2,(1,.60,.35)),((-1,-2,-4),500,4,(.63,.84,.75))]:
    data=bpy.data.lights.new("Reflection card","AREA")
    lamp=bpy.data.objects.new("Softbox",data)
    scene.collection.objects.link(lamp)
    lamp.location=loc
    aim(lamp)
    data.energy,data.size,data.color=power,size,rgb

scene.world=bpy.data.worlds.new("Ink")
scene.world.color=(0,0,0)
scene.render.engine="CYCLES"
scene.cycles.samples=4
scene.cycles.max_bounces=2
scene.cycles.use_denoising=True
scene.render.resolution_x,scene.render.resolution_y=960,704
scene.render.resolution_percentage=100
scene.render.fps=24
scene.frame_start,scene.frame_end=1,frames
scene.render.image_settings.file_format="WEBP"
scene.render.filepath=str(OUT/"distribution-study.webp")
scene.frame_set(1)
bpy.ops.render.render(write_still=True,scene=scene.name)
if "--poster-only" not in sys.argv:
    scene.render.image_settings.media_type="VIDEO"
    scene.render.image_settings.file_format="FFMPEG"
    scene.render.ffmpeg.format="MPEG4"
    scene.render.ffmpeg.codec="H264"
    scene.render.ffmpeg.constant_rate_factor="MEDIUM"
    scene.render.filepath=str(OUT/"distribution-study.mp4")
    bpy.ops.render.render(animation=True,scene=scene.name)
