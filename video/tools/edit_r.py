# Assemble the 13 s finale remake (34.5–47.5 of Part 3) from r01..r04, reusing Part 3's finished mix.
import subprocess, re, os
FF = '/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg'
T0, T1 = 34.5, 47.5
os.makedirs('build_r', exist_ok=True)
shots = [('r01', 1.6), ('r02', 3.0), ('r03', 4.4), ('r04', 4.0)]
for n, d in shots:
    subprocess.run([FF, '-y', '-v', 'error', '-i', f'render/out/{n}.mp4', '-vf', f'tpad=stop_mode=clone:stop_duration=1,trim=duration={d},fps=30,format=yuv420p',
                    '-an', '-c:v', 'libx264', '-crf', '17', '-preset', 'fast', f'build_r/{n}.mp4'], check=True)
open('build_r/list.txt', 'w').write(''.join(f"file '{n}.mp4'\n" for n, _ in shots))
subprocess.run([FF, '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', 'build_r/list.txt', '-c', 'copy', 'build_r/picture.mp4'], check=True)
# subtitles: shift into the window, lift words to the lower third, THE END to the top
def ts(s): h, m, x = s.split(':'); return int(h) * 3600 + int(m) * 60 + float(x)
def fmt(v): v = max(0, v); return f"{int(v // 3600)}:{int(v % 3600 // 60):02d}:{v % 60:05.2f}"
src = open('subs4.ass').read().split('\n'); out = []
for L in src:
    if not L.startswith('Dialogue:'): out.append(L); continue
    p = L.split(',', 9); a, b = ts(p[1]), ts(p[2])
    if b <= T0 + 0.05 or a >= T1: continue
    p[1], p[2] = fmt(a - T0), fmt(min(b, T1) - T0)
    p[9] = p[9].replace('\\pos(540,1240)', '\\pos(540,1580)').replace('\\pos(540,960)', '\\pos(540,330)')
    out.append(','.join(p))
open('build_r/subs_r.ass', 'w').write('\n'.join(out))
subprocess.run([FF, '-y', '-v', 'error', '-i', 'build_r/picture.mp4', '-ss', str(T0), '-t', str(T1 - T0), '-i', 'Cubeville_Part3_Lights_On.mp4',
    '-map', '0:v', '-map', '1:a', '-vf', 'ass=build_r/subs_r.ass:fontsdir=/System/Library/Fonts/Supplemental',
    '-af', 'afade=t=in:d=0.12,afade=t=out:st=12.6:d=0.4', '-t', str(T1 - T0),
    '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart',
    'Cubeville_Finale_Remake_LipSync.mp4'], check=True)
print('ok')
