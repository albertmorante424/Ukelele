# Ukelele Trainer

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
| `src/components/Metronome.jsx` | Metrónomo de la pestaña Afinador: 30–220 BPM, marcar tempo con toques, 2/3/4/6 pulsos, corcheas opcionales y pulso fuerte en el 1 |
| `src/components/ChordDiagram.jsx` | Diagrama SVG del mástil con número de dedo (reutilizable en las lecciones) |
| `scripts/test-dsp.mjs` | Prueba offline: `npm run test:dsp` |

## Qué probar y anotar

1. **Afinador:** toca cada cuerda suelta. ¿Marca la nota correcta y la aguja se queda quieta?
2. **Acordes:** rasguea C, Am, F y G varias veces. ¿Aparece el acorde correcto? ¿Cuánto tarda?
3. **Ruido:** en silencio, pulsa «Calibrar ruido ambiente». La barra de volumen no debería pasar la línea ámbar sin tocar.
4. Si confunde acordes parecidos (Am↔C, Em↔G), sube «Confianza mínima» o «Estabilidad».

Con esos resultados ajustamos tolerancias y pasamos a la Fase 2: lecciones por niveles.

## Fase 2: clases por niveles

| Archivo | Qué hace |
|---|---|
| `src/lessons/lessons.js` | Contenido: 3 niveles y 19 lecciones (teoría, quiz, postura, afinación, acordes, cambios cronometrados, ritmo) |
| `src/lessons/steps.jsx` | Pasos interactivos: info, quiz, checklist, afinar, acorde, cambios |
| `src/lessons/RhythmStep.jsx` | Ritmo con metrónomo visual y sonoro, corcheas ↓↑, precisión y tendencia (adelantada/tarde) |
| `src/lessons/judge.js` | Detecta cada rasgueo y juzga qué acorde sonó |
| `src/lessons/progress.js` | Progreso y estrellas en el móvil (localStorage) |

El clic del metrónomo va a 3–4 kHz y la detección de rasgueos filtra por encima de 1,2 kHz, para que el propio metrónomo no cuente como rasgueo.

## Canciones

| Archivo | Qué hace |
|---|---|
| `src/songs/songs.js` | Canciones (solo acordes y estructura, sin letra) y su tutorial paso a paso |
| `src/songs/SongPlayer.jsx` | Pista estilo Yousician en canvas: acordes y flechas hacia la línea de impacto, velocidad 50–100 %, bucle por sección, modo fácil, Perfecto/Bien/Fallo, racha, estrellas y récord |
| `src/songs/SongsHome.jsx` | Lista de canciones |

Para añadir una canción: un objeto más en `SONGS` con `bpm`, `pattern`, `sections` (compases con su acorde) y `tutorial`.
