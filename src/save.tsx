import { chessProfile } from './games/chessProfile'
import { profiles, type Data as CheckersData } from './games/checkers'
import { cleanSea, progress as seaProgress, type SeaEvent } from './games/sea'
import { cleanXO, completeXO, type XOEvent } from './games/xo'
import { cleanSeries, completeSeries, type SeriesEvent } from './games/sequence'
import { cleanEcho, progress, type EchoEvent } from './games/echo'
import { award, cleanMemory, type Match } from './games/memory'
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { getBackgroundMusic } from './background-music'
import { setSoundEnabled } from './sound'
import { loadSave, writeSave, type SaveData } from './storage'
import type { AgeId } from './types'

type SaveApi = {
  saveChess: (data: SaveData['chess']) => void
  saveCheckers: (age:keyof SaveData["checkers"], data:CheckersData)=>void
  save: SaveData
  toggleSound: () => void
  resetProgress: () => void
  setAge: (age: AgeId) => void
  favorite: (key: string) => void
  remember: (key: string) => void
  recordSeries: (event: SeriesEvent) => void
  recordSea: (age: AgeId, event: SeaEvent) => void
  recordXO: (event: XOEvent) => void
  recordEcho: (event: EchoEvent) => void
  recordMatch: (match: Match) => void
  record: (key: string, stars: number) => void
}

const SaveContext = createContext<SaveApi | null>(null)

export function SaveProvider({ children }: { children: ReactNode }) {
  const [save, setSave] = useState<SaveData>(() => {
    const loaded = loadSave()
    setSoundEnabled(loaded.sound)
    return loaded
  })

  const toggleSound = useCallback(() => {
    setSave((prev) => {
      const next = { ...prev, sound: !prev.sound }
      writeSave(next)
      setSoundEnabled(next.sound)
      if (!next.sound) window.speechSynthesis?.cancel()
      void getBackgroundMusic()?.sync()
      return next
    })
  }, [])

  const resetProgress = useCallback(() => {
    setSave((prev) => {
      const next = { ...prev, chess:chessProfile(), checkers:profiles(), sea: {y79:cleanSea(),y10:cleanSea()}, xo: cleanXO(), series: cleanSeries(), echo: cleanEcho(), memory: cleanMemory(), stars: {} }
      writeSave(next)
      return next
    })
  }, [])

  const setAge = useCallback((age: AgeId) => {
    setSave((prev) => {
      if (prev.age === age) return prev
      const next = { ...prev, age }
      writeSave(next)
      return next
    })
  }, [])

  const favorite = useCallback((key: string) => {
    setSave(prev => {
      const favorites = prev.favorites.includes(key)
        ? prev.favorites.filter(item => item !== key)
        : [...prev.favorites, key]
      const next = { ...prev, favorites }
      writeSave(next)
      return next
    })
  }, [])

  const remember = useCallback((recent: string) => {
    setSave(prev => {
      if (prev.recent === recent) return prev
      const next = { ...prev, recent }
      writeSave(next)
      return next
    })
  }, [])

  const recordSea = useCallback((age:AgeId,event:SeaEvent) => {
    if(age!=='y79' && age!=='y10') return
    setSave(prev=>{
      const next = {...prev,sea:{...prev.sea,[age]:seaProgress(prev.sea[age],event)}}
      writeSave(next)
      return next
    })
  }, [])

  const recordXO = useCallback((event: XOEvent) => {
    setSave(prev => {
      const next = { ...prev, xo: completeXO(prev.xo, event) }
      writeSave(next)
      return next
    })
  }, [])

  const recordSeries = useCallback((event: SeriesEvent) => {
    setSave(prev => {
      const next = { ...prev, series: completeSeries(prev.series, event) }
      writeSave(next)
      return next
    })
  }, [])

  const recordEcho = useCallback((event: EchoEvent) => {
    setSave(prev => {
      const next = { ...prev, echo: progress(prev.echo, event) }
      writeSave(next)
      return next
    })
  }, [])

  const recordMatch = useCallback((match: Match) => {
    setSave(prev => {
      const memory = award(prev.memory, match)
      if (!match.finished && memory.badges.length === prev.memory.badges.length) return prev
      const next = { ...prev, memory }
      writeSave(next)
      return next
    })
  }, [])

  const record = useCallback((key: string, stars: number) => {
    const safe = Math.min(3, Math.max(1, Math.round(stars)))
    setSave((prev) => {
      const current = prev.stars[key] ?? 0
      if (safe <= current) return prev
      const next = { ...prev, stars: { ...prev.stars, [key]: safe } }
      writeSave(next)
      return next
    })
  }, [])

  const saveChess = useCallback<SaveApi['saveChess']>((chess) => {
    setSave(prev => {
      const next = { ...prev, chess }
      writeSave(next)
      return next
    })
  }, [])

  const saveCheckers = useCallback<SaveApi['saveCheckers']>((age,data)=>{
    setSave(prev=>{
      const next={...prev,checkers:{...prev.checkers,[age]:data}}
      writeSave(next)
      return next
    })
  },[])

  const value = useMemo(
    () => ({ save, saveChess, saveCheckers, toggleSound, resetProgress, setAge, favorite, remember, recordSea, recordXO, recordSeries, recordEcho, recordMatch, record }),
    [save, saveChess, saveCheckers, toggleSound, resetProgress, setAge, favorite, remember, recordSea, recordXO, recordSeries, recordEcho, recordMatch, record],
  )

  return <SaveContext.Provider value={value}>{children}</SaveContext.Provider>
}

export function useSave(): SaveApi {
  const value = useContext(SaveContext)
  if (!value) throw new Error('SaveProvider is missing')
  return value
}
