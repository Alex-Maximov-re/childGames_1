import {Children,useEffect,useMemo,useRef,useState,type ReactNode} from 'react'
import {getBackgroundMusic} from '../background-music'
import {progressKey} from '../catalog'
import {useSave} from '../save'
import {playGood,playWin} from '../sound'
import type {GameProps} from '../types'
import {advance,completed,count,ending,finish,initial,last,levels,medals,moves,replay,worlds,type Data,type Match,type Move,type Position} from './checkers'
import {study,lessons,topics,firstGame} from './checkersSchool'
import {Board,Button,Hero,Icon,Piece,Sun,Talk,type SymbolName} from './CheckersBoard'
import {CheckersTurn} from './CheckersTurn'
import './checkers.css'

type Page='menu'|'world'|'level'|'size'|'side'|'duo'|'school'|'topics'|'tasks'|'study'|'play'|'pause'|'resume'|'settings'|'draw'|'result'|'review'|'medals'|'stats'|'replace'|'restart'
const labels=['Ромашки','Божьи коровки','Зефирки','Шоколадки','Снежинки','Пингвинята','Звёздочки','Планеты']
const tips=['Учимся вместе','Защищаю свои шашки','Планирую комбинации','Готовлю ловушки']
const icons:SymbolName[]=['play','check','star','stats','king','two','cup','star','hint','book','check','cup','home','king','stats','cup']
function theme(i:number){
  const [ink,rim,tile,cream]=['#84501f #f7bd65 #75a952 #fff2ce','#893e50 #eea179 #ad6d56 #ffebc5','#205596 #88dbff #5093d0 #e9faff','#48348d #b48aff #7653bf #cde1ff'][i].split(' ')
  return {'--ink':ink,'--rim':rim,'--tile':tile,'--cream':cream,'--x':i%2*100+'%','--y':Math.floor(i/2)*100+'%',
    '--row':[0,33.2,66.8,100][i]+'%','--top':['0%','2.9%','3.7%','4.6%'][i],
    '--gem':'"'+['✿','♥','❄','★'][i]+'"','--jewel':['#fffde6','#ff3972','#aef6ff','#9355ff'][i],
    '--particle':'"'+['✿','♥','❄','✦'][i]+'"'} as React.CSSProperties
}
function tabs(list:string[],current:number,select:(i:number)=>void){
  return <div className="tabs">{list.map((t,i)=><button key={i} aria-pressed={i===current} className={'tab '+(i===current?'sel':'')} onClick={()=>select(i)}>{t}</button>)}</div>
}
function choices(list:string[],pics:ReactNode[],sub:string[],selected:number,select:(i:number)=>void){
  return list.map((name,i)=><button key={name} onClick={()=>select(i)} className={'choice '+(selected===i?'on':'')} aria-pressed={selected===i}>
    {pics[i]}<span><b>{name}</b><span className="sub">{sub[i]}</span></span><span className="tick"/></button>)
}
function tiles(n:number,done:number[],select:(i:number)=>void){
  const next=Array.from({length:n},(_,i)=>i).find(i=>!done.includes(i))
  return <div className="tiles">{Array.from({length:n},(_,i)=><button key={i} onClick={()=>select(i)}
    className={'tile '+(done.includes(i)?'ok':i===next?'now':'')}>{i+1}<span>{done.includes(i)?'✓':i===next?'Играть':''}</span></button>)}</div>
}
function toggle(label:string,on:boolean,click:()=>void){
  return <button role="switch" aria-checked={on} className="item" onClick={click}>{label}<span className={'toggle '+(on?'y':'')}/></button>
}
function scores(rows:[string,number][]){
  return <div className="scores">{rows.map(([t,v])=><div key={t}><b>{v}</b>{t}</div>)}</div>
}
function track(value:number,total:number){
  return <div className="track"><div style={{width:(total?100*value/total:0)+'%'}}/></div>
}
function box(...children:ReactNode[]){return <div className="box">{Children.toArray(children)}</div>}
function h(text:string){return <h3>{text}</h3>}
function go(text:string,click:()=>void,icon:SymbolName='next'){return <Button color="green" icon={icon} click={click}>{text}</Button>}
function tag(text:string){return <span className="pill">{text}</span>}

export function CheckersGame({age,onExit}:GameProps){
  const {save,saveCheckers,record,toggleSound}=useSave()
  const key=age==='y5'||age==='y6'||age==='y79'?age:'y10'
  const d=save.checkers[key],prefs=d.prefs,w=d.world
  const update=(patch:Partial<Data>)=>saveCheckers(key,{...d,...patch})
  const [page,setPage]=useState<Page>('menu')
  const [from,setFrom]=useState<Page>('menu')
  const [replaceFrom,setReplaceFrom]=useState<Page>('menu')
  const [world,setWorld]=useState(w)
  const [level,setLevel]=useState(key==='y10'?2:key==='y79'?1:0)
  const [n,setSize]=useState(key==='y5'||key==='y6'?6:8)
  const [side,setSide]=useState(0)
  const [rotate,setRotate]=useState(true)
  const [goal,setGoal]=useState(1)
  const [round,setRound]=useState<Match>({level,n,side:1,rotate,goal,paths:[],duo:false,assisted:false,scores:[0,0],training:false})
  const [result,setResult]=useState(0)
  const [earned,setEarned]=useState<number[]>([])
  const [review,setReview]=useState(0)
  const [reviewingLive,setReviewingLive]=useState(false)
  const [lesson,setLesson]=useState(false)
  const [index,setIndex]=useState(0)
  const [group,setGroup]=useState(0)
  const [step,setStep]=useState(0)
  const [reply,setReply]=useState<Position|null>(null)
  const [done,setDone]=useState<Position|null>(null)
  const [badgePage,setBadgePage]=useState(0)
  const [badge,setBadge]=useState(-1)
  const [notice,setNotice]=useState('')
  const [pending,setPending]=useState<Match|null>(null)
  const scroll=useRef<HTMLDivElement>(null)
  const history=useMemo(()=>replay(round),[round.n,round.paths])
  const g=history[history.length-1],duo=round.duo,first=round.side===1,playerOne=round.side===g.turn
  const computer=!duo&&!playerOne
  const flip=duo?round.rotate?g.turn<0:!first:!first
  const exercise=useMemo(()=>study(index,lesson),[index,lesson])
  const backStudy=()=>setPage(lesson?'school':'tasks')
  const talk=(text:string,mood=1)=><Talk text={text} mood={mood} voice={prefs.voice}/>
  const menu=()=>setPage('menu')
  const link=(text:string,p:Page,icon:SymbolName,color='')=><Button color={color} icon={icon} click={()=>setPage(p)}>{text}</Button>
  const togglePref=(k:keyof Omit<typeof prefs,'speed'>,label:string)=>toggle(label,prefs[k],()=>update({prefs:{...prefs,[k]:!prefs[k]}}))
  useEffect(()=>{
    getBackgroundMusic()?.muteForGame(!prefs.music)
    return ()=>getBackgroundMusic()?.muteForGame(false)
  },[prefs.music])
  useEffect(()=>{scroll.current?.scrollTo(0,0)},[page,step])
  function openStudy(isLesson:boolean,id:number){
    if(isLesson&&id===11){start(false,true);return}
    setLesson(isLesson);setIndex(id);setDone(null);setReply(null);setStep(t=>t+1);setPage('study')
  }
  function solve(m:Move){
    const pos=reply??exercise.position
    const next=m.path.length===1?pos:advance(pos,m)
    if(!lesson&&group===7&&!reply){
      const replies=moves(next)
      setReply(advance(next,replies[Math.floor(Math.random()*replies.length)]))
      return
    }
    setDone(next)
    const after=completed(d,lesson,index)
    saveCheckers(key,after)
    record(progressKey(key,'checkers'),after.tasks.length===48?3:after.lessons.length>=6?2:1)
    if(prefs.effects)playGood()
  }
  function resume(m:Match){
    setRound(m);update({saved:m});setNotice('');setStep(t=>t+1);setPage('play')
  }
  function start(two:boolean,training=false){
    const m:Match={n:training?6:n,level:training?0:level,side:training?1:side===2?(Math.random()<.5?1:-1):side===0?1:-1,
      duo:two,rotate,goal:two?goal:1,scores:[0,0],training,paths:[],assisted:false}
    if(d.saved?.paths.length){setPending(m);setReplaceFrom(page);setPage('replace')}
    else resume(m)
  }
  function end(m:Match,outcome:number){
    const after=finish(d,m,outcome)
    saveCheckers(key,after)
    setEarned(after.badges.filter(i=>!d.badges.includes(i)))
    record(progressKey(key,'checkers'),outcome===m.side?3:!outcome?2:1)
    if(prefs.effects)(outcome===m.side||duo?playWin:playGood)()
    const scores=m.scores.slice()
    if(outcome)scores[outcome===m.side?0:1]++
    setRound({...m,scores});setResult(outcome);setPage('result')
  }
  function play(m:Move){
    const next=advance(g,m)
    const after={...round,partial:undefined,paths:[...round.paths,m.path]}
    const out=ending([...history,next])
    if(out!==null){end(after,out);return}
    const crown=Math.abs(g.board[m.path[0]])===1&&Math.abs(next.board[last(m.path)])===2
    setNotice(crown?(computer?'У Лучика дамка!':'Новая дамка!'):m.takes.length>1?'Отличная комбинация!':'')
    setRound(after);update({saved:after})
  }
  function undo(){
    const after={...round,assisted:true,paths:round.paths.slice(0,duo?-1:-2)}
    setNotice('');setRound(after);update({saved:after})
  }
  function help(){
    if(!round.assisted){const after={...round,assisted:true};setRound(after);update({saved:after})}
  }
  let title='Шашки',body:ReactNode,back:()=>void=menu
  const pause=()=>setPage('pause')
  const totals=d.wins+d.losses+d.draws
  const resumePos=useMemo(()=>d.saved?replay(d.saved).at(-1):null,[d.saved?.paths])
  switch(page){
    case 'menu':
      back=onExit
      body=<><Hero mood={0}/>{go('Играть с Лучиком',()=>{setSide(0);setPage('level')},'play')}
        <Button icon="two" click={()=>{setSide(0);setPage('duo')}}>Играть вдвоём</Button>
        <div className="buttons">{link('Школа','school','book')}{link('Задачки','topics','hint')}</div>
        <Button icon="star" color="gold" click={()=>{setWorld(w);setPage('world')}}>Выбрать мир</Button>
        <div className="buttons">{link('Награды','medals','cup')}{link('Статистика','stats','stats')}</div>
        {d.saved&&link('Продолжить партию','resume','again')}</>
      break
    case 'world':
      title='Выбери мир'
      body=<>{worlds.map((t,i)=><button key={i} style={theme(i)} className={'world w'+i+(i===world?' on':'')} aria-pressed={world===i} onClick={()=>setWorld(i)}>
        <span className="scape"/><Sun mood={0}/><b>{t}</b></button>)}{go('Выбрать',()=>{update({world});menu()},'check')}</>
      break
    case 'level':
      title='Сложность'
      body=<>{talk('Выбери, как мне играть. Начнём с простых ходов?',2)}
        {box(choices(levels,[0,1,2,7].map(m=><Sun mood={m}/>),tips,level,setLevel))}
        {go('Дальше',()=>setPage('size'))}</>
      break
    case 'size':
      title='Размер доски';back=()=>setPage('level')
      body=<>{talk('На маленькой доске меньше шашек. Попробуем?')}
        {box(choices(['6 × 6','8 × 8'],[6,8].map(x=><Board position={initial(x)} mini="tiny"/>),['По 6 шашек','По 12 шашек'],n===6?0:1,i=>setSize(i?8:6)),<p>Выбирай размер перед каждой партией.</p>)}
        {go('Выбрать сторону',()=>setPage('side'))}</>
      break
    case 'side':
      title='Твоя сторона';back=()=>setPage('size')
      body=<>{talk('Светлые ходят первыми. Кем хочешь играть?',0)}
        {box(choices([...labels.slice(w*2,w*2+2),'Наугад'],[<Piece v={1}/>,<Piece v={-1}/>,<Icon name="again"/>],['Светлые шашки','Тёмные шашки','Пусть решит случай'],side,setSide),tag(n+' × '+n+' · '+levels[level]))}
        {go('Начать партию',()=>start(false),'play')}</>
      break
    case 'duo':
      title='Игра вдвоём'
      body=<><Hero mood={0} men/>{box(h('Кто играет первым?'),tabs(['Игрок 1','Игрок 2'],side,setSide),
        <p>Первый ход у светлых шашек</p>,tabs(['6 × 6','8 × 8'],n===6?0:1,i=>setSize(i?8:6)),
        toggle('Поворачивать доску',rotate,()=>setRotate(!rotate)),<p>Сколько побед нужно?</p>,tabs(['1','3','5'],(goal-1)/2,i=>setGoal(i*2+1)))}
        {go('Играть',()=>start(true),'play')}</>
      break
    case 'school':{
      title='Школа шашек'
      const next=lessons.findIndex((_,i)=>!d.lessons.includes(i))
      const id=next<0?0:next
      body=<>{talk(id===11?firstGame:next<0?'Все уроки пройдены! Можно повторить любой.':'Следующий урок — «'+lessons[id]+'».',next<0?7:1)}
        {box(h('Уроки · '+d.lessons.length+' из 12'),track(d.lessons.length,12),tiles(12,d.lessons,i=>openStudy(true,i)))}
        {go(lessons[id],()=>openStudy(true,id),'play')}</>
      break
    }
    case 'topics':
      title='Задачки'
      body=<>{talk('Решено '+d.tasks.length+' из 48 задач. Какую тему выберем?',3)}
        <div className="group">{topics.map((t,i)=><button key={i} className="box" onClick={()=>{setGroup(i);setPage('tasks')}}>
          <div className="pair"><Piece v={i===4||i===5?2:i%2?-1:1}/></div>{t}<p>{d.tasks.filter(x=>Math.floor(x/6)===i).length} из 6</p></button>)}</div></>
      break
    case 'tasks':{
      title=topics[group];back=()=>setPage('topics')
      const solved=d.tasks.filter(x=>Math.floor(x/6)===group).map(x=>x%6)
      const id=[0,1,2,3,4,5].find(i=>!solved.includes(i))??0
      body=<><Hero mood={3} men/>{box(h('Задачи · '+solved.length+' из 6'),track(solved.length,6),tiles(6,solved,i=>openStudy(false,group*6+i)),<p>Можно выбрать любую задачу</p>)}
        {go('Начать задачу '+(id+1),()=>openStudy(false,group*6+id),'play')}</>
      break
    }
    case 'study':{
      title=lesson?'Урок '+(index+1):'Задача '+(index%6+1)+' из 6'
      back=backStudy
      const pos=reply??exercise.position
      const solution=reply?moves(reply).find(m=>!moves(advance(reply,m)).length)!.path:exercise.path
      const next=lesson?index<11:index%6<5
      body=done?<>{talk('Отлично! '+(lesson?'Урок пройден.':'Задача решена!'),5)}
        <Board position={{board:done.board,turn:1}} won/>
        {go(next?'Дальше':lesson?'Все уроки':'К задачам',next?()=>openStudy(lesson,index+1):backStudy)}
        <Button icon="again" click={()=>openStudy(lesson,index)}>Повторить</Button></>:
        <CheckersTurn key={step+':'+!!reply} position={pos} prefs={prefs} flip={false} computer={false} level={0}
          top="Лучик" bottom="Ты" lesson={lesson} first={lesson&&index===0} goal={solution}
          point={!lesson&&!group?last(solution):undefined}
          prompt={reply?'Теперь заверши партию одним ходом.':exercise.prompt}
          onMove={solve} reset={()=>openStudy(lesson,index)}/>
      break
    }
    case 'play':{
      title=round.training?'Урок 12':duo?'Счёт '+round.scores.join(' : '):'Шашки'
      back=pause
      const bottom=flip===first?'Игрок 2':'Игрок 1'
      body=<><div className="ck-caption">{worlds[w]} · {round.n} × {round.n}</div>
        <CheckersTurn key={step+':'+round.paths.length} position={g} prefs={prefs} flip={flip} computer={computer}
          level={round.level} previous={round.paths.at(-1)} top={duo?(bottom==='Игрок 1'?'Игрок 2':'Игрок 1'):'Лучик'}
          bottom={duo?bottom:'Ты'} hintUsed={help} onMove={play} pause={pause}
          partialPath={round.partial} onPartial={partial=>{
            const after={...round,partial}
            setRound(after);update({saved:after})
          }}
          notice={notice} undo={round.paths.length>=(duo?1:2)?undo:undefined}/>
        </>
      break
    }
    case 'pause':
      title='Пауза';back=()=>setPage('play')
      body=<><Board position={g} flip={flip}/>
        {box(h('Партия на паузе'),<p>{duo?'До '+round.goal+' · '+round.scores.join(' : '):levels[round.level]} · {round.n} × {round.n}</p>,
          <div className="pair"><Piece v={1}/>{count(g.board,1)} — {count(g.board,-1)}<Piece v={-1}/></div>,
          go('Продолжить',back,'play'),
          round.paths.length>0&&<Button icon="book" click={()=>{setReviewingLive(true);setReview(round.paths.length);setPage('review')}}>История ходов</Button>,
          link('Начать заново','restart','again'),duo&&link('Предложить ничью','draw','two'),link('Сохранить и выйти','menu','home'))}</>
      break
    case 'draw':
      title='Ничья?';back=pause
      body=<><Hero mood={2}/>{box(h('Завершить партию вничью?'),<p>Передай устройство сопернику для ответа.</p>)}
        {go('Согласен',()=>end(round,0),'check')}{link('Продолжить игру','play','play')}</>
      break
    case 'replace':
    case 'restart':
      title='Новая партия';back=page==='restart'?pause:()=>setPage(replaceFrom)
      body=<><Hero mood={2}/>{box(h('Начать сначала?'),<p>Текущая партия будет заменена новой.</p>)}
        {go('Начать заново',()=>resume(page==='restart'?{...round,partial:undefined,paths:[],assisted:false}:pending!),'again')}
        <Button click={back}>Отмена</Button></>
      break
    case 'resume':{
      title='Снова в игре'
      const m=d.saved!
      body=<>{talk('Я сохранил партию. Продолжим?',0)}
        {box(h(worlds[w]),<Board mini="mini" position={resumePos!} flip={m.duo&&m.rotate?resumePos!.turn<0:m.side===-1}/>,
          tag((m.duo?'Вдвоём':levels[m.level])+' · '+m.n+' × '+m.n+' · '+count(resumePos!.board,1)+' на '+count(resumePos!.board,-1)))}
        {go('Продолжить',()=>resume(m),'play')}{link('Новая партия','level','again')}</>
      break
    }
    case 'settings':
      title='Настройки';back=()=>setPage(from)
      body=<>{box(h('Звук'),!save.sound&&toggle('Звук приложения',false,toggleSound),togglePref('effects','Звуки игры'),togglePref('voice','Голос Лучика'),togglePref('music','Фоновая музыка'))}
        {box(h('Во время партии'),togglePref('targets','Показывать ходы'),togglePref('danger','Выделять угрозы'),togglePref('previous','Последний ход'),
          <p>Скорость анимации</p>,tabs(['Медленно','Обычно','Быстро'],prefs.speed,speed=>update({prefs:{...prefs,speed}})))}
        {go('Готово',back,'check')}</>
      break
    case 'result':{
      title='Итоги партии'
      const win=result===round.side,series=duo&&Math.max(...round.scores)<round.goal
      const who=win?'Игрок 1':'Игрок 2'
      const headline=!result?'Ничья!':duo?who+' победил!':win?'Победа!':'Хорошая игра!'
      const text=duo?'Счёт '+round.scores.join(' : ')+(series?'':' · Серия завершена'):!result?'Равные силы':win?'Ты выиграл партию!':'В этот раз выиграл Лучик'
      const kings=history.slice(1).filter((pos,j)=>history[j].turn===round.side&&
        pos.board.filter(v=>v===round.side*2).length>history[j].board.filter(v=>v===round.side*2).length).length
      body=<><Hero mood={!result?5:win||duo?7:6}/><div className="loud">{headline}</div>
        {box(h(text),duo&&<p>Результаты игрока 1</p>,scores([['Ходов',round.paths.length],['Дамок',kings],['Взято',count(history[0].board,-round.side)-count(g.board,-round.side)]]),
          earned.length>0?<p>Получено · {earned.map(i=>medals[i][0]).join(', ')}</p>:null)}
        {go(series?'Следующая партия':'Сыграть ещё',()=>resume({...round,partial:undefined,training:false,paths:[],assisted:false,scores:series?round.scores:[0,0],side:duo?-round.side:round.side}),'again')}
        <Button icon="play" click={()=>{setReviewingLive(false);setReview(0);setPage('review')}}>Посмотреть партию</Button>
        {(round.training||(!duo&&result&&!win))?link('В школу шашек','school','book'):null}
        {link('В меню','menu','home')}</>
      break
    }
    case 'review':
      title='Обзор партии';back=()=>setPage(reviewingLive?'pause':'result')
      body=<>{talk(review?'Ход '+review+' из '+round.paths.length:'Начало партии',2)}
        <Board position={history[review]} previous={round.paths[review-1]}/>
        <div className="buttons"><Button disabled={!review} click={()=>setReview(review-1)}>Назад</Button>
          <Button disabled={review===round.paths.length} click={()=>setReview(review+1)}>Вперёд</Button></div>
        <input aria-label="Номер хода" type="range" min="0" max={round.paths.length} value={review} onChange={e=>setReview(+e.target.value)}/></>
      break
    case 'medals':
      title='Награды'
      body=<>{talk(badge<0?'Выбери медаль, чтобы узнать, как её получить.':medals[badge][1]+(d.badges.includes(badge)?' · Получено!':''),7)}
        {box(h('Коллекция · '+d.badges.length+' из 16'),track(d.badges.length,16),
          <div className="tiles badges">{medals.map(([name],i)=>Math.floor(i/8)===badgePage&&
            <button className={'tile '+(d.badges.includes(i)?'ok':'')} key={i} onClick={()=>setBadge(i)}>
              <span className="medal"><Icon name={icons[i]}/></span>{name}</button>)}</div>)}
        {go(badgePage?'Предыдущие':'Следующие',()=>{setBadge(-1);setBadgePage(1-badgePage)},badgePage?'back':'next')}</>
      break
    case 'stats':
      title='Статистика'
      body=<>{box(h('Сыграно партий · '+totals),scores([['Победы',d.wins],['Ничьи',d.draws],['Поражения',d.losses]]),track(d.wins,totals),
        <p>В режиме вдвоём учитывается игрок 1</p>,<div className="item">Лучшая серия {tag(String(d.best))}</div>,
        <div className="item">Получено дамок {tag(String(d.kings))}</div>)}
        {box(h('Обучение'),<div className="item">Уроки {tag(d.lessons.length+' из 12')}</div>,track(d.lessons.length,12),
          <div className="item">Задачки {tag(d.tasks.length+' из 48')}</div>,track(d.tasks.length,48))}
        {link('Продолжить учиться','school','book','green')}</>
      break
  }
  const action=page==='play'?'pause':page==='medals'?'stats':page==='stats'?'cup':page==='settings'?'check':'gear'
  return <div ref={scroll} className={'ck w'+w+' ck-'+page+(page==='pause'?' dim':'')} style={theme(w)}>
    <div className="scape"/>
    <article>
      <header><button aria-label="Назад" onClick={back}><Icon name="back"/></button>{title}
        <button aria-label={({pause:'Пауза',stats:'Статистика',cup:'Награды',check:'Готово',gear:'Настройки'})[action]}
          onClick={()=>{if(action==='check')back();else if(action==='pause')pause();else if(action==='stats')setPage('stats');else if(action==='cup')setPage('medals');else{setFrom(page);setPage('settings')}}}><Icon name={action}/></button>
      </header>
      {body}
    </article>
  </div>
}
