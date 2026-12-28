// Persistencia local. Solo se guarda en ESTE navegador: alias, puntaje y estadísticas.
// Nada se envía a servidores. Todo lo leído se valida porque el usuario puede editarlo.

export interface RankingEntry {
  id: string
  name: string
  score: number
  levelReached: number
  accuracy: number
  won: boolean
  date: string
}

const RANKING_KEY = 'debug-maze.ranking.v1'
const SETTINGS_KEY = 'debug-maze.settings.v1'
const MAX_ENTRIES = 10
export const NAME_MAX = 16

/** Deja solo letras (incluye tildes y ñ), números, espacios y . _ - */
export function sanitizeName(raw: string): string {
  return raw
    .normalize('NFC')
    .replace(/[^\p{L}\p{N} ._-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, NAME_MAX)
}

function isEntry(v: unknown): v is RankingEntry {
  if (typeof v !== 'object' || v === null) return false
  const e = v as Record<string, unknown>
  return (
    typeof e.id === 'string' &&
    e.id.length <= 64 &&
    typeof e.name === 'string' &&
    e.name.length > 0 &&
    e.name.length <= NAME_MAX &&
    Number.isFinite(e.score) &&
    (e.score as number) >= 0 &&
    (e.score as number) < 10_000_000 &&
    Number.isInteger(e.levelReached) &&
    (e.levelReached as number) >= 1 &&
    (e.levelReached as number) <= 3 &&
    Number.isFinite(e.accuracy) &&
    (e.accuracy as number) >= 0 &&
    (e.accuracy as number) <= 100 &&
    typeof e.won === 'boolean' &&
    typeof e.date === 'string' &&
    !Number.isNaN(Date.parse(e.date))
  )
}

function safeStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null
  } catch {
    return null // modo privado o almacenamiento bloqueado
  }
}

export function loadRanking(): RankingEntry[] {
  const ls = safeStorage()
  if (!ls) return []
  try {
    const raw: unknown = JSON.parse(ls.getItem(RANKING_KEY) ?? '[]')
    if (!Array.isArray(raw)) return []
    return raw
      .filter(isEntry)
      .map((e) => ({ ...e, name: sanitizeName(e.name) || 'Anónimo' }))
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_ENTRIES)
  } catch {
    return []
  }
}

export function saveRankingEntry(entry: RankingEntry): RankingEntry[] {
  const list = [...loadRanking(), entry].sort((a, b) => b.score - a.score).slice(0, MAX_ENTRIES)
  try {
    safeStorage()?.setItem(RANKING_KEY, JSON.stringify(list))
  } catch {
    // cuota llena o almacenamiento bloqueado: el ranking de esta partida se muestra igual
  }
  return list.some((e) => e.id === entry.id) ? list : [...list, entry]
}

export function clearRanking(): void {
  try {
    safeStorage()?.removeItem(RANKING_KEY)
  } catch {
    /* sin almacenamiento: nada que borrar */
  }
}

export interface Settings {
  name: string
  color: string
  muted: boolean
}

export const PLAYER_COLORS = ['#5eead4', '#f472b6', '#facc15', '#a78bfa', '#60a5fa'] as const

export function loadSettings(): Settings {
  const fallback: Settings = { name: '', color: PLAYER_COLORS[0], muted: false }
  const ls = safeStorage()
  if (!ls) return fallback
  try {
    const raw: unknown = JSON.parse(ls.getItem(SETTINGS_KEY) ?? 'null')
    if (typeof raw !== 'object' || raw === null) return fallback
    const s = raw as Record<string, unknown>
    return {
      name: typeof s.name === 'string' ? sanitizeName(s.name) : '',
      color: typeof s.color === 'string' && (PLAYER_COLORS as readonly string[]).includes(s.color) ? s.color : fallback.color,
      muted: s.muted === true,
    }
  } catch {
    return fallback
  }
}

export function saveSettings(s: Settings): void {
  try {
    safeStorage()?.setItem(SETTINGS_KEY, JSON.stringify({ name: sanitizeName(s.name), color: s.color, muted: s.muted }))
  } catch {
    /* sin almacenamiento */
  }
}

export function newId(): string {
  // Identificador local de la partida (no es un secreto ni un token de sesión).
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`
}
