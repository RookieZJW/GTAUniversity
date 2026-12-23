"""Export the common indoor geometry from furnish.js. Requires Node.js and bpy 4.3."""
import sys, json, subprocess, math
from pathlib import Path
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root.parent/'.build/blender'))
import bpy
rooms=json.loads(subprocess.check_output(['node',str(root/'tests/interiors.cjs'),'--export'],cwd=root))
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
names=['阅览室','教室','机房','餐厅','四人寝室','便利店','会堂','体育馆','东南实训室']
colors={}
def material(rgb):
    if rgb not in colors:
        m=bpy.data.materials.new('饰面 %06x'%rgb)
        m.diffuse_color=tuple(((rgb>>s&255)/255)**2.2 for s in (16,8,0))+(1,)
        colors[rgb]=m
    return colors[rgb]
for i,((key,p),label) in enumerate(zip(rooms.items(),names)):
    col=bpy.data.collections.new(label)
    scene.collection.children.link(col)
    X,Y=(i%3-1)*34,(1-i//3)*48
    def add(name,data,offset=(0,0,0)):
        obj=bpy.data.objects.new(name,data)
        obj.location=(X+offset[0],Y+offset[1],offset[2])
        col.objects.link(obj)
        return obj
    groups={}
    for x,y,z,w,h,d,c,m in p['boxes']:
        group='顶棚' if y>p['H']-.8 else ['结构与家具','木饰面','地砖','灯具与屏幕','吊顶','陈设'][m]
        v,f,mats,ids=groups.setdefault(group,([],[],{},[]))
        n=len(v)
        v.extend((x+a*w/2,-z+b*d/2,y+t*h/2) for t in (-1,1) for a,b in ((-1,-1),(1,-1),(1,1),(-1,1)))
        f.extend(tuple(n+j for j in face) for face in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
        ids.extend([mats.setdefault(c,len(mats))]*6)
    for group,(v,f,mats,ids) in groups.items():
        mesh=bpy.data.meshes.new(label+' · '+group)
        mesh.from_pydata(v,[],f)
        for rgb in mats:mesh.materials.append(material(rgb))
        mesh.polygons.foreach_set('material_index',ids)
        mesh.update()
        add(mesh.name,mesh)
    for s in [-1,1]:
        lamp=bpy.data.lights.new(label+' 面光','AREA')
        lamp.energy=145*p['D']
        lamp.size=p['W']*.74
        add(lamp.name,lamp,(0,s*p['D']*.49,p['H']-.46))
    cam=bpy.data.cameras.new(label)
    cam.lens=20
    eye=add(label+' · 入口',cam,(4.4 if key=='arena' else 0,-p['D']+1.74,1.63))
    eye.rotation_euler=(math.radians(85),0,.23 if key=='arena' else 0)
    if i==0:scene.camera=eye
scene.display.shading.color_type='MATERIAL'
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.shading.color_type='MATERIAL'
            area.spaces.active.region_3d.view_distance=105
path=str(root/'model/校园室内.blend')
bpy.ops.wm.save_as_mainfile(filepath=path,compress=True)
bpy.ops.wm.open_mainfile(filepath=path)
assert len(bpy.data.cameras)==9 and len(bpy.data.collections)==9
print('Indoor meshes:',len(bpy.data.meshes))
