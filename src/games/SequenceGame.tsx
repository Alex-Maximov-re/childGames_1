import { useRef, useState, type PointerEvent } from 'react'
import { progressKey } from '../catalog'
import { shuffle } from '../random'
import { useSave } from '../save'
import { playBad, playGood, playWin, speak } from '../sound'
import { SoundButton } from '../SoundButton'
import { starsFrom } from '../text'
import type { GameProps } from '../types'
import { Stars, useSpeak } from '../ui'
import { badges, completeSeries, count, digits, fields, levels, makeRounds, mixed, modes, names, prompts, rules, type Round } from './sequence'
import './sequence.css'

const base = import.meta.env.BASE_URL
const art = (name: string) => 'url(' + base + 'images/sequence/' + name + '.jpg)'
const sun = (mood: number) => base + 'meadow/sun' + mood + '.png'

// Pixel centres account for slightly uneven gutters in the four original illustrations.
function Tile({ id }: { id: number }) {
  const sheet = id < 25 ? 0 : id < 40 ? 1 : id < 55 ? 2 : 3
  const sized = id >= 55 && id < 70
  const index = sized ? Math.floor((id-55)/3) : id - [0,25,40,65][sheet]
  const row = Math.floor(index/5), col = index%5
  const [w,h] = [[1261,1247],[1619,971],[1600,960],[1983,793]][sheet]
  let x = [[145,388,630,872,1116],[162,486,806,1128,1453],[171,491,803,1115,1444],[200,593,991,1389,1785]][sheet][col]
  const y = [[145,393,640,883,1127],[160,484,805],[170,494,801],[200,601]][sheet][row]
  let d = [229,315,317,386][sheet]
  if (sheet === 2 && row === 2) {
    x = [161,488,801,1116,1444][col]
    d = [300,311,292,322,307][col]
  }
  if (id === 49) x = 1449
  const width = sized ? [39,65,91][(id-55)%3] : [91,85,81,91][sheet]
  return <i className="sr-icon" style={{ width: width+'%', backgroundImage: art('tiles'+sheet),
    backgroundSize: w/d*100+'% '+h/d*100+'%', backgroundPosition: (x-d/2)/(w-d)*100+'% '+(y-d/2)/(h-d)*100+'%' }} />
}

function Piece({ mode, value }: { mode: number; value: number }) {
  if (mode !== 4) return <Tile id={value} />
  if (value >= 10) return <span className={'sr-number'+(value >= 100 ? ' long' : '')}>{value}</span>
  return <span className="sr-digits">{String(value).split('').map((digit,i) => <Tile key={i} id={digits[+digit]} />)}</span>
}

function Header({ back, restart }: { back: () => void; restart?: () => void }) {
  return <header className="sr-head">
    <button aria-label="Назад" onClick={back}>←</button>
    <div><img src={sun(0)} alt="" />Лучик</div>
    <SoundButton />
    {restart && <button aria-label="Начать заново" onClick={restart}>↻</button>}
  </header>
}

type Result = { score: number; total: number; medals: number[] }

export function SequenceGame({ age, onExit, next }: GameProps) {
  const { save, recordSeries, record } = useSave()
  const [mode, setMode] = useState<number>()
  const [level, setLevel] = useState<number>()
  const [rounds, setRounds] = useState<Round[]>([])
  const [step, setStep] = useState(0)
  const [score, setScore] = useState(0)
  const [result, setResult] = useState<Result>()
  const [seed,setSeed] = useState(0)
  const available = [...rules(age).available,mixed]
  const series = save.series
  const current = rounds[step]
  const field = current && !result ? fields[current.mode] : ''
  function menu(selection?: number) {
    setMode(selection)
    setLevel(undefined)
    setRounds([])
    setResult(undefined)
    window.scrollTo(0,0)
  }
  function start(m: number, l: number) {
    setLevel(l)
    setRounds(makeRounds(age,m,l,shuffle))
    setStep(0)
    setScore(0)
    setResult(undefined)
    setSeed(s => s+1)
    window.scrollTo(0,0)
  }
  function advance(clean: boolean) {
    if (mode === undefined || level === undefined) return
    const points = score + Number(clean)
    const total = rounds.length
    setScore(points)
    if (step+1 < total) {
      setStep(step+1)
      return
    }
    const event = { age, mode, level, rounds, stars: starsFrom(points,total), perfect: points === total }
    const medals = completeSeries(series,event).medals.filter(n => !series.medals.includes(n))
    recordSeries(event)
    record(progressKey(age,'sequence'),event.stars)
    setResult({ score:points,total,medals })
    playWin()
  }
  return <main className="sr" style={{backgroundImage:'url('+base+'meadow/meadow.jpg)'}}>
    <div className={'sr-panel '+field} style={field ? {backgroundImage:art(field)} : undefined}>
      {mode === undefined ? <>
        <Header back={onExit} />
        <h1>Продолжи ряд</h1><h2>Выбери режим</h2>
        <div className="sr-modes">
          {available.map(m => <button key={m} onClick={() => menu(m)}>
            <span style={{backgroundImage:art('covers'),backgroundPosition:(m%3)*50+'% '+(m>=3?100:0)+'%'}} />
            {modes[m]}
          </button>)}
        </div>
        <details><summary>Мои награды · {series.medals.length} из {badges.length}</summary>
          {badges.map(([title,text],i) => <p key={title}>{series.medals.includes(i)?'🏅':'🔒'} {title}<small>{text}</small></p>)}
        </details>
      </> : level === undefined ? <>
        <Header back={() => menu()} />
        <h1>{modes[mode]}</h1><h2>Выбери сложность</h2>
        <div className="sr-levels">
          {levels.map((text,l) => {
            const best = series.best[[age,mode,l].join(':')]
            return <button key={text} onClick={() => start(mode,l)}>
              <i style={{backgroundImage:art('levels'),backgroundPosition:'10% '+[42.1,64.6,87][l]+'%'}} />
              <span>{text}<small>{mode === mixed && l === 2 && age !== 'y4' ? '3–4' : count(mode,l)} варианта ответа</small>
                {best && <Stars value={best} />}</span>
              <b>→</b>
            </button>
          })}
        </div>
      </> : result ? <>
        <Header back={() => menu()} />
        <h1>{result.score === result.total ? 'Отлично!' : 'Ряд за рядом!'}</h1>
        <div className="sr-finish">
          <Stars xl value={starsFrom(result.score,result.total)} />
          <div className="sr-prize" style={{backgroundImage:art('result')}} role="img" aria-label="Лучик с кубком" />
          <h2>{result.score} из {result.total}<small>с первой попытки без подсказки</small></h2>
          {result.medals.map(i => <h2 key={i}>🏅 {badges[i][0]}</h2>)}
          <button className="sr-gold" onClick={() => start(mode,level)}>↻ Ещё раз</button>
          <button onClick={() => menu()}>Выбрать режим</button>
          {next && <button onClick={next.onGo}>Дальше · {next.title}</button>}
        </div>
      </> : <Puzzle key={seed+'-'+step} round={current} step={step} total={rounds.length}
        back={() => menu(mode)} restart={() => start(mode,level)} advance={advance} />}
    </div>
  </main>
}

function Puzzle({ round, step, total, back, restart, advance }: {
  round: Round; step: number; total: number; back: () => void; restart: () => void; advance: (clean:boolean) => void
}) {
  const { mode, row, options, hole, why, period } = round
  const answer = row[hole]
  const [misses,setMisses] = useState<number[]>([])
  const [help,setHelp] = useState(0)
  const [won,setWon] = useState(false)
  const slot = useRef<HTMLSpanElement>(null)
  const drag = useRef<{ x:number; y:number; moved:boolean } | null>(null)
  const label = (n:number) => mode === 4 ? String(n) : names[n]
  const question = hole === row.length-1 ? prompts[mode] : 'Что пропущено?'
  const spoken = question+' '+row.map((n,i) => i === hole ? 'Пропуск' : label(n)).join('. ')+'.'
  const message = won ? why : help === 2 ? 'Выбери карточку со звёздочкой.' : help ? round.hint
    : misses.length ? 'Попробуй ещё раз!' : question
  useSpeak(message === question ? spoken : message)

  function pick(n:number, button:HTMLButtonElement) {
    if (won || misses.includes(n)) return
    if (n !== answer) {
      playBad()
      setMisses([...misses,n])
      setHelp(misses.length ? 2 : 1)
      return
    }
    const target = slot.current
    if (target && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const a = button.getBoundingClientRect(), b = target.getBoundingClientRect()
      target.animate([
        {transform:'translate('+(a.left+a.width/2-b.left-b.width/2)+'px,'+(a.top+a.height/2-b.top-b.height/2)+'px) scale(1.45)'},
        {transform:'none'},
      ],{duration:380,easing:'ease-out'})
    }
    setWon(true)
    playGood()
  }
  function move(e:PointerEvent<HTMLButtonElement>) {
    const d = drag.current
    if (!d || !e.currentTarget.hasPointerCapture(e.pointerId)) return
    const x = e.clientX-d.x, y = e.clientY-d.y
    if (!d.moved && Math.hypot(x,y) < 8) return
    d.moved = true
    e.currentTarget.style.transform = 'translate('+x+'px,'+y+'px)'
    e.currentTarget.style.zIndex = '10'
  }
  function release(e:PointerEvent<HTMLButtonElement>, n:number) {
    const button = e.currentTarget
    button.style.transform = ''
    button.style.zIndex = ''
    const rect = slot.current?.getBoundingClientRect()
    if (e.type === 'pointerup' && drag.current?.moved && rect &&
      e.clientX >= rect.left-15 && e.clientX <= rect.right+15 &&
      e.clientY >= rect.top-15 && e.clientY <= rect.bottom+15) pick(n,button)
  }

  return <>
    <Header back={back} restart={restart} />
    <h1>{won ? 'Верно!' : 'Продолжи ряд'}</h1>
    <h2>Задание {step+1} из {total}</h2>
    <div className="sr-message" aria-live="polite">
      {won && <img src={sun(1)} alt="" />}{message}
    </div>
    {mode < 2 && <div className={'sr-engine'+(won?' departing':'')} />}
    <div className={'sr-row'+(row.length === 5?' five':'')+(won?' solved':'')}>
      {row.map((n,i) => {
        const blank = i === hole && !won
        const mark = help && period && !won && Math.floor(i/period)%2 === 0
        return <span key={i} ref={i===hole ? slot : undefined} role="img" aria-label={blank?'Пропуск':label(n)}
          className={'sr-slot'+(blank?' empty':i===hole?' placed':'')+(mark?' group':'')}>
          {blank ? <Tile id={73}/> : <Piece mode={mode} value={n}/>}
        </span>
      })}
    </div>
    <div className="sr-options">
      {options.map(n => <button key={n} disabled={won || misses.includes(n)} aria-label={label(n)}
        className={won && n===answer ? 'hit' : misses.includes(n) ? 'miss' : help===2 && n===answer ? 'hint' : ''}
        onPointerDown={e => {
          if (!e.isPrimary || e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { x:e.clientX, y:e.clientY, moved:false }
        }}
        onPointerMove={move} onPointerUp={e => release(e,n)} onPointerCancel={e => release(e,n)}
        onClick={e => { if (!e.detail || !drag.current?.moved) pick(n,e.currentTarget) }}>
        <Piece mode={mode} value={n} />
      </button>)}
    </div>
    <footer>
      <button onClick={() => speak(won ? why : spoken)}>Повторить</button>
      {won ? <button className="sr-gold" onClick={() => advance(!help && !misses.length)}>
        {step+1===total?'Итоги':'Дальше →'}</button>
        : <button className="sr-gold" onClick={() => help===2 ? speak(message) : setHelp(help+1)}>Подсказка</button>}
    </footer>
  </>
}
