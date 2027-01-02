// What a town's pranks are played with, and AST-3R's beep (specs/town-games.md §3.1, TG-32 to TG-39). The town makes one of these
// (./play.js) and every prank of its own gets it as `crew`. A prank is a file in the town's games folder, as ./games.js says, with
// its rules apart, and this beside them:
//
//   const act = crew.act({ id, child, dare, answer, quiet, end })
//     id      the prank's own
//     child, dare   who dares the player, by their short name in the town, and with what (TG-33): dare is what make() was given
//     answer  what the child says to a tap after having dared: () => the words, or nothing for the dare again
//     quiet   seconds left alone after which it ends by itself (TG-36)
//     end     puts away what it put out. It is called once however the act ends, and by then everybody has been given back
//   act.start()  from now on it is under way; again while it is, it only counts as not left alone. act.on says whether it is
//   act.stop()   ends it
//   act.after(secs, f), act.over(secs, f(t from 0 to 1), then), act.each(f(dt))   in the town's own time; they end with the act
//   act.near(x, z, r, { keepers, most })   who is out and about there and free to take part, the nearest first (TG-37)
//   act.take(w)  borrows somebody: they stop where they are until they are given back. act.give(w)
//   act.send(w, [x, z], then, { v, face })   sends somebody it has borrowed
//   act.say(who, text, secs), act.think(who, picture, secs), act.noise(text, [x, y, z], big)   (TG-35). who: somebody, or a place
//   act.tell(text)   tells a screen reader what only a picture shows
//   act.hop(w, high)
//   act.someone(spec, { x, y, z, phi })   one more person, who belongs to the act: { x, y, z, phi, mood, wave, walking, shown, gone() }
//   act.roll([x, z], then)   sends AST-3R there, and does that once it is there
//   crew.inView([x, y, z], margin)   whether that place is on the player's screen, or nearly (CO-1001)
//   crew.tell(text)   tells a screen reader what comes of something by itself, or of a tap that was kept until it could count
//   crew.beeped(f)   f({ x, z }) at every beep: answering true keeps people from taking the beep as one for them
//   crew.asked(id, f)   f(w) when that person is tapped: answering true takes the place of showing their name
const HEARD = 4.6, // how far a beep is heard
  DARE = { near: 5.5, secs: 5, after: 3 }, // after: seconds since anything was last told, so that it talks over nothing
  CHEER = ['Oh!', 'Ha!', 'Oh, hello!', 'Well, hello!'],
  BACK = 'Beep!'

/** What a person's third beep gets (TG-32): every third is answered. */
export const answersBack = (times) => times > 0 && times % 3 === 0

export function makeCrew(env) {
  const {
    calm,
    folk,
    me,
    hero,
    scene,
    R,
    F,
    V,
    layer,
    create,
    onScreen,
    later,
    yaw,
    height,
    tell,
    feel,
    play,
    go,
    silent = () => 9, // for how many seconds nothing has been told
    asleep = false, // in Explore, where nobody dares anybody and AST-3R doesn't beep (TG-09)
  } = env
  const acts = [],
    beeps = [],
    asks = new Map(),
    heard = new Map(),
    words = []
  const TAU = Math.PI * 2,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v))

  /* ───────── words in the air ───────── */
  const put = (kind, what, at, secs, { who = null, picture = false } = {}) => {
    const e = create('div')
    e.className = kind
    if (picture) e.append(what)
    else e.textContent = what
    e.setAttribute('aria-hidden', 'true') // tell says it
    layer.append(e)
    const w = { e, at, left: secs, all: secs, who, size: null }
    words.push(w)
    return w
  }
  const drop = (w) => {
    w.e.remove()
    const i = words.indexOf(w)
    if (i >= 0) words.splice(i, 1)
  }
  const overHead = (who, up) =>
    Array.isArray(who)
      ? () => who
      : () => [who.x, (who.yOff ?? who.y ?? 0) + up * (who.spec?.size ?? 1), who.z]
  const say = (who, text, secs = Math.max(2.4, 1.1 + text.length * 0.065), own) => {
    for (const w of words.filter((w) => w.who === who)) drop(w)
    const w = put('say', text, overHead(who, 2.5), secs, { who })
    w.act = own
    tell(who.spec?.name ? `${who.spec.name}: ${text}` : text)
    return w
  }
  const think = (who, picture, secs, own) => {
    for (const w of words.filter((w) => w.who === who)) drop(w)
    const w = put('think', picture, overHead(who, 2.45), secs, { who, picture: true })
    w.act = own
    return w
  }
  const noise = (text, [x, y, z], big = false, own) => {
    const dx = calm ? 0 : (Math.random() - 0.5) * 1.1,
      w = put(big ? 'noise big' : 'noise', text, (k) => [x + dx, y + (calm ? 0 : k * 1.1), z], 0.95)
    w.act = own
    return w
  }
  /** The place nearest to x, y where a bubble of that size covers none of those that are up: above one of them, or beside it. */
  const room = (x, y, [w, h], placed) => {
    const by = (o) => o.w + w - 12,
      open = ([a, b]) =>
        placed.every((o) => Math.abs(o.x - a) > by(o) - 0.5 || b <= o.y - o.h || b - h >= o.y),
      far = ([a, b]) => Math.hypot(a - x, b - y)
    if (open([x, y])) return [x, y]
    // or above one and beside another
    const xs = [x, ...placed.flatMap((o) => [o.x - by(o), o.x + by(o)])],
      ys = [y, ...placed.map((o) => o.y - o.h)]
    const some = xs
      .filter((a) => a === x || (a >= w && a <= V.W - w))
      .flatMap((a) => ys.filter((b) => b === y || b - h > 8).map((b) => [a, b]))
      .filter(open)
    return some.sort((p, q) => far(p) - far(q))[0] ?? [x, y]
  }
  function wordStep(dt) {
    const placed = []
    for (const w of [...words]) {
      w.left -= dt
      if (w.left <= 0 || w.who?.fig?.visible === false) {
        drop(w)
        continue
      }
      const p = onScreen(...w.at(1 - w.left / w.all))
      let { x, y } = p
      if (w.who) {
        // it keeps to the window, clear of the buttons at the top, and isn't shown for somebody well off the screen
        const off = p.x < -60 || p.x > V.W + 60 || p.y < -40 || p.y > V.H + 160
        w.size ??= [w.e.offsetWidth / 2 + 8, w.e.offsetHeight + 8]
        w.e.style.visibility = off ? 'hidden' : ''
        x = clamp(x, w.size[0], Math.max(w.size[0], V.W - w.size[0]))
        y = clamp(y, w.size[1] + 64, V.H - 12)
        // one that would cover another goes above it or beside it, whichever is nearer
        if (!off) [x, y] = room(x, y, w.size, placed)
        if (!off) placed.push({ x, y, w: w.size[0], h: w.size[1] })
      } else w.e.style.opacity = Math.min(1, w.left * 4)
      w.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`
    }
  }

  /* ───────── the beep ───────── */
  const ring = R.build(
    (() => {
      const k = env.kit()
      k.path(Array.from({ length: 30 }, (_, i) => [Math.cos((i / 30) * TAU), 0, Math.sin((i / 30) * TAU)]), '#2f8f86', 1.7, true) // prettier-ignore
      return k
    })(),
    { cast: false },
  )
  ring.visible = false
  scene.add(ring)
  let ringT = 9
  const out = (w) => w.fig.visible && !w.inside && !w.at // about, and not in a doorway
  const hop = (w, high = w.spec?.chair ? 0.14 : 0.42) => {
    if (calm || w.hopT !== undefined) return
    w.hopT = 0
    w.hopBy = high
    w.hopFrom = w.yOff
  }
  function hopStep(dt) {
    for (const w of folk) {
      if (w.heeds > 0) w.heeds -= dt
      if (w.hopT === undefined) continue
      w.hopT += dt / 0.42
      if (w.hopT < 1) w.yOff = (w.hopFrom ?? w.y) + Math.sin(w.hopT * Math.PI) * w.hopBy
      else {
        w.yOff = w.hopFrom
        delete w.hopT
      }
    }
  }
  /** A tap on AST-3R. */
  function beep() {
    if (asleep) return feel('glad', 1.8)
    play('hello')
    feel('glad', 1.4)
    noise('BEEP', [me.x, me.y + 1.5, me.z], true)
    ringT = 0
    tell('AST-3R beeps.')
    const taken = beeps.map((f) => f({ x: me.x, z: me.z })).some(Boolean)
    if (taken) return
    let n = 0
    for (const w of folk) {
      const d = Math.hypot(w.x - me.x, w.z - me.z)
      if (d > HEARD || !out(w)) continue
      const times = (heard.get(w) ?? 0) + 1,
        first = n++ === 0
      heard.set(w, times)
      later(
        () => {
          if (!out(w)) return
          w.waveT = Math.max(w.waveT, 1.2)
          w.hold = Math.max(w.hold || 0, 1.2)
          w.heeds = 1.2 // looks round at AST-3R, however far
          if (answersBack(times)) {
            say(w, BACK, 1.8)
            play('hello')
            feel('curious', 1.6)
          } else {
            hop(w)
            if (first) say(w, CHEER[Math.floor(Math.random() * CHEER.length)], 1.5)
          }
        },
        0.1 + d * 0.06,
      )
    }
  }

  /* ───────── one prank ───────── */
  function act({ id, child, dare, answer, quiet = 90, end = () => undefined }) {
    let on = false,
      left = 0,
      steps = [],
      waits = []
    const lent = new Map(),
      extras = new Set()
    const kid = child ? folk.find((w) => w.id === child) : null
    const free = (w) => out(w) && !w.busy && !w.lent && w !== kid
    const self = {
      id,
      get on() {
        return on
      },
      start() {
        on = true
        left = quiet
      },
      stop() {
        if (!on && !lent.size && !extras.size && !waits.length && !steps.length) return
        on = false
        steps = []
        waits = []
        for (const w of [...lent.keys()]) self.give(w)
        for (const x of [...extras]) x.gone()
        for (const w of words.filter((w) => w.act === self)) drop(w)
        end()
      },
      after(secs, f) {
        waits.push([secs, f])
      },
      over(secs, f, then) {
        let t = 0
        if (calm) {
          f(1)
          self.after(Math.min(secs, 0.35), () => then?.())
          return
        }
        steps.push((dt) => {
          t = Math.min(1, t + dt / secs)
          f(t)
          if (t < 1) return true
          then?.()
          return false
        })
      },
      each(f) {
        steps.push((dt) => f(dt) !== false)
      },
      near(x, z, r, { keepers = false, most = 99 } = {}) {
        return folk
          .filter((w) => free(w) && (w.plan || keepers) && Math.hypot(w.x - x, w.z - z) <= r)
          .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))
          .slice(0, most)
      },
      take(w) {
        if (lent.has(w)) return true
        if (w.lent || !out(w) || w.busy) return false
        w.faces ??= w.face // how a keeper stands, kept from the first time, when they were at home
        lent.set(w, { plan: w.plan, v: w.v })
        Object.assign(w, { lent: self, plan: null, path: [], then: null, next: null, hold: 0 })
        return true
      },
      give(w) {
        const was = lent.get(w)
        if (!was) return
        lent.delete(w)
        Object.assign(w, {
          lent: null,
          plan: was.plan,
          v: was.v,
          path: [],
          then: null,
          rest: 0.6 + Math.random() * 2.5,
        })
        w.moodT = 0
        if (was.plan) return
        // somebody who keeps a shop stands just where they stood, or others can't pass: the last bit straight, since it may be closer
        // to a wall than anyone walks
        const there = () => w.line([[...w.home]], () => (w.face = w.faces))
        if (Math.hypot(w.x - w.home[0], w.z - w.home[1]) < 0.05) w.face = w.faces
        else {
          w.go([...w.home], there)
          if (!w.path.length) there()
        }
      },
      send(w, to, then, { v, face } = {}) {
        if (!lent.has(w)) return
        if (v) w.v = v
        w.hold = 0
        w.go([...to], () => {
          if (face !== undefined) w.face = face
          then?.()
        })
      },
      say: (who, text, secs) => say(who, text, secs, self),
      think: (who, picture, secs = 4) => think(who, picture, secs, self),
      noise: (text, at, big) => noise(text, at, big, self),
      tell: (text) => tell(text),
      hop,
      someone(spec, at = {}) {
        const fig = F.person(spec),
          w = {
            spec,
            fig,
            x: 0,
            y: 0,
            z: 0,
            phi: 0,
            mood: 'calm',
            wave: false,
            walking: false,
            age: Math.random() * 9,
            step: 0,
            ...at,
          }
        scene.add(fig)
        w.gone = () => {
          extras.delete(w)
          scene.remove(fig)
          fig.traverse((o) => {
            if (o.material?.uniforms?.map) {
              o.material.uniforms.map.value.dispose()
              o.material.dispose()
              o.geometry.dispose()
            }
          })
        }
        Object.defineProperty(w, 'shown', {
          get: () => fig.visible,
          set(v) {
            fig.visible = v
          },
        })
        extras.add(w)
        return w
      },
      roll(to, then) {
        go(to, then)
      },
      tick(dt) {
        for (const wait of [...waits]) {
          wait[0] -= dt
          if (wait[0] > 0) continue
          const i = waits.indexOf(wait)
          if (i < 0) continue // one before it ended the act
          waits.splice(i, 1)
          wait[1]()
        }
        for (const f of [...steps]) {
          if (!steps.includes(f)) continue
          if (!f(dt)) steps = steps.filter((g) => g !== f)
        }
        for (const w of extras) {
          w.age += dt
          if (w.walking) w.step += dt * 1.6
          if (!w.fig.visible) continue
          w.fig.position.set(w.x, w.y, w.z)
          w.fig.show({ phi: w.phi - yaw(), step: w.walking ? w.step % 1 : null, blink: w.age % 3.6 > 3.47, mood: w.mood, wave: w.wave, t: w.age }, yaw()) // prettier-ignore
        }
        if (on && (left -= dt) <= 0) self.stop()
      },
    }
    if (kid && dare) {
      let told = false
      self.dare = () => {
        if (!out(kid)) return
        const before = told
        told = true
        kid.waveT = 1.8
        if (!kid.busy) kid.hold = Math.max(kid.hold || 0, 2.2)
        say(kid, (before && answer?.()) || dare, DARE.secs, null)
      }
      asks.set(child, () => {
        self.asked?.()
        self.dare()
        return true
      })
      self.watch = () => {
        if (
          !told &&
          !on &&
          silent() > DARE.after &&
          out(kid) &&
          Math.hypot(kid.x - me.x, kid.z - me.z) < DARE.near
        )
          self.dare()
      }
    }
    acts.push(self)
    return self
  }

  return {
    act,
    beep,
    calm,
    tell,
    beeped: (f) => beeps.push(f),
    asked: (id, f) => asks.set(id, f),
    /** Somebody who lives here, by their short name, if they are out and about. */
    person(id) {
      const w = folk.find((w) => w.id === id)
      return w && out(w) ? w : null
    },
    /** Who has more than a name to say, for the town's list of places (GF-31). */
    talkers: () => (asleep ? [] : [...asks.keys()].map((id) => folk.find((w) => w.id === id))),
    /** Somebody was tapped. True if a prank had something for them to say. */
    tapped: (w) => !asleep && !!asks.get(w.id)?.(w),
    /** Whether a place is on the screen, with so much room round it (in CSS pixels). */
    inView([x, y, z], margin = 40) {
      const p = onScreen(x, y, z)
      return p.x > -margin && p.x < V.W + margin && p.y > -margin && p.y < V.H + margin
    },
    /** AST-3R has gone into a stall, or is leaving (TG-36). */
    close() {
      for (const a of acts) a.stop()
      for (const w of [...words]) drop(w)
      ring.visible = false
      ringT = 9
    },
    step(dt, here) {
      if (here && !asleep) for (const a of acts) a.watch?.()
      for (const a of acts) a.tick(dt)
      hopStep(dt)
      if (ringT < 1) {
        ringT = Math.min(1, ringT + dt / 0.6)
        ring.visible = ringT < 1
        ring.position.set(me.x, me.y + 0.12, me.z)
        ring.scale.setScalar(calm ? 2.6 : 0.5 + ringT * (HEARD - 0.5))
      }
    },
    words: wordStep,
    /** For tests: which are under way, and what is being said. */
    busy: () => acts.filter((a) => a.on).map((a) => a.id),
    said: () => words.map((w) => w.e.textContent),
    hero,
    /** How far round the view looks, now. */
    yaw,
    height,
  }
}
