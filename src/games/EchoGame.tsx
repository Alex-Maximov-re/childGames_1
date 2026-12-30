import { useEffect, useRef, useState } from 'react'
import { initBackgroundMusic } from '../background-music'
import { progressKey } from '../catalog'
import { useSave } from '../save'
import { playBad, playGood, playWin, speak } from '../sound'
import { SoundButton } from '../SoundButton'
import type { AgeId, GameProps } from '../types'
import { Stars } from '../ui'
import { badges, fields, modes, sequence, settings, starsForMistakes, type Mode } from './echo'
import { art, EchoBoard } from './EchoBoard'
import { echoInstrument } from './echoAudio'
import './echo.css'

type Game = { age: AgeId; field: number; mode: Mode; level: number }
type Phase = 'practice' | 'watch' | 'repeat' | 'wrong' | 'right' | 'done' | 'free' | 'playback'
const sun = (n: number) => import.meta.env.BASE_URL + 'meadow/sun' + n + '.png'

function Header({ back, mood, restart }: { back: () => void; mood: number; restart?: () => void }) {
  return <header className="echo-header">
    <button aria-label="Назад" onClick={back}>←</button>
    <div><img src={sun(mood)} alt="" />Лучик</div>
    <SoundButton />
    {restart && <button aria-label="Начать заново" onClick={restart}>↻</button>}
  </header>
}

export function EchoGame({ age, onExit, next }: GameProps) {
  const { save } = useSave()
  const [field, setField] = useState<number>()
  const [mode, setMode] = useState<Mode>()
  const [game, setGame] = useState<Game>()
  const [key, setKey] = useState(0)
  const scores = save.echo.scores[[age, field, mode].join(':')] ?? []
  function start(g: Game) {
    setGame(g)
    setKey(k => k + 1)
    window.scrollTo(0, 0)
  }
  function choose() {
    setGame(undefined)
    setMode(undefined)
    setField(undefined)
    window.scrollTo(0, 0)
  }
  function back() {
    if (game) setGame(undefined)
    else if (mode) setMode(undefined)
    else if (field !== undefined) choose()
    else onExit()
  }

  return <main className="echo" style={{ backgroundImage: 'url(' + import.meta.env.BASE_URL + 'meadow/meadow.jpg)' }}>
    <div className="echo-inner">
      {game ? <Round key={key} game={game} back={back} choose={choose} start={start} next={next} /> :
        <>
          <Header back={back} mood={0} />
          <h1>{field === undefined ? 'Повторюшка' : fields[field]}</h1>
          {field === undefined ? <>
            <h2>Выбери поле</h2>
            <div className="echo-fields">
              {fields.map((name, i) => <button key={name} onClick={() => setField(i)}>
                <img src={art('theme' + i + '.jpg')} alt="" />
                {name}
                <small>Пройдено уровней · {save.echo.scores[age + ':' + i + ':copy']?.length ?? 0}/10</small>
              </button>)}
            </div>
            <details><summary>Мои достижения · {save.echo.medals.length} из 8</summary>
              {badges.map(([title, text], i) => <p key={title}>
                {save.echo.medals.includes(i) ? '🏅' : '🔒'} {title}<small>{text}</small>
              </p>)}
            </details>
          </> : !mode ? <>
            <h2>Как играем?</h2>
            <div className="echo-modes">
              {(Object.keys(modes) as Mode[]).filter(m => m !== 'reverse' || age === 'y79').map(m =>
                <button key={m} disabled={m === 'listen' && !save.sound} onClick={() => {
                  if (m === 'free' || m === 'record') start({ field, age, mode: m, level: 1 })
                  else setMode(m)
                }}>{modes[m][0]}
                  <small>{m === 'listen' && !save.sound ? 'Включи звук, чтобы играть' : modes[m][1]}</small>
                  {m === 'record' && <small>Лучший результат · {save.echo.records[age + ':' + field] ?? 0}</small>}
                </button>)}
            </div>
          </> : <>
            <h2>{modes[mode][0]} · Выбери уровень</h2>
            {mode === 'listen' && !save.sound && <p className="echo-strip">Включи звук</p>}
            <div className="echo-levels">
              {Array.from({ length: 10 }, (_, i) =>
                <button key={i} className={scores.length === i ? 'gold' : ''}
                  disabled={i > scores.length || (mode === 'listen' && !save.sound)}
                  onClick={() => start({ field, age, level: i + 1, mode })}>
                  {i + 1}
                  {i > scores.length ? <small>🔒</small> : <Stars value={scores[i] ?? 0} />}
                </button>)}
            </div>
          </>}
        </>}
    </div>
  </main>
}

type Props = Pick<GameProps, 'next'> & {
  game: Game; back: () => void; choose: () => void; start: (game: Game) => void
}

function Round({ game, back, choose, start, next }: Props) {
  const { field, mode, age, level } = game
  const { save, recordEcho, record } = useSave()
  const { count, length, hints, speed } = settings(age, level, mode)
  const listening = mode === 'listen'
  const endless = mode === 'record'
  const free = mode === 'free'
  const muted = listening && !save.sound
  const [tutorial, setTutorial] = useState(!save.echo.taught && mode === 'copy')
  const [phase, setPhase] = useState<Phase>(free ? 'free' : listening ? 'practice' : 'watch')
  const [chain, setChain] = useState(() => sequence(count, tutorial ? 1 : length))
  const [cursor, setCursor] = useState(0)
  const [lit, setLit] = useState<number | null>(null)
  const [round, setRound] = useState(0)
  const [errors, setErrors] = useState(0)
  const [misses, setMisses] = useState(0)
  const [used, setUsed] = useState(0)
  const [recording, setRecording] = useState(false)
  const [track, setTrack] = useState<{ index: number; time: number }[]>([])
  const [initial] = useState(save.echo.medals)
  const player = useRef<ReturnType<typeof echoInstrument> | null>(null)
  const flash = useRef<number | undefined>(undefined)
  const pace = Math.max(speed, field === 2 ? 750 : 0) * (misses >= 2 ? 1.45 : 1)
  const prompt = tutorial ? 'Смотри, а потом нажми такую же кнопку!' :
    listening ? 'Запомни звуки!' : mode === 'reverse' ? 'Повтори в обратном порядке!' : 'Смотри и запоминай!'

  useEffect(() => {
    const music = initBackgroundMusic()
    music.quiet(true)
    return () => {
      music.quiet(false)
      window.clearTimeout(flash.current)
      window.speechSynthesis?.cancel()
    }
  }, [])

  useEffect(() => {
    const instrument = echoInstrument(field)
    player.current = instrument
    return () => instrument.stop()
  }, [field, save.sound])

  useEffect(() => {
    if (muted && phase !== 'done' && phase !== 'right') {
      setPhase('practice')
      setLit(null)
      setCursor(0)
    }
  }, [muted, phase])

  useEffect(() => {
    if (muted || (phase !== 'watch' && phase !== 'playback')) return
    let cancelled = false
    const timers: number[] = []
    function wait(ms: number) {
      return new Promise<void>(resolve => timers.push(window.setTimeout(resolve, ms)))
    }
    async function show() {
      const playback = phase === 'playback'
      await wait(240)
      if (cancelled) return
      if (!playback) {
        const spoken = new Promise<void>(resolve => {
          if (!speak(misses ? 'Давай ещё раз!' : prompt, resolve)) resolve()
        })
        await Promise.race([spoken, wait(tutorial ? 4400 : 2800)])
        if (cancelled) return
        window.speechSynthesis?.cancel()
      }
      await Promise.race([player.current?.ready, wait(1400)])
      const notes = playback ? track : chain.map(index => ({ index, time: 0 }))
      for (let i = 0; i < notes.length; i++) {
        if (cancelled) return
        const { index, time } = notes[i]
        if (!listening) setLit(index)
        const step = playback && notes[i+1] ? notes[i+1].time - time : pace + 190
        const on = Math.max(12, Math.min(pace, step * .8))
        player.current?.play(index, on / 1000)
        await wait(on)
        if (cancelled) return
        setLit(null)
        await wait(step - on)
      }
      if (!cancelled) setPhase(playback ? 'free' : 'repeat')
    }
    void show()
    return () => {
      cancelled = true
      timers.forEach(id => window.clearTimeout(id))
      window.speechSynthesis?.cancel()
    }
  }, [phase, chain, track, listening, pace, misses, prompt, tutorial, muted])

  useEffect(() => {
    if (phase !== 'wrong' && phase !== 'right') return
    const cheer = phase === 'right' && round !== 2
      ? window.setTimeout(playGood, field === 2 ? 675 : 325)
      : undefined
    const timer = window.setTimeout(() => {
      setLit(null)
      setCursor(0)
      if (phase === 'wrong' && endless) {
        setPhase('done')
        return
      }
      if (phase === 'right') {
        if (tutorial) {
          recordEcho({ kind: 'taught' })
          setTutorial(false)
          setChain(sequence(count, length))
        } else if (endless) {
          setChain([...chain, ...sequence(count, 1)])
        } else if (round === 2) {
          playWin()
          setPhase('done')
          return
        } else {
          setRound(round + 1)
          setChain(sequence(count, length, chain))
        }
      }
      setPhase('watch')
    }, 850)
    return () => {
      window.clearTimeout(cheer)
      window.clearTimeout(timer)
    }
  }, [phase, chain, count, length, round, tutorial, endless, recordEcho, field])

  function replay() {
    window.clearTimeout(flash.current)
    setLit(null)
    setCursor(0)
    setPhase('watch')
  }

  const ready = !muted && (phase === 'repeat' || phase === 'free' || phase === 'practice')
  function press(index: number) {
    if (!ready) return
    window.clearTimeout(flash.current)
    setLit(index)
    if (phase === 'repeat') {
      const expected = chain[mode === 'reverse' ? chain.length - cursor - 1 : cursor]
      if (expected !== index) {
        playBad()
        if (!tutorial) setErrors(errors + 1)
        setMisses(misses + 1)
        setPhase('wrong')
        return
      }
      setCursor(cursor + 1)
      if (cursor + 1 === chain.length) {
        setMisses(0)
        setPhase('right')
        if (!tutorial) {
          const stars = round === 2 && !endless ? starsForMistakes(errors) : undefined
          recordEcho({ ...game, kind: 'solved', length: chain.length, stars })
          if (stars) record(progressKey(age, 'echo'), stars)
        }
      }
    } else if (recording) {
      const now = performance.now()
      setTrack([...track, { index, time: now }])
      if (track.length === 63) {
        setRecording(false)
        recordEcho({ kind: 'recorded' })
      }
    }
    player.current?.play(index, field === 2 ? .77 : .48)
    if (phase !== 'repeat' || cursor + 1 < chain.length) {
      flash.current = window.setTimeout(() => setLit(null), 190)
    }
  }

  const best = save.echo.records[age + ':' + field] ?? 0
  const mood = phase === 'right' ? 5 : phase === 'wrong' ? 6 : phase === 'watch' ? 3 :
    phase === 'playback' ? 4 : lit !== null ? 2 : 1
  const status = muted ? 'Включи звук' : phase === 'practice' ? 'Попробуй кнопки!' :
    phase === 'playback' ? 'Твоя мелодия' : free ? recording ? 'Идёт запись' : 'Играй как хочешь!' :
    phase === 'wrong' ? 'Попробуем ещё раз!' : phase === 'right' ? 'Отлично!' :
    phase === 'watch' ? listening ? 'Слушай и запоминай!' : 'Смотри и запоминай!' :
    mode === 'reverse' ? 'Начни с конца!' : 'Твоя очередь!'
  if (phase === 'done' && endless) return <>
    <Header back={back} mood={6} />
    <section className="echo-result">
      <img src={sun(7)} alt="" />
      <h1>Цепочка: {chain.length - 1}</h1>
      <p>Личный рекорд: {best}</p>
      <button className="gold" onClick={() => start(game)}>Ещё раз</button>
      <button onClick={choose}>Сменить поле</button>
    </section>
  </>
  if (phase === 'done') return <>
    <Header back={back} mood={5} />
    <section className="echo-result">
      <img src={sun(7)} alt="" />
      <h1>Уровень {level} пройден!</h1>
      <Stars value={starsForMistakes(errors)} xl />
      <p>{errors ? 'Ошибок: ' + errors : 'Всё с первого раза!'}</p>
      {save.echo.medals.filter(i => !initial.includes(i)).map(i => <p key={i}>🏅 {badges[i][0]}</p>)}
      {level < 10 && <button className="gold" onClick={() => start({ ...game, level: level + 1 })}>Следующий уровень</button>}
      <button onClick={() => start(game)}>Ещё раз</button>
      <button onClick={choose}>Сменить поле</button>
      {next && <button onClick={next.onGo}>Дальше · {next.title}</button>}
    </section>
  </>
  return <div className="echo-round">
    <Header mood={mood} back={back} restart={() => start(game)} />
    <h1>{fields[field]}</h1>
    <div className="echo-strip">
      {free ? modes.free[0] + ' · ' + track.length + '/64' :
        endless ? 'Цепочка: ' + chain.length + ' · Рекорд: ' + best :
        tutorial ? 'Пробный раунд' : <>Уровень {level} из 10
          {[0,1,2].map(n => <i key={n} className={n < round + Number(phase === 'right') ? 'filled' : ''} />)}
        </>}
    </div>
    <h2 aria-live="polite">{status}</h2>
    {!free && <div className="echo-steps" aria-label={'Повторено ' + cursor + ' из ' + chain.length}>
      {chain.length > 10 ? <b>{cursor} / {chain.length}</b> :
        chain.map((_, i) => <i key={i} className={i < cursor ? 'filled' : ''} />)}
    </div>}
    <EchoBoard field={field} count={count} ready={ready} active={lit} onPress={press}
      effect={phase === 'watch' || phase === 'playback' ? 'show' :
        phase === 'wrong' ? 'wrong' : phase === 'right' ? 'right' : 'pressed'} />
    <div className="echo-actions">
      {free ? <>
        <button disabled={phase === 'playback'} className="gold" onClick={() => {
          if (!recording) setTrack([])
          else if (track.length) recordEcho({ kind: 'recorded' })
          setRecording(!recording)
        }}>{recording ? '■ Стоп' : '● Запись'}</button>
        <button disabled={recording || !track.length} onClick={() => {
          window.clearTimeout(flash.current)
          setLit(null)
          setPhase(phase === 'free' ? 'playback' : 'free')
        }}>{phase === 'playback' ? 'Стоп' : '▶ Послушать'}</button>
      </> : phase === 'practice' ? <button className="gold" disabled={muted} onClick={replay}>Начать</button> :
        tutorial ? <button onClick={() => {
          recordEcho({ kind: 'taught' })
          setTutorial(false)
          setChain(sequence(count, length))
          setMisses(0)
          replay()
        }}>Пропустить обучение</button> :
        <button className="gold" disabled={!ready || used >= hints} onClick={() => {
          setUsed(used + 1)
          replay()
        }}>⟳ Повторить · {hints - used}</button>}
      <button onClick={choose}>Сменить поле</button>
    </div>
  </div>
}
