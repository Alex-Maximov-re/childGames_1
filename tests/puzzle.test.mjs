import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { shuffle } from '../src/random.ts'
import { adjacent, cells, collections, correct, modes, scenes, scramble, slideHint, swap } from '../src/games/puzzle.ts'

test('each picture has unique original and reward artwork',()=>{
  assert.equal(collections.length,5)
  assert.equal(new Set(scenes).size,30)
  const hashes = new Set()
  scenes.forEach((_,i)=>{
    for (const suffix of ['','-win']) {
      const file = readFileSync('public/images/puzzle/'+i+suffix+'.jpg')
      assert.equal(file.readUInt16BE(0),0xffd8)
      hashes.add(createHash('sha256').update(file).digest('hex'))
    }
  })
  assert.equal(hashes.size,60)
})

test('age-specific boards are incomplete and solvable, including the hardest sliding position',()=>{
  function solve(board) {
    for (let step=0;step<31 && correct(3,board)<9;step++) {
      const gap = board.indexOf(8)
      const before = board.slice()
      const next = slideHint(board)
      assert.deepEqual(board,before)
      assert.ok(adjacent[gap].includes(next))
      board = swap(board,next,gap)
    }
    assert.deepEqual(board,cells)
  }
  solve([7,5,6,1,4,3,2,8,0])
  for (const hard of [false,true]) {
    for (let run=0;run<30;run++) {
      modes.forEach((_,m)=>{
        const board = scramble(m,hard,shuffle)
        assert.ok(correct(m,board)<9)
        if (m===0) assert.equal(board.filter(v=>v===-1).length,hard?6:3)
        if (m===1) assert.deepEqual(board.slice().sort(),cells)
        if (m===2) assert.ok(board.every(v=>v>=0&&v<=3))
        if (m===3) solve(board)
      })
    }
  }
})
