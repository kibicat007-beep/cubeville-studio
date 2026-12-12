import sys, json
from faster_whisper import WhisperModel
m = WhisperModel("small.en", device="cpu", compute_type="int8")
for f in sys.argv[1:]:
    import subprocess, numpy as np; a=np.frombuffer(subprocess.run(["/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg","-v","error","-i",f,"-ac","1","-ar","16000","-f","f32le","-"],capture_output=True).stdout,dtype=np.float32)
    segs, _ = m.transcribe(a, word_timestamps=True, language="en")
    words = [dict(w=w.word.strip(), s=round(w.start,2), e=round(w.end,2)) for s in segs for w in s.words]
    json.dump(words, open(f.rsplit('.',1)[0]+'.words.json','w'), indent=0)
    print(f, len(words)); print(' '.join(w['w'] for w in words))
