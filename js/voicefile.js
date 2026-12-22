// Nombre del archivo de voz de una frase: una huella corta del texto (FNV-1a de 32 bits, dos veces).
export function voiceId(text) {
  const h = (seed) => {
    let x = seed >>> 0;
    for (const ch of text.normalize('NFC')) {
      x ^= ch.codePointAt(0);
      x = Math.imul(x, 16777619) >>> 0;
    }
    return x.toString(36).padStart(7, '0');
  };
  return h(2166136261) + h(84696351);
}
