# La voz en español (Chatterbox) añade a veces sonidos inventados detrás de la frase. Con lo que ha oído
# tools/voices/escuchar.ps1 (columna «fin») se corta cada grabación justo donde acaba la frase buena.
# Uso: python recortar.py oido.csv carpeta_wav carpeta_salida   → guarda solo las que se han entendido
import csv
import os
import re
import sys

import librosa
import numpy as np
import soundfile as sf

table, src, out = sys.argv[1:4]
os.makedirs(out, exist_ok=True)
STEP = 0.01


def clean(t):
    return ' '.join(re.sub(r"[^\w' ]", ' ', t).lower().split())


def segments(x, sr, floor=-36, gap=0.12):
    n = int(sr * STEP)
    e = np.array([np.sqrt((x[i:i + n] ** 2).mean()) for i in range(0, max(1, len(x) - n), n)])
    db = 20 * np.log10(e / (np.percentile(e, 97) + 1e-9) + 1e-9)
    res, start, last = [], None, None
    for i in np.flatnonzero(db > floor):
        if start is None:
            start = i
        elif i - last > gap / STEP:
            res.append((start * STEP, (last + 1) * STEP))
            start = i
        last = i
    if start is not None:
        res.append((start * STEP, (last + 1) * STEP))
    return res


kept = cut = 0
missing = []
for row in csv.DictReader(open(table, encoding='utf-8-sig')):
    fin = float(row['fin']) - 0.6  # sin el silencio que pone acolchar.py
    if fin <= 0 or clean(row['oye'].split(' | ')[0]) != clean(row['texto']):
        missing.append(row['id'])
        continue
    x, sr = sf.read(f"{src}/{row['id']}.wav", dtype='float32')
    y, _ = librosa.effects.trim(x, top_db=42)
    ends = [b for a, b in segments(y, sr) if a < fin - 0.2]
    end = min(len(y), int((max(ends) + 0.07) * sr)) if ends else len(y)
    z = y[:end].copy()
    fade = min(len(z), int(0.05 * sr))
    z[-fade:] *= np.linspace(1, 0, fade)
    sf.write(f"{out}/{row['id']}.wav", z, sr)
    kept += 1
    cut += end < len(y) - int(0.1 * sr)
print(f'{kept} guardadas ({cut} recortadas), {len(missing)} para repetir')
open(os.path.join(out, 'repetir.txt'), 'w').write('\n'.join(missing))
