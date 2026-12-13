# Ep2 v2 subtitles: per-word pop (scale overshoot bounce), big shaking key words.
import json, re
W=json.load(open('assets/vo_z2.words.json'))
BIG={'DING','STRIKE','MIDNIGHT'}; RED={'FROZE','STRIKE','MIDNIGHT'}
YEL={'THREE','SECONDS','JUMPED','GRABBED','FREEZER','DING','NOTIFICATION','SOUNDS','BOWLING','CHAMP','VIDEO','WHOLE','TOWN','TEN','MINUTES'}
SPK={'Z':r'\c&H0030FF30&','Y':r'\c&H00C8FFB4&'}
def t(x): return f"0:{int(x//60):02d}:{x%60:05.2f}"
hdr=open('subs.ass').read().split('[Events]')[0]+"[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n"
out=[hdr]
for i,w in enumerate(W):
    txt=re.sub(r'[,.]+$','',w['w'].upper()); key=re.sub(r'[^A-Z\']','',txt)
    end=min(W[i+1]['s'] if i+1<len(W) else 27.1, w['e']+0.45, 27.1)
    big=key in BIG
    col=SPK.get(w['k']) or (r'\c&H003C3CFF&' if key in RED else (r'\c&H0000E5FF&' if key in YEL else ''))
    s=1.6 if big else 1.0; S=lambda k: int(round(k*s))
    pop=(rf'\fscx{S(30)}\fscy{S(30)}\t(0,70,\fscx{S(128)}\fscy{S(128)})\t(70,140,\fscx{S(92)}\fscy{S(92)})\t(140,200,\fscx{S(100)}\fscy{S(100)})')
    rot=r'\frz-8\t(0,90,\frz5)\t(90,160,\frz-3)\t(160,220,\frz0)' if big else rf'\frz{(-3 if i%2 else 3)}\t(0,140,\frz0)'
    y=1500 if 25.55<=w['s'] else 1240
    rise=rf'\move(540,{y+30},540,{y},0,120)'
    out.append(f"Dialogue: 0,{t(w['s'])},{t(end)},W,,0,0,0,,{{\\an5{rise}{pop}{rot}{col}}}{txt}\n")
out.append(f"Dialogue: 0,{t(27.1)},{t(29.5)},W,,0,0,0,,{{\\an5\\pos(540,1500)\\fs120\\fscx260\\fscy260\\frz-10\\t(0,90,\\fscx92\\fscy92\\frz3)\\t(90,170,\\fscx104\\fscy104\\frz-1)\\t(170,240,\\fscx100\\fscy100\\frz0)\\c&H0000E5FF&}}TO BE\\NCONTINUED\n")
open('subs_z2v2.ass','w').write(''.join(out)); print(len(out)-1)
