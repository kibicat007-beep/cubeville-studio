import json, re
W = json.load(open('assets/vo2.words.json'))
RED = {'NOT','COLD','BEHIND','YOU','GRANDMA?','LOOK','VANISHING'}
HL = {'TEN!','NOTHING','NOTHING!','TOASTERS?','WHISPERED','KITCHEN','INCHES','ONE','SUPERPOWER','SPEED','MINDS','EVER','FLY','LOW','INVISIBLE','BIRTHDAY','WAITED','TOASTERS','LAUGHED','WHISPERED','TOBI','ALL','COOKIES','EVERYTHING','2?','TOASTER!'}
def t(x): h=int(x//3600); m=int(x%3600//60); s=x%60; return f"{h}:{m:02d}:{s:05.2f}"
hdr = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: W,Arial Black,118,&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,1,0,0,0,100,100,2,0,1,9,4,5,40,40,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
out=[hdr]
for i,w in enumerate(W):
    txt = w['w'].upper().replace('TOBY','TOBI').replace('SUPER','SUPER')
    txt = re.sub(r'[,.]$','',txt)
    if txt=='SUPER' and i+1<len(W) and W[i+1]['w'].lower().startswith('power'): continue
    if txt.startswith('POWER') and i>0 and W[i-1]['w'].lower()=='super': txt='SUPERPOWER'; w=dict(w,s=W[i-1]['s'])
    end = W[i+1]['s'] if i+1<len(W) else w['e']+0.8
    end = min(end, w['e']+0.45)
    col = r'\c&H003C3CFF&' if (txt in RED or (txt=='GRANDMA' and w['s']>30)) else (r'\c&H0000E5FF&' if txt.rstrip('?!') in HL or txt in HL else '')
    pop = r'{\an5\pos(540,1240)\fscx135\fscy135\t(0,90,\fscx100\fscy100)'+col+'}'
    out.append(f"Dialogue: 0,{t(w['s'])},{t(end)},W,,0,0,0,,{pop}{txt}\n")
open('subs2.ass','w').write(''.join(out)); print(len(out)-1,'events')
