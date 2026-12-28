export type PaintPicture = { id: string; name: string; sound?: string; pack?: 'paint' }

export const PICTURES: PaintPicture[] = [
  { id: 'cat', name: 'Котёнок', sound: 'cat' },
  { id: 'butterfly', name: 'Бабочка', sound: 'butterfly', pack: 'paint' },
  { id: 'car', name: 'Машинка' },
  { id: 'dog', name: 'Щенок', sound: 'dog' },
  { id: 'duck', name: 'Утёнок', sound: 'duck' },
  { id: 'bunny', name: 'Зайчик', sound: 'rabbit' },
  { id: 'frog', name: 'Лягушонок', sound: 'frog', pack: 'paint' },
  { id: 'fish', name: 'Рыбка', sound: 'fish', pack: 'paint' },
  { id: 'bird', name: 'Птичка', sound: 'bird', pack: 'paint' },
  { id: 'bear', name: 'Медвежонок', sound: 'bear' },
  { id: 'mouse', name: 'Мышка', sound: 'mouse', pack: 'paint' },
  { id: 'ball', name: 'Мячик' },
  { id: 'house', name: 'Домик' },
  { id: 'star', name: 'Звёздочка' },
  { id: 'heart', name: 'Сердечко' },
  { id: 'flower', name: 'Цветок' },
  { id: 'sun', name: 'Солнышко' },
  { id: 'apple', name: 'Яблоко' },
  { id: 'cup', name: 'Чашка' },
  { id: 'boat', name: 'Кораблик' },
]
export const BLANK: PaintPicture = { id: 'blank', name: 'Свободное рисование' }

export const COLORS = [
  ['Красный', '#f33848'], ['Оранжевый', '#ff8b22'], ['Жёлтый', '#ffda19'], ['Зелёный', '#58c741'],
  ['Голубой', '#50c7fa'], ['Синий', '#3564ed'], ['Фиолетовый', '#9854dc'], ['Розовый', '#ff74b2'],
  ['Бирюзовый', '#13beb1'], ['Бежевый', '#ffce90'], ['Коричневый', '#9d592f'], ['Чёрный', '#28253e'],
]

export function art(id: string) {
  return `${import.meta.env.BASE_URL}images/paint/${id}.png`
}
