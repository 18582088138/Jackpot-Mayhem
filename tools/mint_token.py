"""Mint and photograph the spinning midway token in Blender 2.79b.
Run blender -b -P tools/mint_token.py -- <project root>
"""
import bpy
import math
import os
import sys
from mathutils import Vector

root = os.path.abspath(sys.argv[sys.argv.index("--") + 1])
output = os.path.join(root, "assets", "mint")
if not os.path.isdir(output):
    os.makedirs(output)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
def enamel(name, rgb, gloss):
    material = bpy.data.materials.new(name)
    material.diffuse_color = rgb
    material.diffuse_intensity = 0.94
    material.specular_intensity = gloss
    material.specular_hardness = 85
    return material

brass = enamel("Honey brass", (0.86,0.39,0.055), 0.58)
gold = enamel("Polished edge", (1.0,0.73,0.21), 0.8)
shadow = enamel("Ochre recess", (0.53,0.225,0.035), 0.36)
ivory = enamel("Butter enamel", (1,0.87,0.46), 0.47)
parts = []
def bevel(obj, size):
    mod = obj.modifiers.new("Coin die radius", "BEVEL")
    mod.width = size
    mod.segments = 3
def relief(name, points, low, high, material, size):
    count = len(points)
    verts = [(x,y,z) for z in (low,high) for x,y in points]
    faces = [tuple(reversed(range(count))),tuple(range(count,count*2))]
    faces += [(i,(i+1)%count,(i+1)%count+count,i+count) for i in range(count)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    obj = bpy.data.objects.new(name,mesh)
    scene.objects.link(obj)
    obj.data.materials.append(material)
    if size: bevel(obj,size)
    parts.append(obj)
    return obj
def ring(name, outer, inner, z, thick, mat, count=96):
    vertices = []
    faces = []
    for height, radius in ((z,outer),(z+thick,outer),(z+thick,inner),(z,inner)):
        vertices += [(math.cos(i*2*math.pi/count)*radius,math.sin(i*2*math.pi/count)*radius,height) for i in range(count)]
    for band in range(4):
        for i in range(count):
            a = band*count+i
            b = band*count+(i+1)%count
            c = ((band+1)%4)*count+(i+1)%count
            d = ((band+1)%4)*count+i
            faces.append((a,b,c,d))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices,[],faces)
    mesh.update()
    obj = bpy.data.objects.new(name,mesh)
    scene.objects.link(obj)
    obj.data.materials.append(mat)
    bevel(obj,.011)
    parts.append(obj)
def circle(n,r):
    return [(math.cos(2*math.pi*i/n)*r,math.sin(2*math.pi*i/n)*r) for i in range(n)]
relief("Reeded blank",circle(80,.98),-.13,.13,brass,.034)
for i in range(48):
    angle = 2*math.pi*i/48
    co,si = math.cos(angle),math.sin(angle)
    xy = [(co*r-si*t,si*r+co*t) for r,t in ((.965,-.028),(1,-.028),(1,.028),(.965,.028))]
    relief("Edge reed",xy,-.11,.11,gold if i%2==0 else brass,.008)
for sign in (1,-1):
    z=sign*.13
    ring("Outer polished lip",.985,.896,z if sign>0 else z-.035,.035,gold)
    ring("Incuse boundary",.83,.792,z if sign>0 else z-.016,.016,shadow)
    ring("Inner beading",.783,.759,z if sign>0 else z-.022,.022,gold)
    for i in range(28):
        a = 2*math.pi*i/28
        coords = [(x+.858*math.cos(a),y+.858*math.sin(a)) for x,y in circle(8,.019)]
        relief("Raised bead",coords,z-.013,z+.017,gold,0)
    star = []
    for i in range(10):
        a=math.pi/2+i*math.pi/5
        r=.64 if i%2==0 else .32
        star.append((math.cos(a)*r,math.sin(a)*r))
    relief("Die-struck star",star,min(z,sign*.218),max(z,sign*.218),gold,.025)
    ring("Star center",.135,.105,sign*.218-.009,.018,ivory,40)
# A single deform bone weights every plate and drives the turntable cycle.
arm_data = bpy.data.armatures.new("Token skeleton")
rig = bpy.data.objects.new("Mint spindle",arm_data)
scene.objects.link(rig)
scene.objects.active = rig
rig.select = True
bpy.ops.object.mode_set(mode="EDIT")
bone = arm_data.edit_bones.new("spindle")
bone.head=(0,0,-.17)
bone.tail=(0,0,.17)
bpy.ops.object.mode_set(mode="OBJECT")
for obj in parts:
    group=obj.vertex_groups.new(name="spindle")
    group.add(list(range(len(obj.data.vertices))),1,"REPLACE")
    mod=obj.modifiers.new("Spindle deformation","ARMATURE")
    mod.object=rig
pb=rig.pose.bones["spindle"]
pb.rotation_mode="XYZ"
for frame in range(9):
    pb.rotation_euler.x=frame*2*math.pi/8
    pb.keyframe_insert(data_path="rotation_euler",frame=1+frame)
def look(obj):
    obj.rotation_euler=(Vector((0,0,0))-obj.location).to_track_quat("-Z","Y").to_euler()
bpy.ops.object.camera_add(location=(1.1,-1.9,8))
cam=bpy.context.object
look(cam)
cam.data.type="ORTHO"
cam.data.ortho_scale=2.38
scene.camera=cam
for name,pos,energy,color in (("Apricot key",(-4,5,4),.88,(1,.93,.75)),("Soft fill",(4,-2,3),.28,(1,.92,.79)),("Rim",(-2,-2,-3),.62,(1,.79,.42))):
    bpy.ops.object.lamp_add(type="SUN",location=pos)
    lamp=bpy.context.object
    lamp.name=name
    look(lamp)
    lamp.data.energy=energy
    lamp.data.color=color
    lamp.data.shadow_method="RAY_SHADOW"
scene.world=bpy.data.worlds.new("Cream studio")
scene.world.light_settings.use_environment_light=True
scene.world.light_settings.environment_energy=.14
scene.world.light_settings.use_ambient_occlusion=True
scene.world.light_settings.ao_factor=.45
scene.world.light_settings.distance=.30
scene.render.engine="BLENDER_RENDER"
scene.render.alpha_mode="TRANSPARENT"
scene.render.resolution_x=96
scene.render.resolution_y=96
scene.render.resolution_percentage=100
scene.render.image_settings.file_format="PNG"
scene.render.image_settings.color_mode="RGBA"
scene.frame_start=1
scene.frame_end=8
scene.render.threads_mode="FIXED"
scene.render.threads=4
bpy.context.user_preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(output,"midway-token.blend"))
for frame in range(1,9):
    scene.frame_set(frame)
    scene.render.filepath=os.path.join(output,"token-%d.png"%frame)
    bpy.ops.render.render(write_still=True)

