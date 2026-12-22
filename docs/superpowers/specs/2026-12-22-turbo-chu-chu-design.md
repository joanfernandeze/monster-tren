# Turbo Chu Chu: de juego casero a app de Google Play

Fecha: 2026-12-22. Encargo: «haz un plan y ejecútalo». Decisiones del usuario al final.

## Para quién y qué promete

Niños de 3 a 7 años que aún no leen, y sus padres. Un tren monster truck recorre una aventura en la
que cada parada es un juego distinto. Se aprende jugando: contar, formas, colores, tamaños, series y
orientación en el espacio. Gratis, sin anuncios, sin cuentas y sin conexión.

## Auditoría del juego de partida

| Tema | Qué pasa | Qué se hace |
| --- | --- | --- |
| Fluidez | Cada objeto se dibuja y se contornea (12 copias de su silueta) en cada fotograma; los lienzos de apoyo se borran enteros cada vez | Los dibujos con contorno se guardan ya hechos (caché) y solo se copian; resolución que se adapta |
| Freno automático | Mide solo el tiempo de JavaScript; la pantalla (GPU) no cuenta, así que en el móvil no salta | Medir el tiempo real entre fotogramas |
| Variedad | 24 vías, todas la misma pantalla del tren | Campaña con 4 pantallas que se alternan |
| Claridad | Botones sin texto; nadie explica qué hacer; sin pausa ni salida en mitad de una partida | Texto y voz en los botones, cartel de «cómo se juega» con una mano que lo enseña, pausa en todas las pantallas |
| Voces | Voz del sistema, robótica y distinta en cada móvil | Frases grabadas dentro del juego |
| Tienda | Tres trenes recuerdan a personajes con marca; el nombre choca con «Monster Train» | Héroes originales y nombre nuevo |
| Padres | No hay zona de padres, ni privacidad, ni idioma | Zona de padres con candado |

## Campaña

8 mundos con 4 misiones cada uno (32). En cada mundo salen las cuatro pantallas, siempre en este
orden, así que nunca se repite la misma dos veces seguidas:

1. **Tren** (`run`): la de siempre, con jefe al final. En los mundos pares, además, carrera.
2. **Cañón de galletas** (`cookie`): monstruitos con hambre; cada boca pide una forma, color o tamaño.
3. **Números** (`numbers`): el Tren de los Números.
4. **Constructor de vías** (`rails`): poner o girar los trozos de vía que faltan para que pase el tren.

Cada misión da hasta 3 estrellas: terminarla, hacerlo bien y encontrar el huevo dorado. Nunca se
pierde: un fallo da una pista y se vuelve a intentar.

**Partidas guardadas.** Las estrellas viejas (24 vías, 3 por mundo) pasan a la misión de tren de su
mundo. Lo que ya estaba abierto sigue abierto (`reach`), sin dar por hechas las pantallas nuevas.

## Pantalla nueva 1: Cañón de galletas

El tren lleva un cañón cargado con una galleta gigante. A la derecha, tres monstruitos con la boca
abierta. El niño toca al que le toca esa galleta; el cañón apunta y dispara. Si acierta, el monstruo
mastica, eructa confeti y se va contento. Si no, la escupe («¡Puaj!») y se intenta otra vez.
Se alimenta en vez de disparar a nadie: da más risa y evita problemas de edad en la tienda.

Retos, de más fácil a más difícil: color, forma, tamaño, forma y color a la vez, mezclar colores,
sombra y serie (rojo, azul, rojo, ¿?). 8 disparos por misión.

## Pantalla nueva 2: Constructor de vías

Vista desde arriba. El tren está en su estación y falta un trozo de camino. Dos maneras de jugar:
arrastrar la pieza que falta a su hueco, o tocar piezas para girarlas. Cuando el camino está completo,
el tren sale y lo recorre recogiendo monedas. 3 puzles por misión, cada vez un poco mayores.

## Menús y explicaciones

- Inicio con un botón enorme de **Jugar** y, más pequeños, **Trenes**, **Cromos** y **Padres**, todos con texto.
- Cada misión empieza con un cartel: qué hay que hacer, dicho en voz alta, y una mano que lo enseña.
- Botón de pausa en todas las misiones: seguir, repetir, ayuda y mapa. En Android, el botón de atrás hace lo mismo.

## Voces e idiomas

El texto en español es la clave; `tr()` devuelve la traducción. `speak()` busca el audio grabado de
esa frase y, si no existe, usa la voz del aparato. Una prueba comprueba que toda frase que se dice o
se escribe tiene traducción al inglés y audio en los dos idiomas.

## Zona de padres

Con candado (una multiplicación). Idioma, volumen de música, efectos y voz, qué ha aprendido el niño,
descansos, borrar progreso, privacidad, licencias y «Invítame a un café».

## Apoyo voluntario

Solo en la app de Android, con el sistema de pago de Google, y solo dentro de la zona de padres. Tres
importes y un detalle de agradecimiento en cada uno; el mayor regala un tren. En el resto del juego no
se enseña nada que se pague. Al reinstalar, se recupera.

## App de Android

Aplicación propia y pequeña (Kotlin) que lleva el juego dentro, sin conexión y sin permisos salvo el de
los pagos. API 36, Play Billing 8 o superior, pantalla completa apaisada.

## Orden de trabajo

1. Fluidez.
2. Cimientos: idioma, voces, pausa y cartel de ayuda.
3. Campaña y paso de partidas guardadas.
4. Cañón de galletas.
5. Constructor de vías.
6. Menús, héroes originales y nombre nuevo.
7. Zona de padres y apoyo.
8. App de Android, probada en emulador.
9. Ficha de la tienda, privacidad y guía de publicación.
10. Repaso final.

Cada bloque se prueba y se sube a GitHub por separado.

## Decisiones del usuario (2026-12-22)

Nombre «Turbo Chu Chu» («Turbo Choo Choo»); pago de Google para el apoyo; voz de IA natural; héroes
originales también en la web; español e inglés; ya tiene cuenta personal de Google Play Console.
