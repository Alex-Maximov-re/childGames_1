import type { AgeId, GameId } from './types'

export const GAME_IDS: GameId[] = [
  'colors',
  'shapes',
  'voices',
  'memory',
  'count',
  'odd',
  'math',
  'sequence',
  'puzzle',
  'mole',
  'halves',
  'bubbles',
  'ducks',
  'tictactoe',
  'ships',
  'checkers',
  'chess',
  'wipe',
  'run',
  'echo',
  'match3',
  'tangram',
  'paint',
  'guess',
  'shadow',
]

export type AgeInfo = {
  id: AgeId
  title: string
  menu: string
  range: string
  text: string
  emoji: string
}

export function progressKey(age: AgeId, id: GameId): string {
  return `${age}:${id}`
}

export type GameInfo = {
  id: GameId
  age: AgeId
  emoji: string
  title: string
  blurb: string
}

export const ages: AgeInfo[] = [
  {
    id: 'y12',
    title: '1–2 года',
    menu: '1–2',
    range: '1–2 года',
    text: 'Цвета, тени и угадай животное',
    emoji: '🍼',
  },
  {
    id: 'y3',
    title: '3 года',
    menu: '3 года',
    range: '3 года',
    text: 'Фигуры, тени и угадай животное',
    emoji: '🌈',
  },
  {
    id: 'y4',
    title: '4 года',
    menu: '4 года',
    range: '4 года',
    text: 'Фигуры, счёт и угадай животное',
    emoji: '⭐',
  },
  {
    id: 'y5',
    title: '5 лет',
    menu: '5 лет',
    range: '5 лет',
    text: 'Счёт, танграм и угадай животное',
    emoji: '🎈',
  },
  {
    id: 'y6',
    title: '6 лет',
    menu: '6 лет',
    range: '6 лет',
    text: 'Память, танграм и угадай животное',
    emoji: '🎲',
  },
  {
    id: 'y79',
    title: '7–9 лет',
    menu: '7–9',
    range: '7–9 лет',
    text: 'Примеры, морской бой, три в ряд и танграм',
    emoji: '🔍',
  },
  {
    id: 'y10',
    title: '10+',
    menu: '10+',
    range: '10+',
    text: 'Шахматы, забег, три в ряд и танграм',
    emoji: '💡',
  },
]

export const games: GameInfo[] = [
  { id: 'colors', age: 'y12', emoji: '🎨', title: 'Цвета', blurb: 'Два больших кружка' },
  { id: 'voices', age: 'y12', emoji: '🐮', title: 'Кто говорит', blurb: 'Два звука знакомых животных' },
  { id: 'mole', age: 'y12', emoji: '🐹', title: 'Крот', blurb: 'Поймай крота, когда он высунется' },
  { id: 'halves', age: 'y12', emoji: '🧩', title: 'Половинки', blurb: 'Нажми на половинку или перетащи её' },
  { id: 'bubbles', age: 'y12', emoji: '🎈', title: 'Лопай шарики', blurb: 'Лопни шарики, пока они летят' },
  { id: 'ducks', age: 'y12', emoji: '🦆', title: 'Уточки', blurb: 'Посади зверюшку в тазик своего цвета' },
  { id: 'wipe', age: 'y12', emoji: '🧼', title: 'Стиралка', blurb: 'Сотри чёрное и найди зверя' },
  { id: 'paint', age: 'y12', emoji: '🖍️', title: 'Раскраска', blurb: 'Рисуй и закрашивай картинки' },
  { id: 'guess', age: 'y12', emoji: '🐾', title: 'Угадать животное', blurb: 'Найди зверя по названию' },
  { id: 'shadow', age: 'y12', emoji: '🌑', title: 'Угадай по тени', blurb: 'Соедини зверя с его тенью' },
  { id: 'colors', age: 'y3', emoji: '🎨', title: 'Цвета', blurb: 'Найди цвет из трёх' },
  { id: 'shapes', age: 'y3', emoji: '⭐', title: 'Фигуры', blurb: 'Круг, квадрат и треугольник' },
  { id: 'voices', age: 'y3', emoji: '🐮', title: 'Кто говорит', blurb: 'Звуки знакомых животных' },
  { id: 'wipe', age: 'y3', emoji: '🧼', title: 'Стиралка', blurb: 'Сотри чёрное и найди зверя' },
  { id: 'paint', age: 'y3', emoji: '🖍️', title: 'Раскраска', blurb: 'Рисуй и закрашивай картинки' },
  { id: 'guess', age: 'y3', emoji: '🐾', title: 'Угадать животное', blurb: 'Найди зверя по названию' },
  { id: 'shadow', age: 'y3', emoji: '🌑', title: 'Угадай по тени', blurb: 'Соедини зверя с его тенью' },
  { id: 'shapes', age: 'y4', emoji: '⭐', title: 'Фигуры', blurb: 'Круг, квадрат, треугольник и звезда' },
  { id: 'voices', age: 'y4', emoji: '🐮', title: 'Кто говорит', blurb: 'Больше животных и их звуки' },
  { id: 'count', age: 'y4', emoji: '🔢', title: 'Сосчитай', blurb: 'Счёт от 1 до 4' },
  { id: 'guess', age: 'y4', emoji: '🐾', title: 'Угадать животное', blurb: 'Найди зверя по названию' },
  { id: 'sequence', age: 'y4', emoji: '🔁', title: 'Продолжи ряд', blurb: 'Чередуем цвета и предметы' },
  { id: 'shapes', age: 'y5', emoji: '⭐', title: 'Фигуры', blurb: 'Все формы, включая сердечко и ромб' },
  { id: 'count', age: 'y5', emoji: '🔢', title: 'Сосчитай', blurb: 'Счёт от 1 до 6' },
  { id: 'memory', age: 'y5', emoji: '🧠', title: 'Пары', blurb: 'От 3 до 6 пар' },
  { id: 'echo', age: 'y5', emoji: '🎵', title: 'Повторюшка', blurb: 'Запоминай цвета и звуки' },
  { id: 'match3', age: 'y5', emoji: '🍓', title: 'Три в ряд', blurb: 'Собирай фрукты и открывай новые сады' },
  { id: 'tangram', age: 'y5', emoji: '🔺', title: 'Танграм', blurb: 'Собери такую же фигурку из кусочков' },
  { id: 'checkers', age: 'y5', emoji: '⚫', title: 'Шашки', blurb: 'Научись играть с Лучиком или сыграй вдвоём' },
  { id: 'guess', age: 'y5', emoji: '🐾', title: 'Угадать животное', blurb: 'Найди зверя по названию' },
  { id: 'sequence', age: 'y5', emoji: '🔁', title: 'Продолжи ряд', blurb: 'Фигуры, размеры, цвета и предметы' },
  { id: 'count', age: 'y6', emoji: '🔢', title: 'Сосчитай', blurb: 'Счёт от 1 до 8' },
  { id: 'memory', age: 'y6', emoji: '🧠', title: 'Пары', blurb: 'От 6 до 10 пар' },
  { id: 'odd', age: 'y6', emoji: '👀', title: 'Что лишнее', blurb: 'Простые компании предметов' },
  { id: 'echo', age: 'y6', emoji: '🎵', title: 'Повторюшка', blurb: 'Запоминай цвета и звуки' },
  { id: 'match3', age: 'y6', emoji: '🍓', title: 'Три в ряд', blurb: 'Собирай фрукты и открывай новые сады' },
  { id: 'tangram', age: 'y6', emoji: '🔺', title: 'Танграм', blurb: 'Собери такую же фигурку из кусочков' },
  { id: 'checkers', age: 'y6', emoji: '⚫', title: 'Шашки', blurb: 'Научись играть с Лучиком или сыграй вдвоём' },
  { id: 'guess', age: 'y6', emoji: '🐾', title: 'Угадать животное', blurb: 'Найди зверя по названию' },
  { id: 'sequence', age: 'y6', emoji: '🔁', title: 'Продолжи ряд', blurb: 'Узоры и простой счёт' },
  { id: 'odd', age: 'y79', emoji: '👀', title: 'Что лишнее', blurb: 'Найди предмет не из этой компании' },
  { id: 'math', age: 'y79', emoji: '➕', title: 'Примеры', blurb: 'Сложение и вычитание' },
  { id: 'sequence', age: 'y79', emoji: '🔁', title: 'Продолжи ряд', blurb: 'Узоры, числа и пропуски в ряду' },
  { id: 'puzzle', age: 'y79', emoji: '🧩', title: 'Картинки', blurb: 'Собери картинку и найди сюрприз' },
  { id: 'tictactoe', age: 'y79', emoji: '⭕', title: 'Крестики-нолики', blurb: 'Вдвоём или против компьютера' },
  { id: 'ships', age: 'y79', emoji: '🚢', title: 'Морской бой', blurb: 'Расставь корабли и стреляй по очереди' },
  { id: 'echo', age: 'y79', emoji: '🎵', title: 'Повторюшка', blurb: 'Запоминай цвета и звуки' },
  { id: 'match3', age: 'y79', emoji: '🍓', title: 'Три в ряд', blurb: 'Собирай фрукты и открывай новые сады' },
  { id: 'tangram', age: 'y79', emoji: '🔺', title: 'Танграм', blurb: 'Собери такую же фигурку из кусочков' },
  { id: 'checkers', age: 'y79', emoji: '⚫', title: 'Шашки', blurb: 'Научись играть с Лучиком или сыграй вдвоём' },
  { id: 'math', age: 'y10', emoji: '➕', title: 'Примеры', blurb: 'Сложение, вычитание и умножение' },
  { id: 'sequence', age: 'y10', emoji: '🔁', title: 'Продолжи ряд', blurb: 'Шаг, удвоение и растущая прибавка' },
  { id: 'puzzle', age: 'y10', emoji: '🧩', title: 'Картинки', blurb: '30 картинок и четыре способа сборки' },
  { id: 'ships', age: 'y10', emoji: '🚢', title: 'Морской бой', blurb: 'Расставь корабли и стреляй по очереди' },
  { id: 'chess', age: 'y10', emoji: '♟️', title: 'Шахматы', blurb: 'Вдвоём или против компьютера' },
  { id: 'run', age: 'y10', emoji: '🏃', title: 'Забег', blurb: 'Добеги до финиша, объезжая препятствия' },
  { id: 'match3', age: 'y10', emoji: '🍓', title: 'Три в ряд', blurb: 'Собирай фрукты и открывай новые сады' },
  { id: 'tangram', age: 'y10', emoji: '🔺', title: 'Танграм', blurb: 'Собери такую же фигурку из кусочков' },
  { id: 'checkers', age: 'y10', emoji: '⚫', title: 'Шашки', blurb: 'Научись играть с Лучиком или сыграй вдвоём' },
]


export function gameKey(game: GameInfo) {
  return progressKey(game.age, game.id)
}

export function totalStars(stars: Record<string, number>) {
  return games.reduce((sum, game) => sum + (stars[gameKey(game)] ?? 0), 0)
}
