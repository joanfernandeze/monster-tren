# Graba las frases con Kokoro (licencia Apache 2.0).
# Uso: python kokoro_voz.py frases.json carpeta_wav lang(e|a) voz [velocidad]
import json
import os
import sys

import numpy as np
import soundfile as sf
from kokoro import KPipeline

src, out, lang, voice = sys.argv[1:5]
speed = float(sys.argv[5]) if len(sys.argv) > 5 else 0.95
os.makedirs(out, exist_ok=True)
pipe = KPipeline(lang_code=lang, repo_id='hexgrad/Kokoro-82M')
items = json.load(open(src, encoding='utf-8'))
for i, it in enumerate(items):
    path = f"{out}/{it['id']}.wav"
    if os.path.exists(path):
        continue
    x = np.concatenate([r.audio.numpy() for r in pipe(it['text'], voice=voice, speed=speed)])
    sf.write(path, x, 24000)
    if i % 50 == 0:
        print(i, len(items), it['text'], flush=True)
print('listo', len(items))
