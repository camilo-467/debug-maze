// Efectos de sonido sintetizados con Web Audio API: sin archivos externos ni librerías.

export type Sfx = 'pellet' | 'power' | 'chip' | 'correct' | 'wrong' | 'caught' | 'bug' | 'level' | 'badge' | 'win' | 'lose'

type Note = [freq: number, start: number, dur: number, type?: OscillatorType, gain?: number]

const SOUNDS: Record<Sfx, Note[]> = {
  pellet: [[660, 0, 0.05, 'square', 0.03]],
  power: [[300, 0, 0.12, 'sawtooth', 0.05], [450, 0.08, 0.12, 'sawtooth', 0.05], [600, 0.16, 0.16, 'sawtooth', 0.05]],
  chip: [[880, 0, 0.08, 'triangle'], [1320, 0.07, 0.12, 'triangle']],
  correct: [[523, 0, 0.1, 'triangle'], [659, 0.09, 0.1, 'triangle'], [784, 0.18, 0.2, 'triangle']],
  wrong: [[220, 0, 0.18, 'sawtooth', 0.06], [165, 0.15, 0.28, 'sawtooth', 0.06]],
  caught: [[400, 0, 0.1, 'square', 0.06], [300, 0.1, 0.1, 'square', 0.06], [200, 0.2, 0.25, 'square', 0.06]],
  bug: [[900, 0, 0.06, 'square', 0.05], [1200, 0.05, 0.1, 'square', 0.05]],
  level: [[523, 0, 0.12], [659, 0.12, 0.12], [784, 0.24, 0.12], [1047, 0.36, 0.3]],
  badge: [[988, 0, 0.08, 'triangle'], [1319, 0.08, 0.2, 'triangle']],
  win: [[523, 0, 0.15], [659, 0.15, 0.15], [784, 0.3, 0.15], [1047, 0.45, 0.2], [1319, 0.65, 0.45]],
  lose: [[392, 0, 0.2, 'triangle'], [330, 0.2, 0.2, 'triangle'], [262, 0.4, 0.5, 'triangle']],
}

export class SoundBoard {
  private ctx: AudioContext | null = null
  muted = false

  /** Debe llamarse tras un gesto del usuario (política de autoplay de los navegadores). */
  unlock(): void {
    if (this.ctx || typeof window === 'undefined') return
    try {
      this.ctx = new AudioContext()
    } catch {
      this.ctx = null // sin audio: el juego sigue funcionando
    }
  }

  play(name: Sfx): void {
    const ctx = this.ctx
    if (this.muted || !ctx) return
    if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined)
    const now = ctx.currentTime
    for (const [freq, start, dur, type = 'sine', gain = 0.08] of SOUNDS[name]) {
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = type
      osc.frequency.value = freq
      g.gain.setValueAtTime(gain, now + start)
      g.gain.exponentialRampToValueAtTime(0.0001, now + start + dur)
      osc.connect(g).connect(ctx.destination)
      osc.start(now + start)
      osc.stop(now + start + dur + 0.02)
    }
  }
}
