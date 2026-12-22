// Un lienzo de mentira: acepta cualquier orden de dibujo sin pintar nada. Sirve para que las
// pruebas pasen también por el código que dibuja (un nombre mal escrito ahí solo falla al pintar).
export function fakeCtx() {
  const own = { canvas: { width: 1556, height: 720 } };
  const calls = {
    measureText: (s) => ({ width: String(s).length * 14, actualBoundingBoxAscent: 20, actualBoundingBoxDescent: 6 }),
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    createPattern: () => ({ setTransform() {} }),
    getLineDash: () => [],
  };
  return new Proxy(own, {
    get: (o, k) => (k in o ? o[k] : calls[k] || (() => {})),
    set: (o, k, v) => { o[k] = v; return true; },
  });
}

export function fakeDocument() {
  const canvas = () => ({ width: 1, height: 1, style: {}, getContext: () => fakeCtx() });
  globalThis.document ??= { createElement: canvas, fonts: { load: async () => [], ready: Promise.resolve() } };
  globalThis.Path2D ??= class { constructor() { return fakeCtx(); } };
  return fakeCtx();
}
