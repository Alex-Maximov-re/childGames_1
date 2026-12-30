import type { AgeId, StarScore } from '../types'

export const fields = ['Музыкальный круг', 'Волшебный цветок', 'Весёлые зверята', 'Маленький музыкант']
export const modes = {
  copy: ['Запоминай', 'Повтори по порядку'],
  listen: ['Слушай', 'Узнай звуки без подсветки'],
  reverse: ['Наоборот', 'Начни с последней кнопки'],
  free: ['Свободная игра', 'Запиши и послушай свою мелодию'],
  record: ['Рекорд', 'Повторяй всё более длинную цепочку'],
}
export type Mode = keyof typeof modes
export const pads = [
  { title: 'Красное сердце', animal: 'Котёнок', clip: 'halves/cat', freq: 262 },
  { title: 'Синяя капля', animal: 'Щенок', clip: 'halves/dog', freq: 294 },
  { title: 'Зелёный лист', animal: 'Лягушонок', clip: 'paint/frog', freq: 330 },
  { title: 'Жёлтая звезда', animal: 'Утёнок', clip: 'halves/duck', freq: 392 },
  { title: 'Фиолетовый месяц', animal: 'Слонёнок', clip: 'halves/elephant', freq: 440 },
]
export const badges = [
  ['Первая нотка', 'Повтори первую цепочку'],
  ['Без ошибок', 'Пройди уровень без ошибок'],
  ['Отличная память', 'Повтори пять звуков'],
  ['Острый слух', 'Пройди уровень на слух'],
  ['Музыкант', 'Запиши свою мелодию'],
  ['Всё наоборот', 'Пройди обратный уровень'],
  ['Чемпион', 'Пройди десять уровней'],
  ['Мастер повторения', 'Пройди все уровни четырёх полей в режиме «Запоминай»'],
]

export function settings(age: AgeId, level: number, mode: Mode) {
  const young = age === 'y5'
  const older = age === 'y79'
  const lengths = young ? [2,2,3,3,3,4,4,4,5,5] : older ? [3,3,4,5,5,6,7,8,9,10] : [2,3,3,4,4,5,5,6,6,7]
  const full = mode === 'record' || mode === 'free'
  return {
    count: young && !full && level < 4 ? 3 : older && (full || level >= 4) ? 5 : 4,
    length: mode === 'record' ? 1 : lengths[level - 1],
    hints: young ? 3 : older ? 1 : 2,
    speed: (young ? 760 : older ? 560 : 650) - (level - 1) * 20,
  }
}

export function sequence(count: number, length: number, prev: number[] = []) {
  const values = Array.from({ length }, () => Math.floor(Math.random() * count))
  if (length === prev.length && values.every((v, i) => v === prev[i])) values[0] = (values[0] + 1) % count
  return values
}

export function starsForMistakes(n: number): StarScore {
  return n === 0 ? 3 : n <= 3 ? 2 : 1
}

export type EchoProgress = {
  scores: Record<string, number[]>
  records: Record<string, number>
  medals: number[]
  taught: boolean
}

export function cleanEcho(input?: Partial<EchoProgress>): EchoProgress {
  const scores: EchoProgress['scores'] = {}
  const records: EchoProgress['records'] = {}
  for (const age of ['y5', 'y6', 'y79']) for (const field of fields.keys()) {
    const key = age + ':' + field
    const n = input?.records?.[key]
    if (n && Number.isSafeInteger(n) && n > 0) records[key] = n
    for (const mode of ['copy', 'reverse', 'listen']) {
      const id = key + ':' + mode
      const stars = input?.scores?.[id]
      if (!Array.isArray(stars)) continue
      scores[id] = []
      for (const s of stars.slice(0, 10)) {
        if (![1,2,3].includes(s)) break
        scores[id].push(s)
      }
    }
  }
  return { scores, records, taught: input?.taught === true,
    medals: badges.flatMap((_, i) => Array.isArray(input?.medals) && input.medals.includes(i) ? [i] : []) }
}

export type EchoEvent = { kind: 'taught' } | { kind: 'recorded' } | {
  kind: 'solved'; age: AgeId; field: number; mode: Mode; level: number; length: number; stars?: StarScore
}

export function progress(prev: EchoProgress, event: EchoEvent): EchoProgress {
  if (event.kind === 'taught') return { ...prev, taught: true }
  const medals = new Set(prev.medals)
  if (event.kind === 'recorded') return { ...prev, medals: [...medals.add(4)] }
  const { age, field, mode, level, length, stars } = event
  const key = age + ':' + field
  const id = key + ':' + mode
  const records = { ...prev.records }
  const scores = { ...prev.scores }
  medals.add(0)
  if (length >= 5) medals.add(2)
  if (mode === 'record') records[key] = Math.max(records[key] ?? 0, length)
  if (stars) {
    const results = [...(scores[id] ?? [])]
    results[level - 1] = Math.max(results[level - 1] ?? 0, stars)
    scores[id] = results
    if (stars === 3) medals.add(1)
    if (mode === 'listen') medals.add(3)
    if (mode === 'reverse') medals.add(5)
    if (level === 10) medals.add(6)
    if (fields.every((_, i) => scores[age + ':' + i + ':copy']?.length === 10)) medals.add(7)
  }
  return { ...prev, scores, records, medals: [...medals].sort() }
}
