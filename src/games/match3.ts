import type { AgeId, StarScore } from '../types'

export const fruits = ['berry', 'apple', 'grapes', 'lemon', 'blueberry', 'orange'] as const
type Fruit = typeof fruits[number]
type Bonus = 'across' | 'down' | 'bomb' | 'rainbow'
export type Piece = Fruit | Bonus
export type Target = Fruit | 'any' | 'ice' | 'rockets' | 'bomb' | 'rainbow'
export type Counts = Partial<Record<Target, number>>
export type Board = Piece[]
type Random = () => number
export type Action = [number, number]
export type Setup = {
  size: number
  palette: readonly Fruit[]
  goals: Counts
  par: number
  delay: number
}

export const names: Record<Piece | Target, string> = {
  berry: 'Клубника', apple: 'Яблоко', grapes: 'Виноград', lemon: 'Лимон', blueberry: 'Черника', orange: 'Апельсин',
  across: 'Ракета по горизонтали', down: 'Ракета по вертикали', bomb: 'Взорви бомбочку',
  rainbow: 'Создай звезду', rockets: 'Создай ракеты', ice: 'Разбей лёд', any: 'Любые фрукты',
}

export const gardens = ['Фруктовый сад', 'Солнечная поляна', 'Радужный сад', 'Зимний сад', 'Волшебный сад']

// Numbers refer to fruit slots in the age-specific palette.
type Recipe = [number, Counts, ...[number, number][]]
const levels: Recipe[] = [
  [4, { any: 18 }], [5, { any: 24 }], [6, { any: 30 }], [7, { any: 36 }], [8, { any: 42 }], [9, { any: 48 }],
  [6, {}, [0, 9]], [7, {}, [1, 12]], [8, {}, [2, 9], [3, 6]],
  [9, {}, [0, 12], [4, 9]], [10, {}, [1, 12], [2, 12]], [11, {}, [0, 9], [1, 9], [3, 9]],
  [6, { rockets: 1, any: 27 }], [7, { bomb: 1, any: 30 }], [8, { rainbow: 1, any: 36 }],
  [10, { rockets: 2 }, [3, 12]], [11, { bomb: 1 }, [0, 12], [2, 9]], [12, { rainbow: 1 }, [1, 15]],
  [7, { ice: 4, any: 30 }], [8, { ice: 6, any: 36 }], [9, { ice: 8, any: 42 }], [10, { ice: 8 }, [2, 9]],
  [11, { ice: 10 }, [1, 12]], [12, { ice: 12, any: 48 }],
  [11, { rockets: 2, ice: 6 }], [12, { bomb: 1, ice: 8 }], [13, { rainbow: 1, ice: 8 }],
  [14, { rockets: 2, ice: 10 }, [0, 15]], [15, { bomb: 1, ice: 12 }, [3, 15]],
  [16, { rainbow: 1, ice: 14, any: 75 }],
]
export const levelCount = levels.length

export function setupFor(age: AgeId, level: number): Setup {
  const tier = age === 'y10' ? 3 : age === 'y79' ? 2 : age === 'y6' ? 1 : 0
  const count = [4, 5, level > 12 ? 6 : 5, 6][tier]
  const palette = Array.from({ length: count }, (_, i) => fruits[(i + Math.floor((level - 1) / 6)) % 6])
  const [base, objectives, ...specific] = levels[level - 1]
  const goals = { ...objectives }
  for (const [index, amount] of specific) goals[palette[index % count]] = amount
  return { size: tier + 5, palette, goals, par: base + tier, delay: [4000, 6000, 8000, 0][tier] }
}

export function starsForMoves(moves: number, par: number): StarScore {
  return moves <= par ? 3 : moves <= Math.ceil(par * 1.6) ? 2 : 1
}

export function isFruit(p: Piece): p is Fruit {
  return fruits.some(f => f === p)
}

export function adjacent(a: number, b: number, size: number) {
  return Math.abs(a % size - b % size) + Math.abs(Math.floor(a / size) - Math.floor(b / size)) === 1
}

export function swap(board: Board, [a, b]: Action) {
  const next = board.slice()
  next[a] = board[b]
  next[b] = board[a]
  return next
}

type Run = { cells: number[]; step: number }

function runs(board: Board): Run[] {
  const n = Math.sqrt(board.length)
  const lines: Run[] = []
  for (const step of [1, n]) {
    for (let i = 0; i < n; i++) {
      let cells: number[] = []
      for (let j = 0; j <= n; j++) {
        const k = (step === 1 ? i * n : i) + j * step
        if (j === n || board[k] !== board[cells[0]]) {
          if (cells.length >= 3 && isFruit(board[cells[0]])) lines.push({ cells, step })
          cells = []
        }
        cells.push(k)
      }
    }
  }
  return lines
}

export function matches(board: Board, preferred: number[] = []) {
  const hit = new Set<number>()
  const spawn = new Map<number, Bonus>()
  const pending = runs(board)
  // Merge intersecting runs so a T or L yields one bonus and counts its joint once.
  while (pending.length) {
    const first = pending.pop()!
    const cells = new Set(first.cells)
    let longest = first
    let joint: number | undefined
    for (;;) {
      const index = pending.findIndex(line => line.cells.some(i => cells.has(i)))
      if (index < 0) break
      const [line] = pending.splice(index, 1)
      joint = line.cells.find(i => cells.has(i))
      line.cells.forEach(i => cells.add(i))
      if (line.cells.length > longest.cells.length) longest = line
    }
    cells.forEach(i => hit.add(i))
    const at = preferred.find(i => cells.has(i)) ?? joint ?? first.cells[1]
    if (longest.cells.length >= 5) spawn.set(at, 'rainbow')
    else if (joint !== undefined) spawn.set(joint, 'bomb')
    else if (longest.cells.length === 4) spawn.set(at, longest.step === 1 ? 'across' : 'down')
  }
  return { hit, spawn }
}

export function canPlay(board: Board, [a, b]: Action) {
  const p = board[a]
  if (!p || !board[b]) return false
  if (p === 'rainbow') return isFruit(board[b])
  if (!isFruit(p)) return a === b
  return adjacent(a, b, Math.sqrt(board.length)) && isFruit(board[b]) && p !== board[b] &&
    runs(swap(board, [a, b])).length > 0
}

export function hint(board: Board, goals: Counts = {}, ice: number[] = []): Action | null {
  const n = Math.sqrt(board.length)
  let best: Action | null = null
  let score = -1
  const consider = (action: Action, value: number) => {
    if (value > score) {
      best = action
      score = value
    }
  }
  board.forEach((piece, i) => {
    if (piece === 'rainbow') {
      const fruit = board.findIndex(p => isFruit(p) && goals[p])
      const target = fruit >= 0 ? fruit : board.findIndex(isFruit)
      if (target >= 0) consider([i, target], 18)
    } else if (!isFruit(piece)) {
      consider([i, i], piece === 'bomb' && goals.bomb ? 50 : 11)
    } else {
      for (const j of [i + 1, i + n]) {
        if (!canPlay(board, [i, j])) continue
        const moved = swap(board, [i, j])
        const { spawn, hit } = matches(moved)
        let value = hit.size
        for (const k of hit) {
          const item = moved[k]
          if (isFruit(item) && goals[item]) value += 2
          if (ice.some(pos => pos === k || adjacent(pos, k, n))) value += 6
        }
        for (const bonus of spawn.values()) {
          value += goals[bonus === 'across' || bonus === 'down' ? 'rockets' : bonus] ? 40 : 4
        }
        consider([i, j], value)
      }
    }
  })
  return best
}

export function iceFor({ goals, size }: Setup, rng: Random = Math.random) {
  const bag = Array.from({ length: size * size }, (_, i) => i).filter(i => size <= 6 || (i >= size && i < size * (size - 1) && i % size > 0 && i % size < size - 1))
  return Array.from({ length: goals.ice ?? 0 }, () => bag.splice(Math.floor(rng() * bag.length), 1)[0])
}

// Teach the required combination with one available swap. Keep the rest random.
export function createBoard({ size: n, palette, goals }: Setup, rng: Random = Math.random): Board {
  const board: Board = []
  const pick = (pool: readonly Fruit[]) => pool[Math.floor(rng() * pool.length)]
  function fill() {
    for (let i = 0; i < n * n; i++) {
      if (board[i]) continue
      board[i] = pick(palette.filter(f =>
        !(i % n >= 2 && board[i - 1] === f && board[i - 2] === f) &&
        !(board[i - n] === f && board[i - 2 * n] === f)))
    }
  }
  if (!goals.rockets && !goals.rainbow && !goals.bomb) {
    fill()
    if (hint(board)) return board
    board.length = 0
  }
  const a = pick(palette)
  const b = pick(palette.filter(f => f !== a))
  const length = goals.rainbow ? 5 : goals.rockets ? 4 : 3
  const gap = Math.floor(length / 2)
  const start = goals.bomb ? n : 0
  for (let i = 0; i < length; i++) board[start + i] = i === gap ? b : a
  if (length < n) board[start + length] = b
  if (goals.bomb) {
    board[gap] = a
    board[2 * n + gap] = a
    board[3 * n + gap] = a
  } else {
    board[gap + n] = a
    if (gap === 2) board[n] = b
  }
  fill()
  const turns = Math.floor(rng() * 4)
  let result = board
  for (let turn = 0; turn < turns; turn++) {
    const prev = result
    result = prev.map((_, i) => prev[(n - 1 - i % n) * n + Math.floor(i / n)])
  }
  return result
}

export type Wave = {
  before: Board
  after: Board
  hit: Set<number>
  spawn: Map<number, Bonus>
  activated: number[]
  fall: number[]
  ice: number[]
  remaining: Counts
}

export function complete(goals: Counts) {
  return Object.values(goals).every(v => !v)
}

function blast(board: Board, origin: number, color: Piece) {
  const n = Math.sqrt(board.length)
  const hit = new Set([origin])
  const activated: number[] = []
  // Set iteration also visits newly hit bonuses, but never visits a cell twice.
  for (const i of hit) {
    const p = board[i]
    if (isFruit(p)) continue
    activated.push(i)
    board.forEach((other, j) => {
      const x = Math.abs(i % n - j % n)
      const y = Math.abs(Math.floor(i / n) - Math.floor(j / n))
      if ((p === 'across' && y === 0) || (p === 'down' && x === 0) ||
          (p === 'bomb' && Math.max(x, y) <= 1) || (p === 'rainbow' && other === color)) hit.add(j)
    })
  }
  return { hit, activated, spawn: new Map<number, Bonus>() }
}

function refill(board: Board, hit: Set<number>, spawn: Map<number, Bonus>, setup: Setup, rng: Random) {
  const { size: n, palette } = setup
  const after = board.slice()
  const fall = Array<number>(board.length).fill(0)
  for (let c = 0; c < n; c++) {
    let write = board.length - n + c
    for (let i = write; i >= 0; i -= n) {
      if (hit.has(i) && !spawn.has(i)) continue
      after[write] = spawn.get(i) ?? board[i]
      fall[write] = (write - i) / n
      write -= n
    }
    const distance = Math.floor(write / n) + 1
    for (; write >= 0; write -= n) {
      after[write] = palette[Math.floor(rng() * palette.length)]
      fall[write] = distance
    }
  }
  return { after, fall }
}

// Prefer a permutation of the current fruit. For a teaching pattern, keep earned
// bonuses away from the cells that participate in the example move.
export function rearrange(board: Board, setup: Setup, teaching: boolean, rng: Random = Math.random) {
  if (!teaching) {
    const mixed = board.slice()
    for (let trial = 0; trial < 24; trial++) {
      for (let i = mixed.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1))
        const tmp = mixed[i]
        mixed[i] = mixed[j]
        mixed[j] = tmp
      }
      if (!runs(mixed).length && hint(mixed)) return mixed
    }
  }
  const next = createBoard(setup, rng)
  const action = hint(next, setup.goals)!
  const reserved = matches(swap(next, action)).hit
  action.forEach(i => reserved.add(i))
  const space = next.map((_, i) => i).filter(i => !reserved.has(i))
  for (const piece of board) {
    if (isFruit(piece)) continue
    if (!space.length) return board
    next[space.pop()!] = piece
  }
  return next
}

export function resolve(board: Board, action: Action, setup: Setup, goals: Counts, ice: number[], rng: Random = Math.random) {
  if (!canPlay(board, action)) return null
  const [a, b] = action
  const special = !isFruit(board[a])
  let current = special ? board : swap(board, action)
  const waves: Wave[] = []
  let remaining = goals
  for (let step = 0; step < 20; step++) {
    const { hit, spawn, activated } = special && step === 0
      ? blast(board, a, board[a] === 'rainbow' ? board[b] : board.find(isFruit) ?? setup.palette[0])
      : { ...matches(current, step ? [] : [b, a]), activated: [] as number[] }
    if (!hit.size) break
    remaining = { ...remaining }
    const collect = (key: Target) => {
      const value = remaining[key]
      if (value) remaining[key] = value - 1
    }
    for (const k of hit) {
      const piece = current[k]
      if (isFruit(piece)) {
        collect('any')
        collect(piece)
      } else if (piece === 'bomb') collect('bomb')
    }
    for (const bonus of spawn.values()) {
      if (bonus === 'rainbow') collect('rainbow')
      if (bonus === 'across' || bonus === 'down') collect('rockets')
    }
    ice = ice.filter(k => {
      if (![...hit].some(i => i === k || adjacent(k, i, setup.size))) return true
      collect('ice')
      return false
    })
    const { after, fall } = refill(current, hit, spawn, setup, rng)
    waves.push({ before: current, after, fall, hit, spawn, activated, ice, remaining })
    current = after
  }
  const shuffled = runs(current).length > 0 || !hint(current, remaining, ice)
  return { waves, remaining, ice, shuffled, board: shuffled ? rearrange(current, { ...setup, goals: remaining }, false, rng) : current }
}

export function needsPattern(board: Board, goals: Counts) {
  if (goals.bomb && board.includes('bomb')) return false
  if (!goals.bomb && !goals.rockets && !goals.rainbow) return false
  const action = hint(board, goals)
  if (!action || !isFruit(board[action[0]])) return true
  const bonuses = matches(swap(board, action)).spawn
  return ![...bonuses.values()].some(p => goals[p === 'down' || p === 'across' ? 'rockets' : p])
}
