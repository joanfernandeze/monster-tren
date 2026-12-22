# Prepara las grabaciones para tools/voices/escuchar.ps1: 16 kHz, volumen igualado y silencio delante y
# detrás (el reconocedor de Windows se come el principio de las frases cortas).
# Uso: python acolchar.py carpeta_wav carpeta_copia
import sys,glob,os,numpy as np
from concurrent.futures import ProcessPoolExecutor
import soundfile as sf, librosa
def one(a):
    f,o=a
    if os.path.exists(o) and os.path.getmtime(o)>os.path.getmtime(f): return
    x,sr=sf.read(f,dtype='float32')
    x=librosa.resample(x,orig_sr=sr,target_sr=16000)
    y,_=librosa.effects.trim(x,top_db=42)
    r=np.sqrt((y**2).mean())+1e-9
    y=np.clip(y*(0.09/r),-0.95,0.95)
    n=np.random.default_rng(1).normal(0,0.0004,int(16000*(0.6+0.9))+len(y)).astype('float32')
    n[9600:9600+len(y)]+=y
    sf.write(o,n,16000,subtype='PCM_16')
if __name__=='__main__':
    src,dst=sys.argv[1:3]; os.makedirs(dst,exist_ok=True)
    fs=[(f,os.path.join(dst,os.path.basename(f))) for f in glob.glob(src+'/*.wav')]
    with ProcessPoolExecutor(5) as p: list(p.map(one,fs,chunksize=20))
    print(dst,len(fs))
