import { useCallback, useEffect, useRef, useState } from 'react'

export interface Toast {
  id: number
  icon: string
  title: string
  description?: string
  tone: 'success' | 'error' | 'info' | 'badge'
}

const TONES: Record<Toast['tone'], string> = {
  success: 'border-emerald-300/60 shadow-[0_0_30px_-10px_#34d399]',
  error: 'border-rose-300/60 shadow-[0_0_30px_-10px_#fb7185]',
  info: 'border-sky-300/60 shadow-[0_0_30px_-10px_#38bdf8]',
  badge: 'border-amber-300/70 shadow-[0_0_30px_-8px_#fbbf24]',
}

export function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([])
  const nextId = useRef(1)
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>())

  const push = useCallback((t: Omit<Toast, 'id'>) => {
    const id = nextId.current++
    setToasts((list) => [...list.slice(-3), { ...t, id }])
    const timer = setTimeout(() => {
      setToasts((list) => list.filter((x) => x.id !== id))
      timers.current.delete(timer)
    }, 3200)
    timers.current.add(timer)
  }, [])

  useEffect(() => {
    const set = timers.current
    return () => set.forEach(clearTimeout)
  }, [])

  return { toasts, push }
}

export function ToastStack({ toasts }: { toasts: Toast[] }) {
  return (
    <div className="pointer-events-none fixed top-4 right-4 z-50 flex w-[min(92vw,340px)] flex-col gap-2" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`glass glass-strong animate-pop flex items-start gap-3 rounded-2xl border px-4 py-3 ${TONES[t.tone]}`}>
          <span className="text-2xl leading-none" aria-hidden="true">
            {t.icon}
          </span>
          <div>
            <p className="font-bold text-white">{t.title}</p>
            {t.description && <p className="text-sm text-white/75">{t.description}</p>}
          </div>
        </div>
      ))}
    </div>
  )
}
