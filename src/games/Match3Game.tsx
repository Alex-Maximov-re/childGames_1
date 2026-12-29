import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { progressKey } from '../catalog'
import { useSave } from '../save'
import { playBad, playGood, playNote, playTap, playWin, speak } from '../sound'
import { cx, plural } from '../text'
import type { GameProps } from '../types'
import { Shell, Stars } from '../ui'
import {
  adjacent, complete, createBoard, gardens, hint, iceFor, isFruit, levelCount, names, needsPattern,
  rearrange, resolve, setupFor, starsForMoves, swap,
  type Action, type Board, type Counts, type Piece, type Target, type Wave,
} from './match3'
import './match3.css'

const wait = (ms: number) => new Promise<void>(done => window.setTimeout(done, ms))
const stage = (level: number) => Math.floor((level - 1) / 6)
const label = (item: Target) => item === 'bomb' ? 'Взорви' : item === 'ice' ? 'Разбей' :
  item === 'rockets' || item === 'rainbow' ? 'Создай' : 'Собери'

function Token({ piece }: { piece: Piece | Target }) {
  if (piece === 'any' || piece === 'ice') return <span className="fm-symbol" aria-hidden="true">{piece === 'any' ? '🧺' : '🧊'}</span>
  return <span aria-hidden="true" className={'fm-token ' + (piece === 'rockets' ? 'across' : piece)} />
}

function Goals({ goals, remaining }: { goals: Counts; remaining: Counts }) {
  return (
    <div className="fm-goals" aria-live="polite">
      {(Object.keys(goals) as Target[]).map(key => {
        const total = goals[key]!
        const left = remaining[key]!
        return (
          <div key={key} className={left ? '' : 'met'} aria-label={names[key] + ' ' + (total - left) + ' из ' + total}>
            <Token piece={key} />
            <span><small>{label(key)}</small>{left ? total - left + ' / ' + total : 'Готово ✓'}</span>
            <i style={{ width: (1 - left / total) * 100 + '%' }} />
          </div>
        )
      })}
    </div>
  )
}

export function Match3Game({ age, onExit, next }: GameProps) {
  const { save, record } = useSave()
  const key = progressKey(age, 'match3')
  const score = (n: number) => save.stars[key + ':' + n] ?? 0
  const [level, setLevel] = useState(() => {
    let n = 1
    while (n < levelCount && score(n)) n++
    return n
  })
  const [map, showMap] = useState(false)
  const [challenge, setChallenge] = useState(false)
  const [round, restart] = useState(0)
  function open(n: number) {
    showMap(false)
    setLevel(n)
    restart(r => r + 1)
    window.scrollTo(0, 0)
  }

  return (
    <Shell title="Три в ряд" onExit={onExit} onRestart={map ? undefined : () => open(level)}
      meta={<span className="meta">{map ? 'Выбери уровень' : gardens[stage(level)] + ' · ' + level + ' / ' + levelCount}</span>}>
      <div className={'fm garden-' + stage(level)}>
        {map ? (
          <div className="fm-map">
            {age === 'y10' && <label><input type="checkbox" checked={challenge}
              onChange={e => setChallenge(e.target.checked)} /> Испытание с ограничением ходов</label>}
            {gardens.map((name, group) => (
              <section key={name} className={'garden-' + group}>
                <h2>{name}</h2>
                <div>
                  {Array.from({ length: 6 }, (_, i) => {
                    const n = group * 6 + i + 1
                    return (
                      <button key={n} disabled={n > 1 && !score(n - 1)} aria-current={level === n}
                        onClick={() => open(n)}>{n}<Stars value={score(n)} /></button>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <Round key={round} age={age} level={level} challenge={challenge} onExit={onExit} next={next}
            onMap={() => showMap(true)} open={open} onWin={stars => {
              record(key, stars)
              record(key + ':' + level, stars)
            }} />
        )}
      </div>
    </Shell>
  )
}

type Props = Pick<GameProps, 'age' | 'next' | 'onExit'> & {
  level: number
  challenge: boolean
  open: (n: number) => void
  onMap: () => void
  onWin: (stars: number) => void
}

const rules: [Piece, string][] = [
  ['across', '4 в ряд — ракета очистит строку.'],
  ['down', '4 по вертикали — ракета очистит столбец.'],
  ['bomb', 'Сложи букву Г или Т. Бомбочка уберёт квадрат 3 × 3.'],
  ['rainbow', '5 в линию — нажми на звезду, затем на фрукт. Исчезнут все такие фрукты.'],
]

function guidance(goals: Counts, board: Board) {
  if (goals.bomb) return board.includes('bomb') ? 'Нажми на бомбочку' : 'Собери фрукты буквой Г или Т'
  if (goals.rainbow) return 'Собери пять одинаковых фруктов в линию'
  if (goals.rockets) return 'Собери четыре одинаковых фрукта в линию'
  if (goals.ice) return 'Собирай фрукты на льду или рядом с ним'
  return 'Меняй соседей местами, чтобы собрать три в ряд'
}

function Round({ age, level, challenge, open, onMap, onWin, next, onExit }: Props) {
  const setup = setupFor(age, level)
  const { goals, size, par, delay } = setup
  const [board, setBoard] = useState(() => createBoard(setup))
  const [ice, setIce] = useState(() => iceFor(setup))
  const [remaining, setRemaining] = useState(goals)
  const [moves, setMoves] = useState(0)
  const [selected, select] = useState<number>()
  const [suggestion, suggest] = useState<Action | null>(() => level === 1 ? hint(board, goals) : null)
  const [message, say] = useState('')
  const [busy, setBusy] = useState(false)
  const [how, setHow] = useState(false)
  const rulesDialog = useRef<HTMLDialogElement>(null)
  const [wave, setWave] = useState<Wave>()
  const [combo, setCombo] = useState(0)
  const [mixing, mix] = useState(false)
  const locked = useRef(false)
  const alive = useRef(true)
  const grid = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; x: number; y: number; index: number } | null>(null)
  const limit = par * 2
  const won = complete(remaining) && !busy
  const lost = challenge && moves >= limit && !busy && !won
  const stars = starsForMoves(moves, par)

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      window.speechSynthesis?.cancel()
    }
  }, [])

  useEffect(() => {
    if (how) rulesDialog.current?.showModal()
  }, [how])

  function showHint() {
    select(undefined)
    say('')
    suggest(hint(board, remaining, ice))
  }

  useEffect(() => {
    if (busy || selected !== undefined || suggestion || !delay || won || lost || how) return
    const t = window.setTimeout(showHint, delay)
    return () => window.clearTimeout(t)
  }, [busy, suggestion, delay, won, lost, how, board, selected, remaining, ice])

  function animate(i: number, frames: Keyframe[], duration: number) {
    const el = grid.current?.children[i]?.firstElementChild
    if (el && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.animate?.(frames, { duration, easing: 'ease-in-out' })
    }
  }

  async function glide([a, b]: Action, source: Board) {
    for (const [i, j] of [[a, b], [b, a]]) {
      const dx = (j % size - i % size) * 107
      const dy = (Math.floor(j / size) - Math.floor(i / size)) * 107
      animate(i, [{ transform: 'none' }, { transform: `translate(${dx}%,${dy}%)` }], 165)
    }
    await wait(160)
    if (alive.current) setBoard(swap(source, [a, b]))
  }

  function fly(step: Wave) {
    if (!grid.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const goal = grid.current.closest('.fm')?.querySelector('.fm-goals')
    if (!goal) return
    for (const i of [...step.hit].slice(0, 8)) {
      const item = step.before[i]
      const target = goal.children[Object.keys(goals).indexOf(goals.any ? 'any' : item)]
      const el = grid.current.children[i]?.querySelector('.fm-token')
      if (!target || !el || !isFruit(item) || !el.animate) continue
      const from = el.getBoundingClientRect()
      const to = target.getBoundingClientRect()
      const token = el.cloneNode() as HTMLElement
      token.classList.add('fm-flight')
      Object.assign(token.style, { left: from.left + 'px', top: from.top + 'px', width: from.width + 'px' })
      goal.appendChild(token)
      const animation = token.animate([
        { transform: 'scale(.9)' },
        { transform: `translate(${to.left - from.left}px,${to.top - from.top}px) scale(.3)`, opacity: .1 },
      ], { duration: 395, easing: 'ease-in' })
      animation.onfinish = () => token.remove()
    }
  }

  async function play(action: Action) {
    if (locked.current || won || lost) return
    locked.current = true
    setBusy(true)
    select(undefined)
    suggest(null)
    say('')
    setCombo(0)
    const result = resolve(board, action, setup, remaining, ice)
    const [a] = action
    if (isFruit(board[a])) {
      playNote(415, .08)
      await glide(action, board)
      if (!alive.current) return
    }
    if (!result) {
      playBad()
      await glide(action, swap(board, action))
      if (!alive.current) return
      say('Попробуй другую пару')
    } else {
      for (const [index, step] of result.waves.entries()) {
        setCombo(index + 1)
        setWave(step)
        fly(step)
        const effect = step.before[step.activated[0]]
        if (effect === 'bomb') playNote(110, .25)
        else if (effect === 'rainbow') playGood()
        else if (effect) playNote(1080, .16)
        else playNote(520 + Math.min(index, 5) * 80, .14)
        await wait(effect ? 380 : 250)
        if (!alive.current) return
        setWave(undefined)
        setRemaining(step.remaining)
        setIce(step.ice)
        setBoard(step.after)
        step.fall.forEach((distance, i) => {
          if (distance) animate(i, [
            { transform: 'translateY(-' + distance * 107 + '%)' },
            { transform: 'translateY(6%)', offset: .82 },
            { transform: 'none' },
          ], 260)
        })
        if (step.spawn.size) {
          playGood()
          say('Новый бонус!')
        } else playNote(278, .055)
        await wait(280)
        if (!alive.current) return
      }
      const count = moves + 1
      setMoves(count)
      if (complete(result.remaining)) {
        onWin(starsForMoves(count, par))
        playWin()
      } else {
        const assist = count % 6 === 0 && needsPattern(result.board, result.remaining)
        if (result.shuffled || assist) {
          say(assist ? 'Приготовим комбинацию для бонуса' : 'Ходов нет, перемешиваем!')
          mix(true)
          await wait(360)
          if (!alive.current) return
          setBoard(assist ? rearrange(result.board, { ...setup, goals: result.remaining }, true) : result.board)
          mix(false)
        } else if (result.waves.length >= 3) speak('Отлично!')
      }
    }
    locked.current = false
    setBusy(false)
  }

  function choose(i: number) {
    if (locked.current || how) return
    say('')
    if (selected === i) {
      select(undefined)
      suggest(null)
      return
    }
    if (selected !== undefined && board[selected] === 'rainbow' && isFruit(board[i])) {
      void play([selected, i])
    } else if (!isFruit(board[i]) && board[i] !== 'rainbow') {
      void play([i, i])
    } else if (selected !== undefined && adjacent(selected, i, size) && isFruit(board[i])) {
      void play([selected, i])
    } else {
      playTap()
      select(i)
      if (suggestion && !suggestion.includes(i)) suggest(null)
    }
  }

  function down(e: PointerEvent<HTMLButtonElement>, index: number) {
    if (busy || !e.isPrimary || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, index }
  }

  function up(e: PointerEvent<HTMLButtonElement>) {
    const start = drag.current
    if (!start || start.id !== e.pointerId) return
    drag.current = null
    const dx = e.clientX - start.x
    const dy = e.clientY - start.y
    const i = start.index
    if (Math.hypot(dx, dy) < e.currentTarget.clientWidth * .34) return choose(i)
    const j = i + (Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : Math.sign(dy) * size)
    if (!board[j] || !adjacent(i, j, size)) return
    if ((isFruit(board[i]) || board[i] === 'rainbow') && isFruit(board[j])) void play([i, j])
    else if (isFruit(board[i]) && board[j] === 'rainbow') void play([j, i])
    else choose(isFruit(board[i]) ? j : i)
  }

  if (won || lost) return (
    <div className="fm-result">
      {won && <div aria-hidden="true" className="fm-confetti">{Array.from({ length: 21 }, (_, i) =>
        <i key={i} style={{ left: i * 5 + '%', animationDelay: i % 6 * .1 + 's' }} />)}</div>}
      <Token piece={won ? 'rainbow' : 'berry'} />
      <h2>{lost ? 'Ходы закончились' : level === levelCount ? 'Все сады пройдены!' : 'Уровень пройден!'}</h2>
      {won && <Stars value={stars} xl />}
      <p>Уровень {level} · {moves} {plural(moves, 'ход', 'хода', 'ходов')}</p>
      <Goals goals={goals} remaining={remaining} />
      <div className="row-actions">
        {won && level < levelCount && <button className="btn primary" onClick={() => open(level + 1)}>Следующий уровень →</button>}
        <button className="btn" onClick={() => open(level)}>Ещё раз</button>
        <button className="ghost" onClick={onMap}>Все уровни</button>
        {won && level === levelCount && next && <button className="ghost" onClick={next.onGo}>{next.emoji} {next.title}</button>}
        <button className="ghost" onClick={onExit}>К списку игр</button>
      </div>
    </div>
  )

  const first = suggestion?.[0]
  const second = suggestion?.[1]
  const arrow = first === undefined || second === undefined || first === second || !isFruit(board[first])
    ? '' : second - first === 1 ? '→' : '↓'
  const prompt = selected !== undefined && board[selected] === 'rainbow' ? 'Выбери фрукт для звезды'
    : suggestion && first !== undefined ? first === second ? 'Нажми на бонус' : board[first] === 'rainbow'
      ? 'Нажми на звезду, затем на выделенный фрукт' : 'Поменяй выделенные фрукты местами'
    : message || guidance(remaining, board)
  return (
    <div className="fm-round">
      <Goals goals={goals} remaining={remaining} />
      <div className={cx('fm-crate', mixing && 'mixing')}>
        <div ref={grid} className="fm-grid" style={{ '--size': size } as CSSProperties}>
          {board.map((piece, i) => {
            const picked = i === selected
            const lit = suggestion?.includes(i)
            const pop = wave?.hit.has(i)
            return (
              <button key={i} data-piece={piece} aria-label={names[piece] + (ice.includes(i) ? ', лёд' : '')}
                aria-pressed={picked} className={cx('fm-cell', ice.includes(i) && 'frozen', lit && 'lit',
                  picked && 'picked', pop && 'popping')}
                onPointerDown={e => down(e, i)} onPointerUp={up}
                onPointerCancel={() => { drag.current = null }}
                onClick={e => { if (e.detail === 0) choose(i) }}>
                <span className="fm-piece"><Token piece={piece} /></span>
                {pop && <i className="fm-dust" />}
                {arrow && i === first && <b className={arrow === '↓' ? 'vertical' : ''}>{arrow}</b>}
                {wave?.activated.includes(i) && (
                  <>
                    <i className={'fm-effect ' + piece} />
                    {(piece === 'across' || piece === 'down') && (
                      <span className={'fm-launch ' + piece}><Token piece={piece} /></span>
                    )}
                    {piece === 'rainbow' && [...wave.hit].map(to => {
                      const dx = to % size - i % size
                      const dy = Math.floor(to / size) - Math.floor(i / size)
                      return <i className="fm-ray" key={to} style={{
                        width: Math.hypot(dx, dy) * 106 + '%',
                        transform: 'rotate(' + Math.atan2(dy, dx) + 'rad)',
                        background: 'hsl(' + to * 53 + ' 95% 65%)',
                      }} />
                    })}
                  </>
                )}
              </button>
            )
          })}
        </div>
      </div>
      <div className="fm-tools">
        <div className="fm-count">
          <span>{challenge ? 'Осталось ' + (limit - moves) : 'Ходов ' + moves}</span>
          {combo > 1 ? <strong>Комбо ×{combo}</strong> : <Stars value={stars} />}
        </div>
        <div className="fm-buttons">
          <button onClick={onMap} disabled={busy}>Уровни</button>
          <button className="fm-help" disabled={busy} onClick={showHint}>Подсказка</button>
          <button disabled={busy} aria-label="Как играть" onClick={() => setHow(!how)} aria-expanded={how}>?</button>
        </div>
        <p role="status">{prompt}</p>
      </div>
      {how && (
        <dialog ref={rulesDialog} className="fm-rules" aria-label="Как играть" onClose={() => setHow(false)}>
          <h2>Как играть</h2>
          <p>Проведи по фрукту или нажми на два соседних. Собери три одинаковых в ряд. Нажимай на бонусы, чтобы их запустить.</p>
          {rules.map(([piece, text]) => <div key={piece}><Token piece={piece} />{text}</div>)}
          <p>Лёд тает от совпадений на нём и рядом по стороне. Для трёх звёзд уложись в {par} {plural(par, 'ход', 'хода', 'ходов')}.</p>
          <button className="btn primary" onClick={() => rulesDialog.current?.close()}>Понятно</button>
        </dialog>
      )}
    </div>
  )
}
