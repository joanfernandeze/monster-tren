// Puente con la app de Android. En la web no existe (`inApp` es false) y el juego va igual.
// La app pone `window.TurboApp` (métodos que llama el juego) y llama a `window.turboEvent(json)`
// cuando sabe algo de la tienda. Ver MainActivity.java y Shop.java en android/.
//   turboEvent({ type: 'products', prices: { cafe_pequeno: '1,99 €', ... } })
//   turboEvent({ type: 'owned', ids: ['cafe_pequeno'] })      lista completa de lo comprado
//   turboEvent({ type: 'status', status: 'ready' | 'offline' | 'buying' | 'pending' | 'cancelled' | 'error' })
const native = typeof window !== 'undefined' ? window.TurboApp : undefined;

// inApp: el juego va dentro de la app. cafes: además, esta versión de la app lleva «Invítame a un café».
export const shop = { inApp: !!native, cafes: false, status: 'offline', prices: {}, version: '1.0' };

const call = (name, ...args) => {
  try {
    return native && native[name] ? native[name](...args) : undefined;
  } catch {
    return undefined; // si la app falla, el juego sigue
  }
};

// onOwned(ids): lo comprado, según Google. onChange(): algo cambió (para volver a dibujar).
export function connectShop({ onOwned }) {
  if (!shop.inApp) return;
  shop.version = call('version') || shop.version;
  shop.cafes = call('cafes') !== false;
  window.turboEvent = (json) => {
    let e;
    try {
      e = typeof json === 'string' ? JSON.parse(json) : json;
    } catch {
      return;
    }
    if (e.type === 'products' && e.prices) shop.prices = e.prices;
    if (e.type === 'owned' && Array.isArray(e.ids)) onOwned(e.ids);
    if (e.type === 'status') shop.status = e.status;
  };
  call('ready');
}

// Hueco de la cámara en la pantalla: [izquierda, arriba, derecha, abajo] en píxeles de la página.
export function appInsets() {
  const v = String(call('insets') || '').split(',').map(Number);
  return v.length === 4 && v.every((n) => n >= 0) ? v : [0, 0, 0, 0];
}
export const appDebug = () => call('debug') === true;

export const buySupport = (id) => call('buy', id);
export const refreshShop = () => call('refresh');
// La ficha del juego en Google Play, y el menú de compartir del móvil.
export const rateGame = () => call('rate');
export const shareGame = (text) => call('share', text);

// Abre una página en el navegador (fuera del juego). Solo se usa dentro de la zona de padres.
export function openPage(url) {
  if (shop.inApp) call('open', url);
  else window.open(url, '_blank', 'noopener');
}
