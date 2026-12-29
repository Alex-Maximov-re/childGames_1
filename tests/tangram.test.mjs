import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { FIGURES, TAN_IDS, auditFigure, derivePose, place, polygonsMatch, sameShape } from '../src/games/tangram.ts'

// A shared edge or vertex is allowed. A shared area is not.
function separated(a, b) {
  return [a, b].some(poly => poly.some((p, i) => {
    const q = poly[(i + 1) % poly.length]
    const projection = r => r.x * (q.y - p.y) - r.y * (q.x - p.x)
    const left = a.map(projection)
    const right = b.map(projection)
    return Math.max(...left) <= Math.min(...right) + 1e-8 || Math.max(...right) <= Math.min(...left) + 1e-8
  }))
}

test('30 different puzzles with seven pieces and matching artwork', () => {
  assert.equal(FIGURES.length, 30)
  assert.equal(new Set(FIGURES.map(f => f.id)).size, 30)
  for (const f of FIGURES) {
    assert.ok(existsSync(new URL('../public/images/tangram/' + f.id + '.svg', import.meta.url)), f.id)
    assert.deepEqual(auditFigure(f), [])
    for (const [i, id] of TAN_IDS.entries()) {
      for (const other of TAN_IDS.slice(0, i)) {
        assert.ok(separated(f.polys[id], f.polys[other]), [f.id, id, other].join(' '))
      }
      for (const piece of TAN_IDS.filter(piece => sameShape(piece, id))) {
        const pose = derivePose(piece, f.polys[id])
        assert.ok(pose)
        assert.ok(polygonsMatch(place(piece, pose), f.polys[id], 1e-8))
      }
    }
  }
})

test('only equally sized triangles are interchangeable', () => {
  assert.ok(sameShape('big1', 'big2'))
  assert.ok(sameShape('small1', 'small2'))
  assert.equal(TAN_IDS.flatMap(id => TAN_IDS.filter(other => other !== id && sameShape(id, other))).length, 4)
})
