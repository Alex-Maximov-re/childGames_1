import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { makeHalfRounds } from '../data'
import { useQuiz } from '../quiz'
import { useSave } from '../save'
import { playAnimalAnswer, playBad, unlockAudio } from '../sound'
import { cx } from '../text'
import type { GameProps } from '../types'
import { QuizFrame, useSpeak } from '../ui'

function picture(id: string) {
  return `${import.meta.env.BASE_URL}images/halves/${id}.webp`
}

type Drag = {
  pointerId: number
  x: number
  y: number
  moving: boolean
}

export function HalvesGame({ age, onExit, onReplay, next }: GameProps) {
  const [rounds] = useState(makeHalfRounds)
  const quiz = useQuiz(rounds.length)
  const { save } = useSave()
  const round = rounds[quiz.step]
  const missed = useRef(false)
  const drag = useRef<Drag | null>(null)
  const slot = useRef<HTMLDivElement>(null)
  const [over, setOver] = useState(false)
  const [wrongId, setWrongId] = useState<string | null>(null)
  const [origin, setOrigin] = useState<DOMRect | null>(null)
  const [joined, setJoined] = useState(false)
  const prompt = joined ? round.animal.name : `Собери ${round.animal.target}!`
  useSpeak(quiz.done || origin ? '' : prompt)

  useEffect(() => {
    if (!joined || quiz.isLocked()) return
    const shownAt = performance.now()
    function advance() {
      quiz.advance(!missed.current, Math.max(250, 2000 - (performance.now() - shownAt)))
    }
    if (!save.sound) {
      advance()
      return
    }
    return playAnimalAnswer(round.animal.id, round.animal.name, advance)
  }, [joined, save.sound])

  useLayoutEffect(() => {
    missed.current = false
    drag.current = null
    setOrigin(null)
    setJoined(false)
    setOver(false)
    setWrongId(null)
  }, [quiz.step])

  useLayoutEffect(() => {
    if (!wrongId) return
    const timer = window.setTimeout(() => setWrongId(null), 460)
    return () => window.clearTimeout(timer)
  }, [wrongId])

  // Move the chosen half from its actual release position, then show one seamless image.
  useLayoutEffect(() => {
    const piece = slot.current
    if (!origin || !piece || joined) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !piece.animate) {
      setJoined(true)
      return
    }
    const dest = piece.getBoundingClientRect()
    const flight = piece.animate([
      { transform: `translate(${origin.left - dest.left}px, ${origin.top - dest.top}px) scale(${origin.width / dest.width})` },
      { transform: 'none' },
    ], { duration: 300, easing: 'cubic-bezier(.22,.75,.3,1)' })
    flight.onfinish = () => setJoined(true)
    return () => flight.cancel()
  }, [origin, joined])

  function choose(id: string, rect: DOMRect) {
    if (origin || quiz.isLocked() || drag.current) return
    if (id === round.animal.id) {
      setWrongId(null)
      setOrigin(rect)
      if (save.sound) unlockAudio()
    } else {
      missed.current = true
      setWrongId(id)
      playBad()
    }
  }

  function start(event: PointerEvent<HTMLButtonElement>) {
    if (quiz.isLocked() || drag.current || !event.isPrimary || event.button !== 0) return
    setWrongId(null)
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, moving: false }
  }

  function hitsSlot(event: PointerEvent<HTMLButtonElement>) {
    const box = slot.current?.getBoundingClientRect()
    if (!box) return false
    const piece = event.currentTarget.getBoundingClientRect()
    const inside = (x: number, y: number) =>
      x >= box.left - 24 && x <= box.right + 24 && y >= box.top - 24 && y <= box.bottom + 12
    return inside(event.clientX, event.clientY) || inside(piece.left + piece.width / 2, piece.top + piece.height / 2)
  }

  function move(event: PointerEvent<HTMLButtonElement>) {
    const active = drag.current
    if (!active || active.pointerId !== event.pointerId) return
    const dx = event.clientX - active.x
    const dy = event.clientY - active.y
    if (!active.moving && Math.hypot(dx, dy) < 9) return
    active.moving = true
    const button = event.currentTarget
    button.classList.add('dragging')
    button.style.transform = `translate(${dx}px, ${dy}px)`
    setOver(hitsSlot(event))
  }

  function release(event: PointerEvent<HTMLButtonElement>, id?: string) {
    const active = drag.current
    if (!active || active.pointerId !== event.pointerId) return
    const button = event.currentTarget
    const accepted = id && (!active.moving || hitsSlot(event))
    const rect = button.getBoundingClientRect()
    drag.current = null
    button.classList.remove('dragging')
    button.style.transform = ''
    setOver(false)
    if (id && accepted) choose(id, rect)
  }

  return (
    <QuizFrame
      age={age}
      title="Половинки"
      gameId="halves"
      step={quiz.step}
      total={rounds.length}
      done={quiz.done}
      stars={quiz.stars}
      correct={quiz.correct}
      onExit={onExit}
      onReplay={onReplay}
      next={next}
    >
      <p className="prompt half-prompt" aria-live="polite">{prompt}</p>
      <div className="halves">
        <div className={cx('half-card', joined && 'joined')}>
          <img className="half-animal" src={picture(round.animal.id)} alt={round.animal.name} draggable={false} />
          {!joined && (
            <div ref={slot} className={cx('half-slot', over && 'over', origin && 'filling')} aria-hidden="true">
              {origin ? <img src={picture(round.animal.id)} alt="" /> : '?'}
            </div>
          )}
        </div>
        <div className={cx('half-choices', origin && 'done')}>
          {round.options.map(option => (
            <button
              key={option.id}
              type="button"
              disabled={!!origin}
              className={cx('half-choice', wrongId === option.id && 'nope', origin && option.id === round.animal.id && 'correct')}
              aria-label={`Половинка: ${option.name}`}
              onPointerDown={start}
              onPointerMove={move}
              onPointerUp={event => release(event, option.id)}
              onLostPointerCapture={event => release(event)}
              onPointerCancel={event => release(event)}
              onClick={event => {
                // Pointer releases are handled above. Keyboard and assistive clicks have no pointer.
                if (event.detail === 0) choose(option.id, event.currentTarget.getBoundingClientRect())
              }}
            >
              <img src={picture(option.id)} alt="" draggable={false} />
            </button>
          ))}
        </div>
      </div>
    </QuizFrame>
  )
}
