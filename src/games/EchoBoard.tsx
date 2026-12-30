import { pads } from './echo'
import { cx } from '../text'

export const art = (name: string) => import.meta.env.BASE_URL + 'images/echo/' + name

type Props = {
  field: number
  count: number
  active: number | null
  effect: 'show' | 'pressed' | 'wrong' | 'right'
  ready: boolean
  onPress: (i: number) => void
}

const angles: Record<number, number[]> = {
  3: [0, 120, 240],
  4: [-45, 45, -135, 135],
  5: [-72, 72, -144, 144, 0],
}

// Keep the embossed symbols upright when the circle changes from four to three or five slices.
function sector(angle: number, count: number) {
  const point = (a: number) => {
    const r = a * Math.PI / 180
    return (50 + 49 * Math.sin(r)) + '% ' + (50 - 49 * Math.cos(r)) + '%'
  }
  const arc = Array.from({ length: 33 }, (_, j) => point(angle + (j / 16 - 1) * (180 / count - 2)))
  return 'polygon(50% 50%,' + arc.join(',') + ')'
}

export function EchoBoard({ field, count, active, effect, ready, onPress }: Props) {
  const ring = field === 0
  return <div className={cx('echo-board field-' + field + ' size-' + count, effect === 'right' && 'solved')}>
    {field === 3 && <img className="echo-notes" src={art('notes.jpg')} alt="" />}
    {field === 1 && <div className="echo-stem" />}
    <div className="echo-controls">
      {pads.slice(0, count).map((pad, i) => {
        const angle = angles[count][i]
        const radians = angle * Math.PI / 180
        const radius = ring ? 31 : count === 3 ? 26 : count === 4 ? 29 : 32
        const position = {
          left: 50 + Math.sin(radians) * radius + '%',
          top: 50 - Math.cos(radians) * radius + '%',
        }
        const style = ring ? { clipPath: sector(angle, count) } : field === 1 ? position : undefined
        const state = active === i ? effect : ready ? 'waiting' : ''
        return <button key={i} type="button" disabled={!ready}
          aria-label={field === 2 ? pad.animal : pad.title}
          className={cx('echo-key', state)} style={style} onClick={() => onPress(i)}>
          {ring ? <div className="echo-symbol" style={position}>
            <img alt="" draggable={false} src={art(field + '-' + i + '.png')} />
          </div> : <img alt="" draggable={false} src={art(field + '-' + i + '.png')} />}
          {state === 'show' && <span aria-hidden="true">♫</span>}
          {state === 'right' && <span aria-hidden="true">✦ ✓</span>}
          {state === 'wrong' && <span aria-hidden="true">×</span>}
        </button>
      })}
    </div>
    {ring && active !== null && <em className={'echo-signal ' + effect}
      style={{ transform: 'rotate(' + angles[count][active] + 'deg)' }} aria-hidden="true">
      {effect === 'wrong' ? '×' : effect === 'right' ? '✓' : effect === 'show' ? '♫' : ''}
    </em>}
    {field < 2 && <img className="echo-center" src={art(ring ? 'sun.jpg' : 'smile.jpg')} alt="" />}
  </div>
}
