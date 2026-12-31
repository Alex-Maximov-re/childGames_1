import { useEffect, useState, type ReactNode } from 'react'
import { progressKey } from '../catalog'
import { useSave } from '../save'
import { playBad, playGood, playTap, playWin } from '../sound'
import type { GameProps } from '../types'
import { Stars, useSpeak } from '../ui'
import { afloat, fill, levels, medals, progress, sizes, summary, water, worlds,
  type Battle, type SeaEvent, type Water } from './sea'
import { exercise, lessons, topics } from './seaSchool'
import { art, Board, Boat, Header, Placement, Sun } from './SeaBoard'
import { SeaFight } from './SeaFight'
import { useAmbience } from './SeaEffects'
import './sea.css'

const modes=['С Лучиком','Вдвоём','Морская академия','Морские задания']
const captions=['Три уровня сложности','На одном телефоне','10 уроков','30 головоломок']
const areas=['Маленькая бухта','Большое море','Открытый океан']
const descriptions=['Часто стреляет наугад','Ищет корабль рядом с попаданием','Просчитывает, где поместится корабль']
const iconNames=['Два капитана','Учебник','Карта','Матрос','Капитан','Адмирал','Кубок','Сундук','Компас']

function Icon({id}:{id:number}){
  return <span aria-label={iconNames[id]} className={'picto p'+id} style={{backgroundImage:art('icons'),
    backgroundPosition:id%3*50+'% '+(id>5?98:id>2?47:0)+'%'}}/>
}
function Card({icon,title,text,click}:{icon:ReactNode;title:string;text:string;click:()=>void}){
  return <button className="card" onClick={click}>{icon}<span>{title}<small>{text}</small></span><b>›</b></button>
}
function Stats({rows}:{rows:[string,string|number][]}){
  return <div className="paper">{rows.map(([label,value])=>
    <div key={label} className="kpi">{label}<b>{value}</b></div>)}</div>
}

function School({lesson,index,world,back,pass,advance}:{lesson:boolean;index:number;world:number;back:()=>void;pass:()=>void;advance:()=>void}){
  const task=exercise(lesson,index)
  const [hint,show]=useState(false)
  const [answer,set]=useState(-1)
  const [wrong,miss]=useState(false)
  const done=answer>=0
  const prompt=done?'Верно!':wrong?'Попробуй ещё раз':task.text
  useSpeak(prompt)
  const board=task.board
  if(done){
    if(task.ship) board.ships.push({...task.ship,start:answer})
    else if(task.rotate) board.ships[0].vertical=true
    else if(task.solution) for(const i of task.solution) board.marks[i]='sunk'
    else if(!task.orientation && !board.ships.length) board.marks[answer]='hit'
  }
  function tap(i:number) {
    if(done) return
    if(!task.answers.includes(i)){
      miss(true)
      playBad()
      return
    }
    set(i)
    playGood()
    pass()
  }
  return <>
    <Header back={back} mood={done?2:wrong?6:3}/>
    <h1>{lesson?'Морская академия':'Морские задания'}</h1>
    <div className="status">{index+1} из {lesson?10:30} · {task.title}</div>
    <Board world={world} board={board} select={task.rotate||task.orientation||done?undefined:tap}
      axis={task.axis} hint={!done&&!task.orientation&&(hint||task.axis!=null)?task.answers[0]:undefined}/>
    <div className="paper" role="status">{prompt}
      {task.ship&&!done && <Boat world={world} len={task.ship.len}/>}
    </div>
    {done?<button className="wide tag gold" onClick={advance}>{!lesson&&index===29?'К заданиям':'Дальше →'}</button>:
      task.rotate?<button className="wide tag gold" onClick={()=>tap(14)}>↻ Повернуть</button>:
      task.orientation?<footer>{['Горизонтально','Вертикально'].map((text,i)=>
        <button key={text} className="tag" onClick={()=>tap(i)}>{text}</button>)}</footer>:
      <button className="wide tag gold" onClick={()=>{show(true);miss(false);playTap()}}>💡 Подсказка</button>}
  </>
}

type Page='menu'|'world'|'size'|'level'|'format'|'place'|'handoff'|'fight'|'finish'|'badges'|'stats'|'list'|'school'|'replace'|'leave'

export function SeaGame({age,onExit,next}:GameProps) {
  const {save,recordSea,record}=useSave()
  const data=save.sea[age==='y79'?'y79':'y10']
  const [page,go]=useState<Page>('menu')
  const [mode,setMode]=useState(0)
  const [world,setWorld]=useState(0)
  const [n,setN]=useState(age==='y79'?6:10)
  const [level,setLevel]=useState(0)
  const [index,step]=useState(0)
  const [game,update]=useState<Battle>()
  const [first,storeFirst]=useState<Water>()
  const [series,setSeries]=useState(false)
  const [score,points]=useState([0,0])
  const [earned,notify]=useState<number[]>([])
  const [badge,focus]=useState(0)
  const [previous,remember]=useState<Page>('menu')
  const duo=mode===1,lesson=mode===2
  const starter=series?(score[0]+score[1])%2:0
  const over=series&&score.includes(3)
  const completed=lesson?data.learned:data.solved
  const total=lesson?10:30
  const theme=['menu','world','badges','stats'].includes(page)?0:world
  useAmbience(world,save.sound && (page==='place'||page==='fight'))
  const winner=game && !afloat(game.boards[1]).length?0:1
  const result=game && summary(game.boards[duo?1-winner:1])
  const boardSize=game?.boards[0].ships.length??0
  const reward=duo||winner===0?3:result&&result.sunk*2>=boardSize?2:1
  useEffect(()=>{window.scrollTo(0,0)},[page,index])
  useSpeak(page==='menu'?'Привет, капитан!':page==='finish'?(winner===0||duo?'Отличная победа, капитан!':'Ещё немного, капитан!'):
    page==='handoff'?'Передай телефон игроку '+((game?.turn??1)+1):'')

  function recordEvent(event:SeaEvent){
    const fresh=progress(data,event).badges.filter(i=>!data.badges.includes(i))
    if(fresh.length) notify(a=>[...a,...fresh])
    recordSea(age,event)
  }
  function menu(){
    update(undefined)
    storeFirst(undefined)
    go('menu')
  }
  function back(){
    if(page==='menu') return onExit()
    if(duo && ['fight','place','handoff'].includes(page)){
      remember(page)
      go('leave')
      return
    }
    if(page==='fight') return menu()
    if(page==='finish') return lesson?go('list'):menu()
    const route:Partial<Record<Page,Page>>={
      size:'world',level:'size',format:'size',list:'world',school:'list',place:lesson?'list':'level',
      replace:'level',stats:'badges',leave:previous,
    }
    go(route[page]??'menu')
  }
  function startRound(){
    storeFirst(undefined)
    update(undefined)
    notify([])
    go('place')
  }
  function learn(i:number){
    step(i)
    if(lesson&&i===9){setN(6);setLevel(0);startRound()}
    else go('school')
  }
  function place(own:Water){
    if(duo&&!first){
      storeFirst(own)
      go('handoff')
      return
    }
    const battle={world,n,level,boards:first?[first,own]:[own,water(n,fill(n)!)],turn:starter,streak:0,best:0}
    update(battle)
    storeFirst(undefined)
    if(mode===0) recordEvent({kind:'save',game:battle})
    go(duo && starter===0?'handoff':'fight')
  }
  function commit(g:Battle){
    update(g)
    if(g.boards.every(b=>afloat(b).length)){
      if(mode===0) recordEvent({kind:'save',game:g})
      if(duo && game?.turn!==g.turn) go('handoff')
      return
    }
    const won=!afloat(g.boards[1]).length
    const stars=duo||won?3:summary(g.boards[1]).sunk*2>=g.boards[1].ships.length?2:1
    recordEvent({kind:duo?'duo':lesson?'graduate':'solo',game:g})
    record(progressKey(age,'ships'),stars)
    if(duo) points(score.map((s,i)=>s+Number(i===(won?0:1))))
    if(duo||won) playWin()
    else playGood()
    go('finish')
  }
  function resume(g:Battle){
    setMode(0);setSeries(false);setWorld(g.world);setN(g.n);setLevel(g.level)
    notify([]);update(g);go('fight')
  }
  return <main className={'naval t'+theme} style={{backgroundImage:art('worlds'),'--mascot':art('sun'+theme)} as React.CSSProperties}>
    <div className={'naval-panel n-'+page}>
      {!['fight','school','place','handoff','leave'].includes(page) && <Header back={back} mood={page==='finish'?reward===3?5:6:page==='badges'?7:0}/>}
      {page==='menu' && <>
        <h1>Морской бой</h1>
        {data.saved?<button className="status gold" onClick={()=>resume(data.saved!)}>▶ Продолжить · {worlds[data.saved.world]}</button>:
          <div className="status">Как будем играть?</div>}
        {modes.map((text,i)=><Card key={text} title={text} text={captions[i]} icon={i?<Icon id={i-1}/>:<Sun m={2}/>}
          click={()=>{setMode(i);setSeries(false);points([0,0]);go('world')}}/>)}
        <button className="tag wide gold" onClick={()=>go('badges')}><Icon id={6}/>Награды и статистика</button>
      </>}
      {page==='world' && <>
        <h1>Выбери мир</h1><div className="status">Куда отправимся?</div>
        <div className="pair">{worlds.map((title,i)=><button className="world" key={title}
          onClick={()=>{setWorld(i);go(mode>=2?'list':'size')}}>
          <div className="land" style={{backgroundImage:art('worlds'),backgroundPosition:i%2*100+'% '+(i<2?5:71)+'%',
            '--mascot':art('sun'+i)} as React.CSSProperties}><Sun m={1}/><Boat world={i} len={3} unit="14cqw"/></div>
          {title}
        </button>)}</div>
      </>}
      {page==='size' && <>
        <h1>Размер поля</h1><div className="status">Сколько кораблей в игре?</div>
        {sizes.map((size,i)=><Card key={size} title={size+' × '+size}
          text={areas[i]+' · '+[5,7,10][i]+' кораблей'+(size===(age==='y79'?6:10)?' ★':'')}
          icon={<div className="sample" style={{gridTemplateColumns:'repeat('+size+',1fr)'}}>
            {Array.from({length:size*size},(_,k)=><i key={k} className={[size+1,size+2,size+3,size*3+4,size*4+4,size*4+1].includes(k)?'filled':''}/>)}
          </div>} click={()=>{setN(size);go(duo?'format':'level')}}/>)}
      </>}
      {page==='level' && <>
        <h1>Игра с Лучиком</h1><div className="status">Выбери сложность</div>
        {levels.map((text,i)=><Card key={text} title={text} text={descriptions[i]} icon={<Icon id={3+i}/>}
          click={()=>{setLevel(i);if(data.saved) go('replace');else startRound()}}/>)}
      </>}
      {page==='replace' && <>
        <h1>Новая партия?</h1>
        <div className="paper">Когда начнётся новый бой, он заменит сохранённую партию.</div>
        <button className="tag wide gold" onClick={()=>resume(data.saved!)}>Продолжить прежнюю</button>
        <button className="tag wide" onClick={startRound}>Расставить новый флот</button>
      </>}
      {page==='format' && <>
        <h1>Игра вдвоём</h1><div className="hero"><Icon id={0}/></div>
        {['Одна партия','До трёх побед'].map((text,i)=><Card key={text} title={text} icon={<Icon id={i?6:8}/>}
          text={i?'Первый ход по очереди':'Потопи весь флот соперника'} click={()=>{setSeries(!!i);startRound()}}/>)}
      </>}
      {page==='place' && <Placement n={n} world={world} player={duo?'Флот игрока '+(first?2:1):''} start={place} back={back}/>}
      {page==='handoff' && <>
        <h1>Смена капитана</h1>
        {series && <div className="status">Счёт {score.join(' : ')}</div>}
        <div className="hero"><Sun m={2}/></div>
        <div className="paper">Передай телефон игроку {(game?.turn??1)+1}<small>Оба поля скрыты. Открой своё поле, когда телефон будет у тебя.</small></div>
        <button className="tag wide gold" onClick={()=>go(game?'fight':'place')}>Я игрок {(game?.turn??1)+1} · Открыть</button>
        <button className="tag wide" onClick={back}>Завершить игру</button>
      </>}
      {page==='leave' && <>
        <h1>Завершить игру?</h1>
        <div className="paper">Партия вдвоём не сохранится.</div>
        <button className="tag wide gold" onClick={back}>Продолжить</button>
        <button className="tag wide" onClick={menu}>В меню</button>
      </>}
      {page==='fight' && game && <SeaFight game={game} duo={duo} back={back} commit={commit}/>}

      {page==='finish' && result && <>
        <h1>{duo?'Игрок '+(winner+1)+' победил!':winner?'Лучик победил':'Победа!'}</h1>
        <div className="hero"><Sun m={reward===3?7:6}/>
          {reward===3 && <div className="salute" aria-hidden="true">
            {world===1?<Icon id={7}/>:['🐬','','🐧','🚀'][world]}
            <span>✦</span><span>✦</span><span>✦</span>
          </div>}
        </div>
        <div className="status"><Stars value={reward} xl/></div>
        <div className="paper">{series?(over?'Итог серии ':'Счёт ')+score.join(' : '):reward===3?'Отлично, капитан!':'Ещё немного, капитан!'}</div>
        <Stats rows={[[duo?'Потоплено победителем':'Потоплено кораблей',result.sunk+' из '+boardSize],['Точность',result.accuracy+'%'],['Выстрелов',result.count]]}/>
        {earned.length>0&&<div className="paper">🏅 {earned.map(i=>medals[i][1]).join(' · ')}</div>}
        <button className="tag wide gold" onClick={()=>{if(over||!series) points([0,0]);startRound()}}>
          {series?over?'Новая серия':'Следующая партия':'Ещё раз'}</button>
        <footer><button className="tag" onClick={back}>{lesson?'К урокам':'В меню'}</button>
          {next && <button className="tag" onClick={next.onGo}>{next.title} →</button>}</footer>
      </>}
      {page==='list' && <>
        <h1>{modes[mode]}</h1>
        <div className="status">Пройдено {completed.length} из {total}</div>
        <div className={lesson?'lessons':'topics'}>
          {lesson?lessons.map((text,i)=><button key={text} className={'tag '+(completed.includes(i)?'done':'')} onClick={()=>learn(i)}>
            {i+1}. {text}{completed.includes(i)?' ✓':''}</button>):
            topics.map((text,j)=><div className="topic" key={text}>{text}
              <div>{Array.from({length:5},(_,k)=>{
                const i=j*5+k
                return <button key={i} className={'coin '+(completed.includes(i)?'done':'')} onClick={()=>learn(i)}>{i+1}</button>
              })}</div>
            </div>)}
        </div>
        <button className="tag wide gold" onClick={()=>learn(Math.max(0,Array.from({length:total},(_,i)=>i).findIndex(i=>!completed.includes(i))))}>
          {completed.length===total?'Сначала':completed.length?'Продолжить':'Начать'}</button>
      </>}
      {page==='school' && <School key={index} lesson={lesson} index={index} world={world} back={back}
        pass={()=>recordEvent({kind:lesson?'lesson':'task',index})}
        advance={()=>index===total-1?go('list'):learn(index+1)}/>}
      {page==='badges' && <>
        <h1>Мои награды</h1><div className="status">Получено {data.badges.length} из 12</div>
        <div className="badges">{medals.map(([icon,name],i)=><button key={name}
          aria-pressed={i===badge} className={'badge '+(data.badges.includes(i)?'':'locked')} onClick={()=>focus(i)}>
          <i>{icon}</i>{name}
        </button>)}</div>
        <div className="paper">{medals[badge][2]}</div>
        <button className="tag wide gold" onClick={()=>go('stats')}>Статистика →</button>
      </>}
      {page==='stats' && <>
        <h1>Статистика</h1><div className="status">Партии с Лучиком</div>
        <Stats rows={[[ 'Сыграно партий',data.won+data.lost],['Победы',data.won],['Поражения',data.lost],
          ['Точность',data.shots?Math.round(100*data.hits/data.shots)+'%':'—'],['Потоплено кораблей',data.sunk]]}/>
        {[data.learned,data.solved].map((a,i)=><div className="paper" key={i}>
          {modes[2+i]} · {a.length} из {i?30:10}<progress max={i?30:10} value={a.length}/>
        </div>)}
        <button className="tag wide gold" onClick={back}>Мои награды</button>
      </>}
    </div>
  </main>
}
