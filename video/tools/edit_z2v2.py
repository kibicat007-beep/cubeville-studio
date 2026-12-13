# Ep2 v2 edit: same cut points as v1 (voice-locked); shots y201..y212b; punchy freeze ending.
import subprocess, os
FF='/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg'; B='build_z2v2'
P=[('y201',0),('y202',3.05),('y203',4.02),('y204',4.68),('y205',6.05),('y206',8.5),('y207',10.6),('y208',12.75),('y209',15.45),('y210',18.4),('y211',19.85),('y212a',22.9),('y212b',25.55),(None,27.1)]
END=29.5; FREEZE=END-27.1; os.makedirs(B,exist_ok=True); segs=[]
for (c,a),(_,b) in zip(P,P[1:]):
    d=b-a; out=f'{B}/seg{len(segs):02d}.mp4'
    vf=f"trim=duration={d:.3f},setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration=0.5,trim=duration={d:.3f},fps=30,format=yuv420p"
    subprocess.run([FF,'-y','-v','error','-i',f'render/out/{c}.mp4','-vf',vf,'-an','-c:v','libx264','-crf','18','-preset','fast',out],check=True); segs.append(out)
# freeze: last frame -> white flash, zoom punch with settle, comic grade, vignette, tiny shake
subprocess.run([FF,'-y','-v','error','-sseof','-0.05','-i',f'{B}/seg12.mp4','-frames:v','1','-update','1',f'{B}/last.png'],check=True)
n=int(FREEZE*30)
zp=("zoompan=z='if(lt(on,4),1.16-0.03*on,1.04+0.02*exp(-(on-4)/5))':"
    "x='iw/2-(iw/zoom/2)+if(lt(on,8),(8-on)*3*sin(on*2.1),0)':y='ih/2-(ih/zoom/2)+if(lt(on,8),(8-on)*3*cos(on*2.7),0)':d=%d:s=1080x1920:fps=30"%n)
subprocess.run([FF,'-y','-v','error','-loop','1','-i',f'{B}/last.png','-vf',
  f"scale=2160:3840,{zp},eq=saturation=1.35:contrast=1.15,vignette=PI/3.6,fade=in:st=0:d=0.13:color=white,format=yuv420p",
  '-frames:v',str(n),'-c:v','libx264','-crf','18','-preset','fast',f'{B}/seg13.mp4'],check=True); segs.append(f'{B}/seg13.mp4')
open(f'{B}/list.txt','w').write(''.join(f"file '{os.path.basename(s)}'\n" for s in segs))
subprocess.run([FF,'-y','-v','error','-f','concat','-safe','0','-i',f'{B}/list.txt','-c','copy',f'{B}/picture.mp4'],check=True)
subprocess.run([FF,'-y','-v','error','-i',f'{B}/picture.mp4','-i','assets/vo_z2.wav','-vf',"ass=subs_z2v2.ass:fontsdir=/System/Library/Fonts/Supplemental",'-af','apad','-t',str(END),
  '-c:v','libx264','-crf','19','-preset','medium','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart',f'{B}/voiced.mp4'],check=True)
print(len(segs),'segments')
