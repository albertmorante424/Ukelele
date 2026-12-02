// Canciones. Solo acordes, estructura y ritmo (la letra tiene derechos de autor y no se incluye).
// Cada canción tiene:
//  - sections: compases con su acorde, para la pista de juego
//  - tutorial: lección paso a paso con los mismos tipos de paso que las clases
import { ISLAND } from '../lessons/lessons.js';

const LINE = ['Am', 'G', 'C', 'C'];            // 1 compás Am, 1 de G y 2 de C
const lines = (n) => Array.from({ length: n }, () => LINE).flat();
const BRIDGE = ['Am', 'G', 'C', 'F', 'Am', 'G', 'C', 'F'];

export const SIMPLE = [0, 2, 4, 6].map((pos) => ({ pos, dir: 'D' })); // modo fácil: 4 abajo por compás

export const SONGS = [
  {
    id: 'riptide',
    title: 'Riptide',
    artist: 'Vance Joy',
    level: 'Principiante',
    bpm: 102,
    chords: ['Am', 'G', 'C', 'F'],
    pattern: ISLAND,
    blurb: 'Casi toda la canción es el mismo bucle Am – G – C con el Island Strum. Ideal como primera canción.',
    note: 'Arreglo simplificado para aprender, sin cejilla (el original suena medio tono más alto). El original usa Fmaj7; aquí tocamos F normal.',
    sections: [
      { id: 'intro', name: 'Intro', bars: lines(2) },
      { id: 'verse1', name: 'Estrofa 1', bars: lines(4) },
      { id: 'pre1', name: 'Pre-estribillo', bars: lines(2) },
      { id: 'chorus1', name: 'Estribillo', bars: lines(4) },
      { id: 'verse2', name: 'Estrofa 2', bars: lines(4) },
      { id: 'pre2', name: 'Pre-estribillo', bars: lines(2) },
      { id: 'chorus2', name: 'Estribillo', bars: lines(4) },
      { id: 'bridge', name: 'Puente', bars: BRIDGE },
      { id: 'chorus3', name: 'Estribillo final', bars: lines(4) },
    ],
    tutorial: {
      id: 'song-riptide',
      title: 'Riptide paso a paso',
      steps: [
        {
          type: 'info',
          title: 'Riptide, de Vance Joy',
          text: [
            'Vance Joy compuso esta canción con un ukelele, así que suena igual que el disco con solo cuatro cuerdas.',
            'Casi toda la canción repite un bucle de 4 compases: 1 compás de Am, 1 de G y 2 de C. Solo el puente añade F.',
            'Vamos a aprenderla en 5 pasos: los acordes, los cambios, el rasgueo, el bucle con ritmo y el puente. Al final la tocarás entera con la pista.',
          ],
        },
        {
          type: 'info',
          title: 'Paso 1 · Los tres acordes del bucle',
          chord: 'Am',
          text: [
            'Am: dedo 2 en el traste 2 de la 4ª cuerda (G). Ya lo conoces de las clases.',
            'Después vienen G (el triángulo de tres dedos) y C (dedo 3 en el traste 3 de la 1ª cuerda). Tócalos en orden.',
          ],
        },
        { type: 'changes', mode: 'sequence', sequence: ['Am', 'G', 'C', 'Am', 'G', 'C'], stars: [60, 30, 18] },
        {
          type: 'info',
          title: 'Paso 2 · El cambio difícil: Am → G',
          chord: 'G',
          text: [
            'El cambio que más cuesta en Riptide es de Am a G, porque pasas de un dedo a tres.',
            'Truco: el dedo 2 de Am baja directamente a la 1ª cuerda (traste 2) y desde ahí colocas el 1 y el 3. Practícalo un minuto.',
          ],
        },
        { type: 'changes', mode: 'minute', chords: ['Am', 'G'], seconds: 45, stars: [8, 14, 22] },
        {
          type: 'info',
          title: 'Paso 3 · El rasgueo',
          text: [
            'Riptide usa el Island Strum: ABAJO · ABAJO-ARRIBA · · ARRIBA-ABAJO-ARRIBA, una vez por compás.',
            'Escucha cómo suena con el bucle de la canción a velocidad lenta. Si todavía te cuesta, en la pista puedes activar el «modo fácil» (4 rasgueos hacia abajo por compás).',
          ],
          demo: { bpm: 70, pattern: ISLAND, chord: 'Am' },
        },
        {
          type: 'quiz',
          question: '¿Cuántos compases dura el acorde de C en cada vuelta del bucle?',
          options: ['Uno', 'Dos', 'Cuatro'],
          answer: 1,
          explain: 'Am dura 1 compás, G otro, y C se queda 2 compases. Por eso tienes un poco más de tiempo antes de volver a Am.',
        },
        {
          type: 'info',
          title: 'Paso 4 · El bucle con ritmo',
          text: [
            'Ahora juntamos acordes y rasgueo: dos vueltas del bucle Am – G – C – C, despacio (60 BPM, la canción va a 102).',
            'Cambia de acorde en el último «y» del compás: es el truco para no perder el ritmo.',
          ],
        },
        { type: 'rhythm', bpm: 60, bars: 8, pattern: ISLAND, chords: lines(2), pass: 0.6, title: 'Bucle de Riptide a 60 BPM' },
        { type: 'rhythm', bpm: 76, bars: 8, pattern: ISLAND, chords: lines(2), pass: 0.6, title: 'Un poco más rápido: 76 BPM' },
        {
          type: 'info',
          title: 'Paso 5 · El puente',
          chord: 'F',
          text: [
            'Hacia el final, la canción cambia: Am – G – C – F, un compás cada uno, dos veces.',
            'F es Am más un dedo: deja el dedo 2 y añade el 1 en el traste 1 de la 2ª cuerda.',
          ],
        },
        { type: 'rhythm', bpm: 66, bars: 8, pattern: ISLAND, chords: BRIDGE, pass: 0.6, title: 'Puente de Riptide' },
        {
          type: 'info',
          title: '¡Ya te sabes Riptide!',
          text: [
            'Intro, estrofas, pre-estribillo y estribillo son el mismo bucle. El puente es lo único distinto.',
            'Ahora tócala entera con la pista: empieza al 60 % de velocidad y súbela poco a poco. Puedes repetir en bucle la parte que más te cueste.',
          ],
        },
      ],
    },
  },
];

export const findSong = (id) => SONGS.find((s) => s.id === id);
