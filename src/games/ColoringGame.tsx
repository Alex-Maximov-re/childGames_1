import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { progressKey } from '../catalog'
import { usePlatform } from '../platform'
import { useSave } from '../save'
import { playAnimalAnswer, playDrop, playTap, playWin, speak, unlockAudio } from '../sound'
import { cx } from '../text'
import type { GameProps, StarScore } from '../types'
import { Shell, Stars, useSpeak } from '../ui'
import { art, BLANK, COLORS, PICTURES, type PaintPicture } from './coloring-art'
import { readAlbum, savePainting, type Album, type Painting } from './paint-album'
import { PaintSheet, SIZE, type Point, type Tool } from './paint-sheet'
import './coloring.css'

const TOOLS = {
  fill: ['Заливка', 'M4 13 13 4l8 8-9 9H9l-5-5z M3 3l9 9 M5 13h15 M20 17q-4 5 0 5t0-5'],
  brush: ['Кисть', 'M9 14 19 3q3-2 2 2L12 17z M9 14c-6-1-3 5-7 6 5 2 11 1 10-3'],
  eraser: ['Ластик', 'M3 14 14 3q1-1 2 0l5 5q1 1 0 2L11 21H8l-5-5q-1-1 0-2 M8 9l8 8 M10 21h12'],
} as const

export function ColoringGame({ age, onExit, next }: GameProps) {
  const [album, setAlbum] = useState<Album>()
  const [page, setPage] = useState<PaintPicture>()
  const [offline, setOffline] = useState(false)
  const [color, setColor] = useState(0)
  useEffect(() => {
    let active = true
    readAlbum(age).then(data => {
      if (active) setAlbum(data)
    }).catch(() => {
      if (active) {
        setAlbum({})
        setOffline(true)
      }
    })
    return () => { active = false }
  }, [age])

  function open(picture?: PaintPicture) {
    setPage(picture)
    window.scrollTo(0, 0)
  }

  function update(id: string, painting?: Painting) {
    setAlbum(previous => {
      const updated = { ...previous }
      if (painting) updated[id] = painting
      else delete updated[id]
      return updated
    })
    void savePainting(age, id, painting).catch(() => setOffline(true))
  }

  return (
    <Shell title={page?.name ?? 'Раскраска'} onExit={page ? () => open() : onExit}>
      {offline && <p role="status">Работы доступны только до выхода из раскраски. Сохрани рисунок в PNG.</p>}
      {!album ? <p className="prompt">Открываем альбом…</p> : page ? (
        <Editor key={page.id} picture={page} age={age} saved={album[page.id]} open={open}
          save={painting => update(page.id, painting)} color={color} setColor={setColor} next={next} />
      ) : (
        <>
          <div className="paint-album-top">
            <h2>Что раскрасим?</h2>
            <button type="button" className="btn primary" onClick={() => open(BLANK)}>✎ Рисовать</button>
          </div>
          <div className="paint-album">
            {(album.blank ? [BLANK, ...PICTURES] : PICTURES).map(item => (
              <button key={item.id} type="button" onClick={() => open(item)} className="paint-tile">
                <span>
                  {album[item.id] && <img alt="" src={album[item.id].png} />}
                  {item !== BLANK && <img alt="" src={art(item.id)} />}
                </span>
                {item === BLANK ? 'Мой рисунок' : item.name}
                {album[item.id]?.finished && <b aria-label="Готово">★</b>}
              </button>
            ))}
          </div>
        </>
      )}
    </Shell>
  )
}

type EditorProps = Pick<GameProps, 'age' | 'next'> & {
  picture: PaintPicture
  saved?: Painting
  open: (picture?: PaintPicture) => void
  save: (painting?: Painting) => void
  color: number
  setColor: (color: number) => void
}

function Editor({ picture, age, next, saved, save, open, color, setColor }: EditorProps) {
  const free = picture === BLANK
  const platform = usePlatform()
  const young = age === 'y12'
  const { record, save: settings } = useSave()
  const view = useRef<HTMLCanvasElement>(null)
  const [sheet, setSheet] = useState<PaintSheet>()
  const [failed, setFailed] = useState(false)
  const [tool, setTool] = useState<Tool>(free ? 'brush' : 'fill')
  const [width, setWidth] = useState(48)
  const [confirm, setConfirm] = useState(false)
  const [result, setResult] = useState<{ png: string; stars: StarScore }>()
  const pointer = useRef<{ id: number; zone: number; last: Point } | null>(null)
  const initial = useRef(saved?.png)
  const [canUndo, setCanUndo] = useState(false)
  const [exportError, setExportError] = useState(false)
  useSpeak(result ? '' : free ? 'Рисуй пальчиком' : picture.name)

  useEffect(() => {
    let active = true
    let current: PaintSheet | undefined
    PaintSheet.load(picture.id, young, initial.current).then(page => {
      if (!active || !view.current) return
      current = page
      page.render(view.current)
      setSheet(page)
    }).catch(() => { if (active) setFailed(true) })
    return () => {
      active = false
      current?.stop()
    }
  }, [picture, young])

  useEffect(() => {
    if (!result || !settings.sound) return
    if (picture.sound) return playAnimalAnswer(picture.sound, picture.name, undefined, picture.pack)
    playWin()
  }, [result, settings.sound, picture])

  function changePage(delta: number) {
    const index = free ? 0 : (PICTURES.indexOf(picture) + delta + PICTURES.length) % PICTURES.length
    open(PICTURES[index])
  }

  function commit(page: PaintSheet, finished = false) {
    setCanUndo(page.canUndo)
    const stars = page.score()
    save(stars ? { png: page.paint.canvas.toDataURL(), finished } : undefined)
    return stars
  }

  function point(event: PointerEvent<HTMLCanvasElement>) {
    const bounds = event.currentTarget.getBoundingClientRect()
    return { x: (event.clientX - bounds.left) * SIZE / bounds.width, y: (event.clientY - bounds.top) * SIZE / bounds.height }
  }

  function begin(event: PointerEvent<HTMLCanvasElement>) {
    if (!sheet || pointer.current || !event.isPrimary || event.button !== 0) return
    const last = point(event)
    const zone = sheet.zoneAt(last)
    if (!zone) return
    event.currentTarget.setPointerCapture(event.pointerId)
    pointer.current = { id: event.pointerId, zone, last }
    sheet.render(event.currentTarget)
    if (tool !== 'fill') {
      sheet.remember()
      move(event)
    }
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    const stroke = pointer.current
    if (!sheet || stroke?.id !== event.pointerId || tool === 'fill') return
    const to = point(event)
    sheet.stroke(stroke.zone, stroke.last, to, COLORS[color][1], width, tool === 'eraser')
    stroke.last = to
    sheet.render(event.currentTarget)
  }

  function end(event: PointerEvent<HTMLCanvasElement>) {
    const stroke = pointer.current
    if (!sheet || stroke?.id !== event.pointerId) return
    pointer.current = null
    if (tool === 'fill') {
      if (event.type !== 'pointerup') return
      sheet.remember()
      sheet.fill(stroke.zone, COLORS[color][1], stroke.last, event.currentTarget)
      void playDrop()
    }
    commit(sheet)
  }

  function undo() {
    if (!sheet || !view.current) return
    sheet.undo()
    sheet.render(view.current)
    commit(sheet)
    playTap()
  }

  function clear() {
    if (!sheet || !view.current) return
    sheet.remember()
    sheet.paint.clearRect(0, 0, SIZE, SIZE)
    sheet.render(view.current)
    commit(sheet)
    setResult(undefined)
    setConfirm(false)
  }

  function finish() {
    if (!sheet || !view.current) return
    sheet.render(view.current)
    const stars = commit(sheet, true)
    if (!stars) return
    if (settings.sound) unlockAudio()
    record(progressKey(age, 'paint'), stars)
    setResult({ stars, png: view.current.toDataURL() })
  }

  async function download() {
    if (!result) return
    const name = picture.name + '.png'
    try {
      if (platform !== 'web' && navigator.canShare) {
        const blob = await (await fetch(result.png)).blob()
        const file = new File([blob], name, { type: 'image/png' })
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file] })
          return
        }
      }
      const link = document.createElement('a')
      link.href = result.png
      link.download = name
      link.click()
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setExportError(true)
    }
  }

  const tools: Tool[] = free ? ['brush', 'eraser'] : young ? [] : ['fill', 'brush', 'eraser']
  if (failed) return <p role="alert">Не удалось открыть рисунок. Вернись в альбом и попробуй ещё раз.</p>
  return (
    <>
      <div hidden={!!result}>
        <div className="paint-nav">
          {!free && <button className="icon-btn" aria-label="Предыдущая картинка" onClick={() => changePage(-1)}>‹</button>}
          <button className="ghost" onClick={() => open()}>▦ Альбом</button>
          <button className="ghost" onClick={() => free ? changePage(1) : open(BLANK)}>{free ? 'Картинки' : '✎ Рисовать'}</button>
          {!free && <button className="icon-btn" aria-label="Следующая картинка" onClick={() => changePage(1)}>›</button>}
        </div>
        <div className={cx('paint-work', young && 'young', tools.length > 0 && 'tools')}>
          <div className="paint-paper">
            <canvas ref={view} width={SIZE} height={SIZE} aria-label={picture.name}
              onPointerDown={begin} onPointerMove={move} onPointerUp={end}
              onPointerCancel={end} onLostPointerCapture={end} />
          </div>
          <div className="paint-panel">
            <div className="paint-colors" role="group" aria-label="Краски">
              {COLORS.slice(0, young ? 8 : 12).map(([name, hex], index) => (
                <button key={name} className="paint-color" style={{ backgroundColor: hex }}
                  aria-label={name} aria-pressed={tool !== 'eraser' && color === index}
                  onClick={() => {
                    setColor(index)
                    if (tool === 'eraser') setTool('brush')
                    speak(name)
                  }}>
                  {tool !== 'eraser' && color === index && <span aria-hidden="true">✓</span>}
                </button>
              ))}
            </div>
            {tools.length > 0 && (
              <div className="paint-tools">
                {tools.map(id => (
                  <button key={id} className="icon-btn" aria-label={TOOLS[id][0]} title={TOOLS[id][0]}
                    aria-pressed={tool === id} onClick={() => setTool(id)}>
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                      strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"><path d={TOOLS[id][1]} /></svg>
                  </button>
                ))}
                {tool !== 'fill' && !young && (
                  <button className="icon-btn" aria-label={`Толщина кисти: ${width}. Изменить`}
                    onClick={() => setWidth(width === 48 ? 88 : width === 88 ? 20 : 48)}>
                    <i style={{ width: width / 4 + 3, backgroundColor: COLORS[color][1] }} />
                  </button>
                )}
              </div>
            )}
            <div className="paint-actions">
              <button className="icon-btn" disabled={!canUndo} aria-label="Отменить" onClick={undo}>↶</button>
              <button className="icon-btn" aria-label="Очистить лист" disabled={!saved} onClick={() => setConfirm(true)}>
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />
                </svg>
              </button>
              <button className="btn primary" disabled={!sheet || !saved} onClick={finish}>Готово</button>
            </div>
          </div>
        </div>
      </div>
      {result && (
        <section className="paint-result">
          <h2>Вот это красота!</h2>
          <Stars value={result.stars} xl />
          <img alt={picture.name} src={result.png} />
          <div className="row-actions">
            <button className="btn primary" onClick={() => changePage(1)}>Ещё картинка</button>
            <button className="btn" onClick={download}>Сохранить PNG</button>
            <button className="btn" onClick={() => open()}>В альбом</button>
          </div>
          {exportError && <p role="alert">Не удалось сохранить файл. Можно попробовать ещё раз.</p>}
          <button className="ghost" onClick={() => setResult(undefined)}>Продолжить</button>
          <button className="ghost" onClick={() => setConfirm(true)}>Начать заново</button>
          {next && <button className="ghost" onClick={next.onGo}>Дальше · {next.title}</button>}
        </section>
      )}
      {confirm && (
        <dialog className="paint-dialog" ref={element => { if (element && !element.open) element.showModal() }}
          onCancel={() => setConfirm(false)} aria-label="Очистить лист">
          <h2>Стереть рисунок?</h2>
          <button className="btn" onClick={() => setConfirm(false)}>Оставить</button>
          <button className="btn primary" onClick={clear}>Стереть</button>
        </dialog>
      )}
    </>
  )
}
