# Monster Tren: diseño

Fecha: 2026-12-19
Estado: aprobado. Ampliado el mismo día con 1 vagón por tren, el chasis ya colocado en el puzzle y la nota sobre tablets.

## 1. Objetivo

Un juego web para un niño de 4 años, sin anuncios ni compras, que se juega en Safari de iPhone. Son trenes con ruedas gigantes, estilo monster truck. Cada partida tiene tres fases: montar el tren, correr por la vía y limpiar el tren. Con las monedas que gana desbloquea trenes nuevos.

Los gráficos iniciales son formas simples dibujadas por código. Se mejorarán más adelante sin tocar la lógica del juego.

"Monster Tren" es un nombre de trabajo. "Monster Train" ya es un videojuego comercial, así que conviene cambiarlo si se publica en una web abierta.

## 2. Restricciones

- **Dispositivo:** iPhone, Safari, siempre en horizontal. En vertical se muestra un aviso animado para girar el móvil, sin texto.
- **Tablet:** también funciona en iPad en horizontal, porque la pantalla se adapta a cualquier proporción. En 4:3 el puzzle y el garaje salen algo más pequeños, pero se juega igual. Comprobado en el navegador a 1024 × 768.
- **Jugador:** 4 años.
  - Nada de texto: solo iconos, colores, animaciones y sonidos.
  - Botones y piezas grandes.
  - Nunca se pierde y no hay vidas.
- **Técnica:** HTML y JavaScript puro con módulos ES, sin librerías ni paso de compilación. Se sube tal cual a un alojamiento estático gratuito (GitHub Pages o Netlify).
- **Datos:** todo en el dispositivo (`localStorage`). Sin cuentas, sin servidor y sin enviar datos a nadie.
- **Sin conexión:** después de la primera carga funciona sin internet (service worker). Se puede instalar con "Añadir a pantalla de inicio" (manifest e icono).

## 3. Flujo de pantallas

```
Inicio ──Jugar──▶ Montar ──▶ Vía ──▶ Limpiar ──▶ Premio ──▶ Inicio
  │
  └──Garaje──▶ Garaje ──volver──▶ Inicio
```

- **Inicio:**
  - el tren seleccionado en grande, animado y botando un poco,
  - un botón enorme de "Jugar" (▶),
  - un botón de garaje,
  - el contador de monedas arriba.
  - El toque en "Jugar" también activa el audio, que en iOS necesita un gesto del usuario.
- **Garaje:** los 5 trenes en fila horizontal.
  - **Bloqueado:** en gris, con candado y su precio (icono de moneda y número).
  - **Comprable:** si hay monedas suficientes, el tren bloqueado brilla y se mueve un poco. Un toque lo desbloquea con una celebración, resta las monedas y lo selecciona.
  - **Desbloqueado:** a color. Un toque lo selecciona y lo marca visualmente.
  - Hay un botón para volver al inicio.
- **Premio:**
  - Las monedas ganadas en la partida caen una a una en una hucha, con sonido.
  - El contador total sube.
  - Vuelve sola al inicio después de unos segundos, o antes con un toque.

Abandonar una partida no tiene botón visible. Si se recarga la página se vuelve al inicio, y las monedas de una partida a medias no se guardan.

## 4. Trenes

| id | Tren | Piezas | Precio |
|---|---|---|---|
| `vapor` | Vapor rojo | 6 | 0 (desbloqueado al empezar) |
| `bala` | Tren bala azul | 6 | 30 |
| `mercancias` | Mercancías amarillo | 8 | 60 |
| `bomberos` | Tren de bomberos | 8 | 100 |
| `monstruo` | Tren monstruo verde con dientes | 8 | 150 |

Cada tren es una locomotora con **1 vagón enganchado detrás**. El vagón tiene sus propias ruedas gigantes y una carga distinta en cada tren:

| Tren | Vagón |
|---|---|
| Vapor | carbón |
| Bala | pasajeros (ventanillas) |
| Mercancías | troncos |
| Bomberos | cisterna de agua |
| Monstruo | huevos de monstruo |

Composición del puzzle. El **chasis viene ya colocado** como base, y no cuenta como pieza:

- **Tren de 6 piezas:** `cuerpo`, `cabina`, `accesorio` (chimenea, pantógrafo, luz giratoria, escalera o dientes, según el tren), 2 piezas `rueda` y el `vagón`.
- **Tren de 8 piezas:** lo mismo, pero con 4 piezas `rueda`.
- **Vagón:** es una sola pieza que incluye sus ruedas y su carga.

Cada tren es solo datos: colores y una lista de piezas, cada una con su tipo, su forma y su posición relativa al tren. Con esos datos se dibujan las cuatro vistas:

- la silueta para el puzzle,
- las piezas sueltas,
- el tren completo corriendo,
- el tren con manchas.

Añadir un tren nuevo consiste en añadir una entrada de datos. Más adelante, las formas por código se podrán sustituir por imágenes pieza a pieza.

## 5. Economía

| Origen | Monedas |
|---|---|
| Moneda recogida en la vía | 1 cada una |
| Caja, barril o coche roto | Suelta 2 o 3 monedas que vuelan solas al contador |
| Tren montado | +5 |
| Tren limpio | +5 |

- Una partida debe dar entre 25 y 35 monedas en total: unas 15 a 25 de la vía y 10 de bonificación.
- El segundo tren se consigue en la primera partida y todos en unas 12.
- Precios y cantidades están en un solo sitio (`trains.js` y constantes de la vía) para poder ajustarlos.

## 6. Fase A: montar el tren

- **Disposición:**
  - La silueta del tren y su vagón en gris oscuro, centrada sobre un tramo de vía, con el chasis ya puesto en color.
  - Las piezas sueltas a izquierda y derecha, sin rotación.
  - Las piezas se ven a escala final si caben en su bandeja; las que no caben, como el vagón, se muestran más pequeñas.
- **Arrastre:** con el dedo, mediante eventos de puntero. La pieza arrastrada se dibuja encima de todo y crece hasta su tamaño final.
- **Encaje:**
  - Si al soltar la pieza su centro queda a menos de **80 px lógicos** de un hueco libre de su mismo tipo, encaja con sonido de "clic" y chispas.
  - Si no, vuelve con una animación a su posición original.
- **Ruedas intercambiables:** cualquier pieza `rueda` vale para cualquier hueco de rueda libre. Si hay varios huecos dentro del radio, va al más cercano.
- **Orden:** libre.
- **Pista:**
  - Tras **8 s** sin encajar ninguna pieza, una pieza libre se mueve un poco y su hueco correspondiente parpadea.
  - El contador se reinicia con cada encaje.
- **Final:** con todas las piezas encajadas, el tren pita, las ruedas botan, gana +5 monedas y pasa a la fase B tras unos 1,5 s.

## 7. Fase B: la vía

- **Vista:** desplazamiento lateral. El tren está fijo en el tercio izquierdo de la pantalla y el mundo se desplaza hacia la izquierda.
- **Controles:**
  - **"Avanzar"** (flecha →), botón grande abajo a la izquierda. Mientras se mantiene pulsado, el tren acelera hasta su velocidad máxima. Al soltarlo, frena poco a poco hasta pararse.
  - **"Saltar"** (flecha ↑), botón grande abajo a la derecha. Un toque da un salto alto y lento. No hay doble salto y solo se puede saltar tocando el suelo.
  - Se pueden pulsar los dos a la vez (multitáctil).
- **Elementos de la vía:**
  - **Moneda en el suelo:** se recoge al pasar.
  - **Moneda en el aire:** a la altura de un salto. Se recoge saltando.
  - **Caja, barril o coche de cartón:** se rompe al chocar. Los trozos salen volando con gravedad y suelta 2 o 3 monedas. El tren no se frena. Suma suciedad.
  - **Rampa:** al pasar por encima, el tren sale lanzado hacia arriba en un salto automático más alto de lo normal.
  - **Roca:** si el tren choca sin saltar, rebota hacia atrás, sale un efecto de estrellitas y se para un instante. No se pierde nada. Suma suciedad. Al tercer choque la roca se rompe, para que nunca se quede atascado. Si llega saltando, el tren pasa por encima subiendo y bajando, como un monster truck.
  - **Charco de barro:** se atraviesa con salpicaduras. Suma suciedad.
- **Suciedad:**
  - Contador `suciedad = 3 + 1 por choque (caja o roca) + 2 por charco`, con un máximo de 15.
  - Las manchas se van viendo sobre el tren durante la carrera.
- **Longitud:** unos 60 s a velocidad máxima.
- **Generación:**
  - Al azar en cada partida, colocando elementos cada cierta distancia, con separaciones mínimas.
  - Nunca hay una roca justo después de una rampa ni dos rocas seguidas sin espacio para volver a saltar.
  - Hay un tope de monedas posibles por vía (32). Al alcanzarlo, las cajas siguen apareciendo y rompiéndose, pero ya no sueltan monedas.
- **Progreso:** barra arriba con un tren pequeño que se mueve hacia el icono de una estación.
- **Final:** el tren entra en la estación, sale confeti y pasa a la fase C tras unos 2 s.

## 8. Fase C: limpiar el tren

- **Disposición:** el tren grande en el centro, cubierto de manchas de barro. El número de manchas sale del contador de suciedad de la fase B. Las posiciones son al azar sobre la superficie del tren.
- **Pistola de agua:**
  - Está abajo en el centro y apunta hacia el dedo.
  - Mientras el dedo toca la pantalla, sale un chorro desde la pistola hasta el dedo, con gotas y sonido de agua.
  - Se borra la suciedad en un círculo de unos **45 px lógicos** alrededor del punto donde toca el chorro.
- **Implementación de la suciedad:** una capa aparte (canvas fuera de pantalla) que se borra con `destination-out`, como un rasca y gana.
- **Progreso:**
  - Cada unos 300 ms se calcula el porcentaje limpio, muestreando a baja resolución la transparencia de la capa de suciedad.
  - Al llegar al **90 %**, la suciedad restante se desvanece, el tren brilla con destellos, gana +5 monedas y pasa a la pantalla de premio tras unos 2 s.

## 9. Sonido

- Todo se genera con Web Audio, sin archivos: pitido de tren, clic de encaje, moneda, choque, rebote, chorro de agua y fanfarria.
- El audio se activa con el primer toque (el botón "Jugar" del inicio).
- Si el interruptor de silencio del iPhone está activado, no suena, y es lo esperado.
- Si el audio falla, el juego sigue sin sonido.

## 10. Arquitectura

```
index.html            página única con un <canvas>, metas de iOS y registro del service worker
manifest.webmanifest  nombre, icono, horizontal, pantalla completa
sw.js                 caché de todos los archivos para jugar sin conexión
icons/                icono de la app (PNG, incluido apple-touch-icon)
js/
  main.js             arranque, bucle de animación, gestor de escenas, adaptación del canvas
  input.js            eventos de puntero multitáctiles, convertidos a coordenadas lógicas
  trains.js           datos de los 5 trenes y precios
  drawTrain.js        dibujo de silueta, piezas, tren completo y manchas a partir de los datos
  save.js             lectura y escritura de monedas, trenes desbloqueados y tren seleccionado
  audio.js            sonidos sintetizados
  scenes/
    home.js           inicio
    garage.js         garaje
    build.js          fase A
    run.js            fase B
    wash.js           fase C
    reward.js         premio
```

- **Escenas:** cada una expone `enter(params)`, `exit()`, `resize()`, `update(dt)`, `draw(ctx)`, `down/move/up(p)` y `key(code, isDown)`. `main.js` mantiene la escena activa y cambia de una a otra.
- **Datos de la partida:** pasan de una escena a la siguiente. Montar envía `{ trainId, coins }` a la vía, la vía envía `{ trainId, coins, spots }` a la limpieza (`spots` son las manchas de barro) y la limpieza envía `{ coins }` al premio.
- **Resolución lógica:** el alto es fijo, **720** unidades, y el ancho depende de la proporción de la pantalla (unas 1560 en un iPhone moderno). El canvas se escala por `devicePixelRatio` para verse nítido. La interfaz se coloca relativa a los bordes y respeta las zonas seguras (notch, isla dinámica).
- **Guardado:**
  - Clave `monstertren.v1` en `localStorage`, con `{ coins, unlocked: [ids], selected }`.
  - Si `localStorage` no está disponible (modo privado), se juega igual con el estado en memoria.
  - Si los datos guardados están corruptos, se vuelve al estado inicial.
- **Gestos de iOS bloqueados:**
  - En la etiqueta viewport: `user-scalable=no`.
  - En CSS: `touch-action: none`, `user-select: none`, `-webkit-touch-callout: none` y `overscroll-behavior: none`.
  - Se llama a `preventDefault` en los eventos táctiles del canvas.

## 11. Pruebas

- **En el ordenador:** con un servidor local estático, en el navegador del ordenador con ratón, en tamaño de iPhone horizontal.
- **En el iPhone real:** abriendo la IP del ordenador en la wifi de casa. Hay que comprobar:
  - multitáctil (avanzar y saltar a la vez),
  - que no haya zoom ni scroll accidental,
  - sonido,
  - zonas seguras,
  - rendimiento fluido.
- **Recorrido completo:** montar, vía, limpiar, premio y comprar un tren en el garaje. Después hay que comprobar que el progreso sobrevive al recargar la página.
- **Sin conexión:** que funcione con el modo avión, una vez publicado en HTTPS.

## 12. Fuera de alcance (por ahora)

- Gráficos definitivos e ilustraciones.
- Música de fondo y voces.
- Más de tres fases, niveles o dificultad creciente.
- Menú para padres (reinicio de progreso, ajustes).
- Cuentas, sincronización entre dispositivos, estadísticas.
- Versión en vertical y diseño específico para iPad. Ya funciona en horizontal en iPad, pero no está ajustado para él.
