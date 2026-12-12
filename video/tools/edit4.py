import subprocess, os
FF='/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg'; FP='/opt/homebrew/opt/ffmpeg-full/bin/ffprobe'
# (clip, start, max speed, clip offset s, split?)
P=[('q01',0,1.0,0,1),('q02',4.7,1.0,0,0),('q03',7.15,1.0,0,0),('q04',9.65,1.0,0,0),('q05',12.8,1.0,0,0),('q06',14.9,1.2,0,0),
   ('q07a',16.45,1.2,0,0),('q07b',17.15,1.2,0,0),('q07c',17.7,1.0,0,0),('q08',19.2,1.0,0,0),('q09',21.1,1.2,0,0),('q10',22.65,1.0,0,0),
   ('q11',24.2,1.0,0,0),('q12',27.2,1.0,0,0),('q13',28.6,1.0,0,0),('q14',30.2,1.0,0,1),('q15',34.5,1.2,0,0),('q16',36.0,1.0,0,0),
   ('q17',39.1,1.0,0,1),('q18',43.5,1.0,0,1),(None,47.5)]
END=P[-1][1]; os.makedirs('build4',exist_ok=True)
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
        out=f'build4/seg{len(segs):02d}.mp4'
        subprocess.run([FF,'-y','-v','error','-i',clip,'-vf',vf,'-an','-c:v','libx264','-crf','18','-preset','fast',out],check=True)
        segs.append(out)
open('build4/list.txt','w').write(''.join(f"file '{os.path.basename(s)}'\n" for s in segs))
subprocess.run([FF,'-y','-v','error','-f','concat','-safe','0','-i','build4/list.txt','-c','copy','build4/picture.mp4'],check=True)
subprocess.run([FF,'-y','-v','error','-i','build4/picture.mp4','-i','assets/vo_p3.wav',
  '-vf',"ass=subs4.ass:fontsdir=/System/Library/Fonts/Supplemental",'-af','apad','-t',str(END),
  '-c:v','libx264','-crf','19','-preset','medium','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000',
  '-movflags','+faststart','build4/voiced.mp4'],check=True)
print(len(segs),'cuts ->',dur('build4/voiced.mp4'),'s')
