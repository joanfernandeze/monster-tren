# Frena las grabaciones para un niño pequeño, sin cambiar el tono: todas un poco («general») y más las
# que van demasiado rápidas. El ritmo se mide en sílabas por segundo de voz (las pausas largas no
# cuentan). Necesita ffmpeg con rubberband.
# Uso: python ritmo.py frases.json carpeta_wav carpeta_salida [sílabas por segundo] [general, 1 = igual]
import json
import os
import re
import shutil
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import soundfile as sf

SLOWEST = 0.72  # frenar más que esto ya suena raro


def syllables(t):
    t = re.sub(r'(?<=[qg])u(?=[eiéí])', '', t.lower())
    n = 0
    for g in re.findall(r'[aeiouáéíóúü]+', t):
        n += 1 + sum(a in 'aeoáéóíú' and b in 'aeoáéóíú' for a, b in zip(g, g[1:]))
    return max(1, n)


def rate(path, text):
    x, sr = sf.read(path, dtype='float32')
    n = int(sr * 0.02)
    e = np.array([np.sqrt((x[i:i + n] ** 2).mean()) for i in range(0, len(x) - n, n)])
    on = 20 * np.log10(e / (np.percentile(e, 97) + 1e-9) + 1e-9) > -36
    talk = quiet = 0
    for v in on:
        if v:
            talk += 1 + (quiet if quiet <= 10 else 0)
            quiet = 0
        elif talk:
            quiet += 1
    return syllables(text) / max(0.1, talk * 0.02)


if __name__ == '__main__':
    src, wavs, out = sys.argv[1:4]
    top = float(sys.argv[4]) if len(sys.argv) > 4 else 6
    every = float(sys.argv[5]) if len(sys.argv) > 5 else 1
    os.makedirs(out, exist_ok=True)

    def one(it):
        a, b = f"{wavs}/{it['id']}.wav", f"{out}/{it['id']}.wav"
        if not os.path.exists(a):
            return None
        # El juego dice estas un poco más deprisa (cookie.js), así que se dejan más despacio.
        want = top / 1.15 if re.match('¡(Ñam|Puaj)!', it['text']) else top
        k = max(SLOWEST, min(every, want / rate(a, it['text'])))
        if k >= 0.97:
            shutil.copy(a, b)
            return False
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', a, '-af', f'rubberband=tempo={k:.3f}:formant=preserved:pitchq=quality', b], check=True)
        return True

    with ThreadPoolExecutor(6) as p:
        r = [v for v in p.map(one, json.load(open(src, encoding='utf-8'))) if v is not None]
    print(f'{len(r)} grabaciones, {sum(r)} frenadas')
