export const worlds = ['Солнечная бухта','Пиратские острова','Полярная экспедиция','Космический флот']
export const names = [['Катер','Патрульный корабль','Крейсер','Флагман'],['Шлюпка','Шхуна','Фрегат','Галеон'],['Моторная лодка','Научное судно','Ледокол','Большой ледокол'],['Истребитель','Корвет','Звёздный крейсер','Космический флагман']]
export const levels = ['Матрос','Капитан','Адмирал']
export const sizes = [6,8,10]
export const letters = 'АБВГДЕЖЗИК'
export const fleet: Record<number,number[]> = {
  6:[3,2,2,1,1], 8:[4,3,2,2,1,1,1], 10:[4,3,3,2,2,2,1,1,1,1],
}
export type Ship = { start:number; len:number; vertical:boolean }
export type Mark = 'miss'|'hit'|'sunk'|'block'|null
export type Water = { ships:Ship[]; marks:Mark[] }
export type Settings = { n:number; world:number; level:number }
export type Battle = Settings & { boards:Water[]; turn:number; streak:number; best:number }
export const cells = (n:number) => Array.from({length:n*n},(_,i)=>i)
export const coord = (i:number,n:number) => letters[Math.floor(i/n)]+(i%n+1)
export const dock = (n:number) => fleet[n].map(len=>({len,start:-1,vertical:false}))
export const water = (n:number,ships:Ship[]=[]):Water => ({ships,marks:Array(n*n).fill(null)})
export const decks = (s:Ship,n:number) => s.start<0 ? [] :
  Array.from({length:s.len},(_,i)=>s.start+i*(s.vertical?n:1))
export function fits(s:Ship,n:number) {
  return Number.isInteger(s.start) && s.start>=0 && s.start<n*n &&
    (s.vertical ? Math.floor(s.start/n) : s.start%n)+s.len<=n
}

function around(i:number,n:number) {
  const list:number[] = []
  const x=i%n, y=Math.floor(i/n)
  for(let r=Math.max(0,y-1);r<=Math.min(n-1,y+1);r++)
    for(let c=Math.max(0,x-1);c<=Math.min(n-1,x+1);c++) list.push(r*n+c)
  return list
}

export function allowed(ships:Ship[],index:number,s:Ship,n:number) {
  if(!fits(s,n)) return false
  const area=new Set(decks(s,n).flatMap(i=>around(i,n)))
  return ships.every((ship,j)=>index===j || decks(ship,n).every(i=>!area.has(i)))
}

function positions(n:number,len:number) {
  return cells(n).flatMap(start=>(len===1?[false]:[false,true]).map(vertical=>({start,len,vertical}))).filter(s=>fits(s,n))
}

// Keep the player's placed ships fixed, search longest unplaced ships first.
export function fill(n:number,source=dock(n)):Ship[]|null {
  const ships=source.slice()
  const pending=ships.flatMap((s,i)=>s.start<0?[i]:[]).sort((a,b)=>ships[b].len-ships[a].len)
  const taken=Array(n*n).fill(0)
  function reserve(s:Ship,delta:number) {
    for(const i of decks(s,n)) for(const j of around(i,n)) taken[j]+=delta
  }
  ships.forEach(s=>reserve(s,1))
  const options=pending.map(i=>positions(n,ships[i].len))
  function search(k:number):boolean {
    if(k===pending.length) return true
    const choices=options[k]
    const first=Math.floor(Math.random()*choices.length)
    for(let j=0;j<choices.length;j++) {
      const s=choices[(first+j)%choices.length]
      if(decks(s,n).some(i=>taken[i])) continue
      ships[pending[k]]=s
      reserve(s,1)
      if(search(k+1)) return true
      reserve(s,-1)
    }
    return false
  }
  return search(0)?ships:null
}

export function afloat(b:Water) {
  return b.ships.filter(s=>b.marks[s.start]!=='sunk')
}

export function shoot(b:Water,i:number):Water|null {
  if(!Number.isInteger(i) || b.marks[i]!==null) return null
  const n=Math.sqrt(b.marks.length)
  const marks=b.marks.slice()
  const ship=b.ships.find(s=>decks(s,n).includes(i))
  marks[i]=ship?'hit':'miss'
  if(ship){
    const tiles=decks(ship,n)
    if(tiles.every(k=>marks[k]==='hit')){
      for(const k of tiles) marks[k]='sunk'
      for(const k of tiles) for(const j of around(k,n)) if(!marks[j]) marks[j]='block'
    }
  }
  return {ships:b.ships,marks}
}

// Targeting uses only public information, including the lengths still afloat.
export function aim(marks:Mark[],lengths:number[],level:number,random=Math.random) {
  const n=Math.sqrt(marks.length)
  const open=cells(n).filter(i=>!marks[i])
  const pick=(ids:number[])=>ids[Math.floor(random()*ids.length)]
  if(!open.length) return -1
  if(!level && random()<.84) return pick(open)
  const heat=marks.map(()=>0)
  const targets=marks.map(()=>0)
  for(const len of lengths) for(const s of positions(n,len)) {
    const tiles=decks(s,n)
    if(tiles.some(i=>marks[i] && marks[i]!=='hit')) continue
    if(tiles.some(i=>around(i,n).some(j=>marks[j]==='hit'&&!tiles.includes(j)))) continue
    const hits=tiles.filter(i=>marks[i]==='hit').length
    for(const i of tiles) {
      heat[i]++
      if(hits && tiles.some(j=>marks[j]==='hit' && Math.abs(i-j)===(s.vertical?n:1))) targets[i]+=hits
    }
  }
  const scores=targets.some((v,i)=>v && !marks[i]) ? targets : heat
  const max=Math.max(...open.map(i=>scores[i]))
  return pick(!max?open:open.filter(i=>level===2?scores[i]===max:scores[i]>0))
}

export function fire(game:Battle,i:number) {
  const side=1-game.turn
  const target=shoot(game.boards[side],i)
  if(!target) return null
  const boards=game.boards.slice()
  boards[side]=target
  const miss=target.marks[i]==='miss'
  const streak=game.turn===1?game.streak:miss?0:game.streak+1
  return {...game,boards,turn:miss?side:game.turn,streak,best:Math.max(game.best,streak)}
}
export function summary(b:Water) {
  const hits=b.marks.filter(m=>m==='hit'||m==='sunk').length
  const count=hits+b.marks.filter(m=>m==='miss').length
  return {hits,count,sunk:b.ships.length-afloat(b).length,accuracy:count?Math.round(hits*100/count):0}
}

export const medals=[
  ['⚓','Юнга','Пройди 10 уроков'],['🎯','Первое попадание','Попади в корабль Лучика'],
  ['🚢','Первый трофей','Потопи корабль Лучика'],['🏆','Первая победа','Победи Лучика'],
  ['🔥','Меткий стрелок','Попади три раза подряд'],['🛡️','Непотопляемый','Победи без потерь'],
  ['🧭','Навигатор','Реши пять задач на координаты'],['🗺️','Исследователь','Сыграй во всех мирах'],
  ['🤝','Дружный экипаж','Сыграй вдвоём пять раз'],['🧠','Стратег','Реши все 30 задач'],
  ['👨‍✈️','Капитан','Победи Лучика 10 раз'],['⭐','Адмирал','Победи адмирала на поле 10 × 10'],
]

function validGame(g:Battle) {
  if(!g || !sizes.includes(g.n) || ![0,1].includes(g.turn) || ![0,1,2,3].includes(g.world) ||
    ![0,1,2].includes(g.level) || !Array.isArray(g.boards) || g.boards.length!==2) return false
  const n=g.n
  if(!Number.isInteger(g.streak)||!Number.isInteger(g.best)||g.streak<0||g.best<g.streak||g.best>20) return false
  return g.boards.every(b=>{
    if(!b || !Array.isArray(b.marks)||b.marks.length!==n*n || !Array.isArray(b.ships) ||
      b.ships.length!==fleet[n].length || !b.ships.every((s,i)=>s && typeof s.vertical==='boolean' &&
        s.len===fleet[n][i] && fits(s,n))) return false
    if(!b.ships.every((s,i)=>allowed(b.ships,i,s,n))) return false
    let restored=water(n,b.ships)
    for(const i of cells(n)) if(b.marks[i] && b.marks[i]!=='block') restored=shoot(restored,i)??restored
    return b.marks.every((v,i)=>v===restored.marks[i] || (v==='miss' && restored.marks[i]==='block')) && afloat(b).length>0
  })
}

export function cleanSea(input?:unknown) {
  const raw=(input && typeof input==='object'?input:{}) as Record<string,unknown>
  function list(key:string,size:number) {
    const a=raw[key]
    return Array.from({length:size},(_,i)=>i).filter(i=>Array.isArray(a)&&a.includes(i))
  }
  function count(key:string) {
    const n=raw[key]
    return typeof n==='number' && Number.isSafeInteger(n) && n>0?n:0
  }
  const saved=raw.saved as Battle
  return {won:count('won'),lost:count('lost'),hits:count('hits'),shots:count('shots'),sunk:count('sunk'),
    duo:count('duo'),fields:list('fields',4),badges:list('badges',12),learned:list('learned',10),
    solved:list('solved',30),saved:validGame(saved)?saved:null}
}
export type SeaData=ReturnType<typeof cleanSea>
export type SeaEvent={kind:'lesson'|'task';index:number}|{kind:'save'|'solo'|'duo'|'graduate';game:Battle}
export function progress(data:SeaData,event:SeaEvent) {
  const p={...data}
  function add(key:'fields'|'badges'|'learned'|'solved',i:number){
    if(!p[key].includes(i)) p[key]=[...p[key],i]
  }
  const badge=(i:number)=>add('badges',i)
  if('index' in event) add(event.kind==='task'?'solved':'learned',event.index)
  else {
    const {game:g,kind}=event
    if(kind==='duo') {
      p.duo++
      add('fields',g.world)
      if(p.duo>=5) badge(8)
    } else if(kind==='graduate') add('learned',9)
    else {
      const stats=summary(g.boards[1])
      if(stats.hits) badge(1)
      if(stats.sunk) badge(2)
      if(g.best>=3) badge(4)
      p.saved=kind==='save'?g:null
      if(kind==='solo'){
        add('fields',g.world)
        p.hits+=stats.hits
        p.shots+=stats.count
        p.sunk+=stats.sunk
        if(afloat(g.boards[1]).length) p.lost++
        else {
          p.won++
          badge(3)
          if(!summary(g.boards[0]).sunk) badge(5)
          if(p.won>=10) badge(10)
          if(g.n===10 && g.level===2) badge(11)
        }
      }
    }
  }
  if(p.fields.length===4) badge(7)
  if(p.learned.length===10) badge(0)
  if([0,1,2,3,4].every(i=>p.solved.includes(i))) badge(6)
  if(p.solved.length===30) badge(9)
  return p
}
