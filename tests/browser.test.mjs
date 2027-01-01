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
    check(document.querySelectorAll('.cover').length === 59, 'Catalog')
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
    await click('.dock button:first-child')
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
    await click('.dock button:first-child')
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

async function exercisePictures() {
  const find = selector => document.querySelector(selector)
  const check = (condition,message) => { if (!condition) throw Error(message) }
  const pause = () => new Promise(resolve=>setTimeout(resolve,90))
  async function click(selector) {
    check(find(selector),selector)
    find(selector).dispatchEvent(new MouseEvent('click',{bubbles:true}))
    await pause()
    check(document.documentElement.scrollWidth <= innerWidth, 'Overflow at '+selector)
  }
  const parent = window.parent.document.body
  try {
    await pause()
    await click('.ages button:nth-child(6)')
    await click('.cover:has(.heart[aria-label^="Картинки"]) button')
    for (let m=0;m<4;m++) {
      await click('.pic-modes button:nth-child('+(m+1)+')')
      if (!m) await click('.pic-categories button:last-child')
      await click('.pic-gallery button:nth-child(2)')
      await click('.pic header button:last-child')
      await click('.pic footer button')
      check(find('.pic-full').src.endsWith('/7.jpg'),'Train preview')
      await click('.pic footer button')
      check(find('.pic footer').getBoundingClientRect().bottom <= innerHeight,'Board height '+m)
      for (let i=0;i<32 && !find('.pic-win');i++) {
        await click('.pic footer .gold')
        await click(m ? '.pic-tip' : '.pic-board path[stroke-width="5"]')
      }
      check(find('.pic-win')?.src.endsWith('/7-win.jpg'),'Surprise '+m)
      check(JSON.parse(localStorage.getItem('luchik-web-v2')).stars['y79:puzzle:'+m+':7'],'Score '+m)
      await click('.pic footer button')
      check(!find('.pic-win'),'Compare')
      await click('.pic footer .gold')
      await click('.pic header button')
      check(find('.pic-gallery button:nth-child(2) b'),'Gallery record')
      await click('.pic header button')
    }
    await click('.pic-modes button')
    await click('.pic-gallery button:nth-child(2)')
    parent.dataset.result = 'passed'
  } catch (error) {
    parent.dataset.result = error.message
  }
}

async function exerciseXO() {
  const wait = (ms=110)=>new Promise(resolve=>setTimeout(resolve,ms))
  const get = selector=>document.querySelector(selector)
  const check = (v,msg)=>{if (!v) throw Error(msg)}
  const data = ()=>JSON.parse(localStorage.getItem('luchik-web-v2'))
  async function click(selector) {
    const button = get(selector)
    check(button && !button.disabled,selector)
    button.click()
    await wait()
    check(document.documentElement.scrollWidth <= innerWidth,'Overflow '+selector)
  }
  const back = ()=>click('.xo header button')
  const cell = i=>click('.xo .box:nth-child('+i+')')
  const option = i=>click('.xo .options button:nth-child('+i+')')
  const field = i=>click('.xo .world:nth-child('+i+')')
  const again = ()=>click('.xo footer .gold')
  try {
    await wait()
    await click('.ages button:nth-child(6)')
    await click('.cover:has(.heart[aria-label^="Крестики-нолики"]) button')
    await option(1)
    await field(1)
    await option(3)
    await again()
    check(get('.xo .s3'),'Hint visible')
    await cell(1)
    check(get('.xo .box:nth-child(2)').disabled,'Thinking')
    await click('.xo footer button:last-child')
    await wait(1000)
    check(!get('.xo .box .piece'),'Pending move cancelled')
    for(let i=0;i<5 && !get('.xo .reward');i++) {
      await again()
      await click('.xo .box:has(.s3)')
      await wait(1000)
    }
    check(data().xo.draws===1 && data().xo.medals.includes(9) && data().stars['y79:tictactoe']===3,'Master draw')
    await back(); await back(); await back()
    await option(3)
    await field(3)
    await click('.xo .lessons button')
    await cell(1)
    check(data().xo.learned.includes(0),'Lesson')
    await back(); await back(); await back()
    await option(4)
    await field(4)
    await click('.xo .numbers button:nth-child(3)')
    await cell(9)
    check(get('.xo .miss'),'Retry task')
    await cell(3)
    check(data().xo.solved.includes(2),'Task completed')
    await back(); await back(); await back()
    await option(2)
    await field(2)
    await click('.xo .pair button:last-child')
    await option(2)
    check(get('.xo footer').getBoundingClientRect().bottom<=innerHeight,'Mobile controls')
    for (const i of [1,4,2,5,3]) await cell(i)
    check(get('.xo .strike') && data().xo.duo===1,'Duo win')
    await again()
    check(get('.xo .player.on').textContent.includes('2'),'Alternating player')
    for (const i of [1,2,5,3,9]) await cell(i)
    await wait(900)
    check(data().xo.duo===2,'Second round saved')
    for (const cells of [[1,4,2,5,3],[4,1,5,2,9,3]]) {
      await again()
      for (const i of cells) await cell(i)
    }
    check(get('.xo .reward').textContent.includes('Серия завершена'),'Three wins')
    await again()
    check(get('.xo .score').textContent.includes('0 : 0'),'Series score reset')
    for (const i of [1,2,5,3,9]) await cell(i)
    await wait(900)
    check(data().xo.medals.includes(6),'Five duo rounds')
    window.parent.document.body.dataset.result='passed'
  } catch(error) {
    window.parent.document.body.dataset.result=error.message
  }
}

async function exerciseSea(){
  const wait=(ms=100)=>new Promise(resolve=>setTimeout(resolve,ms))
  const find=s=>document.querySelector(s)
  const check=(v,msg)=>{if(!v) throw Error(msg)}
  const data=()=>JSON.parse(localStorage.getItem('luchik-web-v2')).sea.y79
  async function click(s){
    const b=find(s)
    check(b&&!b.disabled,s)
    b.click()
    await wait()
    check(document.documentElement.scrollWidth<=innerWidth,'Overflow '+s)
  }
  const back=()=>click('.naval header button')
  const nth=(s,n)=>click('.naval '+s+':nth-of-type('+n+')')
  const cell=i=>click('.naval .frame [data-cell="'+i+'"]')
  const auto=()=>click('.tools button')
  const go=()=>click('.naval .wide')
  try {
    await wait(250)
    await click('.ages button:nth-child(6)')
    await click('.cover:has(.heart[aria-label^="Морской бой"]) button')
    await nth('.card',3)
    await nth('.world',3)
    await nth('.lessons button',5)
    await cell(15)
    check(data().learned.includes(4),'Lesson')
    await back();await back();await back()
    await nth('.card',4)
    await nth('.world',2)
    await click('.topic:nth-child(6) button')
    await cell(13)
    check(!data().solved.length,'Rejected answer')
    await cell(15)
    check(data().solved.includes(25),'Puzzle')
    await back();await back();await back()
    await nth('.card',2)
    await nth('.world',4)
    await nth('.card',3)
    await nth('.card',2)
    await auto()
    check(document.querySelectorAll('.work .boat').length===10,'Full fleet')
    await go()
    check(find('.n-handoff')&&!find('.naval .grid'),'Privacy')
    await go();await auto();await go()
    check(find('.n-handoff')&&!find('.naval .grid'),'Privacy before first shot')
    await go()
    await back();await click('.n-leave button:last-child')
    await nth('.card',1)
    await nth('.world',1)
    await nth('.card',1)
    await nth('.card',2)
    await cell(0)
    await click('.tools button:nth-child(2)')
    check(find('.grid .rot'),'Rotate')
    await auto();await go()
    check(find('.naval footer').getBoundingClientRect().bottom<=innerHeight,'Battle fits')
    await click('.naval footer button')
    check(find('.naval .hint'),'Hint')
    const targets=data().saved.boards[1].ships.flatMap(s=>Array.from({length:s.len},(_,i)=>s.start+i*(s.vertical?6:1)))
    await cell(targets[0]);await wait(1600)
    await back()
    await click('.n-menu .status')
    check(data().saved.boards[1].marks[targets[0]]==='hit','Resume')
    for(const i of targets.slice(1)){await cell(i);await wait(1600)}
    check(find('.n-finish') && data().won===1 && data().saved===null,'Win recorded')
    await go();await auto();await go()
    await click('.naval footer button:last-child')
    const s=data().saved.boards[1].ships[0]
    await cell(s.start)
    check(find('.battlefield .aim')&&data().saved.boards[1].marks[s.start]===null,'Aim before confirmation')
    await click('.naval footer button:last-child')
    await wait(1600)
    await click('.naval footer button:last-child')
    const b=data().saved.boards[1]
    const miss=b.marks.findIndex((mark,i)=>!mark&&!b.ships.some(ship=>
      Array.from({length:ship.len},(_,k)=>ship.start+k*(ship.vertical?6:1)).includes(i)))
    await cell(miss)
    await wait(1640)
    check(data().saved.turn===1,'Opponent turn')
    for(let j=0;j<110 && data().saved?.turn===1;j++) await wait(250)
    check(data().saved?.boards[0].marks.includes('miss'),'Opponent response')
    for(let i=1;i<3;i++){await cell(s.start+i*(s.vertical?6:1));await wait(1650)}
    check(find('.battlefield .s5'),'Sunk ship revealed')
    const frame=window.frameElement
    frame.width='1152'
    await wait(250)
    const own=find('.mid .mini').getBoundingClientRect()
    const target=find('.battlefield').getBoundingClientRect()
    check(own.width>300 && own.left>=target.right,'Tablet fleets')
    frame.width='390'
    await wait(500)
    window.parent.document.body.dataset.result='passed'
  }catch(error){window.parent.document.body.dataset.result=error.message}
}

async function exerciseCheckers(){
  const wait=(ms=120)=>new Promise(resolve=>setTimeout(resolve,ms))
  const get=s=>document.querySelector(s)
  const data=()=>JSON.parse(localStorage.getItem('luchik-web-v2')).checkers.y79
  const check=(v,m)=>{if(!v)throw Error(m)}
  const click=async selector=>{
    const b=typeof selector==='string'?get(selector):selector
    check(b&&!b.disabled,'Missing '+selector)
    b.click()
    await wait()
    check((get('.ck')??document.documentElement).scrollWidth<=innerWidth,'Overflow '+selector)
  }
  const text=t=>click([...document.querySelectorAll('.ck button')].find(x=>x.textContent.trim()===t)??'Missing-'+t)
  const cell=i=>click('[data-cell="'+i+'"]')
  const back=()=>click('.ck header button')
  try{
    await wait(300)
    await click('.ages button:nth-child(6)')
    await click('.cover:has(.heart[aria-label^="Шашки"]) button')
    for(let i=0;i<30&&!get('.ck');i++)await wait()
    await text('Выбрать мир')
    await click('.world.w2')
    await text('Выбрать')
    check(data().world===2,'World')
    await text('Награды')
    await text('Следующие')
    check(get('.badges').textContent.includes('Гроссмейстер'),'Medals')
    await click('.ck header button:last-child')
    check(get('.ck-stats'),'Statistics')
    await back()
    await click('.ck header button:last-child')
    await text('Выделять угрозы')
    await text('Готово')
    check(data().prefs.danger,'Settings')
    await text('Школа')
    await click('.tile')
    await cell(0)
    check(get('.wrong'),'Light square rejected')
    await cell(1)
    check(data().lessons.includes(0),'Lesson')
    await back()
    await back()
    await text('Играть вдвоём')
    await text('6 × 6')
    await text('Играть')
    await cell(25)
    await cell(18)
    await wait(600)
    check(data().saved.paths.length===1,'First move')
    check(get('[data-cell]').dataset.cell==='35','Rotation')
    await text('Пауза')
    await text('История ходов')
    check(get('.recentCell'),'Live review')
    await back()
    await text('Сохранить и выйти')
    await text('Продолжить партию')
    await text('Продолжить')
    await text('Пауза')
    await text('Предложить ничью')
    await text('Согласен')
    check(data().draws===1&&!data().saved,'Draw')
    await text('В меню')
    await text('Играть вдвоём')
    await text('Играть')
    const game=[[27,20],[8,15],[20,13],[6,20],[32,27],[3,8],[27,13,3,17],[15,20],[25,15],[1,8],[15,1],[5,10],[17,3]]
    for(const path of game){
      await cell(path[0])
      for(const to of path.slice(1)){
        await cell(to)
        await wait(480)
        if(path.length===4&&to===3){
          check(data().saved.partial.length===3,'Save during chain')
          await text('Пауза')
          await text('Сохранить и выйти')
          await text('Продолжить партию')
          await text('Продолжить')
          check(get('.pick .king')&&get('.chain'),'Restore king in chain')
        }
      }
    }
    check(data().wins===1&&data().badges.includes(3),'Full game')
    await text('Посмотреть партию')
    await text('Вперёд')
    check(get('.recentCell'),'History')
    await back()
    await text('В меню')
    await text('Играть с Лучиком')
    await text('Дальше')
    await text('Выбрать сторону')
    await text('Начать партию')
    await cell(25)
    await cell(18)
    await wait(2700)
    check(data().saved.paths.length===2,'AI move')
    const frame=window.frameElement
    for(const [width,height] of [[320,568],[844,390],[390,844]]){
      frame.width=width
      frame.height=height
      await wait(220)
      const rect=get('.ck .board').getBoundingClientRect()
      check(Math.abs(rect.width-rect.height)<1&&rect.left>=0&&rect.right<=width,'Board '+width)
      check(get('.ck').scrollWidth<=width,'Width '+width)
    }
    await text('Отмена')
    check(data().saved.paths.length===0,'Undo')
    await back()
    await text('Сохранить и выйти')
    await text('Задачки')
    await click('.group button:nth-child(3)')
    await click('.tile:nth-child(3)')
    await cell(33)
    await cell(19)
    await wait(600)
    check(get('.taken')&&get('.chain'),'Second jump')
    await cell(5)
    await wait(650)
    check(data().tasks.includes(14)&&get('.king'),'Promotion')
    await text('Повторить')
    await cell(33)
    window.parent.document.body.dataset.result='passed'
  }catch(e){window.parent.document.body.dataset.result=e.message}
}

async function exerciseChess(){
  const wait=(ms=125)=>new Promise(resolve=>setTimeout(resolve,ms))
  const get=s=>document.querySelector(s)
  const check=(v,m)=>{if(!v)throw Error(m)}
  const data=()=>JSON.parse(localStorage.getItem('luchik-web-v2'))
  const click=async selector=>{
    const b=typeof selector==='string'?get(selector):selector
    check(b&&!b.disabled,'Missing '+selector)
    b.click()
    await wait()
    check(!get('.rc')||get('.rc').scrollWidth<=innerWidth,'Overflow '+selector)
  }
  const text=t=>click([...document.querySelectorAll('.rc button')].find(x=>x.textContent.trim().startsWith(t))??'Missing-'+t.replaceAll(' ','-'))
  const cell=s=>click('[data-square="'+s+'"]')
  const back=()=>click('.rc header button')
  try {
    await wait(300)
    await click('.ages button:nth-child(7)')
    await click('.cover:has(.heart[aria-label^="Шахматы"]) button')
    for(let i=0;i<35&&!get('.rc');i++)await wait()
    for(let i=0;i<4;i++){
      await click('.r-world.theme'+i)
      check(data().chess.world===i,'World '+i)
      if(i<3)await back()
    }
    await text('Учимся')
    await text('Пешка')
    for (const to of ['e3','d6','e5','e6','d5','c3']) {
      if(to==='e6')check(document.querySelectorAll('.point').length===8,'Knight moves')
      await cell(to)
      await text('Следующий')
    }
    await cell('g1')
    check(get('[data-square=f1] .royal'),'Castle')
    await text('Следующий')
    await cell('d6')
    check(!get('[data-square=d5] .figure'),'En passant')
    await text('Следующий')
    await cell('b8')
    check(document.querySelectorAll('.r-tools button').length===4,'Promotion picker')
    await text('Конь')
    check(get('[data-square=b8][aria-label^=Конь]') && data().chess.lessons.includes(8),'Promote')
    await text('Следующий')
    await cell('f1')
    await cell('f2')
    await text('Следующий')
    await cell('g7')
    check(get('.mate'),'Lesson mate')
    await text('Следующий')
    await cell('g6')
    check(!get('.check') && data().chess.lessons.length===12,'Stalemate and lesson progress')
    await back()
    await back()
    await back()
    await text('Вдвоём')
    await cell('e2')
    await cell('e4')
    await text('Отмена')
    check(get('[data-square=e2] .royal'),'Undo')
    for(const s of ['f2','f3','e7','e5','g2','g4','d8','h4'])await cell(s)
    check(get('.mate'),'Mate')
    await wait(1600)
    check(data().stars['y10:chess']===3,'Reward')
    await text('Посмотреть')
    await click('.r-log button')
    check(get('[data-square=f3] .royal'),'Review')
    await back()
    await back()
    await text('В меню')
    await text('Ледяное')
    await text('С Лучиком')
    await text('Лёгкий')
    await text('Чёрные')
    await text('Начать партию')
    await text('Пауза')
    await wait(900)
    check(!get('.recent'),'Paused AI')
    await text('Настройки')
    await text('Опасные')
    await text('Готово')
    await text('Продолжить')
    await wait(1000)
    check(get('.rsq').dataset.square==='h1'&&get('.recent'),'Black side AI')
    await text('Помощь')
    check(get('.suggest')&&data().chess.prefs.danger,'Hint')
    await wait(700)
    window.parent.document.body.dataset.result='passed'
  }catch(e){window.parent.document.body.dataset.result=e.message}
}

for (const exercise of [exerciseChess,exerciseCheckers,exerciseMenu,exercisePictures,exerciseXO,exerciseSea]) test(exercise === exerciseMenu
  ? 'mobile menu, favorites, game return, rewards and parent gate'
  : exercise === exerciseChess ? 'chess worlds, lessons, mate, history, paused AI and hints'
  : exercise === exerciseCheckers ? 'checkers lessons, chain, promotion, rotation, draw, save and AI'
  : exercise === exerciseSea ? 'sea placement, privacy, lessons, saved battle and victory'
  : exercise === exerciseXO ? 'tic tac toe on four fields, all modes and progress'
  : 'four picture modes, hints, surprise and saved progress', {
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
          window.addEventListener('load', ${exercise.toString()})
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
    ...(exercise === exerciseChess && process.env.CHESS_SCREENSHOT ? ['--screenshot=' + process.env.CHESS_SCREENSHOT] : []),
    ...(exercise === exerciseCheckers && process.env.CK_SCREENSHOT ? ['--screenshot=' + process.env.CK_SCREENSHOT] : []),
    ...(exercise === exerciseSea && process.env.SEA_SCREENSHOT ? ['--screenshot=' + process.env.SEA_SCREENSHOT] : []),
    ...(exercise === exerciseXO && process.env.XO_SCREENSHOT ? ['--screenshot=' + process.env.XO_SCREENSHOT] : []),
    ...(exercise === exercisePictures && process.env.PICTURE_SCREENSHOT ? ['--screenshot=' + process.env.PICTURE_SCREENSHOT] : []),
    ...(exercise === exerciseMenu && process.env.MENU_SCREENSHOT ? ['--screenshot=' + process.env.MENU_SCREENSHOT] : []),
    server.resolvedUrls.local[0] + 'mobile-test',
  ], { timeout: 45000, maxBuffer: 2000000, windowsHide: true })
  assert.equal(stdout.match(/data-result="([^"]*)"/)?.[1], 'passed')
})
