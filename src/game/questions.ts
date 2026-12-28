import type { Question } from './types'

// 12 retos sobre el propio código del juego, 4 por nivel (tier).
// Tier 1: movimiento e input · Tier 2: colisiones y lógica · Tier 3: bucle, estado y persistencia.
export const QUESTIONS: readonly Question[] = [
  // ───────────── Tier 1 · Sintaxis ─────────────
  {
    id: 'move-right',
    tier: 1,
    topic: 'Movimiento',
    prompt: '¿Qué línea hace que Bit se mueva hacia la DERECHA en el canvas?',
    options: [
      { id: 'a', code: 'bit.x += speed * dt;' },
      { id: 'b', code: 'bit.y += speed * dt;' },
      { id: 'c', code: 'bit.x -= speed * dt;' },
      { id: 'd', code: 'bit.y -= speed * dt;' },
    ],
    correctId: 'a',
    explanation:
      'En el canvas el origen (0, 0) está arriba a la izquierda: X crece hacia la derecha y Y crece hacia abajo. Sumar a x mueve a la derecha; restar a x, a la izquierda; sumar a y, hacia abajo.',
    solution: '// x crece hacia la derecha\nbit.x += speed * dt;',
  },
  {
    id: 'keyboard',
    tier: 1,
    topic: 'Teclado',
    prompt: '¿Cómo detectas que el jugador presionó la flecha derecha?',
    options: [
      { id: 'a', code: "window.addEventListener('keydown', (e) => {\n  if (e.key === 'ArrowRight') input.next = 'right';\n});" },
      { id: 'b', code: "window.addEventListener('click', (e) => {\n  if (e.key === 'Right') input.next = 'right';\n});" },
      { id: 'c', code: "document.onkeyup = 'ArrowRight';" },
      { id: 'd', code: "if (e.keyCode = 39) input.next = 'right';" },
    ],
    correctId: 'a',
    explanation:
      "El evento keydown se dispara al presionar una tecla y e.key devuelve 'ArrowRight'. Un click no tiene e.key, a onkeyup hay que asignarle una función (no un texto) y la opción d usa = (asignación) en vez de === y además keyCode está deprecado.",
    solution: "window.addEventListener('keydown', (e) => {\n  // e.key es el estándar actual (keyCode está deprecado)\n  if (e.key === 'ArrowRight') input.next = 'right';\n});",
  },
  {
    id: 'bug-eyes',
    tier: 1,
    topic: 'Animación',
    prompt: '¿Cómo haces que los OJOS de un bug miren hacia donde se mueve?',
    context: '// dir es un vector: right = { x: 1, y: 0 }, up = { x: 0, y: -1 }...',
    options: [
      { id: 'a', code: 'pupilX = eyeX + dir.x * 2;\npupilY = eyeY + dir.y * 2;' },
      { id: 'b', code: 'pupilX = eyeX * dir.x;\npupilY = eyeY * dir.y;' },
      { id: 'c', code: 'ctx.rotate(Math.random());' },
      { id: 'd', code: 'eyeX = bug.speed;\neyeY = bug.speed;' },
    ],
    correctId: 'a',
    explanation:
      'La pupila se desplaza unos píxeles desde el centro del ojo en la misma dirección del movimiento. Multiplicar (opción b) mandaría la pupila a 0 cuando dir.x = 0; rotar al azar o usar la velocidad no tiene relación con la dirección.',
    solution: '// desplaza la pupila 2 px en la dirección del vector\npupilX = eyeX + dir.x * 2;\npupilY = eyeY + dir.y * 2;',
  },
  {
    id: 'tile-coords',
    tier: 1,
    topic: 'Coordenadas',
    prompt: 'Cada casilla mide TILE = 24 px. ¿Qué línea calcula la COLUMNA en la que está Bit?',
    options: [
      { id: 'a', code: 'const col = Math.floor(bit.x / TILE);' },
      { id: 'b', code: 'const col = bit.x * TILE;' },
      { id: 'c', code: 'const col = Math.round(TILE / bit.x);' },
      { id: 'd', code: 'const col = bit.x % TILE;' },
    ],
    correctId: 'a',
    explanation:
      'Dividir la posición en píxeles entre el tamaño de la casilla da cuántas casillas caben antes de Bit; Math.floor descarta la parte decimal. El operador % da la posición DENTRO de la casilla, no el índice de la columna.',
    solution: '// píxeles → índice de casilla\nconst col = Math.floor(bit.x / TILE);\nconst row = Math.floor(bit.y / TILE);',
  },

  // ───────────── Tier 2 · Lógica ─────────────
  {
    id: 'walls',
    tier: 2,
    topic: 'Paredes',
    prompt: '¿Qué condición evita que Bit atraviese las paredes?',
    options: [
      { id: 'a', code: 'if (maze[nextRow][nextCol] !== WALL) {\n  bit.dir = next;\n}' },
      { id: 'b', code: 'if (maze[row][col] === WALL) {\n  bit.speed++;\n}' },
      { id: 'c', code: 'maze[nextRow][nextCol] = EMPTY;' },
      { id: 'd', code: 'while (true) {\n  bit.x++;\n}' },
    ],
    correctId: 'a',
    explanation:
      'Antes de girar o avanzar se consulta la casilla SIGUIENTE: solo si no es pared se acepta la dirección. La opción c “borra” la pared y la d bloquea el navegador con un bucle infinito.',
    solution: '// mira antes de avanzar\nif (maze[nextRow][nextCol] !== WALL) {\n  bit.dir = next;\n}',
  },
  {
    id: 'collision',
    tier: 2,
    topic: 'Colisiones',
    prompt: '¿Cómo detectas que un bug alcanzó a Bit? (las posiciones son decimales)',
    options: [
      { id: 'a', code: 'Math.hypot(bit.x - bug.x, bit.y - bug.y) < 0.6' },
      { id: 'b', code: 'bit.x === bug.x && bit.y === bug.y' },
      { id: 'c', code: 'bit.color === bug.color' },
      { id: 'd', code: 'Math.hypot(bit.x - bug.x, bit.y - bug.y) > 0.6' },
    ],
    correctId: 'a',
    explanation:
      'Con posiciones decimales la igualdad exacta casi nunca ocurre: entre dos frames los personajes pueden cruzarse sin coincidir. Se mide la distancia (Pitágoras con Math.hypot) y se compara con un umbral. Con > detectarías justo lo contrario.',
    solution: '// distancia euclidiana con umbral\nconst hit = Math.hypot(bit.x - bug.x, bit.y - bug.y) < 0.6;',
  },
  {
    id: 'chase-ai',
    tier: 2,
    topic: 'IA de persecución',
    prompt: 'En un cruce, ¿qué línea hace que NullPointer elija el camino que lo ACERCA a Bit?',
    context: '// options: direcciones libres · dist(): distancia de la casilla siguiente al objetivo',
    options: [
      { id: 'a', code: 'options.sort((a, b) => dist(a, target) - dist(b, target))[0]' },
      { id: 'b', code: 'options.sort((a, b) => dist(b, target) - dist(a, target))[0]' },
      { id: 'c', code: 'options[0]' },
      { id: 'd', code: 'options[Math.floor(Math.random() * options.length)]' },
    ],
    correctId: 'a',
    explanation:
      'Es un algoritmo voraz: ordena las opciones de menor a mayor distancia al objetivo y toma la primera. La opción b ordena al revés (el bug huiría), la c siempre toma la misma y la d es aleatoria: así se mueven los bugs cuando están “debuggeados”.',
    solution: '// orden ascendente: la más cercana queda primero\nconst best = options.sort(\n  (a, b) => dist(a, target) - dist(b, target),\n)[0];',
  },
  {
    id: 'power-timer',
    tier: 2,
    topic: 'Temporizadores',
    prompt: 'Al tomar el Debugger, los bugs quedan vulnerables 6 segundos. ¿Cuál es la forma correcta?',
    options: [
      { id: 'a', code: 'state.debugUntil = state.time + 6;\n// en cada frame:\nconst debugging = state.time < state.debugUntil;' },
      { id: 'b', code: 'setTimeout(() => { bugs = []; }, 6000);' },
      { id: 'c', code: 'for (let i = 0; i < 6000; i++) {\n  debugging = true;\n}' },
      { id: 'd', code: 'state.debugUntil = 6;' },
    ],
    correctId: 'a',
    explanation:
      'Se guarda el INSTANTE en que termina el efecto y en cada frame se compara con el tiempo de juego. Como state.time no avanza en pausa, el efecto también se pausa. setTimeout seguiría corriendo en pausa (y borra los bugs), el for termina en microsegundos y la opción d confunde duración con instante.',
    solution: '// guarda el instante final, no la duración\nstate.debugUntil = state.time + 6;\nconst debugging = state.time < state.debugUntil;',
  },

  // ───────────── Tier 3 · Concurrencia ─────────────
  {
    id: 'game-loop',
    tier: 3,
    topic: 'Game loop',
    prompt: '¿Qué usa el bucle del juego para actualizar y dibujar sincronizado con la pantalla?',
    options: [
      { id: 'a', code: 'function loop(now) {\n  update(now);\n  draw();\n  requestAnimationFrame(loop);\n}' },
      { id: 'b', code: 'while (true) {\n  update();\n  draw();\n}' },
      { id: 'c', code: 'setInterval(loop, 0);' },
      { id: 'd', code: 'loop(); loop(); loop();' },
    ],
    correctId: 'a',
    explanation:
      'requestAnimationFrame ejecuta la función justo antes del siguiente refresco de pantalla y se pausa sola cuando la pestaña está oculta. Un while(true) congela el navegador porque nunca le devuelve el control; setInterval(…, 0) no está sincronizado con el refresco.',
    solution: 'function loop(now: number) {\n  update(now);\n  draw();\n  requestAnimationFrame(loop); // siguiente frame\n}\nrequestAnimationFrame(loop);',
  },
  {
    id: 'delta-time',
    tier: 3,
    topic: 'Delta time',
    prompt: 'En una pantalla de 144 Hz Bit corre más rápido que en una de 60 Hz. ¿Cómo se corrige?',
    options: [
      { id: 'a', code: 'const dt = (now - last) / 1000;\nbit.x += speed * dt;' },
      { id: 'b', code: 'bit.x += speed;' },
      { id: 'c', code: 'bit.x += speed / 144;' },
      { id: 'd', code: 'bit.x += speed * fps;' },
    ],
    correctId: 'a',
    explanation:
      'dt es el tiempo real (en segundos) que pasó desde el frame anterior. Multiplicar la velocidad por dt hace que el avance dependa del tiempo y no de cuántos frames dibuja la pantalla. Dividir por 144 solo funciona en pantallas de 144 Hz.',
    solution: '// avance independiente de los FPS\nconst dt = (now - last) / 1000;\nlast = now;\nbit.x += speed * dt;',
  },
  {
    id: 'react-ref',
    tier: 3,
    topic: 'React',
    prompt: 'En React, ¿dónde guardas el estado del juego que cambia 60 veces por segundo SIN re-renderizar el componente?',
    options: [
      { id: 'a', code: 'const game = useRef<GameState>(initialState);' },
      { id: 'b', code: 'const [x, setX] = useState(0);\n// en cada frame:\nsetX(x + 1);' },
      { id: 'c', code: 'let x = 0; // dentro del cuerpo del componente' },
      { id: 'd', code: "localStorage.setItem('x', String(x)); // en cada frame" },
    ],
    correctId: 'a',
    explanation:
      'useRef guarda un objeto mutable que sobrevive entre renders y cambiarlo NO provoca un nuevo render. useState re-renderizaría 60 veces por segundo; una variable local se reinicia en cada render y escribir en localStorage en cada frame es lento.',
    solution: 'const game = useRef<GameState>(initialState);\n// el loop muta game.current; React solo pinta el HUD',
  },
  {
    id: 'safe-storage',
    tier: 3,
    topic: 'Persistencia segura',
    prompt: '¿Cómo guardas y lees el ranking en el navegador de forma SEGURA?',
    options: [
      { id: 'a', code: "localStorage.setItem('ranking', JSON.stringify(top10));\n// al leer: JSON.parse dentro de try/catch + validar" },
      { id: 'b', code: "const data = eval(localStorage.getItem('ranking'));" },
      { id: 'c', code: "board.innerHTML = localStorage.getItem('ranking');" },
      { id: 'd', code: 'document.cookie = top10;' },
    ],
    correctId: 'a',
    explanation:
      'localStorage solo guarda texto: se serializa con JSON.stringify y se lee con JSON.parse. Como cualquiera puede editarlo desde las DevTools, al leer hay que validar el formato. eval e innerHTML ejecutarían código inyectado (XSS) y una cookie se envía al servidor en cada petición sin necesidad.',
    solution: "localStorage.setItem('ranking', JSON.stringify(top10));\n\ntry {\n  const raw = JSON.parse(localStorage.getItem('ranking') ?? '[]');\n  const list = Array.isArray(raw) ? raw.filter(isValidEntry) : [];\n} catch {\n  // dato corrupto: empezamos de cero\n}",
  },
]
