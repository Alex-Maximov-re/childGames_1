import {useEffect,useMemo,useState} from 'react'
import {playBad,playGood,playNote,playTap,speak} from '../sound'
import {advance,choose,count,last,moves,starts,type Data,type Position,type Move} from './checkers'
import {Board,Button,Piece,Sun,Talk,type Flight} from './CheckersBoard'

type Props={
  position:Position, prefs:Data['prefs'], flip:boolean, computer:boolean, level:number,
  top:string,bottom:string,previous?:number[],prompt?:string,goal?:number[],point?:number,
  lesson?:boolean,first?:boolean,undo?:()=>void,hintUsed?:()=>void,onMove:(m:Move)=>void,
  pause?:()=>void,reset?:()=>void,notice?:string
  partialPath?:number[],onPartial?:(path:number[])=>void
}
export function CheckersTurn({position:g,prefs,flip,computer,level,top,bottom,previous,prompt,goal,point,
  lesson,first,undo,hintUsed,onMove,pause,reset,notice,partialPath,onPartial}:Props){
  const legal=useMemo(()=>moves(g),[g])
  const [path,setPath]=useState<number[]>(partialPath??[])
  const [plan,setPlan]=useState<number[]>([])
  const [wrong,setWrong]=useState(-1)
  const [help,setHelp]=useState(lesson?2:0)
  const [suggest,suggestMove]=useState<number[]>(goal??[])
  const [fly,setFly]=useState<Flight|null>(null)
  const [message,say]=useState(partialPath?'':notice||'')
  const [show,demo]=useState(false)
  const n=Math.sqrt(g.board.length),speed=[740,440,260][prefs.speed]
  const capture=!!legal[0]?.takes.length, chain=path.length>1
  const options=legal.filter(m=>starts(m,path)),selected=path.length?last(path):-1
  const partial=chain?{path,takes:options[0].takes.slice(0,path.length-1)}:null
  const display=partial?advance(g,partial):g
  if(partial)for(const i of partial.takes)display.board[i]=g.board[i]
  const active=chain?[selected]:[...new Set(legal.map(m=>m.path[0]))]
  const targets=path.length?options.map(m=>m.path[path.length]):[]
  const next=help>=2?suggest[path.length]:undefined
  const threats=prefs.danger&&!chain?moves({...g,turn:-g.turn}).flatMap(m=>m.takes):[]
  const player=flip?-1:1
  const turn=computer?'Лучик думает…':chain?'Продолжай этой же шашкой!':capture?'Нужно взять шашку!':
    bottom==='Ты'?'Твой ход!':'Ходит '+(player===g.turn?bottom:top)
  const text=message||((computer||chain)?turn:prompt||turn)
  const talk=prompt||wrong>=0||help>0
  useEffect(()=>{
    if(!talk&&prefs.voice)speak(text)
    return ()=>{if(!talk)window.speechSynthesis?.cancel()}
  },[text,prefs.voice,talk])
  function moveTo(i:number){
    const option=options.find(m=>m.path[path.length]===i)!
    const victim=option.takes[path.length-1]??-1
    const v=display.board[selected]
    const crowned=(v===1&&i<n)||(v===-1&&i>=n*n-n)
    setFly({from:selected,to:i,victim,crowned})
    if(prefs.effects)playNote(victim<0?390:580,speed/1500)
    setWrong(-1)
    say('')
  }
  // One animation per landing, including every leg of the computer's turn.
  useEffect(()=>{
    if(!computer&&!show)return
    if(fly)return
    const id=setTimeout(()=>{
      if(!path.length){
        const route=computer?choose(g,level).path:goal!
        setPlan(route)
        setPath([route[0]])
      }else moveTo(plan[path.length])
    },path.length?240:560)
    return ()=>clearTimeout(id)
  },[computer,show,fly,path,plan,g,level])
  useEffect(()=>{
    if(!fly)return
    const id=setTimeout(()=>{
      const extended=[...path,fly.to]
      const m=legal.find(m=>starts(m,extended))!
      if(prefs.effects){
        if(fly.crowned)playGood()
        else if(fly.victim>=0)playNote(810,.13)
        else playTap()
      }
      if(m.path.length===extended.length){
        if(show){demo(false);setPath([]);setFly(null);say('Теперь попробуй самостоятельно!');return}
        onMove(m)
      }else{
        setFly(null)
        setPath(extended)
        if(!show&&!computer)onPartial?.(extended)
        say(fly.crowned?'Теперь у тебя дамка! Продолжай взятие.':'Продолжай этой же шашкой!')
      }
    },speed)
    return ()=>clearTimeout(id)
  },[fly,speed])
  function mistake(i:number,text:string){
    setWrong(i);say(text)
    if(prefs.effects)playBad()
  }
  function tap(i:number){
    if(first){
      if((i+Math.floor(i/n))%2===1)onMove({path:[i],takes:[]})
      else mistake(i,'Это светлая клетка. Найди тёмную.')
      return
    }
    const route=[...path,i]
    if(!chain&&active.includes(i)){
      if(i===selected){setPath([]);setWrong(-1);say('');return}
      if(goal&&goal[0]!==i){mistake(i,'Попробуй другую шашку.');return}
      if(!goal){setHelp(0);suggestMove([])}
      if(prefs.effects)playTap()
      setPath([i]);setWrong(-1);say('')
      return
    }
    if(!path.length||!targets.includes(i)){
      mistake(i,chain?'Продолжай этой же шашкой!':capture?'Если можно взять шашку, нужно её взять.':
        selected<0?'Сначала выбери свою шашку.':'Выбери свободную клетку по диагонали.')
      return
    }
    if(goal&&route.some((v,j)=>v!==goal[j])){
      mistake(i,'Это допустимый ход, но у задачи другая цель. Попробуй ещё!')
      return
    }
    moveTo(i)
  }
  function hint(){
    hintUsed?.()
    if(first){say('Тёмная клетка есть в левом нижнем углу.');return}
    const route=goal??(chain?options[0]:choose(g,2)).path
    const stage=Math.min(3,help+1)
    if(!chain&&selected!==route[0])setPath([])
    suggestMove(route);setWrong(-1);setHelp(stage)
    if(stage===1)say(capture?'Поищи прыжок через чужую шашку.':'Посмотри, куда можно пойти по диагонали.')
    else if(stage===2)say('Посмотри на выделенную шашку.')
    else{
      if(!chain)setPath([route[0]])
      say('Нажми на клетку со стрелкой.')
    }
  }
  const busy=computer||!!fly||show
  const sideBar=(v:number,label:string)=><div className={'ck-side '+(g.turn===v?'current':'')}>
    {label==='Лучик'&&<Sun mood={computer?2:wrong>=0?6:help?3:chain?4:0}/>}
    {label}<Piece v={v}/><b>× {count(display.board,v)-(partial?.takes.length||0)*(v!==g.turn?1:0)}</b>
    {v===player&&!talk&&<strong role="status">{text}</strong>}
  </div>
  return <div className="ck-turn">
    <div className="ck-top">{talk?<Talk text={text} mood={wrong>=0?6:help?3:1} voice={prefs.voice}/>:sideBar(-player,top)}</div>
    <Board position={{board:display.board,turn:g.turn}} selected={selected} flip={flip} fly={fly} speed={speed}
      taken={partial?.takes} capture={capture} chain={chain} wrong={wrong}
      active={computer?[]:help>=2&&suggest.length?[chain?selected:suggest[0]]:prefs.targets||capture?active:[]}
      threats={threats} hint={path.length&&help>=2?next:point}
      targets={computer?[]:prefs.targets||capture||help?targets:[]}
      previous={prefs.previous?previous:undefined} onTap={busy?undefined:tap}/>
    <div className="ck-controls">
      {!prompt&&sideBar(player,bottom)}
      <div className="buttons">
        <Button icon="hint" disabled={busy} click={hint}>Подсказка</Button>
        {reset?<Button icon="again" click={reset}>Сначала</Button>:
          <Button icon="again" disabled={busy||chain||!undo} click={undo??(()=>{})}>Отмена</Button>}
        {pause&&<Button icon="pause" click={pause}>Пауза</Button>}
      </div>
      {goal&&!first&&<Button disabled={busy} icon="play" click={()=>{setPath([]);setWrong(-1);say('Смотри внимательно!');demo(true)}}>Показать пример</Button>}
    </div>
  </div>
}
