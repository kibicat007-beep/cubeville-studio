# Zombie Ep1: Geno take (z1_tobi.mp3) + Kokoro Zoey line -> assets/vo_z1.wav + words (k: N Tobi, Z zombies, Y Zoey)
import json, subprocess
FF='/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg'
ZA,ZB,CUT=10.3,12.75,21.15; P1,P2=0.3,0.3; ZL=1.884
def zc(r,d): return f"asetrate=44100*{r},aresample=44100,atempo={1/r:.4f},adelay={d}"
fc=[f"[0]aresample=44100,asplit=4[a][b][c][d]",
    f"[a]atrim=0:{ZA},asetpts=PTS-STARTPTS[s0]",
    f"[b]atrim={ZA}:{ZB},asetpts=PTS-STARTPTS,asplit=3[z1][z2][z3]",
    f"[z1]{zc(0.75,0)}[y1]",f"[z2]{zc(0.71,30)}[y2]",f"[z3]{zc(0.79,55)}[y3]",
    f"[y1][y2][y3]amix=inputs=3:normalize=0,aecho=0.8:0.7:70|140:0.35|0.2,volume=0.9,atrim=0:{ZB-ZA+0.05},asetpts=PTS-STARTPTS[s1]",
    f"[c]atrim={ZB}:{CUT},asetpts=PTS-STARTPTS,apad=pad_dur={P1}[s2]",
    f"[1]aresample=44100,volume=1.15,apad=pad_dur={P2}[s3]",
    f"[d]atrim={CUT},asetpts=PTS-STARTPTS[s4]",
    "[s0][s1][s2][s3][s4]concat=n=5:v=0:a=1,aresample=48000[o]"]
subprocess.run([FF,'-y','-v','error','-i','assets/z1_tobi.mp3','-i','assets/z1_zoey.wav','-filter_complex',';'.join(fc),'-map','[o]','-ac','1','-c:a','pcm_s16le','assets/vo_z1.wav'],check=True)
zs=ZA+(ZB-ZA+0.05)  # actual start of s2 offset delta
d1=zs-ZB; t_zoey=CUT+d1+P1; d2=t_zoey+ZL+P2-CUT
W=json.load(open('assets/z1_tobi.words.raw.json')); out=[]
for w in W:
    s,e=w['s'],w['e']; dd=0 if s<ZB-0.2 else (d1 if s<CUT else d2)
    out.append(dict(w=w['w'],s=round(s+dd,2),e=round(e+dd,2),k=w['k']))
Z=[('Tobi...',0,0.44),('my',0.61,0.76),('phone',0.83,1.0),('is',1.0,1.12),('fully',1.19,1.4),('charged.',1.43,1.84)]
out+= [dict(w=a,s=round(t_zoey+s,2),e=round(t_zoey+e,2),k='Y') for a,s,e in Z]
out.sort(key=lambda w:w['s']); json.dump(out,open('assets/vo_z1.words.json','w'),indent=0)
print('zoey at',round(t_zoey,2),'shift',round(d2,2)); print(' '.join(f"{x['w']}@{x['s']}{x['k']}" for x in out))
