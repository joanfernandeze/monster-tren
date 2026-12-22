// Calidad que se adapta al aparato: si la pantalla va a tirones, baja la resolución del dibujo.
// Se mide el tiempo real entre fotogramas (lo que se ve), no lo que tarda el programa: en un móvil el
// trabajo gordo lo hace la gráfica y ese tiempo no aparece en ningún otro sitio.

// dpr: puntos de pantalla por punto lógico, como mucho; fx: parte de las chispas que se dibujan.
export const LEVELS_Q = [
  { dpr: 2, fx: 1, stamps: 10 },
  { dpr: 1.5, fx: 0.75, stamps: 8 },
  { dpr: 1.25, fx: 0.5, stamps: 6 },
  { dpr: 1, fx: 0.4, stamps: 6 },
];

const WINDOW = 90; // fotogramas por medida
const SLOW = 22; // ms de media: por debajo de unos 45 fotogramas por segundo ya se nota

// onChange(nivel, datos) se llama al bajar. start: nivel guardado de otra vez.
export function createQuality(onChange, start = 0) {
  let level = Math.max(0, Math.min(LEVELS_Q.length - 1, start | 0));
  let sum = 0;
  let n = 0;
  let skip = 30; // los primeros fotogramas (carga) no cuentan
  let bad = 0;
  return {
    get level() {
      return level;
    },
    get now() {
      return LEVELS_Q[level];
    },
    // Al cambiar de pantalla se prepara todo de golpe: esos fotogramas no cuentan.
    pause(frames = 30) {
      skip = Math.max(skip, frames);
      sum = 0;
      n = 0;
    },
    frame(ms) {
      if (ms > 250) {
        this.pause(10); // la app estaba en segundo plano
        return;
      }
      if (skip > 0) {
        skip -= 1;
        return;
      }
      sum += ms;
      n += 1;
      if (n < WINDOW) return;
      const avg = sum / n;
      sum = 0;
      n = 0;
      // Dos medidas malas seguidas, para no bajar por un tirón suelto.
      bad = avg > SLOW ? bad + 1 : 0;
      if (bad < 2 || level >= LEVELS_Q.length - 1) return;
      bad = 0;
      level += 1;
      skip = 30;
      onChange(level, LEVELS_Q[level]);
    },
  };
}
