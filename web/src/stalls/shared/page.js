// The page round a stall that draws on canvas: three pictures one over the other, one clock for all that moves, the buttons a
// keyboard and a screen reader have, and the lesson over everything, with the round waiting underneath
// (specs/towns-and-stalls.md TS-34, specs/game-flow.md GF-22, GF-28, GF-31). What is on it is the stall's.
import { makeScope } from '../../drawing/scope.js'
import { barAt, COST, roomFor } from '../../tools/room.ts'
import { inside } from './bench.js'
import { placeKeys } from './keys.js'
import css from './page.css?inline'
import { LESSON_MS } from './lesson-sheet.js'
import { FACES } from './pen.js'
import { keysIn } from './shown.ts'
import { TESSERA } from './tool-skin.ts'

const HTML = `
<canvas id="room" aria-hidden="true"></canvas>
<canvas id="work" aria-hidden="true"></canvas>
<canvas id="live" aria-hidden="true"></canvas>
<div id="keys"></div>
<div id="say" aria-live="polite"></div>
<i id="safe"></i>`
const now = () => performance.now()

/**
 * `stall` is what the page asks of the stall:
 * - `measure(window)`: where everything goes; `paint(old, { room, work, live }, M)`: draws the pictures that `old` says are old
 * - `step(ms)`: moves what moves, and is true while there is more; it isn't called while a lesson is open
 * - `keys(put)`: `put(id, label, box, act, more)` for each thing that can be pressed
 * - `down(e)`, `move(e)`, `up(e)`, `lost(e)`: a finger; `cancel()`: whatever is in hand goes back
 * - `lesson`: its `pages`, `draw(c, page, t, M, calm, pressed)`, `plain(page)` and `label`
 */
export function makePage(host, env, stall) {
  const scope = makeScope(host, css, HTML),
    { calm } = env,
    { document, addEventListener, requestAnimationFrame, setTimeout, setInterval } = scope
  const say = document.getElementById('say'),
    keys = document.getElementById('keys'),
    safeProbe = document.getElementById('safe'),
    sheets = ['room', 'work', 'live'].map((id) => document.getElementById(id)),
    [room, work, live] = sheets.map((s) => s.getContext('2d')),
    canvas = sheets[2]
  const old = { room: true, work: true, live: true }
  let M,
    lesson = null,
    blink = false
  const tell = (text) => {
    // The same words again are new to a screen reader.
    say.textContent = say.textContent === text ? `${text}\u00a0` : text
  }

  /* ───────── the round's clock: everything waits while a lesson is open (TS-34) ───────── */
  let halted = 0,
    since = 0
  const clock = () => (lesson ? since : now()) - halted

  /* ───────── layout and drawing ───────── */
  const topBar = () =>
    env.topBar({ menuRight: M.menuRight, menuBottom: M.menuBottom, hidden: !!lesson })
  const px = (v) => Number.parseFloat(v) || 0
  function relayout() {
    const c = getComputedStyle(safeProbe),
      safe = { top: px(c.top), right: px(c.right), bottom: px(c.bottom), left: px(c.left) }
    const W = Math.max(280, canvas.clientWidth || innerWidth),
      H = Math.max(240, canvas.clientHeight || innerHeight),
      dots = Math.min(2.5, globalThis.devicePixelRatio || 1)
    M = stall.measure({ W, H, safe })
    for (const [i, s] of sheets.entries()) {
      if (s.width !== Math.round(W * dots)) s.width = Math.round(W * dots)
      if (s.height !== Math.round(H * dots)) s.height = Math.round(H * dots)
      ;[room, work, live][i]?.setTransform(dots, 0, 0, dots, 0, 0)
    }
    topBar()
    old.room = old.work = old.live = true
    drawKeys()
    placeTools()
    kick()
  }
  /** TS-59: where the notepad opens, and what the stall says it is to keep off there. */
  let keepOff = () => [],
    room0 = null
  function placeTools() {
    const { tools } = env
    if (!tools || !M) return
    if (tools.open || !room0)
      room0 = roomFor(M.W, M.H, M.safe, [
        ...barAt(M.W, M.safe),
        ...keysIn(keys, (b) => ['learn', 'go'].includes(b.dataset.id)),
        { at: { x: M.pad.x - 6, y: M.pad.y - 6, w: 66, h: M.H }, cost: COST.never, whole: true },
        ...keepOff(),
      ])
    tools.at({ high: M.pad.h, room: room0, skin: TESSERA })
  }
  function again(...what) {
    for (const k of what) old[k] = true
    kick()
  }
  function draw() {
    if (!lesson) {
      stall.paint(old, { room, work, live }, M)
      old.room = old.work = old.live = false
      return
    }
    if (!old.live) return
    live.clearRect(0, 0, M.W, M.H)
    stall.lesson.draw(live, lesson.page, now() - lesson.t0, M, calm, lesson.pressed)
    old.live = false
  }

  /* ───────── one clock for everything that moves ───────── */
  let running = false,
    last = 0
  function kick() {
    if (running) return
    running = true
    last = now()
    requestAnimationFrame(tick)
  }
  function tick() {
    const t = now(),
      ms = Math.min(50, t - last)
    last = t
    let busy = false
    // Whatever goes wrong in one frame, the next thing that moves still gets its own.
    try {
      if (!lesson) busy = stall.step(ms)
      else if (t - lesson.t0 < LESSON_MS + 200 && !calm) busy = old.live = true
      draw()
    } finally {
      if (busy) requestAnimationFrame(tick)
      else running = false
    }
  }

  /* ───────── the same moves from a keyboard ───────── */
  const focused = () => scope.root.activeElement?.dataset?.id ?? null
  const focusOn = (id) => {
    drawKeys()
    ;[...keys.children].find((k) => k.dataset.id === id)?.focus({ preventScroll: true })
  }
  function drawKeys() {
    const list = [],
      put = (id, label, b, act, more = {}) => list.push({ id, label, b, act, ...more })
    if (lesson) {
      const b = lesson.buttons,
        { label, pages } = stall.lesson
      put('close', label.close, b.close, closeLesson)
      if (b.back) put('back', label.back, b.back, () => turnPage(-1))
      put('turn', lesson.page === pages.length - 1 ? label.play : label.turn, b.turn, () =>
        turnPage(1),
      )
    } else stall.keys(put)
    placeKeys(scope, keys, list)
  }

  /* ───────── the lesson: optional, over everything, and the round waits underneath ───────── */
  let swipe = null
  function showPage(page) {
    lesson = { page, t0: now(), buttons: lesson?.buttons ?? {}, pressed: null }
    lesson.buttons = stall.lesson.draw(live, page, 0, M, calm)
    tell(stall.lesson.plain(stall.lesson.pages[page]))
    drawKeys()
    again('live')
  }
  // From the keyboard the focus goes along: to the lesson's next step as it opens, and back to Learn how as it closes.
  function openLesson() {
    const byKey = focused()
    env.play('lift')
    stall.cancel()
    since = now()
    showPage(0)
    topBar()
    if (byKey) focusOn('turn')
  }
  function closeLesson() {
    const byKey = focused()
    env.play('back')
    halted += now() - since
    lesson = null
    swipe = null
    say.textContent = ''
    topBar()
    drawKeys()
    if (byKey) focusOn('learn')
    again('live')
  }
  function turnPage(d) {
    const page = lesson.page + d
    if (page < 0) return
    if (page >= stall.lesson.pages.length) return closeLesson()
    const byKey = focused()
    env.play('lift')
    showPage(page)
    if (byKey && !focused()) focusOn('turn') // the first step has no Back
  }
  const lessonHit = (p) =>
    Object.keys(lesson.buttons).find((k) => lesson.buttons[k] && inside(p, lesson.buttons[k], 4)) ??
    null
  /** The canvas keeps the finger, wherever it goes. */
  function hold(e) {
    try {
      canvas.setPointerCapture(e.pointerId)
    } catch {
      /* a pointer already gone */
    }
    e.preventDefault()
  }
  function lessonDown(e) {
    if (e.button > 0) return
    swipe = { id: e.pointerId, x: e.clientX, y: e.clientY }
    lesson.pressed = lessonHit(swipe)
    hold(e)
    again('live')
  }
  function lessonUp(e) {
    if (!swipe || e.pointerId !== swipe.id) return
    const dx = e.clientX - swipe.x,
      dy = e.clientY - swipe.y
    swipe = null
    lesson.pressed = null
    again('live')
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx > 0 || lesson.page < stall.lesson.pages.length - 1) turnPage(dx < 0 ? 1 : -1)
      return
    }
    if (Math.hypot(dx, dy) > 14) return
    const on = lessonHit({ x: e.clientX, y: e.clientY })
    if (on === 'close') closeLesson()
    else if (on) turnPage(on === 'turn' ? 1 : -1)
  }
  addEventListener('keydown', (e) => {
    if (!lesson) return
    if (e.key === 'ArrowRight' && lesson.page < stall.lesson.pages.length - 1) turnPage(1)
    else if (e.key === 'ArrowLeft') turnPage(-1)
  })

  // A key held down presses one button, and not the one the focus goes to next.
  keys.addEventListener('keydown', (e) => e.repeat && e.key === 'Enter' && e.preventDefault(), {
    signal: scope.signal,
  })
  const on = (t, f, o) => canvas.addEventListener(t, f, { signal: scope.signal, ...o })
  on('pointerdown', (e) => (lesson ? lessonDown(e) : stall.down(e)))
  on('pointermove', (e) => stall.move(e))
  on('pointerup', (e) => (lesson ? lessonUp(e) : stall.up(e)))
  const lost = (e) => {
    swipe = null
    stall.lost(e)
  }
  on('pointercancel', lost)
  on('lostpointercapture', lost)
  on('contextmenu', (e) => e.preventDefault())
  on('touchmove', (e) => e.preventDefault(), { passive: false })
  addEventListener('blur', () => {
    swipe = null
    stall.cancel()
  })
  addEventListener('resize', () => {
    swipe = null
    stall.cancel()
    relayout()
    if (lesson) showPage(lesson.page)
  })
  setInterval(() => {
    if (lesson || calm) return
    blink = true
    again('live')
    setTimeout(() => {
      blink = false
      again('live')
    }, 130)
  }, 3800)

  return {
    scope,
    tell,
    clock,
    relayout,
    again,
    drawKeys,
    focused,
    focusOn,
    openLesson,
    hold,
    /** `makeWay`: the stall sets its things out anew while it is open, and lets go of what a finger has. */
    tools(off, makeWay = false) {
      keepOff = off
      env.tools?.on(() => {
        if (!makeWay) return placeTools()
        stall.cancel()
        relayout()
      })
    },
    get M() {
      return M
    },
    /** Whether whoever is drawn has their eyes shut for a moment. */
    get blink() {
      return blink
    },
    /** How wide words are, in the player's hand or in print. */
    width(text, size, own) {
      live.font = `700 ${size}px ${own ? 'Kalam' : 'Fredoka'}`
      return live.measureText(text).width
    },
    pen: live,
    /** Once the first round is open: words drawn before their face has loaded are drawn again in it. */
    begun() {
      Promise.all(FACES.map((f) => document.fonts?.load?.(f, 'A1')))
        .catch(() => undefined)
        .then(() => {
          if (!scope.signal.aborted) relayout()
        })
    },
    /** What the game asks of any stall (GF-28); the stall adds what is its own. */
    game: {
      /** GF-22: closes what is open first. True where that was all the step back did. */
      back() {
        if (!lesson) return false
        closeLesson()
        return true
      },
      covered: () => !!lesson,
      stop() {
        scope.over()
      },
    },
  }
}
