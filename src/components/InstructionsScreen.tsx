import { useEffect, useRef } from 'react'
import { BADGES, BUG_INFO, MAX_RESCUES, POINTS } from '~/game/levels'
import type { BugKind } from '~/game/types'
import { CharacterIcon, GlassPanel } from './ui'

interface Props {
  playerColor: string
  canStart: boolean
  onStart: () => void
  onBack: () => void
}

export function InstructionsScreen({ playerColor, canStart, onStart, onBack }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => headingRef.current?.focus(), [])

  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col gap-6 px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 ref={headingRef} tabIndex={-1} className="text-4xl font-black text-white outline-none sm:text-5xl">
          Cómo jugar
        </h1>
        <div className="flex gap-3">
          <button type="button" onClick={onBack} className="btn-glass">
            ← Inicio
          </button>
          {canStart && (
            <button type="button" onClick={onStart} className="btn-glass btn-primary px-8">
              ¡Entendido, a jugar! ▶
            </button>
          )}
        </div>
      </header>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <GlassPanel title="objetivo" className="animate-rise">
          <div className="flex gap-4 p-6">
            <CharacterIcon kind="player" color={playerColor} size={56} />
            <p className="text-white/85">
              Guía a <strong className="text-white">Bit</strong> por el laberinto y recoge <strong>todos</strong> los puntos de código,
              Debuggers y chips para limpiar el nivel. Supera los 3 niveles para ganar.
            </p>
          </div>
        </GlassPanel>

        <GlassPanel title="controles" className="animate-rise">
          <div className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 p-6 text-white/85">
            <span className="flex gap-1 font-mono" aria-hidden="true">
              {['↑', '←', '↓', '→'].map((k) => (
                <kbd key={k} className="glass grid size-8 place-items-center rounded-lg text-sm">
                  {k}
                </kbd>
              ))}
            </span>
            <span>Flechas o W A S D para moverte</span>
            <kbd className="glass rounded-lg px-2 py-1 font-mono text-sm">P / Esc</kbd>
            <span>Pausar</span>
            <span className="text-2xl" aria-hidden="true">
              👆
            </span>
            <span>En móvil: desliza o usa la cruceta</span>
            <kbd className="glass rounded-lg px-2 py-1 font-mono text-sm">1 – 4</kbd>
            <span>Responder en los retos</span>
          </div>
        </GlassPanel>

        <GlassPanel title="retos de código" className="animate-rise">
          <div className="space-y-2 p-6 text-white/85">
            <p>
              <span className="mr-2 rounded-md bg-yellow-300 px-1.5 font-mono text-sm font-black text-indigo-950">&lt;/&gt;</span>
              Los <strong>chips</strong> abren una pregunta sobre el código de este juego.
            </p>
            <p>
              ✅ Correcto: <strong>+{POINTS.answerBase}</strong> pts (más con racha) y un <strong>breakpoint</strong> que congela a los bugs 3 s.
            </p>
            <p>❌ Incorrecto: ves la explicación y la solución, y sigues jugando.</p>
          </div>
        </GlassPanel>

        <GlassPanel title="rescates" className="animate-rise">
          <div className="space-y-2 p-6 text-white/85">
            <p>
              Si un bug te atrapa, puedes seguir respondiendo una pregunta. Tienes <strong>{MAX_RESCUES} rescates</strong> por partida (🛟🛟).
            </p>
            <p>✅ Correcto: vuelves al inicio del nivel y sigues jugando.</p>
            <p>❌ Incorrecto, o te atrapan sin rescates: <strong>fin del juego</strong>.</p>
          </div>
        </GlassPanel>

        <GlassPanel title="debugger" className="animate-rise">
          <div className="space-y-2 p-6 text-white/85">
            <p>
              <span className="mr-2 font-mono text-xl font-black text-sky-200">{'{}'}</span>
              Toma el <strong>Debugger</strong>: los bugs se vuelven azules y puedes eliminarlos.
            </p>
            <p>
              Cada bug seguido vale el doble: {POINTS.bugBase} → {POINTS.bugBase * 2} → {POINTS.bugBase * 4} → {POINTS.bugBase * 8}.
            </p>
            <p>Cuando parpadean en blanco, ¡se acaba el efecto!</p>
          </div>
        </GlassPanel>

        <GlassPanel title="puntos y bonus" className="animate-rise">
          <ul className="space-y-1 p-6 text-white/85">
            <li>Punto de código: {POINTS.pellet} · Debugger: {POINTS.power}</li>
            <li>Nivel completado: +{POINTS.levelClear}</li>
            <li>Bonus por tiempo: hasta +{POINTS.timeBonusWindow * POINTS.timeBonusPerSecond}</li>
            <li>Sin ser atrapado: +{POINTS.noCatchBonus}</li>
            <li>Entre niveles eliges una mejora: Overclock, Firewall o Debugger extendido.</li>
          </ul>
        </GlassPanel>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <GlassPanel title="conoce a los bugs" className="animate-rise">
          <ul className="grid gap-3 p-6 sm:grid-cols-2">
            {(Object.keys(BUG_INFO) as BugKind[]).map((k) => (
              <li key={k} className="flex items-center gap-3">
                <CharacterIcon kind={k} color="#fff" size={44} />
                <div>
                  <p className="font-bold" style={{ color: BUG_INFO[k].color }}>
                    {BUG_INFO[k].name}
                  </p>
                  <p className="text-sm text-white/70">{BUG_INFO[k].behavior}</p>
                </div>
              </li>
            ))}
          </ul>
        </GlassPanel>
        <GlassPanel title="insignias" className="animate-rise">
          <ul className="grid gap-2 p-6 sm:grid-cols-2">
            {BADGES.map((b) => (
              <li key={b.id} className="flex items-start gap-2 text-sm">
                <span className="text-lg" aria-hidden="true">
                  {b.icon}
                </span>
                <span>
                  <strong className="text-white">{b.name}:</strong> <span className="text-white/70">{b.description}</span>
                </span>
              </li>
            ))}
          </ul>
        </GlassPanel>
      </div>
    </main>
  )
}
