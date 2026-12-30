let audio: AudioContext | null = null
let sound = true

export function setSoundEnabled(enabled: boolean): void {
  sound = enabled
}

export function isSound(): boolean {
  return sound
}

export function context(): AudioContext | null {
  const Ctx =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctx) return null
  if (!audio) audio = new Ctx()
  if (audio.state === 'suspended') void audio.resume()
  return audio
}

export function unlockAudio(): void {
  context()
}

function tone(freq: number, duration: number, type: OscillatorType, when: number, gain = 0.06): void {
  const current = context()
  if (!current) return
  const oscillator = current.createOscillator()
  const amp = current.createGain()
  oscillator.type = type
  oscillator.frequency.value = freq
  amp.gain.setValueAtTime(gain, when)
  amp.gain.exponentialRampToValueAtTime(0.001, when + duration)
  oscillator.connect(amp)
  amp.connect(current.destination)
  oscillator.start(when)
  oscillator.stop(when + duration + 0.02)
}

export function playNote(freq: number, duration = 0.22): void {
  if (!sound) return
  const now = context()?.currentTime
  if (now === undefined) return
  tone(freq, duration, 'sine', now, 0.07)
}

export function playTap(): void {
  if (!sound) return
  const now = context()?.currentTime
  if (now === undefined) return
  tone(520, 0.07, 'triangle', now, 0.04)
}

export function playGood(): void {
  if (!sound) return
  const now = context()?.currentTime
  if (now === undefined) return
  tone(523, 0.12, 'sine', now, 0.05)
  tone(659, 0.12, 'sine', now + 0.09, 0.05)
  tone(784, 0.16, 'sine', now + 0.18, 0.05)
}

export function playBad(): void {
  if (!sound) return
  const now = context()?.currentTime
  if (now === undefined) return
  tone(196, 0.14, 'sine', now, 0.035)
}

export function playWin(): void {
  if (!sound) return
  const now = context()?.currentTime
  if (now === undefined) return
  ;[523, 659, 784, 1046].forEach((freq, index) => {
    tone(freq, 0.18, 'triangle', now + index * 0.11, 0.05)
  })
}

export function speak(text: string, onFinish?: () => void): boolean {
  if (!sound || !text.trim()) return false
  const synth = window.speechSynthesis
  if (!synth) return false
  try {
    synth.cancel()
    const utter = new SpeechSynthesisUtterance(text)
    utter.lang = 'ru-RU'
    utter.rate = 0.95
    if (onFinish) {
      utter.onend = onFinish
      utter.onerror = onFinish
    }
    const voice = synth.getVoices().find((item) => item.lang.toLowerCase().startsWith('ru'))
    if (voice) utter.voice = voice
    synth.speak(utter)
    return true
  } catch {
    return false
  }
}

let drop: Promise<AudioBuffer> | undefined

export async function playDrop() {
  if (!sound) return
  const ctx = context()
  if (!ctx) return
  try {
    drop ??= fetch(`${import.meta.env.BASE_URL}sounds/paint/drop.wav`)
      .then(response => response.arrayBuffer())
      .then(bytes => ctx.decodeAudioData(bytes))
    const buffer = await drop
    if (!sound) return
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(ctx.destination)
    source.start()
  } catch {
    drop = undefined
    playTap()
  }
}

// Use the context unlocked by the player's gesture, even when speech ends much later.
export function playAnimalAnswer(id: string, name: string, onDone?: () => void, pack = 'halves'): () => void {
  const controller = new AbortController()
  const { signal } = controller
  const ctx = context()
  let source: AudioBufferSourceNode | undefined
  let started = false
  let timer: number
  const clip = ctx && fetch(`${import.meta.env.BASE_URL}sounds/${pack}/${id}.wav`, { signal })
    .then(response => response.arrayBuffer())
    .then(bytes => ctx.decodeAudioData(bytes))
    .catch(() => null)

  function stop() {
    if (signal.aborted) return
    window.clearTimeout(timer)
    controller.abort()
    if (source) {
      source.onended = null
      source.stop()
      source.disconnect()
    }
    window.speechSynthesis?.cancel()
  }

  function finish() {
    if (signal.aborted) return
    stop()
    onDone?.()
  }

  async function playClip() {
    if (started || signal.aborted || !sound) return
    started = true
    window.clearTimeout(timer)
    // A stalled request or suspended audio context must not block the next round.
    timer = window.setTimeout(finish, 4500)
    const buffer = await clip
    if (signal.aborted || !sound) return
    if (!ctx || !buffer) return finish()
    source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(ctx.destination)
    source.onended = finish
    source.start(ctx.currentTime + 0.12)
  }

  // Some mobile speech engines never send an end event.
  timer = window.setTimeout(() => {
    window.speechSynthesis?.cancel()
    void playClip()
  }, 4000)
  if (!speak(name, playClip)) void playClip()
  return stop
}
