import { useEffect, useRef, useState } from 'react'
import { ANIMAL_PHOTO_CREDITS } from '../animalCredits'
import { totalStars } from '../catalog'
import { art } from './Meadow'
import { usePlatform } from '../platform'
import { APP_VERSION, platformTitle, platformWhere } from '../product'
import { randInt } from '../random'
import { useSave } from '../save'
import { playBad, playGood } from '../sound'
import { cx, plural } from '../text'
import { DigitPad } from '../ui'

export function ParentGate({ onExit, onSuccess }: { onExit: () => void; onSuccess: () => void }) {
  const [task] = useState(() => {
    const left = randInt(6, 14)
    const right = randInt(6, 14)
    return { left, right, answer: left + right }
  })
  const [value, setValue] = useState('')
  const [tries, setTries] = useState(0)
  const [error, setError] = useState(false)
  const valueRef = useRef('')
  const triesRef = useRef(0)
  const failed = tries >= 3

  function push(digit: string) {
    if (failed || valueRef.current.length >= 2) return
    valueRef.current += digit
    setValue(valueRef.current)
    setError(false)
  }

  function back() {
    if (failed) return
    valueRef.current = valueRef.current.slice(0, -1)
    setValue(valueRef.current)
    setError(false)
  }

  function submit() {
    if (failed || valueRef.current === '') return
    if (Number(valueRef.current) === task.answer) {
      playGood()
      onSuccess()
      return
    }
    triesRef.current += 1
    setTries(triesRef.current)
    setError(true)
    valueRef.current = ''
    setValue('')
    playBad()
  }

  useEffect(() => {
    if (failed) return
    function onKey(event: KeyboardEvent) {
      if (event.key >= '0' && event.key <= '9') push(event.key)
      else if (event.key === 'Backspace') {
        event.preventDefault()
        back()
      } else if (event.key === 'Enter') submit()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <main>
      <h1>Для взрослых</h1>
      {failed ? (
        <section className="panel">
          <p>Пример не сошёлся. Попросите взрослого и откройте раздел ещё раз с главной.</p>
          <button type="button" className="btn primary" onClick={onExit}>
            На главную
          </button>
        </section>
      ) : (
        <section className="panel">
          <p>Дальше звук, звёзды и короткие правила. Решите пример, чтобы открыть раздел.</p>
          <p className="expr">
            {task.left} + {task.right}
          </p>
          <p className={cx('answer-line', error && 'bad')}>{value || '…'}</p>
          {error && <p className="hint">Попыток осталось: {3 - tries}</p>}
          <DigitPad onDigit={push} onBack={back} onOk={submit} />
        </section>
      )}
    </main>
  )
}

export function Parents({ onNews }: { onNews: () => void }) {
  const platform = usePlatform()
  const { save, toggleSound, resetProgress } = useSave()
  const where = platformWhere(platform)
  const [ask, setAsk] = useState(false)
  const [note, setNote] = useState('')
  const earned = totalStars(save.stars)

  return (
    <main className="adults">
      <h1><img alt="" src={art('family')} />Родителям</h1>
      <button role="switch" aria-checked={save.sound} className="panel audio-switch" onClick={toggleSound}>
        <span aria-hidden="true">{save.sound ? '🔊' : '🔇'}</span> Звук и музыка <i />
      </button>
      <section className="panel">
        <h2>⭐ {earned} {plural(earned, 'звезда', 'звезды', 'звёзд')}</h2>
        <p>Прогресс {where}</p>
        {ask ? (
          <div className="row-actions">
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                resetProgress()
                setAsk(false)
                setNote(platform === 'web' ? 'Звёзды стёрты в этом браузере.' : 'Звёзды стёрты с этого устройства.')
              }}
            >
              Да, стереть
            </button>
            <button type="button" className="btn" onClick={() => setAsk(false)}>
              Оставить
            </button>
          </div>
        ) : (
          <button type="button" className="btn" onClick={() => setAsk(true)}>
            Стереть звёзды
          </button>
        )}
        {note && <p className="hint">{note}</p>}
      </section>
      <section className="panel info">
        <details>
          <summary>✉️ Обратная связь</summary>
          <p>Напишите нам на <a href="mailto:aleks.maksimov.re@gmail.com">aleks.maksimov.re@gmail.com</a>.</p>
        </details>
        <details>
          <summary>🖼️ Авторы иллюстраций</summary>
          <p>В игре «Угадать животное» фотографии с Wikimedia Commons.</p>
          <ul className="credits">
            {ANIMAL_PHOTO_CREDITS.map(item => (
              <li key={item.name}>{item.name}: {item.author}, {item.license}</li>
            ))}
          </ul>
          <p>В «Угадай по тени» звери из набора Fluent Emoji, © Microsoft Corporation, лицензия MIT.</p>
        </details>
        <details>
          <summary>🛡️ Конфиденциальность</summary>
          <p>Лучик не просит имя, почту и фото. Ответы, звёзды и любимые игры остаются {where}.</p>
        </details>
        <details>
          <summary>ℹ️ О приложении</summary>
          <p>{platformTitle(platform)}, версия {APP_VERSION}. Переключатель звука управляет музыкой, эффектами и голосом.</p>
          <button className="btn" onClick={onNews}>Что нового</button>
        </details>
      </section>
      <p className="version">Без рекламы и покупок · {APP_VERSION}</p>
    </main>
  )
}
