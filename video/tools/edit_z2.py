import subprocess, os
FF='/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg'
P=[('z201',0),('z202',3.05),('z203',4.02),('z204',4.68),('z205',6.05),('z206',8.5),('z207',10.6),('z208',12.75),('z209',15.45),('z210',18.4),('z211',19.85),('z212a',22.9),('z212b',25.55),(None,27.1)]
END=29.5; FREEZE=END-27.1; os.makedirs('build_z2',exist_ok=True); segs=[]
for (c,a),(_,b) in zip(P,P[1:]):
    d=b-a; out=f'build_z2/seg{len(segs):02d}.mp4'
    vf=f"trim=duration={d:.3f},setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration={FREEZE if c=='z212b' else 0.5}"
    vf+=(",eq=saturation=0.8:contrast=1.1" if False else "")
    subprocess.run([FF,'-y','-v','error','-i',f'render/out/{c}.mp4','-vf',vf+f",trim=duration={d+(FREEZE if c=='z212b' else 0):.3f},fps=30,format=yuv420p",'-an','-c:v','libx264','-crf','18','-preset','fast',out],check=True); segs.append(out)
open('build_z2/list.txt','w').write(''.join(f"file '{os.path.basename(s)}'\n" for s in segs))
subprocess.run([FF,'-y','-v','error','-f','concat','-safe','0','-i','build_z2/list.txt','-c','copy','build_z2/picture.mp4'],check=True)
subprocess.run([FF,'-y','-v','error','-i','build_z2/picture.mp4','-i','assets/vo_z2.wav','-vf',"ass=subs_z2.ass:fontsdir=/System/Library/Fonts/Supplemental",'-af','apad','-t',str(END),
  '-c:v','libx264','-crf','19','-preset','medium','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart','build_z2/voiced.mp4'],check=True)
print(len(segs),'cuts')
