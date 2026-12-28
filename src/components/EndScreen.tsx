import { useEffect, useRef, useState } from 'react'
import { BADGES, LEVELS } from '~/game/levels'
import { QUESTIONS } from '~/game/questions'
import { accuracy, type Session } from '~/game/session'
import type { RankingEntry } from '~/game/storage'
import { CharacterIcon, GlassPanel, StatTile } from './ui'

interface Props {
  session: Session
  ranking: RankingEntry[]
  entryId: string | null
  onPlayAgain: () => void
  onHome: () => void
}

const PODIUM = [
  { place: 2, height: 'h-28', medal: '🥈', color: '#cbd5e1' },
  { place: 1, height: 'h-40', medal: '🥇', color: '#fde047' },
  { place: 3, height: 'h-20', medal: '🥉', color: '#fdba74' },
] as const

export function EndScreen({ session, ranking, entryId, onPlayAgain, onHome }: Props) {
  const won = session.outcome === 'won'
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => headingRef.current?.focus(), [])
  // Dentro de un iframe con sandbox (vista previa) window.print no está permitido.
  const [canPrint, setCanPrint] = useState(false)
  useEffect(() => {
    try {
      setCanPrint(window.self === window.top)
    } catch {
      setCanPrint(false)
    }
  }, [])

  const position = entryId ? ranking.findIndex((r) => r.id === entryId) + 1 : 0
  const correct = session.answers.filter((a) => a.correct).length
  const totalSeconds = session.levels.reduce((acc, l) => acc + l.seconds, 0)
  const date = new Date().toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' })
  const levelReached = won ? LEVELS.length : session.levelIndex + 1

  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col gap-6 px-4 py-8">
      <header className="animate-rise text-center">
        <div className="mb-2 flex justify-center">
          <CharacterIcon kind={won ? 'player' : 'nullPointer'} color={session.playerColor} size={72} />
        </div>
        <h1 ref={headingRef} tabIndex={-1} className="text-5xl font-black text-white outline-none sm:text-6xl">
          {won ? '¡Código en producción! 🏆' : 'Game Over'}
        </h1>
        <p className="mt-2 text-lg text-white/75">
          {won
            ? `${session.playerName}, depuraste los 3 niveles.`
            : `${session.playerName}, llegaste al nivel ${levelReached}. ¡Revisa las explicaciones y vuelve a intentarlo!`}
        </p>
        {position > 0 && (
          <p className="mt-3 inline-block rounded-full border border-teal-200/50 bg-teal-300/15 px-4 py-1 font-bold text-teal-100">
            Quedaste en el puesto #{position} del ranking local
          </p>
        )}
      </header>

      {/* Podio */}
      <GlassPanel title="podio" className="animate-rise">
        <div className="flex items-end justify-center gap-3 px-4 pt-8 pb-0 sm:gap-6">
          {PODIUM.map((p) => {
            const r = ranking[p.place - 1]
            const isMe = r && r.id === entryId
            return (
              <div key={p.place} className="flex w-28 flex-col items-center sm:w-40">
                <span className="text-3xl" aria-hidden="true">
                  {p.medal}
                </span>
                <span className={`mt-1 w-full truncate text-center font-bold ${isMe ? 'text-teal-200' : 'text-white'}`}>
                  {r ? r.name : '—'}
                  {isMe && <span className="sr-only"> (tú)</span>}
                </span>
                <span className="font-mono text-sm text-white/70 tabular-nums">{r ? r.score.toLocaleString('es-CO') : ''}</span>
                <div
                  className={`glass mt-2 grid w-full place-items-center rounded-t-2xl ${p.height} ${isMe ? 'ring-2 ring-teal-200' : ''}`}
                  style={{ boxShadow: `inset 0 2px 0 ${p.color}, 0 0 30px -12px ${p.color}` }}
                >
                  <span className="text-4xl font-black" style={{ color: p.color }}>
                    {p.place}
                  </span>
                  <span className="sr-only">Puesto {p.place}</span>
                </div>
              </div>
            )
          })}
        </div>
      </GlassPanel>

      {/* Resumen */}
      <section aria-labelledby="summary-title" className="flex flex-col gap-3">
        <h2 id="summary-title" className="text-2xl font-extrabold text-white">
          Resumen de la partida
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <StatTile label="Puntaje" value={session.score.toLocaleString('es-CO')} accent="#5eead4" />
          <StatTile label="Nivel" value={`${levelReached} / ${LEVELS.length}`} />
          <StatTile label="Aciertos" value={`${correct} / ${session.answers.length}`} accent="#86efac" />
          <StatTile label="Precisión" value={`${accuracy(session)} %`} />
          <StatTile label="Bugs eliminados" value={session.bugsEaten} accent="#c4b5fd" />
          <StatTile label="Mejor racha" value={`🔥 ${session.bestStreak}`} accent="#fde047" />
        </div>
        {session.levels.length > 0 && (
          <p className="text-sm text-white/65">
            Tiempo en niveles superados: {Math.round(totalSeconds)} s · Rescates usados: {2 - session.rescuesLeft} · Mejor combo: x{session.bestCombo}
          </p>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <GlassPanel title={`insignias ${session.badges.length}/${BADGES.length}`}>
          <ul className="grid grid-cols-3 gap-3 p-6">
            {BADGES.map((b) => {
              const has = session.badges.includes(b.id)
              return (
                <li
                  key={b.id}
                  className={`flex flex-col items-center gap-1 rounded-2xl border p-3 text-center ${has ? 'border-amber-200/60 bg-amber-200/10' : 'border-white/10 opacity-45 grayscale'}`}
                  title={b.description}
                >
                  <span className="text-3xl" aria-hidden="true">
                    {b.icon}
                  </span>
                  <span className="text-xs font-bold text-white">{b.name}</span>
                  <span className="sr-only">{has ? 'obtenida' : 'bloqueada'}: {b.description}</span>
                </li>
              )
            })}
          </ul>
        </GlassPanel>

        <GlassPanel title="repaso de retos">
          {session.answers.length === 0 ? (
            <p className="p-6 text-white/70">No respondiste retos en esta partida.</p>
          ) : (
            <ul className="flex flex-col gap-2 p-6">
              {session.answers.map((a, i) => {
                const q = QUESTIONS.find((x) => x.id === a.questionId)
                if (!q) return null
                return (
                  <li key={`${a.questionId}-${i}`}>
                    <details className="group rounded-2xl border border-white/15 bg-white/5 px-4 py-2">
                      <summary className="focus-ring flex cursor-pointer list-none items-center gap-2 rounded-lg font-semibold text-white">
                        <span aria-hidden="true">{a.correct ? '✅' : '❌'}</span>
                        <span className="sr-only">{a.correct ? 'Correcta' : 'Incorrecta'}:</span>
                        <span className="flex-1">{q.topic}</span>
                        <span className="text-xs text-white/50">{a.context === 'rescue' ? 'rescate' : `nivel ${a.level}`}</span>
                      </summary>
                      <p className="mt-2 text-sm text-white/80">{q.prompt}</p>
                      <pre className="code-block mt-2 rounded-xl bg-slate-950/60 px-3 py-2 text-teal-100">{q.solution}</pre>
                    </details>
                  </li>
                )
              })}
            </ul>
          )}
        </GlassPanel>
      </div>

      {won && (
        <section aria-label="Certificado" className="printable glass mx-auto w-full max-w-2xl rounded-3xl border-2 border-amber-200/60 p-8 text-center">
          <p className="text-xs font-bold tracking-[0.35em] text-amber-200 uppercase">Certificado de logro</p>
          <p className="mt-3 text-white/75">Se otorga a</p>
          <p className="text-4xl font-black text-white">{session.playerName}</p>
          <p className="mt-2 text-white/80">
            por completar los 3 niveles de <strong>Debug Maze</strong> con {session.score.toLocaleString('es-CO')} puntos, {accuracy(session)} % de precisión y{' '}
            {session.badges.length} insignias.
          </p>
          <p className="mt-4 text-sm text-white/60">{date}</p>
        </section>
      )}

      <div className="flex flex-wrap justify-center gap-3 pb-6">
        <button type="button" onClick={onHome} className="btn-glass">
          ⌂ Inicio
        </button>
        {won && canPrint && (
          <button type="button" onClick={() => window.print()} className="btn-glass">
            🖨 Imprimir certificado
          </button>
        )}
        <button type="button" onClick={onPlayAgain} className="btn-glass btn-primary px-8">
          ↻ Jugar de nuevo
        </button>
      </div>
    </main>
  )
}
