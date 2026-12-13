import subprocess, os
FF='/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg'
P=[('z01',0),('z02',3.75),('z03',7.05),('z04',10.2),('z05a',12.95),('z05b',14.1),('z05c',15.15),('z06',16.3),('z07',19.1),('z08',21.4),('z09',23.8),('z10',26.45),('z11',28.2),(None,29.6)]
END=31.5; FREEZE=END-29.6; os.makedirs('build_z1',exist_ok=True); segs=[]
for (c,a),(_,b) in zip(P,P[1:]):
    d=b-a; out=f'build_z1/seg{len(segs):02d}.mp4'
    vf=f"trim=duration={d:.3f},setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration={FREEZE if c=='z11' else 0.5}"
    vf+=(",eq=saturation=0.8:contrast=1.1" if False else "")
    subprocess.run([FF,'-y','-v','error','-i',f'render/out/{c}.mp4','-vf',vf+f",trim=duration={d+(FREEZE if c=='z11' else 0):.3f},fps=30,format=yuv420p",'-an','-c:v','libx264','-crf','18','-preset','fast',out],check=True); segs.append(out)
open('build_z1/list.txt','w').write(''.join(f"file '{os.path.basename(s)}'\n" for s in segs))
subprocess.run([FF,'-y','-v','error','-f','concat','-safe','0','-i','build_z1/list.txt','-c','copy','build_z1/picture.mp4'],check=True)
subprocess.run([FF,'-y','-v','error','-i','build_z1/picture.mp4','-i','assets/vo_z1.wav','-vf',"ass=subs_z1.ass:fontsdir=/System/Library/Fonts/Supplemental",'-af','apad','-t',str(END),
  '-c:v','libx264','-crf','19','-preset','medium','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart','build_z1/voiced.mp4'],check=True)
print(len(segs),'cuts')
