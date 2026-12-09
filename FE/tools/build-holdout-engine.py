"""Build the Holdout Engine assembly, scrub track, and five storyboard stills."""
import bpy, math
from pathlib import Path
from mathutils import Vector
out=Path(__file__).resolve().parents[1]/'public'/'engine'
out.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.frame_start=1;s.frame_end=121;s.render.fps=24
def pigment(name,color,metal=0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    n=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    n.inputs['Base Color'].default_value=(*color,1);n.inputs['Metallic'].default_value=metal;n.inputs['Roughness'].default_value=.32
    return m
ink=pigment('Graphite anodized',(.055,.068,.07),.68)
silver=pigment('Brushed titanium',(.38,.44,.46),.76)
ivory=pigment('Fired porcelain',(.87,.82,.66),.12)
amber=pigment('Amber enamel',(1,.31,.028),.29)
dark=pigment('Machined recess',(.012,.018,.018))
glass=pigment('Amber sight glass',(.99,.38,.04));gn=next(n for n in glass.node_tree.nodes if n.type=='BSDF_PRINCIPLED');gn.inputs['Alpha'].default_value=.22
def block(name,pos,size,mat,bev=.035):
    bpy.ops.mesh.primitive_cube_add(size=1,location=pos);o=bpy.context.object;o.name=name;o.dimensions=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bev:
        mod=o.modifiers.new('Edge catch','BEVEL');mod.width=bev;mod.segments=2
        bpy.ops.object.modifier_apply(modifier=mod.name)
        o.modifiers.new('Face normals','WEIGHTED_NORMAL')
    o.data.materials.append(mat);return o
def group(name):
    o=bpy.data.objects.new(name,None);s.collection.objects.link(o);return o
def track(o,keys):
    for f,pos in keys:
        o.location=pos;o.keyframe_insert(data_path='location',frame=f)
def rail(x,z,length=9):
    block('Precision rail',(x,0,z),(.14,length,.16),silver)
block('Main casting',(0,0,-.32),(3.5,10,.54),ink,.14)
for x in [-1.45,1.45]:rail(x,.04)
for i in range(49):
    block('Calibration mark',(-1.68,-4.7+i*.19,-.023),(.11 if i%5==0 else .055,.026,.025),ivory,0)
def row(name,y,selected=False,synthetic=False,i=0):
    g=group(name);g.location=(0,y,.15)
    part=block('Cartridge',(0,0,0),(2.48,.245,.12),ivory);part.parent=g
    for j in range(7):
        h=.06+.15*(.5+.5*math.sin(i*1.65+j*.92+(.4 if synthetic else 0)))
        part=block('Encoded value',(-1+j/3,0,.07+h/2),(.16,.115,h),amber if selected and j==0 else ink,.013);part.parent=g
    return g
for i in range(9):
    y=-4.05+i*.31;selected=i in (1,4,7);g=row('Holdout row' if selected else 'Training row',y,selected,i=i)
    if selected:track(g,[(1,(0,y,.15)),(22,(0,y,.15)),(29,(0,y,.82)),(40,(3.05,y,.82)),(44,(3.05,y,.54)),(121,(3.05,y,.54))])
    else:track(g,[(1,(0,y,.15)),(46,(0,y,.15)),(70,(0,y+3.4,.15)),(121,(0,y+3.4,.15))])
block('Chamber base',(3.05,-2.82,.15),(2.9,3.35,.55),ink,.15)
for x in (1.67,4.43):
    block('Chamber sill',(x,-2.82,.52),(.09,3.18,.12),amber)
lid=group('Sliding safety cover')
for x in (1.7,4.4):
    o=block('Lid frame',(x,-2.82,1.04),(.085,3.16,.1),silver);o.parent=lid
o=block('Sight glass',(3.05,-2.82,1.04),(2.65,3.06,.07),glass);o.parent=lid
track(lid,[(1,(0,2.98,0)),(41,(0,2.98,0)),(50,(0,0,0)),(100,(0,0,0)),(110,(0,2.98,0)),(121,(0,2.98,0))])
for i in range(8):
    y=-.15+i*.22
    for x in (-1.35,1.35):block('Die support',(x,y,.52),(.13,.115,.98),silver)
    block('Forming rib',(0,y,.99+.09*math.sin(i)),(2.82,.12,.15),silver)
for i in range(7):
    y=1.5+i*.31;g=row('Synthetic row',y,synthetic=True,i=i)
    track(g,[(1,(0,.75,-.6)),(50+i,(0,.75,-.6)),(75+i,(0,y,.2)),(121,(0,y,.2))])
g=group('Inspection carriage')
for x in (-1.53,1.53):
    o=block('Carriage shoe',(x,0,.42),(.26,.43,.8),ink);o.parent=g
o=block('Scanner',(0,0,.88),(3.32,.28,.23),amber);o.parent=g
track(g,[(1,(0,4.32,0)),(81,(0,4.32,0)),(99,(0,1.75,0)),(121,(0,1.75,0))])
for x in (2.45,3.65):
    o=block('Reading head',(x,-.8,1.24),(.65,.54,.27),silver)
    track(o,[(1,(x,-.8,1.24)),(111,(x,-.8,1.24)),(121,(x,-3.88,1.24))])
s.frame_set(1)
bpy.ops.export_scene.gltf(filepath=str(out/'holdout-engine.glb'),export_animation_mode='SCENE',export_frame_range=True)
def area(p,power,size,color):
    bpy.ops.object.light_add(type='AREA',location=p);o=bpy.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=color;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
area((-3,-5,8),1100,6,(1,.92,.8));area((5,2,6),1350,5,(.69,.83,1));area((0,4,4),800,3,(1,.62,.27))
s.world=bpy.data.worlds.new('Dark studio');s.world.color=(.085,.092,.10)
block('Ground',(0,0,-.7),(200,200,.1),dark)
bpy.ops.object.camera_add();cam=bpy.context.object;s.camera=cam;cam.data.type='ORTHO'
s.render.engine='CYCLES';s.cycles.samples=5;s.cycles.use_denoising=True
s.render.resolution_x=900;s.render.resolution_y=650;s.render.resolution_percentage=100;s.render.image_settings.file_format='WEBP'
shots=[(8,(-.1,-2.55,.3),5.8),(38,(1.5,-2.8,.4),7.6),(68,(0,.7,.4),6.8),(93,(0,2.45,.4),5.9),(121,(1,-.25,.2),11.4)]
for i,(f,target,width) in enumerate(shots):
    s.frame_set(f);t=Vector(target);cam.location=t+Vector((7,-5,6));cam.rotation_euler=(t-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=width
    s.render.filepath=str(out/f'chapter-{i+1}.webp');bpy.ops.render.render(write_still=True)
