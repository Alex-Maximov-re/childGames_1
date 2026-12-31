import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advance,choose,cleanCheckers,completed,count,ending,finish,initial,levels,moves,replay,same} from '../src/games/checkers.ts'
import {study} from '../src/games/checkersSchool.ts'

const match={n:6,level:1,side:1,duo:false,rotate:true,goal:1,scores:[0,0],paths:[],assisted:false,training:false}
function position(own,enemies,king=false){
  const board=Array(64).fill(0)
  for(const i of own)board[i]=king?2:1
  for(const i of enemies)board[i]=-1
  return {board,turn:1}
}
test('starting boards and all AI levels choose legal moves',()=>{
  for(const n of [6,8]){
    const g=initial(n),legal=moves(g)
    assert.equal(count(g.board,1),n===6?6:12)
    assert.equal(legal.length,n-1)
    for(const level of levels.keys()){const m=choose(g,level);assert.ok(legal.some(x=>same(x.path,m.path)))}
  }
})
test('mandatory capture in either direction, alternative routes and mid-turn promotion',()=>{
  assert.deepEqual(moves(position([19,40],[28])).map(m=>m.path),[[19,37]])
  const fork=moves(position([35],[26,28,14]))
  assert.deepEqual(fork.map(m=>m.path),[[35,17],[35,21,7]])
  const g=position([17],[10,30])
  const m=moves(g)[0]
  assert.deepEqual(m.path,[17,3,39])
  assert.equal(advance(g,m).board[39],2)
  assert.equal(g.board[17],1)
})
test('captured pieces block a flying king until the turn ends',()=>{
  const all=moves(position([35],[26,44],true))
  assert.ok(all.length>=3)
  assert.ok(all.every(m=>m.takes.length===1))
})
test('all lessons and 48 different studies have legal solutions with the specified objective',()=>{
  const seen=new Set()
  for(let i=-10;i<48;i++){
    const {position:g,path}=study(Math.abs(i),i<0)
    const m=moves(g).find(m=>same(m.path,path))
    assert.ok(m,'solution '+i)
    if(i<0)continue
    seen.add(g.board.join())
    const group=Math.floor(i/6),next=advance(g,m),replies=moves(next)
    if(group<4)assert.equal(m.takes.length,group)
    if(group===4)assert.ok(next.board.includes(2))
    if(group===5)assert.ok(m.takes.length&&g.board[path[0]]===2)
    if(group===6)assert.ok(moves({...g,turn:-1})[0].takes.length&&!replies[0].takes.length)
    if(group===7){
      assert.ok(replies.length)
      for(const r of replies){
        const p=advance(next,r)
        assert.ok(moves(p).some(x=>ending([advance(p,x)])===1))
      }
    }
  }
  assert.equal(seen.size,48)
})
test('blockade, repetition, save validation and progress',()=>{
  const g=initial(6)
  assert.equal(ending([position([1],[8])]),-1)
  assert.equal(ending([g,g,g]),0)
  const saved={...match,paths:[[25,18]]}
  assert.equal(replay(saved)[1].turn,-1)
  assert.deepEqual(cleanCheckers({saved}).saved,saved)
  assert.equal(cleanCheckers({saved:{...match,paths:[[24,5]]}}).saved,null)
  let d=cleanCheckers()
  for(let i=0;i<48;i++)d=completed(d,false,i)
  for(let i=0;i<12;i++)d=completed(d,true,i)
  d=finish(d,saved,0)
  assert.ok([9,10,11,0].every(i=>d.badges.includes(i)))
  assert.equal(d.draws,1)
  assert.deepEqual(cleanCheckers(d),d)
})

test('restart in the middle of a triple jump, promotion, medals and a complete game',()=>{
  const paths=[[27,20],[8,15],[20,13],[6,20],[32,27],[3,8],[27,13,3,17],[15,20],[25,15],[1,8],[15,1],[5,10],[17,3]]
  const saved={...match,paths:paths.slice(0,6),partial:[27,13,3]}
  assert.deepEqual(cleanCheckers({saved}).saved,saved)
  assert.equal(cleanCheckers({saved:{...saved,partial:[27,13,0]}}).saved,null)
  const game={...match,paths}
  const history=replay(game)
  assert.equal(history[7].board[17],2)
  assert.equal(ending(history),1)
  assert.equal(cleanCheckers({saved:game}).saved,null)
  let d=cleanCheckers()
  for(let i=0;i<50;i++)d=finish({...d,world:i%4},{...game,level:3},1)
  assert.ok([0,1,2,3,4,6,8,12,13,14,15].every(i=>d.badges.includes(i)))
})
