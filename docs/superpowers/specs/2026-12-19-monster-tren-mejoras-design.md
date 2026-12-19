# Monster Tren: segunda versión (12 mejoras)

Fecha: 2026-12-19
Estado: aprobado. El usuario eligió todas las mejoras propuestas ("Todas").
Base: el diseño de la primera versión, `2026-12-19-monster-tren-design.md`.

## 1. Origen de las mejoras

Las 4 primeras las pidió el niño:

1. La vía, más larga.
2. Más obstáculos: animales que vienen por la vía y hay que saltar, y más barriles.
3. Fuego y explosiones al romper cosas.
4. Más trenes, con más piezas en el puzzle.

Las otras 8 salen de revisar juegos parecidos de la App Store y Google Play: Monster Truck Go, Hippo, Monster Trucks Game for Kids, Train Builder, Dr. Panda Train y Labo Brick Car, entre otros.

Las reglas de siempre siguen valiendo:

- Sin anuncios, sin pagos y sin texto que haya que leer.
- Botones grandes.
- Nunca se pierde: chocar solo rebota.
- A los animales nunca se les hace daño.

## 2. Nuevo recorrido de una partida

Inicio → Montar → **Taller de pintura** → Vía → Limpiar → Premio.

La vía de una partida, en orden:

1. Primera mitad: obstáculos, monedas, rampas y turbos.
2. **Estación intermedia:** el tren para solo, el niño sube 4 viajeros al vagón y sigue.
3. Segunda mitad: más obstáculos.
4. **Jefe final:** un monster truck gigante corta la vía; hay que saltarle encima 3 veces.
5. **Estación final:** los viajeros bajan, suben globos para explotar y hay fuegos artificiales.

## 3. Vía más larga

- Pasa de 24.000 a **40.000 unidades**: de 1 minuto a unos 1 minuto 45 segundos.
- El tope de monedas de la vía sube de 32 a 54.
- Zonas reservadas, sin obstáculos:
  - alrededor de la estación intermedia (mitad de la vía);
  - los últimos 3.000 para el jefe.
- El generador sigue siendo una función pura con semilla y pruebas. Devuelve además `stopX` (estación intermedia) y `bossX` (jefe).

## 4. Obstáculos nuevos

| Elemento | Cómo es | Qué pasa |
|---|---|---|
| **Animal** | Viene andando por la vía hacia el tren cuando está cerca. Hay 6 animales y cada mundo usa los suyos. | Si lo salta: estrellas, sonido alegre y +1 moneda. Si choca: el animal da un brinco fuera de la vía con su sonido ("¡muuu!") y el tren rebota un poco, sin manchas. Si se toca la bocina antes, se aparta corriendo. |
| **Barriles** | Grupos de 2 en fila o pirámide de 3, rojos. | Explotan al tocarlos y sueltan monedas dentro del tope. |
| **Barril rodante** | Viene rodando hacia el tren. | Explota al chocar; si lo salta, +1 moneda. |
| **Coches para aplastar** | Fila de 2 o 3 coches justo después de una rampa. | Si el tren les cae encima, se quedan planos con "¡CRUNCH!" y +1 moneda cada uno. Si choca de frente, explotan. |
| **Turbo** | Un rayo flotante, como mucho 2 por vía. | 4 segundos de supervelocidad automática, con fuego detrás. Rompe rocas a la primera y los animales se apartan solos. |

Las rocas, rampas, barro, cajas y monedas siguen igual.

## 5. Explosiones

Todo lo que se rompe explota: cajas, barriles, coches de frente, rocas al tercer golpe y el jefe al final. Una explosión de dibujos animados tiene:

- un destello blanco y amarillo;
- una bola de fuego (partículas amarillas, naranjas y rojas que crecen y suben);
- humo gris, chispas y trozos del objeto;
- el texto "¡BUM!" en un globo de cómic;
- temblor de pantalla y sonido sintetizado de explosión.

## 6. Bocina

- Tercer botón, amarillo, encima del de saltar.
- Suena "¡chu-chuuu!" y salen bocanadas de vapor del tren.
- Los animales que haya delante, hasta 900 unidades, se apartan corriendo.
- Se puede tocar cuando quiera; el sonido no se pisa (pausa de 0,5 s).

## 7. Fiesta al llegar a la estación final

- Cuando el tren para, los viajeros bajan.
- Suben 8 globos de colores desde la estación. Cada toque explota uno: confeti y +1 moneda.
- Mientras tanto hay fuegos artificiales en el cielo.
- Cuando no quedan globos, porque los ha explotado o se han ido volando, se pasa a limpiar el tren.

## 8. Jefe final

- Un monster truck gigante morado, con ojos y dientes graciosos, para el tren antes de la estación final.
- Si el tren llega por el suelo, rebota y el jefe se ríe. El botón de saltar late para dar la pista.
- Cuenta como pisotón si el tren está en el aire por encima de la mitad de la altura del jefe y le cae encima. Es muy permisivo a propósito.
- Tras cada pisotón, el tren rebota hacia arriba y el jefe se aplasta, se marea y retrocede 450 unidades.
- Al tercer pisotón: explosión enorme, confeti y lluvia de 10 monedas.
- Si el tren lo sobrevuela entero, el jefe salta delante otra vez.

## 9. Mundos

| Mundo | Paisaje | Animales | Especial |
|---|---|---|---|
| Campo | colinas verdes, árboles | vaca, oveja, cerdo | — |
| Desierto | dunas, cactus | dinosaurio | rocas de arenisca |
| Nieve | montañas blancas, pinos, muñecos de nieve | pingüino | rocas de hielo |
| Selva | palmeras, hojas grandes | dinosaurio, cerdo | — |
| Luna | cielo negro con estrellas, la Tierra, cráteres | marciano | gravedad baja: saltos más altos |

- Cada partida usa el mundo siguiente, en rotación, y se guarda cuál toca.
- Las pantallas de menú siguen en el campo.

## 10. Trenes nuevos

Los 5 trenes actuales no cambian. Llegan 4 nuevos, más difíciles:

| Tren | Piezas | Piezas extra | Vagones | Precio |
|---|---|---|---|---|
| Dinosaurio | 10 | cabeza de T-rex, placas del lomo, bracito | 1, con huesos | 200 |
| Policía | 10 | sirena (parpadea en la vía), faro, parachoques | 1, de pasajeros | 250 |
| Cohete | 12 | aletas, antena, propulsor lateral, tobera | 2, con estrellas | 350 |
| Circo | 12 | banderines, globos, estrella, trompeta | 2, jaulas con león | 450 |

- Las piezas que comparten tipo son idénticas, como las ruedas o los dos vagones iguales, así que son intercambiables en el puzzle. Una prueba lo comprueba.
- **Garaje:** cuadrícula de 5 + 4 tarjetas.
- **Puzzle:** las bandejas admiten hasta 6 piezas por lado.
- **En la vía:** el tren se coloca más a la derecha si es largo, para que se vea entero.

## 11. Estación intermedia con viajeros

- A mitad de la vía, el tren frena solo y para en un andén.
- En el andén esperan 4 viajeros: animales del mundo actual, en pequeño.
- El niño los arrastra hasta el vagón. Si los suelta cerca, suben de un salto: +1 moneda y estrellas. Si no, vuelven a su sitio.
- Pista a los 5 s sin moverse: un viajero se balancea y aparece una flecha hacia el vagón.
- Con todos dentro: silbato y el botón de avanzar late para seguir.
- Los viajeros asoman la cabeza por el vagón durante el resto del viaje.
- Al llegar a la estación final bajan y dan +5 monedas.

## 12. Taller de pintura y pegatinas

- Pantalla nueva entre montar y la vía. El botón verde grande lleva a la vía, así que se puede saltar con un toque.
- **Botes de pintura:** 9 colores y una goma.
  - Se toca un bote y luego una pieza del tren, y esa pieza cambia de color con salpicaduras.
  - En las ruedas cambia el tapacubos y la llanta.
  - La goma devuelve a la pieza su color original.
- **Pegatinas:** estrella, rayo, corazón, llama, ojos y sonrisa.
  - Se arrastran encima del tren y se quedan pegadas a la pieza donde se sueltan.
  - Arrastrar una fuera del tren la quita.
  - Máximo 10; al pasar de 10 se va la más antigua.
- **Guardado:** se guarda por tren y se ve en todas partes (inicio, garaje, vía, limpieza).
- **Formato:** `custom[trainId] = { colors: { piezaId: color }, stickers: [{ kind, piece, x, y }] }`. Al cargar se valida: solo colores de la paleta, pegatinas conocidas y piezas que existen.

## 13. Economía

Monedas aproximadas por partida:

| Origen | Monedas |
|---|---|
| Montar | 5 |
| Vía (tope 54; normalmente 35–45) | 35–45 |
| Animales saltados | 3–6 |
| Coches aplastados | 2–5 |
| Viajeros | 4 + 5 |
| Jefe | 10 |
| Globos | hasta 8 |
| Limpiar | 5 |
| **Total** | **unas 75–95** |

Los precios de los trenes actuales no cambian.

## 14. Arquitectura

Módulos nuevos:

- `js/worlds.js`: datos y paisaje de cada mundo.
- `js/animals.js`: tabla y dibujo de animales.
- `js/boss.js`: lógica pura del jefe y su dibujo.
- `js/party.js`: globos y fuegos artificiales.
- `js/passengers.js`: viajeros de la estación.
- `js/scenes/paint.js`: el taller.

Módulos que cambian:

- `track.js`: patrones y zonas reservadas.
- `fx.js`: explosión, fuego, humo y textos.
- `audio.js`: sonidos nuevos.
- `draw.js`: objetos nuevos e iconos.
- `drawTrain.js`: formas nuevas, colores personalizados y pegatinas.
- `trains.js`: los trenes nuevos.
- `save.js`: guarda el mundo y la personalización.
- `scenes/run.js`: orquesta los modos conducir, embarcar y fiesta.
- `scenes/build.js`, `scenes/garage.js` y `sw.js`.

La lógica pura tiene pruebas con `node --test`:

- generador de la vía;
- jefe;
- globos;
- viajeros;
- pegatinas y colores;
- rotación de mundos;
- validación del guardado;
- invariantes de los trenes.

## 15. Orden de entrega

Cada fase se prueba en el navegador, en tamaño iPhone y tablet, y se sube a la web al terminarla:

1. Vía larga, explosiones, barriles, animales y bocina.
2. Aplastar coches, turbo y fiesta de globos.
3. Jefe final y mundos.
4. Trenes nuevos de 10 y 12 piezas.
5. Estación con viajeros.
6. Taller de pintura y pegatinas.
