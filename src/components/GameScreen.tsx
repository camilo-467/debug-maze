import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import type { SoundBoard } from '~/game/audio'
import { addScore, applyBreakpoint, createGame, resetAfterCatch, resume, setPlayerInput, step } from '~/game/engine'
import { BADGES, LEVELS } from '~/game/levels'
import { render } from '~/game/renderer'
import {
  applyAnswer,
  applyBugEaten,
  applyLevelClear,
  extraDebugSeconds,
  pickQuestion,
  playerSpeedMultiplier,
  type Session,
} from '~/game/session'
import type { BadgeId, Dir, GameState } from '~/game/types'
import { QuestionModal, type QuestionState } from './QuestionModal'
import type { Toast } from './Toasts'
import { ProgressBar } from './ui'

interface Props {
  session: Session
  muted: boolean
  sound: SoundBoard
  onToggleMute: () => void
  onToast: (t: Omit<Toast, 'id'>) => void
  onLevelClear: (s: Session) => void
  onGameOver: (s: Session) => void
  onExit: () => void
}

interface Hud {
  score: number
  progress: number
  debugLeft: number
  freezeLeft: number
  time: number
  status: GameState['status']
}

const KEY_TO_DIR: Record<string, Dir> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  w: 'up',
  s: 'down',
  a: 'left',
  d: 'right',
  W: 'up',
  S: 'down',
  A: 'left',
  D: 'right',
}

function shuffle<T>(arr: readonly T[]): T[] {
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j] as T, out[i] as T]
  }
  return out
}

export function GameScreen({ session, muted, sound, onToggleMute, onToast, onLevelClear, onGameOver, onExit }: Props) {
  const level = LEVELS[session.levelIndex] ?? LEVELS[0]!
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const boardRef = useRef<HTMLDivElement>(null)
  const engineRef = useRef<GameState | null>(null)
  if (!engineRef.current) {
    engineRef.current = createGame(level, {
      playerSpeedMultiplier: playerSpeedMultiplier(session),
      extraDebugSeconds: extraDebugSeconds(session),
      startScore: session.score,
    })
  }
  const sessionRef = useRef(session)
  const [liveSession, setLiveSession] = useState(session)
  const [question, setQuestion] = useState<QuestionState | null>(null)
  const questionRef = useRef<QuestionState | null>(null)
  const [paused, setPaused] = useState(false)
  const pausedRef = useRef(false)
  const [tile, setTile] = useState(24)
  const [hud, setHud] = useState<Hud>({ score: session.score, progress: 0, debugLeft: 0, freezeLeft: 0, time: 0, status: 'ready' })
  const [announce, setAnnounce] = useState('')
  const reducedMotion = useRef(false)
  const totalPellets = useRef(engineRef.current.pelletsLeft)

  const updateSession = useCallback((s: Session) => {
    sessionRef.current = s
    setLiveSession(s)
  }, [])

  const openQuestion = useCallback((q: QuestionState | null) => {
    questionRef.current = q
    setQuestion(q)
  }, [])

  const setPausedBoth = useCallback((p: boolean) => {
    pausedRef.current = p
    setPaused(p)
  }, [])

  const badgeToasts = useCallback(
    (ids: BadgeId[]) => {
      for (const id of ids) {
        const b = BADGES.find((x) => x.id === id)
        if (!b) continue
        sound.play('badge')
        onToast({ icon: b.icon, title: `Insignia: ${b.name}`, description: b.description, tone: 'badge' })
      }
    },
    [onToast, sound],
  )

  // Solo en desarrollo: expone el motor para pruebas automatizadas (se elimina del build).
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const w = window as unknown as { __debugMaze?: { engine: typeof engineRef; question: typeof questionRef } }
    w.__debugMaze = { engine: engineRef, question: questionRef }
    return () => {
      delete w.__debugMaze
    }
  }, [])

  // ── Tamaño del tablero: la casilla se ajusta al espacio disponible ──
  useEffect(() => {
    const el = boardRef.current
    const engine = engineRef.current
    if (!el || !engine) return
    reducedMotion.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const ro = new ResizeObserver(([entry]) => {
      if (!entry) return
      // Se resta el padding y el borde del marco de vidrio que rodea al canvas.
      const frame = 30
      const { width, height } = entry.contentRect
      setTile(Math.max(10, Math.floor(Math.min((width - frame) / engine.cols, (height - frame) / engine.rows))))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // ── Manejo de eventos del motor ──
  const handleEvents = useCallback(
    (events: ReturnType<typeof step>) => {
      const engine = engineRef.current
      if (!engine) return
      for (const ev of events) {
        switch (ev.type) {
          case 'pellet':
            if (Math.floor(engine.time * 8) % 2 === 0) sound.play('pellet')
            break
          case 'power':
            sound.play('power')
            setAnnounce('Debugger activado: puedes eliminar bugs.')
            break
          case 'bugEaten': {
            sound.play('bug')
            const res = applyBugEaten({ ...sessionRef.current, score: engine.score }, ev.combo)
            updateSession(res.session)
            badgeToasts(res.unlocked)
            break
          }
          case 'chip': {
            sound.play('chip')
            const q = pickQuestion(sessionRef.current, (session.levelIndex + 1) as 1 | 2 | 3)
            openQuestion({ context: 'chip', question: q, order: shuffle(q.options.map((o) => o.id)), chosenId: null, points: 0 })
            break
          }
          case 'caught': {
            sound.play('caught')
            const s = { ...sessionRef.current, score: engine.score, caughtThisLevel: true }
            if (s.firewalls > 0) {
              updateSession({ ...s, firewalls: s.firewalls - 1 })
              resetAfterCatch(engine)
              onToast({ icon: '🛡️', title: 'Firewall activado', description: 'Bloqueó el ataque. Presiona una dirección para seguir.', tone: 'info' })
            } else if (s.rescuesLeft > 0) {
              updateSession(s)
              const q = pickQuestion(s, (session.levelIndex + 1) as 1 | 2 | 3)
              openQuestion({ context: 'rescue', question: q, order: shuffle(q.options.map((o) => o.id)), chosenId: null, points: 0 })
            } else {
              sound.play('lose')
              onGameOver({ ...s, outcome: 'lost' })
            }
            break
          }
          case 'levelClear': {
            const res = applyLevelClear({ ...sessionRef.current }, engine.time, engine.score)
            sound.play(res.session.outcome === 'won' ? 'win' : 'level')
            badgeToasts(res.unlocked)
            updateSession(res.session)
            // Pequeña pausa para que se vea el tablero limpio
            window.setTimeout(() => onLevelClear(res.session), 700)
            break
          }
        }
      }
    },
    [badgeToasts, onGameOver, onLevelClear, onToast, openQuestion, session.levelIndex, sound, updateSession],
  )

  // ── Bucle principal (requestAnimationFrame + delta time) ──
  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    let raf = 0
    let last = performance.now()
    let hudAt = 0
    const loop = (now: number) => {
      const engine = engineRef.current
      if (!engine) return
      const dt = (now - last) / 1000
      last = now
      if (!pausedRef.current && !questionRef.current) handleEvents(step(engine, dt))
      const dpr = window.devicePixelRatio || 1
      const t = Number(canvas.dataset.tile) || 24
      const w = engine.cols * t
      const h = engine.rows * t
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
      }
      render(ctx, engine, { tile: t, playerColor: sessionRef.current.playerColor, reducedMotion: reducedMotion.current }, dpr)
      if (now - hudAt > 100) {
        hudAt = now
        setHud({
          score: engine.score,
          progress: 1 - engine.pelletsLeft / totalPellets.current,
          debugLeft: Math.max(0, engine.debugUntil - engine.time),
          freezeLeft: Math.max(0, engine.breakpointUntil - engine.time),
          time: engine.time,
          status: engine.status,
        })
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [handleEvents])

  // ── Entrada: teclado ──
  const input = useCallback(
    (dir: Dir) => {
      const engine = engineRef.current
      if (!engine || pausedRef.current || questionRef.current) return
      sound.unlock()
      setPlayerInput(engine, dir)
    },
    [sound],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (questionRef.current) return
      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        e.preventDefault()
        setPausedBoth(!pausedRef.current)
        return
      }
      const dir = KEY_TO_DIR[e.key]
      if (dir) {
        e.preventDefault()
        input(dir)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [input, setPausedBoth])

  // ── Entrada: deslizar en pantallas táctiles ──
  const swipeStart = useRef<{ x: number; y: number } | null>(null)
  const onPointerDown = (e: ReactPointerEvent) => {
    if (e.pointerType !== 'mouse') swipeStart.current = { x: e.clientX, y: e.clientY }
  }
  const onPointerUp = (e: ReactPointerEvent) => {
    const s = swipeStart.current
    swipeStart.current = null
    if (!s) return
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return
    input(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up')
  }

  // ── Respuestas ──
  const answer = useCallback(
    (optionId: string) => {
      const q = questionRef.current
      const engine = engineRef.current
      if (!q || !engine || q.chosenId !== null) return
      const res = applyAnswer({ ...sessionRef.current, score: engine.score }, q.question, optionId, q.context)
      const correct = optionId === q.question.correctId
      if (correct) {
        addScore(engine, res.points, { x: engine.player.x, y: engine.player.y }, '#86efac')
        if (q.context === 'chip') applyBreakpoint(engine)
        sound.play('correct')
        setAnnounce(`Correcto, más ${res.points} puntos.`)
      } else {
        sound.play('wrong')
        setAnnounce('Incorrecto. Lee la explicación.')
      }
      updateSession({ ...res.session, score: engine.score })
      badgeToasts(res.unlocked)
      openQuestion({ ...q, chosenId: optionId, points: res.points })
    },
    [badgeToasts, openQuestion, sound, updateSession],
  )

  const continueAfterAnswer = useCallback(() => {
    const q = questionRef.current
    const engine = engineRef.current
    if (!q || !engine) return
    const correct = q.chosenId === q.question.correctId
    openQuestion(null)
    if (q.context === 'rescue') {
      if (correct) {
        resetAfterCatch(engine)
        onToast({ icon: '🛟', title: '¡Rescatado!', description: 'Presiona una dirección para seguir.', tone: 'success' })
      } else {
        sound.play('lose')
        onGameOver({ ...sessionRef.current, score: engine.score, outcome: 'lost' })
      }
    } else {
      resume(engine)
    }
  }, [onGameOver, onToast, openQuestion, sound])

  const s = liveSession
  const tilePx = tile
  const boardW = (engineRef.current?.cols ?? 19) * tilePx
  const boardH = (engineRef.current?.rows ?? 21) * tilePx

  return (
    <main className="mx-auto flex h-dvh max-w-5xl flex-col gap-3 px-3 py-3 sm:px-4">
      {/* HUD */}
      <header className="glass glass-dot flex flex-wrap items-center gap-x-5 gap-y-2 rounded-3xl px-5 py-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold tracking-[0.2em] uppercase" style={{ color: level.wallColor }}>
            {level.name}
          </p>
          <p className="text-2xl font-black text-white tabular-nums" aria-label={`Puntaje ${hud.score}`}>
            {hud.score.toLocaleString('es-CO')}
          </p>
        </div>
        <div className="flex items-center gap-1 text-xl" aria-label={`Rescates restantes: ${s.rescuesLeft}`} title="Rescates">
          {Array.from({ length: 2 }, (_, i) => (
            <span key={i} className={i < s.rescuesLeft ? '' : 'opacity-25 grayscale'} aria-hidden="true">
              🛟
            </span>
          ))}
          {s.firewalls > 0 && (
            <span className="ml-1 text-base" aria-label={`Firewalls: ${s.firewalls}`}>
              🛡️×{s.firewalls}
            </span>
          )}
        </div>
        <div className="min-w-[140px] flex-1">
          <div className="mb-1 flex justify-between text-[11px] font-semibold text-white/60">
            <span>Código depurado</span>
            <span className="tabular-nums">{Math.round(hud.progress * 100)} %</span>
          </div>
          <ProgressBar value={hud.progress} color={level.wallColor} label="Progreso del nivel" />
        </div>
        <div className="flex items-center gap-2">
          {s.streak >= 2 && (
            <span className="rounded-full border border-amber-200/60 bg-amber-300/15 px-3 py-1 text-sm font-bold text-amber-100">
              🔥 x{s.streak}
            </span>
          )}
          <button
            type="button"
            className="btn-glass btn-round"
            onClick={() => {
              sound.unlock()
              onToggleMute()
            }}
            aria-label={muted ? 'Activar sonido' : 'Silenciar'}
            aria-pressed={muted}
          >
            {muted ? '🔇' : '🔊'}
          </button>
          <button type="button" className="btn-glass btn-round" onClick={() => setPausedBoth(true)} aria-label="Pausar">
            ❚❚
          </button>
        </div>
      </header>

      {/* Barras de efectos */}
      <div className="flex min-h-6 flex-wrap items-center gap-3 px-1 text-sm" aria-hidden={hud.debugLeft <= 0 && hud.freezeLeft <= 0}>
        {hud.debugLeft > 0 && (
          <div className="flex min-w-[180px] flex-1 items-center gap-2">
            <span className="font-mono font-black whitespace-nowrap text-sky-200">{'{}'} Debugger</span>
            <ProgressBar value={hud.debugLeft / (engineRef.current?.level.debuggerSeconds ?? 1)} color="#60a5fa" label="Tiempo de Debugger" />
          </div>
        )}
        {hud.freezeLeft > 0 && <span className="font-bold whitespace-nowrap text-sky-100">❚❚ Breakpoint {hud.freezeLeft.toFixed(1)} s</span>}
      </div>

      {/* Tablero */}
      <div ref={boardRef} className="relative grid min-h-0 flex-1 items-start justify-items-center sm:items-center">
        <div
          className="glass relative rounded-3xl p-2 sm:p-3"
          style={{ touchAction: 'none' }}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (swipeStart.current = null)}
        >
          <canvas
            ref={canvasRef}
            data-tile={tilePx}
            role="img"
            aria-label={`Laberinto del ${level.name}. Bit está en la casilla de inicio. Usa las flechas para moverte.`}
            style={{ width: boardW, height: boardH, display: 'block' }}
          />
          {hud.status === 'ready' && !question && !paused && (
            <div className="pointer-events-none absolute inset-x-0 top-[44%] flex justify-center">
              <p className="glass glass-strong animate-pop rounded-full px-5 py-2 text-center text-sm font-bold text-white sm:text-base">
                Presiona una flecha o desliza para empezar
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Cruceta táctil */}
      <nav aria-label="Controles táctiles" className="mx-auto grid grid-cols-3 gap-2 pb-1 sm:hidden">
        {(
          [
            ['', null],
            ['▲', 'up'],
            ['', null],
            ['◀', 'left'],
            ['▼', 'down'],
            ['▶', 'right'],
          ] as const
        ).map(([label, dir], i) =>
          dir ? (
            <button
              key={i}
              type="button"
              className="btn-glass btn-round"
              aria-label={{ up: 'Arriba', down: 'Abajo', left: 'Izquierda', right: 'Derecha' }[dir]}
              onPointerDown={(e) => {
                e.preventDefault()
                input(dir)
              }}
            >
              {label}
            </button>
          ) : (
            <span key={i} />
          ),
        )}
      </nav>

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      {question && <QuestionModal state={question} rescuesLeft={s.rescuesLeft} onAnswer={answer} onContinue={continueAfterAnswer} />}

      {paused && !question && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-slate-950/55 p-4 backdrop-blur-sm">
          <div role="dialog" aria-modal="true" aria-labelledby="pause-title" className="glass glass-strong glass-dot animate-pop w-full max-w-sm rounded-3xl p-8 pt-10 text-center">
            <h2 id="pause-title" className="text-3xl font-black text-white">
              Pausa
            </h2>
            <p className="mt-2 text-white/70">
              Tiempo en el nivel: {Math.floor(hud.time)} s · Puntaje: {hud.score.toLocaleString('es-CO')}
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <button type="button" autoFocus className="btn-glass btn-primary" onClick={() => setPausedBoth(false)}>
                ▶ Reanudar
              </button>
              <button type="button" className="btn-glass" onClick={onExit}>
                Abandonar y salir al inicio
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
