# Cómo se graban las voces

Las frases salen del código (`js/phrases.js`), así que si cambia un texto hay que grabar esa frase otra vez. El juego las busca en `voices/idioma/huella.mp3`; la huella depende del texto.

1. `node tools/voices/frases.mjs CARPETA` escribe `frases-es.json` y `frases-en.json`.
2. Inglés: `kokoro_voz.py` con la voz `af_heart` ([Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), licencia Apache 2.0).
   Español de España: `chatterbox_espana.py` ([Chatterbox es-es](https://huggingface.co/ResembleAI/Chatterbox-Multilingual-es-es), licencia MIT). Graba 16 frases a la vez: unos 15 minutos para todas con una tarjeta de 6 GB. La versión general (`chatterbox_voz.py`) habla con acento latino.
   Después, `acento.py` escucha los sonidos y apunta las «z» y «c» que han salido como «s», para repetirlas.
3. `acolchar.py` prepara una copia para el reconocedor de voz de Windows, y `escuchar.ps1` apunta qué frase entiende en cada grabación y dónde acaba.
4. `recortar.py` corta lo que sobra detrás y deja en `repetir.txt` las que no se han entendido. Esas se vuelven a grabar con otra semilla (último argumento de `chatterbox_voz.py`) y se repite desde el paso 3.
   El reconocedor no conoce «¡Puaj!» y a veces rechaza frases que están bien: antes de repetirlas, conviene escuchar solo lo que va detrás.
5. `ritmo.py` frena las grabaciones sin cambiar el tono. La velocidad elegida para el español es `6 0.92`: todas un 8 % más lentas, y más las que pasan de 6 sílabas por segundo.
6. `node tools/voices/empaquetar.mjs es CARPETA_WAV en CARPETA_WAV` hace los mp3 y actualiza `js/voicelist.js`.

`tests/voces.test.js` avisa si alguna frase del juego se ha quedado sin grabar.

Si se vuelve a grabar una frase sin cambiar su texto, hay que subir el número de `VOICES` en `sw.js`; si no, los aparatos que ya la tengan guardada seguirán con la antigua.
