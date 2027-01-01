import { Component, Suspense, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { ages, games, gameKey, type GameInfo } from './catalog'
import { gameViews } from './games'
import { setBackListener, usePlatform } from './platform'
import { platformTitle } from './product'
import { unlockAudio } from './sound'
import { Nav } from './Nav'
import { Home } from './screens/Home'
import { News } from './screens/News'
import { GameList } from './screens/GameList'
import { Meadow, Rewards } from './screens/Meadow'
import { ParentGate, Parents } from './screens/Parents'
import { useSave } from './save'
import { initBackgroundMusic } from './background-music'
import { NativeDragStars } from './ui'
import type { AgeId, GameId } from './types'

type Menu =
  | { name: 'home' | 'favorites' | 'rewards' | 'gate' }
  | { name: 'list'; age: AgeId }
  | { name: 'all' }
  | { name: 'parents' }
  | { name: 'news' }

type Screen = Menu | { name: 'play'; age: AgeId; id: GameId; from: Menu }

export function App() {
  const platform = usePlatform()
  const { setAge, remember } = useSave()
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const [nonce, setNonce] = useState(0)
  const returnPosition = useRef<{ menu: Menu; y: number } | null>(null)

  const home = () => setScreen({ name: 'home' })
  const choose = (age: AgeId | 'all') => {
    if (age === 'all') return setScreen({ name: 'all' })
    setAge(age)
    setScreen({ name: 'list', age })
  }
  const play = (game: GameInfo) => {
    if (screen.name !== 'play') returnPosition.current = { menu: screen, y: window.scrollY }
    remember(gameKey(game))
    setNonce(value => value + 1)
    setScreen({ name: 'play', age: game.age, id: game.id, from: screen.name === 'play' ? screen.from : screen })
  }

  const loc =
    screen.name === 'play'
      ? `play-${screen.id}-${nonce}`
      : screen.name === 'list'
        ? `list-${screen.age}`
        : screen.name === 'all'
          ? 'all'
          : screen.name

  useLayoutEffect(() => {
    const previous = returnPosition.current
    window.scrollTo(0, previous?.menu === screen ? previous.y : 0)
    if (screen.name !== 'play') returnPosition.current = null
  }, [screen, nonce])

  useEffect(() => {
    if (screen.name === 'favorites' || screen.name === 'rewards') {
      document.title = (screen.name === 'favorites' ? 'Любимые' : 'Награды') + ' — ' + platformTitle(platform)
      return
    }
    if (screen.name === 'all') {
      document.title = `Все игры — ${platformTitle(platform)}`
      return
    }
    if (screen.name === 'list') {
      const age = ages.find((item) => item.id === screen.age)
      document.title = age ? `${age.title} — ${platformTitle(platform)}` : platformTitle(platform)
      return
    }
    if (screen.name === 'play') {
      const game = games.find((item) => item.id === screen.id)
      document.title = game ? `${game.title} — ${platformTitle(platform)}` : platformTitle(platform)
      return
    }
    if (screen.name === 'gate' || screen.name === 'parents') {
      document.title = `Родителям — ${platformTitle(platform)}`
      return
    }
    if (screen.name === 'news') {
      document.title = `Что нового — ${platformTitle(platform)}`
      return
    }
    document.title = `${platformTitle(platform)} — игры для детей`
  }, [loc, screen, platform])

  useEffect(() => {
    return setBackListener(() => {
      if (screen.name === 'home') return false
      setScreen(screen.name === 'play' ? screen.from : { name: 'home' })
      return true
    })
  }, [screen])

  useEffect(() => {
    const unlock = (event: PointerEvent) => {
      const target = event.target
      if (target instanceof Element && target.closest('.sound-button')) return
      unlockAudio()
      window.speechSynthesis?.getVoices()
      const music = initBackgroundMusic()
      music.noteGesture()
      void music.sync().then((started) => {
        if (started) window.removeEventListener('pointerdown', unlock)
      })
    }
    window.addEventListener('pointerdown', unlock)
    return () => window.removeEventListener('pointerdown', unlock)
  }, [])

  if (screen.name !== 'play') {
    return (
      <Meadow page={screen.name} navigate={name => setScreen({ name })}>
        <Guard key={loc}>
          {screen.name === 'home' && <Home choose={choose} play={play} />}
          {(screen.name === 'list' || screen.name === 'all' || screen.name === 'favorites') && (
            <GameList age={screen.name === 'list' ? screen.age : screen.name} choose={choose} play={play} />
          )}
          {screen.name === 'rewards' && <Rewards />}
          {screen.name === 'gate' && <ParentGate onExit={home} onSuccess={() => setScreen({ name: 'parents' })} />}
          {screen.name === 'parents' && <Parents onNews={() => setScreen({ name: 'news' })} />}
          {screen.name === 'news' && <News onExit={home} />}
        </Guard>
      </Meadow>
    )
  }

  const fullScreen = ['memory', 'echo', 'odd', 'sequence', 'puzzle', 'tictactoe', 'ships', 'checkers', 'chess'].includes(screen.id)
  return (
    <>
      <div className="bg-blobs" aria-hidden="true"><span /><span /><span /></div>
      <div className="frame" data-age={screen.age} data-platform={platform}>
        <NativeDragStars />
        {!fullScreen && <Nav place={screen.age} onHome={home} onAge={choose} onAll={() => choose('all')}
          onParents={() => setScreen({ name: 'gate' })} onNews={() => setScreen({ name: 'news' })} />}
        <div className={fullScreen ? 'memory-app' : 'app'}>
          <Guard key={loc}>
            <PlayScreen age={screen.age} id={screen.id} nonce={nonce}
              onExit={() => setScreen(screen.from)}
              onReplay={() => setNonce(value => value + 1)}
              onNext={id => play(games.find(game => game.age === screen.age && game.id === id)!)} />
          </Guard>
        </div>
      </div>
    </>
  )
}

function PlayScreen({
  age,
  id,
  nonce,
  onExit,
  onReplay,
  onNext,
}: {
  age: AgeId
  id: GameId
  nonce: number
  onExit: () => void
  onReplay: () => void
  onNext: (id: GameId) => void
}) {
  const View = gameViews[id]
  const list = games.filter((game) => game.age === age)
  const index = list.findIndex((game) => game.id === id)
  const upcoming = index >= 0 && list.length > 1 ? list[(index + 1) % list.length] : undefined
  const next = upcoming
    ? { title: upcoming.title, emoji: upcoming.emoji, onGo: () => onNext(upcoming.id) }
    : undefined
  return <Suspense fallback={<div className="panel" role="status">Загружаем игру…</div>}>
    <View key={nonce} age={age} onExit={onExit} onReplay={onReplay} next={next} />
  </Suspense>
}

class Guard extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return (
        <section className="panel">
          <h1>Игра остановилась</h1>
          <p>Обновите страницу и откройте игру снова.</p>
          <button type="button" className="btn primary" onClick={() => window.location.reload()}>
            Обновить
          </button>
        </section>
      )
    }
    return this.props.children
  }
}
