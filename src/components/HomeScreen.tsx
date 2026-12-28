import { useId, useState, type FormEvent } from 'react'
import { BADGES, BUG_INFO, LEVELS } from '~/game/levels'
import { NAME_MAX, PLAYER_COLORS, sanitizeName, type RankingEntry, type Settings } from '~/game/storage'
import type { BugKind } from '~/game/types'
import { CharacterIcon, GlassPanel } from './ui'

interface Props {
  settings: Settings
  ranking: RankingEntry[]
  onSettings: (s: Settings) => void
  onPlay: () => void
  onHowTo: () => void
}

export function HomeScreen({ settings, ranking, onSettings, onPlay, onHowTo }: Props) {
  const nameId = useId()
  const [error, setError] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const name = sanitizeName(settings.name)
    if (name.length < 2) {
      setError('Escribe un alias de al menos 2 caracteres (letras, números, espacio, punto, guion).')
      return
    }
    setError('')
    onSettings({ ...settings, name })
    onPlay()
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col gap-6 px-4 py-8 sm:py-12">
      <header className="animate-rise text-center">
        <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1 text-xs font-semibold tracking-[0.25em] text-white/80 uppercase">
          Juego educativo · Laberinto
        </p>
        <h1 className="text-5xl font-black tracking-tight text-white sm:text-7xl">
          Debug{' '}
          <span className="bg-gradient-to-r from-teal-200 via-sky-300 to-violet-300 bg-clip-text text-transparent">Maze</span>
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-lg text-white/75">
          Recorre el código, esquiva los bugs y resuelve retos de programación para llegar al podio.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
        <GlassPanel title="nueva partida" className="animate-rise">
          <form onSubmit={submit} className="flex flex-col gap-5 p-6 sm:p-8" noValidate>
            <div className="flex items-center gap-4">
              <div className="animate-float glass grid size-20 shrink-0 place-items-center rounded-2xl">
                <CharacterIcon kind="player" color={settings.color} size={64} />
              </div>
              <div>
                <h2 className="text-2xl font-extrabold text-white">Eres Bit</h2>
                <p className="text-white/70">Un robot depurador que limpia el código punto por punto.</p>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor={nameId} className="text-sm font-semibold text-white/85">
                Tu alias para el ranking
              </label>
              <input
                id={nameId}
                value={settings.name}
                maxLength={NAME_MAX}
                autoComplete="nickname"
                spellCheck={false}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${nameId}-err` : `${nameId}-hint`}
                onChange={(e) => onSettings({ ...settings, name: e.target.value.slice(0, NAME_MAX) })}
                placeholder="type :"
                className="focus-ring glass w-full rounded-full px-5 py-3 font-mono text-white placeholder:text-white/40"
              />
              {error ? (
                <p id={`${nameId}-err`} className="text-sm font-semibold text-rose-200">
                  {error}
                </p>
              ) : (
                <p id={`${nameId}-hint`} className="text-xs text-white/55">
                  Usa un alias, no tu nombre completo. Solo se guarda en este navegador.
                </p>
              )}
            </div>

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-semibold text-white/85">Color de Bit</legend>
              <div className="flex flex-wrap gap-3">
                {PLAYER_COLORS.map((c) => (
                  <label key={c} className="cursor-pointer">
                    <input
                      type="radio"
                      name="bit-color"
                      value={c}
                      checked={settings.color === c}
                      onChange={() => onSettings({ ...settings, color: c })}
                      className="peer sr-only"
                    />
                    <span
                      className="block size-11 rounded-full border-2 border-white/30 transition peer-checked:scale-110 peer-checked:border-white peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-yellow-300"
                      style={{ background: c, boxShadow: settings.color === c ? `0 0 18px ${c}` : undefined }}
                    />
                    <span className="sr-only">Color {c}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="flex flex-wrap gap-3 pt-1">
              <button type="submit" className="btn-glass btn-primary px-8 text-lg">
                ▶ Jugar
              </button>
              <button type="button" onClick={onHowTo} className="btn-glass">
                ? Cómo jugar
              </button>
            </div>
          </form>
        </GlassPanel>

        <div className="flex flex-col gap-6">
          <GlassPanel title="ranking local" className="animate-rise">
            <div className="p-6">
              {ranking.length === 0 ? (
                <p className="text-white/70">Aún no hay partidas. ¡Sé la primera persona en el podio!</p>
              ) : (
                <ol className="flex flex-col gap-2">
                  {ranking.slice(0, 5).map((r, i) => (
                    <li key={r.id} className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/5 px-4 py-2">
                      <span className="w-7 text-center text-lg" aria-hidden="true">
                        {['🥇', '🥈', '🥉'][i] ?? `${i + 1}.`}
                      </span>
                      <span className="flex-1 truncate font-semibold text-white">
                        <span className="sr-only">Puesto {i + 1}: </span>
                        {r.name}
                      </span>
                      <span className="font-mono font-bold text-teal-200 tabular-nums">{r.score.toLocaleString('es-CO')}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </GlassPanel>

          <GlassPanel title="bugs conocidos" className="animate-rise">
            <ul className="grid grid-cols-2 gap-3 p-6">
              {(Object.keys(BUG_INFO) as BugKind[]).map((k) => (
                <li key={k} className="flex items-center gap-2">
                  <CharacterIcon kind={k} color="#fff" size={40} />
                  <span className="text-sm font-bold" style={{ color: BUG_INFO[k].color }}>
                    {BUG_INFO[k].name}
                  </span>
                </li>
              ))}
            </ul>
          </GlassPanel>
        </div>
      </div>

      <section aria-label="Resumen del juego" className="grid gap-4 sm:grid-cols-3">
        {[
          { icon: '🧭', title: `${LEVELS.length} niveles`, text: 'Sintaxis, Lógica y Concurrencia, cada uno más rápido.' },
          { icon: '</>', title: '12 retos de código', text: 'Preguntas sobre el código real de este juego.' },
          { icon: '🏅', title: `${BADGES.length} insignias`, text: 'Rachas, combos, speedrun y un certificado final.' },
        ].map((c) => (
          <div key={c.title} className="glass glass-dot animate-rise rounded-3xl p-5 pt-7">
            <div className="font-mono text-2xl font-black text-amber-200" aria-hidden="true">
              {c.icon}
            </div>
            <h3 className="mt-1 font-extrabold text-white">{c.title}</h3>
            <p className="text-sm text-white/70">{c.text}</p>
          </div>
        ))}
      </section>

      <footer className="pb-4 text-center text-xs text-white/50">
        Debug Maze · Proyecto educativo. Juego original inspirado en el género clásico de laberintos.
      </footer>
    </main>
  )
}
