# Escucha las grabaciones y apunta los sonidos que oye. Sirve para comprobar el acento: en España
# la z y la c de «cinco» suenan θ, y en América, s.
# Uso: python acento.py frases.json carpeta_wav [salida.json] [solo_ids.txt]
import json
import os
import re
import sys

import librosa
import numpy as np
import torch
from huggingface_hub import snapshot_download
from transformers import Wav2Vec2ForCTC

src, wavs = sys.argv[1:3]
out = sys.argv[3] if len(sys.argv) > 3 else None
only = set(open(sys.argv[4]).read().split()) if len(sys.argv) > 4 else None
home = snapshot_download('facebook/wav2vec2-lv-60-espeak-cv-ft', allow_patterns=['*.json', 'pytorch_model.bin'])
names = {v: k for k, v in json.load(open(f'{home}/vocab.json', encoding='utf-8')).items()}
net = Wav2Vec2ForCTC.from_pretrained(home).cuda().half().eval()


def hear(path):
    x, _ = librosa.load(path, sr=16000)
    x = np.pad((x - x.mean()) / (x.std() + 1e-7), 4000)
    with torch.inference_mode():
        ids = net(torch.from_numpy(x)[None].cuda().half()).logits[0].argmax(-1).tolist()
    return ' '.join(names[a] for a, b in zip(ids, [None] + ids) if a != b and not names[a].startswith('<'))


PAIRS = [('ch', 'C'), ('ll', 'y'), ('rr', 'r'), ('qu', 'k'), ('gü', 'gu'), ('gue', 'ge'), ('gui', 'gi'), ('gué', 'ge'), ('guí', 'gi')]
SAME = {'v': 'b', 'j': 'x', 'ñ': 'N', 'h': '', 'z': 'Z', 'á': 'a', 'é': 'e', 'í': 'i', 'ó': 'o', 'ú': 'u', 'ü': 'u', 'w': 'u', 'c': 'k'}
HEARD = {'tʃ': 'C', 'dʒ': 'y', 'ʝ': 'y', 'ʎ': 'y', 'ɟ': 'y', 'ʒ': 'y', 'j': 'i', 'w': 'u', 'ɾ': 'r', 'ɹ': 'r', 'β': 'b', 'v': 'b', 'ð': 'd', 'ɣ': 'g', 'ɡ': 'g',
         'h': 'x', 'χ': 'x', 'ç': 'x', 'ɲ': 'N', 'ŋ': 'n', 'θ': 'Z', 'ɐ': 'a', 'ɑ': 'a', 'æ': 'a', 'ʌ': 'a', 'ə': 'e', 'ɛ': 'e', 'ɪ': 'i', 'ɔ': 'o', 'ʊ': 'u', 'z': 's', 'ʃ': 's'}


def spelled(text):  # la frase tal como suena en España (Z = θ, C = ch, N = ñ)
    t = re.sub(r'c(?=[eiéí])', 'z', text.lower())
    t = re.sub(r'g(?=[eiéí])', 'j', t)
    for a, b in PAIRS:
        t = t.replace(a, b)
    t = re.sub(r'y(?![aeiouáéíóú])', 'i', t).replace('x', 'ks')
    t = re.sub(r'j', 'J', t)
    return ''.join('x' if c == 'J' else 'C' if c == 'C' else SAME.get(c, c) for c in t if c.isalpha())


def heard(h):
    r = ''
    for a in h.split():
        a = a.replace('ː', '')
        r += HEARD.get(a) or (''.join(HEARD.get(c, c) for c in a if c.isalpha()))
    return r


def cost(a, b):
    return 0 if a == b else 0.4 if {a, b} in ({'Z', 's'}, {'Z', 'f'}, {'Z', 'd'}, {'Z', 't'}, {'b', 'm'}, {'n', 'm'}, {'n', 'N'}, {'i', 'e'}, {'i', 'y'}, {'o', 'u'}, {'l', 'n'}, {'r', 'd'}) else 1


def match(w, h):  # empareja lo que tenía que sonar con lo que suena
    d = np.zeros((len(w) + 1, len(h) + 1))
    d[:, 0] = np.arange(len(w) + 1)
    d[0] = np.arange(len(h) + 1)
    for i in range(1, len(w) + 1):
        for j in range(1, len(h) + 1):
            d[i, j] = min(d[i - 1, j - 1] + cost(w[i - 1], h[j - 1]), d[i - 1, j] + 1, d[i, j - 1] + 1)
    i, j, r = len(w), len(h), []
    while i or j:
        if i and j and abs(d[i, j] - d[i - 1, j - 1] - cost(w[i - 1], h[j - 1])) < 1e-6:
            i, j = i - 1, j - 1
            r.append((w[i], h[j]))
        elif i and abs(d[i, j] - d[i - 1, j] - 1) < 1e-6:
            i -= 1
            r.append((w[i], ''))
        else:
            j -= 1
            r.append(('', h[j]))
    return r[::-1], d[-1, -1] / max(1, len(w))


if __name__ == '__main__':
    res = {}
    for it in json.load(open(src, encoding='utf-8')):
        p = f"{wavs}/{it['id']}.wav"
        if not os.path.exists(p) or (only is not None and it['id'] not in only):
            continue
        h = hear(p)
        pairs, bad = match(spelled(it['text']), heard(h))
        zs = [b for a, b in pairs if a == 'Z']
        tail = next((k for k, (a, b) in enumerate(pairs[::-1]) if a), 0)  # sonidos de más al final
        res[it['id']] = {'text': it['text'], 'oye': h, 'z': len(zs), 'ese': zs.count('s'), 'mal': round(float(bad), 3), 'cola': tail}
    v = list(res.values())
    print(f"{len(v)} grabaciones; {sum(x['z'] for x in v)} z o c: {sum(x['ese'] for x in v)} suenan a s; sonidos distintos {np.mean([x['mal'] for x in v]):.0%}; con cola {sum(x['cola'] > 1 for x in v)}")
    if out:
        json.dump(res, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
