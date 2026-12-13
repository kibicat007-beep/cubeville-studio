import json, re
W=json.load(open('assets/vo_z2.words.json'))
RED={'FROZE','STRIKE','MIDNIGHT'}; YEL={'THREE','SECONDS','JUMPED','GRABBED','FREEZER','DING','NOTIFICATION','SOUNDS','BOWLING','CHAMP','VIDEO','WHOLE','TOWN','TEN','MINUTES'}
SPK={'Z':r'\c&H0030FF30&','Y':r'\c&H00C8FFB4&'}
def t(x): return f"0:{int(x//60):02d}:{x%60:05.2f}"
hdr=open('subs.ass').read().split('[Events]')[0]+"[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n"
out=[hdr]
for i,w in enumerate(W):
    txt=re.sub(r'[,.]+$','',w['w'].upper()); key=re.sub(r'[^A-Z\']','',txt)
    end=min(W[i+1]['s'] if i+1<len(W) else w['e']+1.0, w['e']+0.45)
    red=key in RED
    col=SPK.get(w['k']) or (r'\c&H003C3CFF&' if red else (r'\c&H0000E5FF&' if key in YEL else ''))
    shake=r'\t(0,60,\frz-4)\t(60,120,\frz3)\t(120,160,\frz0)' if red else ''
    y=1500 if 25.55<=w['s'] else 1240
    out.append(f"Dialogue: 0,{t(w['s'])},{t(end)},W,,0,0,0,,{{\\an5\\pos(540,{y})\\fscx135\\fscy135\\t(0,90,\\fscx100\\fscy100){shake}{col}}}{txt}\n")
out.append(f"Dialogue: 0,{t(27.1)},{t(29.5)},W,,0,0,0,,{{\\an5\\pos(540,1500)\\fs120\\fscx160\\fscy160\\t(0,150,\\fscx100\\fscy100)\\c&H0000E5FF&}}TO BE\\NCONTINUED\n")
open('subs_z2.ass','w').write(''.join(out)); print(len(out)-1)
