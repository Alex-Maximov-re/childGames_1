import { useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { SoundButton } from '../SoundButton'
import { playBad, playTap } from '../sound'
import { useSpeak } from '../ui'
import { allowed, cells, coord, decks, dock, fill, letters, names, water, type Ship, type Water } from './sea'
import { Splash, type Flash } from './SeaEffects'

export const art=(name:string)=>'url('+import.meta.env.BASE_URL+'images/sea/'+name+'.png)'
const rect=[[[750,112,289,236],[45,55,667,310],[12,12,1060,352]],[[758,415,302,265],[20,402,720,310],[8,384,1076,346]],[[755,785,292,235],[28,730,712,316],[16,731,1055,342]],[[750,1110,310,285],[40,1080,685,335],[19,1080,1051,364]]]
const flagship=[[4,7,1240,300],[5,315,1245,296],[5,618,1241,299],[5,926,1245,322]]

export function Sun({m=0}:{m?:number}) {
  return <span aria-hidden="true" className="sun" style={{backgroundPosition:m%4*100/3+'% '+(m<4?0:100)+'%'}}/>
}

export function Header({back,mood=0,repeat}:{back:()=>void;mood?:number;repeat?:()=>void}) {
  return <header>
    <button className="coin" aria-label="Назад" onClick={back}>←</button>
    <div className="logo"><Sun m={mood}/>Лучик</div>
    <SoundButton/>
    {repeat && <button className="coin" aria-label="Начать заново" onClick={repeat}>↻</button>}
  </header>
}

export function Boat({world,len,unit='7cqw',ship,n=6,marks=[],state='',hidden=false}:{
  world:number;len:number;unit?:string;ship?:Ship;n?:number;marks?:Water['marks'];state?:string;hidden?:boolean
}) {
  const [a,b,c,d]=len===4?flagship[world]:rect[world][len-1]
  const W=len===4?1254:1086,H=len===4?1254:1448
  const indices=ship?decks(ship,n):[]
  const sunk=ship && marks[ship.start]==='sunk'
  const damaged=indices.filter(i=>marks[i]==='hit')
  if(hidden && !sunk) return null
  const style=ship?{width:len*100/n+'%',left:ship.start%n*100/n+'%',top:Math.floor(ship.start/n)*100/n+'%'}:
    {width:'calc('+unit+' * '+len+')'}
  return <span className={'boat '+state+(ship?.vertical?' rot':'')+(sunk?' s5':'')} aria-hidden="true"
    style={{...style,'--len':len} as CSSProperties & {'--len':number}}>
    <i style={{backgroundImage:art(len===4?'big':len===3?'ships':'small'),
      backgroundSize:W*100/c+'% '+H*100/d+'%',backgroundPosition:100*a/(W-c)+'% '+100*b/(H-d)+'%'}}/>
    {indices.map((i,j)=>(marks[i]==='hit'||marks[i]==='sunk') &&
      <b key={i} className="dmg" style={{left:(j+.24)*100/len+'%'}}>×</b>)}
    {damaged.length>1 && <span className="smoke" style={{left:(indices.indexOf(damaged[0])+.45)*100/len+'%'}}/>}
  </span>
}

type BoardProps={
  world:number; board:Water; hidden?:boolean; mini?:boolean; hint?:number; aim?:number; axis?:number
  flash?:Flash; select?:(i:number)=>void; selected?:number; preview?:number[]; valid?:boolean
  grab?:(e:PointerEvent<HTMLButtonElement>,i:number)=>void
}

export function Board({world,board,hidden,mini,hint,aim,axis,flash,select,selected,preview,valid,grab}:BoardProps) {
  const {ships,marks}=board
  const n=Math.sqrt(marks.length)
  const labels=(v:boolean)=><div className={'axis'+(v?' v':'')}>
    {Array.from({length:n},(_,i)=><span key={i}
      className={axis!=null && (v?Math.floor(axis/n):axis%n)===i?'lit':''}>{v?letters[i]:i+1}</span>)}
  </div>
  return <div className={mini?'mini':'frame'} style={{'--n':n} as CSSProperties}>
    {!mini && <>{labels(false)}{labels(true)}</>}
    <div className="grid">
      {cells(n).map(i=>{
        const mark=marks[i]
        const index=hidden?-1:ships.findIndex(s=>decks(s,n).includes(i))
        const type=preview?.includes(i)?valid?'ok':'bad':aim===i?'aim':hint===i?'hint':
          index===selected?'selected':
          index>=0 && mark!=='miss'?'':mark || ''
        const label=mark?({hit:'попадание',miss:'промах',sunk:'потоплен',block:'закрыта'})[mark]:
          index>=0?names[world][ships[index].len-1]:hint===i?'подсказка':'свободна'
        return select ? <button key={i} data-cell={i} aria-label={coord(i,n)+', '+label}
          disabled={!!mark} className={'box '+type} onPointerDown={e=>grab?.(e,i)} onClick={()=>select(i)}/> :
          <span key={i} className={'box '+type}/>
      })}
      {ships.map((s,i)=>s.start>=0 && <Boat key={i} ship={s} world={world} len={s.len}
        state={selected===i?'s1':''} n={n} marks={marks} hidden={hidden}/>)}
      {flash && <Splash world={world} n={n} flash={flash}/>}
    </div>
  </div>
}

type Drag={index:number;offset:number;x:number;y:number;pointer:number}
export function Placement({world,n,player,start,back}:{world:number;n:number;player:string;start:(w:Water)=>void;back:()=>void}) {
  const [ships,set]=useState(()=>dock(n))
  const [index,choose]=useState(0)
  const [note,say]=useState('')
  const [zoom,enlarge]=useState(false)
  const [ghost,move]=useState<{x:number;y:number;start:number}|null>(null)
  const ref=useRef<HTMLDivElement>(null)
  const drag=useRef<Drag|null>(null)
  const suppress=useRef(false)
  const selected=ships[index]
  const count=ships.filter(s=>s.start>=0).length
  const ready=count===ships.length
  const candidate=ghost && selected?{...selected,start:ghost.start}:null
  useSpeak(note || (ready?'Флот готов к отплытию!':'Выбери корабль и нажми на поле или перетащи его.'))
  function change(list:Ship[],i=-1) {
    set(list)
    choose(i)
    say('')
    playTap()
  }
  function reject(message:string) {
    say(message)
    playBad()
  }
  function put(i:number,start:number) {
    const next={...ships[i],start}
    if(!allowed(ships,i,next,n)) return reject('Оставь зазор и проверь края поля')
    change(ships.map((s,k)=>k===i?next:s),i)
  }
  function rotate(i:number) {
    const s=ships[i]
    if(!s || s.len===1) return
    const next={...s,vertical:!s.vertical}
    if(s.start>=0 && !allowed(ships,i,next,n)) return reject('Здесь мало места для поворота')
    change(ships.map((v,k)=>k===i?next:v),i)
    say(next.vertical?'Носом вниз':'Носом вправо')
  }
  function tap(i:number) {
    if(suppress.current) return
    const j=ships.findIndex(s=>decks(s,n).includes(i))
    if(j>=0){
      if(j===index) rotate(j)
      else {choose(j);say('Выбери новое место')}
    } else if(selected) put(index,i)
    else say('Сначала выбери корабль')
  }
  function grab(e:PointerEvent<HTMLButtonElement>,i:number,offset=0) {
    if(i<0 || !e.isPrimary) return
    drag.current={index:i,offset,x:e.clientX,y:e.clientY,pointer:e.pointerId}
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function location(e:PointerEvent,d:Drag) {
    const box=ref.current!.querySelector('.grid')!.getBoundingClientRect()
    const x=Math.floor((e.clientX-box.left)*n/box.width)
    const y=Math.floor((e.clientY-box.top)*n/box.height)
    if(x<0||x>=n||y<0||y>=n) return -1
    if(!ships[d.index].vertical && x<d.offset) return -2
    return y*n+x-d.offset*(ships[d.index].vertical?n:1)
  }
  function clear(){drag.current=null;move(null)}
  return <>
    <Header back={back} repeat={()=>change(dock(n),0)}/>
    <h1>{player || 'Расставь корабли'}</h1>
    <div className="status" role="status">{note || 'На поле '+count+' из '+ships.length}</div>
    <div className="work" ref={ref} onPointerCancel={clear} onPointerMove={e=>{
      const d=drag.current
      if(!d || d.pointer!==e.pointerId || (!ghost && Math.hypot(e.clientX-d.x,e.clientY-d.y)<6)) return
      choose(d.index)
      move({x:e.clientX,y:e.clientY,start:location(e,d)})
    }} onPointerUp={e=>{
      const d=drag.current
      if(!d || d.pointer!==e.pointerId) return
      if(ghost || Math.hypot(e.clientX-d.x,e.clientY-d.y)>=6){
        suppress.current=true
        window.setTimeout(()=>{suppress.current=false},0)
        const pos=location(e,d)
        if(pos===-1) change(ships.map((s,i)=>i===d.index?{...s,start:-1}:s),d.index)
        else put(d.index,pos)
      }
      clear()
    }}>
      <div className={zoom?'zoom':''}>
        <Board world={world} board={water(n,ships)} selected={index} select={tap}
          preview={candidate?decks(candidate,n):[]} valid={!!candidate&&allowed(ships,index,candidate,n)}
          grab={(e,i)=>{
            const k=ships.findIndex(s=>decks(s,n).includes(i))
            if(k>=0) grab(e,k,decks(ships[k],n).indexOf(i))
          }}/>
      </div>
      <div className="harbor">
        {[4,3,2,1].map(len=>{
          const pending=ships.flatMap((s,i)=>s.start<0 && s.len===len?[i]:[])
          const k=pending[0]
          return pending.length>0 && <button key={len} aria-label={names[world][len-1]} aria-pressed={index===k}
            onPointerDown={e=>grab(e,k)} onClick={()=>{if(!suppress.current){choose(k);say(ships[k].vertical?'Носом вниз':'Нажми на поле')}}}>
            <Boat len={len} world={world} unit="6.3cqw"/>× {pending.length}
          </button>
        })}
        {ready && 'Флот готов!'}
      </div>
    </div>
    {ghost && selected && <div className="ghostShip" style={{left:ghost.x,top:ghost.y}}>
      <Boat world={world} len={selected.len} state={selected.vertical?'vertical s2':'s2'} unit="32px"/>
    </div>}
    <div className="tools">
      <button onClick={()=>{
        const next=ready?fill(n):fill(n,ships)
        if(next) change(next)
        else reject('Переставь корабли или очисти поле')
      }}>{ready?'Перемешать':'Авто'}</button>
      <button disabled={!selected||selected.len===1} onClick={()=>rotate(index)}>Поворот</button>
      <button disabled={!selected||selected.start<0} onClick={()=>change(ships.map((s,k)=>k===index?{...s,start:-1}:s),index)}>В порт</button>
      <button aria-label="Изменить масштаб" onClick={()=>enlarge(!zoom)}>{zoom?'−':'＋'}</button>
    </div>
    <button className="tag wide gold" disabled={!ready} onClick={()=>start(water(n,ships))}>В бой!</button>
  </>
}
