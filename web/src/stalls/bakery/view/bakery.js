// The Bakery on the screen: the scene, the written equation under a finger, Submit played out, and the lessons
// (specs/stalls/w04-bakery.md §4 to §11). Every decision is made in ../logic; where things go is in ./layout.js. The game round
// it (the chevron, the menu, sound, the saved game) is reached only through `env`, as GF-28 says:
//   state, day()       what the Bakery kept, and today's date
//   save(state)        called at every change
//   play(name, step)   a sound effect
//   topBar({ menuRight, menuBottom, hidden })  where the bar's pieces go, and whether a lesson covers it
//   tools              the notepad over it (TS-59)
//   calm, random
import { makeScope } from '../../../drawing/scope.js'
import { barAt, COST, roomFor } from '../../../tools/room.ts'
import { placeKeys } from '../../shared/keys.js'
import { keysIn, wordsIn } from '../../shared/shown.ts'
import { TESSERA } from '../../shared/tool-skin.ts'
import {
  add,
  boardOf,
  Equation,
  equationRules,
  finishBatch,
  frac,
  heldWords,
  JUG_FULL,
  LABEL,
  LESSONS,
  MEASURES,
  nextBatch,
  OPENING,
  NAME,
  PILE_NAME,
  plain,
  scalarPiles,
  smudged,
  startVisit,
  withUnfinished,
} from '../logic/index.ts'
import css from './bakery.css?inline'
import {
  CARD,
  clamp,
  equalityFit,
  inView,
  jugMarks,
  layoutEquation,
  measure,
  PLUS,
  slateLayout,
  TERM,
  whollyInView,
} from './layout.js'
import { LESSON_MS, lessonPage } from './lesson.js'
import {
  backdrop,
  bodySvg,
  bowlFront,
  faceSvg,
  f1,
  headSvg,
  ink,
  LOAF,
  MOUTH,
  recipeSvg,
  REF,
  rnd,
  sackSvg,
  shadow,
  SK,
  SLEEVE,
  tableSvg,
} from './room.js'
import {
  button,
  CHALK,
  cardSvg,
  chalkOf,
  colourOf,
  equalitySvg,
  fracSvg,
  heap,
  PRINT,
  toolSvg,
  widthOf,
  wrap,
} from './writing.js'

const HTML = `
<svg id="back" aria-hidden="true"></svg>
<svg id="game" aria-hidden="true"></svg>
<div id="keys"></div>
<div id="say" aria-live="polite"></div>
<i id="safe"></i>`
const lerp = (a, b, t) => a + (b - a) * t,
  now = () => performance.now()
const inBox = (p, b, m = 0) =>
  p.x >= b.x - m && p.x <= b.x + b.w + m && p.y >= b.y - m && p.y <= b.y + b.h + m
const toBox = (p, x, y, w, h) =>
  Math.hypot(Math.max(0, Math.abs(p.x - x) - w / 2), Math.max(0, Math.abs(p.y - y) - h / 2))
const NOD = { calm: 0, glad: -3, hmm: 3.5, work: 2 }
const restPose = () => ({
  hx: -30,
  hy: 127,
  full: 0,
  bowl: 0,
  stir: 0,
  mood: 'calm',
  peel: -1,
  dough: 0,
  glow: 0.35,
  loaf: null,
  ly: 0,
  ls: 1,
  knock: 0,
  blink: 0,
  steam: 0,
  look: 0,
  nod: 0,
})

export function makeBakery(host, env) {
  const scope = makeScope(host, css, HTML),
    { calm } = env
  const {
    document,
    addEventListener,
    requestAnimationFrame,
    setTimeout,
    setInterval,
    clearTimeout,
  } = scope
  const svg = document.getElementById('game'),
    back = document.getElementById('back'),
    say = document.getElementById('say'),
    keys = document.getElementById('keys'),
    safeProbe = document.getElementById('safe')
  const el = (n, a = {}, p) => {
    const e = document.createElementNS('http://www.w3.org/2000/svg', n)
    for (const k in a) e.setAttribute(k, a[k])
    if (p) p.append(e)
    return e
  }
  const layers = {}
  for (const n of ['scene', 'bench']) layers[n] = el('g', { id: n }, back)
  for (const n of [
    'live',
    'fx',
    'panel',
    'bubble',
    'writeClip',
    'pin',
    'marks',
    'piles',
    'ui',
    'fly',
    'lesson',
  ])
    layers[n] = el('g', { id: n }, svg)
  const defs = el('defs', {}, svg)
  el('defs', {}, back).innerHTML =
    '<radialGradient id="daylight" cx=".22" cy=".1" r=".95"><stop offset="0" stop-color="#fff6d8" stop-opacity=".55"/><stop offset=".45" stop-color="#fff6d8" stop-opacity=".12"/><stop offset="1" stop-color="#2f7f86" stop-opacity=".22"/></radialGradient><linearGradient id="hearth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d0906"/><stop offset=".65" stop-color="#4a1a0c"/><stop offset="1" stop-color="#8a3a14"/></linearGradient>'
  const rowClip = el('clipPath', { id: 'rowclip' }, defs)
  layers.writeClip.setAttribute('clip-path', 'url(#rowclip)')
  el('linearGradient', { id: 'fadeL' }, defs).innerHTML =
    '<stop offset="0" stop-color="#2b4a46"/><stop offset="1" stop-color="#2b4a46" stop-opacity="0"/>'
  el('linearGradient', { id: 'fadeR' }, defs).innerHTML =
    '<stop offset="0" stop-color="#2b4a46" stop-opacity="0"/><stop offset="1" stop-color="#2b4a46"/>'
  const play = (k, x) => env.play(k, x)
  let hovered = 0
  const hover = () => {
    if (now() - hovered > 160) {
      hovered = now()
      play('hover')
    }
  }

  /* ───────── the round ───────── */
  // st: what the Bakery keeps (logic/progress.ts). batch: the round on the board; eq: what is written; end: how it baked.
  let visit = startVisit(env.state, env.day()),
    st = visit.state,
    batch,
    eq,
    end = null,
    dayTurned = false
  let phase = 'build',
    refusal = null,
    lift = null,
    touched = false,
    cardShown = false,
    scroll = 0,
    vel = 0,
    run = 0,
    jug = [],
    wall = st.slate,
    lesson = null
  // M: the window measured. L: the equation laid out as it stands. V: as drawn, spread open for a + in hand. D: the finger.
  let M,
    L,
    V,
    D = null
  const lit = new Set(),
    dim = new Set()
  const round = () => batch.round,
    amount = () => batch.round.amount
  const canSubmit = () =>
    phase === 'build' && D?.mode !== 'drag' && lift?.from !== 'placed' && eq.complete()
  const drawingOnCard = () => amount().d > 1 && (visit.first || cardShown)

  /** GF-10, GF-11: what is on the board now, a piece in the player's hand back where it came from. */
  function keep() {
    if (phase !== 'build') return env.save(st)
    const held = D?.mode === 'drag' ? D.term : null
    if (held) held.value = D.valueWas
    st = withUnfinished(st, batch, eq.written(), st.plusUsed)
    if (held) held.value = null
    env.save(st)
  }
  function open(next, written) {
    run++
    batch = next
    end = null
    phase = 'build'
    eq = (written && boardOf({ ...next, written })) || new Equation(equationRules(next.round))
    refusal = null
    lift = null
    touched = eq.terms.some((t) => t.value) || eq.terms.length > next.round.given
    cardShown = false
    scroll = 0
    vel = 0
    jug = []
    lit.clear()
    dim.clear()
    D = null
    hideTip()
    for (const [k, n] of nodes) {
      n.el.remove()
      nodes.delete(k)
    }
    Object.assign(A, restPose())
    layers.fx.replaceChildren()
    tools?.show(true)
    relayout()
    keep()
  }
  const openNext = () => open(nextBatch(st, env.random))
  /** BK-81: the game came back to the front on a later day than this visit's. */
  function newDay() {
    const v = startVisit(st, env.day())
    if (v.state === st) return
    st = v.state
    if (v.laterDay) {
      visit = v
      if (phase === 'build') {
        cancel()
        openNext()
      } else {
        dayTurned = true
        env.save(st)
      }
    } else env.save(st)
  }

  /* ───────── layout ───────── */
  const topBar = (hidden = !!lesson) =>
    env.topBar({ menuRight: M.menuRight, menuBottom: M.by, hidden })
  const px = (v) => Number.parseFloat(v) || 0
  function relayout(snap = true) {
    const c = getComputedStyle(safeProbe),
      safe = { top: px(c.top), right: px(c.right), bottom: px(c.bottom), left: px(c.left) }
    const W = Math.max(280, svg.clientWidth || innerWidth),
      H = Math.max(240, svg.clientHeight || innerHeight)
    M = measure({ W, H, safe }, round(), phase === 'why')
    M.safe = safe
    topBar()
    drawScene()
    drawBench()
    flow()
    drawWriting(snap)
    drawPiles()
    drawUi()
    drawBubble()
    drawPanel()
    drawLesson()
    placeTools()
    kick()
  }
  /** TS-59: the notepad opens where it hides the least of what is read and worked with. */
  const { tools } = env
  function placeTools() {
    if (!tools || !M) return
    if (tools.open || !free) free = freeRoom()
    tools.at({ high: M.pad.h, room: free, skin: TESSERA })
  }
  let free = null
  function freeRoom() {
    const { left, top } = svg.getBoundingClientRect(),
      corner = { x: left, y: top }
    return roomFor(M.W, M.H, M.safe, [
      ...barAt(M.W, M.safe),
      ...(M.one
        ? [{ at: { ...M.go, x: M.go.x - 58, w: 170 }, cost: COST.never, whole: true }]
        : []),
      ...['scene', 'live', 'writeClip', 'pin', 'piles'].flatMap((n) => wordsIn(layers[n], corner)),
      ...wordsIn(layers.bubble, corner, COST.line),
      ...keysIn(keys, (k) => ['learn', 'go'].includes(k.dataset.id)),
      { at: M.board, cost: COST.hold },
      { at: { x: M.pad.x - 6, y: M.pad.y - 6, w: 66, h: M.H }, cost: COST.never, whole: true },
    ])
  }
  tools?.on(placeTools)
  const lay = (at = null) =>
    layoutEquation(M, eq, amount(), {
      at,
      scroll,
      gaps: lift?.pile === '+' && lift.from === 'pile' && eq.canExtend(),
    })
  const more = () =>
    phase === 'build' &&
    lift?.pile !== '+' &&
    round().piles.includes('+') &&
    eq.terms.length === 1 &&
    !!eq.terms[0].value &&
    eq.canExtend()
  function flow() {
    // BK-131: after the first value of a round with a `+` pile, faintly what a `+` would write beside it. It is no slot yet.
    const [only] = eq.terms
    L = lay(more() ? { term: only, side: 1 } : null)
    L.cells = L.cells.filter((c) => !(c.term ?? c.plus)?.fake)
    V = L
    scroll = L.scroll
  } // fingers are always read against L
  const cellOf = (x) => L.cells.find((c) => c.type !== 'gap' && (c.term === x || c.plus === x))

  /* ───────── moving parts: each eases to its target ───────── */
  const nodes = new Map()
  function node(key, layer, x, y, html, o = {}) {
    let n = nodes.get(key)
    if (!n) {
      n = {
        el: el('g', {}, layers[layer]),
        x: o.fx ?? x,
        y: o.fy ?? y,
        s: o.fs ?? 1,
        o: o.fo ?? 1,
        ox: 0,
      }
      nodes.set(key, n)
      n.html = null
    }
    if (n.layer !== layer) {
      layers[layer].append(n.el)
      n.layer = layer
    }
    Object.assign(n, {
      tx: x,
      ty: y,
      ts: o.s ?? 1,
      to: o.o ?? 1,
      tox: o.ox ?? 0,
      die: !!o.die,
      hold: o.hold || 0,
      live: pass,
    })
    if (n.html !== html) {
      n.el.innerHTML = html
      n.html = html
    }
    if (o.snap) {
      n.x = x
      n.y = y
      n.s = n.ts
      n.o = n.to
      n.ox = n.tox
    }
    put(n)
    return n
  }
  const put = (n) => {
    n.el.setAttribute(
      'transform',
      `translate(${(n.x + n.ox).toFixed(2)} ${n.y.toFixed(2)}) scale(${n.s.toFixed(3)})`,
    )
    n.el.setAttribute('opacity', n.o.toFixed(3))
  }
  let pass = 0

  function drawWriting(snap = false) {
    pass++
    const at = hot(),
      o = { snap: snap || calm }
    V = at?.side ? lay(at) : L
    for (const c of V.cells) {
      if ((c.term ?? c.plus).fake) continue
      if (c.type === 'term') {
        const t = c.term,
          held = lift?.term === t,
          shown = t.value && !held
        node(
          'b' + t.id,
          'writeClip',
          c.x,
          c.y,
          `<path d="M-17 22q9 -2.5 17 -.5t17 -.8" fill="none" stroke="${t.origin === 'placed' ? '#ffe07a' : '#f7f4ea'}" stroke-width="4" stroke-linecap="round"/>`,
          { ...o, o: shown ? 0 : 1, fo: 0 },
        )
        if (shown)
          node('c' + t.value.id, 'writeClip', c.x, c.y, chalkOf(t.value.pile, true), {
            ...o,
            fs: 0.55,
            fo: 0,
            // EQ-07: the slot a `+` in hand would take goes dim with it.
            o: dim.has(t) || (lift?.plus && eq.slotOf(lift.plus) === t) ? 0.35 : 1,
            s: lit.has(t) ? 1.22 : 1,
          })
      } else if (c.type === 'plus')
        node('o' + c.plus.id, 'writeClip', c.x, c.y, chalkOf('+', c.plus.origin === 'placed'), {
          ...o,
          fs: 0.5,
          fo: 0,
          o: dim.has(c.plus) || lift?.plus === c.plus ? 0.3 : 1,
        })
    }
    node(
      'eq',
      'pin',
      V.equals.x,
      V.equals.y,
      `<path d="M-9 -5.5l18 -.8M-9 5.5l18 -.6" stroke="#f7f4ea" stroke-width="4" stroke-linecap="round"/>`,
      o,
    )
    node(
      'amt',
      'pin',
      V.amount.x,
      V.amount.y,
      fracSvg(amount().n, amount().d, { size: 30, fill: '#f7f4ea', font: CHALK, bar: 3 }),
      o,
    )
    if (lift) {
      const p = liftHome()
      node(
        'lift',
        'fly',
        p.x,
        p.y - 30,
        `<rect x="-34" y="-34" width="68" height="68" rx="15" fill="#fff" opacity=".45"/>` +
          cardSvg(lift.pile),
        { ...o, s: 1.12, fx: p.x, fy: p.y },
      )
    }
    for (const [k, n] of nodes)
      if (n.live !== pass && !n.die && k !== 'drag' && (/^[bco]\d/.test(k) || k === 'lift')) {
        n.to = 0
        n.ts = 0.6
        n.die = true
      }
    const b = M.board,
      rect = (x, y, w, h) => el('rect', { x, y, width: w, height: h }, rowClip)
    rowClip.replaceChildren()
    if (V.over) {
      const v = V.view
      rect(v.x, v.y - 29, v.w, 58)
      if (v.y - 29 > b.y) rect(b.x, b.y - 40, b.w, v.y - 29 - b.y + 40)
    } else rect(b.x, b.y - 40, b.w, b.h + 60)
    drawMarks()
    drawKeys()
    kick()
  }
  const liftHome = () => (lift.from === 'pile' ? pileOf(lift.pile) : cellOf(lift.term ?? lift.plus))
  const pileOf = (k) => M.piles.find((p) => p.pile === k)

  /* ───────── where a card would go: only while one is in hand ───────── */
  const probe = () => ({ x: D.px, y: D.py - D.aim })
  const onBoard = (p) =>
    p.x >= M.board.x && p.x <= M.board.x + M.board.w && p.y >= M.board.y - 4 && p.y <= M.H + 20
  const onPiles = (p) => p.x < M.pilesRight && p.y > M.piles[0].y - 34 && p.y < M.piles[0].y + 44
  /** Where the dragged card would join if let go now: {term}, or {term, side} for a + (EQ-03, EQ-06). */
  function hot() {
    if (D?.mode !== 'drag') return null
    const p = probe()
    if (onPiles(p) || (D.from === 'placed' && !onBoard(p))) return null
    let best = null,
      near = Infinity
    if (D.pile !== '+') {
      for (const c of L.cells) {
        if (c.type !== 'term' || c.term.value || !inView(L, c)) continue
        const d = toBox(p, c.x, c.y, TERM - 10, 50),
          q = d + Math.hypot(p.x - c.x, p.y - c.y) * 0.01
        if (d <= CARD && q < near) {
          near = q
          best = { term: c.term, x: c.x, y: c.y }
        }
      }
      return best
    }
    if (D.from === 'placed' || !eq.canExtend()) return null
    for (const c of L.cells) {
      if (c.type !== 'term' || !inView(L, c) || toBox(p, c.x, c.y, TERM, 50) > CARD) continue
      for (const side of [-1, 1]) {
        const x = c.x + (side * TERM) / 2,
          d = Math.hypot(p.x - x, p.y - c.y)
        if (d < near) {
          near = d
          best = { term: c.term, side, x, y: c.y }
        }
      }
    }
    return best
  }
  const blank = (x, y, o = '') =>
    `<path d="M${x - 15} ${y + 22}q8 -2 15 -.5t15 -.8" fill="none" stroke="#ffe07a" stroke-width="4" stroke-linecap="round" ${o}/>`
  function drawMarks() {
    let h = ''
    const at = hot(),
      dragged = D?.mode === 'drag' ? D.pile : null,
      inHand = dragged ?? lift?.pile
    if (inHand && inHand !== '+')
      for (const c of L.cells)
        if (c.type === 'term' && inView(L, c) && (!c.term.value || lift?.term === c.term)) {
          const on = at?.term === c.term
          h +=
            `<rect x="${c.x - 23}" y="${c.y - 28}" width="46" height="56" rx="12" fill="#ffe07a" fill-opacity="${on ? 0.34 : 0.08}" stroke="#ffe07a" stroke-width="${on ? 3.5 : 2}" ${on ? '' : 'stroke-dasharray="6 6"'}/>` +
            (on
              ? `<g transform="translate(${c.x} ${c.y})" opacity=".6">${chalkOf(inHand, true)}</g>`
              : '')
        }
    if (!at?.side)
      for (const c of L.fake)
        // A value in hand can't go there, so then only the `+` shows.
        if (c.plus)
          h += `<g opacity=".42" transform="translate(${c.x} ${c.y})">${chalkOf('+', true)}</g>`
        else if (!inHand || inHand === '+')
          h += blank(c.x, c.y, 'opacity=".42" stroke-dasharray="6 7"')
    if (at?.side) {
      const box = (x, y, w) =>
          `<rect x="${x - w / 2 + 2}" y="${y - 28}" width="${w - 4}" height="56" rx="13" fill="#ffe07a" fill-opacity=".26" stroke="#ffe07a" stroke-width="3.5"/>`,
        [a, b] = V.fake
      h +=
        a.y === b.y
          ? box((a.x - a.w / 2 + b.x + b.w / 2) / 2, a.y, PLUS + TERM)
          : box(a.x, a.y, a.w) + box(b.x, b.y, b.w)
      for (const c of V.fake)
        h += c.plus
          ? `<g opacity=".8" transform="translate(${c.x} ${c.y})">${chalkOf('+', true)}</g>`
          : blank(c.x, c.y, 'opacity=".8"')
    }
    for (const c of L.cells)
      if (c.type === 'gap' && inView(L, c))
        h += `<g opacity=".75" transform="translate(${c.x} ${c.y})">${chalkOf('+', true)}</g><rect x="${c.x - 23}" y="${c.y - 26}" width="46" height="52" rx="12" fill="none" stroke="#ffe07a" stroke-width="2" stroke-dasharray="6 6"/>`
    h = `<g clip-path="url(#rowclip)">${h}</g>`
    if (V.over) {
      const v = V.view,
        more = (x, dir) =>
          `<path d="M${x} ${v.y - 9}l${dir * 7} 9l${-dir * 7} 9" fill="none" stroke="#f7f4ea" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" opacity=".75"/>`
      if (V.scroll > 2)
        h +=
          `<rect x="${v.x - 1}" y="${v.y - 29}" width="26" height="58" fill="url(#fadeL)"/>` +
          more(v.x + 8, -1)
      if (V.scroll < V.max - 2)
        h +=
          `<rect x="${v.r - 25}" y="${v.y - 29}" width="26" height="58" fill="url(#fadeR)"/>` +
          more(v.r - 8, 1)
    }
    layers.marks.innerHTML = h
  }

  /* ───────── bench, board, piles, buttons ───────── */
  function drawBench() {
    const { W, H, by, board: s } = M,
      T = H - by,
      q = rnd(17)
    let o = `<rect x="0" y="${by}" width="${W}" height="${T + 2}" fill="#b06a35"/>`
    for (let x = 0, i = 0; x < W; x += 118, i++)
      o += `<rect x="${x}" y="${by}" width="118" height="${T + 2}" fill="${['#b56f39', '#a9632f', '#b06a35'][i % 3]}"/><path d="M${x} ${by}v${T + 2}" stroke="#7d431b" stroke-width="2"/><path d="M${x + 2} ${by}v${T + 2}" stroke="#cf8b52" stroke-width="1.2" opacity=".7"/>`
    for (let i = 0; i < W / 34; i++) {
      const x = q() * W,
        y = by + 14 + q() * (T - 20),
        l = 14 + q() * 34
      o += `<path d="M${f1(x)} ${f1(y)}q2 ${f1(l / 2)} 0 ${f1(l)}" stroke="#8f5223" stroke-width="1.3" fill="none" stroke-linecap="round" opacity=".6"/>`
    }
    o += `<rect x="0" y="${by}" width="${W}" height="9" fill="#5e2f10" opacity=".38"/>`
    const f = 5
    o += `<rect x="${s.x - f + 1}" y="${s.y - f + 5}" width="${s.w + f * 2}" height="${s.h + f * 2 - 3}" rx="13" fill="#3a1a08" opacity=".35"/><rect x="${s.x - f}" y="${s.y - f + 1}" width="${s.w + f * 2}" height="${s.h + f * 2 - 2}" rx="12" fill="#c98546" stroke="#4f2710" stroke-width="2"/><path d="M${s.x + 8} ${s.y - f + 3.5}h${s.w - 16}" stroke="#efbf83" stroke-width="1.8" stroke-linecap="round"/><rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="8" fill="#2b4a46" stroke="#4f2710" stroke-width="1.6"/><path d="M${s.x + 3} ${s.y + s.h - 5}V${s.y + 9}q0 -6 6 -6H${s.x + s.w - 9}" fill="none" stroke="#16302d" stroke-width="3" opacity=".7"/><path d="M${s.x + s.w * 0.05} ${s.y + s.h * 0.3}q${s.w * 0.1} -9 ${s.w * 0.22} -4M${s.x + s.w * 0.76} ${s.y + s.h * 0.78}q${s.w * 0.08} -8 ${s.w * 0.17} -3" fill="none" stroke="#fff" stroke-opacity=".045" stroke-width="13" stroke-linecap="round"/>`
    layers.bench.innerHTML = o
  }
  function drawPiles() {
    const glow = phase === 'build' && ghostFor() === 'measure' && !D,
      up = (k) => lift?.from === 'pile' && lift.pile === k
    layers.piles.innerHTML =
      phase === 'why' && M.tall
        ? ''
        : M.piles
            .map(
              ({ pile: k, x, y }) =>
                `<g transform="translate(${x} ${y})scale(${M.pileScale})">${glow ? '<rect x="-36" y="-36" width="72" height="76" rx="18" fill="#ffe07a" opacity=".55"/>' : ''}<g transform="translate(4 5)">${cardSvg(k)}</g><g transform="translate(2 2.5)">${cardSvg(k)}</g>${up(k) ? '' : cardSvg(k)}${phase === 'build' ? '' : '<rect x="-28" y="-28" width="60" height="65" rx="11" fill="#b87440" opacity=".55"/>'}</g>`,
            )
            .join('')
  }
  function drawUi() {
    const t = M.learn,
      y = t.y + t.h / 2,
      bx = t.x + 34,
      by = y + 1
    let h =
      button({ x: t.x, y: t.y, w: t.w, h: 46 }, '', { fill: '#e4572e', edge: '#a83a18' }) +
      `<g stroke="#6b1a14" stroke-width="2" stroke-linejoin="round"><path d="M${bx - 20} ${by + 10}V${by - 13}q11 -5 20 1q9 -6 20 -1V${by + 10}q-11 -4 -20 2q-9 -6 -20 -2z" fill="#ffc23a"/><path d="M${bx} ${by - 11}q-8 -5 -17 -2V${by + 7}q9 -3 17 2q8 -5 17 -2V${by - 13}q-9 -3 -17 2z" fill="#fffdf6"/></g><path d="M${bx} ${by - 10}V${by + 8}" stroke="#c9a267" stroke-width="1.6"/><g transform="translate(${bx - 8.5} ${by - 2.5})">${fracSvg(1, 2, { size: 9.5, bar: 1.5 })}</g><path d="M${bx + 4} ${by - 7}q4.5 -1.5 9 -.5M${bx + 4} ${by - 2.5}q4.5 -1.5 9 -.5M${bx + 4} ${by + 2}q4.5 -1.5 9 -.5" fill="none" stroke="#2f8fd6" stroke-width="2" stroke-linecap="round"/>` +
      `<text x="${t.x + 62}" y="${y + 5.5}" font-family='${PRINT}' font-weight="700" font-size="${M.W < 380 ? 21 : 23}" fill="#fff">${LABEL.learnHow}</text>`
    if (phase === 'why')
      h +=
        button(M.go, LABEL.next, { size: M.go.w < 100 ? 16 : 18 }) +
        button(M.again, LABEL.again, { fill: '#fff3da', edge: '#9a7a4c', size: 17 }).replace(
          'fill="#fff"',
          'fill="#3a2118"',
        )
    else h += button(M.go, LABEL.submit, { on: canSubmit() })
    layers.ui.innerHTML = h
    drawKeys()
  }

  /* ───────── the same moves for a keyboard and a screen reader (EQ-08, GF-31) ───────── */
  function drawKeys() {
    const list = [],
      add = (id, label, b, act, off) => list.push({ id, label, b, act, off })
    const square = (c, w, h) => ({ x: c.x - w / 2, y: c.y - h / 2, w, h })
    if (lesson) {
      const g = lesson.buttons,
        last = lesson.page === LESSONS[lesson.book].length - 1
      add('close', LABEL.close, g.close, closeLesson)
      if (g.back) add('back', LABEL.back, g.back, () => turnPage(-1))
      if (g.more) add('more', LABEL.learnMore, g.more, () => showPage(1, 0))
      add('turn', last ? LABEL.play : LABEL.turn, g.turn, () => turnPage(1))
    } else {
      add('learn', LABEL.learnHow, M.learn, () => tap({ learn: true }))
      // The recipe card says what the round asks for (BK-132), and the board's amount with it.
      add('card', NAME.recipe(amount()), cardBox(), () => tap({ card: true }), phase !== 'build')
      if (phase === 'build') {
        for (const p of M.piles)
          add('pile' + p.pile, NAME.card(p.pile), square(p, M.step, 64), () => tap({ pile: p }))
        for (const c of L.cells) {
          if (!whollyInView(L, c)) continue
          const what =
            c.type === 'gap'
              ? NAME.gap
              : c.type === 'plus'
                ? PILE_NAME['+']
                : c.term.value && lift?.term !== c.term
                  ? PILE_NAME[c.term.value.pile]
                  : NAME.slot
          if (c.type === 'gap' || movable(c) || (c.type === 'term' && lift && lift.pile !== '+'))
            add('cell' + L.cells.indexOf(c), what, square(c, c.w, 56), () =>
              tap({ board: true, cell: c }),
            )
        }
        add('go', LABEL.submit, M.go, () => tap({ go: true }), !canSubmit())
      } else if (phase === 'why') {
        add('go', LABEL.next, M.go, () => tap({ go: true }))
        add('again', LABEL.again, M.again, () => tap({ again: true }))
      }
    }
    placeKeys(scope, keys, list)
  }

  /* ───────── the one line, and Ada's speech bubble ───────── */
  function currentLine() {
    if (refusal) return { text: refusal }
    if (phase === 'build') return { text: OPENING, plain: true }
    return phase === 'why' ? { text: end.line } : null
  }
  let bubbleBox = null
  function drawBubble() {
    const c = currentLine()
    bubbleBox = null
    layers.bubble.style.opacity = c ? 1 : 0
    if (!c) return // fades out where it stands
    if (say.textContent !== c.text) say.textContent = c.text
    const { left, right, s, X, Y, wide, sy } = M,
      m = left + 14,
      roof = M.top + 64
    let x, w, top, maxH, tail
    const panelUp = phase === 'why'
    if (wide) {
      x = m
      w = Math.min(X(-108) - x - 16, 420) // up to the chalkboard, never over it (BK-77)
      top = roof
      maxH = (panelUp ? 0.42 : 1) * (M.by - top - 12)
      tail = 'right'
    } else if (sy > 130 + M.top) {
      x = m
      w = right - 14 - m
      top = roof
      maxH = sy + 1 * s - top - 12
      tail = 'down'
    } else {
      x = X(48)
      w = right - x - 14
      top = roof
      maxH = Y(58) - top
      tail = 'left'
    }
    let fs = 20,
      lines,
      pad = 14,
      lh
    for (; ; fs--) {
      lh = fs * 1.26
      lines = wrap(c.text, w - pad * 2, fs)
      if (lines.length * lh + pad * 2 <= maxH || fs <= 13) break
    }
    const tw = Math.max(...lines.map((l) => widthOf(l, fs))),
      bw = Math.min(w, Math.max(150, tw + pad * 2 + 2)),
      bh = lines.length * lh + pad * 2 - 4
    if (tail === 'right') x = x + w - bw
    if (tail === 'down') x = clamp(X(-2) - bw / 2, m, right - 14 - bw)
    const mx = X(-2),
      my = Y(50)
    const tip =
      tail === 'right'
        ? `M${x + bw - 3} ${top + Math.min(bh - 34, Math.max(16, bh * 0.45))}l${clamp(X(-34) - (x + bw), 14, M.one ? 14 : 40)} ${clamp(my - top - bh * 0.45, -14, 20)}l${-clamp(X(-34) - (x + bw), 14, M.one ? 14 : 40)} ${-clamp(my - top - bh * 0.45, -14, 20) + 18}z`
        : tail === 'down'
          ? `M${clamp(mx - 10, x + 20, x + bw - 40)} ${top + bh - 3}l6 18l16 -18z`
          : `M${x + 3} ${top + bh * 0.5}l-16 12l16 8z`
    layers.bubble.innerHTML =
      `<rect x="${x}" y="${top + 4}" width="${bw}" height="${bh}" rx="18" fill="#3a2118" opacity=".22"/>${c.plain ? '' : `<path d="${tip}" fill="#fff"/>`}<rect x="${x}" y="${top}" width="${bw}" height="${bh}" rx="18" fill="#fff"/>` +
      lines
        .map(
          (l, i) =>
            `<text x="${x + pad}" y="${(top + pad - 2 + lh * (i + 0.78)).toFixed(1)}" font-family='${PRINT}' font-weight="500" font-size="${fs}" fill="#33211a">${l.replace(/&/g, '&amp;')}</text>`,
        )
        .join('')
    bubbleBox = { x, y: top, w: bw, h: bh }
  }

  /* ───────── the glass jug: why it came out that way ───────── */
  function drawPanel() {
    const g = layers.panel
    if (phase !== 'why') {
      g.innerHTML = ''
      return
    }
    const { X, Y, s, wide, by } = M,
      b = bubbleBox
    let x, y, w, h
    if (wide) {
      x = M.left + 14
      w = Math.min(X(-108) - x + s * (M.one ? 30 : 0) - 6, 330)
      if (w < 215) w = Math.min(215, X(-52) - x)
      y = b ? b.y + b.h + 12 : M.top + 60
      h = by - 10 - y
    } else {
      x = M.left + 8
      w = X(-33) - x
      y = Y(28)
      h = by - 10 - y
    }
    const under = !wide,
      full = h
    const line = end.chalked,
      proper = !!line,
      // tall enough for the equality at 13 dp or more: a mixed one takes more than one row (BK-73)
      slateFor = (box) =>
        !proper
          ? 74
          : ([74, 104, 128].find(
              (t) => equalityFit(line.right.length, box, t - (under ? 20 : 0), 24).size >= 13,
            ) ?? 150),
      edge = w < 270 ? 9 : 12
    let slate = under ? slateFor(w - 26 - edge) : 74
    if (under && proper) h -= slate
    const { cups: cap, parts } = jugMarks(amount(), eq.total(), eq.values()),
      thirds = parts === 3
    const jh = h - 34,
      jw = Math.min(w * (under || w > 270 ? 0.42 : 0.27), jh * 0.8, w - 75),
      jx =
        x +
        (proper && !under ? Math.max(12, w > 270 ? w * 0.1 : 0) : Math.max(14, (w - jw - 62) / 2)),
      jb = y + h - 14,
      yy = (v) => jb - (jh * (v.n / v.d)) / cap
    let o = `<rect x="${x}" y="${y + 4}" width="${w}" height="${full}" rx="18" fill="#3a2118" opacity=".22"/><rect x="${x}" y="${y}" width="${w}" height="${full}" rx="18" fill="#fdf3dc" stroke="#8a5426" stroke-width="2.5"/>`
    let acc = frac(0)
    jug.forEach((k) => {
      const nx = add(acc, MEASURES[k]),
        t = yy(nx),
        bh = yy(acc) - t
      const fs = Math.min(15, bh * 0.42)
      o +=
        `<rect x="${jx + 2}" y="${t.toFixed(1)}" width="${jw - 4}" height="${Math.max(1, bh - 1.5).toFixed(1)}" fill="${colourOf(k)}" opacity=".88"/>` +
        (fs >= 8
          ? `<g transform="translate(${jx + jw * 0.62} ${t + bh / 2 - fs * 0.02})">${fracSvg(MEASURES[k].n, MEASURES[k].d, { size: fs, fill: '#fff', bar: 1.6 })}</g>`
          : '')
      acc = nx
    })
    for (let i = 1; i <= cap * parts; i++) {
      const v = frac(i, parts),
        big = i % parts === 0 || (!thirds && i % 2 === 0)
      o += `<path d="M${jx} ${yy(v)}h${big ? jw * 0.26 : jw * 0.16}" stroke="#456175" stroke-width="${big ? 2.2 : 1.5}"/>`
    }
    o += `<path d="M${jx + jw * 0.84} ${jb - jh * 0.93}V${jb - jh * 0.5}" stroke="#fff" stroke-opacity=".7" stroke-width="${Math.max(3, jw * 0.05)}" stroke-linecap="round"/><path d="M${jx - 7} ${y + 13}q7 0 7 8V${jb - 7}q0 7 7 7h${jw - 14}q7 0 7 -7V${y + 15}" fill="none" stroke="#456175" stroke-width="3.5" stroke-linecap="round"/><path d="M${jx + jw} ${y + h * 0.34}h${Math.min(17, jw * 0.3)}v${h * 0.34}h${-Math.min(17, jw * 0.3)}" fill="none" stroke="#456175" stroke-width="5" stroke-linejoin="round"/>`
    const ry = yy(amount()),
      rx = jx + jw + Math.min(17, jw * 0.3) + 10
    o += `<path d="M${jx - 9} ${ry}H${rx + 4}" stroke="#e4572e" stroke-width="3" stroke-dasharray="7 4"/><g transform="translate(${rx + 17} ${clamp(ry, y + 26, y + h - 26)})"><rect x="-13" y="-19" width="26" height="38" rx="7" fill="#e4572e"/>${fracSvg(amount().n, amount().d, { size: 15, fill: '#fff', bar: 1.8 })}</g>`
    if (proper && jug.length === eq.terms.length) {
      const bx = under ? x + 12 : rx + 36,
        bw = x + w - edge - bx
      if (!under) slate = slateFor(bw - 14)
      const bh = under ? slate - 8 : Math.min(h - 24, slate + 12),
        yb = under ? y + full - slate - 2 : y + h / 2 - bh / 2,
        fit = equalityFit(line.right.length, bw - 14, bh - 12, 24)
      if (bw > 62)
        o += `<rect x="${bx}" y="${yb}" width="${bw}" height="${bh}" rx="8" fill="#2b4a46" stroke="#7a431e" stroke-width="4"/><g transform="translate(${bx + bw / 2} ${yb + bh / 2})">${equalitySvg(line, bw - 14, fit.size, fit.rows)}</g>`
    }
    g.innerHTML = o
  }
  /* ───────── the bakery ───────── */
  // Two pictures stacked: #back never changes between layouts (wall, oven, Ada's body, table), #game holds what moves.
  const A = restPose()
  let parts = {}
  const part = (k) => (parts[k] ??= layers.live.querySelector('#' + k))
  const put1 = (k, html) => {
    const e = part(k)
    if (e && e.was !== html) {
      e.innerHTML = html
      e.was = html
    }
  } // touch only what changed
  function drawScene() {
    const { W, s, cx, sy } = M,
      l = Math.floor(-cx / s - 2),
      r = Math.ceil((W - cx) / s + 2),
      t = Math.floor(-sy / s - 2),
      at = `translate(${cx.toFixed(2)} ${sy.toFixed(2)}) scale(${s.toFixed(4)})`
    layers.scene.innerHTML =
      backdrop(l, r, t) +
      bodySvg() +
      tableSvg(l, r) +
      sackSvg() +
      recipeSvg(amount(), drawingOnCard()) +
      shadow(2, 141, 25, 4)
    layers.scene.setAttribute('transform', at)
    layers.fx.setAttribute('transform', at)
    layers.live.setAttribute('transform', at)
    layers.live.innerHTML = `<g id="wallslate"></g><path id="glow" d="${MOUTH}" fill="#ff8a1f"/><g id="flame"><path d="M62.5 111C60 103 66 101 66.5 95C70 98 70 101 71 102C71.5 96 75 94 75.5 88.5C80 93 79.5 98 80.5 101C82 99 82.5 97 83 95.5C87.5 101 89 105 87 111z" fill="#f4761c"/><path d="M66 111C64.5 106 68.5 104.5 69 100.5C71.5 103 71.5 105 72.5 106C73 101.5 75.5 100 76 96C79 100 78.5 103.5 79.5 106C80.5 104.5 81 103.5 81.5 102.5C84.5 106 84.5 108.5 83.5 111z" fill="#ffc23a"/><path d="M71 111C70 108 73.5 107 75 102.5C77.5 106.5 79.5 108 78.5 111z" fill="#fff0b0"/></g><g id="inoven"></g><g id="head"><g transform="${REF}">${headSvg()}<g id="face"></g></g></g><g id="bowlback"></g><g id="spoon"></g>${bowlFront()}<g id="oventop"></g><g id="arm"></g>`
    parts = {}
    pose()
    drawWallSlate()
  }
  // BK-71: a line worth the amount being asked for is only a smear until the result, so the wall never gives the answer away.
  function drawWallSlate() {
    put1(
      'wallslate',
      slateLayout(wall, M.s)
        .map(
          ({ line: l, rows, size, y }) =>
            `<g transform="translate(-81 ${45 + y})">${phase !== 'why' && smudged(l, amount()) ? '<path d="M-14 1q7 -3 13 -.5t15 -1.5M-11 3.5q9 -2 21 -1" fill="none" stroke="#f7f4ea" stroke-width="3.4" stroke-linecap="round" opacity=".28"/>' : equalitySvg(l, 38, size, rows)}</g>`,
        )
        .join(''),
    )
  }
  function pose() {
    if (!part('head')) return
    const a = A,
      s = SK,
      y = SLEEVE
    {
      const h = part('head'),
        n = a.nod.toFixed(2)
      if (h.nod !== n) {
        h.nod = n
        h.setAttribute('transform', `rotate(${n} -3 70)`)
      }
    }
    put1('face', faceSvg(a))
    // the scooping arm: two bones that stretch a little when the reach is long
    const sx = -23,
      sy = 88,
      hx = a.hx,
      hy = a.hy,
      dx = hx - sx,
      dy = hy - sy,
      d = Math.max(8, Math.hypot(dx, dy)),
      n = Math.max(42.5, d * 1.03) / 2,
      h = Math.min(9, Math.sqrt(Math.max(0, n * n - (d * d) / 4))),
      ux = dx / d,
      uy = dy / d,
      sg = dx < 18 ? 1 : 0.6
    const ex = (sx + hx) / 2 - uy * h * sg,
      ey = (sy + hy) / 2 + ux * h * sg * (dx < 0 ? -1 : 1) * (dx < 0 ? -1 : 1),
      wx = lerp(ex, hx, 0.3),
      wy = lerp(ey, hy, 0.3),
      lx = lerp(ex, hx, 0.42),
      ly = lerp(ey, hy, 0.42)
    const up = `M${sx} ${sy}Q${f1(ex)} ${f1(ey)} ${f1(wx)} ${f1(wy)}`,
      fore = `M${f1(wx)} ${f1(wy)}L${f1(hx)} ${f1(hy)}`,
      cuff = `M${f1(wx)} ${f1(wy)}L${f1(lx)} ${f1(ly)}`,
      st = (p, c, w) =>
        `<path d="${p}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`
    put1(
      'arm',
      st(fore, s.line, 10.4) +
        st(fore, s.base, 7.9) +
        st(up, y.line, 14) +
        st(up, y.base, 11.6) +
        `<g transform="translate(1.8 2.2)">${st(up, y.shade, 6)}</g><g transform="translate(-1.5 -1.6)">${st(up, y.base, 8.5)}</g>` +
        st(cuff, y.line, 14).replace('round', 'butt') +
        st(cuff, y.light, 11.6).replace('round', 'butt') +
        (a.tool
          ? `<g transform="translate(${f1(hx - 6)} ${f1(hy + 3)}) rotate(${f1(a.tilt || 0)})">${a.full ? heap(a.tool) : ''}${toolSvg(a.tool)}</g>`
          : '') +
        `<path d="M${f1(hx - 5.2)} ${f1(hy - 1)}q0 -5 5.2 -5t5.4 5q.2 6 -5.4 6t-5.2 -6z" fill="${s.base}" ${ink(s.line, 1.3)}/><path d="M${f1(hx - 1.8)} ${f1(hy + 4.3)}v-2.6M${f1(hx + 1.3)} ${f1(hy + 4.3)}v-2.6" ${ink(s.shade, 1)}/>`,
    )
    put1(
      'bowlback',
      `<ellipse cx=".2" cy="116" rx="22.3" ry="4.2" fill="#2f659a" ${ink('#16335c', 1.3)}/>` +
        (a.bowl > 0
          ? `<path d="M-19 117q19 ${f1(-21 * Math.min(1, a.bowl))} 38.5 0q-18 4 -38.5 0z" fill="#fffdf6" ${ink('#c9a26b', 0.9)}/><path d="M3 117.5q9 -1 9 ${f1(-7 * Math.min(1, a.bowl))}q5 2 7 6.5q-7 1.5 -16 .5z" fill="#efdcb4"/>`
          : ''),
    )
    put1(
      'spoon',
      a.stir
        ? ((p) => st(p, '#5e3112', 5.4) + st(p, '#c98546', 3))(
            `M${f1(Math.sin(a.stir * 9) * 12)} 116L${f1(hx + 0.5)} ${f1(hy)}`,
          )
        : '',
    )
    part('glow').setAttribute('opacity', (a.glow * 0.8).toFixed(2))
    part('flame').setAttribute('opacity', a.loaf || a.dough ? 0 : Math.min(1, a.glow + 0.45))
    const doughAt = (x, y, k) =>
      `<g transform="translate(${f1(x)} ${f1(y)}) scale(${k.toFixed(3)})"><path d="M-15 0C-17 -9 -9 -14 0 -14S17 -9 15 0Q0 1.2 -15 0z" fill="#fdf0d3" ${ink('#8a5a2c', 1.4)}/><path d="M5 -.2q8 -2 6 -10q6 4 3.5 10z" fill="#e6cb98"/><path d="M-10 -5q1 -4 5 -5.5" fill="none" ${ink('#fff', 2.2)}/></g>`
    put1('inoven', a.dough ? doughAt(75, 111, a.dough) : '')
    put1(
      'oventop',
      (a.peel >= 0
        ? `<g transform="translate(${f1(lerp(30, 75, a.peel))} ${f1(lerp(120, 111, a.peel))})"><path d="M-42 6L-14 1.5" stroke="#5e3112" stroke-width="5.5" stroke-linecap="round"/><path d="M-42 6L-14 1.5" stroke="#c98546" stroke-width="3.2" stroke-linecap="round"/><path d="M-19 0h34q5 1 5 2.2t-5 2.2h-34z" fill="#dda566" ${ink('#5e3112', 1.3)}/>${doughAt(0, 0, 0.9)}</g>`
        : '') +
        (a.loaf
          ? `<g transform="translate(75 ${f1(111.5 + a.ly)}) scale(${(a.ls * 1.08).toFixed(3)} ${((a.lsy ?? a.ls) * 1.08).toFixed(3)})">${LOAF[a.loaf]}</g>`
          : '') +
        (a.steam
          ? [-9, 0, 9]
              .map(
                (x, i) =>
                  `<path d="M${75 + x} ${f1(86 - a.steam * 8 - (i % 2) * 4)}q4 -4 0 -8t0 -8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity="${(0.9 * (1 - a.steam)).toFixed(2)}"/>`,
              )
              .join('')
          : '') +
        (a.knock
          ? `<g font-family='${PRINT}' font-weight="700" font-size="11" fill="#fff" stroke="#5d2114" stroke-width="2.4" stroke-linejoin="round" paint-order="stroke"><text x="44" y="83" transform="rotate(-10 44 83)">tok</text>${a.knock > 1 ? '<text x="87" y="81" transform="rotate(8 87 81)">tok</text>' : ''}</g>`
          : ''),
    )
  }
  function puffAt(x, y, k = 1) {
    if (calm) return
    const g = el('g', {}, layers.fx),
      t0 = now(),
      mine = run,
      ps = [-1, -0.45, 0.1, 0.6, 1].map((a) => ({
        c: el('circle', { r: 3 * k, fill: '#fff' }, g),
        a,
      }))
    const f = () => {
      const t = (now() - t0) / 480
      if (t >= 1 || mine !== run) {
        g.remove()
        return
      }
      ps.forEach((p) => {
        p.c.setAttribute('cx', x + p.a * 16 * k * t)
        p.c.setAttribute('cy', y - (1 - Math.abs(p.a) * 0.6) * 15 * k * Math.sin(t * 2))
        p.c.setAttribute('r', (2.4 + 4 * t) * k)
        p.c.setAttribute('opacity', 0.9 * (1 - t))
      })
      requestAnimationFrame(f)
    }
    f()
  }

  /* ───────── Submit: Ada plays the equation as written ───────── */
  let halted = 0,
    since = 0
  const clock = () => (lesson ? since : now()) - halted // everything waits while a lesson is open (TS-34)
  const STOPPED = Symbol('another round began')
  const tween = (ms, fn, mine = run) =>
    new Promise((ok, no) => {
      if (calm) ms = Math.min(ms, 120)
      const t0 = clock()
      const f = () => {
        if (mine !== run) return no(STOPPED)
        const t = Math.min(1, (clock() - t0) / ms),
          k = calm ? 1 : t // under reduce motion each beat shows its end at once, and nothing travels (BK-111)
        fn(k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k), k)
        pose()
        if (t < 1) requestAnimationFrame(f)
        else ok()
      }
      f()
    })
  async function submit() {
    if (!canSubmit()) return
    lift = null
    refusal = null
    phase = 'bake'
    play('press')
    tools?.show(false)
    const values = eq.values()
    end = finishBatch(st, batch, values)
    st = end.state
    env.save(st) // saved now, so leaving mid-bake keeps it
    const { band } = end,
      proper = band === 'proper'
    scroll = 0
    flow()
    drawWriting()
    drawPiles()
    drawUi()
    drawBubble()
    try {
      A.mood = 'work'
      kick()
      const each = Math.min(480, 3000 / values.length),
        quick = each < 480
      let sofar = frac(0)
      for (const t of eq.terms) {
        // one scoop per value, in the order written
        const key = t.value.pile
        lit.add(t)
        const c = cellOf(t)
        if (!whollyInView(L, c)) scrollTo(c)
        drawWriting()
        A.tool = key
        A.tilt = 0
        const hx = A.hx,
          hy = A.hy,
          arc = hx > -20 ? 8 : -12 // back from the bowl the hand dips, from rest it lifts
        await tween(each * 0.36, (k) => {
          A.look = lerp(A.look, -1, k)
          A.hx = lerp(hx, -74, k)
          A.hy = lerp(hy, 100, k) + Math.sin(k * 3.14) * arc
        })
        A.full = 1
        play('dig')
        puffAt(-80, 103, 0.6)
        await tween(each * 0.36, (k) => {
          A.look = lerp(-1, 0, k)
          A.hx = lerp(-74, 7, k)
          A.hy = lerp(100, 97, k) + Math.sin(k * 3.14) * 8
        })
        await tween(each * 0.28, (k) => {
          A.tilt = -70 * Math.sin(k * 3.14)
          if (k > 0.45 && A.full) {
            A.full = 0
            if (!quick) play('pour')
            sofar = add(sofar, MEASURES[key])
            A.bowl = 0.25 + Math.min(0.75, (sofar.n / sofar.d) * 0.6)
            puffAt(0, 111)
          }
        })
        lit.delete(t)
        drawWriting()
      }
      A.tool = null
      const hx = A.hx,
        hy = A.hy
      await tween(650, (k, t) => {
        A.hx = lerp(hx, 6 + Math.sin(t * 9) * 8, Math.min(1, t * 4))
        A.hy = lerp(hy, 90, Math.min(1, t * 4))
        A.stir = 0.001 + t
      })
      A.stir = 0
      A.bowl = 0
      await tween(200, (k) => {
        A.look = k
        A.hx = lerp(6, -10, k)
        A.hy = lerp(90, 118, k)
      })
      A.peel = 0
      await tween(480, (k) => {
        A.peel = k
        A.hx = lerp(-10, 33, k)
        A.hy = lerp(118, 115, k)
      })
      A.peel = -1
      A.dough = 0.8
      play('oven')
      const grow = { proper: 1.25, flat: 1, pancake: 0.75, tight: 0.95, brick: 0.6 }[band]
      await tween(1000, (k, t) => {
        A.dough = lerp(0.8, grow, k)
        A.glow = 0.35 + 0.6 * Math.sin(t * 3.14)
        A.hx = lerp(33, -30, Math.min(1, t * 3))
        A.hy = lerp(115, 127, Math.min(1, t * 3))
      })
      A.dough = 0
      A.glow = 0.12
      A.loaf = band
      play(band)
      A.mood = proper ? 'glad' : 'hmm'
      A.look = proper ? 0 : 1
      if (band === 'brick') {
        await tween(260, (k, t) => {
          A.ly = -26 * (1 - t * t)
        })
        await tween(200, () => {})
        A.knock = 1
        await tween(200, () => {})
        A.knock = 2
        await tween(300, () => {})
      } else if (band === 'flat')
        await tween(700, (k) => {
          A.ls = 1
          A.lsy = 1.5 - 0.5 * k
        })
      else if (band === 'pancake')
        await tween(500, (k) => {
          A.ls = lerp(0.6, 1, k)
          A.lsy = lerp(2, 1, k)
        })
      else
        await tween(380, (k, t) => {
          A.ls = A.lsy = 1 + 0.25 * Math.sin(t * 3.14)
        })
      phase = 'why'
      wall = st.slate
      relayout(false)
      for (const k of values) {
        jug.push(k)
        drawPanel()
        play('jug', jug.length - 1)
        await tween(320, () => {})
      }
      drawPanel()
      if (end.chalked) play('write')
      if (proper)
        tween(1600, (k, t) => {
          A.steam = t < 1 ? t + 0.001 : 0
        }).catch(() => {})
    } catch (e) {
      if (e !== STOPPED) throw e
    }
  }
  /** BK-36, BK-141: the next round, or this one again. Early on, what was still to come is cut short. */
  function goOn(again) {
    play('press')
    if (dayTurned) {
      dayTurned = false
      again = false
    }
    open(again ? end.again : nextBatch(st, env.random))
    ghostT = now() - 1900
  }

  /* ───────── hands: drag, tap, hold, scroll ───────── */
  const refuse = (t) => {
    refusal = t
    drawBubble()
  }
  const redraw = () => {
    flow()
    drawWriting()
    drawPiles()
    drawUi()
  }
  function target(p) {
    // what is under the finger
    if (inBox(p, M.learn)) return { learn: true }
    if (inBox(p, M.go, 4)) return { go: true }
    if (phase === 'why') {
      if (inBox(p, M.again, 4)) return { again: true }
      if (M.tall) return {}
    }
    for (const q of M.piles)
      if (Math.abs(p.x - q.x) <= M.step / 2 && Math.abs(p.y - q.y) <= 38) return { pile: q }
    if (p.y > M.by - 6 && onBoard(p)) {
      let best = null,
        near = Infinity
      const v = L.view
      for (const c of L.cells) {
        if (!inView(L, c) || (c.scrolls && (p.x < v.x - 4 || p.x > v.r + 4))) continue
        const dx = Math.abs(p.x - c.x) - c.w / 2,
          dy = Math.abs(p.y - c.y)
        if (dx <= 7 && dy <= 32 && dx + dy * 0.02 < near) {
          near = dx + dy * 0.02
          best = c
        }
      }
      const amt = Math.abs(p.x - L.amount.x) <= 27 && Math.abs(p.y - L.amount.y) <= 29
      return {
        board: true,
        cell: best,
        amount: amt,
        row: L.over && Math.abs(p.y - v.y) <= 32 && p.x < v.r + 4,
      }
    }
    if (inBox(p, cardBox())) return { card: true }
    return {}
  }
  const nameOf = (h) =>
    h.pile
      ? PILE_NAME[h.pile.pile]
      : h.cell?.type === 'term' && h.cell.term.value
        ? PILE_NAME[h.cell.term.value.pile]
        : h.cell?.type === 'plus'
          ? PILE_NAME['+']
          : h.amount || h.card
            ? heldWords(amount())
            : null
  const cardBox = () => ({
    x: M.X(-48) - Math.max(24, 13 * M.s),
    y: M.Y(100),
    w: Math.max(48, 26 * M.s),
    h: Math.max(48, 40 * M.s),
  })
  const movable = (c) =>
    c && ((c.type === 'term' && c.term.value) || (c.type === 'plus' && c.plus.origin === 'placed'))
  let holdT = 0
  const capture = (e) => {
    try {
      svg.setPointerCapture(e.pointerId)
    } catch {
      /* a pointer already gone */
    }
  }
  function down(e) {
    if (lesson) return lessonDown(e)
    if (D && (D.mode === 'dead' || (D.mode === 'press' && !Object.keys(D.hit).length))) {
      clearTimeout(holdT)
      D = null
    } // a thumb resting on the scenery
    if (D || e.button > 0) return
    const p = { x: e.clientX, y: e.clientY },
      mouse = e.pointerType === 'mouse'
    D = {
      up: mouse ? 8 : 44,
      aim: mouse ? 4 : 20,
      pid: e.pointerId,
      px: p.x,
      py: p.y,
      sx: p.x,
      sy: p.y,
      t0: now(),
      over: 0,
      mode: 'press',
      hit: target(p),
      stopped: Math.abs(vel) > 0.5,
    }
    vel = 0
    capture(e)
    const name = nameOf(D.hit)
    if (name && phase === 'build') {
      const d = D
      holdT = setTimeout(() => {
        if (D === d && d.mode === 'press') {
          d.held = true
          showTip(
            name,
            d.hit.pile ?? (d.hit.card ? { x: M.X(-48), y: M.Y(112) } : (d.hit.cell ?? L.amount)),
          )
        }
      }, 500)
    }
    e.preventDefault()
  }
  function move(e) {
    if (!D || e.pointerId !== D.pid) return
    const dx = e.clientX - D.sx,
      dy = e.clientY - D.sy,
      was = D.px
    D.px = e.clientX
    D.py = e.clientY
    if (D.mode === 'press' && Math.hypot(dx, dy) > 7) {
      clearTimeout(holdT)
      hideTip()
      const { pile, cell, row } = D.hit
      if (phase !== 'build') D.mode = 'dead'
      else if (row && !(movable(cell) && (now() - D.t0 > 150 || (dy < 0 && -dy > Math.abs(dx)))))
        D.mode = 'scroll' // EQ-24a
      else if (pile) grab(pile.pile, 'pile', pile)
      else if (movable(cell)) grab(cell.plus ? '+' : cell.term.value.pile, 'placed', cell)
      else D.mode = 'dead'
    }
    if (D.mode === 'drag') {
      const a = hot()
      D.hot = !!a
      moveCard()
      const k = a ? a.term.id + ':' + (a.side ?? 0) : ''
      if (k !== D.was) {
        D.was = k
        if (k) hover()
        drawWriting()
        D.over = a?.side ? Math.max(0, a.y - V.fake[0].y) : 0
      }
    }
    if (D.mode === 'scroll') {
      scroll = clamp(scroll - (D.px - was), 0, L.max)
      vel = -(D.px - was)
      D.vt = now()
      flow()
      drawWriting(true)
    }
  }
  function grab(pile, from, at) {
    lift = null
    refusal = null
    touched = true
    Object.assign(D, { mode: 'drag', pile, from, gx: at.x - D.sx, gy: at.y - D.sy, g0: now() })
    if (from === 'placed') {
      if (at.plus) {
        D.plus = at.plus
        dim.add(at.plus).add(eq.slotOf(at.plus))
      } else {
        D.term = at.term
        D.valueWas = at.term.value
        at.term.value = null
      }
    }
    play('lift')
    const old = nodes.get('drag')
    if (old) {
      old.el.remove()
      nodes.delete('drag')
    }
    node('drag', 'fly', at.x, at.y, cardSvg(pile), { s: 1.14, fs: from === 'pile' ? 1 : 0.6 })
    moveCard()
    redraw()
    drawBubble()
  }
  function moveCard() {
    const n = nodes.get('drag')
    if (!n) return
    const k = calm ? 1 : clamp((now() - D.g0) / 130, 0, 1)
    n.x = n.tx = D.px + D.gx * (1 - k)
    D.rise = lerp(D.rise ?? D.up, D.hot ? 74 + D.over : D.up, calm ? 1 : 0.3)
    n.y = n.ty = D.py - D.rise * k + D.gy * (1 - k)
    put(n)
  }
  let gone = 0
  function flyAway({ x, y }, melt) {
    const n = nodes.get('drag')
    if (!n) return
    nodes.delete('drag')
    nodes.set('gone' + ++gone, n)
    Object.assign(n, { tx: x, ty: y, ts: melt ? 0.5 : 1, to: melt ? 0 : 1, die: true })
    if (calm) Object.assign(n, { x, y, o: 0 })
    kick()
  }
  /** Writes a value; at the jug's limit Ada says so, and a slot added for it has gone with its + (BK-122). */
  function write(term, pile) {
    if (!eq.write(term, pile)) {
      refuse(JUG_FULL)
      return false
    }
    touched = true
    play('write')
    const c = cellOf(term)
    if (c) puffAt((c.x - M.cx) / M.s, (c.y - M.sy) / M.s, 0.7)
    return true
  }
  /** Writes a + and its slot, or null at the slot limit. */
  function extend(term, side) {
    const slot = eq.extend(term, side)
    if (slot) {
      touched = true
      st = { ...st, plusUsed: true }
      play('write')
    }
    return slot
  }
  function drop() {
    const d = D,
      at = hot(),
      p = probe(),
      stays = d.from === 'placed' && onBoard(p) && !onPiles(p)
    dim.clear()
    let to = null,
      view = null
    if (d.pile !== '+') {
      if (at) {
        if (write(at.term, d.pile)) {
          to = at
          view = at.term
        }
      } else if (stays) {
        d.term.value = d.valueWas
        to = cellOf(d.term)
      }
    } else if (d.from === 'placed') {
      if (stays) to = cellOf(d.plus)
      else eq.removePlus(d.plus)
    } else if (at) {
      const from = V.scroll
      view = extend(at.term, at.side)
      if (view) {
        to = V.fake.find((c) => c.plus) ?? at
        flow()
        scroll = from
      }
    }
    D = null
    flow()
    if (view) reveal(view)
    if (to) flyAway(to, true)
    else {
      flyAway(pileOf(d.pile), false)
      play('back')
    }
    drawWriting()
    drawPiles()
    drawUi()
    keep()
  }
  function up(e) {
    if (lesson) return lessonUp(e)
    if (!D || e.pointerId !== D.pid) return
    clearTimeout(holdT)
    hideTip()
    D.px = e.clientX ?? D.px
    D.py = e.clientY ?? D.py
    if (D.mode === 'drag') return drop()
    if (D.mode === 'scroll') {
      if (now() - (D.vt || 0) > 60) vel = 0
      D = null
      return kick()
    }
    const d = D
    D = null
    if (d.mode === 'press' && !d.held && !d.stopped) tap(d.hit)
    else drawPiles()
  }
  function cancel(e) {
    // the finger was taken away: everything goes back as it was
    if (!D || (e && e.pointerId !== D.pid)) return
    clearTimeout(holdT)
    hideTip()
    const d = D
    D = null
    dim.clear()
    if (d.mode === 'drag') {
      if (d.term) d.term.value = d.valueWas
      flow()
      flyAway(d.from === 'pile' ? pileOf(d.pile) : cellOf(d.term ?? d.plus), d.from !== 'pile')
    }
    drawWriting()
    drawPiles()
    drawUi()
  }
  function tap(h) {
    if (h.learn) return openLesson()
    if (phase === 'why' && (h.go || h.again)) return goOn(!!h.again)
    if (phase !== 'build') return
    if (h.go) return submit()
    if (refusal) {
      refusal = null
      drawBubble()
    }
    if (h.card && !lift) {
      cardShown = !cardShown
      return drawScene()
    }
    if (!lift) {
      if (h.pile) lift = { from: 'pile', pile: h.pile.pile }
      else if (movable(h.cell))
        lift = {
          from: 'placed',
          pile: h.cell.plus ? '+' : h.cell.term.value.pile,
          term: h.cell.term,
          plus: h.cell.plus,
        }
      else return
      if (lift.pile === '+') scroll = Infinity
      touched = true
      play('lift')
      redraw()
      return drawBubble()
    }
    // a card is in hand: this tap says where it goes
    const l = lift,
      c = h.cell
    let view = null
    if (c?.type === 'gap') view = extend(c.term, c.side)
    else if (c?.type === 'term' && l.pile !== '+' && c.term !== l.term && !c.term.value) {
      if (l.term) l.term.value = null
      if (write(c.term, l.pile)) view = c.term
    } else if (h.pile && h.pile.pile !== l.pile && l.from === 'pile') {
      lift = { from: 'pile', pile: h.pile.pile }
      if (lift.pile === '+') scroll = Infinity
      play('lift')
      return redraw()
    } else if (l.from === 'placed' && !h.board) {
      if (l.term) l.term.value = null
      else eq.removePlus(l.plus)
    }
    if (!view && !(l.from === 'placed' && h.board)) play('back')
    lift = null
    flow()
    if (view) reveal(view)
    redraw()
    keep()
  }
  function scrollTo(c) {
    scroll = clamp(scroll + (c.x - (L.view.x + L.view.r) / 2), 0, L.max)
    flow()
  }
  function reveal(term) {
    flow()
    const c = cellOf(term)
    if (c && !whollyInView(L, c)) scrollTo(c)
  }
  let tip = null
  function showTip(t, at) {
    const w = widthOf(t, 16) + 26,
      x = clamp(at.x, M.left + w / 2 + 8, M.right - w / 2 - 8)
    hideTip()
    tip = el('g', { transform: `translate(${x} ${at.y - 62})` }, layers.fly)
    tip.innerHTML = `<rect x="${-w / 2}" y="-17" width="${w}" height="34" rx="12" fill="#3a2118"/><text y="5.5" text-anchor="middle" font-family='${PRINT}' font-weight="500" font-size="16" fill="#fff">${t}</text>`
  }
  function hideTip() {
    tip?.remove()
    tip = null
  }

  /* ───────── the lessons: optional, over everything, and the round waits underneath ───────── */
  let swipe = null
  function showPage(book, page) {
    lesson = { book, page, t0: now(), buttons: {} }
    const t = plain(LESSONS[book][page])
    if (say.textContent !== t) say.textContent = t
    drawLesson()
    drawKeys()
    kick()
  }
  function openLesson() {
    play('lift')
    cancel()
    since = now()
    topBar(true)
    showPage(0, 0)
  }
  function closeLesson() {
    play('back')
    halted += now() - since
    lesson = null
    swipe = null
    layers.lesson.replaceChildren()
    topBar()
    ghostT = now() - 1900
    say.textContent = ''
    drawBubble()
    drawKeys()
    kick()
  }
  function turnPage(d) {
    const { book, page } = lesson,
      n = page + d
    if (n < 0) {
      if (book) {
        play('lift')
        showPage(0, LESSONS[0].length - 1)
      }
      return
    }
    if (n >= LESSONS[book].length) return closeLesson()
    play('lift')
    showPage(book, n)
  }
  function lessonDown(e) {
    if (e.button > 0) return
    swipe = { pid: e.pointerId, x: e.clientX, y: e.clientY }
    capture(e)
    e.preventDefault()
  }
  function lessonUp(e) {
    if (!swipe || e.pointerId !== swipe.pid) return
    const dx = e.clientX - swipe.x,
      dy = e.clientY - swipe.y,
      { buttons, book, page } = lesson
    swipe = null
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx > 0 || page < LESSONS[book].length - 1) turnPage(dx < 0 ? 1 : -1)
      return
    }
    if (Math.hypot(dx, dy) > 14) return
    const p = { x: e.clientX, y: e.clientY },
      on = (k) => buttons[k] && inBox(p, buttons[k], 4)
    if (on('close')) closeLesson()
    else if (on('turn')) turnPage(1)
    else if (on('back')) turnPage(-1)
    else if (on('more')) {
      play('lift')
      showPage(1, 0)
    }
  }
  function drawLesson() {
    if (!lesson) return
    const { svg: html, buttons } = lessonPage(lesson, now() - lesson.t0, M, calm)
    lesson.buttons = buttons
    layers.lesson.innerHTML = html
  }
  addEventListener('keydown', (e) => {
    if (!lesson) return
    if (e.key === 'ArrowRight' && lesson.page < LESSONS[lesson.book].length - 1) turnPage(1)
    else if (e.key === 'ArrowLeft') turnPage(-1)
  })

  /* ───────── the ghost card that shows the first move (BK-130) ───────── */
  let ghostT = 0,
    ghost = null
  function ghostFor() {
    if (phase !== 'build' || lift) return null
    if (!st.met.length && scalarPiles(round()).length === 1 && !touched) return 'measure'
    return round().piles.includes('+') && !st.plusUsed && eq.terms.some((t) => t.value)
      ? 'plus'
      : null
  }
  function ghostStep(t) {
    const want = D ? null : ghostFor(),
      plus = want === 'plus',
      from = want && pileOf(plus ? '+' : round().piles[0]),
      to =
        want &&
        (plus
          ? cellOf(eq.terms.find((x) => x.value))
          : L.cells.find((c) => c.type === 'term' && !c.term.value))
    if (!from || !to) {
      ghost?.remove()
      ghost = null
      return false
    }
    if (!ghost) {
      ghost = el('g', {}, layers.fly)
      if (!calm) ghost.innerHTML = cardSvg(plus ? '+' : round().piles[0])
    }
    const x = to.x + (plus ? TERM / 2 : 0)
    if (calm) {
      const y = Math.min(from.y, to.y) - 44
      ghost.innerHTML = `<path d="M${from.x} ${from.y - 34}Q${(from.x + x) / 2} ${y - 26} ${x} ${to.y - 38}" fill="none" stroke="#ffe07a" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 11"/><path d="M${x - 9} ${to.y - 44}l9 12l9 -12z" fill="#ffe07a"/>`
      return false
    }
    const k = ((t - ghostT) % 3000) / 3000,
      q = clamp((k - 0.6) / 0.3, 0, 1),
      z = q * q * (3 - 2 * q)
    ghost.setAttribute(
      'transform',
      `translate(${lerp(from.x, x, z)} ${lerp(from.y, to.y, z) - Math.sin(z * 3.14) * 34})`,
    )
    ghost.setAttribute('opacity', k < 0.6 ? 0 : 0.62 * Math.min(1, (1 - k) * 12, (k - 0.6) * 20))
    return true
  }

  /* ───────── one clock for everything that eases ───────── */
  let running = false,
    last = 0
  function kick() {
    if (!running) {
      running = true
      last = now()
      requestAnimationFrame(tick)
    }
  }
  function tick() {
    const t = now(),
      dt = Math.min(50, t - last)
    last = t
    let busy = false
    const k = calm ? 1 : 1 - Math.exp(-dt * 0.019)
    for (const [key, n] of nodes) {
      if (key === 'drag') {
        n.s = lerp(n.s, n.ts, k)
        if (D && D.mode === 'drag') moveCard()
        else put(n)
        busy = true
        continue
      }
      let far = 0
      for (const [a, b, w] of [
        ['x', 'tx', 1],
        ['y', 'ty', 1],
        ['ox', 'tox', 1],
        ['s', 'ts', 40],
        ['o', 'to', 40],
      ]) {
        const g = n[b] - n[a]
        if (Math.abs(g) * w < 0.4) n[a] = n[b]
        else {
          n[a] += g * k
          far = 1
        }
      }
      if (far) {
        busy = true
        put(n)
      } else {
        put(n)
        if (n.die) {
          n.el.remove()
          nodes.delete(key)
        }
      }
    }
    if (L.over && !D && Math.abs(vel) > 0.3) {
      scroll = clamp(scroll + vel, 0, L.max)
      vel *= 0.94
      flow()
      drawWriting(true)
      busy = true
    }
    if (L.over && D && D.mode === 'drag') {
      const p = probe(),
        v = L.view
      if (Math.abs(p.y - v.y) < 44) {
        const d = p.x < v.x + 34 && p.x > v.x - 30 ? -5 : p.x > v.r - 34 && p.x < v.r + 30 ? 5 : 0,
          q = clamp(scroll + d, 0, L.max)
        if (d && q !== scroll) {
          scroll = q
          flow()
          drawWriting(true)
        }
      }
      busy = true
    }

    if (!lesson && Math.abs(NOD[A.mood] - A.nod) > 0.04) {
      A.nod += (NOD[A.mood] - A.nod) * Math.min(1, dt * 0.007)
      part('head')?.setAttribute('transform', `rotate(${A.nod.toFixed(2)} -3 70)`)
      busy = true
    }
    if (!lesson && ghostStep(t)) busy = true
    if (lesson && t - lesson.t0 < LESSON_MS + 80) {
      drawLesson()
      busy = true
    }
    if (busy) requestAnimationFrame(tick)
    else running = false
  }
  setInterval(() => {
    if (phase === 'bake' || lesson) return
    A.blink = 1
    pose()
    setTimeout(() => {
      A.blink = 0
      pose()
    }, 130)
  }, 3800)

  const on = (t, f, o) => svg.addEventListener(t, f, { signal: scope.signal, ...o })
  on('pointerdown', down)
  on('pointermove', move)
  on('pointerup', up)
  on('pointercancel', (e) => {
    swipe = null
    cancel(e)
  })
  on('lostpointercapture', (e) => {
    if (D && e.pointerId === D.pid) cancel(e)
  })
  on('contextmenu', (e) => e.preventDefault())
  on('touchmove', (e) => e.preventDefault(), { passive: false })
  addEventListener('blur', () => {
    swipe = null
    cancel()
  })
  addEventListener('resize', () => {
    swipe = null
    cancel()
    relayout()
  })
  document.fonts?.ready?.then(() => {
    if (!scope.signal.aborted) relayout()
  })

  const left = st.unfinished
  if (left) open({ round: left.round, fixed: left.fixed, counts: left.counts }, left.written)
  else openNext()
  ghostT = now() - 1000

  return {
    /** GF-22: closes what is open first. True where that was all the step back did. */
    back() {
      if (!lesson) return false
      closeLesson()
      return true
    },
    covered: () => !!lesson,
    /** Back at the front, maybe on a later day. */
    front: newDay,
    /** About to be left or put away: a piece in hand goes back first (EQ-08). */
    rest() {
      cancel()
      if (lift) {
        lift = null
        redraw()
      }
      keep()
    },
    stop() {
      scope.over()
    },
    /** What a test needs to find things. */
    probe: {
      get at() {
        return {
          M,
          L,
          V,
          phase,
          round: round(),
          state: st,
          end,
          bubble: bubbleBox,
          lesson,
          written: eq.written(),
        }
      },
    },
  }
}
