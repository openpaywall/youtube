# Word-level timings for every narration line (faster-whisper small.en) → words.json  {id: [[word, t0, t1], ...]} (seconds from line start)
import json, os, sys
from faster_whisper import WhisperModel
TL = json.load(open('/home/user/films/canada/timeline.json'))
m = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=3)
out = {}
for l in TL['lines']:
    p = f"/home/user/films/canada/out/voice/{l['id']}.wav"
    if not os.path.exists(p): print('missing', l['id']); continue
    segs, _ = m.transcribe(p, word_timestamps=True, beam_size=1, language='en')
    out[l['id']] = [[w.word.strip(), round(w.start, 3), round(w.end, 3)] for s in segs for w in s.words]
    print(l['id'], len(out[l['id']]), flush=True)
json.dump(out, open('/home/user/films/canada-news/data/words.json', 'w'))
