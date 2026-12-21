# Monster Tren

Juego web para niños pequeños: trenes con ruedas gigantes. Se juega en Safari del iPhone o del iPad, en horizontal, sin anuncios.

Al pulsar jugar se abre el **mapa de vías**: 24 vías en los 8 mundos (3 por mundo), cada una un poco más difícil. Al terminar una se abre la siguiente.

- Cada vía da hasta 3 estrellas: llegar a la estación, cumplir la misión y encontrar el **huevo dorado** escondido (en el aire o en uno de los caminos del desvío).
- Con todas las estrellas de un mundo se gana su copa de oro.
- La vía del medio de cada mundo es una **carrera** contra otro tren, que va por una vía al fondo; si se llega antes a la meta, 15 monedas.

Cada partida tiene estas fases:

1. **Montar el tren:** arrastrar las piezas a la silueta (6, 8, 10 o 12 piezas).
2. **Taller:** pintar las piezas y pegarle pegatinas (se puede saltar con el botón verde).
3. **La vía:** el tren avanza solo; hay que saltar y tocar la bocina.
   - Hay que romper cajas, barriles y vallas (dos golpes), saltar animales, aplastar coches y recoger monedas.
   - A mitad de vía, se suben viajeros al vagón.
   - Cada mundo tiene su vía: campo, bosque, desierto, selva, bajo el mar, nieve, caramelo y el espacio.
   - Al final espera el **jefe del mundo**, cada uno con su truco: un camión monstruo, un oso que se tapa los ojos hasta oír la bocina, un cactus que saca los pinchos, un gorila que tira cocos, un cangrejo que anda de lado, un muñeco de nieve que tira bolas, una gominola que bota y un platillo volante. En la estación hay fiesta de globos.
   - **Obstáculos** que van apareciendo en el mapa: trampolín (saltando justo al rebotar se sube más), paso a nivel y puente levadizo (se abren con la bocina) y un cañón que dispara el tren por el aire.
   - **Superpoder:** cogiendo 3 estrellas se carga el botón del superpoder, distinto en cada tren (chorro de vapor, volar con globos o con cohete, imán de monedas, sirena que aparta todo...).
   - Al empezar, una **misión** que se dice en voz alta (romper cajas, saltar animales, aplastar coches, tocar la bocina...): si se cumple, 10 monedas más.
   - Dos **sorpresas** al azar: lluvia de monedas, un dinosaurio gigante que persigue al tren o un rato de noche con los faros encendidos.
   - Un **desvío**: el niño elige ir por el puente (sobre un río con peces y arcos de monedas) o por la cueva (oscura, con gemas que brillan).
4. **Túnel de lavado:** un cepillo gigante que se mueve con las flechas (o arrastrando el dedo) y frota el barro.
5. **Un minijuego** (cada partida uno distinto):
   - **Gasolinera:** arrastrar una manguera (rosa, azul o verde) al depósito y mantener el botón; al llenarse, el tren eructa anillos de humo de ese color.
   - **Carga el vagón:** una tolva suelta cosas desde arriba y hay que cazarlas con el vagón (las estrellas valen más).
   - **Cambio de ruedas:** un gato levanta el tren, las ruedas pinchadas se van rodando y hay que poner las nuevas.
6. **Cofre sorpresa:** se toca tres veces y trae un regalo nuevo: un gorro para el tren (fiesta, corona, vaquero, pirata, mago o bombero), una bocina (pato, trompeta, barco o payaso) o una pegatina (arcoíris, helado, pez o cohete). Los gorros y bocinas se cambian en el taller.

El **Tren de los Números** (botón "123" del inicio) es un segundo juego para aprender a contar:

- En **Mis números** se ven los números del 1 al 20; los aprendidos llevan estrella. Al tocar uno se oye su nombre y se ven sus puntos.
- En el viaje, el tren encuentra 8 huecos. En cada uno se pregunta en voz alta (buscar un número, contar animales, qué número va después o sumar dos grupos) y flotan 3 piedras con números.
- La piedra buena se convierte en puente. Con una falsa, el tren se cae al hueco, con 12 finales distintos (volcán, mar, barro, tarta, piscina de bolas...); lo rescatan y se vuelve a preguntar, contando juntos.
- Empieza con el 1, 2 y 3. Los números van subiendo con los aciertos y bajando un poco con los fallos, hasta el 20.
- Las monedas que gana sirven para comprar trenes.

El **álbum de cromos** (botón del libro en la pantalla de inicio) tiene 30 cromos que se ganan jugando: aplastar 50 coches, ganar a cada jefe, visitar los 8 mundos, encontrar huevos dorados, ganar carreras, conseguir todos los gorros... Tocando un cromo se dice qué hay que hacer y cuánto falta; al ganar uno nuevo, hay fiesta.

Con las monedas se desbloquean los 15 trenes del garaje: entre ellos un camión de bomberos con escalera, uno de la basura, una excavadora y tres de superhéroes inventados (araña, gigante verde y rayo, con poderes en la vía).

Tiene música propia (una canción para los menús, otra para la vía, que cambia en cada mundo, y otra para los minijuegos), que se puede apagar con el botón de la nota en la pantalla de inicio.

Se ve como un **cómic**: contorno negro grueso, tramas de puntos, sombras planas, rayas de velocidad con el turbo, rayos al aplastar algo y palabras como "¡CRUNCH!" en explosiones (ver `js/comic.js`). Si el móvil va lento, los contornos se simplifican solos.

Está hecho con HTML, JavaScript y Canvas, sin librerías ni compilación.

## Jugar en el ordenador

```powershell
npm run serve
```

Abrir `http://localhost:8081`. Para probarlo en el móvil, abrir `http://<IP del ordenador>:8081` con el móvil en la misma red.

## Pruebas

```powershell
npm test
```

## Publicación

Cada subida a la rama `main` publica el juego en GitHub Pages: el flujo `.github/workflows/pages.yml` pasa las pruebas, ejecuta `npm run build` y publica solo la carpeta `dist/`, que contiene únicamente los archivos del juego.

En la web publicada (HTTPS) el juego funciona sin conexión y se puede añadir a la pantalla de inicio con su icono: en Safari, Compartir → Añadir a pantalla de inicio.

## Documentación

- Diseño: `docs/superpowers/specs/2026-12-19-monster-tren-design.md`
- Plan de implementación: `docs/superpowers/plans/2026-12-19-monster-tren.md`
