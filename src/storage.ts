import { chessProfile } from './games/chessProfile'
import { profiles } from './games/checkers'
import { cleanSea, type SeaData } from './games/sea'
import { cleanXO, type XOData } from './games/xo'
import { modes, scenes } from './games/puzzle'
import { cleanSeries, type SeriesProgress } from './games/sequence'
import { cleanEcho, type EchoProgress } from './games/echo'
import { cleanMemory, type MemoryProgress } from './games/memory'
import { GAME_IDS, games, progressKey } from './catalog'
import { levelCount } from './games/match3'
import { AGE_IDS, type AgeId, type Platform } from './types'

const KEY_BY_PLATFORM: Record<Platform, string> = {
  web: 'luchik-web-v2',
  android: 'luchik-android-v2',
  ios: 'luchik-save-v2',
}

let storageKey: string = KEY_BY_PLATFORM.ios

export function setStorageScope(platform: Platform): void {
  storageKey = KEY_BY_PLATFORM[platform]
}

export type SaveData = {
  chess: ReturnType<typeof chessProfile>
  checkers: ReturnType<typeof profiles>
  sea: Record<"y79"|"y10",SeaData>
  xo: XOData
  series: SeriesProgress
  echo: EchoProgress
  memory: MemoryProgress
  favorites: string[]
  recent: string | null
  sound: boolean
  age: AgeId | null
  stars: Record<string, number>
}

function emptySave(): SaveData {
  return { chess:chessProfile(), checkers:profiles(), sea: {y79:cleanSea(),y10:cleanSea()}, xo: cleanXO(), series: cleanSeries(), echo: cleanEcho(), memory: cleanMemory(), favorites: [], recent: null, sound: true, age: null, stars: {} }
}

function isAge(value: unknown): value is AgeId {
  return typeof value === 'string' && (AGE_IDS as readonly string[]).includes(value)
}

function cleanStars(input: unknown): Record<string, number> {
  if (!input || typeof input !== 'object') return {}
  const source = input as Record<string, unknown>
  const stars: Record<string, number> = {}
  for (const age of AGE_IDS) {
    if (age === 'y79' || age === 'y10') {
      modes.forEach((_, mode) => scenes.forEach((_, scene) => {
        const key = `${age}:puzzle:${mode}:${scene}`
        const value = source[key]
        if (value === 1 || value === 2 || value === 3) stars[key] = value
      }))
    }
    for (let level = 1; level <= levelCount; level++) {
      const key = `${age}:match3:${level}`
      const value = source[key]
      if (value !== 1 && value !== 2 && value !== 3) break
      stars[key] = value
    }
    for (const id of GAME_IDS) {
      const key = `${age}:${id}`
      const value = source[key]
      if (value === 1 || value === 2 || value === 3) stars[key] = value
    }
  }
  return stars
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw) return emptySave()
    const parsed = JSON.parse(raw) as Partial<SaveData>
    const keys = games.map(game => progressKey(game.age, game.id))
    const favorites = Array.isArray(parsed.favorites) ? new Set(parsed.favorites) : new Set()
    return {
      chess: chessProfile(parsed.chess),
      checkers: profiles(parsed.checkers),
      sea: {y79:cleanSea(parsed.sea?.y79),y10:cleanSea(parsed.sea?.y10)},
      xo: cleanXO(parsed.xo),
      series: cleanSeries(parsed.series),
      echo: cleanEcho(parsed.echo),
      memory: cleanMemory(parsed.memory),
      favorites: keys.filter(key => favorites.has(key)),
      recent: parsed.recent && keys.includes(parsed.recent) ? parsed.recent : null,
      sound: parsed.sound !== false,
      age: isAge(parsed.age) ? parsed.age : null,
      stars: cleanStars(parsed.stars),
    }
  } catch {
    return emptySave()
  }
}

export function writeSave(save: SaveData): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(save))
  } catch {
    // Private mode or a full disk: the games still run, progress may not stick.
  }
}
