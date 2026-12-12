# Lip-sync track from an existing voice wav + word timings (no new TTS).
# usage: python lips.py vo.wav vo.words.json t0 t1 out.json
# Per 30fps frame: k=speaker, o=open 0..1, r=round 0..1, w=wide 0..1
import sys, json, subprocess, re
import numpy as np
wav, wj, t0, t1, out = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), sys.argv[5]
FF = '/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg'; SR = 16000; FPS = 30
pcm = subprocess.run([FF, '-v', 'error', '-i', wav, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True, check=True).stdout
x = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768
words = json.load(open(wj))
N = int(round((t1 - t0) * FPS))
VIS = {}  # letter -> (open factor, round, wide)
for c in 'ae': VIS[c] = (1.0, 0.0, 0.8)
for c in 'iy': VIS[c] = (0.6, 0.0, 1.0)
for c in 'ouw': VIS[c] = (0.75, 1.0, 0.0)
for c in 'mbp': VIS[c] = (0.05, 0.2, 0.3)
for c in 'fv': VIS[c] = (0.2, 0.0, 0.6)
for c in 'lntdszrkgchjqx': VIS[c] = (0.45, 0.1, 0.5)
amp = np.zeros(N)
for i in range(N):
    t = t0 + i / FPS; a, b = int((t - 0.02) * SR), int((t + 0.035) * SR)
    seg = x[max(0, a):max(0, b)]; amp[i] = np.sqrt(np.mean(seg ** 2)) if len(seg) else 0
frames = []
spk_amp = {}
for i in range(N):
    t = t0 + i / FPS
    w = next((w for w in words if w['s'] - 0.03 <= t < w['e'] + 0.05), None)
    frames.append([w, amp[i]])
    if w: spk_amp.setdefault(w['k'], []).append(amp[i])
ref = {k: np.percentile(v, 92) + 1e-6 for k, v in spk_amp.items()}
res = []; o_s = r_s = w_s = 0.0; last = ''
for w, a in frames:
    if w:
        letters = re.sub('[^a-z]', '', w['w'].lower()) or 'a'
        p = min(0.999, max(0.0, (t0 + len(res) / FPS - w['s']) / max(0.05, w['e'] - w['s'])))
        fo, fr, fw = VIS.get(letters[int(p * len(letters))], (0.5, 0.1, 0.5))
        lvl = min(1.0, (a / ref[w['k']]) ** 0.7)
        o, r, ww, last = lvl * fo, fr, fw, w['k']
    else:
        o, r, ww = 0.0, 0.0, 0.5
    # attack fast, release a bit slower: reads as speech, not flapping
    o_s += (o - o_s) * (0.75 if o > o_s else 0.45); r_s += (r - r_s) * 0.5; w_s += (ww - w_s) * 0.5
    res.append({'k': w['k'] if w else '', 'o': round(o_s, 3), 'r': round(r_s, 3), 'w': round(w_s, 3), 'a': round(float(min(1, a / max(ref.values()))), 3)})
json.dump({'t0': t0, 'fps': FPS, 'f': res}, open(out, 'w'))
print(N, 'frames', {k: sum(1 for f in res if f['k'] == k) for k in ref})
