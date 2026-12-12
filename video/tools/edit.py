# cut 12 rendered clips to the voice timing, add punch-in cuts, burn subtitles, mix voice
import subprocess, json, os
FF='/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg'; FP='/opt/homebrew/opt/ffmpeg-full/bin/ffprobe'
B=[0.0,4.3,8.5,12.6,18.7,24.1,27.9,31.1,34.8,36.3,42.7,45.4,49.0]  # scene starts (from voB word timings)
os.makedirs('build',exist_ok=True)
def dur(f): return float(subprocess.check_output([FP,'-v','error','-show_entries','format=duration','-of','csv=p=0',f]))
segs=[]
for i in range(12):
    clip=f'render/out/s{i+1:02d}.mp4'; need=B[i+1]-B[i]; cd=dur(clip)
    speed=min(1.0, cd/need)            # stretch (slow down) only if clip is too short
    parts=[(0,need)] if need<=3.3 else [(0,need/2),(need/2,need)]
    for k,(a,b) in enumerate(parts):
        punch = k==1
        vf=f"setpts=PTS/{speed:.4f}" if speed<1 else "setpts=PTS"
        vf+=f",trim={a:.3f}:{b:.3f},setpts=PTS-STARTPTS"
        if punch: vf+=",scale=1320:2347,crop=1080:1920:(iw-1080)/2:(ih-1920)/2-60"
        vf+=",fps=30,format=yuv420p"
        out=f'build/seg{len(segs):02d}.mp4'
        subprocess.run([FF,'-y','-v','error','-i',clip,'-vf',vf,'-an','-c:v','libx264','-crf','18','-preset','fast',out],check=True)
        segs.append(out)
open('build/list.txt','w').write(''.join(f"file '{os.path.basename(s)}'\n" for s in segs))
subprocess.run([FF,'-y','-v','error','-f','concat','-safe','0','-i','build/list.txt','-c','copy','build/picture.mp4'],check=True)
subprocess.run([FF,'-y','-v','error','-i','build/picture.mp4','-i','assets/voB.mp3',
  '-vf',"ass=subs.ass:fontsdir=/System/Library/Fonts/Supplemental",
  '-af','apad','-t','49','-c:v','libx264','-crf','19','-preset','medium','-pix_fmt','yuv420p',
  '-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart','build/voiced.mp4'],check=True)
print(len(segs),'cuts ->', dur('build/voiced.mp4'),'s')
