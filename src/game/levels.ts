import type { Badge, BugKind, LevelConfig, Perk } from './types'

// Tres laberintos de 19 × 21 casillas. Validados por tests: todo punto es alcanzable.
const MAZE_SYNTAX = [
  '###################',
  '#C.......#.......o#',
  '#.##.###.#.###.##.#',
  '#.##.###.#.###.##.#',
  '#.................#',
  '#.##.#.#####.#.##.#',
  '#....#...#...#....#',
  '####.###.#.###.####',
  '___#.#.......#.#___',
  '####.#.##-##.#.####',
  '    ...#HHH#...    ',
  '####.#.#####.#.####',
  '___#.#.......#.#___',
  '####.#.#####.#.####',
  '#........#........#',
  '#.##.###.#.###.##.#',
  '#o.#.....P.....#.C#',
  '##.#.#.#####.#.#.##',
  '#....#...#...#....#',
  '#C######.#.######o#',
  '###################',
] as const

const MAZE_LOGIC = [
  '###################',
  '#o...#.......#...o#',
  '#.#.##.#####.##.#.#',
  '#.#.............#.#',
  '#.#.###.#.#.###.#.#',
  '#C......#.#......C#',
  '###.###.#.#.###.###',
  '#...#.........#...#',
  '#.#.#.###-###.#.#.#',
  '#.#...#HHHHH#...#.#',
  '#.###.#######.###.#',
  '....#.........#....',
  '###.#.#######.#.###',
  '#.................#',
  '#.##.###.#.###.##.#',
  '#o.#.....P.....#.o#',
  '##.#.#.#####.#.#.##',
  '#....#...#...#....#',
  '#.######.#.######.#',
  '#........C........#',
  '###################',
] as const

const MAZE_CONCURRENCY = [
  '###################',
  '#C.......#.......C#',
  '#.###.##.#.##.###.#',
  '#o#.............#o#',
  '#.#.##.#####.##.#.#',
  '#......#...#......#',
  '####.#.#.#.#.#.####',
  '#....#.......#....#',
  '#.####.##-##.####.#',
  '#......#HHH#......#',
  '####.#.#####.#.####',
  '.....#.......#.....',
  '####.#.#####.#.####',
  '#........#........#',
  '#.##.###.#.###.##.#',
  '#o.#.....P.....#.o#',
  '##.#.#.#####.#.#.##',
  '#....#...C...#....#',
  '#.######.#.######.#',
  '#.................#',
  '###################',
] as const

export const LEVELS: readonly LevelConfig[] = [
  {
    index: 0,
    id: 'syntax',
    name: 'Nivel 1 · Sintaxis',
    subtitle: 'Movimiento, teclado y coordenadas',
    maze: MAZE_SYNTAX,
    wallColor: '#5eead4',
    playerSpeed: 5.2,
    bugSpeed: 4.1,
    debuggerSeconds: 7,
    bugs: [
      { kind: 'nullPointer', releaseAfter: 1 },
      { kind: 'offByOne', releaseAfter: 5 },
    ],
    phases: [7, 20, 7, 20, 5],
  },
  {
    index: 1,
    id: 'logic',
    name: 'Nivel 2 · Lógica',
    subtitle: 'Colisiones, reglas e inteligencia de los bugs',
    maze: MAZE_LOGIC,
    wallColor: '#a78bfa',
    playerSpeed: 5.4,
    bugSpeed: 4.7,
    debuggerSeconds: 5,
    bugs: [
      { kind: 'nullPointer', releaseAfter: 1 },
      { kind: 'infiniteLoop', releaseAfter: 3 },
      { kind: 'offByOne', releaseAfter: 7 },
    ],
    phases: [6, 22, 6, 22, 4],
  },
  {
    index: 2,
    id: 'concurrency',
    name: 'Nivel 3 · Concurrencia',
    subtitle: 'Bucle del juego, estado y persistencia',
    maze: MAZE_CONCURRENCY,
    wallColor: '#fbbf24',
    playerSpeed: 5.6,
    bugSpeed: 5.2,
    debuggerSeconds: 3.5,
    bugs: [
      { kind: 'nullPointer', releaseAfter: 0.5 },
      { kind: 'infiniteLoop', releaseAfter: 2 },
      { kind: 'offByOne', releaseAfter: 5 },
      { kind: 'raceCondition', releaseAfter: 8 },
    ],
    phases: [5, 25, 4, 25, 3],
  },
]

export const MAX_RESCUES = 2
export const CHIP_FREEZE_SECONDS = 3
export const INVULNERABLE_SECONDS = 2
export const SPEEDRUN_SECONDS = 90

export const POINTS = {
  pellet: 10,
  power: 50,
  chip: 25,
  bugBase: 200,
  answerBase: 300,
  answerStreakStep: 100,
  answerMax: 700,
  rescueCorrect: 200,
  levelClear: 1000,
  noCatchBonus: 500,
  timeBonusPerSecond: 5,
  timeBonusWindow: 150,
} as const

export const BUG_INFO: Readonly<Record<BugKind, { name: string; color: string; behavior: string }>> = {
  nullPointer: {
    name: 'NullPointer',
    color: '#fb7185',
    behavior: 'Te persigue directo a tu casilla.',
  },
  infiniteLoop: {
    name: 'InfiniteLoop',
    color: '#c084fc',
    behavior: 'Apunta 4 casillas delante de ti para cerrarte el paso.',
  },
  offByOne: {
    name: 'OffByOne',
    color: '#fb923c',
    behavior: 'Te persigue de lejos, pero se aleja cuando está cerca.',
  },
  raceCondition: {
    name: 'RaceCondition',
    color: '#4ade80',
    behavior: 'Impredecible: a veces te persigue, a veces no.',
  },
}

export const BADGES: readonly Badge[] = [
  { id: 'first-commit', name: 'Primer commit', description: 'Responde bien tu primera pregunta.', icon: '✓' },
  { id: 'streak-3', name: 'Racha x3', description: '3 respuestas correctas seguidas.', icon: '🔥' },
  { id: 'bug-hunter', name: 'Cazabugs', description: 'Elimina tu primer bug con el Debugger.', icon: '🪲' },
  { id: 'exterminator', name: 'Exterminador', description: 'Elimina 3 bugs con un solo Debugger.', icon: '💥' },
  { id: 'survivor', name: 'Superviviente', description: 'Usa un rescate y sigue jugando.', icon: '🛟' },
  { id: 'speedrunner', name: 'Speedrunner', description: 'Termina un nivel en menos de 90 s.', icon: '⚡' },
  { id: 'clean-code', name: 'Código limpio', description: 'Termina un nivel sin que te atrapen.', icon: '✨' },
  { id: 'flawless', name: 'Cero bugs en producción', description: 'Termina el juego sin fallar ninguna pregunta.', icon: '💎' },
  { id: 'architect', name: 'Arquitecto/a', description: 'Completa los 3 niveles.', icon: '🏆' },
]

export const PERKS: readonly Perk[] = [
  { id: 'overclock', name: 'Overclock', description: 'Bit se mueve un 12 % más rápido.', icon: '⚡' },
  { id: 'firewall', name: 'Firewall', description: 'Bloquea una captura sin gastar rescate.', icon: '🛡️' },
  { id: 'longDebug', name: 'Debugger extendido', description: 'El Debugger dura 2 s más.', icon: '{ }' },
]
