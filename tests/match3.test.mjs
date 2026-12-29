import assert from 'node:assert/strict'
import test from 'node:test'
import {
  canPlay, complete, createBoard, hint, iceFor, matches, needsPattern, rearrange, resolve,
  setupFor, starsForMoves, levelCount,
} from '../src/games/match3.ts'

function seeded(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
}

const setting = setupFor('y5', 1)
const plain = () => Array.from({ length: 25 }, (_, i) => setting.palette[(i + Math.floor(i / 5)) % 4])
test('runs award rockets, intersections award one bomb and five in line award a star', () => {
  for (const [cells, bonus] of [
    [[0, 1, 2], undefined], [[0, 1, 2, 3], 'across'], [[0, 5, 10, 15], 'down'],
    [[0, 1, 2, 6, 11], 'bomb'], [[0, 1, 2, 5, 10], 'bomb'], [[0, 1, 2, 3, 4], 'rainbow'],
  ]) {
    const board = plain()
    for (const k of cells) board[k] = 'orange'
    const { hit, spawn } = matches(board)
    assert.deepEqual(hit, new Set(cells))
    assert.deepEqual([...spawn.values()], bonus ? [bonus] : [])
  }
})

test('bombs clip at the edges, chain into rockets once and clear neighbouring ice', () => {
  const board = plain()
  board[0] = 'bomb'
  board[1] = 'across'
  board[4] = 'down'
  const { waves } = resolve(board, [0, 0], setting, { bomb: 1, ice: 2 }, [11, 12], seeded(123))
  assert.deepEqual(waves[0].activated, [0, 1, 4])
  assert.equal(waves[0].hit.size, 11)
  assert.equal(waves[0].remaining.bomb, 0)
  assert.deepEqual(waves[0].ice, [12])
  board[12] = 'bomb'
  assert.equal(resolve(board, [12, 12], setting, {}, [], seeded(3)).waves[0].hit.size, 9)
})

test('star removes only the chosen fruit, invalid exchanges leave the board alone', () => {
  const board = plain()
  board[0] = 'rainbow'
  const copy = board.slice()
  const { waves } = resolve(board, [0, 24], setting, {}, [], seeded(4))
  assert.deepEqual([...waves[0].hit], board.flatMap((v,i) => !i || v === board[24] ? [i] : []))
  assert.equal(resolve(board, [1, 2], setting, {}, [], seeded(5)), null)
  assert.equal(canPlay(board, [4, 5]), false)
  assert.deepEqual(board, copy)
  assert.equal(hint(plain()), null)
})

test('all 30 levels can be finished with the suggested actions in every age group', () => {
  assert.equal(levelCount, 30)
  const rng = seeded(42)
  for (const age of ['y5', 'y6', 'y79', 'y10']) {
    for (let i = 1; i <= levelCount; i++) {
      const config = setupFor(age, i)
      let board = createBoard(config, rng)
      let goals = config.goals
      let ice = iceFor(config, rng)
      let moves = 0
      while (!complete(goals)) {
        assert.ok(++moves <= 100, age + ' level ' + i)
        assert.equal(board.length, config.size ** 2)
        assert.equal(matches(board).hit.size, 0)
        const action = hint(board, goals, ice)
        assert.ok(action)
        const result = resolve(board, action, config, goals, ice, rng)
        assert.ok(result)
        goals = result.remaining
        ice = result.ice
        board = result.board
        if (moves % 6 === 0 && needsPattern(board, goals)) board = rearrange(board, { ...config, goals }, true, rng)
      }
      assert.ok(starsForMoves(moves, config.par) >= 1)
    }
  }
})

test('dead boards are playable after shuffling and teaching keeps an earned bonus', () => {
  const mixed = rearrange(plain(), setting, false, seeded(8))
  assert.equal(matches(mixed).hit.size, 0)
  assert.ok(hint(mixed))
  const board = plain()
  board[1] = 'across'
  const config = setupFor('y5', 15)
  const arranged = rearrange(board, config, true, seeded(1))
  assert.ok(arranged.includes('across'))
  assert.equal(needsPattern(arranged, config.goals), false)
})

test('all initial boards are stable and the required bonus can be made immediately', () => {
  const rng = seeded(832)
  for (const age of ['y5', 'y6', 'y79', 'y10']) {
    for (let level = 1; level <= levelCount; level++) {
      const setup = setupFor(age, level)
      for (const rand of [() => 0, () => .99999, rng, rng, rng]) {
        const board = createBoard(setup, rand)
        assert.equal(matches(board).hit.size, 0)
        assert.ok(hint(board))
        assert.equal(needsPattern(board, setup.goals), false, age + ' level ' + level)
      }
    }
  }
})
