# Tren de los Números: diseño

Segundo juego dentro de Monster Tren. Sirve para que el niño (4 años) aprenda a reconocer los números, a contar y a sumar cantidades pequeñas, con su propio tren.

## Qué dice la investigación y qué hacen juegos parecidos

- Los niños aprenden el significado de cada número de uno en uno y en orden; pasar de "uno" a "cuatro" lleva casi un año. Por eso el juego empieza con 1-3 y sube despacio.
- Ver cantidades pequeñas de golpe (sin contar) ayuda a entender cuántos son. Por eso los objetos se colocan en filas de cinco, como en un marco de diez.
- Lo que más ayuda es hablar de conjuntos de 4 a 10 cosas, y oír el nombre del número junto a la cifra y la cantidad. Por eso todo se dice en voz alta.
- Juegos como Endless Numbers evitan los fallos con castigo. Lola's Math Train mezcla trenes y números (es comercial; no se copia nada de él).
- Las revisiones de juegos infantiles echan en falta una explicación de por qué una respuesta está mal. Por eso, al fallar, el juego dice qué número se eligió y luego cuenta con el niño.

## Cómo se juega

- En el inicio hay un botón nuevo, "123", que lleva a **Mis números**. Ahí se ven los números del 1 al 20: los aprendidos, en color con una estrella. Al tocar uno se oye su nombre y se ven sus puntos. Un botón verde empieza el viaje.
- **El viaje**: el tren del niño (con su pintura y su gorro) avanza por la vía de un mundo. Encuentra 8 huecos y después llega a la estación.
- En cada hueco, el tren frena y arriba aparece la pregunta, que se dice en voz alta. Encima del hueco flotan 3 piedras con números.
- **Si acierta**, la piedra se convierte en un puente, el tren cruza y gana monedas: 3 si acierta a la primera y 1 si no.
- **Si falla**:
  1. El juego dice qué número ha elegido ("Ese es el cinco").
  2. La piedra hace de tabla, el tren se sube y se cae al hueco, con un final distinto según el hueco.
  3. Después lo rescata un helicóptero (o unos globos).
  4. La pregunta se repite con ayuda: sin la piedra fallada y contando juntos en voz alta. Nunca se queda atascado.
- **Al llegar a la estación**: fiesta, 10 monedas, y se anuncian los números aprendidos en ese viaje.
- Las monedas son las mismas del otro juego y sirven para comprar trenes.

## Tipos de pregunta

| Tipo | Qué se ve | Qué se oye |
|---|---|---|
| Buscar | un altavoz grande | "¿Dónde está el cuatro?" |
| Contar | animales en filas de cinco | "¿Cuántas vacas hay?" |
| Qué va después | vagones con números y uno con "?" | "Uno, dos, tres... ¿y después?" |
| Sumar | dos grupos de animales, con su número debajo | "Dos vacas y una más, ¿cuántas son?" |

Las piedras falsas son:
- en contar, sumar y "qué va después": números cercanos (±1, ±2), para que haga falta contar;
- en buscar: al principio, números que se parecen poco; después, los que se confunden (6 y 9, 2 y 5, 1 y 7, 3 y 13...).

## Dificultad que sube y baja, pero cada vez más alta

- Hay una **habilidad** guardada que sube con cada acierto a la primera (+0,34) y baja con cada fallo (−0,5). Su parte entera es el nivel.
- Niveles, con los tipos de pregunta que se van añadiendo:

| Nivel | Números | Tipos de pregunta |
|---|---|---|
| 0 | 1-3 | buscar y contar |
| 1 | 1-5 | buscar y contar |
| 2 | 1-5 | se añade "qué va después" |
| 3 | 1-6 | se añade sumar (hasta 4) |
| 4 | 1-8 | |
| 5 | 1-10 | |
| 6 | 1-10 | sumas hasta 10 |
| 7 | 1-12 | |
| 8 | 1-15 | |
| 9 | 1-20 | |

- Hay más límites:
  - nunca hay más de 10 cosas para contar;
  - desde el nivel 7, buscar y "qué va después" llegan más alto que contar y sumar.
- Cada viaje sigue una ola sobre el nivel: −2, −1, 0, −1, 0, +1, −1, +1. Empieza fácil, sube, descansa y acaba con un reto.
- Al elegir el número, pesan más:
  - los que el nivel acaba de abrir;
  - los menos sabidos.
- Nunca sale dos veces seguidas el mismo número.
- Un número está **aprendido** cuando se ha acertado 3 veces a la primera.

## Los 12 finales al caer

| Hueco | Qué pasa |
|---|---|
| Volcán | explota y el tren sale disparado; vuelve negro de hollín |
| Mar | se hunde y una ballena lo saca con su chorro |
| Barro | se hunde y sale lleno de barro |
| Nieve | se hunde y sale blanco de nieve |
| Gelatina | bota y bota |
| Nubes | cae al cielo y vuelve con globos |
| Telaraña | bota en la tela; la araña saluda |
| Pajar | sale lleno de paja y vuelan plumas |
| Tarta | sale cubierto de nata, con una cereza encima |
| Piscina de bolas | saltan bolas de colores |
| Miel | se queda pegado; zumban abejas |
| Baño de burbujas | salen burbujas y un patito de goma |

- En cada viaje, los huecos salen sin repetirse.
- Las manchas del tren se quitan al acertar.
- Las caídas son cortas y graciosas. Acertar se celebra más (monedas, puente, el número en la barra de arriba), para que no le compense fallar a propósito.

## Álbum

Se añaden 5 cromos, hasta 30:
- primer viaje de números;
- aprender del 1 al 5;
- aprender del 1 al 10;
- aprender del 1 al 20;
- 10 aciertos seguidos.

## Código

- `js/counting.js`: lógica pura y probada.
  - Niveles y nombres de los números.
  - Cómo se genera cada pregunta y sus piedras falsas.
  - Los 12 finales (solo datos).
- `js/save.js`: `state.count = { skill, nums, trips, streak, best }`, con su validación, y `answerNumber`.
- `js/drawNumbers.js`: dibujo de las piedras con número, los huecos, el helicóptero y el panel de la pregunta.
- `js/scenes/numhome.js` (Mis números) y `js/scenes/numbers.js` (el viaje).
- El inicio tiene el botón "123". El álbum acepta a qué pantalla volver.
