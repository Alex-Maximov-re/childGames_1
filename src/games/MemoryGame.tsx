import { useEffect, useRef, useState } from 'react'
import { progressKey } from '../catalog'
import { shuffle } from '../random'
import { useSave } from '../save'
import { playAnimalAnswer, playGood, playTap, playWin, speak } from '../sound'
import { SoundButton } from '../SoundButton'
import { plural } from '../text'
import type { GameProps } from '../types'
import { Stars } from '../ui'
import { badges, makeDeck, memoryStars, mixed, pictures, rules, themes } from './memory'
import './memory.css'

const base = import.meta.env.BASE_URL
const picture = (id: string) => base + 'images/memory/' + id + '.jpg'
const sun = (mood: number) => base + 'meadow/sun' + mood + '.png'
const count = (n: number) => n + ' ' + plural(n, 'пара', 'пары', 'пар')
type Round = { theme: number; level: number; seed: number }

function Header({ back, mood, restart }: { back: () => void; mood: number; restart?: () => void }) {
  return <header className="mem-header">
    <button aria-label="Назад" onClick={back}>←</button>
    <div><img src={sun(mood)} alt="" />Лучик</div>
    <SoundButton />
    {restart && <button aria-label="Начать заново" onClick={restart}>↻</button>}
  </header>
}

export function MemoryGame({ age, onExit, next }: GameProps) {
  const { save } = useSave()
  const [level, setLevel] = useState(0)
  const [round, setRound] = useState<Round>()
  const { levels } = rules(age)
  const { best, badges: won } = save.memory
  function start(theme: number, difficulty = level) {
    setLevel(difficulty)
    setRound(prev => ({ theme, level: difficulty, seed: (prev?.seed ?? 0) + 1 }))
    window.scrollTo(0, 0)
  }

  return <main className="mem" style={{ backgroundImage: 'url(' + base + 'meadow/meadow.jpg)' }}>
    {round ? <Board key={round.seed} age={age} round={round} start={start}
      back={() => setRound(undefined)} next={next} /> :
      <div className="mem-menu">
        <Header mood={0} back={onExit} />
        <h1>Пары</h1>
        <div className="mem-levels" role="group" aria-label="Сложность">
          {levels.map((n, i) => <button key={n} aria-pressed={i === level}
            onClick={() => setLevel(i)}>{count(n)}</button>)}
        </div>
        <h2>Выбери коллекцию</h2>
        <div className="mem-themes">
          {themes.map((title, i) => {
            const result = best[[age, i, levels[level]].join(':')]
            return <button key={title} onClick={() => start(i)}>
              <span className="mem-fan">{(i === mixed ? [2, 32, 14, 23] : [i*10+1, i*10+2, i*10]).map(n =>
                <img key={n} src={picture(pictures[n].id)} alt="" />)}</span>
              <span>{title}<Stars value={result?.stars ?? 0} /></span>
            </button>
          })}
        </div>
        <details className="mem-badges">
          <summary>Мои достижения · {won.length} из {badges.length}</summary>
          {badges.map(([title, hint], i) => <div key={title}>
            <strong>{won.includes(i) ? '🏅' : '🔒'} {title}</strong><small>{hint}</small>
          </div>)}
        </details>
      </div>}
  </main>
}

type BoardProps = Pick<GameProps, 'age' | 'next'> & {
  round: Round
  start: (theme: number, level: number) => void
  back: () => void
}
type Phase = 'loading' | 'preview' | 'play' | 'hint' | 'miss' | 'celebrate' | 'done'

function Board({ age, round, start, back, next }: BoardProps) {
  const { theme, level } = round
  const { levels, preview, delay, hints } = rules(age)
  const pairs = levels[level]
  const { save, record, recordMatch } = useSave()
  const [deck] = useState(() => makeDeck(theme, pairs, shuffle))
  const [phase, setPhase] = useState<Phase>('loading')
  const [failed, setFailed] = useState(false)
  const [seconds, setSeconds] = useState(preview)
  const [open, setOpen] = useState<number[]>([])
  const [found, setFound] = useState<string[]>([])
  const [moves, setMoves] = useState(0)
  const [used, setUsed] = useState(0)
  const [streak, setStreak] = useState(0)
  const [misses, setMisses] = useState(0)
  const [initialBadges] = useState(save.memory.badges)
  const stop = useRef<(() => void) | undefined>(undefined)
  const loaded = useRef(new Set<number>())
  const replay = () => start(theme, level)
  const stars = memoryStars(moves, pairs)

  useEffect(() => {
    return () => {
      stop.current?.()
      window.speechSynthesis?.cancel()
    }
  }, [save.sound])

  useEffect(() => {
    if (phase === 'preview') speak('Запомни картинки!')
    if (phase === 'done') playWin()
  }, [phase])

  useEffect(() => {
    let timer: number | undefined
    if (phase === 'preview') {
      timer = window.setTimeout(() => {
        if (seconds > 1) setSeconds(seconds - 1)
        else setPhase('play')
      }, 1000)
    } else if (phase === 'miss' || phase === 'hint') {
      timer = window.setTimeout(() => {
        if (phase === 'miss') setOpen([])
        setPhase('play')
      }, phase === 'hint' ? 1800 : delay)
    } else if (phase === 'celebrate') {
      timer = window.setTimeout(() => setPhase('done'), 1050)
    }
    return () => window.clearTimeout(timer)
  }, [phase, seconds, delay])

  function turn(index: number) {
    const card = deck[index]
    if (phase !== 'play' || open.includes(index) || found.includes(card.id)) return
    playTap()
    if (!open.length) {
      setOpen([index])
      return
    }
    setMoves(moves + 1)
    if (deck[open[0]].id !== card.id) {
      setOpen([open[0], index])
      setPhase('miss')
      setMisses(misses + 1)
      setStreak(0)
      if (misses === 2 && used < hints) {
        stop.current?.()
        speak('Попробуй подсказку!')
      }
      return
    }

    setFound([...found, card.id])
    setOpen([])
    setStreak(streak + 1)
    setMisses(0)
    const finished = found.length + 1 === pairs
    recordMatch({ age, theme, pairs, moves: moves + 1, hints: used, streak: streak + 1, finished })
    if (finished) {
      record(progressKey(age, 'memory'), memoryStars(moves + 1, pairs))
      setPhase('celebrate')
    }
    stop.current?.()
    playGood()
    if (save.sound && card.animal) stop.current = playAnimalAnswer(card.id, card.name)
    else speak(card.name)
  }

  if (failed) return <div className="mem-menu">
    <Header back={back} mood={6} />
    <section className="mem-result">
      <p>Не удалось загрузить картинки.</p>
      <button onClick={replay}>Попробовать ещё раз</button>
    </section>
  </div>

  if (phase === 'done') {
    const best = save.memory.best[[age, theme, pairs].join(':')]
    return <div className="mem-menu">
      <Header mood={5} back={back} />
      <section className="mem-result">
        <img src={sun(7)} alt="" />
        <h1>Все пары найдены!</h1>
        <Stars value={stars} xl />
        <p>{themes[theme]} · {count(pairs)}</p>
        <p>Ходы: {moves} · Рекорд: {best?.moves ?? moves}</p>
        {save.memory.badges.filter(i => !initialBadges.includes(i)).map(i =>
          <small key={i}>🏅 {badges[i][0]}</small>)}
        {level < 2 && <button className="gold" onClick={() => start(theme, level + 1)}>Сложнее · {count(levels[level+1])}</button>}
        <button onClick={replay}>Ещё раз</button>
        <button onClick={back}>Выбрать коллекцию</button>
        {next && <button onClick={next.onGo}>Дальше · {next.title}</button>}
      </section>
    </div>
  }

  const showing = phase === 'preview' || phase === 'loading'
  const suggest = misses >= 3 && used < hints
  const mood = showing ? 3 : phase === 'celebrate' ? 5 : phase === 'miss' || suggest ? 6
    : open.length ? 1 : streak >= 3 ? 4 : streak ? 2 : 0
  const columns = pairs <= 3 ? 2 : pairs === 6 ? 3 : 4
  const rows = deck.length / columns
  const wideColumns = pairs === 3 ? 3 : pairs === 10 ? 5 : 4
  const width = (cols: number, lines: number) =>
    'calc((var(--space) - ' + (lines - 1) * 8 + 'px) * ' + cols / lines + ' + ' + (cols - 1) * 8 + 'px)'

  return <div className="mem-round">
    <Header back={back} mood={mood} restart={replay} />
    <h1>{showing ? 'Запомни картинки!' : phase === 'celebrate' ? 'Получилось!' :
      phase === 'hint' ? 'Посмотри внимательно' : suggest ? 'Нужна подсказка?' : 'Найди пары!'}</h1>
    <div className="mem-status" aria-live="polite">
      {showing ? <><progress max={preview} value={seconds} />{seconds} сек</> :
        <><span>Пары: {found.length} из {pairs}</span><progress max={pairs} value={found.length} /><span>Ходы: {moves}</span></>}
    </div>
    <div className="mem-field" style={{
      '--cols': columns, '--wide-cols': wideColumns, '--width': width(columns, rows),
      '--wide-width': width(wideColumns, deck.length / wideColumns),
    } as React.CSSProperties}>
      {deck.map((card, index) => {
        const known = found.includes(card.id)
        const selected = open.includes(index)
        const visible = known || selected || showing || phase === 'hint'
        const state = known ? 'won' : selected ? phase === 'miss' ? 'miss' : 'selected' : ''
        return <button key={index} className={'mem-card ' + state + (visible ? ' visible' : '')}
          disabled={phase !== 'play' || known || selected} onClick={() => turn(index)}
          aria-label={String(index + 1) + '. ' + (visible ? card.name : 'Закрытая карточка') + (known ? ', пара найдена' : '')}>
          <span>
            <img className="mem-back" alt="" draggable={false} src={picture('back')} onError={() => setFailed(true)} />
            <img className="mem-front" alt="" draggable={false} src={picture(card.id)} onError={() => setFailed(true)} onLoad={() => {
              loaded.current.add(index)
              if (phase === 'loading' && loaded.current.size === deck.length) setPhase('preview')
            }} />
          </span>
        </button>
      })}
    </div>
    {showing ? <button className="gold mem-action" disabled={phase === 'loading'} onClick={() => setPhase('play')}>
      Я запомнил! ▶
    </button> : <button className={'mem-action' + (suggest ? ' gold' : '')}
      disabled={phase !== 'play' || used === hints} onClick={() => {
        setUsed(used + 1)
        setMisses(0)
        setPhase('hint')
      }}>💡 Подсказка · {hints - used}</button>}
  </div>
}
