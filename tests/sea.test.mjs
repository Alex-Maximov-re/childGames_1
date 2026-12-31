import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {aim,afloat,allowed,cells,cleanSea,decks,dock,fill,fire,fleet,progress,shoot,sizes,summary,water} from '../src/games/sea.ts'
import {exercise} from '../src/games/seaSchool.ts'

test('all four worlds have local artwork and legal fleets with a fixed starting ship',()=>{
  for(const name of ['icons','sun0','sun1','sun2','sun3','worlds','small','ships','big']){
    assert.ok(statSync('public/images/sea/'+name+'.png').size)
  }
  for(const n of sizes) for(let j=0;j<20;j++){
    const source=dock(n)
    source[0].start=0
    source[0].vertical=!!(j%2)
    const ships=fill(n,source)
    assert.deepEqual(ships[0],source[0])
    assert.deepEqual(ships.map(s=>s.len),fleet[n])
    assert.ok(ships.every((s,i)=>allowed(ships,i,s,n)))
    assert.equal(source[1].start,-1)
    assert.ok(!allowed(source,1,{start:n+1,len:2,vertical:false},n))
    assert.ok(!allowed([],0,{start:n-1,len:2,vertical:false},n))
  }
})

test('hit, bonus shot, sinking, blocked neighbours and repeated shots',()=>{
  const b=water(6,[{start:0,len:2,vertical:false}])
  const first=shoot(b,1)
  assert.equal(first.marks[1],'hit')
  assert.equal(shoot(first,1),null)
  const end=shoot(first,0)
  assert.deepEqual(end.marks.slice(0,3),['sunk','sunk','block'])
  assert.deepEqual(end.marks.slice(6,9),['block','block','block'])
  assert.equal(shoot(end,6),null)
  assert.deepEqual(summary(end),{hits:2,count:2,sunk:1,accuracy:100})
  assert.equal(b.marks[1],null)
  assert.ok([0,2,7].includes(aim(first.marks,[2],1)))
})

test('all levels finish, respecting turns and resuming any valid position',()=>{
  for(const n of sizes) for(let level=0;level<3;level++){
    let g={n,level,world:2,turn:0,boards:[water(n,fill(n)),water(n,fill(n))],streak:0,best:0}
    let shots=0
    while(g.boards.every(b=>afloat(b).length)){
      if(shots%9===0) assert.deepEqual(cleanSea(JSON.parse(JSON.stringify({saved:g}))).saved,g)
      const target=1-g.turn
      const b=g.boards[target]
      const i=aim(b.marks,afloat(b).map(s=>s.len),level)
      assert.ok(i>=0 && b.marks[i]===null)
      const next=fire(g,i)
      assert.equal(next.turn,next.boards[target].marks[i]==='miss'?target:g.turn)
      g=next
      assert.ok(++shots<=2*n*n)
    }
    assert.equal(cleanSea({saved:g}).saved,null)
    const p=progress(cleanSea(),{kind:'solo',game:g})
    assert.equal(p.won+p.lost,1)
    assert.equal(p.shots,summary(g.boards[1]).count)
  }
})

test('school lessons, placement rules, coordinates and deduction puzzles',()=>{
  for(const [lesson,total] of [[true,9],[false,30]]) for(let i=0;i<total;i++){
    const task=exercise(lesson,i)
    assert.ok(task.answers.length)
    const {board,ship}=task
    assert.ok(board.ships.every((s,k)=>allowed(board.ships,k,s,6)))
    if(ship) for(const start of task.answers) assert.ok(allowed(board.ships,-1,{...ship,start},6))
    if(!lesson && i>=20){
      const possible=cells(6).flatMap(start=>[false,true].map(vertical=>({start,len:3,vertical})))
        .filter(s=>allowed([],-1,s,6)).map(s=>decks(s,6)).filter(path=>path.every(j=>!board.marks[j]))
      assert.ok(possible.length)
      assert.deepEqual(cells(6).filter(j=>possible.every(path=>path.includes(j))),task.answers)
    }
  }
})

test('all achievements, isolation of two-player mode and corrupted saves',()=>{
  let p=cleanSea({saved:{n:6,boards:[]},won:-1,solved:[50]})
  assert.deepEqual(p,cleanSea())
  for(let i=0;i<30;i++) p=progress(p,{kind:'task',index:i})
  for(let i=0;i<10;i++) p=progress(p,{kind:'lesson',index:i})
  const n=10
  let game={n,level:2,world:0,turn:0,boards:[water(n,fill(n)),water(n,fill(n))],streak:0,best:0}
  const saved=progress(p,{kind:'save',game})
  for(const ship of game.boards[1].ships) for(const i of decks(ship,n)) game=fire(game,i)
  p=saved
  for(let i=0;i<5;i++) p=progress(p,{kind:'duo',game})
  assert.equal(p.saved,saved.saved)
  for(let i=0;i<10;i++) p=progress(p,{kind:'solo',game:{...game,world:i%4}})
  assert.equal(p.saved,null)
  assert.equal(cleanSea(p).badges.length,12)
})
