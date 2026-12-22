# Cómo publicar Turbo Chu Chu en Google Play

Todo lo que hay que copiar y pegar está en esta carpeta. Los pasos marcados con **(tú)** solo los puedes hacer tú, porque piden tu cuenta, tu contraseña o tus datos.

## Antes de empezar: tres cosas que decidir

1. **Con cafés o sin cafés.** Google enseña en la ficha de cualquier app tu nombre legal, tu país y el correo de contacto. Si la app cobra algo, aunque sea un café voluntario, enseña también tu [**dirección completa**](https://support.google.com/googleplay/android-developer/answer/13628312). Según cuentan otros creadores, después ya no se puede quitar; Google no lo aclara. El juego se puede preparar de las dos formas (paso 1), y los cafés se pueden añadir más adelante en una actualización.
2. **Si eres «comerciante».** [Google obliga a contestarlo](https://support.google.com/googleplay/android-developer/answer/17594752): las cuentas nuevas al crearlas, y las que ya existen antes del 1 de febrero de 2027. Un pasatiempo sin ánimo de lucro normalmente no lo es; vender algo dentro de la app es una de las señales de que sí. Si dices que sí, desde el 1 de marzo de 2027 se verán tu dirección y tu **teléfono** en todo el mundo, y tu nombre saldrá como vendedor. Se puede cambiar después. Es una declaración legal: si dudas, pregunta a una gestoría, también por los impuestos de lo que cobres.
3. **El nombre.** Busca «Turbo Chu Chu» y «Turbo Choo Choo» en Google Play y en el [registro de marcas europeo](https://www.tmdn.org/tmview/). El nombre se puede cambiar después; el identificador interno (`io.github.joanfernandeze.turbochuchu`), no.

## 1. Crear tu clave y el archivo para subir (tú, 3 minutos)

En la carpeta del proyecto:

```powershell
npm run firmar
```

Pide una contraseña nueva, crea la clave en la carpeta `turbo-chu-chu-claves` de tu usuario y pregunta si quieres los cafés:

- **Con cafés:** deja `salida\turbo-chu-chu-1.0.aab`.
- **Sin cafés:** deja `salida\turbo-chu-chu-1.0-sin-cafes.aab`. No aparece «Apoyar» en la zona de padres, y la app no lleva el sistema de pagos ni pide ningún permiso, ni siquiera el de internet.

Haz una copia de la carpeta de la clave y no la compartas: dentro está la contraseña.

## 2. Crear la app en Play Console (tú)

[Play Console](https://play.google.com/console) → Crear aplicación:

| Pregunta | Respuesta |
| --- | --- |
| Nombre | Turbo Chu Chu: tren y números |
| Idioma predeterminado | Español (España) |
| Aplicación o juego | Juego |
| Gratis o de pago | Gratis (después no se puede pasar a de pago) |

## 3. Ficha de la tienda

- Textos: [es/ficha.md](es/ficha.md) y, añadiendo la traducción «Inglés (Estados Unidos)», [en/ficha.md](en/ficha.md).
- Si la versión lleva cafés, añade a la descripción el párrafo que hay al final de cada ficha.
- Icono: `icono-512.png`.
- Gráfico de funciones: `es/cabecera-1024x500.png` y `en/cabecera-1024x500.png`.
- Capturas de teléfono: `movil-1` a `movil-6` de cada idioma.
- Capturas de tablet de 7 y de 10 pulgadas: `tablet-1` a `tablet-6` en los dos sitios.
- Categoría: Juegos → Educativos.
- Correo de contacto: **será público**. Mejor uno creado para el juego que el personal o el del trabajo.

## 4. Contenido de la aplicación

| Apartado | Respuesta |
| --- | --- |
| Política de privacidad | `https://joanfernandeze.github.io/monster-tren/privacidad.html` |
| Anuncios | No contiene anuncios |
| Acceso a la app | Todo está disponible sin acceso especial. La zona de padres se abre resolviendo una multiplicación |
| Público objetivo | «5 años o menos» y «De 6 a 8 años». Ningún grupo más |
| ¿Usa el ID de publicidad? | No |
| App de noticias, de salud, financiera o de un gobierno | No |

**Clasificación por edades (cuestionario IARC).** Categoría: juego. Todo a «No» (violencia, miedo, sexo, lenguaje, drogas, apuestas, contacto entre usuarios, compartir la ubicación), con dos matices:
- Si preguntan por violencia de dibujos: el tren aplasta coches vacíos y rompe cajas; nadie sufre daño.
- Si pregunta por compras digitales: Sí, solo si la versión lleva cafés.

**Seguridad de los datos.** ¿La app recoge o comparte datos de los usuarios? **No.** El progreso se queda en el aparato, y eso no cuenta como recogida. Del pago se encarga Google, y la app nunca ve la tarjeta. Google también pregunta por el historial de compras: el juego solo mira en el propio aparato qué regalo toca y no lo envía a ningún sitio.

## 5. «Invítame a un café» (tú, solo si has elegido la versión con cafés)

Hace falta un perfil de pagos (Play Console lo pide la primera vez, con tus datos y tu cuenta bancaria). Después, en Monetizar → Productos → Productos de un solo pago, crea estos tres con **exactamente** estos identificadores. Los precios son una propuesta:

| Identificador | Nombre | Regalo | Precio |
| --- | --- | --- | --- |
| `cafe_pequeno` | Un cafelito | Gorro de oro para todos los trenes | 1,99 € |
| `cafe_grande` | Un café con leche | Gorro de oro y pegatinas brillantes | 4,99 € |
| `cafe_merienda` | Café y merienda | Todo lo anterior y el Tren cafetero | 9,99 € |

Lo que se vende es el gorro, las pegatinas o el tren, así que en la descripción de cada producto pon el regalo y no uses la palabra «donación»: para Google es una [compra digital normal](https://support.google.com/googleplay/android-developer/answer/10281818), porque da algo a cambio.

Son productos que no se gastan: se compran una vez y se recuperan solos al cambiar de móvil con la misma cuenta. No se comparten con la [biblioteca familiar](https://support.google.com/googleplay/answer/7007852). Google se queda una [comisión](https://support.google.com/googleplay/android-developer/answer/112622) de cada pago. Hasta que existan, la zona de padres dirá que no se puede conectar con Google Play.

Para probarlos sin pagar: Play Console → Configuración → Prueba de licencias, y añade tu correo.

## 6. Prueba cerrada con 12 personas

Las cuentas personales creadas después del 13 de noviembre de 2023 tienen que pasar esta prueba. Si la tuya es anterior, puedes ir directamente al paso 7.

1. Pruebas → Prueba cerrada → crear versión y subir el `.aab`.
2. Haz una lista con los correos de **al menos 12 personas** con Android (mejor 15, por si alguna se cae) y envíales el enlace de participación.
3. Tienen que aceptar y seguir apuntadas **14 días seguidos**. Pídeles que jueguen algún rato y que te cuenten algo: Google pregunta después qué has aprendido.
4. Pasados los 14 días, en el Panel, «Solicitar acceso a producción».

Mensaje para copiar:

> ¡Hola! He hecho un juego de trenes para niños pequeños y Google me pide 12 personas que lo prueben 14 días antes de publicarlo. ¿Me ayudas? Solo hay que tocar este enlace con tu móvil Android, aceptar e instalarlo: [ENLACE]. No lo desinstales en dos semanas y, si puedes, juega un ratito y dime qué te parece. ¡Gracias!

## 7. Publicar

Producción → crear versión → usar la misma versión de la prueba → países → enviar a revisión. Suele tardar hasta 7 días, a veces más si es una app para niños.

## Para las actualizaciones

En `android/app/build.gradle.kts` sube `versionCode` de uno en uno (2, 3...) y cambia `versionName` (1.1...). Después, `npm run firmar` otra vez.

## Dónde lo dice Google

- [Imágenes de la ficha](https://support.google.com/googleplay/android-developer/answer/9866151)
- [Prueba cerrada de las cuentas personales nuevas](https://support.google.com/googleplay/android-developer/answer/14151465)
- [Apps para familias](https://support.google.com/googleplay/android-developer/answer/9893335) y [público objetivo](https://support.google.com/googleplay/android-developer/answer/9867159)
- [Seguridad de los datos](https://support.google.com/googleplay/android-developer/answer/10787469)
- [Qué datos tuyos se ven en la tienda](https://support.google.com/googleplay/android-developer/answer/13634081)
- [Aprobado por profesores](https://support.google.com/googleplay/android-developer/answer/10075896): un sello de calidad. Al publicar, Google pone en la cola de revisión las apps para niños que cumplen; no hay que pedirlo
- [Pagos](https://support.google.com/googleplay/android-developer/answer/9858738)
