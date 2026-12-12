# Part 3: one Geno take + Grandma take -> speakers N/T/R/M/G with fx, pauses, tempo; remap words
import json, subprocess
FF='/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg'
P=1.189; D=0.75
FX={'N':'anull','G':'volume=1.05',
    'T':f'asetrate=44100*{P},aresample=44100,atempo={1/P:.4f},flanger=delay=2:depth=2:speed=0.6:width=60,volume=1.1',
    'R':'highpass=f=450,lowpass=f=2800,acrusher=bits=7:mix=0.35,vibrato=f=6:d=0.15,volume=1.6',
    'M':f'asetrate=44100*{D},aresample=44100,atempo={1/D:.4f},aecho=0.8:0.7:70|140:0.35|0.2,volume=1.5'}
# (src, a, b, speaker, pad_after, tempo)
S=[(0,0,4.95,'N',0.1,1.1),(0,5.4,7.7,'M',0.2,1),(0,7.9,10.5,'N',0.1,1.1),(0,10.6,13.7,'T',0.15,1.05),
   (0,13.9,15.9,'N',0.15,1),(0,16.1,20.5,'N',0.1,1.05),(0,21.1,22.95,'R',0.1,1),(0,22.95,24.3,'N',0.3,1.05),
   (0,24.3,25.4,'N',0.4,1),(0,25.4,28.1,'N',0.3,1.05),(0,28.1,29.25,'N',0.5,1),(0,29.25,30.6,'N',0.3,1),
   (1,0,4.1,'G',0.2,1.05),(0,30.6,31.7,'T',0.3,1),(0,31.7,34.7,'N',0.2,1.05),(0,34.7,38.64,'N',0.4,1.03),
   (1,4.5,7.52,'G',1.4,1)]
fc=[];lab=[];t=0;maps=[]
for i,(src,a,b,k,pad,tp) in enumerate(S):
    tf='' if tp==1 else f',atempo={tp}'
    fc.append(f"[{src}]aresample=44100,atrim={a}:{b},asetpts=PTS-STARTPTS{tf},{FX[k]},apad=pad_dur={pad}[s{i}]"); lab.append(f"[s{i}]")
    maps.append((src,a,b,t,k,tp)); t+=(b-a)/tp+pad
fc.append(''.join(lab)+f"concat=n={len(S)}:v=0:a=1,aresample=48000[o]")
subprocess.run([FF,'-y','-v','error','-i','assets/p3.mp3','-i','assets/p3_gma.mp3','-filter_complex',';'.join(fc),'-map','[o]','-c:a','pcm_s16le','assets/vo_p3.wav'],check=True)
W=[json.load(open('assets/p3.words.json')),json.load(open('assets/p3_gma.words.json'))]
out=[]
for src,a,b,t0,k,tp in maps:
    for w in W[src]:
        if a<=w['s']+0.05<b:
            s=max(w['s'],a); e=max(min(w['e'],b),s+0.15)
            out.append(dict(w=w['w'],s=round((s-a)/tp+t0,2),e=round((e-a)/tp+t0,2),k=k))
json.dump(out,open('assets/vo_p3.words.json','w'))
print('total',round(t,2)); print(' '.join(f"{x['w']}@{x['s']}{x['k']}" for x in out))
