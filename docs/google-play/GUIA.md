# Cómo publicar Turbo Chu Chu en Google Play

Todo lo que hay que copiar y pegar está en esta carpeta. Los pasos marcados con **(tú)** solo los puedes hacer tú, porque piden tu cuenta, tu contraseña o tus datos.

La versión 1.0 sale **con «Invítame a un café»**, que se paga con Google Play (decidido el 22 de diciembre de 2026).

## Antes de empezar: tres cosas que saber

1. **Tu dirección será pública.** Google enseña en la ficha de cualquier app tu nombre legal, tu país y el correo de contacto. Como esta cobra algo, enseña también tu [**dirección completa**](https://support.google.com/googleplay/android-developer/answer/13628312). Según cuentan otros creadores, después ya no se puede quitar; Google no lo aclara. Si cambias de idea antes de subirla, `node tools/firmar.mjs --sin-cafes` prepara la versión sin pagos.
2. **Si eres «comerciante».** [Google obliga a contestarlo](https://support.google.com/googleplay/android-developer/answer/17594752): las cuentas nuevas al crearlas, y las que ya existen antes del 1 de febrero de 2027. Un pasatiempo sin ánimo de lucro normalmente no lo es; vender algo dentro de la app es una de las señales de que sí. Si dices que sí, desde el 1 de marzo de 2027 se verán tu dirección y tu **teléfono** en todo el mundo, y tu nombre saldrá como vendedor. Se puede cambiar después. Es una declaración legal: si dudas, pregunta a una gestoría, también por los impuestos de lo que cobres.
3. **El nombre.** Busca «Turbo Chu Chu» y «Turbo Choo Choo» en Google Play y en el [registro de marcas europeo](https://www.tmdn.org/tmview/). El nombre se puede cambiar después; el identificador interno (`io.github.joanfernandeze.turbochuchu`), no.

## 1. Crear tu clave y el archivo para subir (tú, 3 minutos)

En la carpeta del proyecto:

```powershell
npm run firmar
```

Pide una contraseña nueva (al escribirla no se ve nada), crea la clave en la carpeta `turbo-chu-chu-claves` de tu usuario y deja el archivo para subir en `salida\turbo-chu-chu-1.0.aab`.

Haz una copia de la carpeta de la clave y no la compartas: dentro está la contraseña.

## 2. Crear la app en Play Console (tú)

[Play Console](https://play.google.com/console) → Crear aplicación:

| Pregunta | Respuesta |
| --- | --- |
| Nombre | Turbo Chu Chu: tren y números |
| Nombre del paquete | `io.github.joanfernandeze.turbochuchu` (exacto: no se puede cambiar) |
| Idioma predeterminado | Español (España) |
| Aplicación o juego | Juego |
| Gratis o de pago | Gratis (después no se puede pasar a de pago) |

## 3. Primera subida: prueba interna (tú)

Va antes que los cafés porque [Google no deja crear productos](https://developer.android.com/google/play/billing/getting-ready) hasta que has subido la app con su sistema de pagos. Se puede hacer [sin tener la ficha terminada](https://support.google.com/googleplay/android-developer/answer/9845334).

1. Pruebas → Prueba interna → Crear versión y sube el archivo `.aab` que ha quedado en `salida`.
2. Si te propone la firma de apps de Google Play, acéptala: Google guarda la clave definitiva y la tuya solo sirve para subir.
3. En la pestaña Testers, crea una lista con tu correo y publica la versión. Pon solo a quien vaya a probar los pagos o el juego en casa: [quien acepta la prueba interna no recibe la cerrada](https://support.google.com/googleplay/android-developer/answer/9845334), así que **las 12 personas del paso 7 no van aquí**.
4. Copia el enlace de esa misma pestaña, ábrelo en un móvil Android con la cuenta de Google de la lista, acepta e instala el juego. La primera vez el enlace puede tardar unas horas en funcionar, y el juego no sale en el buscador de Google Play. Juega un rato con tu hijo: es la primera vez que se prueba en un móvil de verdad.

## 4. Los tres cafés (tú)

Hace falta un perfil de pagos (Play Console lo pide la primera vez, con tus datos y tu cuenta bancaria). Después, en [Monetizar con Play → Productos → Productos únicos](https://support.google.com/googleplay/android-developer/answer/16430488), crea estos tres con **exactamente** estos identificadores (sin eñes ni tildes; no se pueden cambiar ni reutilizar). Los precios son una propuesta:

| Identificador | Nombre | Regalo | Precio |
| --- | --- | --- | --- |
| `cafe_pequeno` | Un cafelito | Gorro de oro para todos los trenes | 1,99 € |
| `cafe_grande` | Un café con leche | Gorro de oro y pegatinas brillantes | 4,99 € |
| `cafe_merienda` | Café y merienda | Todo lo anterior y el Tren cafetero | 9,99 € |

En la segunda pantalla, «Disponibilidad y precios», pon lo mismo en los tres:

- **ID de opción de compra:** `compra`. El juego no lo usa, vale cualquiera.
- **Tipo de compra:** Comprar.
- **Etiquetas** y **Opciones avanzadas:** sin tocar. No actives la compra de varias unidades.
- **Países y precio:** todos los países, y el precio de la tabla. Comprueba que en la fila de España queda ese precio; si no, corrígelo con el lápiz.
- Pulsa **Activar**. Sin activar, el café no sale en el juego.

Lo que se vende es el gorro, las pegatinas o el tren, así que en la descripción de cada producto pon el regalo y no uses la palabra «donación»: para Google es una [compra digital normal](https://support.google.com/googleplay/android-developer/answer/10281818), porque da algo a cambio.

Son productos que no se gastan: se compran una vez y se recuperan solos al cambiar de móvil con la misma cuenta. No se comparten con la [biblioteca familiar](https://support.google.com/googleplay/answer/7007852). Google se queda una [comisión](https://support.google.com/googleplay/android-developer/answer/112622) de cada pago. Hasta que existan, la zona de padres dirá que no se puede conectar con Google Play.

Para probarlos sin pagar: añade tu correo en Configuración → [Prueba de licencias](https://support.google.com/googleplay/android-developer/answer/6062777). Después, en el móvil con la prueba interna, abre la zona de padres → Apoyar y compra uno. Antes de aceptar, comprueba que la forma de pago que sale es una **tarjeta de prueba**; si sale tu tarjeta, cancela.

## 5. Ficha de la tienda

En Play Console, con la app abierta: **[Aumentar usuarios → Presencia en Google Play Store](https://support.google.com/googleplay/android-developer/answer/9859152) → Ficha de Play Store principal**.

- Textos: [es/ficha.md](es/ficha.md).
- Icono: `icono-512.png`.
- Gráfico de funciones: `es/cabecera-1024x500.png` y `en/cabecera-1024x500.png`.
- Capturas de teléfono: `movil-1` a `movil-6` de cada idioma.
- Capturas de tablet de 7 y de 10 pulgadas: `tablet-1` a `tablet-6` en los dos sitios.
- Inglés: en esa misma página, [Gestionar traducciones](https://support.google.com/googleplay/android-developer/answer/9844778) → Seleccionar idiomas → Inglés (Estados Unidos) → Aplicar y guardar. Textos en [en/ficha.md](en/ficha.md) e imágenes en la carpeta `en`.

En **Presencia en Google Play Store → Configuración de la tienda**:

- Categoría: Juegos → Educativos.
- Correo de contacto: **será público**. Mejor uno creado para el juego que el personal o el del trabajo.

## 6. Contenido de la aplicación

En **[Monitorizar y mejorar → Política y programas → Contenido de la aplicación](https://support.google.com/googleplay/android-developer/answer/9859455)**.

| Apartado | Respuesta |
| --- | --- |
| Política de privacidad | `https://joanfernandeze.github.io/monster-tren/privacidad.html` |
| Anuncios | No contiene anuncios |
| Acceso a la app | Todo está disponible sin acceso especial. La zona de padres se abre resolviendo una multiplicación |
| Público objetivo | «5 años o menos» y «De 6 a 8 años». Ningún grupo más |
| ¿Usa el ID de publicidad? | No |
| Aplicaciones gubernamentales | No |
| Funciones financieras | «Mi aplicación no proporciona funciones financieras» |
| Salud | «Mi aplicación no proporciona funciones de salud» |

**Clasificación por edades (cuestionario IARC).** Categoría: juego. A «No»: sexo, lenguaje, drogas, apuestas, contacto entre usuarios y compartir la ubicación. Y dos cosas que sí hay que contar:
- **Violencia de dibujos animados: sí, leve.** El tren salta encima de los jefes (un oso, un gorila, un muñeco de nieve...), que le tiran cocos o bolas de nieve; también aplasta coches vacíos y rompe cajas. Si la pregunta es sobre violencia en general, contesta que sí y elige siempre lo más suave: personajes de fantasía, sin sangre, sin heridas y nada realista. Contestar que no y que Google vea lo contrario puede costar la retirada de la app.
- Si pregunta por compras digitales: **Sí** (los cafés). Si pregunta por premios al azar comprados con dinero, **No**: los cofres no se compran.

**Seguridad de los datos.** ¿La app recoge o comparte datos de los usuarios? **No.** El progreso se queda en el aparato, y eso no cuenta como recogida. Del pago se encarga Google, y la app nunca ve la tarjeta. Google también pregunta por el historial de compras: el juego solo mira en el propio aparato qué regalo toca y no lo envía a ningún sitio.

## 7. Prueba cerrada con 12 personas

Las cuentas personales creadas después del 13 de noviembre de 2023 tienen que pasar esta prueba. Si la tuya es anterior, puedes ir directamente al paso 8.

1. Pruebas → Prueba cerrada → crear versión y elegir el último archivo que subiste a la prueba interna. La prueba interna no cuenta para los 14 días: tiene que ser la cerrada.
2. Haz una lista con los correos de **al menos 12 personas** con Android (mejor 15, por si alguna se cae) y envíales el enlace de la pestaña Testers. Los cafés les cobrarían de verdad, salvo que añadas su correo a la prueba de licencias (paso 4): avísales.
3. Tienen que aceptar y seguir apuntadas **14 días seguidos**. Pídeles que jueguen algún rato y que te cuenten algo: Google pregunta después qué has aprendido.
4. Pasados los 14 días, en el Panel, «Solicitar acceso a producción».

Mensaje para copiar:

> ¡Hola! He hecho un juego de trenes para niños pequeños y Google me pide 12 personas que lo prueben 14 días antes de publicarlo. ¿Me ayudas? Solo hay que tocar este enlace con tu móvil Android, aceptar e instalarlo: [ENLACE]. No lo desinstales en dos semanas y, si puedes, juega un ratito y dime qué te parece. ¡Gracias!

## 8. Publicar

Producción → crear versión → usar la misma versión de la prueba → países → enviar a revisión. Suele tardar hasta 7 días, a veces más si es una app para niños.

## Para las actualizaciones

1. En `android/app/build.gradle.kts`, `versionCode` sube de uno en uno (2, 3...) y `versionName` es el número que se ve (1.0.1, 1.1...). La 1.0.1 ya está puesta.
2. `npm run firmar` otra vez. Usa la clave que ya tienes, sin pedirte la contraseña, y deja el archivo en `salida`.
3. Pruebas → Prueba interna → **Crear versión**, sube el archivo nuevo, y Siguiente → Guardar y publicar. No hay que tocar los testers ni los cafés.
4. En la tablet o el móvil se actualiza solo desde Google Play; puede tardar un rato.

## Dónde lo dice Google

- [Imágenes de la ficha](https://support.google.com/googleplay/android-developer/answer/9866151)
- [Prueba cerrada de las cuentas personales nuevas](https://support.google.com/googleplay/android-developer/answer/14151465)
- [Apps para familias](https://support.google.com/googleplay/android-developer/answer/9893335) y [público objetivo](https://support.google.com/googleplay/android-developer/answer/9867159)
- [Seguridad de los datos](https://support.google.com/googleplay/android-developer/answer/10787469)
- [Qué datos tuyos se ven en la tienda](https://support.google.com/googleplay/android-developer/answer/13634081)
- [Aprobado por profesores](https://support.google.com/googleplay/android-developer/answer/10075896): un sello de calidad. Al publicar, Google pone en la cola de revisión las apps para niños que cumplen; no hay que pedirlo
- [Pagos](https://support.google.com/googleplay/android-developer/answer/9858738)
