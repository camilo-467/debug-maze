import { LEVELS, MAX_RESCUES, POINTS, SPEEDRUN_SECONDS } from './levels'
import { QUESTIONS } from './questions'
import type { BadgeId, PerkId, Question } from './types'

export type AnswerContext = 'chip' | 'rescue'

export interface AnswerRecord {
  questionId: string
  correct: boolean
  context: AnswerContext
  level: number
}

export interface LevelRecord {
  level: number
  seconds: number
  caught: boolean
  bonus: number
}

/** Estado de toda la partida (los 3 niveles). Inmutable: cada acción devuelve uno nuevo. */
export interface Session {
  playerName: string
  playerColor: string
  score: number
  levelIndex: number
  rescuesLeft: number
  firewalls: number
  perks: PerkId[]
  answers: AnswerRecord[]
  streak: number
  bestStreak: number
  bugsEaten: number
  bestCombo: number
  caughtThisLevel: boolean
  levels: LevelRecord[]
  badges: BadgeId[]
  usedQuestions: string[]
  startedAt: number
  outcome: 'playing' | 'won' | 'lost'
}

export function newSession(playerName: string, playerColor: string, now = Date.now()): Session {
  return {
    playerName,
    playerColor,
    score: 0,
    levelIndex: 0,
    rescuesLeft: MAX_RESCUES,
    firewalls: 0,
    perks: [],
    answers: [],
    streak: 0,
    bestStreak: 0,
    bugsEaten: 0,
    bestCombo: 0,
    caughtThisLevel: false,
    levels: [],
    badges: [],
    usedQuestions: [],
    startedAt: now,
    outcome: 'playing',
  }
}

function withBadge(s: Session, id: BadgeId, unlocked: BadgeId[]): Session {
  if (s.badges.includes(id)) return s
  unlocked.push(id)
  return { ...s, badges: [...s.badges, id] }
}

/**
 * Elige una pregunta no usada. Los chips usan el tier del nivel; los rescates prefieren
 * el tier actual y, si se agotó, cualquier otra pregunta sin usar.
 */
export function pickQuestion(s: Session, tier: 1 | 2 | 3, rnd: () => number = Math.random): Question {
  const unused = QUESTIONS.filter((q) => !s.usedQuestions.includes(q.id))
  const sameTier = unused.filter((q) => q.tier === tier)
  const pool = sameTier.length > 0 ? sameTier : unused.length > 0 ? unused : [...QUESTIONS]
  const q = pool[Math.floor(rnd() * pool.length)] ?? pool[0]
  if (!q) throw new Error('No hay preguntas configuradas')
  return q
}

export function answerPoints(streakAfter: number, context: AnswerContext): number {
  if (context === 'rescue') return POINTS.rescueCorrect
  return Math.min(POINTS.answerBase + POINTS.answerStreakStep * (streakAfter - 1), POINTS.answerMax)
}

export interface AnswerResult {
  session: Session
  points: number
  unlocked: BadgeId[]
}

export function applyAnswer(s: Session, q: Question, chosenId: string, context: AnswerContext): AnswerResult {
  const correct = chosenId === q.correctId
  const streak = correct ? s.streak + 1 : 0
  const points = correct ? answerPoints(streak, context) : 0
  let next: Session = {
    ...s,
    score: s.score + points,
    streak,
    bestStreak: Math.max(s.bestStreak, streak),
    answers: [...s.answers, { questionId: q.id, correct, context, level: s.levelIndex + 1 }],
    usedQuestions: s.usedQuestions.includes(q.id) ? s.usedQuestions : [...s.usedQuestions, q.id],
  }
  const unlocked: BadgeId[] = []
  if (correct) next = withBadge(next, 'first-commit', unlocked)
  if (streak >= 3) next = withBadge(next, 'streak-3', unlocked)
  if (context === 'rescue' && correct) {
    next = { ...next, rescuesLeft: Math.max(0, next.rescuesLeft - 1) }
    next = withBadge(next, 'survivor', unlocked)
  }
  if (context === 'rescue' && !correct) {
    next = { ...next, rescuesLeft: Math.max(0, next.rescuesLeft - 1), outcome: 'lost' }
  }
  return { session: next, points, unlocked }
}

export function applyBugEaten(s: Session, combo: number): { session: Session; unlocked: BadgeId[] } {
  const unlocked: BadgeId[] = []
  let next: Session = { ...s, bugsEaten: s.bugsEaten + 1, bestCombo: Math.max(s.bestCombo, combo) }
  next = withBadge(next, 'bug-hunter', unlocked)
  if (combo >= 3) next = withBadge(next, 'exterminator', unlocked)
  return { session: next, unlocked }
}

export function levelBonus(seconds: number, caught: boolean): number {
  const time = Math.max(0, Math.round((POINTS.timeBonusWindow - seconds) * POINTS.timeBonusPerSecond))
  return POINTS.levelClear + time + (caught ? 0 : POINTS.noCatchBonus)
}

export function applyLevelClear(s: Session, seconds: number, engineScore: number): { session: Session; bonus: number; unlocked: BadgeId[] } {
  const bonus = levelBonus(seconds, s.caughtThisLevel)
  const unlocked: BadgeId[] = []
  let next: Session = {
    ...s,
    score: engineScore + bonus,
    levels: [...s.levels, { level: s.levelIndex + 1, seconds, caught: s.caughtThisLevel, bonus }],
  }
  if (seconds < SPEEDRUN_SECONDS) next = withBadge(next, 'speedrunner', unlocked)
  if (!s.caughtThisLevel) next = withBadge(next, 'clean-code', unlocked)
  const isLast = s.levelIndex >= LEVELS.length - 1
  if (isLast) {
    next = withBadge(next, 'architect', unlocked)
    if (next.answers.length > 0 && next.answers.every((a) => a.correct)) next = withBadge(next, 'flawless', unlocked)
    next = { ...next, outcome: 'won' }
  }
  return { session: next, bonus, unlocked }
}

export function applyPerk(s: Session, perk: PerkId): Session {
  return {
    ...s,
    perks: [...s.perks, perk],
    firewalls: perk === 'firewall' ? s.firewalls + 1 : s.firewalls,
    levelIndex: s.levelIndex + 1,
    caughtThisLevel: false,
  }
}

export function playerSpeedMultiplier(s: Session): number {
  return 1.12 ** s.perks.filter((p) => p === 'overclock').length
}

export function extraDebugSeconds(s: Session): number {
  return 2 * s.perks.filter((p) => p === 'longDebug').length
}

export function accuracy(s: Session): number {
  if (s.answers.length === 0) return 0
  return Math.round((s.answers.filter((a) => a.correct).length / s.answers.length) * 100)
}
