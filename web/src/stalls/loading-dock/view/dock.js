// Loading Dock on the screen: wheels and a lever under a finger, the crane giving every truck the same, and the lesson
// (specs/stalls/w04-loading-dock.md). Every decision is made in ../logic, where things go is in ./layout.js, which crate goes
// where is in ./crane.js, and how it all looks is in ./paint.js. The game round it is reached only through `env` (GF-28).
import { due, SETTLE } from '../../shared/beats.js'
import { inside, SLIP, TAP, wheelAt } from '../../shared/bench.js'
import { Counter } from '../../shared/counter.ts'
import { makePage } from '../../shared/page.js'
import { letWheelGo, wheelKeys } from '../../shared/wheel-keys.js'
import {
  boardOf,
  canLift,
  canSubmit,
  COAL,
  finishJob,
  judge,
  LABEL,
  LESSON,
  NAME,
  newBoard,
  nextJob,
  OPENING,
  plain,
  pull,
  RESULT,
  sentEarly,
  shared,
  spent,
  started,
  startVisit,
  teaches,
  TOO_MANY,
  turnTo,
  WHEEL,
  WHEELS,
  withUnfinished,
  WRITE,
} from '../logic/index.ts'
import { bumped, BREATH, BUMP, HANG, HOLD, LINGER, over, reasons, RIGHT, SHORT } from './beats.js'
import { rig } from './crane.js'
import { measure, pulled } from './layout.js'
import { drawLesson } from './lesson.js'
import { drawBench, drawDock, drawRoom, handPull } from './paint.js'

/** The lever goes off when it is this far down, and then swings back up by itself. */
const FIRES = 0.8
const SPRING = 380
/** How long new trucks take to back in, and the crates to be set down. It holds nothing up. */
const ARRIVE = 850
/** How long a wheel that was tapped too soon gives a little. */
const NUDGE = 300
/** How long Mary's words take to go once the player goes on. */
const FADE = 150
/** LD-16: how long the player does nothing before the small hand comes back, and before it shows Submit. */
const IDLE = 1800
const LOOK = 600
/** The four notes the trucks toot: do, mi, so and do again. */
const TUNE = [0, 2, 4, 7]

export function makeDock(host, env) {
  const { calm } = env
  const play = (k, x) => env.play(k, x)
  const page = makePage(host, env, {
    measure: layOut,
    paint,
    step,
    keys: keyList,
    down,
    move: moveTo,
    up,
    lost: (e) => D && e.pointerId === D.id && cancel(),
    cancel,
    lesson: { pages: LESSON, draw: drawLesson, plain, label: LABEL },
  })
  const { tell, clock, again, drawKeys, focused, focusOn } = page

  /* ───────── the round ───────── */
  // st: what the stall keeps. job: the round on the dock. board: what has been lifted. end: how it came out.
  let visit = startVisit(env.state, env.day()),
    st = visit.state,
    job,
    board,
    counter,
    end = null,
    dayTurned = false
  let phase = 'set', // then 'lift', while the crane works, and in the end 'show'
    began = 0, // when the last lift, or what came of Submit, began, by the round's own clock
    // The last lift: the board before it, where its crates are at any moment, when it began, and when the wheels and the
    // lever are free again. It is still here while the empty hooks go home, which holds nothing up.
    crane = null,
    soon = [], // LD-19: what was tapped while the crane worked, { at, turn }: a turn of a wheel, or null for the lever
    ending = null, // LD-08: when the round ends by itself
    events = [],
    landed = -Infinity, // when the numbers last changed
    line = null, // what Mary says while the round goes on: { kind, text, from, to }
    hopped = -Infinity, // when the crates that are left began to hop
    seen = '' // what of the docket is drawn
  let touched = false,
    faded = 0,
    arrived = 0, // when the trucks began to back in
    sprung = null, // the lever, let go: { from, t0 }
    given = { wheel: null, t0: -Infinity }, // a wheel tapped before it is free
    moved = 0, // when the player last did something, and whether anything has been done since the wheels were free
    fresh = true,
    hinting = false
  // M: the window measured. D: the finger.
  let M,
    D = null

  /** GF-10, GF-11: what is on the dock now is kept at every change. A lift is kept the moment the lever is pulled. */
  function keep() {
    env.save(phase === 'show' ? st : withUnfinished(st, job, board))
  }
  function open(next, left = null, come = true) {
    job = next
    board = left ?? newBoard(next.round)
    counter = new Counter(WHEELS[next.round.level], board.set, calm)
    end = crane = line = ending = null
    phase = 'set'
    soon = []
    began = moved = clock()
    fresh = true
    events = []
    D = sprung = null
    landed = hopped = given.t0 = -Infinity
    touched = started(job, board)
    faded = 0
    arrived = come && !calm ? clock() : -Infinity
    if (spent(board)) ending = clock() + BREATH
    if (touched) tell(NAME.now(board.each, board.left, board.coal))
    else tell(`${OPENING}. ${NAME.job(board.load, board.coal)}`)
    page.relayout()
    keep()
  }
  const openNext = () => open(nextJob(st, env.random))
  /** CW-24, LD-05: the wheels and the lever are the player's, from the moment the crates of a lift are down. */
  const turns = () => phase === 'set' && ending === null
  /** BK-81: the game came back to the front on a later day than this visit's. */
  function newDay() {
    const v = startVisit(st, env.day())
    if (v.state === st) return
    visit = v
    st = v.state
    if (v.later && phase !== 'show') {
      cancel()
      openNext()
      return
    }
    dayTurned = v.later
    keep()
  }
  function layOut(window) {
    M = measure(window, job.round, phase === 'show')
    if (crane) crane.rig = rig(M, crane.before, crane.lift)
    return M
  }

  /* ───────── drawing ───────── */
  /**
   * LD-16: what the small hand shows on the first round ever: the lever; then, while there is more to share, a wheel and the
   * lever again; and Submit once there isn't. It comes back when the player has done nothing for a while.
   */
  function showing() {
    if (!teaches(job) || !turns() || D) return null
    const done = shared(board)
    if (done && board.set) return null
    const t = clock() - moved - (fresh ? (done ? LOOK : 0) : IDLE)
    return t < 0 ? null : { move: done ? 'submit' : board.set ? 'lever' : 'wheel', t }
  }
  function lever(how) {
    const live = turns() && canLift(board),
      t = clock()
    let k = 0
    if (D?.hit.lever) k = D.k
    else if (sprung) {
      // A tap throws it down first.
      const u = (t - sprung.t0) / SPRING
      k =
        sprung.tap && u < 0.25 ? u * 4 : Math.max(0, 1 - Math.max(0, u - 0.25) / 0.75) * sprung.from
    } else if (how?.move === 'lever' && !calm) k = handPull(how.t)
    return { k, live, held: !!D?.hit.lever }
  }
  /** Everything a picture is drawn from (./paint.js). */
  function scene() {
    const t = clock() - began,
      how = showing(),
      working = phase === 'lift'
    let now = null,
      through = false
    if (working) {
      const { beat } = crane.rig,
        since = clock() - crane.t0 - (beat.land ?? beat.jerk)
      through = beat.through
      now = { done: since >= 0, strike: calm ? 1 : Math.min(1, Math.max(0, (since - 150) / 300)) }
    }
    // Until the crates are down, the platform and the trucks are as they were, and so is every number.
    const { each, left } = working && !(now.done && through) ? crane.before : board
    let said = null
    if (phase === 'show') {
      const right = end.result.outcome === 'right',
        { written, lit } = reasons(t, right ? RIGHT : SHORT, calm)
      if (written)
        said = {
          right,
          written,
          lit,
          lifts: board.lifts.filter((l) => l.through).map((l) => l.each),
        }
    }
    const u = (clock() - given.t0) / NUDGE,
      give = calm || u >= 1 ? 0 : 0.17 * Math.sin(u * 15) * (1 - u),
      says = line && clock() >= line.from && clock() < line.to ? line : null
    return {
      phase,
      open: turns(),
      t,
      calm,
      board: { ...board, each, left },
      counter,
      coal: board.coal,
      coalAll: COAL[job.round.level],
      give:
        u < 1
          ? { wheel: given.wheel, by: give }
          : how?.move === 'wheel' && !calm
            ? { wheel: null, by: 0.42 * handPull(how.t) }
            : null,
      ready: turns() && submits(),
      pressed: D?.hit.press ?? null,
      lever: lever(how),
      lift: crane && { rig: crane.rig, t: clock() - crane.t0, working },
      now,
      said,
      arrive: calm ? 1 : Math.min(1, (clock() - arrived) / ARRIVE),
      bump: calm ? 0 : bumped(clock() - landed),
      since: calm ? Infinity : clock() - landed,
      hop: calm ? Infinity : clock() - hopped,
      result: end?.result ?? null,
      words:
        phase === 'show'
          ? { text: end.result.line, kind: end.result.outcome }
          : says
            ? { text: says.text, kind: says.kind }
            : !touched || faded > 0
              ? { text: OPENING, kind: 'opening' }
              : null,
      fade: says
        ? calm
          ? 1
          : Math.min(1, (says.to - clock()) / FADE)
        : touched && phase !== 'show'
          ? faded
          : 1,
      how,
      blink: page.blink,
    }
  }
  function paint(old, { room, work, live }) {
    const S = scene(),
      is = `${S.now?.done}/${S.now?.strike}/${S.said?.written}/${S.said?.lit}/${S.lever.k}/${S.give?.by}/${S.ready}`
    if (is !== seen) {
      seen = is
      old.work = true
    }
    if (old.room) drawRoom(room, M)
    if (old.work) {
      work.clearRect(0, 0, M.W, M.H)
      drawBench(work, M, S)
    }
    if (old.live) {
      live.clearRect(0, 0, M.W, M.H)
      drawDock(live, M, S)
    }
  }

  /* ───────── one clock for everything that moves ───────── */
  /** Moves what moves. True while there is more. */
  function step(ms) {
    let busy = false
    const moving = (what) => {
        again(what)
        busy = true
      },
      t = clock()
    if (counter.step(ms)) moving('work')
    if (touched && faded > 0) {
      faded = Math.max(0, faded - ms / 300)
      moving('live')
    }
    if (sprung) {
      if (calm || t - sprung.t0 >= SPRING) sprung = null
      moving('work')
    }
    if (t - given.t0 < NUDGE + 60) moving('work')
    if (t - arrived < ARRIVE + 60 || t - landed < BUMP * 2) moving('live')
    if (t - hopped < SHORT.hop + SHORT.hops + 460) moving('live')
    if (line) {
      if (t >= line.to) line = null
      moving('live')
    }
    // LD-16: the hand moves, or it comes in a while.
    if (teaches(job) && turns() && !D) {
      const hint = !!showing()
      if ((hint && !calm) || hint !== hinting) moving('live')
      hinting = hint
      busy = busy || !hint
    }
    return playOut() || busy
  }
  /** After the lever or Submit: the sounds as their moments come, and on to what follows. True while there is more to move. */
  function playOut() {
    for (const { effect, step: note } of due(events, clock() - began)) play(effect, note)
    if (phase === 'lift' && clock() - crane.t0 >= crane.free) setFree()
    if (phase !== 'lift' && crane && clock() - crane.t0 >= crane.rig.beat.total) crane = null
    if (ending !== null && clock() >= ending) finish()
    const more =
      phase === 'show'
        ? clock() - began < over(end.result.outcome, board.load.trucks) + 80
        : phase === 'lift' || !!crane || ending !== null || events.length > 0
    if (more) again('live')
    return more
  }

  /* ───────── the lever (LD-02) ───────── */
  /** `first`: it was Submit that lifts, because a number was waiting (LD-07). */
  function pullLever({ tap = true, first = false } = {}) {
    if (phase === 'lift') return later(null)
    if (!turns() || !canLift(board)) return
    const before = board,
      low = crane ? crane.rig.hookAt(0, clock() - crane.t0).y - M.rest : 0
    begin()
    board = pull(board)
    const now = board.lifts.at(-1)
    sprung = { from: 1, t0: clock() - (tap ? 0 : SPRING / 4), tap }
    arrived = hopped = -Infinity
    phase = 'lift'
    began = clock()
    crane = { before, lift: now, rig: rig(M, before, now, low), t0: began }
    const { beat, amounts } = crane.rig
    // LD-44: under reduce motion a lift that went through is simply done, and one that ran short shows where it stopped, for as
    // long as it does with motion.
    crane.free = !calm ? beat.free : now.through ? beat.land + 120 : beat.jerk + HANG
    const { t0, free } = crane,
      shows = beat.land ?? beat.jerk
    if (calm) began = crane.t0 = t0 - shows
    if (now.through) landed = crane.t0 + shows
    else
      line = { kind: 'many', text: TOO_MANY, from: crane.t0 + shows, to: crane.t0 + free + LINGER }
    play('button')
    events = []
    if (!calm) {
      events.push({ at: 80, effect: 'dig' })
      if (beat.opens) events.push({ at: 40, effect: 'slide' })
      let heard = -Infinity
      amounts.forEach((n, i) => {
        const at = beat.fill(i) + 210
        if (!n || at - heard < 85) return
        heard = at
        events.push({ at, effect: 'clack' })
      })
      if (now.through)
        events.push(
          { at: beat.down, effect: 'creak' },
          { at: beat.land, effect: 'thump' },
          { at: beat.land + 130, effect: 'write' },
        )
      else
        events.push(
          { at: beat.jerk, effect: 'wobble' },
          { at: beat.jerk + 260, effect: 'write' },
          { at: beat.back, effect: 'back' },
        )
      events.sort((a, b) => a.at - b.at)
    } else events.push({ at: shows, effect: now.through ? 'thump' : 'wobble' })
    keep()
    tell(
      now.through
        ? NAME.lifted(board.each, board.left, board.coal, first)
        : NAME.tooMany(board.load, now.each, board.left, board.coal),
    )
    drawKeys()
    again('work', 'live')
  }
  /** The crates are down, or back: the wheels go to 0, the next line opens, and what was tapped meanwhile is done, in turn. */
  function setFree() {
    const at = focused(),
      { through, jerk } = crane.rig.beat
    // LD-19: what was tapped before anyone could see that it ran short was meant for a lift that went through.
    if (!through) soon = soon.filter((tap) => tap.at >= crane.t0 + jerk)
    // Only hooks that are down have a way to go.
    if (calm || !through) crane = null
    phase = 'set'
    fresh = true
    moved = clock()
    counter.show(board.set)
    if (spent(board)) ending = clock() + BREATH
    drawKeys()
    again('work', 'live')
    let turned = false
    while (soon.length && turns()) {
      const { turn } = soon.shift()
      if (turn) turn()
      if (turn ? !soon.length : turned) set()
      turned = !!turn
      if (!turn) pullLever()
      else if (!soon.length) sayNumber()
    }
    // Where the keys were on something that can't be pressed now, they go to what comes next.
    if (!turns()) return
    if (!board.coal && at && at !== 'learn') focusOn('go')
    else if ((at === 'lever' && !canLift(board)) || (at === 'go' && !submits())) focusOn('wheel-0')
  }
  /** LD-19: a tap while the crane works is done as soon as it is free, in its turn. With no coal left there is nothing to set. */
  function later(turn, wheel = null) {
    if (!board.coal) return
    soon.push({ at: clock(), turn })
    given = { wheel, t0: clock() }
    play('tick')
    again('work')
  }

  /* ───────── Submit: the trucks may go (LD-07) ───────── */
  /** LD-16: the teaching round's trucks wait until there is no more to share. */
  const submits = () => canSubmit(board, teaches(job))
  function submit() {
    if (!turns() || !submits()) return
    // A number is waiting on the wheels: it was meant to be lifted, so it is, and the trucks wait for the next press.
    if (canLift(board)) return pullLever({ first: true })
    if (judge(board).outcome === 'right') return finish()
    // LD-22: too soon. Mary holds the trucks, it is a miss, and the round goes on from where it is.
    play('press')
    ;({ state: st, job } = sentEarly(st, job))
    begin()
    const t = clock()
    line = { kind: 'short', text: RESULT.short, from: t, to: t + HOLD }
    hopped = t
    began = t
    events = calm
      ? [{ at: 0, effect: 'flat' }]
      : [
          { at: 0, effect: 'flat' },
          { at: SHORT.hop + 380, effect: 'hop' },
          { at: SHORT.hop + 1140, effect: 'hop' },
        ]
    keep()
    tell(`${RESULT.short} ${NAME.sent(board.each, board.left)}`)
    again('work', 'live')
  }
  /** §4: the round is over: sent off right, or with no coal for what is left. */
  function finish() {
    const at = focused()
    if (ending === null) play('press')
    end = finishJob(st, job, board)
    st = end.state
    begin()
    faded = 0
    ending = line = null
    hopped = -Infinity
    phase = 'show'
    began = clock()
    const { result } = end,
      { load } = board
    if (result.outcome === 'right') {
      events = TUNE.map((note, i) => ({
        at: RIGHT.toot + i * RIGHT.note,
        effect: 'jug',
        step: note,
      }))
      for (let i = 0; i < RIGHT.lines; i++)
        events.push({ at: RIGHT.why + i * RIGHT.line, effect: 'write' })
      events.push({ at: RIGHT.roll, effect: 'windup' })
      if (load.trucks > 4) events.push({ at: RIGHT.roll + 520, effect: 'windup' })
      if (calm) events = [{ at: 0, effect: 'proper' }]
    } else {
      hopped = clock()
      events = [{ at: 0, effect: 'flat' }]
      if (!calm) {
        for (const at of [380, 1140]) events.push({ at: SHORT.hop + at, effect: 'hop' })
        for (let i = 0; i < SHORT.lines; i++)
          events.push({ at: SHORT.why + i * SHORT.line, effect: 'write' })
      }
    }
    events.sort((a, b) => a.at - b.at)
    tell(
      [
        result.line,
        NAME.sent(board.each, board.left),
        result.outcome === 'right'
          ? WRITE.answer(load, board.each, board.left)
          : WRITE.shared(load, board.each, board.left),
      ].join(' '),
    )
    env.save(st) // now, so leaving while the trucks toot keeps it
    D = null
    page.relayout()
    if (at && at !== 'learn') focusOn('go')
  }
  /** LD-09: the next load, or this one again. What was still to come is cut short. */
  function goOn(same) {
    const byKey = ['go', 'again'].includes(focused())
    play('press')
    const next = same && !dayTurned ? end.again : nextJob(st, env.random)
    dayTurned = false
    open(next)
    if (byKey) focusOn('wheel-0')
  }
  /** WF-11: one more tap on Submit, just as it turns into something else. */
  const tooSoon = () => phase === 'show' && clock() - began < SETTLE

  /* ───────── the player's moves ───────── */
  /** What Mary says goes at the first touch, once the player can do something. */
  function hush() {
    if (line && turns()) line.to = Math.min(line.to, clock() + (calm ? 0 : FADE))
  }
  /** The round goes on: what Mary says and the opening line fade, and the small hand goes. */
  function begin() {
    fresh = false
    moved = clock()
    hush()
    if (touched) return
    touched = true
    faded = calm ? 0 : 1
  }
  /** What is on the wheels is written as they turn. */
  function set() {
    if (!turns()) return
    const next = turnTo(board, counter.number)
    if (next !== board) {
      play('peg')
      board = next
      keep()
      drawKeys()
    }
    begin()
    again('work', 'live')
  }
  const sayNumber = () => tell(NAME.number(counter.number))

  /* ───────── a finger ───────── */
  function target(p) {
    if (inside(p, M.learn, 2)) return { press: 'learn' }
    if (inside(p, M.go, 4)) return phase === 'show' || turns() ? { press: 'go' } : {}
    if (phase === 'show' && inside(p, M.again, 2)) return { press: 'again' }
    if (phase === 'show' || !board.coal) return {}
    if (inside(p, M.lever, 4))
      return phase === 'lift' ? { later: 'lever' } : canLift(board) ? { lever: true } : {}
    const on = wheelAt(M.counter, p)
    return !on ? {} : turns() ? on : { later: on }
  }
  const resting = ({ press, lever: on, wheel, later }) =>
    !press && !on && !later && wheel === undefined
  function down(e) {
    // A thumb that only holds the phone stops nobody.
    if ((D && !resting(D.hit)) || e.button > 0) return
    const p = { x: e.clientX, y: e.clientY }
    D = { id: e.pointerId, start: p, hit: target(p), far: false, most: 0, k: 0 }
    if (['go', 'again'].includes(D.hit.press) && tooSoon()) D.hit = {}
    page.hold(e)
    hush()
    take()
    again('work', 'live')
  }
  function take() {
    if (D.hit.wheel !== undefined) counter.grab(D.hit.wheel)
    if (D.hit.lever) play('lift')
  }
  /** A finger that came a moment too soon has what it is on once that is free, from where it is now. */
  function ripe(p) {
    const { later: on } = D.hit
    if (!on || !turns()) return
    const hit = on !== 'lever' ? on : canLift(board) ? { lever: true } : {}
    D = { ...D, start: p, far: false, most: 0, hit }
    take()
  }
  function moveTo(e) {
    if (!D || e.pointerId !== D.id) return
    ripe({ x: e.clientX, y: e.clientY })
    const dx = e.clientX - D.start.x,
      dy = e.clientY - D.start.y
    D.most = Math.max(D.most, Math.hypot(dx, dy))
    if (D.most > TAP) D.far = true
    if (!D.far) return
    if (D.hit.wheel !== undefined) {
      if (counter.drag(dy / M.counter.pitch)) D.turned = true
      set()
    }
    if (D.hit.later === 'lever' && pulled(M, dy) >= FIRES) {
      D = null
      return later(null)
    }
    if (D.hit.lever) {
      D.k = pulled(M, dy)
      again('work')
      if (D.k >= FIRES) {
        D = null
        pullLever({ tap: false })
      }
    }
  }
  function up(e) {
    if (!D || e.pointerId !== D.id) return
    const p = { x: e.clientX, y: e.clientY }
    if (D.most <= SLIP) ripe(p)
    const { hit, far, most, k } = D
    if (hit.wheel !== undefined) {
      letWheelGo(counter, D)
      D = null
      set()
      return sayNumber()
    }
    D = null
    again('work', 'live')
    if (hit.later) {
      if (most > SLIP) return
      const { wheel, by } = hit.later
      return hit.later === 'lever' ? later(null) : later(() => counter.turn(wheel, by), wheel)
    }
    if (hit.lever) {
      // A tap pulls it, one that slid a little too. Let go halfway, it swings back and nothing is lifted.
      if (most <= SLIP && inside(p, M.lever, SLIP)) return pullLever()
      sprung = { from: k, t0: clock() - SPRING / 4, tap: false }
      return play('back')
    }
    if (!hit.press || (far && target(p).press !== hit.press)) return
    if (hit.press === 'learn') page.openLesson()
    else if (hit.press === 'again') goOn(true)
    else if (phase === 'show') goOn(false)
    else submit()
  }
  /** The finger was taken away: everything is as it was. */
  function cancel() {
    if (!D) return
    if (D.hit.wheel !== undefined) {
      counter.release()
      set()
    }
    if (D.hit.lever && D.k) sprung = { from: D.k, t0: clock() - SPRING / 4, tap: false }
    D = null
    again('work', 'live')
  }

  /* ───────── the same moves from a keyboard (LD-05, CW-03, GF-31) ───────── */
  function keyList(put) {
    put('learn', LABEL.learnHow, M.learn, page.openLesson)
    if (phase === 'show') {
      const act = (same) => () => tooSoon() || goOn(same)
      put('go', LABEL.next, M.go, act(false))
      put('again', LABEL.again, M.again, act(true))
      return
    }
    // While the crane works nothing here does anything, but nothing goes, so the focus stays where it is.
    const waits = !turns()
    wheelKeys(put, page, counter, {
      names: WHEEL,
      name: NAME.wheel,
      waits,
      early: (i, turn) => later(turn, i),
      off: !board.coal && !waits,
      turned() {
        set()
        sayNumber()
      },
      // LD-05: the space bar is the lever's, wherever the keys are.
      key(e) {
        if (e.key !== ' ') return false
        e.preventDefault()
        if (!e.repeat) pullLever()
        return true
      },
    })
    put('lever', NAME.lever(board.set), M.lever, () => pullLever(), {
      waits,
      off: !canLift(board) && !waits,
    })
    put('go', LABEL.submit, M.go, submit, { waits, off: !submits() && !waits })
  }

  // The space bar pulls the lever from a wheel too, so it must not turn the wheel as it comes up, and it does with the keys on
  // nothing at all.
  page.scope.document
    .getElementById('keys')
    .addEventListener(
      'keyup',
      (e) => e.key === ' ' && focused()?.startsWith('wheel') && e.preventDefault(),
      { signal: page.scope.signal },
    )
  page.scope.addEventListener('keydown', (e) => {
    const { activeElement: at, body } = page.scope.page
    if (e.key !== ' ' || e.repeat || (at && at !== body) || page.game.covered()) return
    e.preventDefault()
    pullLever()
  })

  const jobOf = ({ round, first, counts, missed }) => ({ round, first, counts, missed })
  const left = st.unfinished,
    was = left && boardOf(left)
  if (was) open(jobOf(left), was, false)
  else openNext()
  page.begun()

  return {
    ...page.game,
    /** Back at the front, maybe on a later day. */
    front: newDay,
    /** About to be left or put away: the lever goes back up first. */
    rest() {
      cancel()
      keep()
    },
  }
}
