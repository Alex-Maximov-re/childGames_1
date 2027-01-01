import type {CSSProperties,ReactNode} from 'react'
import {useSpeak} from '../ui'
import {last,type Position} from './checkers'

import {Icon,type SymbolName} from './BoardIcon'
export {Icon,type SymbolName}
export function Button({children,icon,click,color='',disabled=false}:{children:ReactNode,icon?:SymbolName,click:()=>void,color?:string,disabled?:boolean}){
  return <button className={'btn '+color} disabled={disabled} onClick={click}>{icon&&<Icon name={icon}/>}{children}</button>
}
export function Sun({mood}:{mood:number}){
  return <span aria-hidden="true" className="sun" style={{backgroundPosition:(mood%4)*100/3+'% '+(mood>3?100:0)+'%'}}/>
}
export function Talk({text,mood=1,voice}:{text:string,mood?:number,voice:boolean}){
  useSpeak(voice?text:'')
  return <div className="talk" role="status"><Sun mood={mood}/>{text}</div>
}
export function Piece({v}:{v:number}){
  const k=(v<0?2:0)+(Math.abs(v)===2?1:0)
  return <span aria-hidden="true" className={'p '+(k%2?'king':'')} style={{'--col':k*100/3+'%'} as CSSProperties}/>
}
export function Hero({mood,men=false}:{mood:number,men?:boolean}){
  return <div className="hero"><Piece v={men?1:2}/><Sun mood={mood}/><Piece v={men?-1:-2}/></div>
}
export function coord(i:number,n:number){
  return 'АБВГДЕЖЗ'[i%n]+(n-Math.floor(i/n))
}
export type Flight={from:number,to:number,victim:number,crowned:boolean}
type BoardProps={
  position:Position,mini?:string,flip?:boolean,onTap?:(i:number)=>void,
  selected?:number,targets?:number[],capture?:boolean,chain?:boolean,
  hint?:number,wrong?:number,active?:number[],threats?:number[],taken?:number[],
  previous?:number[],fly?:Flight|null,speed?:number,won?:boolean
}
export function Board({position,mini='',flip,onTap,selected,targets=[],capture,chain,hint,wrong,active=[],threats=[],taken=[],previous=[],fly,speed,won}:BoardProps){
  const {board}=position,n=Math.sqrt(board.length)
  const index=(i:number)=>flip?board.length-1-i:i
  const path=selected!=null&&selected>=0?selected:active[0]
  return <div className={'board '+mini} style={{'--n':n,'--time':(speed||400)+'ms'} as CSSProperties}>
    <div className="grid">
      {board.map((_,j)=>{
        const i=index(j),v=board[i],dark=(i+Math.floor(i/n))%2===1
        const mark=i===wrong?'wrong':i===hint?'hint':targets.includes(i)?chain?'chain':capture?'jump':'dot':''
        const cls=['cell',dark?'dark':'',i===selected?'pick':previous.includes(i)?'recentCell':'',
          active.includes(i)?capture?'must':'ready':'',threats.includes(i)?'danger':'',taken.includes(i)?'taken':'',
          fly?.from===i?'fly':'',fly?.victim===i?'vanish':'',won&&v*position.turn>0?'cheer':''].join(' ')
        const content=<>{!!v&&<Piece v={v}/>}
          {mark&&<b className={'mark '+mark}>{mark==='wrong'?'×':mark==='dot'?'':(index(i)>index(path)?(index(i)%n>index(path)%n?'↘':'↙'):(index(i)%n>index(path)%n?'↗':'↖'))}</b>}
          {fly&&(fly.victim===i||(fly.to===i&&fly.crowned))&&<span className="spark"/>}</>
        if(mini)return <div key={i} className={cls}>{content}</div>
        const label=coord(i,n)+(v?(v>0?' светлая':' тёмная')+(Math.abs(v)===2?' дамка':' шашка'):'')+(mark?' '+(mark==='wrong'?'ошибка':'цель'):'')
        const style=fly?.from===i?{'--dx':(index(fly.to)%n-j%n)*100+'%','--dy':(Math.floor(index(fly.to)/n)-Math.floor(j/n))*100+'%'} as CSSProperties:undefined
        return <button key={i} className={cls} data-cell={i} style={style} aria-label={label}
          aria-pressed={i===selected} disabled={!onTap} onClick={()=>onTap?.(i)}>{content}</button>
      })}
    </div>
    {selected!=null&&selected>=0&&targets.length===1&&capture&&!fly&&<svg className="arc" viewBox="0 0 100 100">
      {(()=>{
        const xy=(v:number)=>[(index(v)%n+.5)*100/n,(Math.floor(index(v)/n)+.5)*100/n]
        const [x,y]=xy(selected),[a,b]=xy(last(targets))
        return <path d={'M'+x+' '+y+' Q'+x+' '+b+' '+a+' '+b}/>
      })()}
    </svg>}
  </div>
}
