import subprocess, os
FF='/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg'; FP='/opt/homebrew/opt/ffmpeg-full/bin/ffprobe'
# (clip, start, max speed, clip offset s, split?)
P=[('s15',0,1.0,1.8,0),('p02',2.1,1.0,0,0),('p03',4.4,1.4,0,0),('p04',5.1,1.4,0,0),('p05',6.9,1.3,0,0),
   ('p06',8.65,1.2,0,0),('p07a',10.05,1.3,0,0),('p07b',10.6,1.3,0,0),('p07c',11.05,1.2,0,0),
   ('p08',12.1,1.0,0,0),('p09',15.4,1.0,0,0),('p10',17.9,1.0,0,0),('p11',19.9,1.0,0,0),('p12',22.0,1.2,0,0),
   ('p13a',23.9,1.4,0,0),('p13b',25.6,1.4,0,0),('p14',27.1,1.3,0,1),('p15',30.3,1.1,0,1),('p16',34.1,1.0,0,0),(None,38.2)]
END=P[-1][1]; os.makedirs('build3',exist_ok=True)
def dur(f): return float(subprocess.check_output([FP,'-v','error','-show_entries','format=duration','-of','csv=p=0',f]))
segs=[]
for cur,nxt in zip(P,P[1:]):
    c,a,cap,off,split=cur; b=nxt[1]; clip=f'render/out/{c}.mp4'; need=b-a
    speed=min(cap,(dur(clip)-off)/need)
    parts=[(0,need/2),(need/2,need)] if split else [(0,need)]
    for k,(x,y) in enumerate(parts):
        vf=f"trim=start={off}:duration={dur(clip)-off:.3f},setpts=PTS-STARTPTS,setpts=PTS/{speed:.4f},trim={x:.3f}:{y:.3f},setpts=PTS-STARTPTS"
        if k==1: vf+=",scale=1320:2347,crop=1080:1920:(iw-1080)/2:(ih-1920)/2-60"
        vf+=",tpad=stop_mode=clone:stop_duration=1,trim=duration=%.3f,fps=30,format=yuv420p"%(y-x)
        out=f'build3/seg{len(segs):02d}.mp4'
        subprocess.run([FF,'-y','-v','error','-i',clip,'-vf',vf,'-an','-c:v','libx264','-crf','18','-preset','fast',out],check=True)
        segs.append(out)
open('build3/list.txt','w').write(''.join(f"file '{os.path.basename(s)}'\n" for s in segs))
subprocess.run([FF,'-y','-v','error','-f','concat','-safe','0','-i','build3/list.txt','-c','copy','build3/picture.mp4'],check=True)
subprocess.run([FF,'-y','-v','error','-i','build3/picture.mp4','-i','assets/vo_p2.wav',
  '-vf',"ass=subs3.ass:fontsdir=/System/Library/Fonts/Supplemental",'-af','apad','-t',str(END),
  '-c:v','libx264','-crf','19','-preset','medium','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000',
  '-movflags','+faststart','build3/voiced.mp4'],check=True)
print(len(segs),'cuts ->',dur('build3/voiced.mp4'),'s')
