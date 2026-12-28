import { useEffect, useId, useRef } from 'react'
import type { AnswerContext } from '~/game/session'
import type { Question } from '~/game/types'

export interface QuestionState {
  context: AnswerContext
  question: Question
  /** Orden barajado de las opciones (ids) */
  order: string[]
  chosenId: string | null
  points: number
}

interface Props {
  state: QuestionState
  rescuesLeft: number
  onAnswer: (optionId: string) => void
  onContinue: () => void
}

const LETTERS = ['A', 'B', 'C', 'D']

export function QuestionModal({ state, rescuesLeft, onAnswer, onContinue }: Props) {
  const titleId = useId()
  const descId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const firstOptionRef = useRef<HTMLButtonElement>(null)
  const continueRef = useRef<HTMLButtonElement>(null)
  const { question: q, chosenId, context } = state
  const answered = chosenId !== null
  const correct = answered && chosenId === q.correctId
  const gameOver = answered && !correct && context === 'rescue'

  // Gestión del foco: al abrir, primera opción; al responder, botón continuar.
  useEffect(() => {
    if (answered) continueRef.current?.focus()
    else firstOptionRef.current?.focus()
  }, [answered])

  // Teclado: 1-4 responde · Enter continúa · Tab queda atrapado dentro del diálogo
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!answered && /^[1-4]$/.test(e.key)) {
        const id = state.order[Number(e.key) - 1]
        if (id) {
          e.preventDefault()
          onAnswer(id)
        }
      } else if (e.key === 'Tab' && dialogRef.current) {
        const items = dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled])')
        const first = items[0]
        const lastEl = items[items.length - 1]
        if (!first || !lastEl) return
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          lastEl.focus()
        } else if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [answered, state.order, onAnswer])

  const header =
    context === 'rescue'
      ? { tag: '🛟 Rescate', title: '¡Un bug te atrapó! Responde bien para seguir jugando', color: '#fb7185' }
      : { tag: '</> Reto de código', title: 'Chip encontrado: resuelve el reto', color: '#fde047' }

  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-slate-950/55 p-3 backdrop-blur-sm sm:p-6">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="glass glass-strong glass-dot animate-pop flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl"
      >
        <div className="window-bar">
          <span className="pl-3 font-mono text-xs font-bold tracking-widest uppercase" style={{ color: header.color }}>
            {header.tag} · {q.topic}
          </span>
          {context === 'rescue' && (
            <span className="text-xs font-semibold text-white/70">Rescates restantes: {rescuesLeft}</span>
          )}
        </div>
        <div className="overflow-y-auto p-5 sm:p-7">
          <p className="text-sm font-semibold text-white/60">{header.title}</p>
          <h2 id={titleId} className="mt-1 text-xl font-extrabold text-white sm:text-2xl">
            {q.prompt}
          </h2>
          {q.context && (
            <pre className="code-block mt-3 rounded-xl border border-white/10 bg-slate-950/50 px-4 py-2 text-slate-400">{q.context}</pre>
          )}

          <div className="mt-4 flex flex-col gap-3" role="group" aria-label="Opciones de respuesta">
            {state.order.map((id, i) => {
              const opt = q.options.find((o) => o.id === id)
              if (!opt) return null
              const isCorrect = id === q.correctId
              const isChosen = id === chosenId
              let tone = 'border-white/20 bg-white/5 hover:bg-white/12 hover:border-white/40'
              if (answered && isCorrect) tone = 'border-emerald-300 bg-emerald-400/15'
              else if (answered && isChosen) tone = 'border-rose-300 bg-rose-400/15'
              else if (answered) tone = 'border-white/10 bg-white/[0.03] opacity-60'
              return (
                <button
                  key={id}
                  ref={i === 0 ? firstOptionRef : undefined}
                  type="button"
                  disabled={answered}
                  onClick={() => onAnswer(id)}
                  aria-label={`Opción ${LETTERS[i]}${answered && isCorrect ? ', correcta' : ''}${answered && isChosen && !isCorrect ? ', tu respuesta, incorrecta' : ''}`}
                  aria-describedby={`${descId}-opt-${id}`}
                  className={`focus-ring flex items-start gap-3 rounded-2xl border px-4 py-3 text-left transition ${tone} disabled:cursor-default`}
                >
                  <span className="grid size-7 shrink-0 place-items-center rounded-full border border-white/40 text-sm font-black text-white">
                    {answered && isCorrect ? '✓' : answered && isChosen ? '✗' : LETTERS[i]}
                  </span>
                  <code id={`${descId}-opt-${id}`} className="code-block flex-1 text-slate-100">
                    {opt.code}
                  </code>
                </button>
              )
            })}
          </div>

          <div id={descId} aria-live="assertive" className="mt-4">
            {answered && (
              <div
                className={`animate-rise rounded-2xl border p-4 ${correct ? 'border-emerald-300/60 bg-emerald-400/10' : 'border-rose-300/60 bg-rose-400/10'}`}
              >
                <p className="text-lg font-black text-white">
                  {correct ? `✅ ¡Correcto! +${state.points} pts` : '❌ Incorrecto'}
                  {correct && context === 'chip' && <span className="ml-2 text-sm font-semibold text-sky-200">⏸ Breakpoint: bugs congelados 3 s</span>}
                </p>
                <p className="mt-1 text-white/85">
                  <strong>¿Por qué?</strong> {q.explanation}
                </p>
                <p className="mt-3 text-xs font-bold tracking-wider text-white/60 uppercase">Solución</p>
                <pre className="code-block mt-1 rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-teal-100">{q.solution}</pre>
              </div>
            )}
          </div>

          {answered && (
            <div className="mt-5 flex justify-end">
              <button ref={continueRef} type="button" onClick={onContinue} className={`btn-glass ${gameOver ? '' : 'btn-primary'} px-8`}>
                {gameOver ? 'Ver resultados' : 'Continuar ▶'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
