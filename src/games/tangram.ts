export type Pt = { x: number; y: number }

export type TanId = 'big1' | 'big2' | 'medium' | 'small1' | 'small2' | 'square' | 'para'

export type Pose = { x: number; y: number; rot: number; flip: boolean }

export const TAN_IDS: TanId[] = ['big1', 'big2', 'medium', 'small1', 'small2', 'square', 'para']

export const TAN_COLOR: Record<TanId, string> = {
  big1: '#fc5353',
  big2: '#ff9127',
  medium: '#ffcf22',
  small1: '#38bf7b',
  small2: '#35bffa',
  square: '#4174ec',
  para: '#a65be9',
}

export const TAN_NAME: Record<TanId, string> = {
  big1: 'большой треугольник',
  big2: 'второй большой треугольник',
  medium: 'средний треугольник',
  small1: 'маленький треугольник',
  small2: 'второй маленький треугольник',
  square: 'квадрат',
  para: 'параллелограмм',
}

const S = Math.SQRT2

const LOCAL: Record<TanId, Pt[]> = {
  big1: [
    { x: 0, y: 0 },
    { x: 2, y: 0 },
    { x: 0, y: 2 },
  ],
  big2: [
    { x: 0, y: 0 },
    { x: 2, y: 0 },
    { x: 0, y: 2 },
  ],
  medium: [
    { x: 0, y: 0 },
    { x: S, y: 0 },
    { x: 0, y: S },
  ],
  small1: [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
  ],
  small2: [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
  ],
  square: [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
  ],
  para: [
    { x: 0, y: 0 },
    { x: S, y: 0 },
    { x: S + S / 2, y: S / 2 },
    { x: S / 2, y: S / 2 },
  ],
}

export type Figure = {
  id: string
  name: string
  polys: Record<TanId, Pt[]>
  poses: Record<TanId, Pose>
}

/** A piece sticks when its middle is about this close to the right spot. */
export const SNAP = 0.26

export function centroid(poly: readonly Pt[]): Pt {
  let x = 0
  let y = 0
  for (const p of poly) {
    x += p.x
    y += p.y
  }
  return { x: x / poly.length, y: y / poly.length }
}

export function place(id: TanId, pose: Pose): Pt[] {
  const local = LOCAL[id]
  const center = centroid(local)
  const rad = (pose.rot * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  return local.map((point) => {
    let x = point.x - center.x
    let y = point.y - center.y
    if (pose.flip) x = -x
    return {
      x: x * cos - y * sin + pose.x,
      y: x * sin + y * cos + pose.y,
    }
  })
}

export function polygonsMatch(a: readonly Pt[], b: readonly Pt[], eps = 0.08): boolean {
  if (a.length !== b.length) return false
  const near = (p: Pt, poly: readonly Pt[]) => poly.some((q) => Math.hypot(p.x - q.x, p.y - q.y) <= eps)
  return a.every((p) => near(p, b)) && b.every((p) => near(p, a))
}

export function derivePose(id: TanId, world: readonly Pt[]): Pose | null {
  const target = centroid(world)
  for (const flip of [false, true]) {
    for (let step = 0; step < 8; step += 1) {
      const rot = step * 45
      const posed = place(id, { x: target.x, y: target.y, rot, flip })
      if (polygonsMatch(posed, world)) return { x: target.x, y: target.y, rot, flip }
    }
  }
  return null
}

export function pointInPoly(p: Pt, poly: readonly Pt[]): boolean {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
    const a = poly[i]
    const b = poly[j]
    const cross = a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x
    if (cross) inside = !inside
  }
  return inside
}

export function nearEdge(p: Pt, poly: readonly Pt[], eps: number): boolean {
  for (let i = 0; i < poly.length; i += 1) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    const dx = b.x - a.x
    const dy = b.y - a.y
    const len = dx * dx + dy * dy
    const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len))
    if (Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy)) < eps) return true
  }
  return false
}

// Each row gives the centre, clockwise angle and optional reflection, in TAN_IDS order.
type Placement = [number, number, number, boolean?]

function figure(id: string, name: string, layout: [Placement, Placement, Placement, Placement, Placement, Placement, Placement]): Figure {
  const poses = {} as Figure['poses']
  const polys = {} as Figure['polys']
  TAN_IDS.forEach((piece, index) => {
    const [x, y, rot, flip = false] = layout[index]
    poses[piece] = { x, y, rot, flip }
    polys[piece] = place(piece, poses[piece])
  })
  return { id, name, poses, polys }
}

export const FIGURES: Figure[] = [
  figure('house', 'Домик', [
    [1.333333333, -0.666666667, 180],
    [2.666666667, -0.666666667, 270],
    [1.333333333, 1, 135],
    [1.666666667, 0.333333333, 90],
    [2.666666667, 1.666666667, 180],
    [2.5, 0.5, 0],
    [2, 1.5, 135],
  ]),
  figure('cat', 'Котёнок', [
    [0.471404521, 2.121320344, 135],
    [1.414213562, 3.064129385, 45],
    [-0.471404521, 3.064129385, 180],
    [-0.011785113, -0.247487373, 135],
    [0.931023929, -0.247487373, 315],
    [0.459619408, 0.459619408, 45],
    [2.474873734, 2.474873734, 90, true],
  ]),
  figure('rocket', 'Ракета', [
    [0.666666667, 1.333333333, 270],
    [1.333333333, 0.666666667, 90],
    [1, -0.333333333, 45],
    [-0.23570226, 1.292893219, 315],
    [2.23570226, 1.292893219, 135],
    [1, 2.5, 0],
    [1, 4.060660172, 90, true],
  ]),
  figure('square', 'Квадрат', [
    [0.471404521, 1.414213562, 135],
    [1.414213562, 2.357022604, 45],
    [2.357022604, 0.471404521, 90],
    [1.414213562, 0.942809042, 225],
    [2.592724864, 2.121320344, 315],
    [2.121320344, 1.414213562, 45],
    [1.060660172, 0.353553391, 0],
  ]),
  figure('triangle', 'Треугольник', [
    [-1.414213562, -0.471404521, 45],
    [1.414213562, -0.471404521, 45],
    [-0.471404521, -1.885618083, 180],
    [0.23570226, -2.121320344, 135],
    [0, -0.471404521, 225],
    [0.707106781, -1.414213562, 45],
    [-0.353553391, -1.060660172, 0],
  ]),
  figure('rectangle', 'Прямоугольник', [
    [0.666666667, 0.666666667, 0],
    [1.333333333, 1.333333333, 180],
    [2.333333333, 1, 135],
    [2.666666667, 0.333333333, 90],
    [3.666666667, 1.666666667, 180],
    [3.5, 0.5, 0],
    [3, 1.5, 135],
  ]),
  figure('tree', 'Ёлочка', [
    [0, -0.471404521, 45],
    [0, -1.885618083, 45],
    [0, -3.161760458, 45],
    [-0.666666667, 1.666666667, 270],
    [0.666666667, 1.333333333, 90],
    [0, 0.5, 0],
    [0, 1.5, 45, true],
  ]),
  figure('arrow', 'Стрелка', [
    [0.666666667, -0.666666667, 270],
    [0.666666667, 0.666666667, 0],
    [-3, 0.166666667, 45],
    [-3.666666667, -0.166666667, 0],
    [-1.333333333, -0.166666667, 90],
    [-0.5, 0, 0],
    [-2, 0, 45, true],
  ]),
  figure('mushroom', 'Грибок', [
    [-0.666666667, -0.666666667, 180],
    [0.666666667, -0.666666667, 270],
    [-0.5, 0.666666667, 45],
    [-1.166666667, 0.333333333, 0],
    [1.166666667, 0.333333333, 90],
    [0, 1.5, 0],
    [0.5, 0.5, 45, true],
  ]),
  figure('envelope', 'Конверт', [
    [0.666666667, 1.333333333, 270],
    [3.333333333, 1.333333333, 180],
    [2, 1.333333333, 225],
    [0.666666667, 0.333333333, 90],
    [2.333333333, 0.333333333, 0],
    [1.5, 0.5, 0],
    [3, 0.5, 135],
  ]),
  figure('vase', 'Ваза', [
    [0.666666667, 0.666666667, 0],
    [1.333333333, 1.333333333, 180],
    [1, -1.666666667, 225],
    [0.333333333, 2.666666667, 270],
    [1.666666667, 2.333333333, 90],
    [1, -0.5, 0],
    [1, 2.5, 45, true],
  ]),
  figure('candle', 'Свечка', [
    [0.666666667, 0.666666667, 0],
    [1.333333333, 1.333333333, 180],
    [1, -0.333333333, 45],
    [0.333333333, 2.666666667, 270],
    [1.666666667, 2.333333333, 90],
    [1, -1.707106781, 45],
    [1, 2.5, 45, true],
  ]),
  figure('rabbit', 'Зайчик', [
    [0.471404521, 2.121320344, 135],
    [1.414213562, 3.064129385, 45],
    [-0.471404521, 1.649915823, 180],
    [-1.308147545, -0.341768278, 45],
    [2.533799299, 2.298097039, 135],
    [-0.601040764, 0.601040764, 45],
    [-0.247487373, -1.166726189, 90],
  ]),
  figure('dog', 'Собачка', [
    [0, -0.471404521, 45],
    [0, 0.471404521, 225],
    [-1.885618083, -0.942809042, 90],
    [-1.178511302, 0.707106781, 135],
    [1.178511302, 0.707106781, 315],
    [-0.707106781, -1.414213562, 45],
    [1.767766953, -1.060660172, 90],
  ]),
  figure('fish', 'Рыбка', [
    [0, -0.471404521, 45],
    [0, 0.471404521, 225],
    [3.495093791, 0, 315],
    [0.707106781, -1.178511302, 225],
    [0.707106781, 1.178511302, 45],
    [2.121320344, 0, 45],
    [-1.060660172, -1.060660172, 0, true],
  ]),
  figure('duck', 'Уточка', [
    [0, 0.471404521, 225],
    [0.707106781, -0.471404521, 45],
    [2.121320344, -0.666666667, 225],
    [-2.121320344, -1.178511302, 225],
    [-0.471404521, -0.707106781, 135],
    [-1.414213562, -0.707106781, 45],
    [1.060660172, 1.060660172, 0, true],
  ]),
  figure('swan', 'Лебедь', [
    [0, 0.471404521, 225],
    [0.707106781, -0.471404521, 45],
    [2.121320344, -0.666666667, 225],
    [-2.121320344, -3.299831646, 225],
    [-1.649915823, -1.414213562, 315],
    [-1.414213562, -2.828427125, 45],
    [-1.060660172, -1.060660172, 90, true],
  ]),
  figure('bird', 'Птичка', [
    [0, 0.471404521, 225],
    [1.414213562, -0.471404521, 45],
    [-0.471404521, -0.471404521, 180],
    [-2.121320344, -1.178511302, 225],
    [0, 1.885618083, 45],
    [-1.414213562, -0.707106781, 45],
    [1.767766953, 0.353553391, 0, true],
  ]),
  figure('fox', 'Лисичка', [
    [0.666666667, 1.333333333, 270],
    [3.333333333, 1.333333333, 180],
    [0.45, -0.216666667, 225],
    [-0.216666667, -0.883333333, 270],
    [1.116666667, -0.883333333, 180],
    [2, 1.292893219, 45],
    [3.5, 0, 135, true],
  ]),
  figure('turtle', 'Черепаха', [
    [-0.666666667, -0.666666667, 180],
    [0.666666667, -0.666666667, 270],
    [0, 0.333333333, 225],
    [-1.333333333, 0.333333333, 90],
    [1.333333333, 0.666666667, 270],
    [-2.707106781, 0, 45],
    [2, 0.5, 45, true],
  ]),
  figure('horse', 'Лошадка', [
    [0, -0.471404521, 45],
    [0, 0.471404521, 225],
    [-1.885618083, -0.942809042, 90],
    [-1.178511302, 0.707106781, 135],
    [1.178511302, 0.707106781, 315],
    [-2.828427125, -2.121320344, 45],
    [1.767766953, 1.060660172, 90, true],
  ]),
  figure('ship', 'Кораблик', [
    [-0.666666667, -0.666666667, 180],
    [0.816666667, -0.666666667, 270],
    [-0.5, 0.666666667, 45],
    [-1.166666667, 0.333333333, 0],
    [1.166666667, 0.333333333, 90],
    [0.65, -2.5, 0],
    [0.5, 0.5, 45, true],
  ]),
  figure('plane', 'Самолёт', [
    [-0.666666667, -0.666666667, 180],
    [-0.666666667, 1.666666667, 90],
    [1.333333333, 0.5, 135],
    [-2.333333333, -0.333333333, 180],
    [-2.333333333, 1.333333333, 90],
    [0.5, 0.5, 0],
    [-1, 0.5, 45, true],
  ]),
  figure('car', 'Машинка', [
    [0.666666667, 2.666666667, 0],
    [1.333333333, 3.333333333, 180],
    [4, 3.666666667, 45],
    [0.8, 4.23570226, 225],
    [3.75, 4.23570226, 225],
    [2.5, 3.5, 0],
    [3, 2.5, 45, true],
  ]),
  figure('heli', 'Вертолёт', [
    [0.666666667, 0.666666667, 0],
    [1.333333333, 1.333333333, 180],
    [2.333333333, 1, 135],
    [0.166666667, -0.666666667, 90],
    [1.833333333, -0.666666667, 0],
    [1, -0.5, 0],
    [-1, 0.5, 45, true],
  ]),
  figure('astro', 'Космонавт', [
    [0.666666667, 0.666666667, 0],
    [1.333333333, 1.333333333, 180],
    [0.278595479, 2.471404521, 90],
    [-0.333333333, 0.333333333, 90],
    [2.333333333, -0.033333333, 270],
    [1, -0.5, 0],
    [1.75, 3, 45],
  ]),
  figure('run', 'Бегущий человек', [
    [0.471404521, 0, 135],
    [-0.471404521, 1.414213562, 315],
    [0.471404521, 1.885618083, 0],
    [2.121320344, 0.23570226, 225],
    [-0.707106781, -0.942809042, 45],
    [0, -2.121320344, 45],
    [-1.767766953, 2.474873734, 90],
  ]),
  figure('dance', 'Танцующий человек', [
    [0, 0.471404521, 225],
    [0, 2.357022604, 45],
    [-0.471404521, 3.299831646, 90],
    [-1.649915823, -0.707106781, 315],
    [1.649915823, -0.707106781, 135],
    [0, -0.707106781, 45],
    [0.353553391, 3.889087297, 90],
  ]),
  figure('robot', 'Робот', [
    [0.666666667, 0.666666667, 0],
    [1.333333333, 1.333333333, 180],
    [0.471404521, 2.471404521, 0],
    [-0.333333333, 0.333333333, 90],
    [2.333333333, 0.333333333, 0],
    [1, -0.5, 0],
    [1.5, 3, 135, true],
  ]),
  figure('dino', 'Динозавр', [
    [0, -0.471404521, 45],
    [0, 0.471404521, 225],
    [0.942809042, -0.942809042, 90],
    [-0.707106781, 1.178511302, 45],
    [0.707106781, 1.178511302, 45],
    [1.414213562, -2.121320344, 45],
    [-1.767766953, -0.353553391, 0, true],
  ]),
]

export type Bounds = { minX: number; minY: number; maxX: number; maxY: number }

export function boundsOf(polys: readonly Pt[][]): Bounds {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const poly of polys) {
    for (const point of poly) {
      minX = Math.min(minX, point.x)
      minY = Math.min(minY, point.y)
      maxX = Math.max(maxX, point.x)
      maxY = Math.max(maxY, point.y)
    }
  }
  return { minX, minY, maxX, maxY }
}

export function orientationMatches(id: TanId, rot: number, flip: boolean, target: Pose): boolean {
  const aimed = place(id, { x: target.x, y: target.y, rot, flip })
  const goal = place(id, target)
  return polygonsMatch(aimed, goal)
}

export function canSnap(id: TanId, pose: Pose, target: Pose): boolean {
  const dx = pose.x - target.x
  const dy = pose.y - target.y
  if (dx * dx + dy * dy > SNAP * SNAP) return false
  return orientationMatches(id, pose.rot, pose.flip, target)
}

export function auditFigure(figure: Figure): string[] {
  const issues: string[] = []
  for (const id of TAN_IDS) {
    if (!derivePose(id, figure.polys[id])) issues.push(`${figure.id} ${id} is not a tan`)
  }
  const polys = TAN_IDS.map((id) => figure.polys[id])
  const box = boundsOf(polys)
  let overlap = 0
  let covered = 0
  const step = 0.035
  for (let x = box.minX; x <= box.maxX; x += step) {
    for (let y = box.minY; y <= box.maxY; y += step) {
      const point = { x, y }
      if (polys.some((poly) => nearEdge(point, poly, 0.03))) continue
      const hits = polys.filter((poly) => pointInPoly(point, poly)).length
      if (hits > 1) overlap += 1
      if (hits > 0) covered += 1
    }
  }
  if (covered > 0 && overlap / covered > 0.012) issues.push(`${figure.id} overlaps ${overlap}/${covered}`)
  return issues
}

export function sameShape(a: TanId, b: TanId): boolean {
  return a === b || (a.startsWith('big') && b.startsWith('big')) || (a.startsWith('small') && b.startsWith('small'))
}
