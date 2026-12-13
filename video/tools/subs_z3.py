# Ep3 subtitles: per-word pop (as Ep2 v2), big shaking key words, speaker colours (Z zombies, Y Zoey, D Dad); "THE END?" on the freeze.
import json, re
W=json.load(open('assets/vo_z3.words.json')); END_T=29.5; FIN=31.9
BIG={'DINGGG','PULLED','YOU'}; RED={'PULLED','IT','BROKE'}
YEL={'HUNDRED','STAIRS','ZOMBIES','WATERMELON','ELEVEN','FIFTYNINE','SCREEN','PLUG','TEN','CROWD','CUBEVILLE','CHARGED','NOTIFICATION','END','SELFIE','STICK'}
SPK={'Z':r'\c&H0030FF30&','Y':r'\c&H00C8FFB4&','D':r'\c&H00FFB04A&'}
def t(x): return f"0:{int(x//60):02d}:{x%60:05.2f}"
hdr=open('subs.ass').read().split('[Events]')[0]+"[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n"
out=[hdr]
for i,w in enumerate(W):
    txt=re.sub(r'[,.]+$','',w['w'].upper()); key=re.sub(r'[^A-Z\']','',txt)
    end=min(W[i+1]['s'] if i+1<len(W) else END_T, w['e']+0.45, END_T)
    big=key in BIG
    col=(r'\c&H003C3CFF&' if key in RED else (r'\c&H0000E5FF&' if key in YEL and w['k']=='N' else '')) or SPK.get(w['k'],'')
    if w['k'] in SPK: col=SPK[w['k']]
    s=1.6 if big else 1.0; S=lambda k: int(round(k*s))
    pop=(rf'\fscx{S(30)}\fscy{S(30)}\t(0,70,\fscx{S(128)}\fscy{S(128)})\t(70,140,\fscx{S(92)}\fscy{S(92)})\t(140,200,\fscx{S(100)}\fscy{S(100)})')
    rot=r'\frz-8\t(0,90,\frz5)\t(90,160,\frz-3)\t(160,220,\frz0)' if big else rf'\frz{(-3 if i%2 else 3)}\t(0,140,\frz0)'
    y=1520 if w['s']>=22.85 else 1240
    rise=rf'\move(540,{y+30},540,{y},0,120)'
    out.append(f"Dialogue: 0,{t(w['s'])},{t(end)},W,,0,0,0,,{{\\an5{rise}{pop}{rot}{col}}}{txt}\n")
out.append(f"Dialogue: 0,{t(END_T)},{t(FIN)},W,,0,0,0,,{{\\an5\\pos(540,1500)\\fs120\\fscx260\\fscy260\\frz-10\\t(0,90,\\fscx92\\fscy92\\frz3)\\t(90,170,\\fscx104\\fscy104\\frz-1)\\t(170,240,\\fscx100\\fscy100\\frz0)\\c&H0030FF30&}}THE END?\n")
open('subs_z3.ass','w').write(''.join(out)); print(len(out)-1)
