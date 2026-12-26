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
  canSend,
  COAL,
  finishJob,
  LABEL,
  LESSON,
  NAME,
  newBoard,
  nextJob,
  OPENING,
  plain,
  pull,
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
import { HANG, over, reasons, RIGHT, SHORT } from './beats.js'
import { rig } from './crane.js'
import { measure, pulled } from './layout.js'
import { drawLesson } from './lesson.js'
import { drawBench, drawDock, drawRoom, handPull } from './paint.js'

/** The lever goes off when it is this far down, and then swings back up by itself. */
const FIRES = 0.8
const SPRING = 380
/** How long new trucks take to back in, and the crates to be set down. It holds nothing up. */
const ARRIVE = 850
/** How long the lever wiggles, for someone who sends the trucks with a number still on the wheels, and a wheel that isn't free. */
const NUDGE = 450
/** A tap on a wheel this soon before it is free again counts, as soon as it is. */
const EARLY = 400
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
    began = 0, // when this phase began, by the round's own clock
    // The pull the crane is at: the board before it, where every crate is, and when the wheels are free again and it is over.
    lift = null,
    free = false, // the crates are down, so the wheels turn for the next lift while the hooks are still on their way
    soon = [], // the turns that came just before that
    queued = false, // the lever was pulled just before the hooks were home
    events = [],
    seen = '' // what of the docket is drawn
  let touched = false,
    turned = false, // the wheels, since the first lift
    faded = 0,
    arrived = 0, // when the trucks began to back in
    sprung = null, // the lever, let go: { from, t0 }
    nudged = -Infinity,
    refused = { wheel: null, t0: -Infinity }, // a wheel tapped too long before it is free
    howFrom = 0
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
    end = lift = null
    phase = 'set'
    letGo()
    began = howFrom = clock()
    events = []
    D = sprung = null
    nudged = -Infinity
    touched = started(job, board)
    turned = board.set > 0 && board.lifts.length > 0
    faded = 0
    arrived = come && !calm ? clock() : -Infinity
    if (touched) tell(NAME.now(board.each, board.left, board.coal))
    else tell(`${OPENING}. ${NAME.job(board.load, board.coal)}`)
    page.relayout()
    keep()
  }
  const openNext = () => open(nextJob(st, env.random))
  /** Nothing waits for the crane any more. */
  function letGo() {
    free = queued = false
    soon = []
    refused.t0 = -Infinity
  }
  /** CW-24: the wheels set the next lift, from the moment the crates of this one are down. */
  const turns = () => phase === 'set' || free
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
    if (lift) lift.rig = rig(M, lift.before, board.lifts.at(-1))
    return M
  }

  /* ───────── drawing ───────── */
  /** LD-16: what the small hand shows on the first round ever: the lever, and once that has been pulled, a wheel. */
  function showing() {
    if (!teaches(job) || !turns() || D) return null
    const t = clock() - howFrom
    if (!touched) return { move: 'lever', t }
    return board.lifts.length === 1 && !turned ? { move: 'wheel', t } : null
  }
  const wiggle = (u) => (u < 1 ? Math.sin(u * 22) * (1 - u) : 0)
  function lever(how) {
    const live = phase === 'set' && canLift(board),
      t = clock()
    let k = 0
    if (D?.hit.lever) k = D.k
    else if (sprung) {
      // A tap throws it down first.
      const u = (t - sprung.t0) / SPRING
      k =
        sprung.tap && u < 0.25 ? u * 4 : Math.max(0, 1 - Math.max(0, u - 0.25) / 0.75) * sprung.from
    } else if (how?.move === 'lever' && !calm) k = handPull(how.t)
    // LD-44: under reduce motion it stays where it is, and the ring round it is thicker.
    const u = (t - nudged) / NUDGE
    return { k, live, held: !!D?.hit.lever, shake: calm ? 0 : wiggle(u), ring: calm && u < 1 }
  }
  /** Everything a picture is drawn from (./paint.js). */
  function scene() {
    const t = clock() - began,
      how = showing()
    let now = null,
      on = board,
      short = false
    if (lift) {
      const { beat } = lift.rig,
        seen = beat.through ? beat.land : beat.jerk
      now = { done: t >= seen, strike: calm ? 1 : Math.min(1, Math.max(0, (t - seen - 250) / 350)) }
      short = !beat.through && t >= beat.jerk
      // Until the crates are down, the platform and the trucks are as they were.
      on = { ...board, each: lift.before.each, left: lift.before.left }
    }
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
    const u = (clock() - refused.t0) / NUDGE
    return {
      phase,
      open: turns(),
      t,
      calm,
      board: lift && now.done && lift.rig.beat.through ? board : on,
      counter,
      coal: board.coal,
      coalAll: COAL[job.round.level],
      early: u < 1 ? { wheel: refused.wheel, by: calm ? 0 : 0.17 * wiggle(u) } : null,
      ready: phase === 'set' && sendable(),
      pressed: D?.hit.press ?? null,
      lever: lever(how),
      lift: lift && { rig: lift.rig, t, short },
      now,
      said,
      arrive: calm ? 1 : Math.min(1, (clock() - arrived) / ARRIVE),
      result: end?.result ?? null,
      words:
        phase === 'show'
          ? { text: end.result.line }
          : short
            ? { text: TOO_MANY }
            : phase !== 'show' && (!touched || faded > 0)
              ? { text: OPENING, plain: true }
              : null,
      fade: touched && !short && phase !== 'show' ? faded : 1,
      how,
      blink: page.blink,
    }
  }
  function paint(old, { room, work, live }) {
    const S = scene(),
      is = `${S.now?.done}/${S.now?.strike}/${S.said?.written}/${S.said?.lit}/${S.lever.k}/${S.lever.shake}/${S.lever.ring}/${S.early?.by}`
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
    if (t - Math.max(nudged, refused.t0) < NUDGE + 60) moving('work')
    if (t - arrived < ARRIVE + 60) moving('live')
    if (!calm && showing()) moving('live')
    if (phase !== 'set') busy = playOut() || busy
    return busy
  }
  /** After the lever or Submit: the sounds as their moments come, and on to what follows. True while there is more to move. */
  function playOut() {
    const t = clock() - began
    for (const { effect, step: note } of due(events, t)) play(effect, note)
    again('live')
    if (phase === 'lift') {
      if (t >= lift.free && !free) setFree()
      if (t >= lift.over) setDown()
      return true
    }
    return t < over(end.result.outcome, board.load.trucks) + 80
  }

  /* ───────── the lever (LD-02) ───────── */
  function pullLever({ tap = true } = {}) {
    if (!canLift(board)) return
    // The hooks are nearly home: it goes off when they are.
    if (free) queued = true
    if (phase !== 'set') return
    const before = board
    begin()
    board = pull(board)
    const now = board.lifts.at(-1)
    turned = false
    sprung = { from: 1, t0: clock() - (tap ? 0 : SPRING / 4), tap }
    arrived = -Infinity
    phase = 'lift'
    began = clock()
    // Under reduce motion a lift that went through is simply done, and one that ran short shows where it stopped.
    lift = { before, rig: rig(M, before, now) }
    const { beat, amounts } = lift.rig
    // LD-44: under reduce motion only the ends show, and one that ran short is held long enough to be seen.
    lift.over = !calm ? beat.total : now.through ? 120 : beat.jerk + HANG
    lift.free = calm ? lift.over : beat.free
    if (calm && !now.through) began -= beat.jerk
    play('button')
    events = []
    if (!calm) {
      events.push({ at: 110, effect: 'dig' })
      if (beat.opens) events.push({ at: 60, effect: 'slide' })
      let heard = -Infinity
      amounts.forEach((n, i) => {
        const at = beat.fill(i) + 250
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
    } else
      events.push({ at: now.through ? 0 : beat.jerk, effect: now.through ? 'thump' : 'wobble' })
    events.sort((a, b) => a.at - b.at)
    keep()
    tell(
      now.through
        ? NAME.lifted(now.each, board.left, board.coal)
        : NAME.tooMany(board.load, now.each, board.left, board.coal),
    )
    drawKeys()
    again('work', 'live')
  }
  /** The crates are down, or back: the wheels go to 0 and are free, and the next line opens. */
  function setFree() {
    const at = focused()
    free = true
    howFrom = clock()
    counter.show(board.set)
    drawKeys()
    if (at === 'lever' && board.coal) focusOn('wheel-0')
    if (soon.length) {
      for (const turn of soon.splice(0)) turn()
      set()
      sayNumber()
    }
    again('work', 'live')
  }
  /** The hooks are home: the lever works again, and Submit. */
  function setDown() {
    const at = focused(),
      pulled = queued
    phase = 'set'
    lift = null
    letGo()
    events = []
    began = clock()
    drawKeys()
    // Where the keys were on something that can't be pressed now, they go to what comes next.
    if (!board.coal && at && at !== 'learn') focusOn('go')
    else if ((at === 'lever' && !canLift(board)) || (at === 'go' && !board.set && !sendable()))
      focusOn('wheel-0')
    again('work', 'live')
    if (pulled) pullLever()
  }
  /** What was pressed on a wheel that isn't free yet: `turn` counts once it is, or the wheel only gives a little. */
  function early(wheel, turn) {
    if (!board.coal) return
    if (lift.free - (clock() - began) <= EARLY) return soon.push(turn)
    refused = { wheel, t0: clock() }
    play('tick')
    again('work')
  }

  /* ───────── Submit: the trucks may go (LD-07) ───────── */
  /** LD-16: the teaching round's trucks wait until there is no more to share. */
  const sendable = () => canSend(board, teaches(job))
  function submit() {
    if (phase !== 'set') return
    if (!sendable()) {
      // A number is waiting on the wheels: the lever says so.
      if (canLift(board)) {
        nudged = clock()
        play('tick')
        tell(NAME.lever(board.set))
        again('work')
      }
      return
    }
    const byKey = focused() === 'go'
    play('press')
    end = finishJob(st, job, board)
    st = end.state
    begin()
    faded = 0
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
      events = [{ at: 0, effect: 'flat' }]
      if (!calm) {
        for (const at of [640, 1400, 2160]) events.push({ at, effect: 'hop' })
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
    if (byKey) focusOn('go')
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
  /** The round has started: the opening line fades and the small hand goes. */
  function begin() {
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
      turned = true
      queued = false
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
    if (inside(p, M.go, 4)) return phase === 'lift' ? {} : { press: 'go' }
    if (phase === 'show' && inside(p, M.again, 2)) return { press: 'again' }
    if (phase === 'show' || !board.coal) return {}
    if (inside(p, M.lever, 4))
      return !canLift(board) ? {} : phase === 'set' ? { lever: true } : { later: 'lever' }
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
    const { later } = D.hit
    if (later?.by && lift.free - (clock() - began) > EARLY) {
      early(later.wheel)
      D.hit = {}
    }
    take()
    again('work', 'live')
  }
  function take() {
    if (D.hit.wheel !== undefined) counter.grab(D.hit.wheel)
    if (D.hit.lever) play('lift')
  }
  /** A finger that came a moment too soon has what it is on once that is free, from where it is now. */
  function ripe(p) {
    const { later } = D.hit
    if (!later || !(later === 'lever' ? phase === 'set' : turns())) return
    D = { ...D, start: p, far: false, most: 0, hit: later === 'lever' ? { lever: true } : later }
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
      return hit.later === 'lever'
        ? pullLever()
        : early(hit.later.wheel, () => counter.turn(hit.later.wheel, hit.later.by))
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
    const works = phase === 'lift',
      waits = works && !(free && board.coal)
    wheelKeys(put, page, counter, {
      names: WHEEL,
      name: NAME.wheel,
      waits,
      early,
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
      waits: works,
      off: !canLift(board) && !works,
    })
    // LD-07: with a number still on the wheels it only points at the lever, and keeps the focus.
    const half = canLift(board)
    put('go', LABEL.submit, M.go, submit, {
      waits: works || half,
      off: !sendable() && !works && !half,
    })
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

  const left = st.unfinished,
    was = left && boardOf(left)
  if (was) open({ round: left.round, first: left.first, counts: left.counts }, was, false)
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
