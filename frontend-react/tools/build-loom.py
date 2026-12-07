"""Model the pattern loom in a private Blender scene and export its web assets."""
import bpy
import math
from pathlib import Path
from mathutils import Vector

OUT = Path(__file__).resolve().parents[1] / "public" / "engine"
TAU = math.tau
scene = bpy.data.scenes.new("DataForge | Jacquard")
window = bpy.context.window
previous = window.scene
window.scene = scene

def finish(name, color, metal, rough):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    for key, val in [("Base Color", (*color, 1)), ("Metallic", metal), ("Roughness", rough)]:
        shader.inputs[key].default_value = val
    return mat

palette = [
    finish("Petrol enamel", (.035,.18,.17), .39,.23),
    finish("Oxidised brass", (.43,.21,.065), .74,.29),
    finish("Turned ivory alloy", (.79,.70,.49), .71,.24),
    finish("Blacked steel", (.055,.074,.08), .68,.29),
    finish("Copper filament", (.86,.25,.063), .50,.28),
    finish("Sea silk", (.25,.70,.57), .32,.31),
]

class Part:
    def __init__(self):
        self.v, self.f, self.m = [], [], []

    def strip(self, rings, mat, closed=False):
        start = len(self.v)
        n = len(rings[0])
        for ring in rings:
            self.v.extend(ring)
        for j in range(len(rings) if closed else len(rings)-1):
            a = start + j*n
            b = start + ((j+1)%len(rings))*n
            for k in range(n):
                l = (k+1)%n
                self.f.append((a+k,a+l,b+l,b+k))
                self.m.append(mat)

    def tube(self, points, radius, mat, sides=8):
        pts = list(map(Vector, points))
        ref = Vector((1,0,0)) if abs((pts[-1]-pts[0]).normalized().x)<.85 else Vector((0,0,1))
        rings=[]
        for i,p in enumerate(pts):
            tangent=(pts[min(i+1,len(pts)-1)]-pts[max(0,i-1)]).normalized()
            u=tangent.cross(ref).normalized()
            w=tangent.cross(u)
            rings.append([p+radius*(math.cos(TAU*j/sides)*u+math.sin(TAU*j/sides)*w) for j in range(sides)])
        self.strip(rings,mat)

    def wheel(self, x,y,z, profile, mat, teeth=0):
        n=teeth*4 if teeth else 64
        rings=[]
        for offset,r in profile:
            ring=[]
            for i in range(n):
                radius=r*(1.085 if teeth and r>.8*max(p[1] for p in profile) and i%4 in (1,2) else 1)
                ring.append((x+offset,y+radius*math.cos(TAU*i/n),z+radius*math.sin(TAU*i/n)))
            rings.append(ring)
        self.strip(rings,mat,True)

    def save(self,name,origin=(0,0,0)):
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(self.v,[],self.f)
        for m in palette: mesh.materials.append(m)
        for face,mat in zip(mesh.polygons,self.m):
            face.material_index=mat
            face.use_smooth=True
        obj=bpy.data.objects.new(name,mesh)
        scene.collection.objects.link(obj)
        obj.location=origin
        return obj

def collar(p,x,y,z,r,width,material,teeth=0,bore=.08):
    h=width/2
    p.wheel(x,y,z,[(-h,bore),(-h,r*.94),(-h*.66,r),(h*.66,r),(h,r*.94),(h,bore)],material,teeth)

def build():
    frame=Part()
    # Splayed cast cheeks and rail ties carry the two rollers.
    for x in (-1.79,1.79):
        corners=[(x,-1.42,-.93),(x,-.82,.15),(x,.84,1.32),(x,1.37,-.93),(x,-1.42,-.93)]
        for a,b in zip(corners,corners[1:]):
            frame.tube([a,b],.115,0,12)
        frame.tube([(x,-1.05,-.88),(x,.88,1.13)],.052,1)
        for y,z in [(-.82,.15),(.84,1.32),(-1.42,-.93),(1.37,-.93)]:
            collar(frame,x,y,z,.22,.25,0)
            collar(frame,x*1.09,y,z,.12,.055,2)
    for y in (-1.4,1.35):
        frame.tube([(-1.96,y,-.93),(1.96,y,-.93)],.105,3,16)
    frame.save("Chassis")

    for name,y,z,r in [("Reader",.84,1.32,.49),("Winder",-.82,.15,.39)]:
        drum=Part()
        # Patterned shell with open cells, a recessed barrel and machined rims.
        collar(drum,0,0,0,r*.89,3.22,3)
        for j in range(25):
            x=-1.55+j*.128
            collar(drum,x,0,0,r,.034,1 if j%4 else 2)
            for k in range(20):
                a=TAU*k/20
                if (k*7+j*3)%11<5:
                    drum.tube([(x,r*math.cos(a),r*math.sin(a)),(x+.116,r*math.cos(a),r*math.sin(a))],.027,2,6)
        for sign in (-1,1):
            collar(drum,sign*1.60,0,0,r*1.15,.13,2)
            collar(drum,sign*1.87,0,0,.14,.56,1)
        drum.save(name,(0,y,z))
        gear=Part()
        collar(gear,0,0,0,r*1.6,.105,1,36,bore=r*1.22)
        collar(gear,0,0,0,r*.45,.17,2)
        for k in range(8):
            a=k*TAU/8
            gear.tube([(0,r*.30*math.cos(a),r*.30*math.sin(a)),(0,r*1.36*math.cos(a+.26),r*1.36*math.sin(a+.26))],.045,1)
        gear.save(name+"Wheel",(2.04,y,z))

    # Individually threaded heddles lift alternating warp bundles.
    for odd in range(2):
        heddle=Part()
        y=.03+odd*.17
        for z in (-.27,1.05):
            heddle.tube([(-1.66,y,z),(1.66,y,z)],.049,1,12)
        for i in range(odd,38,2):
            x=-1.48+i*.08
            heddle.tube([(x,y,-.27),(x,y,.46),(x-.025,y,.55),(x,y,.63),(x,y,1.05)],.012,2,6)
        heddle.save("Heddle"+str(odd))
    shuttle=Part()
    shuttle.wheel(0,0,0,[(-.53,.009),(-.37,.09),(0,.13),(.38,.08),(.53,.009)],4)
    collar(shuttle,0,0,0,.135,.20,2)
    shuttle.save("Shuttle",(0,-.21,.50))

    textile=Part()
    def ribbon(x,t):
        y=.84-3.02*t
        z=1.80-1.37*t-.32*math.sin(t*math.pi)+.15*math.sin(2*math.pi*t)
        if t>.57: z+=(t-.57)*.7*math.sin(2.8*x+5*t)
        return y,z
    for i in range(38):
        x=-1.48+i*.08
        path=[]
        for j in range(65):
            t=j/64
            y,z=ribbon(x,t)
            path.append((x,y,z+.019*math.cos((j+i)*math.pi)))
        textile.tube(path,.013,4 if i%8 in (0,1,2) else 5 if i%8 in (3,4,5) else 2,5)
    for j in range(36,65):
        t=j/64
        path=[]
        for i in range(38):
            x=-1.48+i*.08
            y,z=ribbon(x,t)
            path.append((x,y,z-.019*math.cos((j+i)*math.pi)))
        textile.tube(path,.015,1 if j%6==0 else 5,5)
    textile.save("Brocade")

    bpy.ops.export_scene.gltf(filepath=str(OUT/"pattern-loom.glb"),use_active_scene=True,export_animations=False)
    def aim(obj):
        obj.rotation_euler=(Vector((0,-.21,.41))-obj.location).to_track_quat('-Z','Y').to_euler()
    for pos,power,size,color in [((2,-5,6),1100,5,(1,.87,.7)),((-4,2,3),1100,3,(.7,.92,1)),((2,3,0),650,3,(1,.6,.32))]:
        light=bpy.data.lights.new("Silk box","AREA")
        lamp=bpy.data.objects.new("Softbox",light)
        scene.collection.objects.link(lamp)
        lamp.location=pos
        aim(lamp)
        light.energy,light.size,light.color=power,size,color
    cam=bpy.data.objects.new("Loom portrait",bpy.data.cameras.new("Portrait"))
    scene.collection.objects.link(cam)
    cam.location=(5,-7,4.6)
    aim(cam)
    cam.data.type='ORTHO'
    cam.data.ortho_scale=5.85
    scene.camera=cam
    scene.render.engine='CYCLES'
    scene.cycles.samples=12
    scene.render.film_transparent=True
    scene.render.resolution_x=840
    scene.render.resolution_y=740
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='WEBP'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.filepath=str(OUT/"pattern-loom.webp")
    bpy.ops.render.render(write_still=True,scene=scene.name)

try:
    build()
finally:
    window.scene=previous
