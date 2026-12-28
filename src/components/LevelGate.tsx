import { useEffect, useRef } from 'react'
import { BUG_INFO, LEVELS, PERKS } from '~/game/levels'
import type { Session } from '~/game/session'
import type { PerkId } from '~/game/types'
import { CharacterIcon, GlassPanel, StatTile } from './ui'

interface Props {
  session: Session
  /** true cuando se acaba de superar un nivel y hay que elegir mejora */
  choosingPerk: boolean
  onChoosePerk: (perk: PerkId) => void
  onStart: () => void
  onHome: () => void
}

/** "Pasarela" entre niveles: mapa de progreso, resumen del nivel superado y elección de mejora. */
export function LevelGate({ session, choosingPerk, onChoosePerk, onStart, onHome }: Props) {
  const level = LEVELS[session.levelIndex]
  const last = session.levels[session.levels.length - 1]
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => headingRef.current?.focus(), [choosingPerk])
  if (!level) return null

  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col gap-6 px-4 py-8">
      {/* Mapa de niveles */}
      <nav aria-label="Progreso de niveles" className="glass rounded-full px-4 py-3">
        <ol className="flex items-center justify-between gap-2">
          {LEVELS.map((l, i) => {
            const done = i < session.levels.length
            const current = !choosingPerk && i === session.levelIndex
            return (
              <li key={l.id} className="flex flex-1 items-center gap-2 last:flex-none">
                <span
                  className={`grid size-11 shrink-0 place-items-center rounded-full border-2 font-black ${
                    done ? 'border-emerald-200 bg-emerald-300 text-emerald-950' : current ? 'border-white text-white' : 'border-white/30 text-white/40'
                  }`}
                  style={current ? { boxShadow: `0 0 22px ${l.wallColor}`, background: `${l.wallColor}55` } : undefined}
                  aria-current={current ? 'step' : undefined}
                >
                  {done ? '✓' : i + 1}
                  <span className="sr-only">
                    {l.name} {done ? 'superado' : current ? 'actual' : 'bloqueado'}
                  </span>
                </span>
                <span className="hidden text-sm font-semibold text-white/80 sm:inline">{l.name.split('· ')[1]}</span>
                {i < LEVELS.length - 1 && <span className="mx-1 h-0.5 flex-1 rounded bg-white/25" aria-hidden="true" />}
              </li>
            )
          })}
        </ol>
      </nav>

      {choosingPerk && last ? (
        <>
          <header className="animate-rise text-center">
            <h1 ref={headingRef} tabIndex={-1} className="text-4xl font-black text-white outline-none sm:text-5xl">
              ¡Nivel {last.level} superado! 🎉
            </h1>
            <p className="mt-2 text-white/75">Elige una mejora para el siguiente nivel. Piensa en tu estrategia.</p>
          </header>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatTile label="Tiempo" value={`${Math.round(last.seconds)} s`} />
            <StatTile label="Bonus" value={`+${last.bonus.toLocaleString('es-CO')}`} accent="#fde047" />
            <StatTile label="Puntaje" value={session.score.toLocaleString('es-CO')} accent="#5eead4" />
            <StatTile label="Rescates" value={'🛟'.repeat(session.rescuesLeft) || '—'} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3" role="group" aria-label="Mejoras disponibles">
            {PERKS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onChoosePerk(p.id)}
                className="glass glass-dot animate-pop focus-ring group rounded-3xl p-6 pt-8 text-left transition hover:-translate-y-1 hover:bg-white/15"
              >
                <span className="font-mono text-3xl font-black text-amber-200" aria-hidden="true">
                  {p.icon}
                </span>
                <span className="mt-2 block text-xl font-extrabold text-white">{p.name}</span>
                <span className="block text-white/75">{p.description}</span>
                {session.perks.includes(p.id) && <span className="mt-2 block text-xs text-teal-200">Ya la tienes: se acumula.</span>}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <header className="animate-rise text-center">
            <p className="text-sm font-bold tracking-[0.3em] uppercase" style={{ color: level.wallColor }}>
              Nivel {level.index + 1} de {LEVELS.length}
            </p>
            <h1 ref={headingRef} tabIndex={-1} className="text-4xl font-black text-white outline-none sm:text-6xl">
              {level.name.split('· ')[1]}
            </h1>
            <p className="mt-2 text-white/75">{level.subtitle}</p>
          </header>
          <div className="grid gap-5 md:grid-cols-[1.2fr_1fr]">
            <GlassPanel title="bugs en este nivel" className="animate-rise">
              <ul className="flex flex-col gap-3 p-6">
                {level.bugs.map((b) => (
                  <li key={b.kind} className="flex items-center gap-3">
                    <CharacterIcon kind={b.kind} color="#fff" size={44} />
                    <div>
                      <p className="font-bold" style={{ color: BUG_INFO[b.kind].color }}>
                        {BUG_INFO[b.kind].name}
                      </p>
                      <p className="text-sm text-white/70">{BUG_INFO[b.kind].behavior}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </GlassPanel>
            <GlassPanel title="reglas del nivel" className="animate-rise">
              <ul className="space-y-2 p-6 text-white/85">
                <li>⚡ Velocidad de los bugs: {Math.round((level.bugSpeed / LEVELS[0]!.bugSpeed) * 100)} %</li>
                <li>
                  {'{}'} Debugger: {level.debuggerSeconds + 2 * session.perks.filter((p) => p === 'longDebug').length} s
                </li>
                <li>&lt;/&gt; 3 retos de código sobre {level.subtitle.toLowerCase()}</li>
                <li>🛟 Rescates disponibles: {session.rescuesLeft}</li>
                {session.firewalls > 0 && <li>🛡️ Firewalls: {session.firewalls}</li>}
                {session.perks.length > 0 && <li>Mejoras: {session.perks.map((p) => PERKS.find((x) => x.id === p)?.name).join(', ')}</li>}
              </ul>
            </GlassPanel>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <button type="button" onClick={onHome} className="btn-glass">
              Salir al inicio
            </button>
            <button type="button" onClick={onStart} className="btn-glass btn-primary px-10 text-lg">
              Comenzar nivel {level.index + 1} ▶
            </button>
          </div>
        </>
      )}
    </main>
  )
}
