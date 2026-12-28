import { useEffect, useRef, type ReactNode } from 'react'
import { drawCharacterPreview } from '~/game/renderer'
import type { BugKind } from '~/game/types'

export function GlassPanel({
  children,
  className = '',
  title,
  as: Tag = 'section',
  labelledBy,
}: {
  children: ReactNode
  className?: string
  title?: string
  as?: 'section' | 'div' | 'article' | 'aside'
  labelledBy?: string
}) {
  return (
    <Tag className={`glass glass-dot rounded-3xl ${className}`} aria-labelledby={labelledBy}>
      {title !== undefined && (
        <div className="window-bar">
          <span className="pl-3 text-[11px] font-bold tracking-[0.2em] text-white/70 uppercase">{title}</span>
          <span className="window-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </div>
      )}
      {children}
    </Tag>
  )
}

/** Personaje animado en un canvas pequeño (decorativo). */
export function CharacterIcon({ kind, color, size = 48 }: { kind: 'player' | BugKind; color: string; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      drawCharacterPreview(canvas, kind, color, reduced ? 0 : (now - start) / 1000)
      if (!reduced) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [kind, color])
  return <canvas ref={ref} aria-hidden="true" style={{ width: size, height: size }} />
}

export function StatTile({ label, value, accent }: { label: string; value: ReactNode; accent?: string }) {
  return (
    <div className="glass rounded-2xl px-4 py-3">
      <div className="text-[11px] font-semibold tracking-wider text-white/60 uppercase">{label}</div>
      <div className="mt-0.5 text-2xl font-extrabold tabular-nums" style={accent ? { color: accent } : undefined}>
        {value}
      </div>
    </div>
  )
}

export function ProgressBar({ value, color, label }: { value: number; color: string; label: string }) {
  const pct = Math.max(0, Math.min(100, value * 100))
  return (
    <div
      className="h-3 w-full overflow-hidden rounded-full border border-white/25 bg-white/10"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
    >
      <div
        className="h-full rounded-full transition-[width] duration-200"
        style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${color}aa, ${color})`, boxShadow: `0 0 12px ${color}` }}
      />
    </div>
  )
}
