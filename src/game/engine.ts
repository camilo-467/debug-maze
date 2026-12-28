import { CHIP_FREEZE_SECONDS, INVULNERABLE_SECONDS, POINTS } from './levels'
import {
  DIR_VEC,
  MOVE_DIRS,
  OPPOSITE,
  type Bug,
  type BugKind,
  type Dir,
  type Entity,
  type GameState,
  type LevelConfig,
  type Point,
  type TileChar,
} from './types'

const EPS = 1e-6
const VALID_TILES = new Set<string>(['#', '.', 'o', 'C', 'P', 'H', '-', ' ', '_'])
const MAX_DT = 1 / 20 // evita "teletransportes" si el navegador se congela un momento

export interface EngineOptions {
  playerSpeedMultiplier?: number
  extraDebugSeconds?: number
  startScore?: number
  random?: () => number
}

/** Crea el estado inicial de un nivel a partir del texto del laberinto. */
export function createGame(level: LevelConfig, opts: EngineOptions = {}): GameState {
  const rows = level.maze.length
  const cols = level.maze[0]?.length ?? 0
  if (rows === 0 || cols === 0) throw new Error('Laberinto vacío')

  const grid: TileChar[][] = level.maze.map((line, r) => {
    if (line.length !== cols) throw new Error(`Fila ${r} con ancho inválido`)
    return [...line].map((ch) => {
      if (!VALID_TILES.has(ch)) throw new Error(`Casilla desconocida "${ch}" en fila ${r}`)
      return ch as TileChar
    })
  })

  let playerStart: Point | null = null
  let door: Point | null = null
  const house: Point[] = []
  let pellets = 0
  grid.forEach((row, y) =>
    row.forEach((ch, x) => {
      if (ch === 'P') {
        playerStart = { x, y }
        row[x] = ' '
      } else if (ch === '-') door = { x, y }
      else if (ch === 'H') house.push({ x, y })
      else if (ch === '.' || ch === 'o' || ch === 'C') pellets++
    }),
  )
  if (!playerStart || !door || house.length === 0) throw new Error('Falta P, puerta o casa en el laberinto')
  const doorPt: Point = door
  const start: Point = playerStart

  // La casa se ordena por cercanía a la columna de la puerta para repartir a los bugs.
  house.sort((a, b) => Math.abs(a.x - doorPt.x) - Math.abs(b.x - doorPt.x))
  const houseCenter = house[0] ?? { x: doorPt.x, y: doorPt.y + 1 }

  const bugs: Bug[] = level.bugs.map((b, i) => {
    const spawn = house[i % house.length] ?? houseCenter
    return {
      kind: b.kind,
      x: spawn.x,
      y: spawn.y,
      dir: 'none',
      status: 'house',
      frightened: false,
      releaseAt: b.releaseAfter,
      spawn: { ...spawn },
    }
  })

  return {
    level: {
      ...level,
      playerSpeed: level.playerSpeed * (opts.playerSpeedMultiplier ?? 1),
      debuggerSeconds: level.debuggerSeconds + (opts.extraDebugSeconds ?? 0),
    },
    grid,
    cols,
    rows,
    player: { x: start.x, y: start.y, dir: 'none', nextDir: 'none', speed: level.playerSpeed * (opts.playerSpeedMultiplier ?? 1) },
    playerStart: { ...start },
    houseExit: { x: doorPt.x, y: doorPt.y - 1 },
    houseCenter,
    bugs,
    time: 0,
    status: 'ready',
    pelletsLeft: pellets,
    score: opts.startScore ?? 0,
    debugUntil: 0,
    breakpointUntil: 0,
    invulnerableUntil: 0,
    combo: 0,
    phaseIndex: 0,
    phaseEndsAt: level.phases[0] ?? Number.POSITIVE_INFINITY,
    mode: 'scatter',
    particles: [],
    events: [],
    shakeUntil: 0,
  }
}

// ─────────────────────────── Utilidades de cuadrícula ───────────────────────────

export function wrapCol(state: GameState, col: number): number {
  return ((col % state.cols) + state.cols) % state.cols
}

export function tileAt(state: GameState, col: number, row: number): TileChar {
  if (row < 0 || row >= state.rows) return '#'
  return state.grid[row]?.[wrapCol(state, col)] ?? '#'
}

type Walker = 'player' | 'bug' | 'ghostly'

/** ¿Puede este tipo de personaje entrar en la casilla? */
export function canEnter(state: GameState, walker: Walker, col: number, row: number): boolean {
  const t = tileAt(state, col, row)
  if (t === '#' || t === '_') return false
  if (t === '-' || t === 'H') return walker === 'ghostly'
  return true
}

function isCentered(e: Entity): boolean {
  return Math.abs(e.x - Math.round(e.x)) < EPS && Math.abs(e.y - Math.round(e.y)) < EPS
}

function wrapEntity(state: GameState, e: Entity): void {
  if (e.x < -0.5) e.x += state.cols
  else if (e.x > state.cols - 0.5) e.x -= state.cols
}

/**
 * Avanza una entidad sobre la cuadrícula. Cada vez que pasa por el centro de una casilla
 * se llama a onCenter para decidir la dirección (girar, seguir o detenerse).
 */
function moveOnGrid(state: GameState, e: Entity, dist: number, onCenter: (e: Entity) => void): void {
  let remaining = dist
  for (let guard = 0; remaining > EPS && guard < 8; guard++) {
    if (isCentered(e)) {
      e.x = Math.round(e.x)
      e.y = Math.round(e.y)
      onCenter(e)
      if (e.dir === 'none') return
    }
    const v = DIR_VEC[e.dir]
    if (v.x === 0 && v.y === 0) return
    const pos = v.x !== 0 ? e.x : e.y
    const toNext = v.x + v.y > 0 ? Math.floor(pos + EPS) + 1 - pos : pos - (Math.ceil(pos - EPS) - 1)
    const step = Math.min(toNext, remaining)
    e.x += v.x * step
    e.y += v.y * step
    remaining -= step
    wrapEntity(state, e)
  }
}

function distSq(a: Point, b: Point): number {
  return (a.x - b.x) ** 2 + (a.y - b.y) ** 2
}

// ─────────────────────────── IA de los bugs ───────────────────────────

const SCATTER_CORNERS = (s: GameState): Record<BugKind, Point> => ({
  nullPointer: { x: s.cols - 2, y: -2 },
  infiniteLoop: { x: 1, y: -2 },
  offByOne: { x: 0, y: s.rows + 1 },
  raceCondition: { x: s.cols - 1, y: s.rows + 1 },
})

function chaseTarget(state: GameState, bug: Bug, rnd: () => number): Point {
  const p = { x: Math.round(state.player.x), y: Math.round(state.player.y) }
  const corner = SCATTER_CORNERS(state)[bug.kind]
  if (state.mode === 'scatter') return corner
  switch (bug.kind) {
    case 'nullPointer':
      return p
    case 'infiniteLoop': {
      const v = DIR_VEC[state.player.dir]
      return { x: p.x + v.x * 4, y: p.y + v.y * 4 }
    }
    case 'offByOne':
      return distSq(bug, p) > 36 ? p : corner
    case 'raceCondition':
      return rnd() < 0.55 ? p : { x: Math.floor(rnd() * state.cols), y: Math.floor(rnd() * state.rows) }
  }
}

/** Elige la dirección que acerca al objetivo sin dar media vuelta (salvo callejón sin salida). */
export function chooseDir(state: GameState, e: Entity, walker: Walker, target: Point | null, rnd: () => number): Dir {
  const col = Math.round(e.x)
  const row = Math.round(e.y)
  const open = MOVE_DIRS.filter((d) => canEnter(state, walker, col + DIR_VEC[d].x, row + DIR_VEC[d].y))
  if (open.length === 0) return 'none'
  const forward = open.filter((d) => d !== OPPOSITE[e.dir])
  const options = forward.length > 0 ? forward : open
  if (!target) return options[Math.floor(rnd() * options.length)] ?? options[0] ?? 'none'
  let best: Dir = options[0] ?? 'none'
  let bestD = Number.POSITIVE_INFINITY
  for (const d of options) {
    const next = { x: col + DIR_VEC[d].x, y: row + DIR_VEC[d].y }
    const dd = distSq(next, target)
    if (dd < bestD - EPS) {
      best = d
      bestD = dd
    }
  }
  return best
}

function bugSpeed(state: GameState, bug: Bug): number {
  let s = state.level.bugSpeed
  if (bug.status === 'eaten') return s * 2.2
  if (bug.status === 'house' || bug.status === 'leaving') return s * 0.6
  if (bug.frightened) s *= 0.55
  const row = Math.round(bug.y)
  const col = Math.round(bug.x)
  const inTunnel = (col <= 2 || col >= state.cols - 3) && tileAt(state, 0, row) !== '#'
  if (inTunnel) s *= 0.6
  if (bug.kind === 'raceCondition') s *= 1 + 0.25 * Math.sin(state.time * 3)
  return s
}

function updateBug(state: GameState, bug: Bug, dt: number, rnd: () => number): void {
  if (bug.status === 'house') {
    if (state.time >= bug.releaseAt) bug.status = 'leaving'
    else return
  }
  const frozen = state.time < state.breakpointUntil && bug.status !== 'eaten'
  if (frozen) return

  moveOnGrid(state, bug, bugSpeed(state, bug) * dt, (e) => {
    const col = Math.round(e.x)
    const row = Math.round(e.y)
    if (bug.status === 'leaving') {
      if (col === state.houseExit.x && row === state.houseExit.y) {
        bug.status = 'active'
        e.dir = 'none'
      } else {
        e.dir = chooseDir(state, e, 'ghostly', state.houseExit, rnd)
        return
      }
    }
    if (bug.status === 'eaten') {
      if (col === state.houseCenter.x && row === state.houseCenter.y) {
        bug.status = 'leaving'
        bug.frightened = false
        e.dir = chooseDir(state, e, 'ghostly', state.houseExit, rnd)
      } else {
        e.dir = chooseDir(state, e, 'ghostly', state.houseCenter, rnd)
      }
      return
    }
    const target = bug.frightened ? null : chaseTarget(state, bug, rnd)
    e.dir = chooseDir(state, e, 'bug', target, rnd)
  })
}

// ─────────────────────────── Jugador ───────────────────────────

/** Registra la dirección deseada (buffer): se aplica en el próximo cruce posible. */
export function setPlayerInput(state: GameState, dir: Dir): void {
  if (dir === 'none') return
  state.player.nextDir = dir
  if (state.status === 'ready') state.status = 'running'
}

function updatePlayer(state: GameState, dt: number): void {
  const p = state.player
  // Media vuelta inmediata, aunque esté entre dos casillas.
  if (p.nextDir !== 'none' && p.nextDir === OPPOSITE[p.dir]) {
    p.dir = p.nextDir
  }
  moveOnGrid(state, p, state.level.playerSpeed * dt, (e) => {
    const col = Math.round(e.x)
    const row = Math.round(e.y)
    const nv = DIR_VEC[p.nextDir]
    if (p.nextDir !== 'none' && canEnter(state, 'player', col + nv.x, row + nv.y)) {
      e.dir = p.nextDir
    } else {
      const v = DIR_VEC[e.dir]
      if (!canEnter(state, 'player', col + v.x, row + v.y)) e.dir = 'none'
    }
  })
}

function addFloating(state: GameState, x: number, y: number, text: string, color: string): void {
  state.particles.push({ x, y, text, color, born: state.time })
  if (state.particles.length > 24) state.particles.shift()
}

export function addScore(state: GameState, points: number, at?: Point, color = '#fde047'): void {
  state.score += points
  if (at) addFloating(state, at.x, at.y, `+${points}`, color)
}

function eatTile(state: GameState): void {
  const p = state.player
  const col = wrapCol(state, Math.round(p.x))
  const row = Math.round(p.y)
  if (Math.abs(p.x - Math.round(p.x)) > 0.35 || Math.abs(p.y - row) > 0.35) return
  const rowArr = state.grid[row]
  const t = rowArr?.[col]
  if (!rowArr || (t !== '.' && t !== 'o' && t !== 'C')) return
  rowArr[col] = ' '
  state.pelletsLeft--
  if (t === '.') {
    state.score += POINTS.pellet
    state.events.push({ type: 'pellet' })
  } else if (t === 'o') {
    addScore(state, POINTS.power, { x: col, y: row }, '#93c5fd')
    state.debugUntil = state.time + state.level.debuggerSeconds
    state.combo = 0
    for (const b of state.bugs) {
      if (b.status === 'active') {
        b.frightened = true
        b.dir = OPPOSITE[b.dir]
      }
    }
    state.events.push({ type: 'power' })
  } else {
    addScore(state, POINTS.chip, { x: col, y: row })
    state.events.push({ type: 'chip' })
  }
}

function checkCollisions(state: GameState): void {
  const p = state.player
  for (const b of state.bugs) {
    if (b.status === 'eaten' || b.status === 'house') continue
    if (Math.hypot(p.x - b.x, p.y - b.y) >= 0.6) continue
    if (b.frightened) {
      const points = POINTS.bugBase * 2 ** state.combo
      state.combo++
      b.status = 'eaten'
      b.frightened = false
      addScore(state, points, { x: b.x, y: b.y }, '#c4b5fd')
      state.events.push({ type: 'bugEaten', points, combo: state.combo })
    } else if (state.time >= state.invulnerableUntil) {
      state.status = 'caught'
      state.shakeUntil = state.time + 0.4
      state.events.push({ type: 'caught' })
      return
    }
  }
}

function updatePhase(state: GameState): void {
  if (state.time < state.phaseEndsAt) return
  state.phaseIndex++
  state.mode = state.phaseIndex % 2 === 0 ? 'scatter' : 'chase'
  const next = state.level.phases[state.phaseIndex]
  state.phaseEndsAt = next === undefined ? Number.POSITIVE_INFINITY : state.time + next
  // Al cambiar de modo, los bugs activos dan media vuelta (pista visual para el jugador).
  for (const b of state.bugs) if (b.status === 'active' && !b.frightened) b.dir = OPPOSITE[b.dir]
}

// Función aparte: TypeScript no puede saber que checkCollisions muta state.status.
function isCaught(state: GameState): boolean {
  return state.status === 'caught'
}

/** Un paso de simulación. dt en segundos. Devuelve y limpia los eventos del paso. */
export function step(state: GameState, rawDt: number, rnd: () => number = Math.random) {
  state.events = []
  if (state.status !== 'running') return state.events
  const dt = Math.min(Math.max(rawDt, 0), MAX_DT)
  state.time += dt

  updatePhase(state)
  if (state.debugUntil > 0 && state.time >= state.debugUntil) {
    state.debugUntil = 0
    for (const b of state.bugs) b.frightened = false
  }

  updatePlayer(state, dt)
  eatTile(state)
  checkCollisions(state)
  if (isCaught(state)) return state.events
  for (const b of state.bugs) updateBug(state, b, dt, rnd)
  checkCollisions(state)
  if (isCaught(state)) return state.events

  if (state.pelletsLeft <= 0) {
    state.status = 'cleared'
    state.events.push({ type: 'levelClear' })
  }
  state.particles = state.particles.filter((pt) => state.time - pt.born < 1.1)
  return state.events
}

/** Tras un rescate o un Firewall: todos vuelven a su sitio y Bit es invulnerable un momento. */
export function resetAfterCatch(state: GameState): void {
  const p = state.player
  p.x = state.playerStart.x
  p.y = state.playerStart.y
  p.dir = 'none'
  p.nextDir = 'none'
  state.bugs.forEach((b, i) => {
    b.x = b.spawn.x
    b.y = b.spawn.y
    b.dir = 'none'
    b.status = 'house'
    b.frightened = false
    b.releaseAt = state.time + 1 + i * 2
  })
  state.debugUntil = 0
  state.invulnerableUntil = state.time + INVULNERABLE_SECONDS
  state.status = 'ready'
}

/** Recompensa por responder bien un chip: los bugs quedan congelados (breakpoint). */
export function applyBreakpoint(state: GameState): void {
  state.breakpointUntil = state.time + CHIP_FREEZE_SECONDS
}

export function resume(state: GameState): void {
  if (state.status === 'ready' || state.status === 'caught') state.status = 'running'
}
