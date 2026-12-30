import { context, isSound } from '../sound'
import { pads } from './echo'

const samples = new Map<number, AudioBuffer>()

export function echoInstrument(field: number) {
  const ctx = context()
  const controller = new AbortController()
  let release: (() => void) | undefined
  const ready = field === 2 && ctx ? Promise.all(pads.map(async (pad, i) => {
    if (samples.has(i)) return
    try {
      const file = await fetch(import.meta.env.BASE_URL + 'sounds/' + pad.clip + '.wav', { signal: controller.signal })
      const sample = await ctx.decodeAudioData(await file.arrayBuffer())
      samples.set(i, sample)
    } catch { /* A missing clip falls back to the corresponding note. */ }
  })) : Promise.resolve()

  function play(index: number, duration: number) {
    release?.()
    if (!ctx || !isSound() || controller.signal.aborted) return
    if (ctx.state === 'suspended') void ctx.resume()
    const sample = field === 2 && samples.get(index)
    const start = ctx.currentTime
    const output = ctx.createGain()
    output.connect(ctx.destination)
    release = () => {
      output.gain.setTargetAtTime(0, ctx.currentTime, .008)
    }
    if (sample) {
      const player = ctx.createBufferSource()
      player.buffer = sample
      player.connect(output)
      player.start()
      output.gain.setTargetAtTime(0, start + duration - .06, .015)
      player.stop(start + duration)
      return
    }
    // Relative frequencies, gains and decay times for bells, piano and wooden bars.
    const partials = field === 1 ? [[1,.09,.65],[2.76,.033,.46],[4.07,.016,.28]]
      : field === 3 ? [[1,.085,.58],[2,.04,.45],[3,.023,.24],[4,.01,.16]]
        : [[1,.13,.35],[4.01,.035,.15],[9,.009,.055]]
    for (const [ratio, volume, decay] of partials) {
      const osc = ctx.createOscillator()
      const envelope = ctx.createGain()
      osc.frequency.value = pads[index].freq * ratio * (field === 1 ? 2 : 1)
      envelope.gain.setValueAtTime(0, start)
      envelope.gain.linearRampToValueAtTime(volume, start + .008)
      envelope.gain.exponentialRampToValueAtTime(.0001, start + Math.min(duration, decay))
      osc.connect(envelope).connect(output)
      osc.start()
      osc.stop(start + duration)
    }
  }
  return { ready, play, stop() { release?.(); controller.abort() } }
}
