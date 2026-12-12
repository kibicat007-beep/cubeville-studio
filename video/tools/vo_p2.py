# split one TTS take into narrator / toaster / radio, add dramatic pauses, remap word timings
import json, subprocess
FF='/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg'
P=1.189  # +3 semitones
FX={'N':'anull',
    'T':f'asetrate=44100*{P},aresample=44100,atempo={1/P:.4f},flanger=delay=2:depth=2:speed=0.6:width=60,volume=1.1',
    'R':'highpass=f=450,lowpass=f=2800,acrusher=bits=7:mix=0.35,vibrato=f=6:d=0.15,volume=1.6'}
S=[(0,6.86,'N',0),(6.86,8.68,'T',0),(8.68,11.55,'N',0.6),(11.55,14.0,'N',0.7),(14.0,19.1,'R',1.5),
   (19.1,21.03,'T',0),(21.03,27.2,'N',0.3),(27.2,30.2,'N',0.7),(30.2,32.4,'N',1.6)]
fc=[];lab=[];t=0;maps=[]
for i,(a,b,k,pad) in enumerate(S):
    fc.append(f"[0]atrim={a}:{b},asetpts=PTS-STARTPTS,{FX[k]},apad=pad_dur={pad}[s{i}]"); lab.append(f"[s{i}]")
    maps.append((a,b,t,k)); t+=b-a+pad
fc.append(''.join(lab)+f"concat=n={len(S)}:v=0:a=1,aresample=48000[o]")
subprocess.run([FF,'-y','-v','error','-i','assets/p2.mp3','-filter_complex',';'.join(fc),'-map','[o]','-c:a','pcm_s16le','assets/vo_p2.wav'],check=True)
W=json.load(open('assets/p2.words.json')); out=[]
for w in W:
    i=[j for j,x in enumerate(maps) if x[0]<=w['s']<x[1]][0]
    if w['s']>maps[i][1]-0.25 and i+1<len(maps): i+=1; w=dict(w,s=maps[i][0]+0.2)
    m=maps[i]
    out.append(dict(w=w['w'],s=round(w['s']-m[0]+m[2],2),e=round(max(min(w['e'],m[1]),w['s']+0.15)-m[0]+m[2],2),k=m[3]))
json.dump(out,open('assets/vo_p2.words.json','w'))
print('total',round(t,2)); print(' '.join(f"{x['w']}@{x['s']}" for x in out))
