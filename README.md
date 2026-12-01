# Ukelele Trainer — Fase 1: motor de audio

App web local estilo Yousician para ukelele (afinación G4-C4-E4-A4). Esta fase incluye el motor de audio y una pantalla de prueba de micrófono para comprobar que detecta bien tu ukelele antes de construir las lecciones y el modo canciones.

## Cómo arrancarla

Necesitas Node 18+ instalado.

```bash
npm install
npm run dev
```

Abre la dirección que aparece (http://localhost:5173) en **Chrome** y pulsa «Escuchar micrófono». El navegador solo da acceso al micrófono en `localhost` o en HTTPS.

## En el móvil

La app se publica sola en GitHub Pages con cada cambio en `main` (ver `.github/workflows/deploy.yml`). Ábrela desde el enlace https en Safari o Chrome, permite el micrófono y usa «Añadir a pantalla de inicio» para instalarla como app.

Alternativa sin servidor: `npm run build` genera `dist/index.html`, un único archivo que puedes abrir con doble clic en Chrome.

## Qué hay dentro

| Archivo | Qué hace |
|---|---|
| `src/audio/dsp.js` | Funciones puras: YIN (frecuencia fundamental), cromagrama FFT, plantillas y digitaciones de C, Am, F, G, D, Em, A, E7 |
| `src/audio/audioEngine.js` | Micrófono → AnalyserNode (FFT 8192) → afinador + detector de acordes con umbral RMS, suavizado y estabilidad. Modo simulación con sintetizador |
| `src/components/MicTest.jsx` | Pantalla de prueba: afinador con aguja, detector de acordes, cromagrama, sensibilidad y calibración de ruido |
| `src/components/ChordDiagram.jsx` | Diagrama SVG del mástil con número de dedo (reutilizable en las lecciones) |
| `scripts/test-dsp.mjs` | Prueba offline: `npm run test:dsp` |

## Qué probar y anotar

1. **Afinador:** toca cada cuerda suelta. ¿Marca la nota correcta y la aguja se queda quieta?
2. **Acordes:** rasguea C, Am, F y G varias veces. ¿Aparece el acorde correcto? ¿Cuánto tarda?
3. **Ruido:** en silencio, pulsa «Calibrar ruido ambiente». La barra de volumen no debería pasar la línea ámbar sin tocar.
4. Si confunde acordes parecidos (Am↔C, Em↔G), sube «Confianza mínima» o «Estabilidad».

Con esos resultados ajustamos tolerancias y pasamos a la Fase 2: lecciones por niveles.
