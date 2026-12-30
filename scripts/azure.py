"""Build Port Azure arcade, street bench and steel portal in Blender. Run from project root."""
import bpy, math, json
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
kit={}
def beam(x,y,z,w,h,d,angle=0,bevel=.03):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,-z,y))
    o=bpy.context.object
    o.dimensions=(w,d,h)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.rotation_euler[1]=-angle
    m=o.modifiers.new('Edge radius','BEVEL')
    m.width=min(bevel,min(w,h,d)*.3)
    m.segments=2
def bake(name):
    bpy.context.view_layer.update()
    graph=bpy.context.evaluated_depsgraph_get()
    verts=[]; faces=[]
    for obj in list(bpy.context.scene.objects):
        ev=obj.evaluated_get(graph)
        mesh=ev.data
        mesh.calc_loop_triangles()
        offset=len(verts)//3
        for v in mesh.vertices:
            x,y,z=ev.matrix_world @ v.co
            verts.extend(round(a,4) for a in (x,z,-y))
        faces.extend(offset+i for tri in mesh.loop_triangles for i in tri.vertices)
    kit[name]=[verts,faces]
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete()
for i in range(-4,5):
    beam(-.12,1.36,i*1.45,.19,2.72,.087)
for y in (.16,2.12,2.62):
    beam(-.1,y,0,.16,.1,11.8)
for z in (-.18,.18):
    beam(-.31,1.15,z,.065,.72,.05)
beam(-.98,2.74,0,2.18,.14,12.1)
beam(-2,2.61,0,.13,.23,12.1)
bake('arcade')
for z in (-.78,.78):
    beam(0,.23,z,.48,.46,.085)
    beam(.22,.63,z,.065,.67,.075,-.12)
for x in (-.19,0,.19):
    beam(x,.48,0,.17,.072,2.1)
for y in (.68,.86):
    beam(.18,y,0,.075,.14,2.1)
bake('bench')
for i in range(12):
    a=math.pi*i/6
    beam((i-5.5)*1.08,13.67,0,.24,3.06,.32,(-1)**i*.35)
bake('truss')
# Parked first-response wagon. Rounded panels and separate glass, rims and tires.
beam(0,.66,0,1.89,.77,4.53,0,.21)
beam(0,1.48,.3,1.56,.1,2.53,0,.045)
for x in (-.84,.84):
    beam(x,1.18,.44,.055,.61,.09)
    beam(x,1.18,1.58,.08,.58,.14)
    beam(x,1.18,-.94,.08,.58,.12)
    beam(x*1.17,1.06,-.8,.16,.12,.25)
    for z in (-1.43,1.43):
        bpy.ops.mesh.primitive_cylinder_add(vertices=16,radius=.215,depth=.07,location=(x*1.15,-z,.38),rotation=(0,math.pi/2,0))
bake('wagon')
beam(0,1.16,.3,1.66,.64,2.71,0,.19)
for x in (-.86,.86):
    for z in (-1.43,1.43):
        bpy.ops.mesh.primitive_cylinder_add(vertices=18,radius=.33,depth=.21,location=(x,-z,.38),rotation=(0,math.pi/2,0))
beam(0,.4,2.23,1.77,.14,.13)
bake('trim')
Path('src/world/azure.json').write_text(json.dumps(kit,separators=(',',':')))
