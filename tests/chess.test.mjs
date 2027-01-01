import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chooseMove, ending, findMove, legalMoves, perft, play, risky, startGame, teachingMove} from '../src/games/chess.ts'
import {chessProfile} from '../src/games/chessProfile.ts'

test('chess opening, difficulty levels and teaching move',()=>{
  const game=startGame()
  assert.equal(perft(game,3),8902)
  const legal=legalMoves(game)
  for(const level of ['easy','mid','hard']){
    const choice=chooseMove(game,level,()=>0)
    assert.deepEqual(choice,legal.find(m=>m.from===choice.from && m.to===choice.to))
  }
  assert.equal(risky(game,teachingMove(game)),false)
})

test('chess snapshots survive mate and hints stop at game over',()=>{
  const start=startGame()
  let game=start
  for(const [a,b] of [['f2','f3'],['e7','e5'],['g2','g4'],['d8','h4']]){
    game=play(game,findMove(game,a,b))
  }
  assert.deepEqual(ending(game),{kind:'mate',winner:'b'})
  assert.equal(teachingMove(game),undefined)
  assert.deepEqual(start,startGame())
})

test('chess settings migrate and reject corrupted fields',()=>{
  const profile=chessProfile({world:7,prefs:{voice:false,moves:'no'},lessons:[3,3,7,-1,12]})
  assert.deepEqual(profile,{...chessProfile(),lessons:[3,7],prefs:{...chessProfile().prefs,voice:false}})
})
