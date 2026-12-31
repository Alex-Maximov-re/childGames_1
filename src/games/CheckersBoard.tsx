import type {CSSProperties,ReactNode} from 'react'
import {useSpeak} from '../ui'
import {last,type Position} from './checkers'

const paths={back:'M19 7L10 16L19 25M10 16H26',play:'M10 5L27 16L10 27Z',next:'M13 7L22 16L13 25',check:'M5 16L12 23L27 8',home:'M3 15L16 4L29 15M7 13V28H13V19H19V28H25V13',gear:'M3 9H11M18 9H29M3 23H18M25 23H29M11 9a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0M18 23a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0',hint:'M12 22C12 18 7 18 7 12A9 9 0 1 1 25 12C25 18 20 18 20 22ZM14 27H18',cup:'M8 5H24V12Q24 21 16 21Q8 21 8 12ZM8 8H3Q3 16 9 16M24 8H29Q29 16 23 16M16 21V27M10 28H22',book:'M16 9Q10 5 3 7V25Q10 23 16 27Q22 23 29 25V7Q22 5 16 9V27',stats:'M6 26V17M16 26V6M26 26V12',star:'M16 3L20 12L30 13L22 20L25 29L16 24L7 29L10 20L2 13L12 12Z',again:'M5 14A11 11 0 1 1 6 22M4 5V15H14',two:'M3 26V23Q3 17 10 17Q17 17 17 23V26M5 10a5 5 0 1 0 10 0a5 5 0 1 0 -10 0M20 17Q29 16 29 26M20 5a5 5 0 1 1 0 10',king:'M5 22L3 8L10 14L16 5L22 14L29 8L27 22ZM6 27H26',sound:'M4 12H10L17 6V26L10 20H4ZM22 11Q26 16 22 21M26 6Q33 16 26 26', pause:'M10 6V26M22 6V26'}
export type SymbolName=keyof typeof paths
export function Icon({name}:{name:SymbolName}){
  return <svg viewBox="0 0 32 32" aria-hidden="true"><path d={paths[name]}/></svg>
}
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
