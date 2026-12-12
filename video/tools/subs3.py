import json, re
W=json.load(open('assets/vo_p2.words.json'))
RED={'BREATHING','CRAWLING','FAST','NEXT','BEHIND'}; YEL={'RUN!','LOCK','ATTIC','DOOR','JUMP!','ROOFS!','OUTTHINK','THINK','3','END','THIS'}
SPK={'T':r'\c&H0030A0FF&','R':r'\c&H0066FF7A&'}   # toaster orange, radio green
def t(x): return f"0:{int(x//60):02d}:{x%60:05.2f}"
hdr=open('subs.ass').read().split('[Events]')[0]+"[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n"
out=[hdr]
for i,w in enumerate(W):
    txt=re.sub(r'[,.]$','',w['w'].upper().replace('TOBY','TOBI').replace('OUTTHINK','OUT-THINK'))
    end=min(W[i+1]['s'] if i+1<len(W) else w['e']+1.2, w['e']+0.45)
    key=txt.replace('-','').rstrip('!?')
    col=SPK.get(w['k']) or (r'\c&H003C3CFF&' if key in RED else (r'\c&H0000E5FF&' if key in YEL or txt in YEL else ''))
    shake=r'\t(0,60,\frz-4)\t(60,120,\frz3)\t(120,160,\frz0)' if key in RED or txt in ('RUN!','LOCK','JUMP!') else ''
    out.append(f"Dialogue: 0,{t(w['s'])},{t(end)},W,,0,0,0,,{{\\an5\\pos(540,1240)\\fscx135\\fscy135\\t(0,90,\\fscx100\\fscy100){shake}{col}}}{txt}\n")
open('subs3.ass','w').write(''.join(out)); print(len(out)-1)
