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
  actionsBox,
  captionBox,
  coverProblems,
  GAP_DP,
  inView,
  KEEP_OUT_TOP_DP,
  keepOutProblems,
  layoutFor,
  panelRect,
  type Insets,
  type Layout,
  type Rect,
} from './layout.ts'
import {
  canCommit,
  commit,
  finishRound,
  LABELS,
  markTaught,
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
  type TeachKey,
  type Visit,
} from './logic/index.ts'
import { browserClock, createMotion, CROSSFADE_MS, quietly, type Clock } from './motion.ts'
import { createCard, createSlate } from './overlays.ts'
import { eggTrayView, jugView, type CloseUp } from './panel.ts'
import { ADA, BOWL, CARD, KEEPER_AREA, RACK, RESULT_AREA, SCENE_CONTENT } from './places.ts'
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

/** An element's rectangle on the window in dp, or null when it is hidden or not laid out. */
function shownRect(e: HTMLElement): Rect | null {
  if (!e.isConnected || e.closest('[hidden]')) return null
  const r = e.getBoundingClientRect()
  return r.width > 0 && r.height > 0 ? { x: r.left, y: r.top, w: r.width, h: r.height } : null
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
      checkCover()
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
    LABELS.menu,
  )
  const leave = el(
    'button',
    { type: 'button', class: 'bk-button bk-corner-button', 'data-testid': 'leave' },
    LABELS.leave,
  )
  const soundButton = el('button', {
    type: 'button',
    class: 'bk-button bk-corner-button bk-sound',
    'aria-label': LABELS.sound,
    'data-testid': 'sound',
  })
  const showSound = (): void => {
    soundButton.setAttribute('aria-pressed', String(soundOn))
    soundButton.replaceChildren(speakerIcon(soundOn))
  }
  showSound()
  const meter = starMeter()
  // BK-78: left to right, Menu, Leave, the sound control, then the star meter.
  const left = el('div', { class: 'bk-corner bk-corner-left' }, menu, leave, soundButton, meter.el)
  // BK-76: the caption (and, on one-row trays, Use the jug under it) and the one-row controls.
  const captionCol = el('div', { class: 'bk-caption-col', 'data-testid': 'caption-box' }, caption)
  const actionsTop = el('div', { class: 'bk-actions-top', 'data-testid': 'actions-top' })
  const sidewaysBox = el(
    'div',
    { class: 'bk-sideways', 'data-testid': 'sideways' },
    el('p', {}, LABELS.turnSideways),
  )
  sidewaysBox.hidden = true
  const probe = el('div', { class: 'bk-inset-probe', 'aria-hidden': 'true' })
  const panelBox = el('div', { class: 'bk-panel', 'data-testid': 'panel' })
  panelBox.hidden = true

  // ---- State. ----
  const visitStart = startVisit(store.loadState(), localDay(deps.now()))
  let state: BakeryState = visitStart.state
  let visit: Visit = visitStart.visit
  store.saveState(state)
  let phase: Phase = 'idle'
  let layout: Layout | null = null
  let sceneClear = true
  let board: Board | null = null
  let slateBefore: readonly SlateLine[] = state.slate
  let rackCount = 0
  let lastProper = false
  /** BK-62: the old card's reduced amount, said in this round's why step (or null). */
  let whyLine: string | null = null
  /**
   * BK-86: the stars the meter shows. A round's outcome is saved at commit (BK-91), but its
   * stars show only once they arrive in the why step; every redraw uses this, never
   * `state.stars`, so nothing lights a star early (a return to the app mid-bake, say).
   */
  let meterStars: number = state.stars
  const showMeter = (n: number): void => {
    meterStars = n
    meter.set(n)
  }
  showMeter(state.stars)

  const save = (): void => {
    store.saveState(state)
  }
  /** BK-64: a teaching flag is stored once its line has been said in full. */
  const taught = (key: TeachKey) => (): void => {
    if (stopped) return
    state = markTaught(state, key)
    save()
  }

  /**
   * BK-74: while the window is turned upright no new round or tap starts; a bake or why step
   * already under way plays out behind the message.
   */
  const sideways = (): boolean => layout?.turnSideways ?? false

  // ---- Tray. ----
  const showTray = (p: TrayPhase): void => {
    if (board) tray.show(board, p)
    checkCover()
  }
  // BK-87: the hint shows the jug (or egg tray) during the build, with the recipe's line and the
  // measure's own marks (at level 5, the line alone until a measure is picked); nothing is
  // stacked in it.
  const refreshHintPanel = (): void => {
    if (board?.hint === 'taken' && phase === 'build') openPanel(closeUpFor(board, 'hint'), 0)
  }
  const tray = createTray({
    source: () => {
      if (phase !== 'build' || !board || sideways()) return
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
        ada.interject(r.line) // BK-64
      }
    },
    slot: (i) => {
      if (phase !== 'build' || !board || sideways()) return
      const r = tapSlot(board, i)
      if (r.kind !== 'removed') return
      board = r.board
      showTray('build')
      sounds.play('tipBack')
    },
    measure: (m: MeasureId) => {
      if (phase !== 'build' || !board || m === 'egg' || sideways()) return
      if (board.round.level === 5) {
        const r = pickMeasure(board, m)
        if (r.kind !== 'ignored') {
          board = r.board
          showTray('build')
          if (r.kind === 'tipped-back') sounds.play('tipBack')
          refreshHintPanel()
        }
      }
      ada.interject(readOnTap(MEASURES[m].size, 'cup')) // BK-64
    },
    commit: () => {
      onCommit()
    },
    hint: () => {
      if (phase !== 'build' || !board || sideways()) return
      board = takeHint(board)
      showTray('build')
      refreshHintPanel()
    },
    next: () => {
      if (phase !== 'next' || sideways()) return
      closePanel()
      beginRound()
    },
  })

  // ---- Scene overlays: the card and the slate. ----
  // BK-61, BK-62: a tap reads the card's fraction and brings its drawing back for the round.
  const card = createCard(() => {
    if (!board || sideways()) return
    ada.interject(readOnTap(board.round.amount, board.round.unit)) // BK-64
    if (board.round.amount.d > 1) card.showDrawing(true)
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
    if (sideways()) return
    // BK-72: only the lines the slate shows are read: not smudged ones (BK-71), not ones cut
    // for space (BK-73).
    const views = slateView(slateLines, slateAmount)
    const first = slateLines.length - slate.shown()
    const lines = slateLines.filter((_, i) => i >= first && !views[i]?.smudged).map(readSlateLine)
    if (lines.length > 0) ada.interject(lines) // BK-64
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
    actionsTop,
    sidewaysBox,
    captionCol,
    probe,
  )
  root.replaceChildren(game)

  // ---- Close-up panel (CV-08). ----
  function closeUpFor(b: Board, mode: 'why' | 'hint'): CloseUp {
    return b.round.unit === 'dozen'
      ? eggTrayView(eggsFor(b.round.amount))
      : jugView(b.round.amount, b.picked, mode)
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
  // CV-12 at run time (BK-76): scene content against the corners, and the real caption and
  // control rectangles against the keeper and the result.
  function checkCover(): void {
    if (!layout || stopped) return
    if (layout.turnSideways) {
      game.dataset['keepout'] = 'clear'
      return
    }
    const ui: { name: string; rect: Rect }[] = []
    const add = (name: string, e: HTMLElement): void => {
      const r = shownRect(e)
      if (r) ui.push({ name, rect: r })
    }
    add('caption', caption)
    for (const b of game.querySelectorAll<HTMLElement>('.bk-commit, .bk-next, .bk-hint'))
      add(b.dataset['testid'] ?? 'control', b)
    const covered = coverProblems(layout, ui, [KEEPER_AREA, RESULT_AREA])
    game.dataset['keepout'] = sceneClear && covered.length === 0 ? 'clear' : 'overlap'
  }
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
    layout = l
    scene.setLayout(l, shape.width, shape.height)
    tray.setRows(l.rows, shape.insets.bottom)
    tray.el.style.left = `${String(shape.insets.left)}px`
    tray.el.style.right = `${String(shape.insets.right)}px`
    tray.el.style.height = `${String(l.trayHeight)}px`
    left.style.left = `${String(shape.insets.left)}px`
    left.style.top = `${String(shape.insets.top)}px`
    // BK-76: one-row trays put Into the bowl and Next batch top right under the band, and Use
    // the jug by the caption; two-row trays keep them all at the tray's right end.
    if (l.rows === 1) {
      actionsTop.append(tray.actions)
      captionCol.append(tray.hint)
      place(actionsTop, actionsBox(l))
    }
    actionsTop.hidden = l.rows !== 1
    // BK-76: the caption's place; BK-74: on the turn-sideways screen it stays, under the corner.
    const cap = l.turnSideways
      ? {
          side: 'left' as const,
          rect: {
            x: l.scene.x + GAP_DP,
            y: l.scene.y + KEEP_OUT_TOP_DP,
            w: Math.max(0, l.scene.w - 2 * GAP_DP),
            h: Math.max(0, l.scene.h - KEEP_OUT_TOP_DP - GAP_DP),
          },
        }
      : captionBox(l, KEEPER_AREA.x + KEEPER_AREA.w, RESULT_AREA.y)
    captionCol.style.left = `${String(cap.rect.x)}px`
    captionCol.style.top = `${String(cap.rect.y)}px`
    captionCol.style.width = `${String(cap.rect.w)}px`
    captionCol.style.maxHeight = `${String(cap.rect.h)}px`
    captionCol.classList.toggle('bk-caption-right', cap.side === 'right')
    captionCol.dataset['side'] = cap.side
    card.place(l)
    slate.place(l)
    place(panelBox, panelRect(l))
    game.classList.toggle('bk-is-sideways', l.turnSideways)
    sidewaysBox.hidden = !l.turnSideways
    game.dataset['rows'] = String(l.rows)
    // CV-12, checked at run time against s.
    sceneClear = keepOutProblems(l, SCENE_CONTENT).length === 0
    checkCover()
    rackShown = inView(l, RACK) // BK-45
    // BK-74: the first round waits until the window turns.
    if (phase === 'idle' && !l.turnSideways) beginRound()
  }
  let rackShown = false
  const requestLayout = (): void => {
    if (relayoutFrame === null && !stopped) relayoutFrame = clock.frame(relayout)
  }

  // ---- The round (§4). ----
  function beginRound(): void {
    if (stopped || sideways()) return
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
    whyLine = rs.opening.whyLine
    phase = 'build'
    slateBefore = state.slate
    showSlate(state.slate, board.round.amount) // BK-71: smudge the round's amount
    card.setAmount(board.round.amount, board.round.unit)
    // BK-62: the card's drawing shows on every round of the first visit; after that, on a tap.
    card.showDrawing(rs.opening.cardDrawing !== null)
    showTray('build')
    // BK-64: the opening carries on after a read-aloud tap or a refusal; each teaching flag is
    // stored once its line has been said in full. BK-62: the old card's flag waits for the why
    // step's "{amount} is {amount reduced}." instead.
    const lines: Line[] = [
      ...rs.opening.teaching.map((t) =>
        t.key === 'oldCard'
          ? { text: t.text, resume: true }
          : { text: t.text, resume: true, onSaid: taught(t.key) },
      ),
      { text: rs.opening.job, resume: true },
      ...(rs.opening.hintOffer ? [{ text: rs.opening.hintOffer, resume: true }] : []),
    ]
    ada.sayNow(lines)
    if (visit.roundsStarted === 1) void quietly(() => greeting(beats))
  }

  function onCommit(): void {
    if (phase !== 'build' || !board || !canCommit(board) || sideways()) return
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
    // BK-101: a result line cut short by a read-aloud tap is said again after the tap's line.
    ada.sayNow([{ text: end.result.line, resume: true }])
    showSlate(slateBefore, null) // BK-71: chalked back in at the result
    phase = 'why'
    await why(end, b)
  }

  /** BK-50 to BK-53, BK-86: the jug or egg tray, the slate, the stars. */
  async function why(end: RoundEnd, b: Board): Promise<void> {
    const view = closeUpFor(b, 'why')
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
    // BK-62: the old card's "{amount} is {amount reduced}." once the stack has landed; the
    // lesson is stored as taught only once this line has been said in full, so a why step cut
    // short (Next batch tapped at once) gives the lesson again on the next level-4 round.
    if (whyLine) ada.say([{ text: whyLine, resume: true, onSaid: taught('oldCard') }])
    if (end.chalked) {
      showSlate(state.slate, null)
      slate.chalkIn()
      sounds.play('chalk')
      if (end.slateTeaching)
        ada.say([{ text: end.slateTeaching, resume: true, onSaid: taught('slate') }])
      await motion.wait(motion.reduced ? CROSSFADE_MS : 400)
    }
    for (const star of end.starsEarned) {
      await motion.wait(motion.reduced ? 0 : 250)
      showMeter(star)
      meter.pop(star - 1)
      sounds.play(star === 3 ? 'chime3' : 'chime')
    }
    if (end.starDropped || end.starsEarned.length === 0) showMeter(state.stars)
    phase = 'next'
    showTray('next')
  }

  // ---- Controls. ----
  // BK-79, H-23: Leave and Menu each take one step; a second tap (of either) before the step
  // lands does nothing: no second history step, no second bell.
  let leaving = false
  leave.addEventListener('click', () => {
    if (leaving) return
    leaving = true
    sounds.leaveBell() // BK-79
    host.leave()
  })
  menu.addEventListener('click', (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return // a new tab or window: this page stays
    if (leaving) {
      event.preventDefault()
      return
    }
    leaving = true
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
  // BK-81: brought back to the front on a later calendar day than the visit it was in, the game
  // starts a new visit: the level drop, the climb and fall start over, the day's check.
  const doc = (win as { document?: Document }).document
  const onVisible = (): void => {
    if (stopped || !doc || doc.visibilityState !== 'visible') return
    const today = localDay(deps.now())
    if (today <= visit.day) return
    const vs = startVisit(state, today)
    state = vs.state
    visit = vs.visit
    save()
    meter.set(meterStars) // BK-86: as shown; a star still baking waits for its why step
    // QUESTION: a round still being built (nothing in the bowl) belongs to the earlier visit;
    // built: it is put away and the new visit's first round drawn at once (or when the window
    // turns sideways). A bake or why step under way plays out; Next batch then starts the new
    // visit's first round.
    if (phase === 'build') {
      board = null
      closePanel()
      phase = 'idle'
      beginRound()
    }
  }
  if (doc) listen(doc, 'visibilitychange', onVisible)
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
