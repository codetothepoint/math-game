// The Bakery's game (specs/stalls/w04-bakery.md §4 to §12): the scene, the tray and the round
// flow on top of the pure logic in ./logic. Mounted full-window by the harness (H-24); the
// returned function stops everything: frames, timers, sound, speech and listeners.
import { el } from '../../dom.ts'
import { format } from '../../router.ts'
import type { StallHost } from '../registry.ts'
import { createSounds, type Sounds } from './audio.ts'
import { loadSceneImages, type SceneImages } from './assets.ts'
import {
  bakeInOven,
  clearLedge,
  doughToPeel,
  greeting,
  intoTheBowl,
  onToLedge,
  type Beats,
} from './beats.ts'
import { eggsFor } from './geometry.ts'
import {
  keepOutProblems,
  layoutFor,
  panelRect,
  type Insets,
  type Layout,
  type Rect,
} from './layout.ts'
import {
  canCommit,
  cardTeachingLine,
  commit,
  finishRound,
  LABELS,
  MEASURES,
  pickMeasure,
  readOnTap,
  readSlateLine,
  slateView,
  startRound,
  startVisit,
  takeHint,
  tapSlot,
  tapSource,
  type BakeryState,
  type Board,
  type Fraction,
  type MeasureId,
  type RandomSource,
  type RoundEnd,
  type SlateLine,
  type Visit,
} from './logic/index.ts'
import { browserClock, createMotion, CROSSFADE_MS, quietly, type Clock } from './motion.ts'
import { createCard, createSlate } from './overlays.ts'
import { eggTrayView, jugView, type CloseUp } from './panel.ts'
import { ADA, BOWL, CARD, RACK, SCENE_CONTENT } from './places.ts'
import { createScene, sprite, type Scene } from './scene.ts'
import { browserSpeaker, createAda, type Line, type Speaker } from './speech.ts'
import { createStore, localDay, type Store } from './store.ts'
import { createTray, type TrayPhase } from './tray.ts'
import { place, starMeter, svg } from './ui.ts'
import './bakery.css'

export interface BakeryDeps {
  readonly win: Window
  readonly clock: Clock
  readonly random: RandomSource
  readonly now: () => Date
  readonly store: Store
  readonly sounds: Sounds
  readonly speaker: Speaker | null
  readonly reducedMotion: boolean
  readonly loadImages: () => Promise<SceneImages>
  /** True when the page already has had a tap (the Play link), so sound may start at once. */
  readonly userActivated: () => boolean
  readonly makeCanvas?: () => HTMLCanvasElement
}

export function browserDeps(win: Window = window): BakeryDeps {
  return {
    win,
    clock: browserClock(win),
    random: Math.random,
    now: () => new Date(),
    store: createStore(),
    sounds: createSounds(),
    speaker: browserSpeaker(win),
    reducedMotion: win.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
    loadImages: loadSceneImages,
    userActivated: () =>
      (win.navigator as { userActivation?: { hasBeenActive: boolean } }).userActivation
        ?.hasBeenActive ?? false,
  }
}

type Phase = 'idle' | 'build' | 'baking' | 'why' | 'next'

function speakerIcon(on: boolean): SVGElement {
  const icon = svg('svg', { viewBox: '0 0 24 24', class: 'bk-icon', 'aria-hidden': 'true' })
  icon.append(svg('path', { d: 'M4 9h4l5-4v14l-5-4H4z', class: 'bk-icon-fill' }))
  if (on)
    icon.append(
      svg('path', { d: 'M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12', class: 'bk-icon-line' }),
    )
  else icon.append(svg('path', { d: 'M16 9l6 6M22 9l-6 6', class: 'bk-icon-line' }))
  return icon
}

function readInsets(probe: HTMLElement, win: Window): Insets {
  const cs = win.getComputedStyle(probe)
  const n = (v: string): number => {
    const x = parseFloat(v)
    return Number.isFinite(x) ? x : 0
  }
  return {
    top: n(cs.paddingTop),
    right: n(cs.paddingRight),
    bottom: n(cs.paddingBottom),
    left: n(cs.paddingLeft),
  }
}

function fullyInView(l: Layout, r: Rect): boolean {
  return (
    r.x >= l.view.x &&
    r.x + r.w <= l.view.x + l.view.w &&
    r.y >= l.view.y &&
    r.y + r.h <= l.view.y + l.view.h
  )
}

/** BK-01: the registry's mount. */
export function mountBakery(
  root: HTMLElement,
  host: StallHost,
  deps: BakeryDeps = browserDeps(),
): () => void {
  const { win, clock, random, store, sounds } = deps
  const motion = createMotion(clock, deps.reducedMotion)
  const scene: Scene = createScene({
    frame: clock.frame,
    cancelFrame: clock.cancelFrame,
    ...(deps.makeCanvas ? { makeCanvas: deps.makeCanvas } : {}),
  })
  const beats: Beats = { motion, scene, sounds }
  let stopped = false
  const cleanups: (() => void)[] = []
  const listen = (
    target: EventTarget,
    type: string,
    fn: () => void,
    opts: AddEventListenerOptions = {},
  ): void => {
    target.addEventListener(type, fn, opts)
    cleanups.push(() => {
      target.removeEventListener(type, fn, opts)
    })
  }

  // ---- The interface (CV-05): corners, caption, tray, overlays. ----
  const caption = el('p', { class: 'bk-caption', 'aria-live': 'polite', 'data-testid': 'caption' })
  const ada = createAda({
    clock,
    speaker: deps.speaker,
    show: (line) => {
      caption.textContent = line
      caption.hidden = line === ''
    },
  })
  caption.hidden = true

  let soundOn = store.loadSound()
  sounds.setOn(soundOn)
  ada.setOn(soundOn)
  const menu = el(
    'a',
    {
      href: format({ name: 'home' }),
      class: 'bk-button bk-corner-button',
      'data-home': '',
      'data-testid': 'menu',
    },
    'Menu',
  )
  const leave = el(
    'button',
    { type: 'button', class: 'bk-button bk-corner-button', 'data-testid': 'leave' },
    'Leave',
  )
  const soundButton = el('button', {
    type: 'button',
    class: 'bk-button bk-corner-button bk-sound',
    'aria-label': 'Sound',
    'data-testid': 'sound',
  })
  const showSound = (): void => {
    soundButton.setAttribute('aria-pressed', String(soundOn))
    soundButton.replaceChildren(speakerIcon(soundOn))
  }
  showSound()
  const meter = starMeter()
  const left = el('div', { class: 'bk-corner bk-corner-left' }, menu, leave, soundButton, meter.el)
  const right = el('div', { class: 'bk-corner bk-corner-right' }, caption)
  const sideways = el(
    'div',
    { class: 'bk-sideways', 'data-testid': 'sideways' },
    el('p', {}, LABELS.turnSideways),
  )
  sideways.hidden = true
  const probe = el('div', { class: 'bk-inset-probe', 'aria-hidden': 'true' })
  const panelBox = el('div', { class: 'bk-panel', 'data-testid': 'panel' })
  panelBox.hidden = true

  // ---- State. ----
  const visitStart = startVisit(store.loadState(), localDay(deps.now()))
  let state: BakeryState = visitStart.state
  let visit: Visit = visitStart.visit
  store.saveState(state)
  let phase: Phase = 'idle'
  let board: Board | null = null
  let slateBefore: readonly SlateLine[] = state.slate
  let drawingPinned = false
  let rackCount = 0
  let lastProper = false
  meter.set(state.stars)

  const save = (): void => {
    store.saveState(state)
  }

  // ---- Tray. ----
  const showTray = (p: TrayPhase): void => {
    if (board) tray.show(board, p)
  }
  // BK-87: the hint shows the jug (or egg tray) during the build, with the recipe's line and the
  // measure's marks; nothing is stacked in it until the why step.
  const refreshHintPanel = (): void => {
    if (board?.hint === 'taken' && phase === 'build') openPanel(closeUpFor(board), 0)
  }
  const tray = createTray({
    source: () => {
      if (phase !== 'build' || !board) return
      const r = tapSource(board)
      if (r.kind === 'added') {
        board = r.board
        showTray('build')
        tray.settle(r.slot)
        if (board.round.unit !== 'dozen') {
          tray.puff()
          sounds.play('dig')
          sounds.play('scrape')
        }
        sounds.play('tock')
      } else if (r.kind === 'limit') {
        ada.sayNow(r.line)
      }
    },
    slot: (i) => {
      if (phase !== 'build' || !board) return
      const r = tapSlot(board, i)
      if (r.kind !== 'removed') return
      board = r.board
      showTray('build')
      sounds.play('tipBack')
    },
    measure: (m: MeasureId) => {
      if (phase !== 'build' || !board || m === 'egg') return
      if (board.round.level === 5) {
        const r = pickMeasure(board, m)
        if (r.kind !== 'ignored') {
          board = r.board
          showTray('build')
          if (r.kind === 'tipped-back') sounds.play('tipBack')
          refreshHintPanel()
        }
      }
      ada.sayNow(readOnTap(MEASURES[m].size, 'cup'))
    },
    commit: () => {
      onCommit()
    },
    hint: () => {
      if (phase !== 'build' || !board) return
      board = takeHint(board)
      showTray('build')
      refreshHintPanel()
    },
    next: () => {
      if (phase !== 'next') return
      closePanel()
      beginRound()
    },
  })

  // ---- Scene overlays: the card and the slate. ----
  const card = createCard(() => {
    if (!board) return
    ada.sayNow(readOnTap(board.round.amount, board.round.unit))
    if (board.round.amount.d > 1) {
      drawingPinned = true
      card.showDrawing(true)
    }
  })
  // The slate as drawn: its lines, and the amount in play that smudges (BK-71).
  let slateLines: readonly SlateLine[] = []
  let slateAmount: Fraction | null = null
  const showSlate = (lines: readonly SlateLine[], amountInPlay: Fraction | null): void => {
    slateLines = lines
    slateAmount = amountInPlay
    slate.show(slateView(lines, amountInPlay))
  }
  const slate = createSlate(() => {
    // QUESTION: BK-72 reads the slate's lines aloud; while a round is in play a smudged line
    // would answer it (BK-71), so built: only the lines drawn unsmudged are read.
    const views = slateView(slateLines, slateAmount)
    const lines = slateLines.filter((_, i) => !views[i]?.smudged).map(readSlateLine)
    if (lines.length > 0) ada.sayNow(lines)
  })

  const game = el(
    'div',
    { class: 'bk-game', 'data-testid': 'bakery' },
    scene.canvas,
    card.drawing,
    card.el,
    slate.el,
    panelBox,
    tray.el,
    left,
    right,
    sideways,
    probe,
  )
  root.replaceChildren(game)

  // ---- Close-up panel (CV-08). ----
  function closeUpFor(b: Board): CloseUp {
    return b.round.unit === 'dozen'
      ? eggTrayView(eggsFor(b.round.amount))
      : jugView(b.round.amount, b.picked)
  }
  function openPanel(view: CloseUp, count: number): void {
    view.setCount(count)
    panelBox.replaceChildren(view.el)
    panelBox.hidden = false
    panelBox.classList.remove('bk-panel-open')
    void panelBox.offsetWidth
    panelBox.classList.add('bk-panel-open')
  }
  function closePanel(): void {
    panelBox.hidden = true
    panelBox.replaceChildren()
  }

  // ---- Layout (canvas §4), on every resize and turn. ----
  let relayoutFrame: number | null = null
  const relayout = (): void => {
    relayoutFrame = null
    if (stopped) return
    const shape = {
      width: win.innerWidth,
      height: win.innerHeight,
      dpr: win.devicePixelRatio > 0 ? win.devicePixelRatio : 1,
      insets: readInsets(probe, win),
    }
    const l = layoutFor(shape)
    scene.setLayout(l, shape.width, shape.height)
    tray.setRows(l.rows, shape.insets.bottom)
    if (l.rows === 1) right.append(tray.actions)
    tray.el.style.left = `${String(shape.insets.left)}px`
    tray.el.style.right = `${String(shape.insets.right)}px`
    tray.el.style.height = `${String(l.trayHeight)}px`
    left.style.left = `${String(shape.insets.left)}px`
    left.style.top = `${String(shape.insets.top)}px`
    right.style.right = `${String(shape.insets.right)}px`
    right.style.top = `${String(shape.insets.top)}px`
    card.place(l)
    slate.place(l)
    place(panelBox, panelRect(l))
    game.classList.toggle('bk-is-sideways', l.turnSideways)
    sideways.hidden = !l.turnSideways
    game.dataset['rows'] = String(l.rows)
    // CV-12, checked at run time against s.
    game.dataset['keepout'] = keepOutProblems(l, SCENE_CONTENT).length === 0 ? 'clear' : 'overlap'
    rackShown = fullyInView(l, RACK)
    if (phase === 'idle' && !l.turnSideways) beginRound()
  }
  let rackShown = false
  const requestLayout = (): void => {
    if (relayoutFrame === null && !stopped) relayoutFrame = clock.frame(relayout)
  }

  // ---- The round (§4). ----
  function beginRound(): void {
    if (stopped) return
    const wasProper = lastProper
    lastProper = false
    void quietly(async () => {
      rackCount = await clearLedge(beats, wasProper && rackShown, rackCount)
    })
    const rs = startRound(state, visit, random)
    state = rs.state
    visit = rs.visit
    save()
    board = rs.board
    phase = 'build'
    slateBefore = state.slate
    showSlate(state.slate, board.round.amount) // BK-71: smudge the round's amount
    card.setAmount(board.round.amount, board.round.unit)
    drawingPinned = false
    card.showDrawing(false)
    showTray('build')
    const cardLine =
      board.round.amount.d > 1 ? cardTeachingLine(board.round.amount, board.round.unit) : null
    const lines: Line[] = rs.opening.lines.map((text) => {
      if (rs.opening.cardDrawing && text === cardLine) {
        return {
          text,
          onEnd: () => {
            if (!drawingPinned) card.showDrawing(false)
          },
        }
      }
      return { text }
    })
    if (rs.opening.cardDrawing) card.showDrawing(true)
    ada.sayNow(lines)
    if (visit.roundsStarted === 1) void quietly(() => greeting(beats))
  }

  function onCommit(): void {
    if (phase !== 'build' || !board || !canCommit(board)) return
    board = commit(board)
    // The round's outcome is decided and saved now, so leaving mid-bake keeps it (BK-91).
    const end = finishRound(state, visit, board, random)
    state = end.state
    visit = end.visit
    save()
    phase = 'baking'
    const pieces = tray.filledPieces()
    tray.freeze()
    closePanel()
    void quietly(() => bakeAndShow(end, pieces))
  }

  async function bakeAndShow(end: RoundEnd, pieces: HTMLElement[]): Promise<void> {
    if (!board) return
    const b = board
    await intoTheBowl(beats, pieces)
    showTray('baking')
    await doughToPeel(beats)
    await bakeInOven(beats, end.result)
    await onToLedge(beats, {
      band: end.result.band,
      motion: end.result.motion,
      cake: b.round.unit === 'dozen',
    })
    lastProper = end.result.proper
    ada.sayNow(end.result.line)
    showSlate(slateBefore, null) // BK-71: chalked back in at the result
    phase = 'why'
    await why(end, b)
  }

  /** BK-50 to BK-53, BK-86: the jug or egg tray, the slate, the stars. */
  async function why(end: RoundEnd, b: Board): Promise<void> {
    const view = closeUpFor(b)
    openPanel(view, 0)
    if (motion.reduced) {
      view.setCount(b.count)
      await motion.wait(CROSSFADE_MS)
    } else {
      await motion.wait(300)
      for (let i = 1; i <= b.count; i++) {
        view.setCount(i)
        sounds.play('tock')
        await motion.wait(250)
      }
    }
    if (end.chalked) {
      showSlate(state.slate, null)
      slate.chalkIn()
      sounds.play('chalk')
      if (end.slateTeaching) ada.say([end.slateTeaching])
      await motion.wait(motion.reduced ? CROSSFADE_MS : 400)
    }
    for (const star of end.starsEarned) {
      await motion.wait(motion.reduced ? 0 : 250)
      meter.set(star)
      meter.pop(star - 1)
      sounds.play(star === 3 ? 'chime3' : 'chime')
    }
    if (end.starDropped || end.starsEarned.length === 0) meter.set(state.stars)
    phase = 'next'
    showTray('next')
  }

  // ---- Controls. ----
  leave.addEventListener('click', () => {
    sounds.leaveBell() // BK-79
    host.leave()
  })
  soundButton.addEventListener('click', () => {
    soundOn = !soundOn
    store.saveSound(soundOn)
    sounds.setOn(soundOn)
    ada.setOn(soundOn)
    showSound()
  })

  // Sound and speech start only after the first tap (specs/platform/web/README.md "Stalls").
  const unlock = (): void => {
    sounds.unlock()
    ada.unlock()
  }
  if (deps.userActivated()) unlock()
  else {
    listen(game, 'pointerdown', unlock, { once: true, capture: true })
    listen(game, 'keydown', unlock, { once: true, capture: true })
  }
  listen(win, 'resize', requestLayout)
  listen(win, 'orientationchange', requestLayout)

  // ---- The scene's fixed sprites (BK-75). ----
  scene.set('ada', sprite('ada', ADA))
  scene.set('card', sprite('card', CARD))
  scene.set('bowl', sprite('bowl', BOWL))
  scene.set('rack', sprite('rack', RACK))
  void deps.loadImages().then(
    (images) => {
      if (!stopped) scene.setImages(images)
    },
    () => undefined,
  )
  relayout()

  return () => {
    if (stopped) return
    stopped = true
    motion.stop()
    ada.stop()
    sounds.stop()
    scene.stop()
    if (relayoutFrame !== null) clock.cancelFrame(relayoutFrame)
    for (const c of cleanups) c()
  }
}
