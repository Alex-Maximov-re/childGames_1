import { art, BLANK } from './coloring-art'
import type { StarScore } from '../types'

export const SIZE = 724
export type Point = { x: number; y: number }
export type Tool = 'fill' | 'brush' | 'eraser'

async function image(src: string) {
  const img = new Image()
  img.src = src
  await img.decode()
  return img
}

function layer() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  return canvas.getContext('2d', { willReadFrequently: true })!
}

export class PaintSheet {
  readonly paint = layer()
  private outline?: HTMLImageElement
  private zones = new Uint8Array(SIZE * SIZE)
  private paths = new Map<number, Path2D>()
  private history: ImageData[] = []
  private animation = 0

  static async load(id: string, toddler: boolean, png?: string) {
    const sheet = new PaintSheet()
    if (id !== BLANK.id) {
      const [outline, map] = await Promise.all([image(art(id)), image(art(id + '-map'))])
      sheet.outline = outline
      sheet.paint.drawImage(map, 0, 0)
      const pixels = sheet.snapshot().data
      // Indexed PNG: red holds separate regions, green groups paired parts for toddlers.
      for (let i = 0; i < sheet.zones.length; i++) {
        sheet.zones[i] = Math.round(pixels[i * 4 + (toddler ? 1 : 0)] / 16)
      }
      sheet.makePaths()
    }
    sheet.paint.clearRect(0, 0, SIZE, SIZE)
    if (png) sheet.paint.drawImage(await image(png), 0, 0)
    return sheet
  }

  // Build once per page. Reuse the same boundaries for fills, brush strokes and erasing.
  private makePaths() {
    for (let y = 0; y < SIZE; y++) {
      let x = 0
      while (x < SIZE) {
        const start = x
        const zone = this.zones[y * SIZE + x++]
        while (x < SIZE && this.zones[y * SIZE + x] === zone) x++
        if (!zone) continue
        if (!this.paths.has(zone)) this.paths.set(zone, new Path2D())
        this.paths.get(zone)!.rect(start, y, x - start, 1)
      }
    }
  }

  zoneAt({ x, y }: Point) {
    if (!this.outline) return 1
    // Allow a finger to land on the ink, but never paint the background.
    for (let r = 0; r <= 15; r += 3) {
      for (const [dx, dy] of [[0, r], [0, -r], [r, 0], [-r, 0]]) {
        const col = Math.floor(x + dx)
        if (col < 0 || col >= SIZE) continue
        const zone = this.zones[Math.floor(y + dy) * SIZE + col]
        if (zone) return zone
      }
    }
    return 0
  }

  private snapshot() {
    return this.paint.getImageData(0, 0, SIZE, SIZE)
  }

  get canUndo() { return this.history.length > 0 }

  remember() {
    if (this.history.length >= 10) this.history.shift()
    this.history.push(this.snapshot())
  }

  undo() {
    const previous = this.history.pop()
    if (previous) this.paint.putImageData(previous, 0, 0)
  }

  stroke(zone: number, from: Point, to: Point, color: string, width: number, erase: boolean) {
    const ctx = this.paint
    ctx.save()
    const path = this.paths.get(zone)
    if (path) ctx.clip(path)
    if (erase) ctx.globalCompositeOperation = 'destination-out'
    ctx.strokeStyle = ctx.fillStyle = color
    ctx.lineWidth = width
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(from.x, from.y)
    ctx.lineTo(to.x, to.y)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(to.x, to.y, width / 2, 0, 2 * Math.PI)
    ctx.fill()
    ctx.restore()
  }

  fill(zone: number, color: string, point: Point, view: HTMLCanvasElement) {
    this.paint.fillStyle = color
    this.paint.fill(this.paths.get(zone)!)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.render(view)
      return
    }
    const start = performance.now()
    const frame = (now: number) => {
      const t = Math.max(0, (now - start) / 300)
      if (t >= 1) return this.render(view)
      const ctx = view.getContext('2d')!
      ctx.save()
      ctx.beginPath()
      ctx.arc(point.x, point.y, SIZE * 1.5 * t, 0, Math.PI * 2)
      ctx.clip()
      this.render(view)
      ctx.restore()
      this.animation = requestAnimationFrame(frame)
    }
    this.animation = requestAnimationFrame(frame)
  }

  stop() { cancelAnimationFrame(this.animation) }

  render(view: HTMLCanvasElement) {
    this.stop()
    const ctx = view.getContext('2d')!
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, SIZE, SIZE)
    ctx.drawImage(this.paint.canvas, 0, 0)
    if (this.outline) ctx.drawImage(this.outline, 0, 0)
  }

  score(): StarScore | 0 {
    const pixels = this.snapshot().data
    const total = new Uint32Array(32)
    const painted = new Uint32Array(32)
    let any = false
    for (let i = 0; i < this.zones.length; i++) {
      const zone = this.zones[i]
      total[zone]++
      if (pixels[i * 4 + 3] > 127) {
        any = true
        painted[zone]++
      }
    }
    if (!any) return 0
    if (!this.outline) return 3
    let completed = 0
    for (const id of this.paths.keys()) {
      if (painted[id] >= total[id] * .7) completed++
    }
    return completed === this.paths.size ? 3 : completed * 2 >= this.paths.size ? 2 : 1
  }
}
