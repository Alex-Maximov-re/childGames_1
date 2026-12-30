import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'vite'

const chrome = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'

async function exerciseMenu() {
  const pause = () => new Promise(resolve => setTimeout(resolve, 150))
  const find = selector => document.querySelector(selector)
  const check = (condition, message) => { if (!condition) throw Error(message) }
  const click = async selector => {
    check(find(selector), selector)
    find(selector).click()
    await pause()
    check(document.documentElement.scrollWidth <= innerWidth, 'Overflow after ' + selector)
  }
  try {
    await pause()
    check(innerWidth === 390, 'Mobile viewport')
    check(document.querySelectorAll('.ages button').length === 8, 'Age cards')
    await click('.ages button:last-child')
    check(document.querySelectorAll('.cover').length === 52, 'Catalog')
    await click('.heart[aria-label*="Пары, 5 лет"]')
    await click('.dock button:nth-child(2)')
    check(find('.cover small').textContent === '5 лет', 'Favorite age')
    await click('.cover button')
    const saved = JSON.parse(localStorage.getItem('luchik-web-v2'))
    check(saved.recent === 'y5:memory' && saved.favorites.includes(saved.recent), 'Saved favorite')
    check(document.querySelectorAll('.mem-themes button').length === 5, 'Memory collections')
    await click('.mem-themes button')
    const cards = () => Array.from(document.querySelectorAll('.mem-card'))
    const faces = cards().map(card => card.querySelector('.mem-front').src)
    check(cards().length === 6 && new Set(faces).size === 3, 'Three pairs')
    check(cards().every(card => card.querySelector('.mem-front').naturalWidth > 0), 'Pictures loaded')
    await click('.mem-action')
    check(!find('.mem-card.visible'), 'Hidden after preview')
    check(cards().every(card => getComputedStyle(card.querySelector('.mem-front')).display === 'none'), 'Concealed faces')
    const flip = i => click('.mem-card:nth-child(' + (i + 1) + ')')
    await flip(0)
    await flip(faces.findIndex(src => src !== faces[0]))
    check(find('.mem-card.miss') && cards().every(card => card.disabled), 'Mismatch lock')
    await new Promise(resolve => setTimeout(resolve, 1350))
    await click('.mem-action')
    check(cards().every(card => card.classList.contains('visible')), 'Hint')
    await new Promise(resolve => setTimeout(resolve, 1850))
    for (const face of new Set(faces)) {
      await flip(faces.indexOf(face))
      await flip(faces.lastIndexOf(face))
    }
    check(document.querySelectorAll('.mem-card.won').length === 6, 'Last pair visible')
    await new Promise(resolve => setTimeout(resolve, 1100))
    check(find('.mem-result'), 'Memory win')
    const result = JSON.parse(localStorage.getItem('luchik-web-v2')).memory
    check(result.best['y5:0:3'].moves === 4 && !result.badges.includes(3), 'Memory record and hint')
    await click('.mem-result .gold')
    check(cards().length === 8, 'Harder round')
    await click('.mem-header button')
    await click('button[aria-label="Назад"]')
    check(find('.picker h1').textContent === 'Любимые игры', 'Back to favorites')
    await click('.dock button:nth-child(3)')
    check(find('.trophy strong').textContent === '3 звезды', 'Star total')
    await click('.dock button:last-child')
    const answer = find('.expr').textContent.split('+').map(Number).reduce((a,b) => a+b)
    for (const digit of String(answer)) {
      Array.from(document.querySelectorAll('.pad button')).find(b => b.textContent === digit).click()
      await pause()
    }
    await click('.pad .ok')
    check(find('.adults h2').textContent.includes('3 звезды'), 'Parents balance')
    await click('.dock button:first-child')
    check(find('.resume').textContent.includes('Пары'), 'Recent game')
    await click('.ages button:nth-child(5)')
    await click('.cover:nth-child(2) button')
    await click('.mem-levels button:last-child')
    await click('.mem-themes button:last-child')
    check(cards().length === 20 && find('.mem-action').getBoundingClientRect().bottom <= innerHeight, 'Large board fits')
    await new Promise(resolve => setTimeout(resolve, 3200))
    check(cards().every(card => !card.disabled && !card.classList.contains('visible')), 'Automatic preview end')
    await click('.mem-header button')
    await click('.mem-header button')
    await click('.cover:nth-child(4) button')
    check(document.querySelectorAll('.echo-fields button').length === 4, 'Echo fields')
    await click('.echo-fields button')
    check(find('.echo-modes button:nth-child(2)').disabled, 'Listen requires sound')
    await click('.echo-modes button')
    await click('.echo-levels button')
    const buttons = () => [...document.querySelectorAll('.echo-key')]
    async function watch() {
      const notes = []
      let last = -1
      for (let t = 0; t < 140; t++) {
        const keys = buttons()
        if (keys.length && !keys[0].disabled) return notes
        const active = keys.findIndex(button => button.classList.contains('show'))
        if (active >= 0 && active !== last) notes.push(active)
        last = active
        await new Promise(resolve => setTimeout(resolve, 50))
      }
      throw Error('Timed out watching Echo')
    }
    const tap = i => click('.echo-key:nth-child(' + (i + 1) + ')')
    const example = await watch()
    check(example.length === 1 && buttons().length === 4, 'Echo tutorial')
    await tap(example[0])
    for (let round = 0; round < 3; round++) {
      const notes = await watch()
      check(notes.length === 2, 'Echo sequence length')
      if (!round) {
        await click('.echo-actions .gold')
        check(String(await watch()) === String(notes), 'Repeat same sequence')
        await tap((notes[0] + 1) % 4)
        check(String(await watch()) === String(notes), 'Retry same sequence')
      }
      for (const n of notes) await tap(n)
    }
    await new Promise(resolve => setTimeout(resolve, 950))
    check(find('.echo-result'), 'Echo win')
    const echo = JSON.parse(localStorage.getItem('luchik-web-v2')).echo
    check(echo.scores['y6:0:copy'][0] === 2 && echo.taught, 'Saved Echo level')
    await click('.echo-header button')
    check(!find('.echo-levels button:nth-child(2)').disabled, 'Next level unlocked')
    await click('.echo-header button')
    await click('.echo-modes button:nth-child(3)')
    await click('.echo-actions .gold')
    await tap(1)
    await tap(2)
    await click('.echo-actions .gold')
    await click('.echo-actions button:nth-child(2)')
    check(find('.echo-round h2').textContent === 'Твоя мелодия', 'Recording playback')
    await click('.echo-actions button:last-child')
    await click('.echo-header button')
    await click('.ages button:nth-child(6)')
    await click('.cover:nth-child(7) button')
    await click('.echo-fields button:nth-child(3)')
    await click('.echo-modes button:nth-child(3)')
    await click('.echo-levels button')
    const reverse = await watch()
    check(reverse.length === 3, 'Reverse sequence')
    for (const n of reverse.reverse()) await tap(n)
    check(find('.echo-board.solved'), 'Reverse solved')
    await click('.echo-actions button:last-child')
    await click('.echo-fields button:nth-child(4)')
    await click('.echo-modes button:last-child')
    const first = await watch()
    check(buttons().length === 5 && first.length === 1, 'Five controls in record mode')
    await tap(first[0])
    const longer = await watch()
    check(longer.length === 2 && longer[0] === first[0], 'Record sequence grows')
    await tap((first[0] + 1) % 5)
    await new Promise(resolve => setTimeout(resolve, 900))
    check(find('.echo-result') && JSON.parse(localStorage.getItem('luchik-web-v2')).echo.records['y79:3'] === 1, 'Personal best')
    await click('.echo-header button')
    await click('.echo-header button')
    await click('.echo-header button')
    await click('.ages button:nth-child(4)')
    await click('.cover:nth-child(4) button')
    await click('.echo-fields button:nth-child(2)')
    await click('.echo-modes button')
    await click('.echo-levels button')
    check(buttons().length === 3, 'Three petals at age five')
    document.body.dataset.result = 'passed'
  } catch (error) {
    document.body.dataset.result = error.message
  }
  window.parent.document.body.dataset.result = document.body.dataset.result
}

test('mobile menu, favorites, game return, rewards and parent gate', {
  skip: !existsSync(chrome) && 'Set CHROME_PATH to a Chromium executable',
}, async t => {
  const profile = mkdtempSync(join(tmpdir(), 'meadow-test-'))
  t.after(() => rmSync(profile, { recursive: true, force: true, maxRetries: 5 }))
  const server = await createServer({
    configFile: 'apps/web/vite.config.ts',
    server: { host: '127.0.0.1', port: 5186, strictPort: false, hmr: false },
    plugins: [{
      name: 'test-menu',
      configureServer(server) {
        server.middlewares.use('/mobile-test', (_, res) => {
          res.setHeader('Content-Type', 'text/html')
          res.end('<!doctype html><body style="margin:0"><iframe src="/" width="390" height="844" style="border:0"></iframe></body>')
        })
      },
      transformIndexHtml(html) {
        return html.replace('<head>', `<head><script>
          localStorage.setItem('luchik-web-v2', JSON.stringify({sound:false, stars:{'y5:memory':3}}))
          window.addEventListener('load', ${exerciseMenu.toString()})
        </script>`)
      },
    }],
  })
  t.after(() => server.close())
  await server.listen()
  const { stdout } = await promisify(execFile)(chrome, [
    '--headless', '--disable-gpu', '--no-first-run', '--disable-background-networking',
    '--user-data-dir=' + profile, '--window-size=390,844', '--hide-scrollbars',
    '--virtual-time-budget=62000', '--dump-dom',
    ...(process.env.MENU_SCREENSHOT ? ['--screenshot=' + process.env.MENU_SCREENSHOT] : []),
    server.resolvedUrls.local[0] + 'mobile-test',
  ], { timeout: 45000, maxBuffer: 2000000, windowsHide: true })
  assert.equal(stdout.match(/data-result="([^"]*)"/)?.[1], 'passed')
})
