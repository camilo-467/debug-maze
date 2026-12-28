import { describe, expect, it } from 'vitest'
import { canEnter, createGame, resetAfterCatch, setPlayerInput, step } from './engine'
import { LEVELS, MAX_RESCUES } from './levels'
import { QUESTIONS } from './questions'
import { applyAnswer, applyLevelClear, newSession, pickQuestion } from './session'
import { sanitizeName } from './storage'
import { MOVE_DIRS, DIR_VEC } from './types'

// Generador pseudoaleatorio determinista para que los tests sean reproducibles.
function seeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 2 ** 32
  }
}

describe('laberintos', () => {
  for (const level of LEVELS) {
    it(`${level.name}: todo punto es alcanzable desde el inicio`, () => {
      const g = createGame(level)
      const key = (x: number, y: number) => `${x},${y}`
      const seen = new Set([key(g.playerStart.x, g.playerStart.y)])
      const queue = [g.playerStart]
      while (queue.length) {
        const p = queue.shift()!
        for (const d of MOVE_DIRS) {
          const nx = (p.x + DIR_VEC[d].x + g.cols) % g.cols
          const ny = p.y + DIR_VEC[d].y
          if (canEnter(g, 'player', nx, ny) && !seen.has(key(nx, ny))) {
            seen.add(key(nx, ny))
            queue.push({ x: nx, y: ny })
          }
        }
      }
      let pellets = 0
      g.grid.forEach((row, y) =>
        row.forEach((t, x) => {
          if (t === '.' || t === 'o' || t === 'C') {
            pellets++
            expect(seen.has(key(x, y)), `casilla ${x},${y}`).toBe(true)
          }
        }),
      )
      expect(pellets).toBe(g.pelletsLeft)
      expect(g.grid.flat().filter((t) => t === 'C')).toHaveLength(3)
    })
  }

  it('rechaza laberintos con caracteres desconocidos', () => {
    expect(() => createGame({ ...LEVELS[0]!, maze: ['#X#'] })).toThrow()
  })
})

describe('motor', () => {
  it('no arranca hasta recibir una dirección y luego mueve a Bit', () => {
    const g = createGame(LEVELS[0]!)
    step(g, 0.1)
    expect(g.time).toBe(0)
    setPlayerInput(g, 'left')
    for (let i = 0; i < 12; i++) step(g, 1 / 60)
    expect(g.player.x).toBeLessThan(g.playerStart.x)
    expect(g.score).toBeGreaterThan(0)
  })

  it('Bit nunca atraviesa paredes ni entra a la casa', () => {
    const g = createGame(LEVELS[1]!)
    const rnd = seeded(7)
    setPlayerInput(g, 'up')
    for (let i = 0; i < 4000 && g.status === 'running'; i++) {
      if (i % 30 === 0) setPlayerInput(g, MOVE_DIRS[Math.floor(rnd() * 4)]!)
      step(g, 1 / 60, rnd)
      g.invulnerableUntil = g.time + 1 // que no lo atrapen durante esta prueba
      const c = Math.round(g.player.x)
      const r = Math.round(g.player.y)
      expect(canEnter(g, 'player', c, r)).toBe(true)
    }
  })

  it('los bugs salen de la casa y nunca vuelven a entrar salvo eliminados', () => {
    const g = createGame(LEVELS[2]!)
    const rnd = seeded(3)
    setPlayerInput(g, 'left')
    g.invulnerableUntil = 9999
    for (let i = 0; i < 60 * 30; i++) step(g, 1 / 60, rnd)
    const active = g.bugs.filter((b) => b.status === 'active')
    expect(active.length).toBe(4)
    for (const b of active) expect(canEnter(g, 'bug', Math.round(b.x), Math.round(b.y))).toBe(true)
  })

  it('un bug eliminado vuelve a la casa y revive en pocos segundos (en todos los niveles)', () => {
    for (const level of LEVELS) {
      const g = createGame(level)
      const rnd = seeded(11)
      setPlayerInput(g, 'left')
      g.invulnerableUntil = 9999
      for (let i = 0; i < 60 * 12; i++) step(g, 1 / 60, rnd)
      const bug = g.bugs.find((b) => b.status === 'active')!
      bug.status = 'eaten'
      let t = 0
      while (bug.status === 'eaten' && t < 15) {
        step(g, 1 / 60, rnd)
        t += 1 / 60
      }
      expect(bug.status, level.name).not.toBe('eaten')
      expect(t).toBeLessThan(10)
    }
  })

  it('los bugs activos no se quedan quietos', () => {
    for (const level of LEVELS) {
      const g = createGame(level)
      const rnd = seeded(5)
      setPlayerInput(g, 'right')
      g.invulnerableUntil = 9999
      for (let i = 0; i < 60 * 20; i++) step(g, 1 / 60, rnd)
      const before = g.bugs.map((b) => ({ x: b.x, y: b.y }))
      for (let i = 0; i < 60; i++) step(g, 1 / 60, rnd)
      g.bugs.forEach((b, i) => {
        if (b.status === 'active') expect(Math.hypot(b.x - before[i]!.x, b.y - before[i]!.y)).toBeGreaterThan(1)
      })
    }
  })

  it('detecta la captura y el reinicio deja a todos en su sitio', () => {
    const g = createGame(LEVELS[0]!)
    setPlayerInput(g, 'left')
    const bug = g.bugs[0]!
    bug.status = 'active'
    bug.x = g.player.x
    bug.y = g.player.y
    step(g, 1 / 60)
    expect(g.status).toBe('caught')
    resetAfterCatch(g)
    expect(g.status).toBe('ready')
    expect(g.player.x).toBe(g.playerStart.x)
    expect(g.bugs.every((b) => b.status === 'house')).toBe(true)
  })

  it('con el Debugger activo, tocar un bug lo elimina y suma puntos dobles en combo', () => {
    const g = createGame(LEVELS[0]!)
    setPlayerInput(g, 'left')
    g.debugUntil = 100
    const [b1, b2] = g.bugs
    for (const b of [b1!, b2!]) {
      b.status = 'active'
      b.frightened = true
      b.x = g.player.x
      b.y = g.player.y
    }
    const events = step(g, 1 / 60)
    const eaten = events.filter((e) => e.type === 'bugEaten')
    expect(eaten.map((e) => (e.type === 'bugEaten' ? e.points : 0))).toEqual([200, 400])
    expect(g.status).toBe('running')
  })

  it('el delta time se limita para evitar saltos grandes', () => {
    const g = createGame(LEVELS[0]!)
    setPlayerInput(g, 'left')
    step(g, 5)
    expect(g.time).toBeCloseTo(1 / 20)
  })
})

describe('preguntas y sesión', () => {
  it('hay 12 preguntas, 4 por nivel, con respuesta válida e ids únicos', () => {
    expect(QUESTIONS).toHaveLength(12)
    for (const tier of [1, 2, 3]) expect(QUESTIONS.filter((q) => q.tier === tier)).toHaveLength(4)
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(12)
    for (const q of QUESTIONS) {
      expect(q.options.some((o) => o.id === q.correctId)).toBe(true)
      expect(q.explanation.length).toBeGreaterThan(40)
    }
  })

  it('no repite preguntas mientras queden sin usar', () => {
    let s = newSession('Ana', '#fff')
    const seen = new Set<string>()
    for (let i = 0; i < 12; i++) {
      const q = pickQuestion(s, 1)
      expect(seen.has(q.id)).toBe(false)
      seen.add(q.id)
      s = applyAnswer(s, q, q.correctId, 'chip').session
    }
  })

  it('la racha aumenta los puntos y otorga insignias', () => {
    let s = newSession('Ana', '#fff')
    const pts: number[] = []
    for (const q of QUESTIONS.slice(0, 3)) {
      const r = applyAnswer(s, q, q.correctId, 'chip')
      pts.push(r.points)
      s = r.session
    }
    expect(pts).toEqual([300, 400, 500])
    expect(s.badges).toEqual(expect.arrayContaining(['first-commit', 'streak-3']))
  })

  it(`un rescate fallido termina la partida y uno correcto gasta 1 de ${MAX_RESCUES}`, () => {
    const s = newSession('Ana', '#fff')
    const q = QUESTIONS[0]!
    const ok = applyAnswer(s, q, q.correctId, 'rescue').session
    expect(ok.rescuesLeft).toBe(MAX_RESCUES - 1)
    expect(ok.outcome).toBe('playing')
    const wrongId = q.options.find((o) => o.id !== q.correctId)!.id
    const bad = applyAnswer(ok, QUESTIONS[1]!, wrongId === QUESTIONS[1]!.correctId ? 'z' : wrongId, 'rescue').session
    expect(bad.outcome).toBe('lost')
  })

  it('superar el último nivel gana la partida', () => {
    const s = { ...newSession('Ana', '#fff'), levelIndex: 2 }
    const r = applyLevelClear(s, 80, 5000)
    expect(r.session.outcome).toBe('won')
    expect(r.unlocked).toEqual(expect.arrayContaining(['architect', 'speedrunner', 'clean-code']))
    expect(r.session.score).toBeGreaterThan(5000)
  })
})

describe('sanitizeName', () => {
  it('elimina caracteres peligrosos y limita la longitud', () => {
    expect(sanitizeName('<script>alert(1)</script>')).toBe('scriptalert1scri')
    expect(sanitizeName('  Ñandú   José  ')).toBe('Ñandú José')
    expect(sanitizeName('a'.repeat(40))).toHaveLength(16)
  })
})
