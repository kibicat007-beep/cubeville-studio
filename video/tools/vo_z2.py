# Zombie Ep2: Geno take (z2_tobi.mp3) + 2 Kokoro Zoey lines -> assets/vo_z2.wav + words (k: N Tobi, Z zombies, Y Zoey)
# run with tts/.venv/bin/python (numpy). Zoey wavs: build_z2/z2_zoeyA.wav, z2_zoeyB.wav (Kokoro af_heart, +2 st).
import json, subprocess
import numpy as np
FF = '/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg'; SR = 48000
def load(f, af=None):
    cmd = [FF, '-v', 'error', '-i', f] + (['-af', af] if af else []) + ['-ac', '1', '-ar', str(SR), '-f', 'f32le', '-']
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32)
TOBI = load('assets/z2_tobi.mp3')
ZA, ZB = 9.84, 12.40
def zc(r, d): return f"asetrate=44100*{r},aresample=44100,atempo={1/r:.4f},adelay={d}"
fc = (f"aresample=44100,atrim={ZA}:{ZB + 0.05},asetpts=PTS-STARTPTS,asplit=3[a][b][c];[a]{zc(0.75,0)}[y1];[b]{zc(0.71,30)}[y2];[c]{zc(0.79,55)}[y3];"
      f"[y1][y2][y3]amix=inputs=3:normalize=0,aecho=0.8:0.7:70|140:0.35|0.2,volume=0.9,atrim=0:{ZB - ZA + 0.05}")
CHORUS = load('assets/z2_tobi.mp3', fc)
ZOEY = {k: load(f'build_z2/z2_zoey{k}.wav', 'volume=1.15') for k in 'AB'}
sl = lambda a, b: TOBI[int(a * SR):int(b * SR) if b else None]
gap = lambda d: np.zeros(int(d * SR), np.float32)
# (piece, source-start for Tobi words or None)
plan = [(sl(0, 5.64), 0), (gap(0.5), None), ('A', None), (gap(0.35), None), (sl(5.64, ZA), 5.64), (CHORUS, ZA),
        (gap(0.3), None), ('B', None), (gap(0.9), None), (sl(ZB, 15.58), ZB), (gap(0.6), None), (sl(15.58, None), 15.58)]
ZW = {'A': [('Why', 0, .17), ('do', .17, .3), ('I', .3, .42), ('want', .42, .66), ('to...', .66, .97), ('like', 1.23, 1.5), ('something?', 1.5, 2.0)],
      'B': [('Step', 0, .3), ('aside.', .3, .68), ("I'm", 1.01, 1.2), ('the', 1.2, 1.3), ('bowling', 1.3, 1.62), ('champ', 1.62, 1.92), ('of', 1.92, 2.05), ('our', 2.05, 2.22), ('block.', 2.22, 2.53)]}
W = json.load(open('assets/z2_tobi.words.raw.json')); out = []; buf = []; t = 0.0; marks = {}
for p, src in plan:
    if isinstance(p, str):
        marks[p] = round(t, 2); out += [dict(w=a, s=round(t + s, 2), e=round(t + e, 2), k='Y') for a, s, e in ZW[p]]; p = ZOEY[p]
    elif src is not None:
        d = len(p) / SR
        for w in W:
            if src <= w['s'] < src + d - 0.01: out.append(dict(w=w['w'], s=round(w['s'] - src + t, 2), e=round(w['e'] - src + t, 2), k=w['k']))
    buf.append(p); t += len(p) / SR
x = np.concatenate(buf)
subprocess.run([FF, '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'pcm_s16le', 'assets/vo_z2.wav'], input=x.tobytes(), check=True)
out.sort(key=lambda w: w['s']); json.dump(out, open('assets/vo_z2.words.json', 'w'), indent=0)
print('total', round(t, 2), 'zoey', marks); print(' '.join(f"{w['w']}@{w['s']}{w['k']}" for w in out))
