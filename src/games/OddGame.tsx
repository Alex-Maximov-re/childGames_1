import { useState } from 'react'
import { useQuiz } from '../quiz'
import { shuffle } from '../random'
import { playBad, playGood, speak } from '../sound'
import { SoundButton } from '../SoundButton'
import type { GameProps } from '../types'
import { Finish, useSpeak } from '../ui'
import { labels, makeOddRounds, mixed, topics, type OddRound } from './odd'
import './odd.css'

const base = import.meta.env.BASE_URL
const states = ['normal', 'pressed', 'correct', 'wrong', 'hint'] as const
// The first four illustrated sheets have slightly different gutters.
const rows = [
  [17,260,506,753,1000], [18,265,509,754,1000],
  [20,266,516,763,1007], [21,267,508,750,1001],
]

function Picture({ id, state = 'normal' }: { id: number; state?: typeof states[number] }) {
  const sheet = Math.floor(id / 5)
  const row = id % 5
  const y = sheet === 14 ? [2,50,98][row] : (rows[sheet] ?? rows[0])[row] / 10.13
  const x = sheet === 14 ? [1.3,25.9,50,74,98.8] : [1.8,25.85,50,74,98.3]
  return <span aria-hidden="true" className="odd-art" style={{
    backgroundImage: 'url(' + base + 'images/odd/' + sheet + '.jpg)',
    backgroundSize: sheet === 14 ? '519% 309%' : '520% 520%',
    backgroundPosition: x[states.indexOf(state)] + '% ' + y + '%',
  }} />
}

function Header({ back, mood, restart }: { back: () => void; mood: number; restart?: () => void }) {
  return <header className="odd-head">
    <button aria-label="Назад" onClick={back}>←</button>
    <h1><img src={base + 'meadow/sun' + mood + '.png'} alt="" />Что лишнее?</h1>
    <SoundButton />
    {restart && <button aria-label="Начать заново" onClick={restart}>↻</button>}
  </header>
}

export function OddGame(props: GameProps) {
  const [mode, setMode] = useState<number>()
  const [seed, setSeed] = useState(0)
  function start(topic?: number) {
    setMode(topic)
    setSeed(v => v + 1)
    window.scrollTo(0, 0)
  }
  return <main className="odd" style={{ backgroundImage: 'url(' + base + 'meadow/meadow.jpg)' }}>
    {mode === undefined ? <div className="odd-menu">
      <Header back={props.onExit} mood={0} />
      <h2>Выбери тему</h2>
      <div className="odd-topics">
        {topics.map(({ title, cover }, i) => <button key={title} onClick={() => start(i)}>
          <Picture id={cover} />{title}
        </button>)}
      </div>
      <button className="odd-mix" onClick={() => start(mixed)}>Всё вместе</button>
    </div> : <Session key={seed} {...props} mode={mode} onReplay={() => start(mode)} back={() => start()} />}
  </main>
}

function Session({ age, mode, onReplay, onExit, next, back }: GameProps & { mode: number; back: () => void }) {
  const [rounds] = useState(() => makeOddRounds(age, mode, shuffle))
  const quiz = useQuiz(rounds.length)
  if (quiz.done) return <div className="odd-result">
    <Finish age={age} gameId="odd" stars={quiz.stars} onExit={onExit} onReplay={onReplay} next={next}
      detail={`С первой попытки без подсказки — ${quiz.correct} из ${quiz.total}`}
      prize={<button className="ghost" onClick={back}>Выбрать тему</button>} />
  </div>
  return <Task key={quiz.step} round={rounds[quiz.step]} quiz={quiz} back={back} restart={onReplay} />
}

function Task({ round, quiz, back, restart }: {
  round: OddRound; quiz: ReturnType<typeof useQuiz>; back: () => void; restart: () => void
}) {
  const [misses, setMisses] = useState<number[]>([])
  const [hint, setHint] = useState(false)
  const [won, setWon] = useState(false)
  const { topic, cards, answer, why } = round
  const { title, question } = topics[topic]
  const special = topic >= 6
  const spoken = special ? question : question + ' ' + cards.map(n => labels[n]).join(', ') + '.'
  const message = won ? why : hint ? 'Посмотри на звёздочки!' : misses.length ? 'Попробуй ещё раз!' : question
  const speech = won || hint || misses.length ? message : spoken
  useSpeak(speech)

  function pick(i: number) {
    if (won || quiz.isLocked()) return
    if (i === answer) {
      setWon(true)
      playGood()
    } else {
      playBad()
      setMisses(prev => [...prev, i])
      if (misses.length >= 1) setHint(true)
    }
  }

  return <div className="odd-play">
    <Header back={back} mood={won ? 1 : hint ? 2 : 0} restart={restart} />
    <div className="odd-status">{title} · {quiz.step + 1} из {quiz.total}</div>
    <div className="odd-question" aria-live="polite">{message}</div>
    <div className="odd-grid">
      {cards.map((id, i) => {
        const state = won ? (i === answer ? 'correct' : 'normal')
          : hint && i === answer ? 'hint' : misses.includes(i) ? 'wrong' : 'normal'
        return <button key={i} className={'odd-card ' + state} disabled={won || misses.includes(i)}
          aria-label={labels[id]} onClick={() => pick(i)}>
          <Picture id={id} state={state} />
          {!special && labels[id]}
        </button>
      })}
    </div>
    <div className="odd-actions">
      <button onClick={() => speak(won ? why : spoken)}>Повторить</button>
      {won ? <button className="odd-next" onClick={() => quiz.advance(!misses.length && !hint, 0)}>
        {quiz.step + 1 === quiz.total ? 'Итоги' : 'Дальше →'}
      </button> : <button disabled={hint} onClick={() => setHint(true)}>Подсказка</button>}
    </div>
  </div>
}
