import { BUG_INFO } from './levels'
import { DIR_VEC, type Bug, type Dir, type GameState } from './types'

export interface RenderOptions {
  tile: number
  playerColor: string
  reducedMotion: boolean
  /** Multiplicador del brillo (las miniaturas usan menos para no recortarse) */
  glow?: number
}

const wallCache = new WeakMap<GameState['level'], { canvas: HTMLCanvasElement; tile: number; dpr: number }>()

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

/** Las paredes no cambian: se dibujan una vez en un canvas fuera de pantalla. */
function getWallLayer(state: GameState, tile: number, dpr: number): HTMLCanvasElement {
  const cached = wallCache.get(state.level)
  if (cached && cached.tile === tile && cached.dpr === dpr) return cached.canvas

  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(state.cols * tile * dpr)
  canvas.height = Math.ceil(state.rows * tile * dpr)
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  ctx.scale(dpr, dpr)

  const isWall = (c: number, r: number) => state.level.maze[r]?.[c] === '#'
  const segments: [number, number, number, number][] = []
  const blocks: [number, number][] = []
  const pillars: [number, number][] = []
  for (let r = 0; r < state.rows; r++) {
    for (let c = 0; c < state.cols; c++) {
      if (!isWall(c, r)) continue
      const cx = (c + 0.5) * tile
      const cy = (r + 0.5) * tile
      // Un segmento es "interior" si tiene pared a ambos lados: no se dibuja (bloques macizos).
      if (isWall(c + 1, r) && !(isWall(c, r - 1) && isWall(c + 1, r - 1) && isWall(c, r + 1) && isWall(c + 1, r + 1)))
        segments.push([cx, cy, cx + tile, cy])
      if (isWall(c, r + 1) && !(isWall(c - 1, r) && isWall(c - 1, r + 1) && isWall(c + 1, r) && isWall(c + 1, r + 1)))
        segments.push([cx, cy, cx, cy + tile])
      if (isWall(c + 1, r) && isWall(c, r + 1) && isWall(c + 1, r + 1)) blocks.push([cx, cy])
      if (!isWall(c + 1, r) && !isWall(c - 1, r) && !isWall(c, r + 1) && !isWall(c, r - 1)) pillars.push([cx, cy])
    }
  }
  const stroke = (width: number, color: string, blur: number) => {
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.shadowColor = state.level.wallColor
    ctx.shadowBlur = blur
    ctx.beginPath()
    for (const [x1, y1, x2, y2] of segments) {
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
    }
    ctx.stroke()
  }
  // Capa "vidrio": trazo ancho translúcido + borde neón fino.
  stroke(tile * 0.62, 'rgba(255,255,255,0.07)', 0)
  stroke(tile * 0.62 - 2, 'rgba(148,163,184,0.10)', 0)
  // Bloques macizos 2×2: relleno de vidrio teñido
  ctx.fillStyle = `${state.level.wallColor}22`
  for (const [x, y] of blocks) ctx.fillRect(x, y, tile, tile)
  stroke(Math.max(1.5, tile * 0.08), state.level.wallColor, tile * 0.5)
  // Pilares sueltos: cuadrito neón (para no confundirlos con puntos)
  ctx.strokeStyle = state.level.wallColor
  ctx.lineWidth = Math.max(1.5, tile * 0.08)
  for (const [x, y] of pillars) {
    roundRect(ctx, x - tile * 0.22, y - tile * 0.22, tile * 0.44, tile * 0.44, tile * 0.1)
    ctx.stroke()
  }

  // Puerta de la casa de los bugs
  ctx.shadowBlur = 0
  state.level.maze.forEach((line, r) =>
    [...line].forEach((ch, c) => {
      if (ch !== '-') return
      ctx.fillStyle = 'rgba(251,113,133,0.8)'
      ctx.fillRect(c * tile + 2, (r + 0.5) * tile - 1.5, tile - 4, 3)
    }),
  )
  wallCache.set(state.level, { canvas, tile, dpr })
  return canvas
}

function drawEyes(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spread: number,
  r: number,
  dir: Dir,
  pupil: string,
  white = '#f8fafc',
): void {
  const v = DIR_VEC[dir]
  for (const side of [-1, 1]) {
    const ex = cx + side * spread
    ctx.fillStyle = white
    ctx.beginPath()
    ctx.arc(ex, cy, r, 0, Math.PI * 2)
    ctx.fill()
    // Las pupilas se desplazan en la dirección del movimiento (pregunta 3 del juego).
    ctx.fillStyle = pupil
    ctx.beginPath()
    ctx.arc(ex + v.x * r * 0.45, cy + v.y * r * 0.45, r * 0.5, 0, Math.PI * 2)
    ctx.fill()
  }
}

function drawPlayer(ctx: CanvasRenderingContext2D, state: GameState, o: RenderOptions): void {
  const { tile } = o
  const p = state.player
  if (state.time < state.invulnerableUntil && Math.floor(state.time * 10) % 2 === 0) return
  const moving = p.dir !== 'none' && state.status === 'running'
  const bob = moving && !o.reducedMotion ? Math.sin(state.time * 18) * tile * 0.03 : 0
  const cx = (p.x + 0.5) * tile
  const cy = (p.y + 0.5) * tile + bob
  const w = tile * 0.78
  const h = tile * 0.7

  // Antena con LED
  ctx.strokeStyle = o.playerColor
  ctx.lineWidth = Math.max(1, tile * 0.07)
  ctx.beginPath()
  ctx.moveTo(cx, cy - h / 2)
  ctx.lineTo(cx, cy - h / 2 - tile * 0.16)
  ctx.stroke()
  const blink = Math.floor(state.time * 3) % 2 === 0
  ctx.fillStyle = blink ? '#fde047' : '#fef9c3'
  ctx.beginPath()
  ctx.arc(cx, cy - h / 2 - tile * 0.18, tile * 0.07, 0, Math.PI * 2)
  ctx.fill()

  // Cuerpo
  ctx.shadowColor = o.playerColor
  ctx.shadowBlur = tile * 0.5 * (o.glow ?? 1)
  ctx.fillStyle = o.playerColor
  roundRect(ctx, cx - w / 2, cy - h / 2, w, h, tile * 0.2)
  ctx.fill()
  ctx.shadowBlur = 0
  // Brillo de vidrio
  ctx.fillStyle = 'rgba(255,255,255,0.35)'
  roundRect(ctx, cx - w / 2 + 2, cy - h / 2 + 2, w - 4, h * 0.25, tile * 0.12)
  ctx.fill()
  // Visor
  ctx.fillStyle = '#0f172a'
  roundRect(ctx, cx - w * 0.38, cy - h * 0.12, w * 0.76, h * 0.42, tile * 0.1)
  ctx.fill()
  drawEyes(ctx, cx, cy + h * 0.09, w * 0.18, tile * 0.08, p.dir, '#0f172a', '#e0fffa')
}

function drawBug(ctx: CanvasRenderingContext2D, state: GameState, bug: Bug, o: RenderOptions): void {
  const { tile } = o
  const cx = (bug.x + 0.5) * tile
  const cy = (bug.y + 0.5) * tile
  const eyesOnly = bug.status === 'eaten'
  const debugLeft = state.debugUntil - state.time
  const flashing = bug.frightened && debugLeft < 1.5 && Math.floor(state.time * 6) % 2 === 0
  const base = BUG_INFO[bug.kind].color
  const color = bug.frightened ? (flashing ? '#f8fafc' : '#60a5fa') : base
  const frozen = state.time < state.breakpointUntil && !eyesOnly

  if (!eyesOnly) {
    const wiggle = o.reducedMotion || frozen ? 0 : Math.sin(state.time * 20 + bug.spawn.x) * tile * 0.05
    // Patas (3 por lado)
    ctx.strokeStyle = color
    ctx.lineWidth = Math.max(1, tile * 0.06)
    ctx.lineCap = 'round'
    for (let i = -1; i <= 1; i++) {
      const ly = cy + i * tile * 0.16
      const off = i % 2 === 0 ? wiggle : -wiggle
      ctx.beginPath()
      ctx.moveTo(cx - tile * 0.22, ly)
      ctx.lineTo(cx - tile * 0.44, ly + off)
      ctx.moveTo(cx + tile * 0.22, ly)
      ctx.lineTo(cx + tile * 0.44, ly - off)
      ctx.stroke()
    }
    // Antenas
    ctx.beginPath()
    ctx.moveTo(cx - tile * 0.08, cy - tile * 0.28)
    ctx.quadraticCurveTo(cx - tile * 0.18, cy - tile * 0.48, cx - tile * 0.3, cy - tile * 0.44)
    ctx.moveTo(cx + tile * 0.08, cy - tile * 0.28)
    ctx.quadraticCurveTo(cx + tile * 0.18, cy - tile * 0.48, cx + tile * 0.3, cy - tile * 0.44)
    ctx.stroke()
    // Caparazón
    ctx.shadowColor = color
    ctx.shadowBlur = tile * 0.45 * (o.glow ?? 1)
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(cx, cy + tile * 0.02, tile * 0.27, tile * 0.33, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.strokeStyle = 'rgba(15,23,42,0.55)'
    ctx.lineWidth = Math.max(1, tile * 0.04)
    ctx.beginPath()
    ctx.moveTo(cx, cy - tile * 0.05)
    ctx.lineTo(cx, cy + tile * 0.33)
    ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,0.28)'
    ctx.beginPath()
    ctx.ellipse(cx - tile * 0.1, cy - tile * 0.12, tile * 0.06, tile * 0.1, -0.4, 0, Math.PI * 2)
    ctx.fill()
  }
  if (bug.frightened) {
    // Ojos en "x": el bug está siendo depurado
    ctx.strokeStyle = '#0f172a'
    ctx.lineWidth = Math.max(1, tile * 0.05)
    for (const side of [-1, 1]) {
      const ex = cx + side * tile * 0.1
      const ey = cy - tile * 0.12
      const r = tile * 0.05
      ctx.beginPath()
      ctx.moveTo(ex - r, ey - r)
      ctx.lineTo(ex + r, ey + r)
      ctx.moveTo(ex + r, ey - r)
      ctx.lineTo(ex - r, ey + r)
      ctx.stroke()
    }
  } else {
    drawEyes(ctx, cx, cy - tile * 0.12, tile * 0.1, tile * 0.075, bug.dir, '#0f172a')
  }
  if (frozen) {
    // Icono de pausa dibujado a mano (los emojis no existen en todas las fuentes)
    ctx.fillStyle = 'rgba(186,230,253,0.95)'
    const bw = tile * 0.08
    const bh = tile * 0.26
    ctx.fillRect(cx - bw * 1.6, cy - tile * 0.68, bw, bh)
    ctx.fillRect(cx + bw * 0.6, cy - tile * 0.68, bw, bh)
  }
}

export function render(ctx: CanvasRenderingContext2D, state: GameState, o: RenderOptions, dpr: number): void {
  const { tile } = o
  const w = state.cols * tile
  const h = state.rows * tile
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, w, h)

  ctx.save()
  if (!o.reducedMotion && state.time < state.shakeUntil) {
    ctx.translate((Math.random() - 0.5) * tile * 0.3, (Math.random() - 0.5) * tile * 0.3)
  }

  ctx.drawImage(getWallLayer(state, tile, dpr), 0, 0, w, h)

  // Puntos, Debuggers y chips
  const pulse = o.reducedMotion ? 1 : 0.85 + Math.sin(state.time * 5) * 0.15
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (let r = 0; r < state.rows; r++) {
    const row = state.grid[r]
    if (!row) continue
    for (let c = 0; c < state.cols; c++) {
      const t = row[c]
      const cx = (c + 0.5) * tile
      const cy = (r + 0.5) * tile
      if (t === '.') {
        ctx.fillStyle = 'rgba(226,232,240,0.85)'
        ctx.beginPath()
        ctx.arc(cx, cy, Math.max(1.5, tile * 0.08), 0, Math.PI * 2)
        ctx.fill()
      } else if (t === 'o') {
        ctx.shadowColor = '#60a5fa'
        ctx.shadowBlur = tile * 0.6 * pulse
        ctx.fillStyle = '#bfdbfe'
        ctx.font = `800 ${Math.round(tile * 0.55 * pulse)}px ui-monospace, monospace`
        ctx.fillText('{}', cx, cy + 1)
        ctx.shadowBlur = 0
      } else if (t === 'C') {
        const s = tile * 0.72 * pulse
        ctx.shadowColor = '#fde047'
        ctx.shadowBlur = tile * 0.7
        ctx.fillStyle = 'rgba(253,224,71,0.95)'
        roundRect(ctx, cx - s / 2, cy - s / 2, s, s, tile * 0.14)
        ctx.fill()
        ctx.shadowBlur = 0
        ctx.fillStyle = '#1e1b4b'
        ctx.font = `800 ${Math.round(tile * 0.3)}px ui-monospace, monospace`
        ctx.fillText('</>', cx, cy + 1)
      }
    }
  }

  for (const b of state.bugs) drawBug(ctx, state, b, o)
  drawPlayer(ctx, state, o)

  // Textos flotantes de puntos (feedback inmediato)
  ctx.font = `800 ${Math.round(tile * 0.5)}px ui-sans-serif, system-ui, sans-serif`
  for (const pt of state.particles) {
    const age = state.time - pt.born
    ctx.globalAlpha = Math.max(0, 1 - age / 1.1)
    ctx.fillStyle = pt.color
    ctx.fillText(pt.text, (pt.x + 0.5) * tile, (pt.y + 0.2 - age * 1.2) * tile)
  }
  ctx.globalAlpha = 1
  ctx.restore()
}

/** Dibuja un personaje suelto (para la portada y las instrucciones). */
export function drawCharacterPreview(
  canvas: HTMLCanvasElement,
  kind: 'player' | Bug['kind'],
  playerColor: string,
  t: number,
): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const dpr = window.devicePixelRatio || 1
  const size = canvas.clientWidth || 48
  if (canvas.width !== Math.round(size * dpr)) {
    canvas.width = Math.round(size * dpr)
    canvas.height = Math.round(size * dpr)
  }
  const tile = size * 0.9
  const fake = {
    time: t,
    invulnerableUntil: 0,
    debugUntil: 0,
    breakpointUntil: 0,
    status: 'running',
    player: { x: 0, y: 0, dir: 'right', nextDir: 'none', speed: 0 },
  } as unknown as GameState
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, size, size)
  ctx.translate((size - tile) / 2, (size - tile) / 2 + tile * 0.04)
  const opts: RenderOptions = { tile, playerColor, reducedMotion: false, glow: 0.3 }
  if (kind === 'player') drawPlayer(ctx, fake, opts)
  else
    drawBug(
      ctx,
      fake,
      { kind, x: 0, y: 0, dir: Math.floor(t) % 2 === 0 ? 'left' : 'right', status: 'active', frightened: false, releaseAt: 0, spawn: { x: 0, y: 0 } },
      opts,
    )
}
