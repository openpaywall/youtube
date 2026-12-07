"""Kokoro TTS with pronunciation fixes applied at the phoneme level (same outputs as core/tts/tts.py).
Usage: python tts_ph.py lines.json out_dir     FIX maps a word's default phonemes to the wanted ones."""
import sys, os, json, re
import numpy as np, soundfile as sf
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))
from kokoro_onnx import Kokoro
from kokoro_onnx.tokenizer import Tokenizer
FIX = {'en-gb': [('dʒˈavɪs', 'dʒəvˈiːs')], 'en-us': [('dʒˈævɪs', 'dʒəvˈiːs')]}   # Javice → juh-VEESE
lines = json.load(open(sys.argv[1])); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
only = set(sys.argv[3].split(',')) if len(sys.argv) > 3 else None
k = Kokoro(os.path.join(LIB, 'core/tts/kokoro-v1.0.onnx'), os.path.join(LIB, 'core/tts/voices-v1.0.bin')); tok = Tokenizer()
dp = os.path.join(out, 'dur.json'); dur = json.load(open(dp)) if os.path.exists(dp) else {}
for L in lines:
    if only and L['id'] not in only: continue
    lang = L.get('lang', 'en-us'); ph = tok.phonemize(L['text'], lang=lang)
    for a, b in FIX.get(lang, []): ph = ph.replace(a, b)
    a, sr = k.create(ph, voice=L['voice'], speed=L.get('speed', 1.0), lang=lang, is_phonemes=True)
    nz = np.where(np.abs(a) > np.abs(a).max() * .02)[0]
    a = a[max(0, nz[0] - int(.03 * sr)): nz[-1] + int(.08 * sr)]
    sf.write(os.path.join(out, f"{L['id']}.wav"), a, sr); dur[L['id']] = round(len(a) / sr, 3)
    print(L['id'], dur[L['id']])
json.dump(dur, open(dp, 'w'), indent=1)
