"""Rebuild the three DataForge specimens in an isolated Blender scene."""
import bpy, math, os
from pathlib import Path
from mathutils import Vector
root = Path(os.environ.get("DATAFORGE_ASSETS", r"C:/Users/amanm/OneDrive/Desktop/DataForge/frontend-react/public/specimens"))
root.mkdir(parents=True, exist_ok=True)
scene = bpy.data.scenes.new("DataForge specimens")
prior = bpy.context.window.scene
bpy.context.window.scene = scene
palette = [(0.56,0.86,0.10),(0.20,0.34,0.22),(0.72,0.79,0.60),(0.07,0.11,0.10)]
mats = []
for i,c in enumerate(palette):
    m=bpy.data.materials.new("DF pigment "+str(i));m.use_nodes=True
    shader=next(n for n in m.node_tree.nodes if n.type=="BSDF_PRINCIPLED")
    shader.inputs["Base Color"].default_value=(*c,1);shader.inputs["Metallic"].default_value=.22;shader.inputs["Roughness"].default_value=.36
    mats.append(m)
def build(name):
    verts=[];faces=[];colors=[]
    def slab(coords,hue,thickness):
        n=len(coords);k=len(verts)
        verts.extend([(x,y,z-thickness) for x,y,z in coords]+coords)
        for f,color in [(list(reversed(range(n))),3),(list(range(n,2*n)),hue)]+[([i,(i+1)%n,n+(i+1)%n,n+i],hue) for i in range(n)]:
            faces.append([k+j for j in f]);colors.append(color)
    def box(x,y,z,w,d,h,col):
        slab([(x,y,z),(x+w,y,z),(x+w,y+d,z),(x,y+d,z)],col,h)
    if name=="distribution":
        for i in range(37):
            t=i/36;r=2.12*(1-.74*t)
            coords=[]
            for j in range(64):
                a=2*math.pi*j/64
                rr=r*(1+.14*math.cos(3*a+.8*t)+.08*math.sin(2*a-3*t))
                coords.append((rr*math.cos(a)+.55*t, rr*.79*math.sin(a)-.18*t,1.85*t))
            slab(coords,0 if i%9 in (0,1) or i>30 else 2,.029)
    elif name=="matrix":
        for i in range(9):
            for j in range(7):
                z=.25+1.25*math.exp(-((i-5)**2+(j-3)**2)/8)+.17*math.sin(i+j)
                box(i*.43-1.9,j*.43-1.4,z,.36,.36,z,0 if i in (4,5) else 2)
    else:
        for j in range(5):
            for i in range(7):
                z=.12+.04*j+(.42 if i>4 else 0)
                box(i*.52-1.9+(.44 if i>4 else 0),j*.51-1.1,z,.46,.45,.23,0 if i>4 else 2)
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    ob=bpy.data.objects.new(name,mesh);scene.collection.objects.link(ob)
    for m in mats: mesh.materials.append(m)
    for p,c in zip(mesh.polygons,colors):p.material_index=c
    ob.select_set(True);bpy.context.view_layer.objects.active=ob
    bpy.ops.export_scene.gltf(filepath=str(root/(name+".glb")),use_selection=True,use_active_scene=True)
    # Orthographic vector poster from the same mesh; no WebGL required for first paint.
    eye=Vector((4,-6,4)).normalized();right=Vector((6,4,0)).normalized();up=eye.cross(right)
    projected=[(Vector(v).dot(right),-Vector(v).dot(up)) for v in verts]
    xs,ys=zip(*projected);scale=min(540/(max(xs)-min(xs)),355/(max(ys)-min(ys)))
    def xy(idx):
        x,y=projected[idx];return f"{300+(x-(maxX+minX)/2)*scale:.1f},{205+(y-(maxY+minY)/2)*scale:.1f}"
    maxX,minX,maxY,minY=max(xs),min(xs),max(ys),min(ys)
    paths=[];light=Vector((-.4,-.6,1)).normalized()
    for p in sorted(mesh.polygons,key=lambda p:p.center.dot(eye)):
        if p.normal.dot(eye)<=0:continue
        shade=.52+.48*max(0,p.normal.dot(light))
        rgb=[int(255*(v**.45)*shade) for v in palette[p.material_index]]
        paths.append('<polygon fill="#%02x%02x%02x" points="%s"/>'%(*rgb,' '.join(xy(i) for i in p.vertices)))
    (root/(name+".svg")).write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 410">'+''.join(paths)+'</svg>')
    bpy.data.objects.remove(ob,do_unlink=True);bpy.data.meshes.remove(mesh)
try:
    for name in ("distribution","matrix","holdout"):build(name)
finally:
    bpy.context.window.scene=prior;bpy.data.scenes.remove(scene)
    for m in mats:bpy.data.materials.remove(m)
