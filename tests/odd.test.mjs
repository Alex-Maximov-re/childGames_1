import test from 'node:test'
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { shuffle } from '../src/random.ts'
import { labels, makeOddRounds, mixed } from '../src/games/odd.ts'

test('all 73 cards appear in thematic games and have local artwork', () => {
  const seen = new Set()
  for (let mode = 0; mode < mixed; mode++) {
    for (const { cards, answer } of makeOddRounds('y6', mode, shuffle)) {
      cards.forEach((card, i) => {
        if (mode >= 6 || i !== answer) seen.add(card)
      })
    }
  }
  assert.equal(labels.length, 73)
  assert.equal(seen.size, 73)
  for (const id of seen) assert.ok(statSync('public/images/odd/' + Math.floor(id / 5) + '.jpg').size)
})

test('one distinct answer, balanced positions and all three attributes in mixed games', () => {
  for (const age of ['y6', 'y79']) for (let mode = 0; mode <= mixed; mode++) {
    const rounds = makeOddRounds(age, mode, shuffle)
    assert.equal(rounds.length, age === 'y6' ? 6 : 8)
    assert.equal(new Set(rounds.map(r => r.answer)).size, 4)
    if (mode === mixed) for (const id of [6,7,8]) assert.ok(rounds.some(r => r.topic === id))
    for (const { cards, answer, topic, why } of rounds) {
      assert.ok(why && !why.includes('undefined'))
      assert.equal(cards.length, 4)
      const group = cards.filter((_, i) => i !== answer)
      assert.ok(!group.includes(cards[answer]))
      assert.equal(new Set(group).size, topic < 6 ? 3 : 1)
      if (topic < 6) {
        assert.ok(group.every(id => Math.floor(id / 10) === topic))
        assert.notEqual(Math.floor(cards[answer] / 10), topic)
      } else assert.ok(cards.every(id => Math.floor(id / 5) === topic + 6))
    }
  }
})
