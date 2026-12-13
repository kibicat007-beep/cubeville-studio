# Ep3 edit: voice-locked cuts y301a..y312; punchy freeze + THE END?
import subprocess, os
FF='/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg'; B='build_z3e'
P=[('y301a',0),('y301b',1.15),('y301c',2.28),('y302',3.35),('y303',4.9),('y304',7.4),('y305',9.75),('y306',12.45),('y307',15.7),('y308',16.75),('y309',18.25),('y310',21.05),('y311',22.85),('y312',26.85),(None,29.5)]
END=31.9; FREEZE=END-29.5; os.makedirs(B,exist_ok=True); segs=[]
for (c,a),(_,b) in zip(P,P[1:]):
    d=b-a; out=f'{B}/seg{len(segs):02d}.mp4'
    vf=f"trim=duration={d:.3f},setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration=0.5,trim=duration={d:.3f},fps=30,format=yuv420p"
    subprocess.run([FF,'-y','-v','error','-i',f'render/out/{c}.mp4','-vf',vf,'-an','-c:v','libx264','-crf','18','-preset','fast',out],check=True); segs.append(out)
# freeze: last frame -> white flash, zoom punch with settle, comic grade, vignette, tiny shake
subprocess.run([FF,'-y','-v','error','-sseof','-0.05','-i',f'{B}/seg13.mp4','-frames:v','1','-update','1',f'{B}/last.png'],check=True)
n=int(FREEZE*30)
zp=("zoompan=z='if(lt(on,4),1.16-0.03*on,1.04+0.02*exp(-(on-4)/5))':"
    "x='iw/2-(iw/zoom/2)+if(lt(on,8),(8-on)*3*sin(on*2.1),0)':y='ih/2-(ih/zoom/2)+if(lt(on,8),(8-on)*3*cos(on*2.7),0)':d=%d:s=1080x1920:fps=30"%n)
subprocess.run([FF,'-y','-v','error','-loop','1','-i',f'{B}/last.png','-vf',
  f"scale=2160:3840,{zp},eq=saturation=1.35:contrast=1.15,vignette=PI/3.6,fade=in:st=0:d=0.13:color=white,format=yuv420p",
  '-frames:v',str(n),'-c:v','libx264','-crf','18','-preset','fast',f'{B}/seg14.mp4'],check=True); segs.append(f'{B}/seg14.mp4')
open(f'{B}/list.txt','w').write(''.join(f"file '{os.path.basename(s)}'\n" for s in segs))
subprocess.run([FF,'-y','-v','error','-f','concat','-safe','0','-i',f'{B}/list.txt','-c','copy',f'{B}/picture.mp4'],check=True)
subprocess.run([FF,'-y','-v','error','-i',f'{B}/picture.mp4','-i','assets/vo_z3.wav','-vf',"ass=subs_z3.ass:fontsdir=/System/Library/Fonts/Supplemental",'-af','apad','-t',str(END),
  '-c:v','libx264','-crf','19','-preset','medium','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart',f'{B}/voiced.mp4'],check=True)
print(len(segs),'segments')
