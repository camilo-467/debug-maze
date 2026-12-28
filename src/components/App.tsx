import { useCallback, useEffect, useRef, useState } from 'react'
import { SoundBoard } from '~/game/audio'
import { LEVELS } from '~/game/levels'
import { accuracy, applyPerk, newSession, type Session } from '~/game/session'
import { loadRanking, loadSettings, newId, saveRankingEntry, saveSettings, type RankingEntry, type Settings } from '~/game/storage'
import type { PerkId } from '~/game/types'
import { EndScreen } from './EndScreen'
import { GameScreen } from './GameScreen'
import { HomeScreen } from './HomeScreen'
import { InstructionsScreen } from './InstructionsScreen'
import { LevelGate } from './LevelGate'
import { ToastStack, useToasts } from './Toasts'

type Screen = 'home' | 'instructions' | 'gate' | 'playing' | 'end'

/** Máquina de estados de pantallas: inicio → instrucciones → pasarela → juego → (pasarela | final). */
export function App() {
  const [screen, setScreen] = useState<Screen>('home')
  const [settings, setSettings] = useState<Settings>({ name: '', color: '#5eead4', muted: false })
  const [ranking, setRanking] = useState<RankingEntry[]>([])
  const [session, setSession] = useState<Session | null>(null)
  const [choosingPerk, setChoosingPerk] = useState(false)
  const [entryId, setEntryId] = useState<string | null>(null)
  const [fromHome, setFromHome] = useState(false)
  const [gameKey, setGameKey] = useState(0)
  const sound = useRef(new SoundBoard())
  const { toasts, push } = useToasts()

  // localStorage solo existe en el navegador: se lee después de montar (compatible con SSR).
  useEffect(() => {
    const s = loadSettings()
    setSettings(s)
    sound.current.muted = s.muted
    setRanking(loadRanking())
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [screen])

  const updateSettings = useCallback((s: Settings) => {
    setSettings(s)
    sound.current.muted = s.muted
    saveSettings(s)
  }, [])

  const startNewGame = useCallback(() => {
    sound.current.unlock()
    setSession(newSession(settings.name || 'Anónimo', settings.color))
    setChoosingPerk(false)
    setEntryId(null)
    setScreen('gate')
  }, [settings.color, settings.name])

  const finish = useCallback((s: Session) => {
    const entry: RankingEntry = {
      id: newId(),
      name: s.playerName,
      score: Math.round(s.score),
      levelReached: s.outcome === 'won' ? LEVELS.length : Math.min(s.levelIndex + 1, LEVELS.length),
      accuracy: accuracy(s),
      won: s.outcome === 'won',
      date: new Date().toISOString(),
    }
    setRanking(saveRankingEntry(entry))
    setEntryId(entry.id)
    setSession(s)
    setScreen('end')
  }, [])

  const onLevelClear = useCallback(
    (s: Session) => {
      if (s.outcome === 'won') {
        finish(s)
        return
      }
      setSession(s)
      setChoosingPerk(true)
      setScreen('gate')
    },
    [finish],
  )

  const onChoosePerk = useCallback((perk: PerkId) => {
    setSession((s) => (s ? applyPerk(s, perk) : s))
    setChoosingPerk(false)
  }, [])

  const toggleMute = useCallback(() => {
    updateSettings({ ...settings, muted: !settings.muted })
  }, [settings, updateSettings])

  return (
    <>
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-slate-900">
        Saltar al contenido
      </a>
      <div id="contenido">
        {screen === 'home' && (
          <HomeScreen
            settings={settings}
            ranking={ranking}
            onSettings={updateSettings}
            onPlay={() => {
              setFromHome(false)
              setScreen('instructions')
            }}
            onHowTo={() => {
              setFromHome(true)
              setScreen('instructions')
            }}
          />
        )}
        {screen === 'instructions' && (
          <InstructionsScreen
            playerColor={settings.color}
            canStart={!fromHome || settings.name.trim().length >= 2}
            onStart={startNewGame}
            onBack={() => setScreen('home')}
          />
        )}
        {screen === 'gate' && session && (
          <LevelGate
            session={session}
            choosingPerk={choosingPerk}
            onChoosePerk={onChoosePerk}
            onStart={() => {
              setGameKey((k) => k + 1)
              setScreen('playing')
            }}
            onHome={() => setScreen('home')}
          />
        )}
        {screen === 'playing' && session && (
          <GameScreen
            key={gameKey}
            session={session}
            muted={settings.muted}
            sound={sound.current}
            onToggleMute={toggleMute}
            onToast={push}
            onLevelClear={onLevelClear}
            onGameOver={finish}
            onExit={() => setScreen('home')}
          />
        )}
        {screen === 'end' && session && (
          <EndScreen session={session} ranking={ranking} entryId={entryId} onPlayAgain={startNewGame} onHome={() => setScreen('home')} />
        )}
      </div>
      <ToastStack toasts={toasts} />
    </>
  )
}
