"""Encode a 30-second stereo trailer with Blender 4.3 / bpy 4.3."""
from pathlib import Path
import sys,wave
import bpy
frames,sound,target=map(lambda s:Path(s).resolve(),sys.argv[-3:])
images=[frames/('%04d.jpg'%i) for i in range(720)]
assert all(f.is_file() for f in images)
with wave.open(str(sound),'rb') as w:
 assert w.getnframes()==30*w.getframerate() and w.getnchannels()==2
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.name='GTA校园版 · 30 秒短片'
s.frame_start=1;s.frame_end=720
v=s.sequence_editor_create()
seq=v.sequences.new_image('游戏镜头',str(images[0]),1,1)
for f in images[1:]:seq.elements.append(f.name)
v.sequences.new_sound('配乐与拟音',str(sound),2,1)
s.render.resolution_x=1920;s.render.resolution_y=1080;s.render.resolution_percentage=100
s.render.fps=24;s.render.fps_base=1
s.render.image_settings.file_format='FFMPEG'
s.render.ffmpeg.format='MPEG4';s.render.ffmpeg.codec='H264'
s.render.ffmpeg.constant_rate_factor='HIGH';s.render.ffmpeg.ffmpeg_preset='GOOD'
s.render.ffmpeg.gopsize=24
s.render.ffmpeg.audio_codec='AAC';s.render.ffmpeg.audio_bitrate=224
s.render.ffmpeg.audio_channels='STEREO';s.render.ffmpeg.audio_mixrate=48000
s.view_settings.view_transform='Standard'
s.render.filepath=str(target)
bpy.ops.render.render(animation=True)
check=v.sequences.new_movie('check',str(target),3,1)
assert check.frame_duration==720 and check.elements[0].orig_width==1920 and check.elements[0].orig_height==1080
sys.path.insert(0,str(Path(__file__).resolve().parent))
from trim import align
align(target)
print('Encoded and verified',target.stat().st_size,check.frame_duration)

