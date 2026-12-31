import test from 'node:test'
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { shuffle } from '../src/random.ts'
import { rules, count, makeRounds, mixed, names, digits, cleanSeries, completeSeries } from '../src/games/sequence.ts'

test('sequence artwork and all 74 card identities', () => {
  assert.equal(names.length,74)
  assert.deepEqual(digits.map(i => names[i]),Array.from('0123456789'))
  for (const name of ['tiles0','tiles1','tiles2','tiles3','bridge','train','cloud','covers','levels','result']) {
    assert.ok(statSync('public/images/sequence/'+name+'.jpg').size)
  }
})

test('age profiles, mixed sessions, unique choices and recoverable missing pieces', () => {
  for (const [age,total] of Object.entries({y4:5,y5:6,y6:6,y79:8,y10:10})) {
    const { available } = rules(age)
    for (const mode of [...available,mixed]) for (let l=0;l<3;l++) for(let trial=0;trial<20;trial++){
      const rounds = makeRounds(age,mode,l,shuffle)
      assert.equal(rounds.length,total)
      assert.equal(new Set(rounds.map(r => [r.mode,...r.row].join())).size,total)
      if (mode===mixed) assert.deepEqual(new Set(rounds.map(r=>r.mode)),new Set(available))
      for(const {mode:m,row,hole,options,period,why} of rounds){
        assert.ok(available.includes(m))
        assert.ok(options.includes(row[hole]))
        assert.equal(new Set(options).size,count(m,l))
        assert.equal(options.length,count(m,l))
        assert.ok(!why.includes('undefined'))
        if(m===4) {
          assert.ok([...options,...row].every(n=>Number.isSafeInteger(n)&&n>=0))
        }else{
          assert.ok(row.length>=period*2)
          assert.equal(row[hole],row[hole-period])
          assert.ok([...options,...row].every(n=>names[n]))
        }
      }
    }
  }
})

test('sequence medals, progress migration and best result', () => {
  let data=cleanSeries()
  const age='y5'
  for (const mode of [0,0,1,1,0,3,mixed]) {
    data=completeSeries(data,{age,mode,level:0,rounds:makeRounds(age,mode,0,shuffle),stars:3,perfect:true})
  }
  assert.ok([0,1,4,5].every(n=>data.medals.includes(n)))
  assert.ok(!data.medals.includes(6))
  for (const mode of [2,0]) {
    data=completeSeries(data,{age,mode,level:0,rounds:makeRounds(age,mode,0,shuffle),stars:2,perfect:false})
  }
  assert.equal(data.best['y5:0:0'],3)
  assert.ok(data.medals.includes(6))
  assert.deepEqual(cleanSeries(JSON.parse(JSON.stringify(data))),data)
  assert.deepEqual(cleanSeries({best:{junk:33},counts:[-1],medals:[-1]}),cleanSeries())
})
