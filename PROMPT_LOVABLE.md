# Prompt para Lovable — Debug Maze

> Pega el **Prompt principal** en un proyecto nuevo de Lovable. Cuando termine, usa los **prompts de ajuste** uno por uno (Lovable funciona mejor con cambios pequeños y verificables).

---

## Prompt principal

```
Crea "Debug Maze", un juego web educativo de laberinto (género clásico de persecución en laberinto) para aprender programación. Todo en español. Stack: React + TypeScript (strict) + Tailwind CSS sobre TanStack Start (el stack por defecto). Es 100 % cliente: NO uses backend, base de datos, login ni APIs externas.

IMPORTANTE (TanStack Start renderiza en servidor): canvas, window, localStorage, AudioContext y requestAnimationFrame solo se usan dentro de useEffect o en manejadores de eventos, nunca en el cuerpo del componente ni en loaders. Una sola ruta "/" con una máquina de estados de pantallas.

PERSONAJES ORIGINALES (no uses personajes, nombres ni logos de juegos comerciales):
- Jugador "Bit": robot depurador cuadrado con esquinas redondeadas, visor oscuro con dos ojos cuyas pupilas miran hacia donde se mueve, antena con LED amarillo que parpadea. El jugador elige su color (turquesa #5eead4, rosa #f472b6, amarillo #facc15, violeta #a78bfa, azul #60a5fa).
- Enemigos "bugs": escarabajos con caparazón ovalado, 3 patas por lado que se mueven, 2 antenas y ojos cuyas pupilas miran en la dirección de movimiento. Cuatro tipos con IA distinta:
  · NullPointer (#fb7185): persigue la casilla actual de Bit.
  · InfiniteLoop (#c084fc): apunta 4 casillas delante de Bit.
  · OffByOne (#fb923c): persigue si está a más de 6 casillas; si está cerca, huye a su esquina.
  · RaceCondition (#4ade80): 55 % del tiempo persigue, el resto elige un objetivo aleatorio.
- Objetos: punto de código (puntito), Debugger "{}" (power-up azul que pulsa) y chip de reto "</>" (cuadrito amarillo brillante).

ESTILO VISUAL (glassmorphism sobre fondo pizarra):
- Fondo #2a3242 con degradado suave y cuadrícula de puntos blancos al 9 % cada 22 px; halos difusos turquesa, violeta y ámbar.
- Paneles de vidrio: fondo blanco translúcido 5–16 %, borde 1 px blanco 28 %, backdrop-blur 16 px, brillo interior arriba, esquinas de 24 px, un puntito blanco en la esquina superior izquierda y una "barra de ventana" superior con título en mayúsculas espaciadas y tres puntos a la derecha.
- Botones tipo píldora de vidrio; botón principal en degradado turquesa con texto oscuro; botones redondos de 52 px para sonido y pausa; barras de progreso tipo vidrio con relleno neón.
- Paredes del laberinto dibujadas en canvas como tubos de vidrio con borde neón y brillo: nivel 1 turquesa #5eead4, nivel 2 violeta #a78bfa, nivel 3 ámbar #fbbf24.
- Tipografía del sistema (sin Google Fonts) y monoespaciada para el código. Animaciones suaves de entrada (pop, rise) desactivadas con prefers-reduced-motion.

PANTALLAS:
1. Inicio: título grande "Debug Maze" con degradado, subtítulo, panel "Nueva partida" (Bit animado, input de alias con validación de 2–16 caracteres: solo letras, números, espacio, punto, guion y guion bajo; selector de color; botones "Jugar" y "Cómo jugar"), panel "Ranking local" (top 5) y panel "Bugs conocidos".
2. Instrucciones: tarjetas de vidrio con objetivo, controles (flechas/WASD, P o Esc para pausar, deslizar o cruceta en móvil, teclas 1–4 para responder), retos de código, rescates, Debugger, puntos y bonus, los 4 bugs y las 9 insignias. Botón "¡Entendido, a jugar!".
3. Pasarela de niveles: barra con los 3 niveles (superado ✓, actual con brillo, bloqueado gris). Antes de cada nivel muestra nombre, tema, bugs del nivel con su comportamiento y reglas (velocidad, duración del Debugger, rescates). Tras superar un nivel muestra tiempo, bonus, puntaje y rescates, y obliga a elegir UNA mejora: Overclock (+12 % velocidad de Bit), Firewall (bloquea una captura sin gastar rescate) o Debugger extendido (+2 s). Las mejoras se acumulan.
4. Juego: HUD de vidrio (nombre del nivel, puntaje, 2 iconos de rescate, firewalls, barra "Código depurado %", racha 🔥xN, botones de sonido y pausa), barra temporal del Debugger y del breakpoint, el canvas del laberinto centrado y escalado al espacio disponible (respetando devicePixelRatio), mensaje "Presiona una flecha o desliza para empezar", cruceta táctil en pantallas pequeñas, modal de pausa (Reanudar / Abandonar).
5. Final (ganar o perder): título "¡Código en producción! 🏆" o "Game Over", PODIO con los 3 mejores del ranking (2.º, 1.º, 3.º con alturas distintas y la partida actual resaltada), puesto obtenido, resumen (puntaje, nivel alcanzado, aciertos, % de precisión, bugs eliminados, mejor racha, tiempo, rescates usados, mejor combo), grilla de 9 insignias (obtenidas a color, bloqueadas en gris), repaso desplegable de cada reto respondido con su solución, y si ganó un certificado de logro imprimible (window.print con CSS de impresión). Botones Inicio y Jugar de nuevo.

MOTOR (en src/game, funciones puras y testeables, estado en useRef, bucle con requestAnimationFrame y delta time limitado a 1/20 s):
- Laberinto en cuadrícula; movimiento casilla a casilla con giro en buffer (la dirección pedida se aplica en el siguiente cruce posible) y media vuelta inmediata. Túnel lateral que conecta bordes. Bit no entra a la casa de los bugs.
- Leyenda: # pared, . punto, o Debugger, C chip, P inicio, H casa de bugs, - puerta (solo bugs), espacio vacío, _ vacío no dibujado.
- Bugs: salen de la casa escalonados; alternan modos dispersión/persecución (nivel 1: 7,20,7,20,5 s; nivel 2: 6,22,6,22,4; nivel 3: 5,25,4,25,3; luego persecución infinita) y dan media vuelta al cambiar de modo; en cada cruce eligen la dirección libre que minimiza la distancia al objetivo sin retroceder; en túnel van al 60 %.
- Debugger: los bugs se vuelven azules con ojos en "x", huyen al azar a 55 % de velocidad y parpadean en blanco el último 1,5 s. Tocarlos los elimina: 200, 400, 800, 1600 pts en combo; vuelven a la casa como solo ojos y reviven.
- Colisión por distancia < 0,6 casillas. 2 s de invulnerabilidad (Bit parpadea) tras un rescate.
- Velocidades (casillas/s): nivel 1 Bit 5,2 / bugs 4,1 / Debugger 7 s / bugs NullPointer y OffByOne; nivel 2 5,4 / 4,7 / 5 s / + InfiniteLoop; nivel 3 5,6 / 5,2 / 3,5 s / los 4.
- Feedback inmediato: textos flotantes "+puntos", sacudida de pantalla al ser atrapado, toasts de insignias, sonidos sintetizados con Web Audio API (sin archivos) y botón de silencio guardado en localStorage.

LABERINTOS (19 × 21, copia exacta):
Nivel 1 – Sintaxis:
###################
#C.......#.......o#
#.##.###.#.###.##.#
#.##.###.#.###.##.#
#.................#
#.##.#.#####.#.##.#
#....#...#...#....#
####.###.#.###.####
___#.#.......#.#___
####.#.##-##.#.####
    ...#HHH#...    
####.#.#####.#.####
___#.#.......#.#___
####.#.#####.#.####
#........#........#
#.##.###.#.###.##.#
#o.#.....P.....#.C#
##.#.#.#####.#.#.##
#....#...#...#....#
#C######.#.######o#
###################

Nivel 2 – Lógica:
###################
#o...#.......#...o#
#.#.##.#####.##.#.#
#.#.............#.#
#.#.###.#.#.###.#.#
#C......#.#......C#
###.###.#.#.###.###
#...#.........#...#
#.#.#.###-###.#.#.#
#.#...#HHHHH#...#.#
#.###.#######.###.#
....#.........#....
###.#.#######.#.###
#.................#
#.##.###.#.###.##.#
#o.#.....P.....#.o#
##.#.#.#####.#.#.##
#....#...#...#....#
#.######.#.######.#
#........C........#
###################

Nivel 3 – Concurrencia:
###################
#C.......#.......C#
#.###.##.#.##.###.#
#o#.............#o#
#.#.##.#####.##.#.#
#......#...#......#
####.#.#.#.#.#.####
#....#.......#....#
#.####.##-##.####.#
#......#HHH#......#
####.#.#####.#.####
.....#.......#.....
####.#.#####.#.####
#........#........#
#.##.###.#.###.##.#
#o.#.....P.....#.o#
##.#.#.#####.#.#.##
#....#...C...#....#
#.######.#.######.#
#.................#
###################

REGLAS DE GAMIFICACIÓN:
- El nivel se supera al recoger todos los puntos, Debuggers y chips. Gana quien supere los 3 niveles.
- Chips (3 por nivel): pausan el juego y abren un reto de opción múltiple del nivel actual. Correcto: 300 pts +100 por cada acierto seguido (máx. 700) y "breakpoint" que congela a los bugs 3 s (icono de pausa sobre ellos). Incorrecto: 0 pts, se reinicia la racha y se sigue jugando.
- Rescates: si un bug atrapa a Bit, aparece una pregunta (máximo 2 rescates por partida). Correcto: +200 pts, todos vuelven a su posición inicial y sigue la partida. Incorrecto, o atrapado sin rescates: fin del juego. El Firewall, si lo tiene, se gasta antes que un rescate.
- Puntos: punto 10, Debugger 50, chip 25. Al superar nivel: +1000, bonus de tiempo max(0, (150 − segundos) × 5) y +500 si no lo atraparon.
- Insignias (toast al desbloquear): Primer commit (primera respuesta correcta), Racha x3, Cazabugs (primer bug eliminado), Exterminador (3 bugs con un solo Debugger), Superviviente (rescate superado), Speedrunner (nivel en menos de 90 s), Código limpio (nivel sin ser atrapado), Cero bugs en producción (ganar sin fallar preguntas), Arquitecto/a (completar los 3 niveles).
- Ranking local: top 10 en localStorage (alias, puntaje, nivel alcanzado, precisión, ganó, fecha).

MODAL DE RETO (feedback inmediato):
- Barra superior con "</> Reto de código · tema" o "🛟 Rescate · tema" y rescates restantes. Enunciado, contexto opcional en bloque de código, 4 opciones de código en monoespaciada (orden barajado), seleccionables con clic o teclas 1–4.
- Al responder: la correcta en verde con ✓, la elegida incorrecta en rojo con ✗, mensaje "✅ ¡Correcto! +N pts" o "❌ Incorrecto", explicación "¿Por qué?" y bloque "Solución" con el código correcto comentado. Botón "Continuar" (o "Ver resultados" si falló un rescate).
- No repetir preguntas en la partida mientras queden sin usar; los rescates prefieren el tema del nivel actual.

LAS 12 PREGUNTAS (4 por nivel; la primera opción es la correcta, barájalas al mostrar):
Nivel 1 – Sintaxis
1. Movimiento: ¿Qué línea hace que Bit se mueva a la DERECHA en el canvas? ✓ bit.x += speed * dt; ✗ bit.y += speed * dt; ✗ bit.x -= speed * dt; ✗ bit.y -= speed * dt; — Explicación: en el canvas el origen está arriba a la izquierda; X crece a la derecha y Y hacia abajo.
2. Teclado: ¿Cómo detectas que el jugador presionó la flecha derecha? ✓ window.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') input.next = 'right'; }); ✗ addEventListener('click', ...) con e.key === 'Right' ✗ document.onkeyup = 'ArrowRight'; ✗ if (e.keyCode = 39) ... — Explicación: keydown + e.key; click no tiene key; a onkeyup se le asigna una función; = es asignación y keyCode está deprecado.
3. Animación: ¿Cómo haces que los OJOS de un bug miren hacia donde se mueve? ✓ pupilX = eyeX + dir.x * 2; pupilY = eyeY + dir.y * 2; ✗ pupilX = eyeX * dir.x; ✗ ctx.rotate(Math.random()); ✗ eyeX = bug.speed; — Explicación: desplazar la pupila unos píxeles en la dirección del vector.
4. Coordenadas: Si TILE = 24 px, ¿qué línea calcula la COLUMNA de Bit? ✓ Math.floor(bit.x / TILE) ✗ bit.x * TILE ✗ Math.round(TILE / bit.x) ✗ bit.x % TILE — Explicación: dividir y truncar; % da la posición dentro de la casilla.
Nivel 2 – Lógica
5. Paredes: ¿Qué condición evita atravesar paredes? ✓ if (maze[nextRow][nextCol] !== WALL) { bit.dir = next; } ✗ if (maze[row][col] === WALL) bit.speed++ ✗ maze[nextRow][nextCol] = EMPTY ✗ while (true) bit.x++ — Explicación: revisar la casilla SIGUIENTE antes de avanzar.
6. Colisiones: ¿Cómo detectas que un bug alcanzó a Bit con posiciones decimales? ✓ Math.hypot(bit.x - bug.x, bit.y - bug.y) < 0.6 ✗ bit.x === bug.x && bit.y === bug.y ✗ bit.color === bug.color ✗ Math.hypot(...) > 0.6 — Explicación: la igualdad exacta casi nunca ocurre entre frames; usar distancia con umbral.
7. IA de persecución: ¿Qué línea elige el camino que ACERCA a NullPointer? ✓ options.sort((a, b) => dist(a, target) - dist(b, target))[0] ✗ el mismo sort invertido ✗ options[0] ✗ opción aleatoria — Explicación: algoritmo voraz; ordenar ascendente; invertido huye; aleatorio es el modo Debugger.
8. Temporizadores: El Debugger dura 6 s, ¿cuál es la forma correcta? ✓ state.debugUntil = state.time + 6; y cada frame const debugging = state.time < state.debugUntil; ✗ setTimeout(() => { bugs = [] }, 6000) ✗ for (let i = 0; i < 6000; i++) debugging = true ✗ state.debugUntil = 6 — Explicación: guardar el instante final y comparar con el tiempo de juego, que se detiene en pausa.
Nivel 3 – Concurrencia
9. Game loop: ¿Qué sincroniza el bucle con la pantalla? ✓ function loop(now) { update(now); draw(); requestAnimationFrame(loop); } ✗ while (true) { update(); draw(); } ✗ setInterval(loop, 0) ✗ loop(); loop(); loop(); — Explicación: rAF corre antes de cada refresco y se pausa en pestañas ocultas; while(true) congela el navegador.
10. Delta time: A 144 Hz Bit corre más rápido que a 60 Hz, ¿cómo se corrige? ✓ const dt = (now - last) / 1000; bit.x += speed * dt; ✗ bit.x += speed ✗ bit.x += speed / 144 ✗ bit.x += speed * fps — Explicación: multiplicar por el tiempo real transcurrido.
11. React: ¿Dónde guardas el estado que cambia 60 veces por segundo sin re-renderizar? ✓ const game = useRef<GameState>(initialState); ✗ useState + setX en cada frame ✗ variable local en el componente ✗ localStorage en cada frame — Explicación: useRef es mutable y no provoca render.
12. Persistencia segura: ¿Cómo guardas y lees el ranking de forma segura? ✓ localStorage.setItem('ranking', JSON.stringify(top10)) y al leer JSON.parse en try/catch + validar ✗ eval(localStorage.getItem('ranking')) ✗ board.innerHTML = localStorage.getItem('ranking') ✗ document.cookie = top10 — Explicación: eval/innerHTML permiten XSS; validar porque el usuario puede editar localStorage.

SEGURIDAD Y PRIVACIDAD:
- Nunca uses eval, new Function, innerHTML ni dangerouslySetInnerHTML. Todo texto del usuario se renderiza como texto de React.
- Sanitiza el alias (Unicode letras/números, espacio . _ -, máx. 16) y valida con type guards todo lo leído de localStorage dentro de try/catch (si está corrupto, empieza vacío). Limita el ranking a 10 entradas.
- Muestra bajo el input: "Usa un alias, no tu nombre completo. Solo se guarda en este navegador." No recolectes otros datos ni uses analítica.

ACCESIBILIDAD (WCAG 2.2 AA):
- html lang="es", enlace "Saltar al contenido", contraste AA, foco visible amarillo de 3 px, objetivos táctiles ≥ 44 px.
- Modales con role="dialog", aria-modal, aria-labelledby, foco atrapado y foco inicial en la primera opción; al responder, foco en "Continuar".
- Región aria-live para anunciar correcto/incorrecto y activaciones; el canvas con role="img" y aria-label descriptivo.
- El color nunca es la única señal (✓/✗, texto).

CALIDAD:
- Separa src/game (types, levels, questions, engine, renderer, audio, storage, session) de los componentes (App, HomeScreen, InstructionsScreen, LevelGate, GameScreen, QuestionModal, EndScreen, Toasts, ui).
- Dibuja las paredes una sola vez en un canvas fuera de pantalla (caché) y redibuja solo lo dinámico.
- Agrega tests con Vitest para: todos los puntos son alcanzables en los 3 laberintos, Bit no atraviesa paredes, bugs salen de la casa y los eliminados reviven, colisión/rescate, combo del Debugger, 12 preguntas con respuesta válida, no repetición de preguntas, racha y sanitización del alias.
- Meta tags de título y descripción en español.
```

---

## Prompts de ajuste (úsalos después, de a uno)

**1. Verificación de jugabilidad**
```
Juega el nivel 1 y revisa: Bit gira en los cruces al presionar la flecha un poco antes, nunca atraviesa paredes, el túnel lateral funciona, los bugs salen de la casa y, al tomar el Debugger, al tocarlos vuelven a la casa como ojos. Corrige lo que falle sin cambiar el diseño.
```

**2. Móvil**
```
Optimiza para móvil (390 × 844): HUD compacto, laberinto lo más grande posible pegado arriba, cruceta táctil de 52 px debajo, gestos de deslizar sobre el tablero con touch-action: none y sin scroll accidental de la página durante el juego.
```

**3. Revisión final**
```
Revisa accesibilidad con teclado de principio a fin (inicio → instrucciones → pasarela → juego → reto → final) y corrige cualquier error de consola. Confirma que no hay usos de window/localStorage fuera de useEffect.
```
