import test from 'node:test'
import assert from 'node:assert/strict'
import { best, challenges, choose, cleanXO, completeXO, empty, free, lessons, other, place, result, threats, value, winning } from '../src/games/xo.ts'

test('all 30 tasks are distinct legal positions with a unique best answer',()=>{
  assert.equal(new Set(challenges.map(t=>t.board)).size,30)
  for(const {board,answer,kind} of challenges) {
    assert.equal(board.length,9)
    assert.equal(board.split('x').length,board.split('o').length)
    assert.equal(result(board),null)
    assert.deepEqual(best(board,'x'),[answer])
    const after=place(board,answer,'x')
    if(kind===0) assert.equal(result(after),'x')
    if(kind===1) assert.deepEqual(threats(board,'o'),[answer])
    if(kind===2) assert.ok(value(board,'x')>0)
    if(kind===3) assert.equal(threats(after,'x').length,2)
    if(kind===4) assert.ok(value(board,'x')===0)
  }
  assert.equal(lessons.length,8)
  for(const {board,answer} of lessons.slice(0,7)) assert.equal(board[answer],'.')
  assert.deepEqual(winning('xoxoxoxox'),[[0,4,8],[2,4,6]])
})

test('master never loses, beginner can lose and middle level wins or defends',()=>{
  const seen=new Set()
  const outcomes=new Set()
  function visit(b,m) {
    if(seen.has(b)) return
    seen.add(b)
    if(result(b)) return outcomes.add(result(b))
    const moves=m==='x'?free(b):best(b,m)
    if(m==='o') assert.ok(moves.includes(choose(b,2)))
    for(const i of moves) visit(place(b,i,m),other(m))
  }
  visit(empty,'x')
  assert.deepEqual(outcomes,new Set(['o','draw']))
  assert.equal(choose('xx.o.....',0,()=>.99),8)
  assert.equal(choose('xx.o.....',1),2)
  assert.equal(choose('xx.oo.x..',1),5)
})

test('awards, streaks and saved progress survive sanitization',()=>{
  let p=cleanXO({solved:[3,3,44,'2'],medals:[-1],duo:-1})
  assert.deepEqual(p.solved,[3])
  assert.equal(p.duo,0)
  function finish(mode,index,world,sequence='') {
    const history=[empty]
    for(const [i,n] of [...sequence].entries()) history.push(place(history.at(-1),Number(n),i%2?'o':'x'))
    p=completeXO(p,{mode,index,world,history,level:2})
  }
  for(let i=0;i<8;i++) finish(2,i,0)
  for(let i=0;i<30;i++) finish(3,i,0)
  for(let i=0;i<5;i++) finish(1,0,i%4,'03142')
  for(let i=0;i<3;i++) finish(0,0,0,'03142')
  assert.equal(p.streak,3)
  finish(0,0,0,'0487215')
  for(let i=0;i<5;i++) finish(0,0,0,'0315462')
  finish(0,0,0,'012476358')
  assert.equal(p.streak,0)
  assert.deepEqual(cleanXO(p).medals,[0,1,2,3,4,5,6,7,8,9])
})
