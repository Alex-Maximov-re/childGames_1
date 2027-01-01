import type {CSSProperties} from 'react'
import { cx } from '../text'
import { inCheck, risky, squareName, type Game, type Kind, type Move, type Side } from './chess'
import type { Preferences } from './chessProfile'
import { names } from './chessSchool'

export const worlds = ['Солнечное','Сладкое','Ледяное','Звёздное']
export const colors = {w:'Белые', b:'Чёрные'}

// Offsets align the bases of all twelve pieces on the two 3×2 sheets per world.
const offset = [
  [[-7.42,2.34],[2.25,2.34],[9.57,2.34],[-7.42,0.59],[1.66,0.59],[9.28,0.59]],
  [[-10.94,0],[0.49,0],[11.91,0.59],[-10.64,-1.17],[0.2,-1.17],[11.91,-0.59]],
  [[-5.08,0],[0.2,0],[5.76,0.59],[-5.37,-0.59],[-0.1,-0.59],[6.05,0]],
  [[-6.54,0],[2.25,0],[10.45,0],[-7.13,-2.34],[1.95,-2.34],[10.16,-2.34]]
]
export function Piece({world,kind,side='w'}:{world:number,kind:Kind,side?:Side}) {
  const alt = 'qrb'.includes(kind)
  const col = (alt?'qrb':'knp').indexOf(kind)
  const row = side==='w'?0:1
  const x = alt ? ([[281,768,1238],[305,768,1221],[280,768,1255],[282,767,1229]][world][col]-256)/10.24 : col*50
  const y = alt ? ([[465,965],[485,997],[485,997],[486,996]][world][row]-488)/5.12 : row*100
  const [dx,dy] = alt ? [0,0] : offset[world][row*3+col]
  return <span aria-hidden="true" className={cx('royal',alt && 'extra',kind==='p' && 'pawn')} style={{
    backgroundImage:'url('+import.meta.env.BASE_URL+'images/chess/'+(alt?'n':'p')+world+'.png)',
    backgroundPosition:x+'% '+y+'%', transform:'translate('+dx+'%,'+dy+'%)'
  }}/>
}

type Props = {
  world:number, game:Game, flip:boolean, prefs:Preferences, selected:number, targets:Move[],
  hint?:Move, last?:Move, before?:Game, animate:boolean, mate:boolean, tap:(i:number)=>void
}
export function Board({world,game,flip,prefs,selected,targets,hint,last,before,animate,mate,tap}:Props) {
  const check = inCheck(game)
  const victim = last?.capture ? last.to+(last.ep?(game.side==='b'?-8:8):0) : -1
  const rook = last?.castle ? last.to+(last.castle==='K'?-1:1) : -1
  const direction = flip?-1:1
  return <div className="royal-frame"><div className="royal-grid">
    {Array.from({length:64},(_,pos)=>{
      const i = pos ^ (flip?7:56)
      const piece = game.board[i]
      const target = targets.find(m=>m.to===i)
      const risk = prefs.danger && target && risky(game,target)
      const checked = check && piece?.kind==='k' && piece.side===game.side
      const moving = animate && last && (last.to===i || rook===i)
      const from = last && rook===i ? last.from+(last.castle==='K'?3:-4) : last?.from ?? i
      const dx = (from%8-i%8)*direction
      const dy = ((i>>3)-(from>>3))*direction
      const ghost = animate && i===victim && before?.board[i]
      const name = squareName(i)
      const label = piece ? names[piece.kind]+(piece.side==='w'?' белых, ':' чёрных, ')+name : name
      return <button key={i} data-square={name} onClick={()=>tap(i)} aria-label={label}
        aria-pressed={i===selected}
        className={cx('rsq', (pos+(pos>>3))%2===1 && 'deep',
          (last?.from===i || last?.to===i) && 'recent', i===selected && 'chosen',
          !!risk && 'risk',checked && 'check',checked && mate && 'mate',
          !!target?.promo && 'gold',!!moving && 'moving', hint?.to===i && 'suggest')}>
        {prefs.coords && pos%8===0 && <b className="rank">{name[1]}</b>}
        {prefs.coords && pos>=56 && <b className="file">{name[0]}</b>}
        {ghost && <span className="vanish"><Piece world={world} {...ghost}/></span>}
        {piece && <span className={cx('figure',moving && 'fly',moving && last.promo && 'promoting')} style={moving?{
          '--dx':dx*100+'%','--dy':dy*100+'%','--arc':piece.kind==='n'||(last.castle && piece.kind==='k')?'-55%':'0%'
        } as CSSProperties:undefined}>
          {moving && last.promo && <Piece world={world} side={piece.side} kind="p"/>}
          <Piece world={world} {...piece}/>
        </span>}
        {target && prefs.moves && <i aria-hidden="true" className={target.capture?'ring':'point'}>{target.castle?'⇄':''}</i>}
        {hint?.to===i && <strong aria-hidden="true">➜</strong>}
        {moving && last.to===i && (last.capture || last.promo || mate) && <span className="burst" aria-hidden="true">{Array.from({length:8},(_,n)=><i key={n} style={{rotate:n*45+'deg'}}/>)}</span>}
      </button>
    })}
  </div></div>
}
