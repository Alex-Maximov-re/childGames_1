import { useEffect, useId, useState } from 'react'
import { progressKey } from '../catalog'
import { shuffle } from '../random'
import { useSave } from '../save'
import { SoundButton } from '../SoundButton'
import { playGood, playTap, playWin } from '../sound'
import type { GameProps, StarScore } from '../types'
import { Stars, useSpeak } from '../ui'
import { adjacent, cells, collections, correct, instructions, modes, outline, scenes, scramble, slideHint, swap } from './puzzle'
import './puzzle.css'

const root = import.meta.env.BASE_URL
const picture = (id: number, win = false) => root+'images/puzzle/'+id+(win ? '-win' : '')+'.jpg'
const sun = (id: number) => root+'meadow/sun'+id+'.png'

function Jigsaw({ src, board, target, place, single }: {
  src: string; board: number[]; target?: number; place?: (i: number) => void; single?: number
}) {
  const id = useId()
  const view = single === undefined ? '0 0 300 300' : [single%3*100-22,Math.floor(single/3)*100-22,144,144].join(' ')
  return <svg viewBox={view}>
    <defs><pattern id={id} patternUnits="userSpaceOnUse" width="300" height="300">
      <image href={src} width="300" height="300"/>
    </pattern></defs>
    {(single === undefined ? cells : [single]).map(i => {
      const missing = single === undefined && board[i] === -1
      return <path key={i} d={outline(i)} fill={'url(#'+id+')'} fillOpacity={missing ? .16 : 1}
        stroke={target === i ? '#842ae8' : '#fffbe2'} strokeWidth={target === i ? 5 : 1.4}
        {...missing && {role:'button',tabIndex:0,'aria-label':'Место '+(i+1),onClick:()=>place?.(i),
          onKeyDown:e=>{if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); place?.(i) }}}}/>
    })}
  </svg>
}

export function PuzzleGame({ age, onExit, next }: GameProps) {
  const { save, record } = useSave()
  const [mode,setMode] = useState<number>()
  const [collection,setCollection] = useState(0)
  const [scene,setScene] = useState<number>()
  const [seed,setSeed] = useState(0)
  const [won,setWon] = useState(false)
  const key = progressKey(age,'puzzle')
  const best = (m: number,i: number) => save.stars[[key,m,i].join(':')]
  function open(m?: number,i?: number) {
    setMode(m)
    setScene(i)
    if (i !== undefined) setCollection(Math.floor(i/6))
    setWon(false)
    setSeed(s=>s+1)
    window.scrollTo(0,0)
  }
  const back = mode === undefined ? onExit : () => open(scene === undefined ? undefined : mode)
  return <main className="pic" style={{backgroundImage:'url('+root+'meadow/meadow.jpg)'}}>
    <section className="pic-panel">
      <header>
        <button aria-label="Назад" onClick={back}>←</button>
        <strong><img src={sun(won ? 1 : 0)} alt=""/>Лучик</strong>
        <SoundButton/>
        {scene !== undefined && <button aria-label="Начать заново" onClick={()=>open(mode,scene)}>↻</button>}
      </header>
      {mode === undefined ? <>
        <h1>Собери картинку</h1>
        <div className="pic-status">Выбери режим</div>
        <div className="pic-modes">{modes.map((name,m) =>
          <button key={name} onClick={()=>open(m)}>
            <img src={picture([0,7,13,24][m])} alt=""/>
            <b>{name}</b>
            <small>{scenes.filter((_,i)=>best(m,i)).length} из {scenes.length}</small>
          </button>)}</div>
      </> : scene === undefined ? <>
        <h1>{modes[mode]}</h1>
        <div className="pic-categories">
          <button aria-label="Предыдущая коллекция" onClick={()=>setCollection((collection+collections.length-1)%collections.length)}>‹</button>
          <div aria-live="polite">{collections[collection]}<small>{collection+1} из {collections.length}</small></div>
          <button aria-label="Следующая коллекция" onClick={()=>setCollection((collection+1)%collections.length)}>›</button>
        </div>
        <div className="pic-gallery">{scenes.map((title,i)=>Math.floor(i/6) === collection &&
          <button key={i} onClick={()=>open(mode,i)} aria-label={title}>
            <img src={picture(i)} alt=""/>
            {best(mode,i) && <b>{'★'.repeat(best(mode,i))}</b>}
          </button>)}</div>
      </> : <Round key={seed} mode={mode} scene={scene} hard={age==='y10'}
        finish={stars=>{
          record(key,stars)
          record([key,mode,scene].join(':'),stars)
          setWon(true)
        }}
        more={()=>open(mode,(scene+1)%scenes.length)} gallery={back} next={next} />}
    </section>
  </main>
}

function Round({ mode, scene, hard, finish, more, gallery, next }: {
  mode: number; scene: number; hard: boolean; finish: (stars: StarScore)=>void
  more: ()=>void; gallery: ()=>void; next: GameProps['next']
}) {
  const [initial] = useState(()=>scramble(mode,hard,shuffle))
  const [board,setBoard] = useState(initial)
  const [tray] = useState(()=>shuffle(cells.filter(i=>initial[i] === -1)))
  const [selected,select] = useState(-1)
  const [moves,setMoves] = useState(0)
  const [tips,setTips] = useState(0)
  const [target,highlight] = useState(-1)
  const [preview,show] = useState(false)
  const [wrong,miss] = useState(false)
  const [stars,setStars] = useState<StarScore>()
  const src = picture(scene)
  const count = correct(mode,board)
  const gap = board.indexOf(8)
  const remaining = tray.filter(i=>board[i] === -1)
  useSpeak(stars ? 'Молодец! Найди, что изменилось!' : instructions[mode])

  function move(i: number) {
    if (stars || preview) return
    let updated = board.slice()
    if (mode === 0) {
      if (selected < 0 || board[i] !== -1) return
      if (i !== selected) {
        miss(true)
        setMoves(moves+1)
        playTap()
        return
      }
      updated[i] = i
    } else if (mode === 1) {
      if (selected < 0 || selected === i) {
        select(selected === i ? -1 : i)
        highlight(-1)
        playTap()
        return
      }
      updated = swap(board,i,selected)
    } else if (mode === 2) {
      updated[i] = (board[i]+1)%4
    } else {
      if (!adjacent[gap].includes(i)) return
      updated = swap(board,i,gap)
    }
    select(-1)
    highlight(-1)
    miss(false)
    setMoves(moves+1)
    setBoard(updated)
    const placed = correct(mode,updated)
    if (placed === 9) {
      const goal = [tray.length,(9-correct(mode,initial))/2,
        initial.reduce((n,r)=>n+(4-r)%4,0),hard ? 32 : 14][mode]
      const extra = moves+1-goal
      const score = tips === 0 && extra <= (mode === 3 ? 8 : 2) ? 3 : tips <= 3 && extra <= goal ? 2 : 1
      setStars(score)
      finish(score)
      playWin()
    } else if (placed > count) playGood()
    else playTap()
  }

  useEffect(()=>{
    if (mode !== 3 || stars || preview) return
    function key(e: KeyboardEvent) {
      const delta: Record<string,number> = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-3,ArrowDown:3}
      if (e.key in delta) {
        e.preventDefault()
        move(gap+delta[e.key])
      }
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  })

  function hint() {
    if (target >= 0) return
    setTips(tips+1)
    miss(false)
    if (mode === 0) {
      const piece = selected < 0 ? remaining[0] : selected
      select(piece)
      highlight(piece)
    } else if (mode === 1) {
      const piece = selected >= 0 && board[selected] !== selected ? selected : board.findIndex((v,i)=>v!==i)
      select(piece)
      highlight(board[piece])
    } else highlight(mode === 2 ? board.findIndex(v=>v!==0) : slideHint(board))
  }

  return <>
    <h1>{stars ? 'Молодец!' : modes[mode]}</h1>
    <div className="pic-status" aria-live="polite">
      {stars ? <Stars value={stars}/> : preview ? scenes[scene] : mode === 3 ? 'Ходы: '+moves :
        <>На месте: {count} из 9 <span>{cells.map(i=><i key={i} className={i<count?'lit':''}/>)}</span></>}
    </div>
    <div className="pic-board">
      {preview || stars ? <img className="pic-full" src={src} alt={scenes[scene]}/> :
        mode === 0 ? <Jigsaw src={src} board={board} target={target} place={move}/> :
        <div className="pic-grid">{board.map((v,i)=>{
          const piece = mode === 2 ? i : v
          const empty = mode === 3 && i === gap
          return <button key={i} disabled={empty} aria-pressed={mode===1 ? selected===i : undefined}
            aria-label={empty ? 'Пустая клетка' : 'Кусочек '+(piece+1)+(mode===2 ? ', поворот '+v*90+'°':'')}
            className={target === i ? 'pic-tip' : ''} onClick={()=>move(i)}>
            {!empty && <span style={{backgroundImage:'url('+src+')',backgroundPosition:piece%3*50+'% '+Math.floor(piece/3)*50+'%',
              transform:mode===2?'rotate('+v*90+'deg)':undefined}}/>}
            {mode===3 && !empty && <b>{v+1}</b>}
          </button>
        })}</div>}
      {stars && !preview && <img className="pic-full pic-win" src={picture(scene,true)} alt={'Сюрприз · '+scenes[scene]}/>}
    </div>
    {stars ? <>
      <div className="pic-status">Что изменилось? · Ходы: {moves}</div>
      <footer><button onClick={()=>show(!preview)}>{preview?'Сюрприз':'Образец'}</button>
        <button className="gold" onClick={more}>Следующая →</button></footer>
      <footer><button onClick={gallery}>К картинкам</button>
        {next && <button onClick={next.onGo}>{next.emoji} {next.title} →</button>}</footer>
    </> : <>
      <div className="pic-tray">
        {mode === 0 ? remaining.map(i=><button key={i} aria-label={'Деталь '+(i+1)} aria-pressed={selected===i}
          onClick={()=>{select(i); miss(false); highlight(-1); show(false); playTap()}}>
          <Jigsaw src={src} board={board} single={i}/>
        </button>) : <>
          <button aria-label="Показать образец" onClick={()=>show(!preview)}><img src={src} alt=""/></button>
          <span>{instructions[mode]}</span>
        </>}
      </div>
      {mode === 0 && <small className="pic-help" role="status">{wrong ? 'Попробуй другое место' : selected<0 ? 'Выбери деталь' : 'Нажми на её место'}</small>}
      <footer>
        <button aria-pressed={preview} onClick={()=>show(!preview)}>{preview ? 'К игре' : '◉ Образец'}</button>
        <button className="gold" onClick={()=>{show(false); hint()}}>💡 Подсказка</button>
      </footer>
    </>}
  </>
}
