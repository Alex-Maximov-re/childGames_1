import { useId, useRef, useState, type PointerEvent } from 'react'
import { progressKey } from '../catalog'
import { useSave } from '../save'
import { playNote, playWin } from '../sound'
import type { GameProps, StarScore } from '../types'
import { Shell, Stars } from '../ui'
import {
  FIGURES, TAN_COLOR, TAN_IDS, TAN_NAME, boundsOf, nearEdge, orientationMatches,
  place, pointInPoly, sameShape, type Figure, type Pose, type Pt, type TanId,
} from './tangram'
import './tangram.css'

const modes = ['По цветам', 'С границами', 'Силуэт'] as const
type Mode = typeof modes[number]
type Move = { piece: TanId; slot: TanId }
const tray: TanId[] = ['big1', 'square', 'small1', 'para', 'medium', 'small2', 'big2']
const sample = TAN_IDS.map(piece => ({ piece, slot: piece }))

function points(poly: Pt[]) {
  return poly.map(p => p.x + ',' + p.y).join(' ')
}

function frame(polys: Pt[][], pad: number) {
  const box = boundsOf(polys)
  return {
    x: box.minX - pad, y: box.minY - pad,
    width: box.maxX - box.minX + 2 * pad, height: box.maxY - box.minY + 2 * pad,
  }
}

function shade(hex: string, delta: number) {
  return '#' + hex.slice(1).replace(/../g, channel =>
    Math.min(255, Math.max(0, parseInt(channel, 16) + delta)).toString(16).padStart(2, '0'))
}

function tile(id: TanId, poly: Pt[], prefix: string) {
  const key = prefix + id
  const shape = points(poly)
  return (
    <g key={id} strokeLinejoin="round">
      <linearGradient id={key} x2="35%" y2="100%">
        <stop stopColor={shade(TAN_COLOR[id], 27)} />
        <stop offset="1" stopColor={shade(TAN_COLOR[id], -7)} />
      </linearGradient>
      <polygon points={shape} transform="translate(0 .04)" fill={shade(TAN_COLOR[id], -55)} />
      <polygon points={shape} fill={`url(#${key})`} stroke="#fff6e5" strokeWidth=".027" />
    </g>
  )
}

function Piece({ id, pose, scale }: { id: TanId; pose: Pose; scale?: number }) {
  const prefix = useId()
  const poly = place(id, pose)
  const { x, y, width, height } = frame([poly], .09)
  return (
    <svg aria-hidden="true" viewBox={[x, y, width, height].join(' ')}
      width={scale && width * scale} height={scale && height * scale}>
      {tile(id, poly, prefix)}
    </svg>
  )
}

function Picture({ figure, moves, mode, highlight, finished, onPick }: {
  figure: Figure; moves: Move[]; mode: Mode; highlight?: TanId; finished?: boolean
  onPick?: (point: Pt) => void
}) {
  const prefix = useId()
  const { x, y, width, height } = frame(Object.values(figure.polys), .2)
  return (
    <svg viewBox={[x, y, width, height].join(' ')} aria-label={figure.name} strokeLinejoin="round">
      {TAN_IDS.map(slot => (
        <polygon key={slot} points={points(figure.polys[slot])} transform="translate(0 -.035)" fill="#bd905a" />
      ))}
      {TAN_IDS.map(slot => {
        const filled = moves.some(m => m.slot === slot)
        const hint = highlight === slot
        const color = mode === 'По цветам' ? shade(TAN_COLOR[slot], 66) : '#e2bb89'
        const shape = points(figure.polys[slot])
        return (
          <g key={slot}>
            <polygon points={shape} fill="#d7ad78" stroke="#d7ad78" strokeWidth=".018" />
            {!filled && (hint || mode !== 'Силуэт') && (
              <polygon points={shape} fill={hint ? '#fff4af' : color}
                stroke={hint ? '#f4622f' : '#fff2d5'} strokeWidth={hint ? .074 : .038} />
            )}
          </g>
        )
      })}
      {moves.map(({ piece, slot }) => tile(piece, figure.polys[slot], prefix))}
      {finished && <image className="tan-art" href={`${import.meta.env.BASE_URL}images/tangram/${figure.id}.svg`}
        x={x} y={y} width={width} height={height} />}
      {onPick && TAN_IDS.filter(slot => !moves.some(m => m.slot === slot)).map(slot => (
        <polygon key={slot} points={points(figure.polys[slot])} fill="transparent" data-slot={slot}
          role="button" aria-label={'Место для детали «' + TAN_NAME[slot] + '»'} tabIndex={0}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onPick(figure.poses[slot])
            }
          }} />
      ))}
    </svg>
  )
}

function startingPoses(figure: Figure, mode: Mode) {
  if (mode !== 'Силуэт') return figure.poses
  const poses = { ...figure.poses }
  for (const id of TAN_IDS) {
    const target = figure.poses[id]
    poses[id] = { ...target, rot: (target.rot + 45 * (1 + Math.floor(Math.random() * 7))) % 360,
      flip: id === 'para' && Math.random() > .5 }
  }
  return poses
}

export function TangramGame(props: GameProps) {
  const [index, setIndex] = useState(0)
  const [round, setRound] = useState(0)
  const [mode, setMode] = useState<Mode>(props.age === 'y5' ? 'По цветам' : 'С границами')
  const go = (step: number) => setIndex((index + step + FIGURES.length) % FIGURES.length)
  return (
    <Shell title="Танграм" onExit={props.onExit} onRestart={() => setRound(round + 1)}
      meta={<span className="meta">Фигура {index + 1} из {FIGURES.length}</span>}>
      <Round key={index + '-' + round} {...props} figure={FIGURES[index]} mode={mode} setMode={setMode} go={go} />
    </Shell>
  )
}

type RoundProps = GameProps & { figure: Figure; mode: Mode; setMode: (mode: Mode) => void; go: (step: number) => void }

function Round({ figure, age, next, onExit, mode, setMode, go }: RoundProps) {
  const { record } = useSave()
  const board = useRef<HTMLDivElement>(null)
  const drag = useRef<{ pointer: number; piece: TanId; start: Pt; moved: boolean } | null>(null)
  const [ghost, setGhost] = useState<(Pt & { scale: number }) | null>(null)
  const [poses, setPoses] = useState(() => startingPoses(figure, mode))
  const [moves, setMoves] = useState<Move[]>([])
  const [selected, select] = useState<TanId>()
  const [highlight, setHighlight] = useState<TanId>()
  const [message, say] = useState('')
  const [large, enlarge] = useState(false)
  const [misses, setMisses] = useState(0)
  const finished = moves.length === TAN_IDS.length
  const stars: StarScore = misses <= 8 ? 3 : misses <= 18 ? 2 : 1
  const used = (id: TanId) => moves.some(m => m.piece === id)
  const free = TAN_IDS.filter(slot => !moves.some(m => m.slot === slot))
  const fits = (id: TanId, slot: TanId) => sameShape(id, slot) && (mode === 'По цветам' ||
    orientationMatches(id, poses[id].rot, poses[id].flip, figure.poses[slot]))

  function choose(piece?: TanId) {
    select(piece)
    setHighlight(undefined)
    enlarge(false)
    say('')
  }

  function commit(piece: TanId, slot: TanId) {
    if (used(piece) || !free.includes(slot)) return
    setMoves([...moves, { piece, slot }])
    choose()
    if (free.length === 1) {
      record(progressKey(age, 'tangram'), stars)
      playWin()
    } else playNote(659, .09)
  }

  function drop(point: Pt, piece = selected) {
    if (large) return enlarge(false)
    if (!piece || finished) return
    const candidates = free.filter(slot => sameShape(piece, slot))
    const target = candidates.find(slot => pointInPoly(point, figure.polys[slot])) ??
      candidates.find(slot => nearEdge(point, figure.polys[slot], .14) && fits(piece, slot))
    if (target && fits(piece, target)) return commit(piece, target)
    setMisses(misses + 1)
    if (!target) say('Попробуй другое место')
    else say(piece === 'para' && poses[piece].flip !== figure.poses[target].flip ? 'Отрази деталь' : 'Поверни деталь')
  }

  function hint() {
    const piece = selected ?? tray.find(id => !used(id))
    if (!piece) return
    const slot = free.find(id => fits(piece, id)) ?? free.find(id => sameShape(piece, id))
    if (!slot) return
    if (highlight !== slot) {
      choose(piece)
      setHighlight(slot)
      say('Поставь деталь на выделенное место')
    } else if (!fits(piece, slot)) {
      setPoses({ ...poses, [piece]: figure.poses[slot] })
      say('Теперь деталь повёрнута правильно')
    } else commit(piece, slot)
  }

  function turn(reflect: boolean) {
    if (!selected) return
    const pose = poses[selected]
    setPoses({ ...poses, [selected]: reflect ? { ...pose, flip: !pose.flip } : { ...pose, rot: (pose.rot + 45) % 360 } })
    say('')
  }

  function matrix() {
    return board.current?.querySelector('svg')?.getScreenCTM()
  }

  function release(x: number, y: number, piece = selected) {
    const transform = matrix()
    if (transform) drop(new DOMPoint(x, y).matrixTransform(transform.inverse()), piece)
  }

  function start(e: PointerEvent<HTMLButtonElement>, piece: TanId) {
    if (e.button !== 0 || !e.isPrimary || drag.current) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { pointer: e.pointerId, piece, start: { x: e.clientX, y: e.clientY }, moved: false }
    choose(piece)
  }

  function move(e: PointerEvent) {
    const d = drag.current
    if (!d || d.pointer !== e.pointerId) return
    if (!d.moved && Math.hypot(e.clientX - d.start.x, e.clientY - d.start.y) < 6) return
    d.moved = true
    setGhost({ x: e.clientX, y: e.clientY, scale: matrix()?.a ?? 50 })
  }

  function end(e: PointerEvent) {
    const d = drag.current
    if (!d || d.pointer !== e.pointerId) return
    drag.current = null
    setGhost(null)
    if (d.moved && e.type === 'pointerup') release(e.clientX, e.clientY, d.piece)
  }

  return (
    <section className="tan" data-figure={figure.id}>
      <div className="tan-nav">
        <button aria-label="Предыдущая фигура" onClick={() => go(-1)}>‹</button>
        <h2>{figure.name}</h2>
        <button aria-label="Следующая фигура" onClick={() => go(1)}>›</button>
      </div>
      <div className="tan-wood">
        <div className="tan-board" ref={board} onClick={e => release(e.clientX, e.clientY)}>
          <Picture figure={figure} mode={mode} moves={moves} finished={finished} highlight={highlight}
            onPick={finished ? undefined : point => drop(point)} />
        </div>
      </div>
      {finished ? (
        <div className="tan-result">
          <h2 role="status">Все семь деталей на месте!</h2>
          <Stars value={stars} xl />
          <button className="btn primary" onClick={() => go(1)}>Следующая фигура →</button>
          <div className="row-actions">
            <button className="ghost" onClick={onExit}>К списку игр</button>
            {next && <button className="ghost" onClick={next.onGo}>{next.emoji} {next.title}</button>}
          </div>
        </div>
      ) : (
        <>
          <div className="tan-status">
            <span aria-live="polite">Собрано {moves.length} из 7</span>
            <button className={'tan-sample' + (large ? ' expanded' : '')} onClick={() => enlarge(!large)}
              aria-label={large ? 'Уменьшить образец' : 'Увеличить образец'}>
              <Picture figure={figure} moves={sample} mode={mode} />
            </button>
            <button aria-label={'Режим игры. ' + mode} onClick={() => {
              const nextMode = modes[(modes.indexOf(mode) + 1) % modes.length]
              setMode(nextMode)
              setPoses(startingPoses(figure, nextMode))
              choose()
            }}>{mode} ⇄</button>
          </div>
          <div className="tan-tray" onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
            {tray.map(piece => (
              <button key={piece} data-tan={piece} aria-label={TAN_NAME[piece]} aria-pressed={selected === piece}
                disabled={used(piece)} onPointerDown={e => start(e, piece)} onClick={e => { if (!e.detail) choose(piece) }}>
                {used(piece) ? '✓' : <Piece id={piece} pose={poses[piece]} />}
              </button>
            ))}
            <button aria-label="Отменить ход" disabled={!moves.length}
              onClick={() => { setMoves(moves.slice(0, -1)); choose() }}>↶</button>
          </div>
          <div className="tan-actions">
            <button disabled={!selected || mode === 'По цветам'} onClick={() => turn(false)}>↻ Повернуть</button>
            <button disabled={selected !== 'para' || mode === 'По цветам'} onClick={() => turn(true)}>↔ Отразить</button>
            <button onClick={hint}>Подсказка</button>
          </div>
          <p role="status">{message || (selected ? 'Нажми на подходящее место' : 'Выбери деталь или перетащи её на доску')}</p>
        </>
      )}
      {ghost && selected && <div className="tan-float" style={{ left: ghost.x, top: ghost.y }}>
        <Piece id={selected} pose={poses[selected]} scale={ghost.scale} />
      </div>}
    </section>
  )
}
