import json, re
W=json.load(open('assets/vo_z1.words.json'))
RED={'THIS','WATCH','DON\'T','ZOEY'}; YEL={'THIRTY','SECONDS','VIRAL','EVERYONE','END','DAD','ONE','PERCENT','SUPERMARKET','CHARGED','ITSELF','FIVE','FOUR','DRIVER','BARBER'}
SPK={'Z':r'\c&H0030FF30&','Y':r'\c&H00C8FFB4&'}
def t(x): return f"0:{int(x//60):02d}:{x%60:05.2f}"
hdr=open('subs.ass').read().split('[Events]')[0]+"[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n"
out=[hdr]
for i,w in enumerate(W):
    txt=re.sub(r'[,.]+$','',w['w'].upper()); key=re.sub(r'[^A-Z\']','',txt)
    end=min(W[i+1]['s'] if i+1<len(W) else w['e']+1.0, w['e']+0.45)
    red=key in RED and not (key=='THIS' and w['s']<3)
    col=SPK.get(w['k']) or (r'\c&H003C3CFF&' if red else (r'\c&H0000E5FF&' if key in YEL else ''))
    shake=r'\t(0,60,\frz-4)\t(60,120,\frz3)\t(120,160,\frz0)' if red else ''
    out.append(f"Dialogue: 0,{t(w['s'])},{t(end)},W,,0,0,0,,{{\\an5\\pos(540,{1520 if 16.3<=w['s']<19.1 else 1240})\\fscx135\\fscy135\\t(0,90,\\fscx100\\fscy100){shake}{col}}}{txt}\n")
out.append(f"Dialogue: 0,{t(29.65)},{t(31.5)},W,,0,0,0,,{{\\an5\\pos(540,1500)\\fs120\\fscx160\\fscy160\\t(0,150,\\fscx100\\fscy100)\\c&H0000E5FF&}}TO BE\\NCONTINUED\n")
open('subs_z1.ass','w').write(''.join(out)); print(len(out)-1)
