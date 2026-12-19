# Monster Tren

Juego web para niños pequeños: trenes con ruedas gigantes. Se juega en Safari del iPhone o del iPad, en horizontal, sin anuncios.

Cada partida tiene tres fases:

1. **Montar el tren:** arrastrar las piezas a la silueta.
2. **La vía:** avanzar y saltar, romper cajas y recoger monedas.
3. **Limpiar el tren** con una pistola de agua.

Con las monedas se desbloquean trenes nuevos en el garaje.

Está hecho con HTML, JavaScript y Canvas, sin librerías ni compilación.

## Jugar en el ordenador

```powershell
npm run serve
```

Abrir `http://localhost:8080`. Para probarlo en el móvil, abrir `http://<IP del ordenador>:8080` con el móvil en la misma red.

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
