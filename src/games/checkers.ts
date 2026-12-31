// Positive pieces move up the board. Magnitude two denotes a flying king.
export type Position = { board: number[], turn: number }
export type Move = { path: number[], takes: number[] }
export const levels = ['Новичок','Ученик','Знаток','Мастер']
export const worlds = ['Солнечная полянка','Сладкая страна','Снежное королевство','Космическое путешествие']
export const count = (b:number[], side:number) => b.filter(v=>v*side>0).length
export const last = (a:number[]) => a[a.length-1]
export const same = (a:number[],b:number[]) => a.length===b.length && a.every((v,i)=>v===b[i])
export const starts = (m:Move,p:number[]) => p.every((v,i)=>m.path[i]===v)
export function initial(n:number):Position {
  return {turn:1,board:Array.from({length:n*n},(_,i)=>{
    const y=Math.floor(i/n)
    return (y+i)%2===0 ? 0 : y<n/2-1 ? -1 : y>n/2 ? 1 : 0
  })}
}
function crown(v:number,i:number,n:number){
  return (v===1&&i<n)||(v===-1&&i>=n*n-n) ? v*2 : v
}

export function moves({board,turn}:Position):Move[]{
  const n=Math.sqrt(board.length), captures:Move[]=[], quiet:Move[]=[]
  // During a series only the attacking piece moves. Captured pieces block
  // further jumps through their squares until the entire turn ends.
  function visit(path:number[],takes:number[],piece:number){
    const from=last(path), king=Math.abs(piece)===2
    let extended=false
    for(const dy of [-1,1]) for(const dx of [-1,1]){
      let victim=-1
      for(let x=from%n+dx,y=Math.floor(from/n)+dy;x>=0&&y>=0&&x<n&&y<n;x+=dx,y+=dy){
        const i=y*n+x,v=i===path[0]?0:board[i]
        if(v){
          if(v*turn>0||victim>=0||takes.includes(i)) break
          victim=i
        }else if(victim>=0){
          extended=true
          visit([...path,i],[...takes,victim],crown(piece,i,n))
          if(!king)break
        }else{
          if(!takes.length&&(king||dy===-turn)) quiet.push({path:[from,i],takes:[]})
          if(!king)break
        }
      }
    }
    if(takes.length&&!extended) captures.push({path,takes})
  }
  board.forEach((v,i)=>{if(v*turn>0)visit([i],[],v)})
  return captures.length?captures:quiet
}

export function advance(g:Position,m:Move):Position{
  const board=g.board.slice()
  let v=board[m.path[0]]
  board[m.path[0]]=0
  for(const i of m.path.slice(1))v=crown(v,i,Math.sqrt(board.length))
  for(const i of m.takes)board[i]=0
  board[last(m.path)]=v
  return {board,turn:-g.turn}
}

export function ending(history:Position[]):number|null{
  const g=history[history.length-1]
  if(!moves(g).length)return -g.turn
  let repeats=0,kingOnly=true,unchanged=true,threeAgainstOne=true
  const size=g.board.filter(Boolean).length
  const kings=g.board.filter(v=>Math.abs(v)===2).length
  for(let i=history.length-1;i>=0;i--){
    const b=history[i].board, elapsed=history.length-1-i
    if(b.filter(Boolean).length!==size)break
    if(history[i].turn===g.turn&&same(b,g.board)&&++repeats===3)return 0
    if(b.some((v,j)=>v!==g.board[j]&&Math.abs(v)===1))kingOnly=false
    if(b.filter(v=>Math.abs(v)===2).length!==kings)unchanged=false
    if(![2,-2].some(v=>b.filter(p=>p===v).length>=3&&b.includes(-v)&&count(b,-Math.sign(v))===1))threeAgainstOne=false
    if(threeAgainstOne&&elapsed>=30)return 0
    if(kingOnly&&unchanged&&elapsed>=30)return 0
    if(unchanged&&b.includes(2)&&b.includes(-2)&&elapsed>=(size<=3?10:size<=5?60:120))return 0
  }
  return null
}

function evaluate(g:Position){
  const n=Math.sqrt(g.board.length)
  return g.board.reduce((s,v,i)=>{
    if(!v)return s
    const y=Math.floor(i/n), x=i%n
    const center=Math.min(x,n-1-x,y,n-1-y)
    return s+Math.sign(v)*g.turn*(Math.abs(v)===2?320+center*6:100+(v>0?n-y-1:y)*5+center*2)
  },0)
}

// Iterative deepening keeps a complete shallower result on slow devices.
export function choose(g:Position,level:number){
  const options=moves(g)
  if(options.length<=1||!level)return options[Math.floor(Math.random()*options.length)]
  const deadline=performance.now()+[0,25,85,200][level]
  let nodes=0,stop=false
  function search(pos:Position,depth:number,alpha:number,beta:number):number{
    if((++nodes&127)===0&&performance.now()>deadline)stop=true
    if(stop)return 0
    const legal=moves(pos)
    if(!legal.length)return -10000-depth
    if(depth<=0&&(!legal[0].takes.length||depth<=-3||level===1))return evaluate(pos)
    let score=-Infinity
    for(const m of legal){
      score=Math.max(score,-search(advance(pos,m),depth-1,-beta,-alpha))
      alpha=Math.max(alpha,score)
      if(alpha>=beta||stop)break
    }
    return score
  }
  let best=options[0]
  for(let depth=1;depth<=[0,2,4,8][level];depth++){
    const ranked=options.map(m=>({m,score:-search(advance(g,m),depth-1,-Infinity,Infinity)+Math.random()*(level===1?32:1)}))
    if(stop)break
    ranked.sort((a,b)=>b.score-a.score)
    best=ranked[0].m
    options.splice(0,options.length,...ranked.map(x=>x.m))
  }
  return best
}

export type Match={
  partial?: number[]
  n:number,level:number,side:number,duo:boolean,rotate:boolean,goal:number,
  scores:number[],paths:number[][],assisted:boolean,training:boolean
}
export function replay(match:Match){
  const history=[initial(match.n)]
  for(const path of match.paths){
    const g=history[history.length-1]
    const m=moves(g).find(m=>same(m.path,path))
    if(!m)throw Error('Недопустимый ход')
    history.push(advance(g,m))
  }
  return history
}
function restore(m?:Match|null){
  if(!m||![6,8].includes(m.n)||![1,-1].includes(m.side)||![1,3,5].includes(m.goal)||
    ![0,1,2,3].includes(m.level)||!Array.isArray(m.scores)||m.scores.length!==2||
    !m.scores.every(x=>Number.isInteger(x)&&x>=0&&x<m.goal)||
    ![m.rotate,m.training,m.assisted,m.duo].every(x=>typeof x==='boolean')||
    !Array.isArray(m.paths)||m.paths.length>3000||!m.paths.every(p=>Array.isArray(p)&&p.length<=13))return null
  try{
    const history=replay(m)
    if(m.partial){
      const path=m.partial
      if(!Array.isArray(path)||path.length<2||path.length>12||
        !moves(history[history.length-1]).some(move=>starts(move,path)&&move.path.length>path.length))return null
    }
    return ending(history)===null?m:null
  }catch{return null}
}
export const medals=[
 ['Первый шаг','Сделай первый ход'],['Меткий прыжок','Возьми шашку'],['Двойной прыжок','Возьми две подряд'],
 ['Тройной прыжок','Возьми три подряд'],['Первая корона','Получи дамку'],['Команда дамок','Собери три дамки'],
 ['Первая победа','Победи в партии'],['Защитник','Победи без потерь'],['Самостоятельный','Победи без помощи'],
 ['Выпускник','Пройди 12 уроков'],['Юный мыслитель','Реши 12 задач'],['Стратег','Реши 48 задач'],
 ['Путешественник','Сыграй во всех мирах'],['Чемпион','Победи мастера'],['Серия побед','Выиграй 5 раз подряд'],['Гроссмейстер','Выиграй 50 раз'],
]
export const defaultPrefs={effects:true,voice:true,music:true,targets:true,danger:false,previous:true,speed:1}
export type Data={
  world:number,prefs:typeof defaultPrefs,saved:Match|null,lessons:number[],tasks:number[],badges:number[],
  visited:number[],wins:number,losses:number,draws:number,streak:number,best:number,kings:number
}
export function cleanCheckers(raw?:Partial<Data>):Data{
  const num=(v=0,max=10000000)=>Number.isInteger(v)&&v>=0&&v<=max?v:0
  const list=(a:number[]|undefined,n:number)=>Array.isArray(a)?Array.from(new Set(a.filter(i=>Number.isInteger(i)&&i>=0&&i<n))):[]
  const prefs={...defaultPrefs}
  if(raw?.prefs)for(const key of ['effects','voice','music','targets','danger','previous'] as const){
    if(typeof raw.prefs[key]==='boolean')prefs[key]=raw.prefs[key]
  }
  prefs.speed=[0,1,2].includes(raw?.prefs?.speed??-1)?raw!.prefs!.speed:1
  return {prefs,world:num(raw?.world,3),saved:restore(raw?.saved),lessons:list(raw?.lessons,12),tasks:list(raw?.tasks,48),
    badges:list(raw?.badges,16),visited:list(raw?.visited,4),wins:num(raw?.wins),losses:num(raw?.losses),
    draws:num(raw?.draws),streak:num(raw?.streak),best:num(raw?.best),kings:num(raw?.kings)}
}
export function profiles(raw?:Record<string,Data>){
  return {y5:cleanCheckers(raw?.y5),y6:cleanCheckers(raw?.y6),y79:cleanCheckers(raw?.y79),y10:cleanCheckers(raw?.y10)}
}
export function unique(a:number[],x:number){return a.includes(x)?a:[...a,x]}
export function completed(data:Data,lesson:boolean,index:number){
  const key=lesson?'lessons':'tasks'
  const d={...data,[key]:unique(data[key],index)}
  if(d.lessons.length===12)d.badges=unique(d.badges,9)
  if(d.tasks.length>=12)d.badges=unique(d.badges,10)
  if(d.tasks.length===48)d.badges=unique(d.badges,11)
  return d
}
export function finish(data:Data,match:Match,result:number){
  const d={...data,saved:null,visited:unique(data.visited,data.world)}
  const win=result===match.side
  if(!result)d.draws++
  else if(win)d.wins++
  else d.losses++
  d.streak=win?d.streak+1:0
  d.best=Math.max(d.best,d.streak)
  const history=replay(match)
  const final=history[history.length-1]
  function award(id:number){d.badges=unique(d.badges,id)}
  for(let i=1;i<history.length;i++){
    const g=history[i-1]
    if(g.turn!==match.side)continue
    award(0)
    const takes=count(g.board,-g.turn)-count(history[i].board,-g.turn)
    for(let k=1;k<=Math.min(3,takes);k++)award(k)
    const kings=(p:Position)=>p.board.filter(v=>v===2*g.turn).length
    if(kings(history[i])>kings(g)){d.kings++;award(4)}
    if(kings(history[i])>=3)award(5)
  }
  if(win){
    award(6)
    if(count(final.board,match.side)===count(history[0].board,match.side))award(7)
    if(!match.assisted)award(8)
    if(!match.duo&&match.level===3)award(13)
  }
  if(d.visited.length===4)award(12)
  if(d.best>=5)award(14)
  if(d.wins>=50)award(15)
  return match.training?completed(d,true,11):d
}
