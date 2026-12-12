import subprocess, os
FF='/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg'; FP='/opt/homebrew/opt/ffmpeg-full/bin/ffprobe'
# (clip, start) from vo2 word timings; last entry = end
P=[('s01',0),('s02',3.1),('s03',4.45),('s04',5.95),('s05',8.15),('s06',10.9),('s07',13.5),('s08',15.05),
   ('s09',17.4),('s10',18.9),('s11',24.1),('s13',26.9),('s14',27.9),('s15',32.3),(None,36.8)]
END=P[-1][1]; os.makedirs('build2',exist_ok=True)
def dur(f): return float(subprocess.check_output([FP,'-v','error','-show_entries','format=duration','-of','csv=p=0',f]))
segs=[]
for (c,a),(_,b) in zip(P,P[1:]):
    clip=f'render/out/{c}.mp4'; need=b-a; speed=min(1.5, dur(clip)/need)   # faster action, slow only if clip too short
    parts=[(0,need)] if (need<=3.0 or c=='s15') else [(0,need/2),(need/2,need)]
    for k,(x,y) in enumerate(parts):
        vf=f"setpts=PTS/{speed:.4f},trim={x:.3f}:{y:.3f},setpts=PTS-STARTPTS"
        if k==1: vf+=",scale=1320:2347,crop=1080:1920:(iw-1080)/2:(ih-1920)/2-60"
        if c=='s15': vf+=",zoompan=z='min(1+on*0.0025,1.3)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1080x1920:fps=30"
        vf+=",fps=30,format=yuv420p"
        out=f'build2/seg{len(segs):02d}.mp4'
        subprocess.run([FF,'-y','-v','error','-i',clip,'-vf',vf,'-an','-c:v','libx264','-crf','18','-preset','fast',out],check=True)
        segs.append(out)
open('build2/list.txt','w').write(''.join(f"file '{os.path.basename(s)}'\n" for s in segs))
subprocess.run([FF,'-y','-v','error','-f','concat','-safe','0','-i','build2/list.txt','-c','copy','build2/picture.mp4'],check=True)
subprocess.run([FF,'-y','-v','error','-i','build2/picture.mp4','-i','assets/vo2.wav',
  '-vf',"ass=subs2.ass:fontsdir=/System/Library/Fonts/Supplemental",'-af','apad','-t',str(END),
  '-c:v','libx264','-crf','19','-preset','medium','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000',
  '-movflags','+faststart','build2/voiced.mp4'],check=True)
print(len(segs),'cuts ->',dur('build2/voiced.mp4'),'s')
