// Tipos compartidos del juego. Todo el motor trabaja en "unidades de casilla":
// x = 3 significa "centro de la columna 3".

export type Dir = 'up' | 'down' | 'left' | 'right' | 'none'

export const DIR_VEC: Readonly<Record<Dir, { readonly x: number; readonly y: number }>> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  none: { x: 0, y: 0 },
}

export const OPPOSITE: Readonly<Record<Dir, Dir>> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
  none: 'none',
}

export const MOVE_DIRS: readonly Exclude<Dir, 'none'>[] = ['up', 'left', 'down', 'right']

/**
 * Leyenda del laberinto:
 *  #  pared          .  punto de código     o  Debugger (power-up)
 *  C  chip de reto   P  inicio de Bit       H  casa de los bugs
 *  -  puerta (solo bugs)   ' ' suelo vacío  _  vacío (no se dibuja ni se pisa)
 */
export type TileChar = '#' | '.' | 'o' | 'C' | 'P' | 'H' | '-' | ' ' | '_'

export type BugKind = 'nullPointer' | 'infiniteLoop' | 'offByOne' | 'raceCondition'
export type BugStatus = 'house' | 'leaving' | 'active' | 'eaten'
export type GlobalMode = 'scatter' | 'chase'

export interface Point {
  x: number
  y: number
}

export interface Entity extends Point {
  dir: Dir
}

export interface Player extends Entity {
  nextDir: Dir
  speed: number
}

export interface Bug extends Entity {
  kind: BugKind
  status: BugStatus
  frightened: boolean
  releaseAt: number
  spawn: Point
}

export interface FloatingText {
  x: number
  y: number
  text: string
  color: string
  born: number
}

export type GameEvent =
  | { type: 'pellet' }
  | { type: 'power' }
  | { type: 'chip' }
  | { type: 'bugEaten'; points: number; combo: number }
  | { type: 'caught' }
  | { type: 'levelClear' }

export type EngineStatus = 'ready' | 'running' | 'caught' | 'cleared'

export interface LevelConfig {
  index: number
  id: 'syntax' | 'logic' | 'concurrency'
  name: string
  subtitle: string
  maze: readonly string[]
  wallColor: string
  playerSpeed: number
  bugSpeed: number
  debuggerSeconds: number
  bugs: readonly { kind: BugKind; releaseAfter: number }[]
  /** Duraciones alternas scatter/chase en segundos. La última fase es infinita. */
  phases: readonly number[]
}

export interface GameState {
  level: LevelConfig
  grid: TileChar[][]
  cols: number
  rows: number
  player: Player
  playerStart: Point
  houseExit: Point
  houseCenter: Point
  bugs: Bug[]
  time: number
  status: EngineStatus
  pelletsLeft: number
  score: number
  debugUntil: number
  breakpointUntil: number
  invulnerableUntil: number
  combo: number
  phaseIndex: number
  phaseEndsAt: number
  mode: GlobalMode
  particles: FloatingText[]
  events: GameEvent[]
  shakeUntil: number
}

export interface Question {
  id: string
  tier: 1 | 2 | 3
  topic: string
  prompt: string
  /** Fragmento de contexto opcional que se muestra sobre las opciones. */
  context?: string
  options: readonly { id: string; code: string }[]
  correctId: string
  explanation: string
  /** Código correcto con comentarios para la explicación. */
  solution: string
}

export type BadgeId =
  | 'first-commit'
  | 'streak-3'
  | 'bug-hunter'
  | 'exterminator'
  | 'survivor'
  | 'speedrunner'
  | 'clean-code'
  | 'flawless'
  | 'architect'

export interface Badge {
  id: BadgeId
  name: string
  description: string
  icon: string
}

export type PerkId = 'overclock' | 'firewall' | 'longDebug'

export interface Perk {
  id: PerkId
  name: string
  description: string
  icon: string
}
