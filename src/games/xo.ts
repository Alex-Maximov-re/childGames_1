export const worlds = ['Солнечная полянка','Котята и щенята','Подводный мир','Космическое путешествие']
export const names = ['Крестик','Нолик','Котёнок','Щенок','Морская звезда','Ракушка','Звезда','Планета']
export const levels = ['Новичок','Умник','Мастер']
export const modes = ['С Лучиком','Вдвоём','Учимся играть','Найди лучший ход']
export const empty = '.........'
export const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]
export type Mark = 'x' | 'o'
export const other = (m: Mark) => m === 'x' ? 'o' : 'x'
export const place = (b: string,i: number,m: Mark) => b.slice(0,i)+m+b.slice(i+1)
export const free = (b: string) => [...b].flatMap((c,i)=>c === '.' ? [i] : [])
export const winning = (b: string) => lines.filter(([a,c,d])=>b[a] !== '.' && b[a] === b[c] && b[a] === b[d])
export const threats = (b: string,m: Mark) => free(b).filter(i=>winning(place(b,i,m)).length)
export function result(b: string) {
  const line = winning(b)[0]
  return line ? b[line[0]] as Mark : b.includes('.') ? null : 'draw'
}

// Scores are relative to the side to move. Prefer earlier wins and later losses.
const cache = new Map<string,number>()
export function value(b: string,m: Mark): number {
  const key = b+m
  const known = cache.get(key)
  if (known !== undefined) return known
  const outcome = result(b)
  const score = outcome ? (outcome === 'draw' ? 0 : -1-free(b).length)
    : Math.max(...free(b).map(i=>-value(place(b,i,m),other(m))))
  cache.set(key,score)
  return score
}

export function best(b: string,m: Mark) {
  return free(b).filter(i=>-value(place(b,i,m),other(m)) === value(b,m))
}

export function choose(b: string,level: number,random = Math.random) {
  const pick = (a: number[]) => a[Math.floor(random()*a.length)]
  if (level === 0) return pick(free(b))
  if (level === 1) {
    for (const mark of ['o','x'] as const) {
      const moves = threats(b,mark)
      if (moves.length) return pick(moves)
    }
    if (random() < .6) return pick(free(b))
  }
  return pick(best(b,'o'))
}

export const tasks = [
  ['Выиграй за один ход!', ['.....xoox','..ox.xoox','xx.oo....','.xox.x.oo','.oxoxx..o','x.xoox..o','xxoox..o.','o...oxxox']],
  ['Останови соперника!', ['....o.xxo','.x.x.o..o','.xooox.x.','x...o.ox.','xxo.o....','o..xo..x.','ox..ox...','oo.x...x.']],
  ['Найди путь к победе!', ['.....xo..','...x....o','..o....x.','..ox.....','.x......o','.x....o..']],
  ['Создай две угрозы!', ['.....xoxo','..o..x.xo','.x.ooxxo.','x.....oxo']],
  ['Найди ход к ничьей!', ['...xoooxx','...ooxxxo','..x.oxoxo','..x.oooxx']],
] as const

export const challenges = tasks.flatMap(([prompt,boards],kind)=>boards.map(board=>({
  board,prompt,kind,answer: kind === 0 ? threats(board,'x')[0] : kind === 1 ? threats(board,'o')[0] : best(board,'x')[0]
})))

export const lessons = [
  {board:empty,answer:0,prompt:'Поставь фишку в левый верхний угол'},
  {board:'xx..o...o',answer:2,prompt:'Собери три в ряд по горизонтали'},
  {board:'xo.x.o...',answer:6,prompt:'Заверши левый столбец'},
  {board:'xo..xo...',answer:8,prompt:'Собери диагональ из трёх фишек'},
  {board:'oo..x...x',answer:2,prompt:'Закрой верхний ряд соперника'},
  {board:empty,answer:4,prompt:'Займи центр. Здесь сходятся четыре линии'},
  {board:'x...o..ox',answer:2,prompt:'Создай две угрозы в правом верхнем углу'},
  {board:empty,answer:-1,prompt:'Сыграй партию с Лучиком!'},
]

export const awards = [
  ['Первые шаги','Пройди 8 уроков'],['Первая победа','Победи Лучика'],
  ['Защитник','Закрой 5 угроз Лучика'],['Быстрая победа','Выиграй за 3 хода'],
  ['Стратег','Создай две угрозы'],['Серия побед','Победи Лучика 3 раза подряд'],
  ['Дружная команда','Сыграй вдвоём 5 раз'],['Путешественник','Сыграй во всех мирах'],
  ['Знаток','Реши 30 задач'],['Гроссмейстер','Сыграй вничью с мастером']
]

export function cleanXO(input?: unknown) {
  const data = (input && typeof input === 'object' ? input : {}) as Record<string,unknown>
  function list(key: string,size: number) {
    const a = data[key]
    return Array.from({length:size},(_,i)=>i).filter(i=>Array.isArray(a) && a.includes(i))
  }
  function count(key: string) {
    const n = data[key]
    return typeof n === 'number' && Number.isSafeInteger(n) && n > 0 ? n : 0
  }
  return {won:count('won'),lost:count('lost'),draws:count('draws'),duo:count('duo'),blocks:count('blocks'),
    streak:count('streak'),fields:list('fields',4),medals:list('medals',10),solved:list('solved',30),learned:list('learned',8)}
}
export type XOData = ReturnType<typeof cleanXO>
export type XOEvent = {mode:number; index:number; world:number; level:number; history:string[]}

export function completeXO(data: XOData,{mode,index,world,level,history}:XOEvent) {
  const p = cleanXO(data)
  const add = (a:number[],i:number)=>{if (!a.includes(i)) a.push(i)}
  const medal = (i:number)=>add(p.medals,i)
  if (mode === 3) add(p.solved,index)
  if (mode === 2) add(p.learned,index)
  if (mode === 1) p.duo++
  if (mode < 2) add(p.fields,world)
  if (mode === 0) {
    const outcome = result(history[history.length-1])
    if (outcome === 'x') {
      p.won++
      p.streak++
      medal(1)
      if (history.length === 6) medal(3)
      if (p.streak >= 3) medal(5)
    } else {
      p.streak = 0
      if (outcome === 'draw') {
        p.draws++
        if (level === 2) medal(9)
      } else p.lost++
    }
    for (let i=1;i<history.length;i+=2) {
      const before = history[i-1], after = history[i]
      if (threats(before,'o').some(j=>after[j]==='x')) p.blocks++
      if (!result(after) && threats(after,'x').length >= 2) medal(4)
    }
  }
  if (p.learned.length === 8) medal(0)
  if (p.blocks >= 5) medal(2)
  if (p.duo >= 5) medal(6)
  if (p.fields.length === 4) medal(7)
  if (p.solved.length === 30) medal(8)
  return p
}
