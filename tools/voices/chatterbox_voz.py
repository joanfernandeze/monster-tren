# Graba las frases con Chatterbox multilingüe (licencia MIT). Repite una frase si dura demasiado o
# demasiado poco para lo larga que es (señal de que se ha inventado o comido algo).
# Uso: python chatterbox_voz.py frases.json carpeta_wav idioma [hilos] [solo_ids.txt] [semilla]
import json
import os
import sys
import time

import librosa
import numpy as np
import soundfile as sf
import torch
from chatterbox.mtl_tts import ChatterboxMultilingualTTS

src, out, lang = sys.argv[1:4]
torch.set_num_threads(int(sys.argv[4]) if len(sys.argv) > 4 else 10)
only = set(open(sys.argv[5]).read().split()) if len(sys.argv) > 5 and sys.argv[5] != '-' else None
seed0 = int(sys.argv[6]) if len(sys.argv) > 6 else 7
os.makedirs(out, exist_ok=True)
device = 'cuda' if torch.cuda.is_available() else 'cpu'
print('dispositivo:', device, flush=True)
model = ChatterboxMultilingualTTS.from_pretrained(device=device)
items = json.load(open(src, encoding='utf-8'))
t0 = time.time()
done = 0
for i, it in enumerate(items):
    path = f"{out}/{it['id']}.wav"
    if only is not None:
        if it['id'] not in only:
            continue
    elif os.path.exists(path):
        continue
    text = it['text']
    want = 0.45 + len(text) / 14.5
    best = None
    for k in range(3):
        torch.manual_seed(seed0 + k * 101)
        w = model.generate(text, language_id=lang, exaggeration=0.55, cfg_weight=0.4, temperature=0.7)
        x = w.squeeze().cpu().numpy()
        y, _ = librosa.effects.trim(x, top_db=38)
        ratio = (len(y) / model.sr) / want
        off = abs(np.log(max(ratio, 0.05)))
        if best is None or off < best[0]:
            best = (off, y)
        if off < 0.45:
            break
    sf.write(path, best[1], model.sr)
    done += 1
    if done % 20 == 0:
        print(f"{i}/{len(items)} {time.time() - t0:.0f}s off={best[0]:.2f} {text}", flush=True)
print('listo', done, f'{time.time() - t0:.0f}s')
