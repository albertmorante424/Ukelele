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
    patternLabel: 'Island Strum: ↓ · ↓↑ · ↑↓↑ en cada compás.',
    easyLabel: 'Modo fácil: 4 rasgueos hacia abajo por compás.',
    tutorialMeta: '5 pasos · unos 10 min',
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

const DOWN_BEATS = SIMPLE;                                         // ↓ en cada pulso
const ONE_PER_BAR = [{ pos: 0, dir: 'D' }];                       // un rasgueo por compás
const rep = (seq, n) => Array.from({ length: n }, () => seq).flat();
const EST = rep(['G', 'C'], 4);                 // estribillo: G – C
const VERSO = rep(['G', 'D', 'Am', 'C'], 2);    // estrofa: G – D – Am – C
const POST = rep(['D', 'Am', 'C', 'G'], 2);     // post-estribillo y puente: D – Am – C – G

SONGS.push({
  id: 'damor-traficante',
  title: "D'amor traficante",
  artist: 'Ralphie Choo',
  level: 'Principiante',
  bpm: 84,
  chords: ['G', 'C', 'D', 'Am'],
  pattern: DOWN_BEATS,
  easyPattern: ONE_PER_BAR,
  patternLabel: 'Un rasgueo hacia abajo en cada pulso (4 por compás), suave.',
  easyLabel: 'Modo fácil: un solo rasgueo al empezar cada compás, para practicar solo los cambios.',
  tutorialMeta: '5 pasos · unos 12 min',
  blurb: 'Balada tranquila en Sol con cuatro acordes. El estribillo solo alterna G y C; las estrofas añaden D y Am.',
  note: 'Arreglo simplificado en Sol mayor, sin cejilla, a partir de una versión fácil de acordes. Las repeticiones de cada parte son aproximadas: compruébalas escuchando la canción.',
  sections: [
    { id: 'est1', name: 'Estribillo', bars: EST },
    { id: 'verso1', name: 'Estrofa 1', bars: VERSO },
    { id: 'post1', name: 'Post-estribillo', bars: POST },
    { id: 'est2', name: 'Estribillo', bars: EST },
    { id: 'verso2', name: 'Estrofa 2', bars: VERSO },
    { id: 'puente', name: 'Puente', bars: POST },
    { id: 'est3', name: 'Estribillo', bars: EST },
    { id: 'outro', name: 'Final', bars: VERSO },
  ],
  tutorial: {
    id: 'song-damor-traficante',
    title: "D'amor traficante paso a paso",
    steps: [
      {
        type: 'info',
        title: "D'amor traficante, de Ralphie Choo",
        text: [
          'Una canción tranquila y melancólica, en Sol mayor, a unos 84 BPM. Se toca sin cejilla con cuatro acordes que ya conoces: G, C, D y Am.',
          'Tiene tres bloques que se repiten: el estribillo (G – C), la estrofa (G – D – Am – C) y el post-estribillo, que también es el puente (D – Am – C – G).',
          'La canción empieza directamente por el estribillo. Vamos bloque a bloque.',
        ],
      },
      {
        type: 'info',
        title: 'Paso 1 · Repasa Re (D)',
        chord: 'D',
        text: [
          'D es el acorde menos practicado de los cuatro: dedos 1, 2 y 3 en el traste 2 de las cuerdas 4ª, 3ª y 2ª. La 1ª cuerda (A) suena al aire.',
          'Si alguna cuerda no suena, inclina un poco los dedos para que quepan detrás del traste.',
        ],
      },
      { type: 'chord', chord: 'D', reps: 3 },
      {
        type: 'info',
        title: 'Paso 2 · El estribillo: G y C',
        chord: 'G',
        text: [
          'El estribillo alterna G y C, un compás cada uno.',
          'Truco: el dedo 3 está en el traste 3 en los dos acordes. En G está en la 2ª cuerda y en C baja a la 1ª. Úsalo como guía.',
        ],
      },
      { type: 'changes', mode: 'minute', chords: ['G', 'C'], seconds: 45, stars: [8, 14, 22] },
      {
        type: 'info',
        title: 'El rasgueo',
        text: [
          'La canción se toca con rasgueos hacia abajo, uno en cada pulso, y suaves, para no tapar la voz.',
          'Toca el estribillo con metrónomo a 70 BPM (la canción va a 84).',
        ],
        demo: { bpm: 70, pattern: DOWN_BEATS, chord: 'G' },
      },
      { type: 'rhythm', bpm: 70, bars: 8, pattern: DOWN_BEATS, chords: EST, pass: 0.65, title: 'Estribillo: G – C' },
      {
        type: 'info',
        title: 'Paso 3 · La estrofa: G – D – Am – C',
        chord: 'Am',
        text: [
          'La estrofa recorre los cuatro acordes: G, D, Am y C, un compás cada uno.',
          'Truco para pasar de D a Am: deja solo el dedo de la 4ª cuerda (traste 2) y levanta los otros dos. Ya tienes Am, tocado con el dedo 1 en vez del 2. Practica la secuencia sin metrónomo.',
        ],
      },
      { type: 'changes', mode: 'sequence', sequence: VERSO, stars: [70, 40, 25] },
      { type: 'rhythm', bpm: 70, bars: 8, pattern: DOWN_BEATS, chords: VERSO, pass: 0.6, title: 'Estrofa: G – D – Am – C' },
      {
        type: 'info',
        title: 'Paso 4 · Post-estribillo y puente',
        chord: 'D',
        text: [
          'Son los mismos cuatro acordes, pero empezando por D: D – Am – C – G.',
          'Después de la estrofa (que acaba en C), vuelves a D: prepara los tres dedos durante el último pulso.',
        ],
      },
      {
        type: 'quiz',
        question: '¿Qué dos acordes tiene el estribillo?',
        options: ['G y D', 'G y C', 'Am y C'],
        answer: 1,
        explain: 'El estribillo solo alterna G y C. D y Am aparecen en la estrofa, el post-estribillo y el puente.',
      },
      { type: 'rhythm', bpm: 72, bars: 8, pattern: DOWN_BEATS, chords: POST, pass: 0.6, title: 'Post-estribillo: D – Am – C – G' },
      {
        type: 'info',
        title: '¡Ya tienes todas las piezas!',
        text: [
          'Orden de la canción: estribillo, estrofa, post-estribillo, estribillo, estrofa, puente, estribillo y final.',
          'Ahora tócala entera con la pista. Empieza al 70 % y, si los cambios te cuestan, activa el modo fácil (un rasgueo por compás).',
        ],
      },
    ],
  },
});

export const findSong = (id) => SONGS.find((s) => s.id === id);
