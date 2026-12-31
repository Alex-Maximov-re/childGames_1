import { useEffect, useRef, useState } from 'react'
import { progressKey } from '../catalog'
import { useSave } from '../save'
import { isSound, playGood, playNote, playTap, playWin } from '../sound'
import { SoundButton } from '../SoundButton'
import type { GameProps } from '../types'
import { Stars, useSpeak } from '../ui'
import { awards, best, challenges, choose, completeXO, empty, lessons, levels, modes, names,
  place, result, winning, worlds, type Mark } from './xo'
import './xo.css'

const root = import.meta.env.BASE_URL
const sun = (n: number) => root+'meadow/sun'+n+'.png'
const art = (name:string) => 'url('+root+'images/xo/'+name+'.png)'
const rect = [[27,30,405,405],[451,12,423,425],[886,21,424,408],[1314,24,460,403],[8,445,435,418],[450,450,425,421],[882,450,422,411],[1282,476,492,371]]

function Piece({id,state=0}:{id:number;state?:number}) {
  const [x,y,w,h] = rect[id], d = Math.max(w,h)
  return <span aria-hidden="true" className={'piece p'+id+' s'+state}>
    <i style={{width:100*w/d+'%',height:100*h/d+'%',backgroundImage:art('pieces'),
      backgroundSize:177400/w+'% '+87100/h+'%',backgroundPosition:100*x/(1774-w)+'% '+100*y/(871-h)+'%'}}/>
  </span>
}

function Icon({id}:{id:number}) {
  return <span aria-hidden="true" className="picto" style={{backgroundImage:art('icons'),
    backgroundPosition:id%3*50+'% '+Math.floor(id/3)*50+'%'}}/>
}

function Header({back,restart,mood=0}:{back:()=>void;restart?:()=>void;mood?:number}) {
  return <header>
    <button className="coin" aria-label="Назад" onClick={back}>←</button>
    <div className="logo"><img src={sun(mood)} alt=""/>Лучик</div>
    <SoundButton/>
    {restart && <button className="coin" aria-label="Начать заново" onClick={restart}>↻</button>}
  </header>
}

type Setup = {mode:number;world:number;level:number;index:number;series:boolean;flip:boolean}
const initial:Setup = {mode:0,world:0,level:0,index:0,series:false,flip:false}
const descriptions = ['Выбери сложность','На одном экране','8 коротких уроков','30 задач на логику']
const difficulty = ['Лучик часто ошибается','Лучик замечает твои ловушки','Играет без ошибок. За ничью — 3 звезды!']
const explanations = [
  'Три фишки в ряд — победа!',
  'Теперь соперник не завершит свой ряд.',
  'Теперь сопернику придётся защищаться.',
  'Две угрозы! Соперник закроет только одну.',
  'При точной игре получится ничья.',
]
const blank = [0,0,0]

export function TicTacToeGame({age,onExit,next}: GameProps) {
  const {save:{xo}} = useSave()
  const [page,go] = useState('menu')
  const [setup,set] = useState(initial)
  const [score,update] = useState(blank)
  const [seed,reset] = useState(0)
  const {mode,world,flip,series} = setup
  const list = mode === 2 ? lessons : challenges
  const completed = mode === 2 ? xo.learned : xo.solved
  const field = page === 'play' ? world : 0
  useEffect(()=>{ window.scrollTo(0,0) },[page,seed])
  function start(change:Partial<Setup>={},points=blank) {
    set({...setup,...change})
    update(points)
    reset(n=>n+1)
    go('play')
  }
  function back() {
    if (page === 'menu') onExit()
    else go(page === 'play' ? 'setup' : page === 'setup' ? 'world' : 'menu')
  }
  return <main className={'xo t'+field} style={{backgroundImage:art('worlds')}}>
    <div className={'xo-panel xo-'+page}>
      {page !== 'play' && <Header back={back} mood={page === 'stats'?7:0}/>}
      {page === 'menu' && <>
        <h1>Крестики-нолики</h1>
        <div className="status">Как будем играть?</div>
        <div className="options">{modes.map((name,i)=>
          <button key={name} className="option" onClick={()=>{set({...initial,mode:i}); go('world')}}>
            {i ? <Icon id={i+2}/> : <img src={sun(0)} alt=""/>}
            <span>{name}<small>{descriptions[i]}</small></span><b>›</b>
          </button>)}</div>
        <button className="tag gold" onClick={()=>go('stats')}>🏆 Мои награды · {xo.medals.length} из 10</button>
      </>}
      {page === 'stats' && <>
        <h1>Мои награды</h1>
        <div className="stats">С Лучиком · {xo.won} побед · {xo.draws} ничьих · {xo.lost} поражений
          <small>Партий вдвоём · {xo.duo}　 Уроки · {xo.learned.length}/8　 Задачи · {xo.solved.length}/30</small>
        </div>
        <div className="awards">{awards.map(([name,desc],i)=>
          <div key={name} className={xo.medals.includes(i)?'gold':''}>{xo.medals.includes(i)?'🏅':'🔒'} {name}<small>{desc}</small></div>)}</div>
      </>}
      {page === 'world' && <>
        <h1>Выбери поле</h1>
        <div className="status">{modes[mode]}</div>
        <div className="worlds">{worlds.map((name,i)=>
          <button key={name} className="world" onClick={()=>{set({...setup,world:i}); go('setup')}}>
            <span className="land" style={{backgroundImage:art('worlds'),backgroundPosition:i%2*100+'% '+(i<2?17:86)+'%'}}>
              <Piece id={i*2}/><Piece id={i*2+1}/>
            </span>{name}
          </button>)}</div>
      </>}
      {page === 'setup' && <>
        <h1>{modes[mode]}</h1>
        {mode === 0 ? <>
          <div className="status">Выбери сложность</div>
          <div className="options">{levels.map((text,i)=>
            <button key={text} className="option" onClick={()=>start({level:i})}>
              <Icon id={i}/><span>{text}<small>{difficulty[i]}</small></span><b>›</b>
            </button>)}</div>
        </> : mode === 1 ? <>
          <div className="status">Чем играет первый игрок?</div>
          <div className="pair">{[0,1].map(i=><button key={i} className="option" aria-pressed={flip===!!i}
            onClick={()=>set({...setup,flip:!!i})}><Piece id={world*2+i}/>{names[world*2+i]}</button>)}</div>
          <div className="options">{['Одна партия','До трёх побед'].map((text,i)=>
            <button className="option" key={text} onClick={()=>start({series:!!i})}><Icon id={i+3}/>{text}<b>›</b></button>)}</div>
        </> : <>
          <div className="status">Пройдено · {completed.length} из {list.length}</div>
          <div className={'numbers '+(mode===2?'lessons':'')}>{list.map((_,i)=>
            <button key={i} className={'tag '+(completed.includes(i)?'passed':'')} onClick={()=>start({index:i})}>
              {i+1}{mode===2 && <small>{['Первый ход','Горизонталь','Вертикаль','Диагональ','Защита','Центр','Две угрозы','Партия'][i]}</small>}
              {completed.includes(i) && ' ✓'}
            </button>)}</div>
          <button className="tag gold" onClick={()=>start({index:Math.max(0,list.findIndex((_,i)=>!completed.includes(i)))})}>
            {completed.length===list.length?'Ещё раз':completed.length?'Продолжить':'Начать'}</button>
        </>}
      </>}
      {page === 'play' && <Round key={seed} setup={setup} score={score} age={age} next={next}
        restart={()=>start({},score)} back={back} worldsMenu={()=>go('world')}
        advance={points=>{
          if (mode>=2) start({index:(setup.index+1)%list.length})
          else start({},series && Math.max(points[0],points[1])===3 ? blank : points)
        }}/>}
    </div>
  </main>
}

type RoundProps = Pick<GameProps,'age'|'next'> & {
  setup:Setup; score:number[]; restart:()=>void; back:()=>void; worldsMenu:()=>void; advance:(score:number[])=>void
}

function Round({setup,score,age,next,restart,back,worldsMenu,advance}:RoundProps) {
  const {mode,world,index,level,series,flip} = setup
  const {save,record,recordXO} = useSave()
  const duo = mode===1
  const lesson = mode===2
  const task = lesson ? lessons[index] : mode===3 ? challenges[index] : null
  const guided = task && task.answer>=0
  const [history,setHistory] = useState([task?.board ?? empty])
  const [hint,show] = useState(-1)
  const [helped,help] = useState(false)
  const [wrong,miss] = useState(-1)
  const [stars,award] = useState(0)
  const [newMedals,notify] = useState<number[]>([])
  const locked = useRef(false)
  const animal = useRef<HTMLAudioElement|null>(null)
  const board = history[history.length-1]
  const last = history.length>1 ? [...board].findIndex((c,i)=>history[history.length-2][i]!==c) : -1
  const starter = duo ? score.reduce((a,b)=>a+b,0)%2 : 0
  const turn:Mark = (history.length-1+starter)%2 ? 'o' : 'x'
  const thinking = !duo && turn==='o' && !stars
  const outcome = result(board)
  const lines = winning(board)
  const points = score.slice()
  if (outcome && !task) points[outcome==='x'?0:outcome==='o'?1:2]++
  const over = series && Math.max(points[0],points[1])===3
  const id = (mark:Mark)=>world*2+Number((mark==='o')!==flip)
  const winner = outcome==='x' ? 1 : 2
  const title = stars ? guided ? 'Верно!' : outcome==='draw' ? 'Ничья!' : duo ?
    'Игрок '+winner+' победил!' : outcome==='x'?'Победа!':'Лучик победил' :
    task ? modes[mode] : 'Крестики-нолики'
  const status = wrong>=0 ? 'Попробуй другую клетку' : hint>=0 ? 'Попробуй подсвеченную клетку' :
    guided ? task.prompt : thinking ? 'Лучик думает…' : duo ? 'Ход игрока '+(turn==='x'?1:2) :
    lesson && history.length===1 ? 'Сыграй с Лучиком!' : 'Твой ход!'
  const reason = mode===3 ? explanations[challenges[index].kind] : ''
  useSpeak(stars ? (outcome==='o' && !duo ? 'Хорошая попытка! Давай ещё раз!' : title+' '+reason) :
    thinking ? 'Я подумаю' : status)
  useEffect(()=>{
    if (!save.sound) animal.current?.pause()
    return ()=>animal.current?.pause()
  },[save.sound])

  function sound(mark:Mark) {
    if (!isSound()) return
    if (world===1) {
      animal.current?.pause()
      const voice = new Audio(root+'sounds/halves/'+(id(mark)===2?'cat':'dog')+'.wav')
      animal.current = voice
      voice.play().catch(()=>playTap())
    } else if (world===0 && mark==='x') playTap()
    else playNote([[520,825],[0,0],[890,1120],[350,680]][world][Number(mark==='o')],world===2 ? .11 : .21)
  }

  function play(i:number) {
    if (locked.current || board[i]!=='.') return
    if (guided && task.answer!==i) {
      miss(i)
      help(true)
      playTap()
      return
    }
    const after = place(board,i,turn)
    const updated = [...history,after]
    setHistory(updated)
    show(-1)
    miss(-1)
    const end = result(after)
    if (!guided && !end) {
      sound(turn)
      return
    }
    locked.current = true
    const event = {...setup,history:updated}
    const reward = guided ? (helped?2:3) : duo ? 3 : end==='o' ? 1 :
      end==='draw' ? (level===2 ? 3 : 2) : helped ? 2 : 3
    award(reward)
    notify(completeXO(save.xo,event).medals.filter(i=>!save.xo.medals.includes(i)))
    recordXO(event)
    record(progressKey(age,'tictactoe'),reward)
    if (reward===3) playWin()
    else if (reward===2) playGood()
    else playTap()
  }

  useEffect(()=>{
    if (!thinking) return
    const timer = window.setTimeout(()=>play(choose(board,level)),850)
    return ()=>clearTimeout(timer)
  })

  function undo() {
    show(-1)
    miss(-1)
    setHistory(history.slice(0,duo || thinking ? -1 : -2))
    playTap()
  }

  const mood = stars ? stars===1 ? 6 : outcome==='draw'?1:5 : wrong>=0 ? 6 : thinking ? 3 :
    hint>=0 ? 4 : last>=0 ? 2 : task ? 7 : 0
  const success = stars>0 && (duo || outcome!=='o') && outcome!=='draw'
  const prompt = hint>=0 ? hint : guided && lesson ? task.answer : -1
  return <>
    <Header back={back} restart={!stars ? restart : undefined} mood={mood}/>
    <h1 aria-live="polite">{title}</h1>
    {task ? <div className="status task">{stars && reason ? reason : <>
      <Piece id={id('x')}/>{lesson?'Урок':'Задача'} {index+1} из {lesson?8:30}
    </>}</div> :
      <div className="score">
        <div className={'player '+((outcome||turn)==='x'?'on':'')}><Piece id={id('x')}/>{duo?'Игрок 1':'Ты'}</div>
        {points[0]} : {points[1]}
        <div className={'player '+((outcome||turn)==='o'?'on':'')}>{duo?'Игрок 2':'Лучик'}<Piece id={id('o')}/></div>
      </div>}
    <div className={'board '+(success?'celebrate':'')}>
      {[...board].map((cell,i)=>{
        const mark = cell==='.' ? turn : cell as Mark
        const win = lines.some(line=>line.includes(i))
        const state = win ? 4 : lines.length ? 5 : last===i ? 2 : cell==='.' ? 3 : 0
        return <button key={i} className={'box '+(wrong===i?'miss':'')}
          disabled={!!stars || !!thinking || cell!=='.'} onClick={()=>play(i)}
          aria-label={'Клетка '+(i+1)+', '+(cell==='.' ? i===prompt?'подсказка':'свободна':names[id(mark)])}>
          {(cell!=='.'||i===prompt) && <Piece key={cell} id={id(mark)} state={state}/>}
        </button>
      })}
      {lines.length>0 && <svg className="strike" viewBox="0 0 300 300" aria-hidden="true">
        {lines.map(([a,,b])=><line key={a+'-'+b} pathLength="1" x1={50+a%3*100} y1={50+Math.floor(a/3)*100}
          x2={50+b%3*100} y2={50+Math.floor(b/3)*100}/>)}
      </svg>}
      {success && [0,1,2].map(n=><span key={n} className={'deco d'+n} aria-hidden="true">
        {world===1?'🐾':world===3 && n!==0?'✦':<Icon id={world===0?6:world===2?7:8}/>}
      </span>)}
    </div>
    {stars ? <>
      <div className="status reward"><Stars value={stars}/>{over && 'Серия завершена'}</div>
      <footer>
        <button className="tag" onClick={task?back:worldsMenu}>{task?'К списку':'Другой мир'}</button>
        <button className="tag gold" onClick={()=>advance(points)}>{task ? index===(lesson?7:29)?'Сначала':'Дальше →' :
          over?'Новая серия':series?'Продолжить':'Ещё раз'}</button>
      </footer>
      {newMedals.length>0 && <div className="medals">🏅 {newMedals.map(i=>awards[i][0]).join(' · ')}</div>}
      {next && <button className="link" onClick={next.onGo}>Другая игра · {next.title} →</button>}
    </> : <>
      <div role="status" className="status">{status}</div>
      <footer>
        <button className="tag gold" disabled={!!thinking} onClick={()=>{
          miss(-1)
          help(true)
          show(guided ? task.answer : best(board,turn)[0])
        }}>💡 Подсказка</button>
        {guided ? <button className="tag" onClick={back}>К списку</button> :
          <button className="tag" disabled={history.length===1} onClick={undo}>↶ Отмена</button>}
      </footer>
    </>}
    {duo && <div className="detail">{series?'До трёх побед · ':''}Ничьи · {points[2]}</div>}
  </>
}
