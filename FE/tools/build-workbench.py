"""Build the three workbench instruments, including their reduced-motion portraits."""
import math
from pathlib import Path

import bpy
from mathutils import Vector

OUT = Path(__file__).resolve().parents[1] / "public" / "instruments"
OUT.mkdir(exist_ok=True)
TAU = math.tau


def finish(name, rgb, metallic):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    node = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    for key, value in [("Base Color", (*rgb, 1)), ("Metallic", metallic), ("Roughness", .31)]:
        node.inputs[key].default_value = value
    return m


palette = [finish("Gunmetal", (.065,.105,.095),.58), finish("Brushed nickel",(.66,.74,.68),.65),
           finish("Copper",(.76,.24,.075),.60), finish("Sea enamel",(.15,.52,.43),.35)]


class Part:
    def __init__(self):
        self.verts, self.faces, self.finishes = [], [], []

    def strip(self, rings, material, caps=True):
        offset, n = len(self.verts), len(rings[0])
        for ring in rings:
            self.verts.extend(ring)
        for j in range(len(rings)-1):
            a = offset + j*n
            for k in range(n):
                b = a+(k+1)%n
                self.faces.append((a+k,b,b+n,a+k+n))
                self.finishes.append(material)
        if caps:
            self.faces.extend([tuple(range(offset+n-1,offset-1,-1)),
                               tuple(range(len(self.verts)-n,len(self.verts)))])
            self.finishes.extend([material,material])

    def rod(self, path, radius, material, sides=6):
        path = list(map(Vector,path))
        ref = Vector((0,0,1))
        rings = []
        for i,point in enumerate(path):
            tangent = (path[min(i+1,len(path)-1)]-path[max(0,i-1)]).normalized()
            if abs(tangent.dot(ref))>.96: ref=Vector((0,1,0))
            u=tangent.cross(ref).normalized()
            v=tangent.cross(u)
            rings.append([point+radius*(u*math.cos(TAU*k/sides)+v*math.sin(TAU*k/sides)) for k in range(sides)])
        self.strip(rings,material)

    def plate(self,x,y,z,w,d,h,m,bevel=.06):
        rings=[]
        for dz,shrink in [(0,.016),(.014,0),(h-.014,0),(h,.016)]:
            a,b=w/2-shrink,d/2-shrink
            c=min(bevel,a/2,b/2)
            rings.append([(x+px,y+py,z+dz) for px,py in
                          [(-a+c,-b),(a-c,-b),(a,-b+c),(a,b-c),(a-c,b),(-a+c,b),(-a,b-c),(-a,-b+c)]])
        self.strip(rings,m)

    def save(self,name):
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(self.verts,[],self.faces)
        for m in palette: mesh.materials.append(m)
        for face,idx in zip(mesh.polygons,self.finishes): face.material_index=idx
        obj=bpy.data.objects.new(name,mesh)
        bpy.context.window.scene.collection.objects.link(obj)
        return obj


def profile():
    p=Part()
    p.plate(0,0,-.86,4.6,2.7,.15,0,.18)
    for j in range(19):
        y=(j-9)*.12
        rings=[]
        for i in range(61):
            x=(i-30)/15
            peak=1.12*math.exp(-3.1*(x-.62*math.sin(y*1.8))**2)
            peak+=.55*math.exp(-7*(x+1.04-.17*y)**2)
            z=-.56+peak+.13*math.cos(y*2.8)
            rings.append([(x,y-.026,-.69),(x,y+.026,-.69),(x,y+.026,z),(x,y-.026,z)])
        p.strip(rings,3 if j%5 else 1)
    for i in range(45):
        x=(i-22)*.096
        p.rod([(x,-1.30,-.70),(x,-1.16+(i%5==0)*.07,-.70)],.008,1)
    p.save("DensityBank")
    s=Part()
    path=[(0,-1.24,-.70),(0,-1.24,.78),(0,-1.10,.94),(0,1.10,.94),(0,1.24,.78),(0,1.24,-.70)]
    s.rod(path,.046,2,12)
    for y in (-1.24,1.24): s.plate(0,y,-.71,.30,.20,.15,1)
    for i in range(9):
        y=(i-4)*.23
        s.rod([(0,y,.94),(0,y,.83)],.015,1)
    s.save("Scanner")


def generate():
    # Parallel input strands pass through a split die and open into two families.
    body=Part()
    for j in range(32):
        a=j*TAU/32
        path=[]
        for i in range(65):
            t=i/64
            turn=a+2.1*math.sin(t*math.pi)+t*2.2
            r=.45+.22*math.cos(t*TAU)
            spread=max(0,(t-.45)/.55)**1.45
            path.append((-2.23+4.46*t,r*math.cos(turn)+spread*(.72 if j%2 else -.72),
                         r*math.sin(turn)+spread*.32*math.cos(2*a)))
        body.rod(path,.027,2 if j%2 else 1)
    body.save("SamplePaths")
    for name,x,r in [("InputDie",-1.62,.74),("Sampler",-.08,.62)]:
        p=Part()
        for side in (-1,1):
            p.rod([(side*.16,r*math.cos(i*TAU/64),r*math.sin(i*TAU/64)) for i in range(65)],.060,1,10)
        for j in range(18):
            a=j*TAU/18
            p.rod([(-.17,r*math.cos(a),r*math.sin(a)),(.17,r*math.cos(a+.09),r*math.sin(a+.09))],.033,2 if j%3 else 3)
        p.save(name).location.x=x


def export():
    base=Part()
    base.plate(0,0,-.86,3.64,2.63,.18,0,.19)
    for x in (-1.62,1.62):
        for y in (-1.10,1.10): base.rod([(x,y,-.68),(x,y,.57)],.041,2,10)
    base.save("Registry")
    for j in range(5):
        p=Part()
        p.plate(0,0,0,3.02,2,.085,0 if j%2 else 3,.17)
        p.plate(-1.07,.73,.086,.46,.10,.032,2)
        for row in range(6):
            for col in range(7):
                x=-1.26+col*.38
                y=-.78+row*.22
                length=.12+.17*((row*7+col*3+j)%9)/8
                p.rod([(x,y,.095),(x+length,y,.095)],.018,1 if col%3 else 2)
        p.save("Sheet"+str(j)).location.z=-.55+j*.235


def render_station(name, build):
    scene=bpy.data.scenes.new(name)
    bpy.context.window.scene=scene
    build()
    bpy.ops.export_scene.gltf(filepath=str(OUT/(name+".glb")),use_active_scene=True,export_animations=False)
    camera=bpy.data.objects.new("Camera",bpy.data.cameras.new("Camera"))
    scene.collection.objects.link(camera)
    camera.location=(3.8,-6,4.2)
    camera.rotation_euler=(-camera.location).to_track_quat('-Z','Y').to_euler()
    camera.data.type='ORTHO'
    camera.data.ortho_scale=5.65
    scene.camera=camera
    for loc,power,size in [((1,-4,6),950,5),((-4,2,3),1100,4),((3,4,1),750,3)]:
        light=bpy.data.lights.new("Softbox","AREA")
        obj=bpy.data.objects.new("Softbox",light)
        scene.collection.objects.link(obj)
        obj.location=loc
        obj.rotation_euler=(-obj.location).to_track_quat('-Z','Y').to_euler()
        light.energy,light.size=power,size
    scene.render.engine='CYCLES'
    scene.cycles.samples=5
    scene.render.film_transparent=True
    scene.render.resolution_x,scene.render.resolution_y=740,510
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='WEBP'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.filepath=str(OUT/(name+".webp"))
    bpy.ops.render.render(write_still=True,scene=scene.name)


if __name__ == '__main__':
    for station,model in [('profile',profile),('generate',generate),('export',export)]:
        render_station(station,model)
