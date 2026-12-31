import { useEffect, useRef, useState } from 'react'
import { useSpeak } from '../ui'
import { afloat, aim, coord, fire, type Battle } from './sea'
import { Board, Boat, Header } from './SeaBoard'
import { cue, type Flash } from './SeaEffects'

type Props={game:Battle;duo:boolean;back:()=>void;commit:(g:Battle)=>void}

export function SeaFight({game,duo,back,commit}:Props) {
  const {world,n,turn,level}=game
  const cpu=!duo && turn===1
  const [flash,show]=useState<Flash>()
  const [hint,suggest]=useState(-1)
  const [target,select]=useState(-1)
  const [zoom,enlarge]=useState(false)
  const [inspect,inspectOwn]=useState(false)
  const [note,say]=useState('')
  const busy=useRef(false)
  const timers=useRef<number[]>([])
  const [after,display]=useState<Battle>()
  const [leaving,leave]=useState(false)
  const current=after??game
  const own=duo?turn:0
  const enemy=current.boards[1-own]
  const player=current.boards[own]
  const viewOwn=cpu||inspect
  const remaining=afloat(enemy)
  const status=inspect?'Мой флот':target>=0?'Цель — '+coord(target,n):note||
    (cpu?'Лучик стреляет…':duo?'Ход игрока '+(turn+1):'Твой выстрел!')
  useSpeak(status)
  useEffect(()=>{
    if(leaving && !busy.current) back()
  },[leaving,game])
  useEffect(()=>()=>{timers.current.forEach(id=>window.clearTimeout(id))},[])

  function shot(i:number) {
    if(busy.current) return
    const next=fire(game,i)
    if(!next) return
    const mark=next.boards[1-turn].marks[i]
    if(!mark||mark==='block') return
    busy.current=true
    select(-1)
    suggest(-1)
    show({i,mark:null})
    cue(world,'launch')
    timers.current=[window.setTimeout(()=>{
      show({i,mark})
      display(next)
      cue(world,mark)
      const text=mark==='miss'?'Мимо!':mark==='sunk'?'Корабль потоплен!':'Попадание!'
      say(cpu?['Лучик промахнулся','Лучик попал!','Лучик потопил корабль'][['miss','hit','sunk'].indexOf(mark)]:text)
    },300),window.setTimeout(()=>{
      busy.current=false
      show(undefined)
      display(undefined)
      say(next.turn===turn && !cpu?'Стреляй ещё!':'')
      commit(next)
    },1450)]
  }

  useEffect(()=>{
    if(!cpu || busy.current) return
    const id=window.setTimeout(()=>{
      const i=aim(player.marks,afloat(player).map(s=>s.len),level)
      if(i>=0) shot(i)
    },880)
    return ()=>window.clearTimeout(id)
  },[game,cpu])

  function tap(i:number) {
    if(busy.current || viewOwn) return
    if(zoom && i!==target) select(i)
    else shot(i)
  }
  const mood=flash?.mark ? (flash.mark==='miss'?6:cpu?4:flash.mark==='hit'?2:5):hint>=0?4:cpu?3:1
  const field=<Board world={world} board={viewOwn?player:enemy} hidden={!viewOwn}
    select={viewOwn||flash?undefined:tap} flash={flash} hint={viewOwn?-1:hint} aim={target}/>
  return <>
    <Header back={()=>busy.current?leave(true):back()} mood={mood}/>
    <h1 aria-live="polite">{status}</h1>
    <div className="status">{duo?'Игрок '+(own+1):'Ты'} · {afloat(player).length}　{duo?'Игрок '+(2-own):'Лучик'} · {remaining.length}</div>
    <div key={String(viewOwn)} className={'battlefield'+(zoom&&!viewOwn?' zoom':'')}>
      {field}
    </div>
    <div className="mid">
      <button disabled={cpu||!!flash} className="fleet" onClick={()=>{inspectOwn(!inspect);select(-1)}}>
        <Board world={world} board={viewOwn?enemy:player} hidden={viewOwn} mini/>
        {viewOwn?'Поле соперника':'Моё поле'}
      </button>
      <div className="fleet">Флот {duo?'соперника':'Лучика'}
        {[...new Set(enemy.ships.map(s=>s.len))].map(len=>{
          const count=remaining.filter(s=>s.len===len).length
          return <div key={len} className="line" style={{opacity:count?1:.46}}>
            <Boat world={world} len={len} unit="5.6cqw"/>× {count}
          </div>
        })}
      </div>
    </div>
    <footer>
      <button className="tag" disabled={viewOwn||!!flash} onClick={()=>{
        select(-1)
        suggest(aim(enemy.marks,remaining.map(s=>s.len),2))
        say('Попробуй здесь!')
      }}>💡 Подсказка</button>
      {inspect?<button className="tag gold" onClick={()=>inspectOwn(false)}>К бою</button>:
        target>=0 ? <button className="tag gold" onClick={()=>shot(target)}>Огонь!</button>:
        <button className="tag gold" disabled={cpu||!!flash} onClick={()=>enlarge(!zoom)}>{zoom?'Уменьшить':'Увеличить'}</button>}
    </footer>
  </>
}
