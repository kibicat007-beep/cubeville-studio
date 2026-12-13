# Zombie Ep3: Geno take (z3_tobi.mp3) + Kokoro Zoey (A "Oops.", B "Ding-ding-ding!") + Kokoro Dad (C am_michael)
# -> assets/vo_z3.wav + assets/vo_z3.words.json (k: N Tobi, Z zombies, Y Zoey, D Dad). Run with tts/.venv/bin/python.
import json, subprocess
import numpy as np
FF = '/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg'; SR = 48000
def load(f, af=None):
    cmd = [FF, '-v', 'error', '-i', f] + (['-af', af] if af else []) + ['-ac', '1', '-ar', str(SR), '-f', 'f32le', '-']
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32)
SRC = 'assets/z3_tobi.mp3'
TOBI = load(SRC)
ZA, ZB = 6.6, 8.95  # zombie chorus span in the Geno take
def zc(r, d): return f"asetrate=44100*{r},aresample=44100,atempo={1/r:.4f},adelay={d}"
fc = (f"aresample=44100,atrim={ZA}:{ZB},asetpts=PTS-STARTPTS,asplit=3[a][b][c];[a]{zc(0.75,0)}[y1];[b]{zc(0.71,30)}[y2];[c]{zc(0.79,55)}[y3];"
      f"[y1][y2][y3]amix=inputs=3:normalize=0,aecho=0.8:0.7:70|140:0.35|0.2,volume=0.9,atrim=0:{ZB - ZA}")
CHORUS = load(SRC, fc)
ZP = 'asetrate=24000*1.1225,aresample=24000,atempo=0.8909'  # Zoey +2 semitones
LINES = {'A': load('build_z3/zA_000.wav', f'atrim=0.35:0.95,{ZP},volume=1.2'),
         'B': load('build_z3/zB_000.wav', f'atrim=0.35:1.2,{ZP},volume=1.35'),
         'C': load('build_z3/dC_000.wav', 'atrim=0.35:2.75,atempo=0.93,volume=1.1')}
sl = lambda a, b: TOBI[int(a * SR):int(b * SR) if b else None]
gap = lambda d: np.zeros(int(d * SR), np.float32)
plan = [(sl(0, ZA), 0), (gap(0.1), None), ('A', None), (gap(0.1), None), (CHORUS, ZA),
        (sl(ZB, 14.93), ZB), (gap(0.08), None), ('B', None), (gap(0.2), None), (sl(14.93, 16.13), 14.93),
        (gap(0.3), None), ('C', None), (gap(0.3), None), (sl(16.13, None), 16.13)]
LW = {'A': ('Y', [('Oops.', .05, .45)]), 'B': ('Y', [('DING-G-G!', .04, .74)]),
      'C': ('D', [('Why', .06, .22), ('am', .22, .38), ('I', .38, .5), ('holding', .5, .98), ('a', 1.3, 1.38), ('selfie', 1.38, 1.8), ('stick?', 1.8, 2.3)])}
W = json.load(open('assets/z3_tobi.words.raw.json')); out = []; buf = []; t = 0.0; marks = {}
for p, src in plan:
    if isinstance(p, str):
        k, ws = LW[p]; marks[p] = round(t, 2); out += [dict(w=a, s=round(t + s, 2), e=round(t + e, 2), k=k) for a, s, e in ws]; p = LINES[p]
    elif src is not None:
        d = len(p) / SR
        for w in W:
            if src <= w['s'] < src + d - 0.01: out.append(dict(w=w['w'], s=round(w['s'] - src + t, 2), e=round(w['e'] - src + t, 2), k=w['k']))
    buf.append(p); t += len(p) / SR
x = np.concatenate(buf)
subprocess.run([FF, '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'pcm_s16le', 'assets/vo_z3.wav'], input=x.tobytes(), check=True)
out.sort(key=lambda w: w['s']); json.dump(out, open('assets/vo_z3.words.json', 'w'), indent=0)
print('total', round(t, 2), 'marks', marks); print(' '.join(f"{w['w']}@{w['s']}{w['k']}" for w in out))
