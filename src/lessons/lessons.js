// Ruta de aprendizaje. Cada lección es una lista de pasos; los pasos con audio
// exigen tocar bien para poder continuar.
//
// Tipos de paso:
//  info       texto + figura opcional ('parts' | 'strings') o diagrama de acorde; demo = patrón para escuchar
//  quiz       pregunta de comprensión (hay que acertar para seguir)
//  checklist  autocomprobación (postura, etc.)
//  tune       afinar las 4 cuerdas
//  chord      tocar un acorde N veces
//  changes    cambios de acorde cronometrados ('sequence': completar una secuencia; 'minute': cuántos cambios en X s)
//  rhythm     rasgueos a tiempo con metrónomo (posiciones en corcheas 0–7 dentro del compás de 4/4)

const DOWN_4 = [0, 2, 4, 6].map((pos) => ({ pos, dir: 'D' }));
const DOWN_UP = [0, 1, 2, 3, 4, 5, 6, 7].map((pos) => ({ pos, dir: pos % 2 ? 'U' : 'D' }));
// Island Strum: D · D U · U D U  →  1, 2, 2y, 3y, 4, 4y
export const ISLAND = [
  { pos: 0, dir: 'D' }, { pos: 2, dir: 'D' }, { pos: 3, dir: 'U' },
  { pos: 5, dir: 'U' }, { pos: 6, dir: 'D' }, { pos: 7, dir: 'U' },
];

export const LEVELS = [
  {
    id: 1,
    title: 'Primeros pasos',
    subtitle: 'Afinación, postura, rasgueo hacia abajo y tus dos primeros acordes',
    lessons: [
      {
        id: '1-1',
        title: 'Conoce tu ukelele',
        minutes: 3,
        steps: [
          {
            type: 'info',
            title: 'Las partes del ukelele',
            figure: 'parts',
            text: [
              'La pala lleva las clavijas, que sirven para afinar. La cejuela es la pieza blanca donde empiezan las cuerdas.',
              'En el mástil están los trastes: cada traste sube la nota medio tono. La caja, con su boca, amplifica el sonido, y el puente sujeta las cuerdas abajo.',
            ],
          },
          {
            type: 'info',
            title: 'Las cuatro cuerdas: Sol – Do – Mi – La',
            figure: 'strings',
            text: [
              'Con el ukelele en posición de tocar, de arriba (la más cercana a tu cara) a abajo: G (Sol), C (Do), E (Mi) y A (La). Se numeran al revés: la A es la 1ª y la G la 4ª.',
              'Truco: la G de arriba suena más aguda que la C. Por eso se dice que el ukelele tiene afinación «re-entrante»: la cuerda más grave es la C, la tercera.',
            ],
          },
          {
            type: 'quiz',
            question: '¿Cuál es la cuerda más grave de un ukelele con afinación estándar?',
            options: ['La G (4ª cuerda)', 'La C (3ª cuerda)', 'La A (1ª cuerda)'],
            answer: 1,
            explain: 'La C es la más grave. La G, aunque esté arriba del todo, suena más aguda que la C.',
          },
          {
            type: 'quiz',
            question: 'Si pisas una cuerda en el traste 2, ¿cuánto sube su nota?',
            options: ['Medio tono', 'Un tono (dos semitonos)', 'Una octava'],
            answer: 1,
            explain: 'Cada traste sube medio tono, así que dos trastes suben un tono entero.',
          },
        ],
      },
      {
        id: '1-2',
        title: 'Postura y manos',
        minutes: 3,
        steps: [
          {
            type: 'info',
            title: 'Cómo sujetarlo',
            text: [
              'Apoya la caja contra el pecho, un poco por debajo, con el mástil apuntando a la izquierda y ligeramente hacia arriba (unos 15–20°).',
              'El antebrazo derecho abraza la caja suavemente: es lo que lo sujeta, no la mano izquierda.',
              'Mano izquierda: el pulgar detrás del mástil, más o menos a la altura del dedo corazón. Los dedos curvados como si sujetaras una pelota, pisando con la yema justo detrás del traste.',
            ],
          },
          {
            type: 'checklist',
            title: 'Comprueba tu postura delante de un espejo',
            items: [
              'Hombros relajados, sin encogerlos',
              'El mástil apunta un poco hacia arriba',
              'El antebrazo derecho sujeta la caja',
              'El pulgar izquierdo está detrás del mástil, no asomando por arriba',
              'Los dedos izquierdos están curvados y pisan con la yema',
              'Las uñas de la mano izquierda están cortas',
            ],
          },
          {
            type: 'quiz',
            question: '¿Quién sujeta realmente el ukelele mientras tocas?',
            options: ['La mano izquierda agarrando el mástil', 'El antebrazo derecho contra la caja', 'Las piernas'],
            answer: 1,
            explain: 'El antebrazo derecho lo sujeta. Así la mano izquierda queda libre para moverse entre acordes.',
          },
        ],
      },
      {
        id: '1-3',
        title: 'Afina tu ukelele',
        minutes: 4,
        audio: true,
        steps: [
          {
            type: 'info',
            title: 'Afinar antes de cada práctica',
            text: [
              'Las cuerdas nuevas se desafinan mucho los primeros días: es normal.',
              'Toca una cuerda suelta y mira la aguja. Si está a la izquierda (grave), gira la clavija para tensar; si está a la derecha (aguda), destensa. Gira poco a poco y vuelve a tocar.',
              'Consejo: afina siempre subiendo hacia la nota. Si te pasas, baja un poco por debajo y vuelve a subir.',
            ],
          },
          { type: 'tune' },
        ],
      },
      {
        id: '1-4',
        title: 'Rasgueo hacia abajo',
        minutes: 4,
        audio: true,
        steps: [
          {
            type: 'info',
            title: 'El rasgueo básico',
            text: [
              'Rasguea con la uña del dedo índice, moviendo la muñeca como si sacudieras agua de la mano. El brazo apenas se mueve.',
              'Toca sobre el final del mástil (entre el traste 12 y la boca), no sobre la boca: suena más dulce.',
              'Ahora vas a rasguear las cuerdas al aire, una vez en cada pulso del metrónomo. Primero escucharás 4 clics de cuenta atrás.',
            ],
          },
          { type: 'rhythm', bpm: 70, bars: 4, pattern: DOWN_4, chords: null, pass: 0.7, title: '4 rasgueos por compás, cuerdas al aire' },
        ],
      },
      {
        id: '1-5',
        title: 'Tu primer acorde: Do (C)',
        minutes: 3,
        audio: true,
        steps: [
          {
            type: 'info',
            title: 'Do mayor: un solo dedo',
            chord: 'C',
            text: [
              'Pon el dedo 3 (anular) en el traste 3 de la 1ª cuerda (A, la de abajo). Las otras tres cuerdas suenan al aire.',
              'Pisa con la yema, justo detrás del traste metálico, sin tocar la cuerda de al lado.',
            ],
          },
          { type: 'chord', chord: 'C', reps: 4 },
        ],
      },
      {
        id: '1-6',
        title: 'La menor (Am)',
        minutes: 3,
        audio: true,
        steps: [
          {
            type: 'info',
            title: 'La menor: también un dedo',
            chord: 'Am',
            text: [
              'Dedo 2 (corazón) en el traste 2 de la 4ª cuerda (G, la de arriba). El resto al aire.',
              'Suena más triste que el Do: es un acorde menor.',
            ],
          },
          { type: 'chord', chord: 'Am', reps: 4 },
        ],
      },
      {
        id: '1-7',
        title: 'Cambio C ↔ Am',
        minutes: 4,
        audio: true,
        steps: [
          {
            type: 'info',
            title: 'Tu primer cambio de acorde',
            text: [
              'Alterna Do y La menor. Antes de tocar, mira el siguiente acorde y mueve el dedo sin prisa.',
              'Rasguea una vez cada acorde. Cuenta la secuencia completa y el tiempo que tardas.',
            ],
          },
          { type: 'changes', mode: 'sequence', sequence: ['C', 'Am', 'C', 'Am', 'C', 'Am', 'C', 'Am'], stars: [60, 35, 20] },
        ],
      },
    ],
  },
  {
    id: 2,
    title: 'El círculo mágico',
    subtitle: 'C – Am – F – G: los cuatro acordes de cientos de canciones',
    lessons: [
      {
        id: '2-1',
        title: 'Fa (F)',
        minutes: 3,
        audio: true,
        steps: [
          {
            type: 'info',
            title: 'Fa mayor: dos dedos',
            chord: 'F',
            text: [
              'Dedo 2 en el traste 2 de la 4ª cuerda (G), igual que en La menor.',
              'Añade el dedo 1 en el traste 1 de la 2ª cuerda (E).',
              'Fíjate: de Am a F el dedo 2 no se mueve. Solo añades el dedo 1.',
            ],
          },
          { type: 'chord', chord: 'F', reps: 4 },
        ],
      },
      {
        id: '2-2',
        title: 'Sol (G)',
        minutes: 4,
        audio: true,
        steps: [
          {
            type: 'info',
            title: 'Sol mayor: el triángulo',
            chord: 'G',
            text: [
              'Dedo 1 en el traste 2 de la 3ª cuerda (C). Dedo 2 en el traste 2 de la 1ª cuerda (A). Dedo 3 en el traste 3 de la 2ª cuerda (E).',
              'Los tres dedos forman un triángulo. La 4ª cuerda (G) suena al aire.',
              'Es el acorde más difícil hasta ahora: comprueba cuerda a cuerda que todas suenan limpias.',
            ],
          },
          { type: 'chord', chord: 'G', reps: 4 },
        ],
      },
      {
        id: '2-3',
        title: 'Cambio rápido Am ↔ F',
        minutes: 2,
        audio: true,
        steps: [
          {
            type: 'info',
            title: 'Un minuto de cambios',
            text: [
              'El dedo 2 se queda fijo. Solo pones y quitas el dedo 1.',
              'Tienes 60 segundos: haz tantos cambios correctos como puedas. Rasguea una vez cada acorde.',
            ],
          },
          { type: 'changes', mode: 'minute', chords: ['Am', 'F'], seconds: 60, stars: [12, 20, 30] },
        ],
      },
      {
        id: '2-4',
        title: 'Cambio rápido C ↔ G',
        minutes: 2,
        audio: true,
        steps: [
          {
            type: 'info',
            title: 'El cambio más largo',
            text: [
              'De C a G mueves tres dedos. Truco: el dedo 3 baja de la 1ª a la 2ª cuerda, y los otros dos se colocan alrededor.',
              '60 segundos, tantos cambios como puedas.',
            ],
          },
          { type: 'changes', mode: 'minute', chords: ['C', 'G'], seconds: 60, stars: [8, 14, 22] },
        ],
      },
      {
        id: '2-5',
        title: 'El círculo C – Am – F – G',
        minutes: 3,
        audio: true,
        steps: [
          {
            type: 'info',
            title: 'Dos vueltas al círculo',
            text: [
              'Esta progresión es la base de canciones como «Stand By Me». Toca C, Am, F, G y vuelta a empezar.',
              'Un rasgueo por acorde. Ve despacio: lo importante es no fallar.',
            ],
          },
          { type: 'changes', mode: 'sequence', sequence: ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'G'], stars: [80, 45, 28] },
        ],
      },
      {
        id: '2-6',
        title: 'El círculo con metrónomo',
        minutes: 4,
        audio: true,
        steps: [
          {
            type: 'info',
            title: 'Cambiar a tiempo',
            text: [
              'Ahora cada acorde dura un compás: 4 rasgueos hacia abajo. Cambia de acorde durante el último pulso, sin parar el brazo.',
              'Si un cambio no llega a tiempo, sigue rasgueando: el ritmo manda.',
            ],
          },
          { type: 'rhythm', bpm: 66, bars: 8, pattern: DOWN_4, chords: ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'G'], pass: 0.65, title: 'Un compás por acorde' },
        ],
      },
    ],
  },
  {
    id: 3,
    title: 'Ritmos y nuevos acordes',
    subtitle: 'Rasgueo arriba, Island Strum y los acordes D, Em y E7',
    lessons: [
      {
        id: '3-1',
        title: 'Abajo y arriba',
        minutes: 4,
        audio: true,
        steps: [
          {
            type: 'info',
            title: 'El rasgueo hacia arriba',
            text: [
              'Al subir, roza las cuerdas con la yema del índice o del pulgar. Suena más suave que hacia abajo: es normal.',
              'La mano nunca se para: baja en cada pulso y sube entre pulsos («1 y 2 y 3 y 4 y»). Así nunca pierdes el ritmo.',
            ],
          },
          { type: 'rhythm', bpm: 60, bars: 4, pattern: DOWN_UP, chords: ['C', 'C', 'C', 'C'], pass: 0.65, title: 'Abajo-arriba en corcheas con C' },
        ],
      },
      {
        id: '3-2',
        title: 'Island Strum',
        minutes: 5,
        audio: true,
        steps: [
          {
            type: 'info',
            title: 'El rasgueo más famoso del ukelele',
            text: [
              'Patrón: ABAJO · ABAJO-ARRIBA · · ARRIBA-ABAJO-ARRIBA. Cuenta: «1 · 2 y · y 4 y».',
              'El secreto está en el hueco del 3: la mano baja igual pero sin tocar las cuerdas, y vuelve a subir tocando.',
              'Escucha primero el patrón y luego tócalo con C.',
            ],
            demo: { bpm: 70, pattern: ISLAND, chord: 'C' },
          },
          {
            type: 'quiz',
            question: 'En el Island Strum, ¿qué pasa en el pulso 3?',
            options: ['Se rasguea fuerte hacia abajo', 'La mano baja sin tocar las cuerdas', 'Se para la mano'],
            answer: 1,
            explain: 'La mano sigue moviéndose y baja «en el aire». Así la subida del «3 y» llega a tiempo.',
          },
          { type: 'rhythm', bpm: 60, bars: 4, pattern: ISLAND, chords: ['C', 'C', 'C', 'C'], pass: 0.65, title: 'Island Strum con C' },
        ],
      },
      {
        id: '3-3',
        title: 'Re (D)',
        minutes: 3,
        audio: true,
        steps: [
          {
            type: 'info',
            title: 'Re mayor: tres dedos en fila',
            chord: 'D',
            text: [
              'Dedos 1, 2 y 3 en el traste 2 de las cuerdas 4ª, 3ª y 2ª (G, C, E). La 1ª cuerda (A) al aire.',
              'Los dedos quedan apretados en fila. Inclínalos un poco para que quepan detrás del traste.',
            ],
          },
          { type: 'chord', chord: 'D', reps: 4 },
        ],
      },
      {
        id: '3-4',
        title: 'Mi menor (Em)',
        minutes: 3,
        audio: true,
        steps: [
          {
            type: 'info',
            title: 'Mi menor: una escalera',
            chord: 'Em',
            text: [
              'Dedo 1 en el traste 2 de la 1ª cuerda (A), dedo 2 en el traste 3 de la 2ª (E) y dedo 3 en el traste 4 de la 3ª (C).',
              'Los dedos forman una diagonal. La 4ª cuerda (G) suena al aire.',
            ],
          },
          { type: 'chord', chord: 'Em', reps: 4 },
        ],
      },
      {
        id: '3-5',
        title: 'Mi séptima (E7)',
        minutes: 3,
        audio: true,
        steps: [
          {
            type: 'info',
            title: 'Mi séptima',
            chord: 'E7',
            text: [
              'Dedo 1 en el traste 1 de la 4ª cuerda (G), dedo 2 en el traste 2 de la 3ª (C) y dedo 3 en el traste 2 de la 1ª (A). La 2ª cuerda (E) al aire.',
              'Los acordes de séptima tienen un sonido «con ganas de resolver»: suelen ir antes de volver al acorde principal.',
            ],
          },
          { type: 'chord', chord: 'E7', reps: 4 },
        ],
      },
      {
        id: '3-6',
        title: 'Island Strum con cambios',
        minutes: 5,
        audio: true,
        steps: [
          {
            type: 'info',
            title: 'Todo junto',
            text: [
              'Progresión Am – F – C – G con el Island Strum, un compás por acorde. Es la base de muchas canciones pop.',
              'Cambia de acorde en el hueco del final del compás. Si te cuesta, céntrate en el primer rasgueo de cada compás.',
            ],
          },
          { type: 'rhythm', bpm: 60, bars: 8, pattern: ISLAND, chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'G'], pass: 0.6, title: 'Am – F – C – G con Island Strum' },
        ],
      },
    ],
  },
];

export const ALL_LESSONS = LEVELS.flatMap((lv) => lv.lessons.map((l) => ({ ...l, level: lv.id })));
export const findLesson = (id) => ALL_LESSONS.find((l) => l.id === id);
