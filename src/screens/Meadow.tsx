import type { ReactNode } from 'react'
import { gameKey, games, totalStars } from '../catalog'
import { useSave } from '../save'
import { SoundButton } from '../SoundButton'
import { plural } from '../text'
import type { GameId } from '../types'

export function art(name: string, ext = 'jpg') {
  if(name==='checkers')return import.meta.env.BASE_URL+'images/checkers/cover.png'
  return import.meta.env.BASE_URL + 'meadow/' + name + '.' + ext
}

const tabs = [
  ['home', 'Главная'], ['favorites', 'Любимые'], ['rewards', 'Награды'], ['gate', 'Родителям'],
] as const
type Tab = typeof tabs[number][0]
const cup = 150
const moods = { home: 0, list: 1, all: 4, gate: 3, parents: 1, favorites: 6, rewards: 7, news: 2 }

export function Meadow({ page, navigate, children }: {
  page: keyof typeof moods
  navigate: (page: Tab) => void
  children: ReactNode
}) {
  const { save } = useSave()
  const stars = totalStars(save.stars)
  const mood = page === 'rewards' && stars >= cup ? 5 : moods[page]
  const active = page === 'parents' ? 'gate' : page === 'list' || page === 'all' ? 'home' : page
  return (
    <div className="meadow">
      <img className="landscape" alt="" src={art('meadow')} />
      <div className="meadow-inner">
        <header className="sunbar">
          {page !== 'home' && <button aria-label="На главную" onClick={() => navigate('home')}>←</button>}
          <button className="sunbrand" onClick={() => navigate('home')}>
            <img alt="" src={art('sun' + mood, 'png')} />Лучик
          </button>
          <button className="balance" aria-label={'Мои награды, звёзд ' + stars} onClick={() => navigate('rewards')}>
            <span>★</span>{stars}
          </button>
          <SoundButton />
          {page === 'home' && <button aria-label="Настройки" onClick={() => navigate('gate')}>⚙</button>}
        </header>
        {children}
      </div>
      <nav aria-label="Разделы" className="dock">
        {tabs.map(([key, title], i) =>
          <button key={key} aria-current={active === key ? 'page' : undefined}
            onClick={() => { if (page !== 'parents' || key !== 'gate') navigate(key) }}>
            <img src={art('tab' + i)} alt="" />{title}
          </button>
        )}
      </nav>
    </div>
  )
}

export function Rewards() {
  const { save } = useSave()
  const stars = totalStars(save.stars)
  const played = (id: GameId) => games.some(game => game.id === id && save.stars[gameKey(game)])
  const medals = [
    ['Первый успех', stars > 0, 'Получи первую звезду'],
    ['Садовод', played('match3'), 'Получи звезду в игре «Три в ряд»'],
    ['Художник', played('paint'), 'Получи звезду в «Раскраске»'],
    ['Мастер фигур', played('tangram'), 'Получи звезду в «Танграме»'],
    ['Знаток пар', played('memory'), 'Получи звезду в игре «Пары»'],
    ['Чемпион', stars >= cup, 'Собери ' + cup + ' звёзд'],
  ] as const
  return (
    <main>
      <h1>Мои награды</h1>
      <section className="trophy">
        <img src={art('sun7', 'png')} alt="" />
        <div>
          <strong>{stars} {plural(stars, 'звезда', 'звезды', 'звёзд')}</strong>
          <div>{stars >= cup ? 'Кубок твой!' : 'До кубка ещё ' + (cup - stars)}</div>
          <progress aria-label="До кубка" max={cup} value={Math.min(stars, cup)} />
        </div>
        <img src={art('tab2')} alt="" />
      </section>
      <h2>Мои медали</h2>
      <div className="meadow-grid">
        {medals.map(([title, won, hint], i) =>
          <article className={'cover medal' + (won ? '' : ' locked')} key={title}>
            <img src={art(i === 5 && won ? 'tab2' : 'medal' + i)} alt="" />
            <strong>{title}</strong>
            <small>{won ? '✓ Получено' : hint}</small>
          </article>
        )}
      </div>
    </main>
  )
}
