import { ages, games, gameKey, type GameInfo } from '../catalog'
import { levelCount } from '../games/match3'
import { useSave } from '../save'
import type { AgeId } from '../types'
import { art } from './Meadow'

export type Actions = {
  choose: (age: AgeId | 'all') => void
  play: (game: GameInfo) => void
}

export function Continue({ play, age }: Pick<Actions, 'play'> & { age?: AgeId }) {
  const { save } = useSave()
  const recent = games.find(game => gameKey(game) === save.recent)
  const game = age && recent?.age !== age
    ? games.find(game => game.age === age && game.id === 'match3')
    : recent
  if (!game) return null
  const fruit = game.id === 'match3'
  let level = 1
  while (fruit && level < levelCount && save.stars[gameKey(game) + ':' + level]) level++
  const detail = fruit ? 'Уровень ' + level : ages.find(item => item.id === game.age)?.title
  return (
    <button className="resume" onClick={() => play(game)}>
      <img src={art(fruit ? 'fruits' : game.id)} alt="" />
      <span>{recent === game ? 'Продолжить игру' : 'Начать игру'}<small>{game.title} · {detail}</small></span>
      <b aria-hidden="true">▶</b>
    </button>
  )
}

export function Home({ choose, play }: Actions) {
  const { save } = useSave()
  return (
    <main>
      <h1>Во что поиграем?</h1>
      <Continue play={play} />
      <h2>Выбери возраст</h2>
      <div className="meadow-grid ages">
        {[...ages, { id: 'all' as const, title: 'Все игры' }].map(item => (
          <button key={item.id} onClick={() => choose(item.id)} aria-current={save.age === item.id || undefined}>
            <img src={art(item.id)} alt={item.title} />
          </button>
        ))}
      </div>
    </main>
  )
}
