import { ages, games, gameKey, type GameInfo } from '../catalog'
import { useSave } from '../save'
import type { AgeId } from '../types'
import { Stars } from '../ui'
import { Continue, type Actions } from './Home'
import { art } from './Meadow'

export function GameList({ age, choose, play }: Actions & { age: AgeId | 'all' | 'favorites' }) {
  const { save, favorite } = useSave()
  const favorites = age === 'favorites'
  const list = favorites ? games.filter(game => save.favorites.includes(gameKey(game))) : games

  function card(game: GameInfo) {
    const key = gameKey(game)
    const liked = save.favorites.includes(key)
    const range = ages.find(item => item.id === game.age)?.title
    return (
      <article className="cover" key={key}>
        <button onClick={() => play(game)} title={game.blurb}>
          <img src={art(game.id)} alt="" loading="lazy" />
          <strong>{game.title}</strong>
          {favorites && <small>{range}</small>}
          <Stars value={save.stars[key] ?? 0} />
        </button>
        <button className="heart" aria-pressed={liked} onClick={() => favorite(key)}
          aria-label={game.title + ', ' + range + ' в любимых'}>
          {liked ? '♥' : '♡'}
        </button>
      </article>
    )
  }

  return (
    <main>
      <div className="picker">
        <h1>{favorites ? 'Любимые игры' : 'Выбери игру'}</h1>
        {!favorites && <select aria-label="Возраст" value={age} onChange={e => choose(e.target.value as AgeId | 'all')}>
          {ages.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
          <option value="all">Все игры</option>
        </select>}
      </div>
      <Continue play={play} age={favorites || age === 'all' ? undefined : age} />
      {favorites ? list.length ? <div className="meadow-grid">{list.map(card)}</div> :
        <section className="panel">
          <img width="112" src={art('sun6', 'png')} alt="" />
          <h2>Добавь любимые игры</h2>
          <p>Нажми на сердечко на обложке игры, и она появится здесь.</p>
          <button className="btn primary" onClick={() => choose('all')}>Все игры</button>
        </section> :
        ages.filter(item => age === 'all' || item.id === age).map(item =>
          <section key={item.id}>
            {age === 'all' && <h2>{item.title}</h2>}
            <div className="meadow-grid">{list.filter(game => game.age === item.id).map(card)}</div>
          </section>
        )}
    </main>
  )
}
