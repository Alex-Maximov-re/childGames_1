import type { AgeId } from '../types'

// Each row in an atlas contains the five states of one card.
export const labels = [
  'Морковка', 'Огурец', 'Помидор', 'Капуста', 'Картофель',
  'Свёкла', 'Лук', 'Перец', 'Баклажан', 'Тыква',
  'Футболка', 'Платье', 'Брюки', 'Шорты', 'Шапка',
  'Шарф', 'Варежки', 'Носки', 'Куртка', 'Кроссовки',
  'Чайник', 'Чашка', 'Тарелка', 'Ложка', 'Вилка',
  'Кастрюля', 'Стакан', 'Миска', 'Сковорода', 'Кувшин',
  'Дерево', 'Цветок', 'Гриб', 'Лист', 'Солнце',
  'Луна', 'Облако', 'Снежинка', 'Радуга', 'Звезда',
  'Рюкзак', 'Карандаш', 'Ручка', 'Тетрадь', 'Книга',
  'Линейка', 'Ластик', 'Краски', 'Кисточка', 'Ножницы',
  'Стул', 'Стол', 'Кровать', 'Шкаф', 'Диван',
  'Кресло', 'Табурет', 'Полка', 'Комод', 'Скамейка',
  'Красный', 'Синий', 'Зелёный', 'Жёлтый', 'Фиолетовый',
  'Круг', 'Квадрат', 'Треугольник', 'Звезда', 'Сердечко',
  'Маленькое', 'Среднее', 'Большое',
]

export const topics = [
  { title: 'Овощи', question: 'Что здесь не овощ?', why: 'Остальные три — овощи.', cover: 0 },
  { title: 'Одежда и обувь', question: 'Что нельзя надеть?', why: 'Остальные вещи можно надеть.', cover: 11 },
  { title: 'На кухне', question: 'Что лишнее на кухне?', why: 'Остальное нужно для еды и готовки.', cover: 20 },
  { title: 'Природа', question: 'Что сделали люди?', why: 'Остальное создала природа.', cover: 38 },
  { title: 'Школа', question: 'Что не берут в школу?', why: 'Остальное пригодится на уроках.', cover: 40 },
  { title: 'Мебель', question: 'Что здесь не мебель?', why: 'Остальные предметы — мебель.', cover: 55 },
  { title: 'Цвет', question: 'Какой мяч другого цвета?', cover: 62 },
  { title: 'Форма', question: 'Какая фигура отличается?', cover: 68 },
  { title: 'Размер', question: 'Какое яблоко другого размера?', cover: 72 },
]
export const mixed = topics.length

// Exclude plausible alternatives, e.g. kitchen furniture, edible plants and school clothes.
const outsiders = [
  [10, 13, 16, 20, 22, 38, 40, 45, 50, 54],
  [0, 3, 9, 20, 23, 41, 46, 51, 52, 55],
  [11, 12, 14, 17, 18, 19, 40, 52, 54, 55],
  [10, 14, 20, 25, 40, 41, 49, 50, 52, 53],
  [20, 25, 28, 29, 52, 53, 54, 55, 58, 59],
  [0, 7, 11, 17, 21, 28, 31, 40, 47, 49],
]
export type OddRound = { topic: number; cards: number[]; answer: number; why: string }
type Shuffle = <T>(items: readonly T[]) => T[]

function featurePairs(topic: number, shuffle: Shuffle) {
  const first = [60, 65, 70][topic - 6]
  const ids = shuffle(Array.from({ length: topic === 8 ? 3 : 5 }, (_, i) => first + i))
  // Start with the clearest size contrast, then compare adjacent sizes.
  if (topic === 8) return [[72,70], [70,72], ...shuffle([[71,72], [70,71], [72,71], [71,70]])]
  return [1, 2].flatMap(offset => ids.map((id, i) => [id, ids[(i + offset) % ids.length]]))
}

export function makeOddRounds(age: AgeId, mode: number, shuffle: Shuffle): OddRound[] {
  const total = age === 'y6' ? 6 : 8
  const sequence = mode === mixed
    ? shuffle([...shuffle([0,1,2,3,4,5]).slice(0, total - 3), 6, 7, 8])
    : Array<number>(total).fill(mode)
  const positions = () => shuffle([0, 1, 2, 3])
  const answers = [...positions(), ...positions()]
  const pairs = mode >= 6 && mode < mixed ? featurePairs(mode, shuffle) : []
  const extras = mode < 6 ? shuffle(outsiders[mode]) : []
  const items = mode < 6 ? shuffle(Array.from({ length: 10 }, (_, n) => mode * 10 + n)) : []
  return sequence.map((topic, i) => {
    const answer = answers[i]
    if (topic < 6) {
      const pool = mode === mixed ? shuffle(Array.from({ length: 10 }, (_, n) => topic * 10 + n)) : items
      const cards = [0,1,2].map(n => pool[(3 * i + n) % pool.length])
      const odd = mode === mixed ? shuffle(outsiders[topic])[0] : extras[i]
      cards.splice(answer, 0, odd)
      return { topic, cards, answer, why: labels[odd] + '. ' + topics[topic].why }
    }
    const choices = mode === mixed ? featurePairs(topic, shuffle) : pairs
    const [same, odd] = choices[i % choices.length]
    const cards = [same, same, same, same]
    cards[answer] = odd
    const why = topic === 6 ? labels[odd] + ' мяч другого цвета!'
      : topic === 7 ? labels[odd] + ' отличается по форме!'
      : 'Это яблоко ' + (odd > same ? 'больше' : 'меньше') + ' других!'
    return { topic, cards, answer, why }
  })
}
