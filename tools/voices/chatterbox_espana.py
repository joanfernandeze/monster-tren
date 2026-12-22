# Graba las frases en español de España con Chatterbox Multilingual es-es (licencia MIT), varias a la vez.
# Uso: python chatterbox_espana.py frases.json carpeta_wav [semilla] [solo_ids.txt | -] [a la vez] [cfg] [ejemplo.wav]
# ejemplo.wav: unos 6 segundos ya grabados con buen acento, para que lo imite. Solo cambia la forma de
# hablar; el timbre sigue siendo el de la voz que trae el modelo.
import json
import os
import sys
import time
from pathlib import Path

import librosa
import numpy as np
import soundfile as sf
import torch
import torch.nn.functional as F
from chatterbox.models.s3gen import S3GEN_SR, S3Gen
from chatterbox.models.t3 import T3
from chatterbox.models.t3.modules.t3_config import T3Config
from chatterbox.models.tokenizers import MTLTokenizer
from chatterbox.models.voice_encoder import VoiceEncoder
from chatterbox.mtl_tts import ChatterboxMultilingualTTS, Conditionals, punc_norm
from huggingface_hub import snapshot_download
from safetensors.torch import load_file

arg = dict(enumerate(sys.argv))
src, out = sys.argv[1:3]
seed = int(arg.get(3, 7))
only = set(open(arg[4]).read().split()) if arg.get(4, '-') != '-' else None
size = int(arg.get(5, 16))
cfg = float(arg.get(6, 0.5))
voice = arg.get(7)
EXAGGERATION, TEMPERATURE, TOP_P, MIN_P, REPEAT = 0.55, 0.7, 0.95, 0.05, 1.2

base = Path(snapshot_download('ResembleAI/chatterbox', allow_patterns=['ve.pt', 'conds.pt']))
spain = Path(snapshot_download('ResembleAI/Chatterbox-Multilingual-es-es', allow_patterns=['t3_es_es.safetensors', 's3gen_v3.safetensors', '*.json']))
ve = VoiceEncoder()
ve.load_state_dict(torch.load(base / 've.pt', map_location='cpu', weights_only=True))
t3 = T3(T3Config.multilingual())
t3.load_state_dict(load_file(spain / 't3_es_es.safetensors'))
t3.half().cuda().eval()  # en media precisión cabe entero en la tarjeta
s3gen = S3Gen()
s3gen.load_state_dict(load_file(spain / 's3gen_v3.safetensors'), strict=False)
s3gen.cuda().eval()
tok = MTLTokenizer(str(spain / 'grapheme_mtl_merged_expanded_v1.json'))
model = ChatterboxMultilingualTTS(t3, s3gen, ve.cuda().eval(), tok, 'cuda', conds=Conditionals.load(base / 'conds.pt').to('cuda'))
if voice:
    x, _ = librosa.load(voice, sr=16000)
    tokens, _ = s3gen.tokenizer.forward([x[:6 * 16000]], max_len=t3.hp.speech_cond_prompt_len)
    model.conds.t3.cond_prompt_speech_tokens = torch.atleast_2d(tokens).cuda()
    model.conds.t3.cond_prompt_speech_emb = None
model.conds.t3.emotion_adv = EXAGGERATION * torch.ones(1, 1, 1, device='cuda')
for k, v in vars(model.conds.t3).items():
    if torch.is_tensor(v) and v.is_floating_point():
        setattr(model.conds.t3, k, v.half())
END = t3.hp.stop_speech_token


def start(text):
    t = tok.text_to_tokens(punc_norm(text), language_id='es').cuda().long()
    t = F.pad(F.pad(torch.cat([t, t]), (1, 0), value=t3.hp.start_text_token), (0, 1), value=t3.hp.stop_text_token)
    first = torch.full((2, 1), t3.hp.start_speech_token, device='cuda')
    e, _ = t3.prepare_input_embeds(t3_cond=model.conds.t3, text_tokens=t, speech_tokens=first, cfg_weight=1.0)
    bos = t3.speech_emb(first) + t3.speech_pos_emb.get_fixed_embedding(0)
    return torch.cat([e, bos], 1)  # con texto y sin texto


# Las frases del lote se alinean por la derecha; cada una va dos veces (con y sin texto).
def speak(texts):
    n = len(texts)
    es = [start(t) for t in texts]
    L = max(e.shape[1] for e in es)
    x = torch.zeros(2 * n, L, t3.dim, device='cuda', dtype=torch.float16)
    mask = torch.zeros(2 * n, L, dtype=torch.long, device='cuda')
    for i, e in enumerate(es):
        for k in (0, 1):
            x[i + k * n, L - e.shape[1]:] = e[k]
            mask[i + k * n, L - e.shape[1]:] = 1
    pos = (mask.cumsum(1) - 1).clamp(min=0)
    limit = [int(25 * (1.6 + len(t) / 7)) for t in texts]  # 25 trozos por segundo; de sobra para hablar despacio
    ids = torch.full((n, 1), t3.hp.start_speech_token, device='cuda')
    done = torch.zeros(n, dtype=torch.bool, device='cuda')
    past = None
    for i in range(max(limit)):
        o = t3.tfmr(inputs_embeds=x, attention_mask=mask, position_ids=pos, past_key_values=past, use_cache=True)
        logits = t3.speech_head(o.last_hidden_state[:, -1]).float()
        past = o.past_key_values
        a, b = logits[:n], logits[n:]
        logits = a + cfg * (a - b)
        seen = logits.gather(1, ids)
        logits.scatter_(1, ids, torch.where(seen < 0, seen * REPEAT, seen / REPEAT))
        p = torch.softmax(logits / TEMPERATURE, -1)
        p = torch.where(p < MIN_P * p.max(1, keepdim=True).values, 0, p)
        sp, si = p.sort(1, descending=True)
        sp = torch.where(sp.cumsum(1) - sp > TOP_P * sp.sum(1, keepdim=True), 0, sp)
        nxt = si.gather(1, torch.multinomial(sp / sp.sum(1, keepdim=True), 1))
        nxt[done] = END
        ids = torch.cat([ids, nxt], 1)
        done |= nxt[:, 0] == END
        if done.all():
            break
        e = t3.speech_emb(nxt) + t3.speech_pos_emb.get_fixed_embedding(i + 1)
        x = torch.cat([e, e])
        mask = torch.cat([mask, torch.ones(2 * n, 1, dtype=torch.long, device='cuda')], 1)
        pos = mask.sum(1, keepdim=True) - 1
    r = []
    for i in range(n):
        s = ids[i, 1:]
        s = s[:int((s == END).nonzero()[0])] if (s == END).any() else s
        s = s[s < 6561][:limit[i]]
        wav, _ = s3gen.inference(speech_tokens=s, ref_dict=model.conds.gen)
        wav = wav.squeeze(0).cpu().numpy()[:max(1, len(s) - 1) * (S3GEN_SR // 25)]  # el último trozo es ruido
        r.append((model.watermarker.apply_watermark(wav, sample_rate=S3GEN_SR), bool(done[i])))
    return r


os.makedirs(out, exist_ok=True)
items = [it for it in json.load(open(src, encoding='utf-8')) if (it['id'] in only if only is not None else not os.path.exists(f"{out}/{it['id']}.wav"))]
items.sort(key=lambda it: len(it['text']))
torch.manual_seed(seed)
t0 = time.time()
with torch.inference_mode():
    for a in range(0, len(items), size):
        lot = items[a:a + size]
        for it, (w, ended) in zip(lot, speak([it['text'] for it in lot])):
            sf.write(f"{out}/{it['id']}.wav", np.asarray(w, dtype=np.float32), S3GEN_SR)
            if not ended:
                print('sin final:', it['text'], flush=True)
        print(f'{a + len(lot)}/{len(items)} {time.time() - t0:.0f}s', flush=True)
