import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { progressKey } from '../catalog'
import { useSave } from '../save'
import { playGood, playTap, playWin } from '../sound'
import { useSpeak } from '../ui'
import type { GameProps } from '../types'
import { Icon, type SymbolName } from './BoardIcon'
import { Board, colors, Piece, worlds } from './ChessBoard'
import { chooseMove, ending, inCheck, legalMoves, play, risky, square, squareName, startGame, teachingMove,
  type Game, type Kind, type Level, type Move, type Side } from './chess'
import { exercise, lessons, names } from './chessSchool'
import type { Preferences } from './chessProfile'
import './chess.css'

const titles = {
  world:'Шахматы', mode:'Как играем?', level:'Сложность', side:'Цвет фигур',
  school:'Учимся играть', special:'Особые ходы', study:'Урок', play:'Шахматы',
  pause:'Пауза', settings:'Настройки', restart:'Новая партия', exit:'Выход',
  history:'История ходов', result:'Конец партии', review:'Разбор партии'
}
type Page = keyof typeof titles
type Turn = {game:Game, move?:Move}
const settings:Record<keyof Preferences,string> = {
  effects:'Звуки игры',voice:'Голос Лучика',moves:'Доступные ходы',
  danger:'Опасные клетки',coords:'Координаты',motion:'Анимации'
}
const levels = [
  ['easy','Лёгкий','Для первых партий','p'],
  ['mid','Средний','Я буду строить планы','n'],
  ['hard','Тяжёлый','Сыграю в полную силу','q']
] as const

function notation(m:Move) {
  if (m.castle) return m.castle==='K'?'0–0':'0–0–0'
  return squareName(m.from)+(m.capture?' × ':' → ')+squareName(m.to)+(m.promo?' · '+names[m.promo]:m.ep?' на проходе':'')
}
function explain(game:Game, m:Move) {
  const next = play(game,m)
  const why = ending(next)?.kind==='mate'?'Это мат!':inCheck(game)?'Защити короля.':
    m.castle?'Укрой короля за пешками.':m.ep?'Возьми пешку на проходе.':
    risky(game,m)?'Поле под ударом. Проверь ответ соперника.':
    inCheck(next)?'Объяви шах.':m.capture?'Забери фигуру соперника.':'На этой клетке нет угрозы.'
  return names[m.kind]+' · '+notation(m)+'. '+why
}
function Sun({mood}:{mood:number}) {
  return <span aria-hidden="true" className="r-sun" style={{backgroundPosition:(mood%4)*100/3+'% '+(mood>3?100:0)+'%'}}/>
}
function Talk({mood,text,voice}:{mood:number,text:string,voice:boolean}) {
  useSpeak(voice?text:'')
  return <div className="r-talk" role="status"><Sun mood={mood}/>{text}</div>
}

export function ChessGame({age,onExit}:GameProps) {
  const {save,saveChess,record,toggleSound} = useSave()
  const profile = save.chess
  const {world,prefs} = profile
  const [page,setPage] = useState<Page>('world')
  const [origin,setOrigin] = useState<Page>('world')
  const [level,setLevel] = useState<Level>('easy')
  const [duo,setDuo] = useState(false)
  const [side,setSide] = useState<Side>('w')
  const [choice,setChoice] = useState<Side|'random'>('w')
  const [log,setLog] = useState<Turn[]>(()=>[{game:startGame()}])
  const [selected,select] = useState(-1)
  const [hint,setHint] = useState<Move>()
  const [pending,setPending] = useState<Move[]>([])
  const [lesson,setLesson] = useState(0)
  const [notice,setNotice] = useState('')
  const [review,setReview] = useState(0)
  const [animate,setAnimate] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const end = log.length-1
  const {game,move:last} = log[end]
  const done = useMemo(()=>ending(game),[game])
  const studying = page==='study'
  const task = lessons[lesson]
  const solved = studying && end>0
  const ai = !duo && game.side!==side
  const locked = !studying && (ai || !!done)
  const won = done && done.winner!=='draw' && (duo || done.winner===side)
  const moves = useMemo(()=>legalMoves(game),[game])
  const canUndo = !done && end>(duo || side==='w'?0:1)
  const scroll = useRef<HTMLDivElement>(null)
  useEffect(()=>{
    root.current?.scrollTo(0,0)
    if(page==='history' && scroll.current) scroll.current.scrollTop=scroll.current.scrollHeight
  },[page])
  useEffect(()=>{
    if (!animate) return
    const id = setTimeout(()=>setAnimate(false),750)
    return ()=>clearTimeout(id)
  },[animate,log])
  function clear() {
    select(-1)
    setPending([])
    setHint(undefined)
    setNotice('')
    setAnimate(false)
  }
  function start(two:boolean,player:Side) {
    clear()
    setDuo(two)
    setSide(player)
    setLog([{game:startGame()}])
    setPage('play')
  }
  function study(n:number) {
    clear()
    setLesson(n)
    setLog([{game:exercise(n)}])
    select(square(lessons[n].from))
    setPage('study')
  }
  function commit(move:Move) {
    const next = play(game,move)
    const result = ending(next)
    clear()
    setLog([...log,{game:next,move}])
    setAnimate(prefs.motion)
    if (studying) {
      if (!profile.lessons.includes(lesson)) saveChess({...profile,lessons:[...profile.lessons,lesson]})
    } else if (result) {
      record(progressKey(age,'chess'),result.winner==='draw'?2:duo || result.winner===side?3:1)
    }
    if (prefs.effects) {
      if (studying || (result?.kind==='mate' && (duo || result.winner===side))) playWin()
      else if (move.capture || move.promo || move.castle) playGood()
      else playTap()
    }
  }
  useEffect(()=>{
    if (page!=='play' || (!done && !ai)) return
    const id = window.setTimeout(()=>{
      if (done) setPage('result')
      else commit(chooseMove(game,level))
    },done?1450:650)
    return ()=>window.clearTimeout(id)
  },[page,game,level,done,ai])

  function tap(i:number) {
    if (locked || solved || pending.length || page==='review') return
    const options = moves.filter(m=>m.from===selected && m.to===i)
    if (options.length) {
      if (studying && (lesson!==9 && selected!==square(task.from) || task.to && i!==square(task.to))) {
        setNotice(task.tip)
        return
      }
      if (options[0].promo) setPending(options)
      else commit(options[0])
      return
    }
    clear()
    if (game.board[i]?.side===game.side && (!studying || lesson===9 || i===square(task.from))) {
      select(selected===i?-1:i)
      if(!moves.some(m=>m.from===i)) setNotice('У этой фигуры нет хода. Попробуй другую.')
    } else if(studying) {
      select(square(task.from))
      setNotice('Попробуй ещё раз. '+task.tip)
    } else if(selected>=0) setNotice('Сюда ходить нельзя. Выбери фигуру ещё раз.')
  }
  function undo() {
    if (!canUndo) return
    clear()
    setLog(log.slice(0,duo || ai?end:end-1))
    setPage('play')
  }
  function help() {
    const m = teachingMove(game)
    if (!m) return
    clear()
    setHint(m)
    select(m.from)
  }
  function back() {
    if (pending.length && (page==='study'||page==='play')) {setPending([]);return}
    if (page==='world') {onExit();return}
    const parent:Partial<Record<Page,Page>> = {
      mode:'world',level:'mode',side:'level',school:'mode',special:'school',
      study:lesson<6?'school':'special',play:done?'result':'pause',pause:'play',
      exit:'pause',restart:'pause',settings:origin,history:done?'result':'play',review:'history'
    }
    setPage(parent[page]??'mode')
  }
  function openSettings() {
    setOrigin(page)
    setPage('settings')
  }
  const piece = (kind:Kind,s:Side='w')=><Piece world={world} kind={kind} side={s}/>
  const hero = (mood:number)=><div className="r-hero"><Sun mood={mood}/></div>
  const talk = (text:string,mood=1)=><Talk mood={mood} text={text} voice={prefs.voice && save.sound}/>
  const box = (title:string,text='')=><div className="r-box"><b>{title}</b>{text}</div>
  const action = (label:string,icon:SymbolName,click:()=>void,go=false,disabled=false)=>
    <button className={'r-action'+(go?' go':'')} disabled={disabled} onClick={click}><Icon name={icon}/>{label}</button>
  const item = (label:string,image:ReactNode,click:()=>void,sub='',ok=false)=>
    <button key={label} className={'r-item'+(sub?'':' compact')} onClick={click}>
      <span className="r-icon">{image}</span><span>{label}{sub && <small>{sub}</small>}</span>
      <Icon name={ok?'check':'next'}/>
    </button>
  const board = (index=end)=>{
    const turn = log[index]
    const active = page==='play' || studying
    return <Board world={world} game={turn.game} flip={!studying && side==='b'}
      prefs={studying?{...prefs,moves:true,coords:true}:prefs} selected={active?selected:-1}
      targets={active?moves.filter(m=>m.from===selected && (!studying || !task.to || m.to===square(task.to))):[]}
      hint={active?hint:undefined} last={turn.move} before={log[index-1]?.game}
      animate={active && animate} mate={index===end && done?.kind==='mate'} tap={tap}/>
  }
  const promotion = <div className="r-tools">{pending.map(m=><button key={m.promo} onClick={()=>commit(m)}>
    {piece(m.promo!,game.side)}{names[m.promo!]}</button>)}</div>
  let title:string = titles[page]
  let body:ReactNode
  const draw = done?.winner==='draw'
  const result = draw?'Ничья!':duo?(done?.winner==='w'?'Победили белые!':'Победили чёрные!'):won?'Твоя победа!':'Лучик выиграл'
  const reason = done?.kind==='stalemate'?'Пат. Ходов нет, но король не под шахом.':done?.kind==='material'?'Мат поставить нельзя. Недостаточно фигур.':'Шах и мат!'
  switch(page) {
    case 'world':
      body=<>{talk('Привет! В каком королевстве сыграем?',0)}
        {worlds.map((name,i)=><button key={name} className={'r-world theme'+i}
          onClick={()=>{saveChess({...profile,world:i});setPage('mode')}}>
          <span className="r-land"><Piece world={i} kind="k"/><Piece world={i} kind="n" side="b"/></span>
          {name}<Icon name="next"/></button>)}</>
      break
    case 'mode':
      body=<>{hero(0)}{box('С кем сыграем?','Можно начать с короткого урока.')}
        {item('С Лучиком',piece('k','b'),()=>setPage('level'),'Против компьютера')}
        {item('Вдвоём',<>{piece('k')}{piece('k','b')}</>,()=>start(true,'w'),'На одном экране')}
        {item('Учимся играть',<Icon name="book"/>,()=>setPage('school'),'Правила и задания')}</>
      break
    case 'level':
      body=<>{hero(2)}{box('Выбери уровень','Как мне играть сегодня?')}
        {levels.map(([id,t,s,k])=>item(t,piece(k),()=>{setLevel(id);setPage('side')},s))}</>
      break
    case 'side':
      body=<>{hero(1)}{box('За кого играешь?','Белые ходят первыми.')}
        <div className="r-split">{(['w','b'] as const).map(s=>
          <button key={s} aria-pressed={choice===s} onClick={()=>setChoice(s)}>{piece('k',s)}{colors[s]}</button>)}</div>
        {action('Случайный цвет'+(choice==='random'?' ✓':''),'again',()=>setChoice('random'))}
        {action('Начать партию','play',()=>start(false,choice==='random'?Math.random()<.5?'w':'b':choice),true)}</>
      break
    case 'school':
    case 'special':
      body=<>{talk(page==='school'?'Давай знакомиться с фигурами! Выбери урок.':'Разберём шесть шахматных ситуаций.')}
        {lessons.map((l,i)=>(i<6)===(page==='school') && item(l.title,piece(l.pieces[l.from]),()=>study(i),'',profile.lessons.includes(i)))}
        {page==='school' && action('Особые ходы','book',()=>setPage('special'))}</>
      break
    case 'study':
      title=task.title
      body=<>{talk(solved?task.success??'Отлично! Ход сделан правильно.':pending.length?'Выбери новую фигуру для пешки.':notice||task.tip,solved?7:notice?6:1)}
        {board()}
        {pending.length?promotion:solved?<>{action('Повторить','again',()=>study(lesson))}
          {action(lesson===11?'К урокам':'Следующий урок','next',()=>lesson===11?setPage('school'):study(lesson+1),true)}</>:
          <>{box(task.to?'Цель — '+task.to:'Сделай ход',lesson===9?'Спаси короля от шаха.':'Выбери подсвеченную клетку.')}
          {action('К урокам','book',back)}</>}</>
      break
    case 'play': {
      const check = inCheck(game)
      const targets = moves.filter(m=>m.from===selected)
      const special = targets.find(m=>m.ep || m.castle || m.promo)
      const status = duo?'Ход '+(game.side==='w'?'белых':'чёрных'):ai?'Лучик думает…':'Твой ход!'
      const text = done?reason:pending.length?'Выбери, кем станет пешка.':hint?
        explain(game,hint) :
        notice || (check?ai?'Шах! Теперь мне нужно защитить короля.':'Шах! Защити короля.':special?.castle?'Для рокировки выбери '+squareName(special.to)+'. Ладья встанет рядом.':
        special?.ep?'Взятие на проходе доступно только сейчас.':special?.promo?'На последнем ряду пешка станет другой фигурой.':
        last?.castle?'Рокировка! Король и ладья сделали общий ход.':last?.ep?'Взятие на проходе!':last?.promo?'Пешка превратилась!':
        duo?status:ai?'Обдумываю свой ход…':'Ты играешь '+(side==='w'?'белыми.':'чёрными.')+' Выбери фигуру.')
      body=<>{talk(text,done?won?7:6:hint?3:notice?6:check?4:ai?2:last?.capture?5:1)}
        {board()}
        <div className="r-status">{piece('k',game.side)}{done?result:status}<small>{duo?'Вдвоём':levels.find(l=>l[0]===level)?.[1]}</small></div>
        {pending.length?promotion:done?action('Итоги партии','cup',()=>setPage('result'),true):
          <div className="r-tools">{action('Помощь','hint',help,false,ai)}
          {action('Отмена','again',undo,false,!canUndo)}
          {action('Ходы','book',()=>setPage('history'))}
          {action('Пауза','pause',()=>setPage('pause'))}</div>}</>
      break
    }
    case 'history':
      body=<>{talk(end?'Выбери ход, чтобы увидеть позицию на доске.':'Здесь появятся ходы партии.',2)}
        <div className="r-log" ref={scroll}>
          {log.map(({move:m},i)=>m && <button key={i} onClick={()=>{setReview(i);setPage('review')}}>
            {Math.ceil(i/2)}. {piece(m.kind,log[i-1].game.side)}{colors[log[i-1].game.side]} <span>{notation(m)}</span></button>)}</div>
        {!done && action('Отменить ход','again',undo,false,!canUndo)}
        {action(done?'К итогам':'К доске','play',back,true)}</>
      break
    case 'review':
      body=<>{box(review?'Ход '+review:'Начало партии',review?notation(log[review].move!):'')}{board(review)}
        <div className="r-split">{action('Назад','back',()=>setReview(review-1),false,!review)}
        {action('Вперёд','next',()=>setReview(review+1),false,review===end)}</div>
        {action('История ходов','book',back,true)}</>
      break
    case 'settings': {
      const toggle = (label:string,value:boolean,click:()=>void)=><button key={label} role="switch" aria-checked={value}
        className="r-item compact" onClick={click}>{label}<i/></button>
      body=<>{talk('Выбери, что поможет тебе во время партии.')}
        {!save.sound && toggle('Звук приложения',false,toggleSound)}
        {(Object.keys(settings) as (keyof Preferences)[]).map(k=>toggle(settings[k],prefs[k],()=>{
          saveChess({...profile,prefs:{...prefs,[k]:!prefs[k]}})
        }))}
        {action('Готово','check',back,true)}</>
      break
    }
    case 'pause':
    case 'exit':
    case 'restart':
      body=<><div className="r-under" inert>{board()}</div><div className="r-modal">
        {hero(page==='pause'?0:2)}
        {page==='pause'?<>{box('Пауза',game.side==='w'?'Ход белых':'Ход чёрных')}
          {action('Продолжить','play',back,true)}{action('Настройки','gear',openSettings)}
          {action('Начать заново','again',()=>setPage('restart'))}{action('Выйти в меню','home',()=>setPage('exit'))}</>:
          <>{box(page==='exit'?'Выйти из игры?':'Начать заново?','Текущая партия не сохранится.')}
          {action('Вернуться к партии','play',()=>setPage('play'),true)}
          {page==='exit'?action('Выйти в меню','home',()=>setPage('world')):action('Начать заново','again',()=>start(duo,side))}</>}
      </div></>
      break
    case 'result':
      title=draw?'Ничья':duo?'Игра вдвоём':won?'Победа!':'Конец партии'
      body=<>{hero(draw?5:won?7:6)}
        {box(result,reason+(draw?'':won?' Отличная партия!':' Давай попробуем ещё!'))}
        <div className="r-medal">{won?<><Icon name="star"/><Icon name="cup"/><Icon name="star"/></>:<>{piece('k')}{piece('k','b')}</>}</div>
        {action(duo?'Поменяться цветами':'Сыграть ещё','again',()=>start(duo,duo?side==='w'?'b':'w':side),true)}
        {action('Посмотреть ходы','book',()=>setPage('history'))}
        {action('В меню','home',()=>setPage('world'))}</>
      break
  }
  return <div ref={root} className={'rc theme'+world+(prefs.motion?'':' still')} data-page={page}>
    <article>
      <header><button aria-label="Назад" onClick={back}><Icon name="back"/></button>
        <span>{title}</span>
        {page==='settings'?<button aria-label="Готово" onClick={back}><Icon name="check"/></button>:
          <button aria-label="Настройки" onClick={openSettings}><Icon name="gear"/></button>}
      </header>
      <div className="r-sub">{worlds[world]} королевство</div>
      <div className="r-stack">{body}</div>
    </article>
  </div>
}
