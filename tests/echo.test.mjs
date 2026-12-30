import assert from 'node:assert/strict'
import test from 'node:test'
import { statSync } from 'node:fs'
import { fields, pads, settings, sequence, cleanEcho, progress, starsForMistakes } from '../src/games/echo.ts'

test('all echo fields have five controls, covers and animal samples', () => {
  assert.equal(fields.length, 4)
  assert.equal(pads.length, 5)
  for (const i of fields.keys()) {
    assert.ok(statSync('public/images/echo/theme' + i + '.jpg').size)
    for (const j of pads.keys()) assert.ok(statSync('public/images/echo/' + i + '-' + j + '.png').size)
  }
  for (const pad of pads) assert.ok(statSync('public/sounds/' + pad.clip + '.wav').size)
})

test('three age profiles and fresh sequences across ten levels', () => {
  for (const [age, min, max, length, hints] of [['y5',3,4,5,3],['y6',4,4,7,2],['y79',4,5,10,1]]) {
    assert.equal(settings(age, 1, 'copy').count, min)
    assert.equal(settings(age, 10, 'copy').count, max)
    assert.equal(settings(age, 10, 'copy').length, length)
    for (let level = 1; level <= 10; level++) {
      const current = settings(age, level, 'copy')
      assert.equal(current.hints, hints)
      const prev = sequence(current.count, current.length)
      const values = sequence(current.count, current.length, prev)
      assert.notDeepEqual(prev, values)
      assert.equal(values.length, current.length)
      assert.ok(values.every(n => n >= 0 && n < current.count))
    }
  }
})

test('scores, badges, record and tutorial persist independently', () => {
  let data = progress(cleanEcho(), { kind: 'taught' })
  const win = { kind: 'solved', field: 0, age: 'y79', mode: 'copy', level: 1, stars: 3, length: 5 }
  for (const field of fields.keys()) for (let level = 1; level <= 10; level++) {
    data = progress(data, { ...win, field, level })
  }
  data = progress(data, { ...win, stars: 1 })
  data = progress(data, { ...win, mode: 'listen', age: 'y5', stars: 2 })
  data = progress(data, { ...win, mode: 'reverse' })
  data = progress(data, { kind: 'recorded' })
  for (const length of [6,2]) data = progress(data, { ...win, mode:'record', stars:undefined, length })
  assert.equal(data.scores['y79:0:copy'][0], 3)
  assert.equal(data.scores['y5:0:listen'][0], 2)
  assert.equal(data.records['y79:0'], 6)
  assert.equal(data.medals.length, 8)
  assert.deepEqual(cleanEcho(JSON.parse(JSON.stringify(data))), data)
  assert.deepEqual([0,1,3,4].map(starsForMistakes), [3,2,2,1])
  assert.deepEqual(cleanEcho({ scores: {'y5:0:copy':[2,5,3]} }).scores['y5:0:copy'], [2])
})
