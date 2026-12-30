import type { AgeId, StarScore } from '../types'

export const themes = ['Животные', 'Фрукты и ягоды', 'Транспорт', 'Игрушки', 'Всё вместе']
export const mixed = themes.length - 1
export const pictures = [
  { id: 'panda', name: 'Панда' },
  { id: 'cat', name: 'Котёнок', animal: true },
  { id: 'dog', name: 'Щенок', animal: true },
  { id: 'lion', name: 'Львёнок', animal: true },
  { id: 'elephant', name: 'Слонёнок', animal: true },
  { id: 'fox', name: 'Лисёнок', animal: true },
  { id: 'rabbit', name: 'Зайчонок', animal: true },
  { id: 'bear', name: 'Медвежонок', animal: true },
  { id: 'tiger', name: 'Тигрёнок', animal: true },
  { id: 'monkey', name: 'Обезьянка', animal: true },
  { id: 'strawberry', name: 'Клубника' },
  { id: 'apple', name: 'Яблоко' },
  { id: 'grapes', name: 'Виноград' },
  { id: 'banana', name: 'Банан' },
  { id: 'orange', name: 'Апельсин' },
  { id: 'pear', name: 'Груша' },
  { id: 'watermelon', name: 'Арбуз' },
  { id: 'pineapple', name: 'Ананас' },
  { id: 'cherries', name: 'Вишня' },
  { id: 'lemon', name: 'Лимон' },
  { id: 'car', name: 'Машинка' },
  { id: 'bus', name: 'Автобус' },
  { id: 'tractor', name: 'Трактор' },
  { id: 'plane', name: 'Самолёт' },
  { id: 'helicopter', name: 'Вертолёт' },
  { id: 'ship', name: 'Кораблик' },
  { id: 'train', name: 'Поезд' },
  { id: 'rocket', name: 'Ракета' },
  { id: 'truck', name: 'Грузовик' },
  { id: 'submarine', name: 'Подводная лодка' },
  { id: 'teddy', name: 'Мишка' },
  { id: 'ball', name: 'Мяч' },
  { id: 'robot', name: 'Робот' },
  { id: 'rings', name: 'Пирамидка' },
  { id: 'blocks', name: 'Кубики' },
  { id: 'top', name: 'Юла' },
  { id: 'drum', name: 'Барабан' },
  { id: 'doll', name: 'Кукла' },
  { id: 'kite', name: 'Воздушный змей' },
  { id: 'horse', name: 'Лошадка-качалка' },
]

export function rules(age: AgeId) {
  return age === 'y5'
    ? { levels: [3, 4, 6], preview: 4, hints: 3, delay: 1300 }
    : { levels: [6, 8, 10], preview: 3, hints: 2, delay: 1000 }
}

export function makeDeck(theme: number, pairs: number, shuffle: <T>(items: readonly T[]) => T[]) {
  const groups = themes.slice(0, mixed).map((_, i) => pictures.slice(i * 10, i * 10 + 10))
  // Draw evenly from each shuffled group for a genuinely mixed board.
  const pool = theme === mixed
    ? shuffle(groups).flatMap(group => shuffle(group).map((item, index) => ({ item, index })))
        .sort((a, b) => a.index - b.index).map(entry => entry.item)
    : shuffle(groups[theme])
  return shuffle(pool.slice(0, pairs).flatMap(item => [item, item]))
}

export function memoryStars(moves: number, pairs: number): StarScore {
  return moves <= pairs + 2 ? 3 : moves <= pairs * 2 + 2 ? 2 : 1
}

export const badges = [
  ['Первая пара', 'Найди пару'],
  ['Отличная память', 'Найди три пары подряд'],
  ['Идеальный раунд', 'Закончи без ошибок'],
  ['Самостоятельный', 'Закончи без подсказок'],
  ['Коллекционер', 'Пройди четыре темы'],
  ['Чемпион памяти', 'Пройди самый сложный уровень'],
]

export type MemoryProgress = {
  badges: number[]
  best: Record<string, { moves: number; stars: StarScore }>
}

export function cleanMemory(input?: Partial<MemoryProgress>): MemoryProgress {
  const best: MemoryProgress['best'] = {}
  for (const age of ['y5', 'y6'] as const) {
    for (const theme of themes.keys()) {
      for (const pairs of rules(age).levels) {
        const key = [age, theme, pairs].join(':')
        const item = input?.best?.[key]
        if (item && Number.isSafeInteger(item.moves) && item.moves >= pairs) {
          best[key] = { moves: item.moves, stars: memoryStars(item.moves, pairs) }
        }
      }
    }
  }
  return { best, badges: badges.flatMap((_, i) => Array.isArray(input?.badges) && input.badges.includes(i) ? [i] : []) }
}

export type Match = {
  age: AgeId; theme: number; pairs: number; moves: number; streak: number; hints: number; finished: boolean
}

export function award(previous: MemoryProgress, match: Match): MemoryProgress {
  const { age, theme, pairs, moves, streak, hints, finished } = match
  const won = new Set(previous.badges)
  won.add(0)
  if (streak >= 3) won.add(1)
  const best = { ...previous.best }
  if (finished) {
    const key = [age, theme, pairs].join(':')
    if (!best[key] || best[key].moves > moves) best[key] = { moves, stars: memoryStars(moves, pairs) }
    if (moves === pairs) won.add(2)
    if (!hints) won.add(3)
    const completed = Object.keys(best).map(id => Number(id.split(':')[1]))
    if (themes.slice(0, mixed).every((_, i) => completed.includes(i))) won.add(4)
    if (pairs === rules(age).levels[2]) won.add(5)
  }
  return { best, badges: [...won].sort((a, b) => a - b) }
}
