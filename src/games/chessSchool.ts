import { square, type Game, type Kind } from './chess'

export const names:Record<Kind,string> = {p:'Пешка',r:'Ладья',b:'Слон',n:'Конь',q:'Ферзь',k:'Король'}
type Lesson = {
  title:string
  tip:string
  from:string
  pieces:Record<string,Kind>
  black?:Record<string,Kind>
  to?:string
  success?:string
}
export const lessons:Lesson[] = [
  {title:'Пешка',tip:'С первого хода пешка может пройти на одну или две клетки вперёд. Берёт наискосок.',from:'d2',pieces:{d2:'p'},black:{e3:'p'}},
  {title:'Ладья',tip:'Проведи ладью по прямой. Можно двигаться по ряду или по столбцу.',from:'d4',pieces:{d4:'r'}},
  {title:'Слон',tip:'Слон ходит по диагонали. Он всегда остаётся на клетках одного цвета.',from:'d4',pieces:{d4:'b'}},
  {title:'Конь',tip:'Прыгни буквой «Г». Две клетки прямо и одна вбок. Конь перепрыгивает фигуры.',from:'d4',pieces:{d4:'n'}},
  {title:'Ферзь',tip:'Ферзь ходит как ладья и слон. Выбери прямую линию или диагональ.',from:'d4',pieces:{d4:'q'}},
  {title:'Король',tip:'Король ходит на одну клетку в любую сторону. Под удар идти нельзя.',from:'d4',pieces:{d4:'k'},black:{f5:'r'}},
  {title:'Рокировка',tip:'Передвинь короля на g1. Ладья сама встанет рядом на f1.',from:'e1',to:'g1',pieces:{e1:'k',h1:'r',f2:'p',g2:'p',h2:'p'},black:{g8:'k',f8:'r',f7:'p',g7:'p',h7:'p'},success:'Король и ладья сделали общий ход!'},
  {title:'Взятие на проходе',tip:'Пешка только что прошла с d7 на d5. Сейчас её можно взять на d6.',from:'e5',to:'d6',pieces:{g1:'k',e5:'p'},black:{g8:'k',d5:'p'},success:'Ты взял пешку на проходе!'},
  {title:'Превращение',tip:'Доведи пешку до b8 и выбери, кем она станет.',from:'b7',to:'b8',pieces:{b7:'p',g1:'k'},black:{g7:'k',f6:'p',h6:'p'}},
  {title:'Шах',tip:'Слон атакует короля. Уйди на h1 или закройся ладьёй на f2.',from:'g1',pieces:{g1:'k',f1:'r',g2:'p',h2:'p'},black:{g8:'k',c5:'b'},success:'Теперь король в безопасности.'},
  {title:'Мат',tip:'Поставь ферзя на g7 под защиту короля. Чёрным некуда будет уйти.',from:'g5',to:'g7',pieces:{f6:'k',g5:'q'},black:{h8:'k'},success:'Мат! Шах есть, а защиты нет.'},
  {title:'Пат',tip:'Поставь ферзя на g6. Посмотри, что случится с чёрным королём.',from:'f5',to:'g6',pieces:{f7:'k',f5:'q'},black:{h8:'k'},success:'Пат! У чёрных нет хода и нет шаха. Ничья.'},
]

export function exercise(index:number):Game {
  const {pieces,black={}} = lessons[index]
  const board:Game['board'] = Array(64).fill(null)
  for (const side of ['w','b'] as const) {
    const group = side==='w' ? pieces : black
    if (!Object.values(group).includes('k')) board[square(side==='w'?'a1':'h7')] = {side,kind:'k'}
    for (const [at,kind] of Object.entries(group)) board[square(at)] = {side,kind}
  }
  return {board, side:'w', castle:index===6?1:0, ep:index===7?square('d6'):-1}
}
