export const collections = ['Забавные животные','Весёлый транспорт','Сказочный мир','Удивительная природа','Большие приключения']
export const scenes = [
  'Котёнок с клубком',
  'Щенок и пузыри',
  'Панда в бамбуковой роще',
  'Лисёнок в осеннем лесу',
  'Слонёнок у водопада',
  'Львёнок и бабочки',
  'Машинка за городом',
  'Паровозик на мосту',
  'Самолётик над облаками',
  'Парусник у маяка',
  'Трактор на ферме',
  'Воздушный шар',
  'Замок под радугой',
  'Дракончик и сокровища',
  'Единорог на полянке',
  'Домик гномика',
  'Юный волшебник',
  'Фея и светлячки',
  'Коралловый риф',
  'Остров попугаев',
  'Бабочки в саду',
  'Утята на озере',
  'Снеговик в лесу',
  'Горный водопад',
  'Космонавт на Луне',
  'Ракета среди планет',
  'Пиратский клад',
  'Долина динозавров',
  'Робот-исследователь',
  'Путешествие Лучика',
]
export const modes = ['Пазлы', 'Поменяй местами', 'Поверни', 'Пятнашки']
export const instructions = [
  'Выбери деталь внизу и нажми на её место',
  'Выбери два кусочка, чтобы поменять их местами',
  'Нажимай на кусочки, чтобы повернуть их',
  'Сдвигай кусочки на пустое место по порядку от одного до восьми',
]
export const cells = Array.from({length:9}, (_,i) => i)
export const adjacent = cells.map(i => cells.filter(j => Math.abs(i%3-j%3)+Math.abs(Math.floor(i/3)-Math.floor(j/3)) === 1))

export function swap(board: number[], a: number, b: number) {
  const copy = board.slice()
  copy[a] = board[b]
  copy[b] = board[a]
  return copy
}

// A missing piece is -1. In slide mode piece 8 is the empty square.
export function scramble(mode: number, hard: boolean, shuffle: (values: number[]) => number[]) {
  const order = shuffle(cells.slice())
  let board = cells.slice()
  if (mode === 3) {
    let gap = 8, previous = -1
    for (let i=0; i<(hard ? 32 : 14); i++) {
      const [next] = shuffle(adjacent[gap].filter(n => n !== previous))
      board = swap(board,gap,next)
      previous = gap
      gap = next
    }
    return board.every((v,i) => v === i) ? swap(board,7,8) : board
  }
  if (mode === 2) return cells.map(i => order.indexOf(i) < (hard ? 8 : 5) ? shuffle([1,2,3])[0] : 0)
  if (mode === 1) {
    for (let i=0; i<(hard ? 8 : 4); i+=2) board = swap(board,order[i],order[i+1])
  } else {
    for (const i of order.slice(0,hard ? 6 : 3)) board[i] = -1
  }
  return board
}

export function correct(mode: number, board: number[]) {
  return board.filter((value,i) => value === (mode === 2 ? 0 : i)).length
}

// Iterative deepening with Manhattan distance keeps hint memory bounded on phones.
export function slideHint(board: number[]) {
  const gap = board.indexOf(8)
  function search(empty: number, previous: number, budget: number): number {
    let distance = 0
    for (let i=0;i<9;i++) {
      const tile = board[i]
      if (tile !== 8) distance += Math.abs(tile%3-i%3) + Math.abs(Math.floor(tile/3)-Math.floor(i/3))
    }
    if (!distance) return empty
    if (distance > budget) return -1
    for (const next of adjacent[empty]) {
      if (next === previous) continue
      board[empty] = board[next]
      board[next] = 8
      const found = search(next,empty,budget-1)
      board[next] = board[empty]
      board[empty] = 8
      if (found >= 0) return next
    }
    return -1
  }
  board = board.slice()
  for (let depth=0;depth<=31;depth++) {
    const next = search(gap,-1,depth)
    if (next >= 0) return next
  }
  return -1
}

function line(x:number,y:number,dx:number,dy:number,sign:number){
  const pt=(a:number,b=0)=>[x+a*dx-b*dy*sign,y+a*dy+b*dx*sign].join(' ')
  if(!sign)return 'L'+pt(100)
  return 'L'+pt(32)+' C'+pt(56)+' '+pt(26,20)+' '+pt(50,20)+' C'+pt(74,20)+' '+pt(44)+' '+pt(68)+' L'+pt(100)
}
export function outline(n:number){
  const x=n%3*100,y=Math.floor(n/3)*100,z=n%2?1:-1
  return 'M'+x+' '+y+line(x,y,1,0,y?z:0)+line(x+100,y,0,1,x===200?0:-z)+line(x+100,y+100,-1,0,y===200?0:z)+line(x,y+100,0,-1,x?-z:0)+'Z'
}
