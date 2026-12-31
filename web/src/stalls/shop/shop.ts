// The frame round each shop (specs/stalls/w04-octus-shops.md, specs/stalls/w04-port-shops.md): the keeper and what they say, the big buttons,
// the lessons, which round comes next, and saving. It stands on the town games' stage, which has the window, the finger, the
// keys and the reactions.
import { barAt, COST, FULL, roomFor, type Room } from '../../tools/room.ts'
import { footOf, LEAST, submitAt } from '../../tools/place.ts'
import { People } from '../../places/hearthbake/people.js'
import { makeStage, type Edges, type Fit, type Key, type Point } from '../../town-games/stage.ts'
import { localDay } from '../shared/day.ts'
import { plain } from '../bakery/logic/copy.ts'
import { seededRandom, type RandomSource } from '../shared/random.ts'
import type { Box } from '../bakery/view/layout.js'
import { LESSON_MS, lessonPage, type LessonButton } from '../bakery/view/lesson.js'
import { button, INK, widthOf, wrap } from '../bakery/view/writing.js'
import { HAND, wayOf, type Way } from './hand.ts'
import { keysIn, wordsIn } from '../shared/shown.ts'
import { TESSERA } from '../shared/tool-skin.ts'
import type { StallGame, StallHost } from '../types.ts'
import { besideSvg, besideTool, type Card } from './beside.ts'
import { roomOf, rowAt, rowsOf } from './board.ts'
import type { Kind, Label, Layout, Name, Person, Place, Puppet, Rect, Shape, Shop } from './kind.ts'
import css from './shop.css?inline'
import { LOOK, storyPage, told as storyTold, type Story } from './story.ts'
import {
  finish,
  freshShop,
  nextPlay,
  readShop,
  roundOf,
  visit,
  withWork,
  writeShop,
  type Play,
  type Round,
  type ShopState,
} from './state.ts'

export const LABEL = {
  submit: 'Submit',
  next: 'Next',
  again: 'Again',
  learnHow: 'Learn how',
  forReal: 'For real?',
} as const satisfies Readonly<Record<Label, string>>
export const LESSON_LABEL: Readonly<Record<LessonButton, string>> = {
  close: 'Close the lesson',
  turn: 'Next',
  back: 'Back',
  more: 'Learn more',
}

/** What its cross is called on the page about the real world, which is no lesson. */
export const CLOSE = 'Close'

const BAR = 58
/** SH-30: which of the three a window gets, and the drawing's size there. */
export const shapeOf = (w: number, h: number): Shape =>
  w > h * 1.25 ? 'wide' : h > w * 1.25 ? 'tall' : 'square'
const FIT: Readonly<Record<Shape, Fit>> = {
  wide: [1180, 600, 4, 0, 0],
  square: [900, 850, 4, BAR, 0],
  tall: [620, 1040, 4, BAR, 0],
}
/** The keeper's place: how wide a column or how high a band, in the drawing's units. */
const COLUMN = 262
const BAND: Readonly<Record<Shape, number>> = { wide: 0, square: 236, tall: 256 }

interface Now {
  readonly W: number
  readonly H: number
  readonly safe: Edges
}

/** SH-04: for so long a result can't be hurried, so that a second tap on Submit doesn't take it away, in seconds. */
const WHOLE = 0.6

export function openShop<R extends Round>(
  box: HTMLElement,
  host: StallHost,
  kind: Kind<R>,
  {
    random = Math.random,
    day = () => localDay(new Date()),
  }: { random?: RandomSource; day?: () => string } = {},
): StallGame {
  // ── what is kept ──
  const text = host.read()
  const kept = text === null ? null : readShop(text, kind.rounds)
  if (text !== null && kept === null) host.setAside(text)
  let state: ShopState = visit(kept ?? freshShop(), day()).state
  const save = (): void => {
    host.write(writeShop(state))
  }

  // ── the layers ──
  let at: Layout | null = null
  const stage = makeStage(
    box,
    { ...host, begun: () => undefined },
    {
      name: `${kind.name}, ${kind.keeper[1]}’s shop`,
      wide: [1180, 600],
      tall: [620, 1040],
      fit: (w, h, safe) => kind.fit?.(w, h, safe) ?? FIT[shapeOf(w, h)],
      layout() {
        if (ready) layout()
      },
    },
  )
  const { scope, art } = stage
  const { root } = scope
  const sheet = new CSSStyleSheet()
  sheet.replaceSync(css)
  root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet]
  const svg = (id: string): SVGSVGElement => {
    const node = root.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'svg')
    node.id = id
    node.setAttribute('aria-hidden', 'true')
    return node
  }
  const [room, board, ui, panel] = [svg('room'), svg('board'), svg('ui'), svg('lesson')]
  const canvas = root.ownerDocument.createElement('canvas')
  canvas.id = 'people'
  canvas.setAttribute('aria-hidden', 'true')
  // The keeper stands in front of everything in the shop.
  const front = root.ownerDocument.createElement('canvas')
  front.id = 'keeper'
  front.setAttribute('aria-hidden', 'true')
  art.before(room, canvas)
  art.after(board, front, ui)
  // While a lesson is open only its own buttons can be reached (TS-34).
  const turns = root.ownerDocument.createElement('div')
  turns.id = 'turns'
  root.append(panel, turns)
  const keysBox = root.getElementById('keys')
  if (kind.skin)
    for (const box of [keysBox, turns]) {
      box?.style.setProperty('--focus', kind.skin.focus[0])
      box?.style.setProperty('--focus-edge', kind.skin.focus[1])
    }
  const [factsG, goalG, lineG, buttonsG, ghostG] = [1, 2, 3, 4, 5].map(() => stage.group(ui)) as [
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
  ]
  goalG.id = 'goal'
  lineG.id = 'line'
  ghostG.id = 'ghost'

  // ── the tools over it (TS-59) ──
  const { tools } = host
  tools?.on(() => {
    if (!at || phase !== 'play') return
    game.makeWay?.()
    placeTools()
    stage.wake()
  })
  function placeTools(): void {
    if (!tools || !at) return
    const { dp } = at.view
    const high = place ? place.buttons.submit.h / dp : 54
    const own = game.room?.() ?? place?.room
    if (!own) {
      // Only when it opens: what the scene shows is what it keeps off.
      if (tools.open) free = findRoom()
      else if (way) setWay(false)
      tools.at({ high, room: free ?? pixels(at.play), ...(kind.skin ? {} : { skin: TESSERA }) })
      return
    }
    const room = pixels(own)
    const facts = tools.open ? game.facts?.() : null
    const all = facts?.all.map((q) => ({ ...q, at: pixels(q.at) })) ?? []
    const beside = besideTool(room, all, facts?.title ?? '')
    said = beside.card
    factsG.innerHTML = said ? besideSvg(said, all, facts?.title ?? '', kind.skin) : ''
    tools.at({ high, room: beside.room })
  }
  /** TS-59: where an open tool hides the least of what is read and worked with, for a shop that has no place kept for it. */
  let free: Rect | null = null
  /** Where it would hide a number or much of what the player works with, the shop's things make way for it, if that helps. */
  let way = false
  function findRoom(): Rect {
    if (way) setWay(false)
    const found = freeRoom()
    // In the lowest windows nothing could be read in what is left beside it.
    const low = at?.shape === 'wide' && now.W - now.safe.left - now.safe.right < 570
    if (found.cost < COST.hold / 2 || low) return found
    setWay(true)
    const other = freeRoom()
    if (other.cost < found.cost - COST.hold / 4) return other
    setWay(false)
    return found
  }
  function setWay(yes: boolean): void {
    way = yes
    setOut()
    // What a shop draws only as its next frame comes is drawn now, for `freeRoom` to see.
    if (yes) game.frame?.(0, 0)
  }
  /** What is left of the shop's own room at the right of the panel, or over it where the window is upright. */
  function besidePanel({ play: r, shape, view: v, ...rest }: Layout): Layout {
    const { dp, safe } = v
    if (shape === 'wide') {
      const x = Math.max(r.x, v.left + (safe.left + (now.W > 720 ? FULL : LEAST.w) + 12) * dp)
      return { ...rest, shape, view: v, play: { ...r, x, w: r.x + r.w - x } }
    }
    const { W, H } = now
    const low = v.bottom - (safe.bottom + footOf(W, H, safe) + 54 + LEAST.h + 16) * dp
    return { ...rest, shape, view: v, play: { ...r, h: Math.min(r.h, low - r.y) } }
  }
  function freeRoom(): Room {
    const { W, H, safe } = now
    const corner = box.getBoundingClientRect()
    const big = bigNodes()
    const long = /\d/.test(line) || line.split(' ').length > 8
    const lineCosts = long ? COST.words : COST.line * (at?.shape === 'wide' ? 1 : 0.3)
    return roomFor(W, H, safe, [
      ...barAt(W, safe),
      ...wordsIn(art, { x: corner.left, y: corner.top }),
      ...(game.reads?.() ?? []).map((r) => ({ at: pixels(r), cost: COST.read, whole: true })),
      // Upright it is where the panel goes best, and the player has read it. One that is long or has a number is looked back at.
      ...wordsIn(lineG, { x: corner.left, y: corner.top }, lineCosts),
      ...keysIn(keysBox, (b) => big.includes(b)),
      // The notepad's own button puts it away.
      {
        at: { x: W - safe.right - 66, y: H - safe.bottom - 78, w: 66, h: 78 },
        cost: COST.never,
        whole: true,
      },
    ])
  }
  /** The card beside an open tool that says what that hides. */
  let said: Card | null = null
  const onCard = (p: { readonly x: number; readonly y: number }): boolean => {
    const b = said?.box
    const [x, y] = [px(p.x), py(p.y)]
    return !!b && x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h
  }

  // ── the round ──
  let play: Play = state.unfinished ?? nextPlay(state, kind.rounds, random)
  let again: Play | null = null
  /** What Again is called, after a round that says so itself. */
  let againName: string | null = null
  let phase: 'play' | 'show' | 'done' = 'play'
  let ready = false
  let moved = false // the player has done something this round
  let everMoved = state.met.length > 0
  let laterDay = false

  const layoutNow = (): Layout => {
    if (!at) throw new Error('no window yet')
    return at
  }
  const shop: Shop = {
    stage,
    calm: host.calm,
    at: layoutNow,
    looks: () => seededRandom(play.seed),
    live: () => phase === 'play',
    tool: { open: () => !!tools?.open, close: () => tools?.close() },
    changed() {
      if (phase !== 'play') return
      begun()
      state = withWork(state, play, game.work(), true)
      save()
      drawButtons()
      // A job that stays may have come to need something else first.
      if (line !== opening()) {
        line = opening()
        drawLine()
      } else if (place?.board) drawLine()
      handOn()
      stage.wake()
    },
    begun,
    play: (effect, step) => {
      host.play(effect, step)
    },
    people(folk) {
      others = folk
      dirty = true
      stage.wake()
    },
    say: stage.say,
    submit,
  }
  const game = kind.make(shop)
  const opening = (): string => game.opening?.() ?? kind.opening
  /** SH-01: the hand has done its work. */
  function begun(): void {
    if (moved || phase !== 'play') return
    moved = everMoved = true
  }

  function begin(next: Play, work: unknown, left = false): void {
    const round = roundOf(kind.rounds, next)
    if (!round) throw new Error(`no round ${next.id}`)
    const going = left && (kind.reads?.(round, work) ?? true)
    play = next
    again = null
    phase = 'play'
    moved = going
    everMoved ||= going
    mood = 'calm'
    others = []
    dirty = true
    game.begin(round, work)
    state = withWork(state, play, game.work(), going)
    save()
    if (at) game.layout()
    tools?.show(true)
    placeTools()
    tell(opening())
    drawButtons()
    ghostT = -1.4
    stage.wake()
  }
  // A big button that had the keyboard's attention hands it on when it goes: to Next, or to the first thing in a new round.
  let onKeys = false
  const has = (name: Name): boolean => root.activeElement === keys[name].node
  /** The frame's own buttons, which aren't the shop's. */
  function bigNodes(): HTMLButtonElement[] {
    return [...Object.values(keys), ...(realKey ? [realKey] : [])].map((k) => k.node)
  }
  function focusFirst(): void {
    const big = bigNodes()
    const first = [...(keysBox?.querySelectorAll('button') ?? [])].find(
      (b) => !b.hidden && !b.disabled && !big.includes(b),
    )
    ;(first ?? keys.learnHow.node).focus()
  }
  /** A key that has just gone dead hands the keyboard on to the next one that hasn't. */
  function handOn(): void {
    const big = bigNodes()
    const own = [...(keysBox?.querySelectorAll('button') ?? [])].filter((b) => !big.includes(b))
    const from = own.findIndex((b) => b === root.activeElement)
    if (from < 0 || !own[from]?.disabled) return
    const next = [
      ...own.slice(from),
      ...own.slice(0, from).reverse(),
      keys.submit.node,
      keys.learnHow.node,
    ].find((b) => !b.hidden && !b.disabled)
    handed = true
    next?.focus()
  }
  /** Until the key that was held is let go, it presses nothing on the button it was handed on to. */
  let handed = false
  scope.addEventListener(
    'keydown',
    (e: KeyboardEvent) => {
      if (!e.repeat) handed = false
      else if (handed) e.preventDefault()
    },
    { capture: true },
  )
  function submit(): void {
    if (phase !== 'play' || !game.ready()) return
    onKeys = has('submit')
    game.rest?.()
    host.play('press')
    // The result needs the place of what is open, and of the buttons (HS-20).
    tools?.show(false)
    phase = 'show'
    const { right, line, steps, told, again: called } = game.submit()
    againName = called ?? null
    const end = finish(state, play, right, kind.firstTry)
    state = end.state
    again = end.again
    save()
    tell('')
    drawButtons()
    stage.react(
      steps,
      () => {
        phase = 'done'
        mood = right ? 'glad' : 'sigh'
        dirty = true
        tell(line, told)
        drawButtons()
        if (onKeys) keys.next.node.focus()
      },
      WHOLE,
    )
    if (told) stage.say(told)
  }
  function next(): void {
    onKeys = has('next') || has('again')
    host.play('lift')
    if (laterDay) {
      laterDay = false
      state = visit(state, day()).state
    }
    begin(nextPlay(state, kind.rounds, random), null)
    if (onKeys) focusFirst()
  }

  // ── what the keeper says ──
  let line = ''
  function tell(words: string, before = ''): void {
    line = words
    drawLine()
    const job = words === opening() ? (game.told?.() ?? '') : ''
    const stop = job && !/[.?]$/.test(words) ? '.' : ''
    if (words) stage.say([before, words + stop, job].filter(Boolean).join(' '))
  }
  function drawLine(): void {
    lineG.style.opacity = line ? '1' : '0'
    if (place?.board) {
      drawBoard(place, place.board)
      return
    }
    if (!line || !at) {
      lineG.innerHTML = ''
      return
    }
    const { shape } = at
    if (place) {
      sayAt(place)
      return
    }
    const b = overSubmit(bubble())
    let size = shape === 'wide' ? 18 : 20
    let rows = wrap(line, b.w - 26, size)
    const tooBig = (): boolean => rows.length > b.rows || rows.length * size * 1.22 + 20 > b.h
    while (tooBig() && size > 13) rows = wrap(line, b.w - 26, --size)
    const w = Math.min(b.w, Math.max(...rows.map((r) => widthOf(r, size, 700))) + 34)
    const h = rows.length * size * 1.22 + 20
    const x = shape === 'wide' ? b.x + (b.w - w) / 2 : b.x
    const y = shape === 'wide' ? b.y : b.y + (b.h - h) / (b.h > h ? 2 : 1)
    const tail =
      shape === 'wide'
        ? `M${f(x + w / 2 - 12)} ${f(y + h - 2)}l8 17l12 -17`
        : `M${f(x + 2)} ${f(y + h / 2 - 9)}l-17 13l17 7`
    lineG.innerHTML =
      `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="16" fill="#fffdf4" stroke="${INK}" stroke-width="3"/>` +
      `<path d="${tail}" fill="#fffdf4" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
      rows
        .map(
          (r, i) =>
            `<text x="${f(x + w / 2)}" y="${f(y + 10 + size * (0.98 + i * 1.22))}" text-anchor="middle" font-size="${String(size)}" fill="${INK}">${r}</text>`,
        )
        .join('')
  }
  const f = (v: number): string => v.toFixed(1)
  /** Where Submit is, or would be. */
  const submitBox = (): Box =>
    place ? pixels(place.buttons.submit) : submitAt(now.W, now.H, now.safe, 54, 164)
  /** SH-30: how low the keeper's words may go in a place of theirs: to its foot, or to Submit where that is over it. */
  function lowest(b: Box): number {
    const send = submitBox()
    const beside = b.x + b.w <= send.x || b.y + b.h / 3 >= send.y
    return beside ? Infinity : send.y - 1
  }
  const overSubmit = <T extends Box>(b: T): T => ({ ...b, h: Math.min(b.h, lowest(b) - b.y) })
  /** The same, for a shop that says where its keeper's words go. */
  function sayAt({ say }: Place): void {
    const b = overSubmit(pixels(say))
    const { dp } = layoutNow().view
    const { ink, paper } = { ink: INK, paper: '#fffdf4', ...kind.skin }
    let size = say.size / dp
    let rows = wrap(line, b.w - 28, size)
    const tooBig = (): boolean =>
      rows.length > say.rows ||
      rows.length * size * 1.22 + 18 > b.h ||
      rows.some((r) => widthOf(r, size, 700) > b.w - 20)
    while (tooBig() && size > say.least / dp) {
      size = Math.max(say.least / dp, size - 0.5)
      rows = wrap(line, b.w - 28, size)
    }
    // As narrow as it goes in as many rows, so that no row is a word by itself.
    for (let less = b.w - 36; less > 60; less -= 8) {
      const tighter = wrap(line, less, size)
      if (tighter.length > rows.length) break
      rows = tighter
    }
    const w = Math.min(b.w, Math.max(...rows.map((r) => widthOf(r, size, 700))) + 30)
    const h = rows.length * size * 1.22 + 18
    const [tx, ty] = [px(say.to.x), py(say.to.y)]
    const within = (v: number, a: number, z: number): number => Math.max(a, Math.min(z, v))
    const x =
      say.tail === 'left'
        ? b.x
        : say.tail === 'right'
          ? b.x + b.w - w
          : within(tx - w / 2, b.x, b.x + b.w - w)
    const y =
      say.tail === 'down'
        ? b.y + b.h - h
        : Math.min(lowest(b) - h, within(ty - h / 2, b.y, b.y + b.h - h))
    // From the side of the bubble to a point on the way to the keeper.
    const [ex, ey] = [within(tx, x + 26, x + w - 26), within(ty, y + 20, y + h - 20)]
    const tail =
      say.tail === 'down'
        ? `M${f(ex - 10)} ${f(y + h - 1.6)}l${f(within(tx - ex, -14, 14) + 8)} 15l${f(12 - within(tx - ex, -14, 14))} -15`
        : say.tail === 'right'
          ? `M${f(x + w - 1.6)} ${f(ey - 9)}l15 ${f(within(ty - ey, -14, 14) + 9)}l-15 ${f(9 - within(ty - ey, -14, 14))}`
          : `M${f(x + 1.6)} ${f(ey - 9)}l-15 ${f(within(ty - ey, -14, 14) + 9)}l15 ${f(9 - within(ty - ey, -14, 14))}`
    lineG.innerHTML =
      `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="14" fill="${paper}" stroke="${ink}" stroke-width="2.6"/>` +
      `<path d="${tail}" fill="${paper}" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>` +
      rows
        .map(
          (r, i) =>
            `<text x="${f(x + w / 2)}" y="${f(y + 9 + size * (0.98 + i * 1.22))}" text-anchor="middle" font-size="${f(size)}" fill="${ink}">${r}</text>`,
        )
        .join('')
  }

  /** The goal and what the keeper says, on a card of their own. */
  function drawBoard({ say }: Place, card: NonNullable<Place['board']>): void {
    const { ink, paper } = { ink: INK, paper: '#fffdf4', ...kind.skin }
    const { dp } = layoutNow().view
    const [c, b] = [pixels(card), pixels(say)]
    const [fx, fy, fr] = [px(card.face.x), py(card.face.y), card.face.r / dp]
    const ring = `cx="${f(fx)}" cy="${f(fy)}" r="${f(fr)}"`
    board.innerHTML =
      `<rect x="${f(c.x + 2)}" y="${f(c.y + 5)}" width="${f(c.w)}" height="${f(c.h)}" rx="14" fill="${ink}" fill-opacity=".2"/>` +
      `<rect x="${f(c.x)}" y="${f(c.y)}" width="${f(c.w)}" height="${f(c.h)}" rx="14" fill="${paper}" stroke="${ink}" stroke-width="2.4"/>` +
      `<circle ${ring} fill="#cfe0dc"/>`
    const settled = line !== '' && line !== opening()
    const goal = settled ? [] : (game.goal?.() ?? [])
    const words = line || opening()
    // The result is a size bigger than what was asked.
    const big = say.size / dp
    const [least, step] = [say.least / dp, 0.5 / dp]
    let size = big
    const soft = (s: number): number => (settled ? s : Math.max(least, s * 0.86))
    // In the lowest window there is, the goal alone.
    let both = true
    const set = (s: number) => ({
      top: rowsOf(goal, b.w, s),
      under: both || !goal.length ? rowsOf([words], b.w, soft(s)) : [],
    })
    const high = (s: number): number => {
      const { top, under } = set(s)
      const rows = top.map((row) => roomOf(row, s))
      return rows.reduce((sum, r) => sum + r.up + r.down, 0) + under.length * soft(s) * 1.24
    }
    while (high(size) > b.h && size > least) size = Math.max(least, size - step)
    if (high(size) > b.h + 3) both = false
    const { top, under } = set(size)
    let y = b.y + (b.h - high(size)) / 2
    let out = `<circle ${ring} fill="none" stroke="${ink}" stroke-width="2.4"/>`
    for (const row of top) {
      const { up, down } = roomOf(row, size)
      out += rowAt(row, b.x, y + up, size, { ink, edge: ink })
      y += up + down
    }
    goalG.innerHTML = out
    const s = soft(size)
    lineG.innerHTML =
      `<rect x="${f(b.x)}" y="${f(b.y)}" width="${f(b.w)}" height="${f(b.h)}" fill="none"/>` +
      (line
        ? under
            .map((row, i) =>
              rowAt(row, b.x, y + s * (0.62 + i * 1.24), s, {
                ink: settled ? ink : (kind.skin?.story?.soft ?? ink),
                edge: ink,
              }),
            )
            .join('')
        : '')
  }

  // ── the window ──
  let now: Now = { W: 1, H: 1, safe: { top: 0, right: 0, bottom: 0, left: 0 } }
  const px = (x: number): number => (x - layoutNow().view.left) / layoutNow().view.dp
  const py = (y: number): number => (y - layoutNow().view.top) / layoutNow().view.dp
  const pixels = (r: Rect): Box => {
    const { dp } = layoutNow().view
    return { x: px(r.x), y: py(r.y), w: r.w / dp, h: r.h / dp }
  }
  /** The keeper's bubble, in the window's pixels. */
  function bubble(): Box & { rows: number } {
    const { shape, view } = layoutNow()
    const { safe, W, H } = now
    if (shape === 'wide') {
      const w = COLUMN / view.dp - 8
      return { x: safe.left + 8, y: safe.top + BAR + 4, w, h: 110, rows: 4 }
    }
    const x = px(keeper.x + 26 * keeper.k) + 14
    const top = py(view.bottom) - BAND[shape] / view.dp
    const h = H - safe.bottom - 16 - 54 - 10 - top
    return { x, y: top + 6, w: Math.min(W - safe.right - 12 - x, 330), h, rows: 3 }
  }
  let keeper: Person = { who: kind.keeper[0], x: 0, y: 0, k: 1 }
  /** Where the shop puts the frame's things, if it does. */
  let place: Place | null = null
  function layout(): void {
    way = false
    setOut()
    placeTools()
  }
  function setOut(): void {
    const view = stage.view()
    const [W, H] = [(view.right - view.left) / view.dp, (view.bottom - view.top) / view.dp]
    const { safe, dp } = view
    now = { W, H, safe }
    const shape = shapeOf(W, H)
    const [l, r, t, b] = [
      view.left + safe.left * dp,
      view.right - safe.right * dp,
      view.top + (safe.top + BAR) * dp,
      view.bottom - safe.bottom * dp,
    ]
    const corner = (w: number, h: number) => ({ x: r - w, y: b - h, w, h })
    place = kind.place?.(view, shape) ?? null
    // It has what it needs along the top, so only it knows where there is room for one more.
    if (realKey && place && !place.forReal)
      throw new Error('a shop with a story and a place of its own needs Place.forReal')
    if (place) {
      at = { shape, view, play: place.play, corner: place.corner }
      const { x, y, k, phi = 0 } = place.keeper
      keeper = { ...keeper, x, y, k, phi }
    } else if (shape === 'wide') {
      const x = l + COLUMN
      at = {
        shape,
        view,
        play: { x, y: t, w: r - 12 - x, h: b - 10 - t },
        corner: corner(178 * dp, 78 * dp),
      }
      keeper = { ...keeper, x: l + 122, y: b - 8, k: 3.05, phi: 0.5 }
    } else {
      const band = BAND[shape]
      const [x, w] = [l + 12, r - l - 24]
      at = {
        shape,
        view,
        play: { x, y: t + 4, w, h: view.bottom - band - t - 4 },
        corner: corner(178 * dp, 78 * dp),
      }
      const k = shape === 'tall' ? 2.55 : 2.9
      keeper = {
        ...keeper,
        x: l + (shape === 'tall' ? 84 : 112),
        y: view.bottom + 38 * k,
        k,
        phi: 0.5,
      }
    }
    if (kind.stand && !place) keeper = { ...keeper, ...kind.stand(at) }
    if (way) at = besidePanel(at)
    const { left, top, right, bottom } = view
    room.setAttribute('viewBox', [left, top, right - left, bottom - top].map(f).join(' '))
    room.innerHTML = kind.room(at)
    for (const s of [board, ui, panel]) s.setAttribute('viewBox', `0 0 ${f(W)} ${f(H)}`)
    const d = Math.min(3, globalThis.devicePixelRatio || 1)
    canvas.width = Math.round(W * d)
    canvas.height = Math.round(H * d)
    placeKeeper(d)
    dirty = true
    topBar()
    game.layout()
    drawLine()
    drawButtons()
    drawLesson()
  }
  function topBar(): void {
    host.topBar({
      menuRight: 4,
      menuBottom: now.H - now.safe.bottom - 8,
      hidden: covered(),
    })
  }

  // ── the people ──
  const puppet: Puppet = kind.puppet ?? People
  let others: readonly Person[] = []
  let mood: 'calm' | 'glad' | 'sigh' = 'calm'
  let blink = false
  let dirty = true
  const pens = [canvas.getContext('2d'), front.getContext('2d')] as const
  /** The keeper's own drawing is only as big as they are: this much each way from their feet, in their units. */
  const AROUND = { left: 52, right: 60, up: 128, down: 8 }
  function drawPeople(t: number): void {
    dirty = false
    const [back, near] = pens
    if (!back || !near || !at) return
    const { view } = at
    const s = canvas.width / (view.right - view.left)
    back.setTransform(1, 0, 0, 1, 0, 0)
    back.clearRect(0, 0, canvas.width, canvas.height)
    const draw = (pen: CanvasRenderingContext2D, p: Person, x: number, y: number): void => {
      const look = (kind.cast ?? puppet.CAST)[p.who]
      if (!look) return
      pen.setTransform(s * p.k, 0, 0, s * p.k, x, y)
      puppet.draw(pen, look, { t: host.calm ? 0 : t, fine: 0.75, ...p })
    }
    for (const p of others) draw(back, p, (p.x - view.left) * s, (p.y - view.top) * s)
    near.setTransform(1, 0, 0, 1, 0, 0)
    near.clearRect(0, 0, front.width, front.height)
    const wave = mood === 'glad' && phase === 'done'
    const u = s * keeper.k
    draw(near, { ...keeper, mood, blink, wave }, AROUND.left * u, AROUND.up * u)
  }
  function placeKeeper(d: number): void {
    const k = keeper.k / layoutNow().view.dp
    const cut = place?.keeper.cut
    const w = (AROUND.left + AROUND.right) * k
    const h = Math.max(
      1,
      Math.min(
        (AROUND.up + AROUND.down) * k,
        cut === undefined ? Infinity : py(cut) - py(keeper.y) + AROUND.up * k,
      ),
    )
    front.width = Math.round(w * d)
    front.height = Math.round(h * d)
    front.style.width = `${f(w)}px`
    front.style.height = `${f(h)}px`
    front.style.left = `${f(px(keeper.x) - AROUND.left * k)}px`
    front.style.top = `${f(py(keeper.y) - AROUND.up * k)}px`
    // In the ring on the board there is only their face.
    const face = place?.board?.face
    front.style.clipPath = face
      ? `circle(${f(face.r / layoutNow().view.dp)}px at ${f(px(face.x) - px(keeper.x) + AROUND.left * k)}px ${f(py(face.y) - py(keeper.y) + AROUND.up * k)}px)`
      : ''
  }
  function blinks(): void {
    if (host.calm) return
    scope.setTimeout(
      () => {
        blink = dirty = true
        stage.wake()
        scope.setTimeout(() => {
          blink = false
          dirty = true
          stage.wake()
        }, 130)
        blinks()
      },
      2400 + Math.random() * 3200,
    )
  }

  // ── the buttons ──
  const real = (name: string, press: () => void): Key => {
    const key = stage.key(name, press)
    key.node.className = 'real'
    return key
  }
  const keys: Readonly<Record<Name, Key>> = {
    learnHow: real(LABEL.learnHow, () => {
      openLesson(0, 0)
    }),
    again: real(LABEL.again, () => {
      // BK-141: on a later day both buttons start its first round.
      if (laterDay) next()
      else if (again) {
        onKeys = has('again')
        host.play('lift')
        begin(again, game.again?.() ?? null)
        if (onKeys) focusFirst()
      }
    }),
    next: real(LABEL.next, next),
    submit: real(LABEL.submit, submit),
  }
  const realKey = kind.story ? real(LABEL.forReal, () => openStory()) : null
  /** Smaller where a name would touch the sides of its button. */
  const lettersOn = (b: Box, name: string, { size = 21 }: { size?: number }): number =>
    Math.min(size, (size * (b.w - 8)) / widthOf(name, size, 700))
  function drawButtons(): void {
    if (!at) return
    const { W, H, safe } = now
    const { view } = at
    const right = W - safe.right - 14
    const y = H - safe.bottom - 14 - 54
    const own = place?.buttons
    const big = { x: right - 150, y, w: 150, h: 54 }
    // The notepad has the corner, and Submit is at its left; beside a result it isn't there (TS-59).
    const send = submitAt(W, H, safe, 54, 164)
    const small = { x: right - 150 - 12 - 118, y, w: 118, h: 54 }
    // Both ways out of the round share the top bar between the game's own two buttons.
    const room = W - safe.left - safe.right - 2 * 62
    const realW = realKey ? Math.max(80, Math.min(112, room * 0.4)) : 0
    const learnW = realKey ? Math.min(156, room - realW - 8) : 156
    const learnX = realKey ? safe.left + 62 + (room - learnW - realW - 8) / 2 : W / 2 - learnW / 2
    const learn = { x: learnX, y: safe.top + 5, w: learnW, h: 48 }
    const beside = { x: learnX + learnW + 8, y: safe.top + 7, w: realW, h: 42 }
    const to = (name: Name, usual: Box): Box => (own ? pixels(own[name]) : usual)
    const done = phase === 'done'
    const live = phase === 'play' && game.ready()
    // On a later day it starts the level's first round, as Next does.
    const label = (name: Name): string =>
      name === 'again' && againName && !laterDay ? againName : LABEL[name]
    keys.again.name(label('again'))
    const show: readonly (readonly [
      Name,
      Box,
      boolean,
      boolean,
      { fill?: string; edge?: string; size?: number },
    ])[] = [
      [
        'learnHow',
        to('learnHow', learn),
        phase !== 'show',
        true,
        { fill: '#e4572e', edge: '#a83a18', size: 21 },
      ],
      ['again', to('again', small), done, true, { fill: '#4f86c6', edge: '#305a8c', size: 20 }],
      ['next', to('next', big), done, true, {}],
      ['submit', to('submit', send), !done && !(phase === 'show' && place?.clears), live, {}],
    ]
    buttonsG.innerHTML = show
      .filter(([, , shown]) => shown)
      .map(([name, b, , on, look]) =>
        kind.skin
          ? kind.skin.button(b, name, label(name), on)
          : button(b, label(name), { on, ...look, size: lettersOn(b, label(name), look) }),
      )
      .join('')
    for (const [name, b, shown, on] of show) {
      const { node } = keys[name]
      // Submit is only drawn while its round plays out: a tap there hurries it like any other (SH-04).
      node.hidden = !shown || (name === 'submit' && phase === 'show')
      keys[name].on(on)
      keys[name].at(
        view.left + b.x * view.dp,
        view.top + b.y * view.dp,
        b.w * view.dp,
        b.h * view.dp,
      )
    }
    if (realKey) {
      const shown = phase !== 'show'
      realKey.node.hidden = !shown
      if (shown) {
        const b = place?.forReal ? pixels(place.forReal) : beside
        buttonsG.innerHTML += kind.skin
          ? kind.skin.button(b, 'forReal', LABEL.forReal, true)
          : button(b, LABEL.forReal, {
              on: true,
              fill: '#4f86c6',
              edge: '#305a8c',
              size: lettersOn(b, LABEL.forReal, { size: 17 }),
            })
        // It is drawn as high as its place lets it be, and is as high as a finger.
        const more = Math.max(0, 48 - b.h) / 2
        realKey.at(
          view.left + b.x * view.dp,
          view.top + (b.y - more) * view.dp,
          b.w * view.dp,
          (b.h + 2 * more) * view.dp,
        )
      }
    }
  }

  // ── the first move (SH-01) ──
  let ghostT = 0
  let ghostOn = false
  /** SH-01a: which side it comes from, found again as it starts over and as anything moves. */
  let handAt: { key: string; way: Way } | null = null
  function handWay(a: Point, b: Point): Way {
    const [from, to] = [
      { x: px(a.x), y: py(a.y) },
      { x: px(b.x), y: py(b.y) },
    ]
    const { W, H } = now
    const key = [from.x, from.y, to.x, to.y, W, H].map(f).join(' ')
    if (handAt?.key !== key) {
      const { left, top } = box.getBoundingClientRect()
      const words = [art, lineG].flatMap((g) => wordsIn(g, { x: left, y: top }).map((w) => w.at))
      handAt = { key, way: wayOf(from, to, words, { x: 0, y: 0, w: W, h: H }) }
    }
    return handAt.way
  }
  function ghost(dt: number): boolean {
    const path =
      !everMoved && phase === 'play' && !covered() && !tools?.open ? (game.hint?.() ?? null) : null
    if (!path) {
      if (ghostOn) ghostG.innerHTML = ''
      ghostOn = false
      handAt = null
      return false
    }
    ghostOn = true
    if (ghostT + dt >= 2.8 || ghostT < -0.5) handAt = null
    ghostT = (ghostT + dt) % 2.8
    const t = host.calm ? 0 : ghostT
    const k = Math.min(1, Math.max(0, t / 1.5))
    const e = k * k * (3 - 2 * k)
    const { from, to, turn } = handWay(...path)
    const [x, y] = [from.x + (to.x - from.x) * e, from.y + (to.y - from.y) * e]
    const seen = host.calm ? 1 : Math.min(1, Math.max(0, (t + 0.5) * 3), Math.max(0, (2.3 - t) * 3))
    // With reduce motion on it is a still arrow, from the thing to where it goes (SH-34, as BK-111).
    const [ax, ay, bx, by] = [from.x, from.y, to.x, to.y]
    const way = Math.atan2(by - ay, bx - ax)
    const tip = (d: number): string =>
      `${f(bx + Math.cos(way + d) * 16)} ${f(by + Math.sin(way + d) * 16)}`
    const arrow =
      host.calm && Math.hypot(bx - ax, by - ay) > 1
        ? `<path d="M${f(ax)} ${f(ay)}L${f(bx)} ${f(by)}M${tip(2.6)}L${f(bx)} ${f(by)}L${tip(-2.6)}" fill="none" stroke="#2b2230" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="none"/>`
        : ''
    ghostG.innerHTML = `${arrow}<g transform="translate(${f(x)} ${f(y)}) rotate(${String(turn)})" opacity="${f(seen)}">${HAND}</g>`
    return !host.calm
  }

  // ── the lessons (SH-20): optional, over everything, and the round waits underneath ──
  let lesson: { book: number; page: number; t: number } | null = null
  /** TS-57: the page about the real world, which is over everything in the same way. */
  let story = false
  let page1: Box | null = null
  const covered = (): boolean => lesson !== null || story
  let boxes: Partial<Record<LessonButton, Box>> = {}
  let from: HTMLElement | null = null
  const lessonKeys = (['close', 'back', 'more', 'turn'] as const).map((name) => ({
    name,
    key: stage.key(LESSON_LABEL[name], () => {
      turn(name)
    }),
  }))
  for (const { key } of lessonKeys) {
    key.node.hidden = true
    turns.append(key.node)
  }
  function openLesson(book: number, page: number): void {
    if (!lesson) {
      host.play('lift')
      game.finger.cancel?.()
      from = root.activeElement as HTMLElement | null
    }
    lesson = { book, page, t: 0 }
    topBar()
    drawLesson()
    drawButtons()
    const now = kind.learn.lessons[book]?.[page]
    if (now) stage.say(plain(now))
    keysBox?.toggleAttribute('inert', true)
    lessonKeys.find(({ name }) => name === 'turn')?.key.node.focus()
    stage.wake()
  }
  /** The page, with what this round makes of it. */
  const storyNow = (): Story | null =>
    kind.story ? { ...kind.story, foot: game.foot?.() ?? kind.story.foot } : null
  function openStory(): void {
    const page = storyNow()
    if (!page || covered()) return
    host.play('lift')
    game.finger.cancel?.()
    from = root.activeElement as HTMLElement | null
    story = true
    topBar()
    drawLesson()
    drawButtons()
    stage.say(storyTold(page))
    keysBox?.toggleAttribute('inert', true)
    lessonKeys.find(({ name }) => name === 'close')?.key.node.focus()
    stage.wake()
  }
  function closeLesson(quiet = false): void {
    if (!quiet) host.play('back')
    lesson = null
    story = false
    keysBox?.toggleAttribute('inert', false)
    drawLesson()
    drawButtons()
    topBar()
    stage.say('')
    from?.focus()
    ghostT = -0.8
    stage.wake()
  }
  function turn(name: LessonButton): void {
    if (story) closeLesson()
    if (!lesson) return
    const { book, page } = lesson
    const pages = kind.learn.lessons[book]?.length ?? 0
    if (name === 'close' || (name === 'turn' && page === pages - 1)) {
      closeLesson()
      return
    }
    host.play('lift')
    if (name === 'more') openLesson(1, 0)
    else if (name === 'turn') openLesson(book, page + 1)
    else if (page > 0) openLesson(book, page - 1)
    else if (book > 0) openLesson(0, (kind.learn.lessons[0]?.length ?? 1) - 1)
  }
  function drawLesson(): void {
    const now1 = story ? storyNow() : null
    for (const { name, key } of lessonKeys)
      if (name === 'close') key.node.setAttribute('aria-label', now1 ? CLOSE : LESSON_LABEL.close)
    if (now1 && at) {
      const { svg: page, close, card } = storyPage(now1, now, kind.skin?.story ?? LOOK)
      panel.innerHTML = page
      page1 = card
      boxes = { close }
      placeTurns(at)
      return
    }
    if (!lesson || !at) {
      if (panel.firstChild) panel.replaceChildren()
      boxes = {}
      for (const { key } of lessonKeys) key.node.hidden = true
      return
    }
    const page = lessonPage(lesson, lesson.t * 1000, now, host.calm, kind.learn)
    panel.innerHTML = page.svg
    boxes = page.buttons
    placeTurns(at)
  }
  function placeTurns({ view }: Layout): void {
    for (const { name, key } of lessonKeys) {
      const b = boxes[name]
      key.node.hidden = !b
      if (b)
        key.at(view.left + b.x * view.dp, view.top + b.y * view.dp, b.w * view.dp, b.h * view.dp)
    }
  }
  let swipe: { id: number; x: number; y: number } | null = null
  panel.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return
    e.preventDefault()
    swipe = { id: e.pointerId, x: e.clientX, y: e.clientY }
    panel.setPointerCapture?.(e.pointerId)
  })
  panel.addEventListener('pointerup', (e) => {
    if (!covered() || swipe?.id !== e.pointerId) return
    const [dx, dy] = [e.clientX - swipe.x, e.clientY - swipe.y]
    swipe = null
    if (!lesson) {
      // Its cross closes it, and so does anywhere beside the page.
      const r = panel.getBoundingClientRect()
      const [x, y] = [e.clientX - r.left, e.clientY - r.top]
      const on = (b: Box | null | undefined): boolean =>
        !!b && x > b.x - 4 && x < b.x + b.w + 4 && y > b.y - 4 && y < b.y + b.h + 4
      if (Math.hypot(dx, dy) <= 14 && (on(boxes.close) || !on(page1))) closeLesson()
      return
    }
    const { book, page } = lesson
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx > 0 && (page > 0 || book > 0)) turn('back')
      if (dx < 0 && page < (kind.learn.lessons[book]?.length ?? 0) - 1) turn('turn')
      return
    }
    if (Math.hypot(dx, dy) > 14) return
    const r = panel.getBoundingClientRect()
    const [x, y] = [e.clientX - r.left, e.clientY - r.top]
    for (const [name, b] of Object.entries(boxes) as [LessonButton, Box][])
      if (x > b.x - 4 && x < b.x + b.w + 4 && y > b.y - 4 && y < b.y + b.h + 4) {
        turn(name)
        return
      }
  })
  panel.addEventListener('pointercancel', () => {
    swipe = null
  })
  scope.addEventListener('keydown', (e: KeyboardEvent) => {
    if (!lesson) return
    if (e.key === 'ArrowLeft') turn('back')
    else if (e.key === 'ArrowRight' && boxes.turn && !lastPage()) turn('turn')
  })
  const lastPage = (): boolean =>
    !!lesson && lesson.page === (kind.learn.lessons[lesson.book]?.length ?? 0) - 1

  // ── together ──
  stage.finger({
    atOnce: game.finger.atOnce ?? false,
    down(p) {
      if (phase === 'play' && !onCard(p)) game.finger.down(p)
    },
    move(p, start) {
      if (phase === 'play') game.finger.move?.(p, start)
    },
    up(p, far) {
      if (phase === 'play') game.finger.up(p, far)
      else if (phase === 'done' && !far) game.asks?.(p)
    },
    cancel() {
      if (phase === 'play') game.finger.cancel?.()
    },
    also(p) {
      if (phase === 'play') game.finger.also?.(p)
    },
  })
  begin(play, state.unfinished?.work ?? null, state.unfinished?.begun)
  ready = true
  // This measures the window, which draws everything.
  stage.frame((dt, t) => {
    if (story) return false
    if (lesson) {
      const was = lesson.t
      lesson.t += dt
      if (was * 1000 < LESSON_MS + 80) {
        if (!host.calm || was === 0) drawLesson()
        return true
      }
      return false
    }
    const more = game.frame?.(dt, t) ?? false
    const showing = phase === 'show' && !host.calm
    if (dirty || showing) drawPeople(t)
    return ghost(dt) || more || showing
  })
  blinks()
  // The words are measured in the game's own letters, which may come after the first drawing.
  void root.ownerDocument.fonts?.ready.then(() => {
    if (!scope.signal.aborted) layout()
  })

  return {
    ...stage.game({ rest: () => game.rest?.() }),
    back() {
      if (!covered()) return false
      closeLesson()
      return true
    },
    covered,
    front() {
      const today = visit(state, day())
      if (today.laterDay) {
        // SH-08: on a later day an unfinished round is put away. One that is playing out stays until Next.
        if (phase === 'play') {
          state = today.state
          // What is open is about the round that is put away.
          if (covered()) closeLesson(true)
          begin(nextPlay(state, kind.rounds, random), null)
        } else {
          laterDay = true
          drawButtons()
        }
      }
      stage.wake()
    },
  }
}
