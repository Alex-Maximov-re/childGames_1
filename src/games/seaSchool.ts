import type { Ship, Water } from './sea'

export const lessons=['Знакомство с флотом','Расстановка','Поворот','Собери флот','Координаты',
  'Первый выстрел','Направление','Потопление','Поиск корабля','Первая партия']
export const topics=['Координаты','Расстановка','Направление','Следующий выстрел','Поиск корабля','Точный расчёт']

export type Exercise={
  title:string
  text:string
  board:Water
  answers:number[]
  axis?:number
  orientation?:boolean
  rotate?:boolean
  ship?:Ship
  solution?:number[]
}
const coord=(i:number)=>'АБВГДЕ'[Math.floor(i/6)]+(1+i%6)
const boat=(start:number,len:number,vertical=false)=>({start,len,vertical})
export function exercise(lesson:boolean,index:number):Exercise {
  const board:Water={ships:[],marks:Array(36).fill(null)}
  const task=(text:string,answers:number[],extra:Partial<Exercise>={}):Exercise=>({
    title:lesson?lessons[index]:topics[Math.floor(index/5)],text,board,answers,...extra,
  })
  if(lesson){
    if(index===0){
      board.ships=[boat(1,3),boat(18,2),boat(23,1)]
      return task('Нажми на корабль длиной в три клетки',[1,2,3])
    }
    if(index===1) return task('Поставь катер в клетку Б3',[8],{axis:8,ship:boat(-1,1)})
    if(index===2){
      board.ships=[boat(14,3)]
      return task('Поверни корабль носом вниз',[14],{rotate:true})
    }
    if(index===5) return task('Сделай первый выстрел в Г4',[21],{axis:21})
  }
  const group=lesson?[0,0,0,1,0,0,2,3,4][index]:Math.floor(index/5)
  const k=lesson?0:index%5
  if(group===0){
    const i=lesson?15:[7,23,26,4,34][k]
    return task('Найди клетку '+coord(i)+(lesson?'. Строка В, столбец 4.':''),[i],{axis:lesson?i:undefined})
  }
  if(group===1){
    const items=[
      [boat(0,3),boat(11,2,true),boat(19,2),boat(30,1)],
      [boat(2,3,true),boat(24,2),boat(22,2),boat(5,1)],
      [boat(18,3),boat(3,2),boat(29,2,true),boat(6,1)],
      [boat(0,3,true),boat(4,2,true),boat(26,1),boat(35,1)],
      [boat(0,3),boat(17,2,true),boat(31,1),boat(33,1)],
    ]
    board.ships=items[k]
    const len=k<3?1:2
    const vertical=k===4
    const occupied=board.ships.flatMap(s=>Array.from({length:s.len},(_,j)=>s.start+j*(s.vertical?6:1)))
    const answers=board.marks.flatMap((_,i)=>{
      if(len===2 && (vertical?i>=30:i%6===5)) return []
      const valid=Array.from({length:len},(_,j)=>i+j*(vertical?6:1)).every(p=>
        occupied.every(q=>Math.abs(p%6-q%6)>1 || Math.abs(Math.floor(p/6)-Math.floor(q/6))>1))
      return valid?[i]:[]
    })
    return task((len===1?'Поставь катер':vertical?'Поставь две палубы вниз':'Поставь две палубы вправо')+
      '. Оставь зазор даже по диагонали.',answers,{ship:boat(-1,len,vertical)})
  }
  if(group===2){
    const [a,b]=[[14,15],[9,15],[21,27],[24,25],[5,11]][k]
    board.marks[a]=board.marks[b]='hit'
    return task('Как расположен повреждённый корабль?',[a+1===b?0:1],{orientation:true})
  }
  if(group===3){
    const [a,b,miss,target]=[[1,2,0,3],[14,15,13,16],[9,15,21,3],[26,27,28,25],[12,18,6,24]][k]
    board.marks[a]=board.marks[b]='hit'
    board.marks[miss]='miss'
    return task('Где третья палуба? Белая точка — промах.',[target],{solution:[a,b,target]})
  }
  // With every other cell ruled out, try all possible straight segments.
  const paths=[[13,14,15,16,17],[2,8,14,20,26],[24,25,26,27,28],[11,17,23,29,35],[0,6,12,18,24]]
  const path=paths[k].slice(0,group===4?3:5)
  const single=[0,5,12,1,10][k]
  board.marks=board.marks.map((_,i)=>path.includes(i)||i===single?null:'miss')
  if(group===4) return task('Найди любую палубу корабля длиной в три клетки.',path,{solution:path})
  return task('Где попадание точно? Остался один корабль длиной в три клетки.',[path[2]])
}
