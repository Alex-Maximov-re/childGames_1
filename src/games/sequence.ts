import type { AgeId } from '../types'

export const modes = ['Цвета', 'Фигуры', 'Предметы', 'Размер', 'Числа', 'Всё вместе']
export const levels = ['Легко', 'Средне', 'Сложно']
export const mixed = 5
export const digits = [16,17,18,19,20,72,21,22,23,24]
export const names = [
  'Синий','Зелёный','Жёлтый','Оранжевый','Фиолетовый','Розовый','Бирюзовый',
  'Круг','Квадрат','Овал','Прямоугольник','Ромб','Звезда','Сердце','Пятиугольник','Шестиугольник',
  '0','1','2','3','4','6','7','8','9',
  ...'Груша Виноград Клубника Банан Апельсин Арбуз Ананас Вишня Лимон Яблоко'.split(' '),
  ...'Панда Котёнок Щенок Львёнок Слонёнок Лисёнок Зайчонок Медвежонок Тигрёнок Обезьянка'.split(' '),
  ...'Машинка Автобус Трактор Самолёт Вертолёт Кораблик Паровоз Ракета Грузовик Подлодка'.split(' '),
  ...['Гриб','Ромашка','Дерево','Чайник','Звезда'].flatMap(x =>
    ['малый размер','средний размер','большой размер'].map(size => x + ', ' + size)),
  'Красный','Треугольник','5','Вопрос',
]
export const fields = ['train','train','bridge','bridge','cloud']
export const prompts = ['Какой мяч дальше?', 'Какая фигура дальше?', 'Что дальше?', 'Какой размер дальше?', 'Какое число дальше?']
export const badges = [
  ['Мастер цветов','10 цветовых рядов'], ['Знаток фигур','10 рядов с фигурами'],
  ['Друг животных','10 рядов с животными'], ['Юный математик','20 числовых рядов'],
  ['Машинист','30 рядов с паровозиком'], ['Без ошибок','Пройди серию без ошибок и подсказок'],
  ['Мастер закономерностей','Пройди все доступные режимы одного возраста'],
]
export function rules(age: AgeId) {
  const available = age === 'y4' ? [0,2] : age === 'y5' ? [0,1,2,3] : [0,1,2,3,4]
  const total = age === 'y4' ? 5 : age === 'y79' ? 8 : age === 'y10' ? 10 : 6
  return { available, total }
}
export function count(mode: number, level: number) {
  return Math.min(mode === 3 ? 3 : 4, level + 2)
}

export type Round = {
  mode: number
  row: number[] // Complete sequence. Only mode 4 uses literal numbers instead of sprite indices.
  hole: number
  options: number[]
  hint: string
  why: string
  period?: number
}
type Shuffle = <T>(list: readonly T[]) => T[]
const range = (n: number, start = 0) => Array.from({length:n}, (_, i) => i + start)
const random = (n: number) => Math.floor(Math.random() * n)

function visual(age: AgeId, mode: number, level: number, index: number, shuffle: Shuffle) {
  const pool = mode === 0 ? [...range(7),70] : mode === 1 ? [...range(9,7),71]
    : mode === 2 ? range(10,25 + random(3)*10) : range(3,55 + random(5)*3)
  const choices = shuffle(pool)
  const young = age === 'y4'
  const advanced = age === 'y79' || age === 'y10'
  let pattern = [0,1]
  if (!young && level > 0) {
    const groups = [[0,0,1],[0,1,2],[0,1,1]]
    if (level === 2 && advanced) groups.push([0,1,2,1],[0,1,0,2],[0,0,1,1])
    pattern = groups[index % groups.length]
  }
  const period = pattern.length
  const length = Math.max(period*2, young ? 4 + Math.min(level,1) : 5 + level + Number(advanced && level === 2))
  const row = range(length).map(i => choices[pattern[i % period]])
  const hole = level === 2 && index % 2 ? length - 2 : length - 1
  const answer = row[hole]
  const options = shuffle([answer, ...choices.filter(x => x !== answer).slice(0,count(mode,level)-1)])
  const unit = pattern.map(i => mode === 3 ? names[choices[i]].split(', ')[1] : names[choices[i]]).join(', ')
  const hint = period === 2 ? 'Два элемента идут по очереди.' : 'Сравни группы по ' + period + '.'
  return { mode, row, options, hole, period, hint, why: 'Повторяется группа из ' + period + ' элементов. ' + unit + '.' }
}

function numeric(age: AgeId, level: number, index: number, shuffle: Shuffle) {
  const easy = age === 'y6'
  const complex = age === 'y10' || (age === 'y79' && level === 2)
  const length = easy ? 5 + Number(level > 0) : 5 + level
  const hole = level === 2 && index % 2 ? length - 2 : length - 1
  const step = 1 + random(easy ? 1 : 3 + level*2)
  const start = random(easy ? 5 : 14) + 1
  const descending = index % 2 === 1
  const row = range(length).map(i => start + (descending ? length-1-i : i)*step)
  let hint = 'Сравни два соседних числа.'
  let rule = (descending ? 'Вычитаем ' : 'Прибавляем ') + step + '.'
  const kind = !complex || level === 0 ? 0 : (index % (age === 'y10' && level === 2 ? 8 : 5))
  if (kind === 1 || kind === 2) {
    const base = 1 + random(age === 'y10' ? 5 : 2)
    for (let i=0; i<length; i++) row[i] = base * 2 ** (kind === 1 ? i : length-1-i)
    hint = 'Во сколько раз меняется число?'
    rule = kind === 1 ? 'Умножаем каждое число на два.' : 'Делим каждое число на два.'
  } else if (kind === 3) {
    for (let i=1; i<length; i++) row[i] = row[i-1] + i
    hint = 'Посмотри, как растёт шаг.'
    rule = 'Прибавляем 1, потом 2, потом 3 и так далее.'
  } else if (kind === 4) {
    const jump = step + 1
    for (let i=1; i<length; i++) row[i] = row[i-1] + (i % 2 ? jump : 1)
    hint = 'Два разных шага чередуются.'
    rule = 'По очереди прибавляем ' + jump + ' и 1.'
  } else if (kind === 5) {
    for (let i=0; i<length; i++) row[i] = (start+i)**2
    hint = 'Какое число умножили само на себя?'
    rule = 'Это квадраты чисел от ' + start + ' до ' + (start+length-1) + '.'
  } else if (kind === 6) {
    row[1] = start + step
    for (let i=2; i<length; i++) row[i] = row[i-2] + row[i-1]
    hint = 'Посмотри на два числа перед пропуском.'
    rule = 'Складываем два предыдущих числа.'
  }
  const answer = row[hole]
  const nearby = range(13,Math.max(0,answer-6)).filter(n => !row.includes(n))
  const options = shuffle([answer,...shuffle(nearby).slice(0,count(4,level)-1)])
  return { mode:4, row, hole, hint, options, why: rule + ' Получается ' + answer + '.' }
}

export function makeRounds(age: AgeId, mode: number, level: number, shuffle: Shuffle): Round[] {
  const { available, total } = rules(age)
  const order = shuffle(available)
  const used = new Set<string>()
  return range(total).map(index => {
    const topic = mode === mixed ? order[index % order.length] : mode
    let round: Round
    for (let tryNo=0; ; tryNo++) {
      const turn = index + tryNo
      round = topic === 4 ? numeric(age,level,turn,shuffle) : visual(age,topic,level,turn,shuffle)
      const key = topic + ':' + round.row.join(',')
      if (!used.has(key) || tryNo >= 100) {
        used.add(key)
        return round
      }
    }
  })
}
export type SeriesProgress = { counts: number[]; medals: number[]; best: Record<string,number> }
export type SeriesEvent = { age: AgeId; mode: number; level: number; rounds: Round[]; stars: number; perfect: boolean }

export function cleanSeries(data?: Partial<SeriesProgress>): SeriesProgress {
  const best: Record<string,number> = {}
  for (const [key,value] of Object.entries(data?.best ?? {})) {
    if (/^y(4|5|6|79|10):[0-5]:[0-2]$/.test(key) && [1,2,3].includes(value)) best[key] = value
  }
  const counts = range(5).map(i => {
    const n = data?.counts?.[i] ?? 0
    return Number.isSafeInteger(n) && n > 0 ? n : 0
  })
  const medals = range(badges.length).filter(i => Array.isArray(data?.medals) && data.medals.includes(i))
  return { counts, medals, best }
}

export function completeSeries(prev: SeriesProgress, event: SeriesEvent): SeriesProgress {
  const { age, mode, level, rounds, stars, perfect } = event
  const key = [age,mode,level].join(':')
  const best = { ...prev.best, [key]: Math.max(stars,prev.best[key] ?? 0) }
  const counts = [...prev.counts]
  for (const round of rounds) {
    if (round.mode === 0 || round.mode === 1) counts[round.mode]++
    if (round.mode === 2 && round.row[0] >= 35 && round.row[0] < 45) counts[2]++
    if (round.mode === 4) counts[3]++
    if (fields[round.mode] === 'train') counts[4]++
  }
  const medals = new Set(prev.medals)
  ;[10,10,10,20,30].forEach((limit,i) => { if (counts[i] >= limit) medals.add(i) })
  if (perfect) medals.add(5)
  if ([...rules(age).available,mixed].every(m => levels.some((_,l) => best[[age,m,l].join(':')]))) medals.add(6)
  return { best, counts, medals: [...medals].sort() }
}
