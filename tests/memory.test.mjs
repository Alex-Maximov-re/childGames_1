import assert from 'node:assert/strict'
import test from 'node:test'
import { statSync } from 'node:fs'
import { shuffle } from '../src/random.ts'
import { pictures, themes, mixed, rules, makeDeck, cleanMemory, award, memoryStars } from '../src/games/memory.ts'

test('all 40 illustrations and shared card back are packaged', () => {
  const ids = new Set(pictures.map(item => item.id))
  assert.equal(ids.size, 40)
  for (const id of [...ids, 'back']) assert.ok(statSync('public/images/memory/' + id + '.jpg').size)
  for (const card of pictures.filter(item => item.animal)) {
    assert.ok(statSync('public/sounds/halves/' + card.id + '.wav').size)
  }
})

test('all ages and difficulties have exactly two of each face and balanced mixed decks', () => {
  for (const age of ['y5', 'y6']) for (const n of rules(age).levels) {
    for (const theme of themes.keys()) {
      const deck = makeDeck(theme, n, shuffle)
      assert.equal(deck.length, 2 * n)
      const unique = [...new Set(deck)]
      assert.equal(unique.length, n)
      for (const card of unique) assert.equal(deck.filter(c => c.id === card.id).length, 2)
      const groups = new Set(unique.map(card => Math.floor(pictures.indexOf(card) / 10)))
      if (theme === mixed) assert.equal(groups.size, Math.min(4, n))
      else assert.deepEqual([...groups], [theme])
    }
  }
})

test('badges survive reload, best moves never increase, results are scoped by age and difficulty', () => {
  const match = { age: 'y5', theme: 0, pairs: 6, moves: 6, hints: 0, streak: 3, finished: true }
  let data = award(cleanMemory(), { ...match, streak: 1, finished: false })
  assert.deepEqual(data, { best: {}, badges: [0] })
  for (const theme of [0,1,2,mixed]) data = award(data, { ...match, theme })
  assert.ok(!data.badges.includes(4))
  data = award(data, { ...match, theme: 3 })
  data = award(data, { ...match, moves: 17 })
  data = award(data, { ...match, age: 'y6', moves: 12 })
  assert.equal(data.badges.length, 6)
  assert.equal(data.best['y5:0:6'].moves, 6)
  assert.equal(data.best['y6:0:6'].stars, 2)
  assert.equal(memoryStars(17, 6), 1)
  assert.deepEqual(cleanMemory(JSON.parse(JSON.stringify(data))), data)
  assert.deepEqual(cleanMemory({ best: { 'y5:0:6': {moves: 1} }, badges: [10] }), cleanMemory())
})
