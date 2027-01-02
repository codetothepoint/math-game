// The game round its places (specs/game-flow.md): what opens what, the way back out, New, Resume and Explore, and the moves
// between. One place is alive at a time (GF-27): the star chart (which also draws the start menu), a world's map, or one
// of its towns with a stall open inside it.
import { APP } from '../app.ts'
import { findStall, findTown, findWorld, type WorldsData } from '../data/worlds.ts'
import { makeScope } from '../drawing/scope.js'
import type { MapTown, WorldMap } from '../places/world-map/world-map.js'
import type { ChartWorld, StarChart } from '../places/star-chart/star-chart.js'
import {
  FIRST_TOWN,
  FIRST_WORLD,
  isBuiltTown,
  WORLD_OF,
  type TownId,
  type TownPlace,
} from '../places/town.ts'
import type { Effect } from '../sound/clips.ts'
import type { Sound } from '../sound/player.ts'
import { builtStall, isBuilt, type BuiltStall } from '../stalls/registry.ts'
import type { StallGame, TopBar } from '../stalls/types.ts'
import { loadStall } from '../tools/open.ts'
import { untilBegun } from '../town-games/opening.ts'
import { builtGame, gamesOf, type BuiltGame } from '../town-games/registry.ts'
import { BAR_HTML, createBar } from './bar.ts'
import css from './game.css?inline'
import { WHEEL } from './icons.ts'
import { NIGHT, playIntro } from './intro.ts'
import {
  createSession,
  newSave,
  onChart,
  onMap,
  worldOf,
  type Save,
  type SaveStore,
  type Session,
  type Stand,
} from './save.ts'
import { type Earned, type Progress } from './open.ts'
import { offerFrom, type Place } from './offer.ts'
import { createTownStore, type TownStore } from './town-store.ts'
import { createTrail } from './trail.ts'
import { isBuiltWorld, loadMap, rulesFor, TOWNS, townsOf } from './worlds.ts'

const BROWN = '#3a2118'
/** What a new game's map says until a town is tapped (GF-04). */
const MAP = { id: 'map', opening: 'Where to first? Tap a town' }

export interface GameEnv {
  readonly store: SaveStore
  /** What the towns' own games keep for whoever plays New or Resume (TG-31). */
  readonly towns: TownStore
  readonly sound: Sound
  readonly registry: readonly BuiltStall[]
  readonly games: readonly BuiltGame[]
  readonly data: WorldsData
  /**
   * How the game opens: `fresh` from its icon, with the intro; `menu` where the player comes back from the harness;
   * `playing` where the phone had put the page away in the middle of a game (GF-02).
   */
  readonly opening: 'fresh' | 'menu' | 'playing'
}

type At = 'intro' | 'menu' | 'stars' | 'valley' | 'town'
interface Point {
  readonly x: number
  readonly y: number
}

/** Everything the game shows round its places, for the copy test too. */
export const GAME_HTML = `
<div id="layers"></div>
<main id="title" hidden><h1></h1><div id="choices"><button class="big" id="new" type="button">New</button><button class="big" id="resume" type="button" disabled><span>Resume</span><small hidden></small></button><button class="big" id="explore" type="button">Explore</button></div></main>
<section id="card" aria-live="polite" hidden><h2></h2><p></p><span class="not">Not built yet</span><small></small><button class="big" type="button"></button></section>
<div id="hurry" hidden>Tap to hurry</div>
${BAR_HTML}
<p id="opening" class="gone" aria-live="polite"></p>
<div id="news" class="gone" aria-live="polite"><b></b><span></span></div>
<section id="offer" aria-live="polite" hidden><p></p><div><button class="big" id="visit" type="button"></button><button class="big keep" id="stay" type="button">Not now</button></div></section>
<div id="grades" role="dialog" aria-labelledby="grades-title" hidden><div><h2 id="grades-title">What grade are you in?</h2><div id="twelve"></div><p>The gray ones aren't built yet.</p> <p>You can change it later, in the menu on the star chart.</p></div></div>
<div id="ask" class="over" role="dialog" aria-modal="true" aria-labelledby="ask-title" hidden><div><h2 id="ask-title">Start a new game?</h2><p>Your saved game will be gone.</p><button class="big keep" id="keep" type="button">Keep my game</button><button class="big" id="start" type="button">Start new</button></div></div>
<div id="iris" hidden></div>
${WHEEL}
<canvas id="intro" hidden role="img" aria-label="The game opens. Tap to skip."></canvas>
<div id="sorry" class="over" role="alertdialog" aria-modal="true" aria-labelledby="sorry-title" hidden><div><h2 id="sorry-title">This part didn't load</h2><p>Check the connection, then try again.</p><button class="big" id="again" type="button">Try again</button><button class="big keep" id="out" type="button">Back to the menu</button></div></div>`

export function mountGame(root: HTMLElement, env: GameEnv): () => void {
  const { store, sound, registry, data } = env
  const host = document.createElement('div')
  host.className = 'game'
  root.append(host)
  const scope = makeScope(host, css, GAME_HTML)
  const { signal } = scope
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const $ = <T extends HTMLElement = HTMLElement>(id: string): T => {
    const node = scope.root.getElementById(id)
    if (!node) throw new Error(`#${id} is missing`)
    return node as T
  }
  const part = (id: string, tag: string): HTMLElement => {
    const node = $(id).querySelector<HTMLElement>(tag)
    if (!node) throw new Error(`#${id} has no ${tag}`)
    return node
  }
  const wait = (ms: number): Promise<void> =>
    new Promise((ok) => {
      scope.setTimeout(ok, ms)
    })
  const play = (effect: Effect, step?: number): void => {
    sound.play(effect, step)
  }
  part('title', 'h1').textContent = APP.name

  // ── the places, each loaded when it is first needed (GF-26) ──
  const LOAD = {
    sky: () => import('../places/star-chart/star-chart.js'),
    valley: () => loadMap(world),
  }
  const soon = (...parts: (() => Promise<unknown>)[]): void => {
    scope.setTimeout(() => {
      void (async () => {
        for (const get of parts) await get()
      })().catch(() => undefined) // asked for again when it is needed
    }, 400)
  }
  const townParts = () => townsOf(world).map((id) => TOWNS[id].load)
  const stallParts = () => registry.filter((b) => b.world === world).map((b) => () => loadStall(b))
  const gameParts = env.games.flatMap(({ load }) => (load ? [load] : []))

  let at: At = 'intro'
  let busy = false
  let heading = 0 // how deep the move under way goes, from before it gets there
  let sky: StarChart | null = null
  let valley: WorldMap | null = null
  let town: TownPlace | null = null
  let world = FIRST_WORLD // the world AST-3R's ship is at
  let here: TownId = FIRST_TOWN // which town that is, or was last
  let session: Session | null = null
  let towns = env.towns

  const layers = $('layers')
  /** Clears the last place away and gives the next one its own box. */
  function room(background = ''): HTMLDivElement {
    if (signal.aborted) throw new Error('the game has closed')
    clear()
    const box = document.createElement('div')
    box.className = 'layer'
    box.style.background = background
    layers.append(box)
    return box
  }
  function clear(): void {
    sky?.dispose()
    valley?.dispose()
    town?.stop()
    sky = valley = town = null
    layers.replaceChildren()
  }
  // ── what is open to whoever is playing (TS-62). In Explore, and before anyone plays, everything that is built ──
  const rules = rulesFor(data, registry)
  const progress = (): Progress | null => (session?.kind === 'game' ? session.save.progress : null)
  const grow = (f: (p: Progress) => Progress): void => {
    const now = progress()
    const next = now && f(now)
    if (next && next !== now) session?.update({ progress: next })
  }
  const canWorld = (n: number): boolean => {
    const p = progress()
    return p ? rules.isOpenWorld(p, n) : isBuiltWorld(n)
  }
  const canTown = (id: string): boolean => {
    const p = progress()
    return isBuiltTown(id) && (!p || rules.isOpenTown(p, WORLD_OF[id], id))
  }

  const playing = (): Session => {
    if (!session) throw new Error('nobody is playing')
    return session
  }

  // ── saving (GF-11) ──
  function note(): void {
    if (!session || !town || at !== 'town') return
    const { stall, x, z, dir } = town.where()
    session.update({
      where: { place: 'town', town: here, stall },
      stands: { ...session.save.stands, [here]: { x, z, dir } },
    })
  }
  const arrive = (where: Save['where']): void => {
    playing().update({ where })
  }
  const townName = (id: TownId): string => {
    const its = findWorld(data, WORLD_OF[id])
    return (its && findTown(its, id)?.name) ?? id
  }
  const worldName = (n: number): string => findWorld(data, n)?.name ?? `World ${String(n)}`
  /** What a town or a world of this world's data is called. */
  const called = (id: string): string =>
    (findWorld(data, world)?.map?.towns ?? []).find((t) => t.id === id)?.name ?? id
  const listed = new Intl.ListFormat('en-US', { type: 'conjunction' })
  const either = new Intl.ListFormat('en-US', { type: 'disjunction' })
  /** "Evenwheel, Fourfair and Eulerwick", with no comma before the "and". */
  const list = (names: readonly string[]): string => listed.format(names).replace(/, and /, ' and ')
  function nameOf({ where }: Save): string {
    const n = worldOf(where),
      its = findWorld(data, n)
    switch (where.place) {
      case 'stars':
        return 'Star chart'
      case 'valley':
        return worldName(n)
      case 'town': {
        const name = townName(where.town)
        const stall = where.stall === null ? undefined : its && findStall(its, where.stall)
        return stall ? `${name}, ${stall.stall.name}` : name
      }
    }
  }

  // ── the round wipe between places ──
  const iris = $('iris')
  const wheel = scope.root.getElementById('wheel') as unknown as SVGElement
  let shut = false
  let colour = BROWN
  let wheelTimer = 0
  const middle = (y = 0.5): Point => ({ x: window.innerWidth / 2, y: window.innerHeight * y })
  function wipe(from: number, to: number, p: Point, ms: number): Promise<void> {
    return new Promise((ok) => {
      const [W, H] = [window.innerWidth, window.innerHeight]
      const far = Math.hypot(Math.max(p.x, W - p.x), Math.max(p.y, H - p.y)) + 4
      const t0 = performance.now()
      iris.hidden = false
      const frame = (): void => {
        const t = Math.min(1, (performance.now() - t0) / (calm ? 60 : ms))
        const r = (from + (to - from) * t * t * (3 - 2 * t)) * far
        iris.style.background = `radial-gradient(circle at ${String(p.x)}px ${String(p.y)}px, transparent ${String(r)}px, ${colour} ${String(r + 1.5)}px)`
        if (t < 1) scope.requestAnimationFrame(frame)
        else {
          if (to >= 1) iris.hidden = true
          ok()
        }
      }
      frame()
    })
  }
  const spin = (on: boolean): void => {
    scope.clearTimeout(wheelTimer)
    wheel.toggleAttribute('hidden', !on)
  }
  async function cover(p = middle(), c = BROWN, ms = 420): Promise<void> {
    if (shut) return
    shut = true
    colour = c
    await wipe(1, 0, p, ms)
    wheelTimer = scope.setTimeout(() => {
      if (shut) spin(true)
    }, 350)
  }
  async function uncover(p = middle(), ms = 480): Promise<void> {
    spin(false)
    if (!shut) return
    shut = false
    await wipe(0, 1, p, ms)
  }

  // ── what shows on top ──
  let stallBar: TopBar | null = null
  const bar = createBar(scope, sound, {
    grade: () => {
      play('press')
      askGrade('change')
    },
    // Playing something, a touch that closes the menu also does what it would have done; elsewhere it only closes it (GF-24).
    passes: () => inside(),
    up: () => {
      back()
    },
    opened: (open) => {
      town?.stall()?.menu?.(open)
      trail.sync()
    },
  })
  const UP: Partial<Record<At, string>> = {
    stars: 'Back to the start menu',
    valley: 'Back to the star chart',
    town: 'Back to the map',
  }
  const inStall = (): boolean => at === 'town' && town?.where().stall != null
  /** In a stall, or leaned into a town game (TG-20): a place of its own inside the town. */
  const inside = (): boolean => inStall() || (at === 'town' && town?.where().game != null)
  function chrome(): void {
    const still = busy || at === 'intro' || !$('sorry').hidden
    const covered = still || (inStall() && !!stallBar?.hidden)
    $('title').hidden = still || at !== 'menu' || asking !== null
    $('grades').hidden = busy || asking === null
    if (at === 'menu' && !busy) showResume()
    bar.place(inStall() ? stallBar : null)
    const p = progress()
    bar.show({
      up: covered
        ? null
        : asking
          ? (UP[asking === 'new' ? 'stars' : 'valley'] ?? null)
          : inside()
            ? cameFrom
              ? `Back to ${stallName(cameFrom)}`
              : 'Back to town'
            : (UP[at] ?? null),
      menu: !covered && !asking,
      about: at === 'menu',
      grade: p && at === 'stars' ? gradeName(p.grade) : null,
    })
    $('card').hidden = busy || !card || asking !== null
    if (!inStall()) offerUp = false
    $('offer').hidden = !offerUp || covered
    if (opening !== null && (opening === MAP.id ? at !== 'valley' : town?.where().game !== opening))
      sayOpening(null)
  }
  let asking: 'new' | 'change' | null = null // for a grade, and why
  let opening: string | null = null // the town game whose opening line shows, or the map
  /** A town game's opening line, between the corners until the player starts (TG-27). */
  function sayOpening(game: { readonly id: string; readonly opening: string } | null): void {
    opening = game?.id ?? null
    const line = $('opening')
    line.classList.toggle('gone', !game)
    // It is always there to a screen reader, which reads what is put in it; faded, there is nothing in it to find.
    if (game) line.textContent = game.opening
    else
      scope.setTimeout(() => {
        if (opening === null) line.textContent = ''
      }, 400)
  }
  /** Whoever hasn't been anywhere yet is told what the map is for (GF-04). */
  const whereTo = (): void => {
    if (at === 'valley' && Object.keys(playing().save.stands).length === 0) sayOpening(MAP)
  }
  function showResume(): void {
    const save = store.load()
    const [button, where] = [$<HTMLButtonElement>('resume'), part('resume', 'small')]
    button.disabled = !save
    where.hidden = !save
    where.textContent = save ? nameOf(save) : ''
  }

  interface Card {
    readonly name: string
    readonly line: string
    readonly action: string
    readonly go: (() => void) | null
    /** What keeps it closed, in place of the button, and what has been done toward opening it. */
    readonly not?: readonly [why: string, so?: string]
  }
  let card: Card | null = null
  function showCard(next: Card | null): void {
    card = next
    const node = $('card')
    node.hidden = busy || !next
    if (next) {
      node.classList.remove('rise')
      void node.offsetWidth // starts the small rise again for each card
      node.classList.add('rise')
      part('card', 'h2').textContent = next.name
      part('card', 'p').textContent = next.line
      const [why = 'Not built yet', so = ''] = next.not ?? []
      part('card', '.not').hidden = !!next.go
      part('card', '.not').textContent = why
      part('card', 'small').hidden = !!next.go || !so
      part('card', 'small').textContent = so
      part('card', '.big').hidden = !next.go
      part('card', '.big').textContent = next.action
    }
    trail.sync()
  }
  part('card', '.big').addEventListener('click', () => {
    play('press')
    card?.go?.()
  })

  let skip: (() => void) | null = null
  /** Shows that a tap hurries what is moving now, or that nothing is (GF-25). */
  function hurrying(f: (() => void) | null): void {
    skip = f
    $('hurry').hidden = !f || calm
  }
  scope.root.addEventListener(
    'pointerdown',
    () => {
      if (busy) skip?.()
    },
    { capture: true, signal },
  )

  // ── one move at a time ──
  let failures = 0
  /** The saved game comes back after the page is opened again. A look round in Explore wouldn't, so it only tries again. */
  const retry = (again: () => void): void => {
    if (failures > 1 && session?.kind !== 'explore') window.location.reload()
    else again()
  }
  function move(f: () => Promise<void>): void {
    if (busy || signal.aborted) return
    busy = true
    bar.close()
    chrome()
    f().then(
      () => {
        failures = 0
        settle()
      },
      (error: unknown) => {
        if (signal.aborted) return
        console.error(error)
        failures++
        trouble(
          () => {
            // A part that failed to load may stay failed until the page is opened again; the saved game brings it back.
            retry(() => {
              move(f)
            })
          },
          at === 'intro'
            ? null
            : () => {
                // Explore ends here in any case, so a part that failed for good gets a fresh page.
                if (failures > 1 && session?.kind === 'explore') window.location.reload()
                else toMenuAnyway()
              },
        )
      },
    )
  }
  function settle(): void {
    busy = false
    heading = 0
    hurrying(null)
    chrome()
    told()
    trail.sync()
  }
  /** Something didn't load, or the picture was lost: say so, with a way on and a way back (GF-26). */
  let giveUp: (() => void) | null = null
  function trouble(again: () => void, out: (() => void) | null, where = 'Back to the menu'): void {
    busy = false
    heading = 0
    shut = false
    iris.hidden = true
    spin(false)
    hurrying(null)
    const close = (then: () => void) => () => {
      $('sorry').hidden = true
      giveUp = null
      then()
    }
    giveUp = out && close(out)
    $('again').onclick = close(again)
    $('out').onclick = giveUp
    $('out').hidden = !out
    $('out').textContent = where
    $('sorry').hidden = false
    $('again').focus({ preventScroll: true })
    chrome()
    trail.sync()
  }
  const toMenuAnyway = (): void => {
    move(async () => {
      session = null
      cameFrom = null
      showCard(null)
      await openSky('menu')
      sky?.hero.setMood('glad')
      at = 'menu'
    })
  }
  const lost = (): void => {
    if (signal.aborted) return
    if (asking) {
      asking = null
      quiet(false)
    }
    clear()
    const going = session
    trouble(
      () => {
        move(going ? () => enter(going.save) : () => openMenu())
      },
      going ? toMenuAnyway : null,
    )
  }

  // ── opening each place ──
  async function openSky(start: 'menu' | 'stars'): Promise<StarChart> {
    const { makeStarChart } = await LOAD.sky()
    const box = room(NIGHT)
    await new Promise<void>((ready) => {
      sky = makeStarChart(box, {
        calm,
        start,
        at: world,
        isOpen: canWorld,
        onPick: pickWorld,
        onTrip: (to) => {
          travel(to.n)
        },
        onReady: ready,
        onLost: lost,
      })
    })
    if (!sky) throw new Error('the star chart is gone')
    return sky
  }
  async function openMenu(): Promise<void> {
    const chart = await openSky('menu')
    chart.hero.setMood('glad')
    at = 'menu'
  }
  /** Places passed on the way out are not saved: Resume goes back to where the player last played (GF-11). */
  async function openValley(spot: 'spaceport' | TownId, out = false): Promise<WorldMap> {
    const makeMap = await LOAD.valley()
    const box = room()
    await new Promise<void>((ready) => {
      valley = makeMap(box, {
        calm,
        spot,
        isOpen: canTown,
        onPick: pickTown,
        onReady: ready,
        onLost: lost,
      })
    })
    if (!valley) throw new Error('the map is gone')
    at = 'valley'
    if (!out) arrive(onMap(world, spot))
    grow((p) => rules.landed(p, world))
    soon(...townParts(), ...stallParts())
    return valley
  }
  async function openTown(id: TownId, stand: Stand, stall: string | null): Promise<TownPlace> {
    const makeTown = await TOWNS[id].load()
    const its = stall === null ? null : builtStall(registry, world, stall)
    if (its) await loadStall(its)
    const box = room(TOWNS[id].ground)
    stallBar = null
    here = id
    await new Promise<void>((ready) => {
      town = makeTown(box, {
        calm,
        name: townName(id),
        at: [stand.x, stand.z, stand.dir],
        newcomer: !playing().save.stands[id],
        stall,
        isBuilt: (stall) => isBuilt(registry, world, stall),
        nameOf: (stall) => {
          const its = findWorld(data, world)
          return (its && findStall(its, stall)?.stall.name) ?? stall
        },
        openStall,
        games: {
          list: gamesOf(env.games, data, world, id),
          state: (game) => towns.game(id, game).read(),
          keep: (game, text) => {
            towns.game(id, game).write(text)
          },
          setAside: (game, text) => {
            towns.game(id, game).setAside(text)
          },
          play,
        },
        openGame: (game, box) => openGame(id, game, box),
        onBoard: () => {
          play('back')
          toMap()
        },
        onRoom: (stall) => {
          // one that came too late to be said inside (TS-64)
          if (stall === null) {
            scope.setTimeout(sayNews, 700)
            cameFrom = null
          }
          // The town is still in the middle of its own door just now.
          scope.setTimeout(() => {
            if (at !== 'town' || busy) return
            note()
            chrome()
            trail.sync()
          }, 0)
        },
        onReady: ready,
        onLost: lost,
        onStallFailed: (error, again) => {
          console.error(error)
          failures++
          trouble(
            () => {
              chrome()
              retry(again)
            },
            () => {
              chrome()
              town?.leaveStall()
            },
            'Back to town',
          )
        },
        isBusy: () => busy || bar.open,
      })
    })
    if (!town) throw new Error('the town is gone')
    at = 'town'
    note()
    grow((p) => rules.entered(p, world, id))
    soon(LOAD.valley, ...stallParts(), ...gameParts)
    return town
  }
  const doorbell = (): void => {
    play('jug', 9)
    scope.setTimeout(() => {
      play('jug', 7)
    }, 170)
  }
  async function openStall(id: string, box: HTMLElement): Promise<StallGame> {
    const entry = builtStall(registry, world, id)
    if (!entry) throw new Error(`${id} is not built`)
    const opens = await loadStall(entry)
    if (signal.aborted) throw new Error('the game has closed')
    failures = 0
    doorbell()
    // Its lesson or a tool over it opened or closed; by the next moment the stall can say so itself.
    const soon = (): void => {
      scope.setTimeout(() => {
        trail.sync()
      }, 0)
    }
    const kept = playing().stall(id)
    let struggles = false
    let offered = cameFrom !== null // once in a visit, and never from where an offer led
    return opens(
      box,
      {
        calm,
        ...kept,
        write: (text) => {
          if (!document.hidden) offer(null) // the player has gone on
          kept.write(text)
        },
        play,
        topBar: (now) => {
          const changed = now.hidden !== stallBar?.hidden
          stallBar = now
          chrome()
          if (changed) soon()
        },
        doneWell: () => {
          earn(id)
        },
        struggles: (yes) => {
          struggles = yes
        },
        shown: () => {
          scope.setTimeout(sayNews, 1200)
          if (!struggles || offered) return
          const from = { world, town: here, stall: id }
          const to = offerFrom(
            data,
            from,
            (p) => canWorld(p.world) && canTown(p.town) && isBuilt(registry, p.world, p.stall),
            progress()?.well ?? [],
          )
          if (!to) return
          offer(to, () => {
            offered = true
          })
        },
      },
      { ...playing().tools(id), changed: soon },
    )
  }

  // ── the keeper's offer (TS-68) ──
  const stallName = ({ world: n, stall }: Place): string => {
    const its = findWorld(data, n)
    return (its && findStall(its, stall)?.stall.name) ?? stall
  }
  /** The stall that an offer led away from: the way out of the other one leads back to it. */
  let cameFrom: Place | null = null
  let offering: Place | null = null
  let offerUp = false // a lesson or a tool only covers it
  let offerTimer = 0
  function offer(to: Place | null, made?: () => void): void {
    scope.clearTimeout(offerTimer)
    offering = to
    offerUp = false
    $('offer').hidden = true
    if (!to) return
    const name = stallName(to)
    const town =
      to.town === here
        ? 'in this town'
        : `in ${townName(to.town as TownId)}${to.world === world ? '' : `, on ${worldName(to.world)}`}`
    part('offer', 'p').textContent =
      `${name} is good practice for this. It’s ${town}, and the arrow brings you straight back.`
    $('visit').textContent = `Visit ${name}`
    // once the player has had a look at the result
    offerTimer = scope.setTimeout(() => {
      if (busy || !inStall() || stallBar?.hidden) return
      offerUp = true
      $('offer').hidden = false
      made?.()
    }, 1400)
  }
  /** Straight into a stall, wherever it is, with no trip. */
  function hop(to: Place, from: Place | null): void {
    offer(null)
    note()
    town?.stall()?.rest()
    move(async () => {
      // the stall it leads back to is a step back of its own
      head(DEPTH.town + 1 + Number(from !== null))
      await cover()
      world = to.world
      cameFrom = from
      const id = to.town as TownId
      await openTown(id, playing().save.stands[id] ?? TOWNS[id].square, to.stall)
      await uncover()
      scope.setTimeout(sayNews, 700) // what was done well in the one before (TS-64)
    })
  }
  $('visit').addEventListener('click', () => {
    play('press')
    const from = town?.where().stall
    if (offering && from) hop(offering, { world, town: here, stall: from })
  })
  $('stay').addEventListener('click', () => {
    play('back')
    offer(null)
    $('up').focus({ preventScroll: true })
  })

  async function openGame(inTown: TownId, id: string, box: HTMLElement): Promise<StallGame> {
    const load = builtGame(env.games, world, inTown, id)?.load
    if (!load) throw new Error(`${id} is not built`)
    const part = await load()
    if (signal.aborted) throw new Error('the game has closed')
    failures = 0
    play('lift')
    const line = untilBegun({ calm, ...towns.game(inTown, id), play }, () => {
      sayOpening(null)
    })
    const game = part.open(box, line.host)
    const opening = gamesOf(env.games, data, world, inTown).find((g) => g.id === id)?.opening
    if (line.opened() && opening && town?.where().game === id) sayOpening({ id, opening })
    return game
  }

  // ── going in ──
  function pickWorld(to: ChartWorld | null, _globe?: unknown, again = false): void {
    if (!to) {
      showCard(null)
      return
    }
    const go = canWorld(to.n)
      ? () => {
          toValley(to.n)
        }
      : null
    if (again) {
      go?.()
      return
    }
    if (go) soon(() => loadMap(to.n))
    play(go ? 'lift' : 'hover')
    showCard({
      name: to.name,
      line: `World ${String(to.n)}. ${to.line}`,
      action: 'Land here',
      go,
      ...(isBuiltWorld(to.n) && !go ? { not: worldNote(to.n) } : {}),
    })
  }
  function pickTown(to: MapTown | null, again = false): void {
    if (opening === MAP.id) sayOpening(null)
    if (!to) {
      showCard(null)
      return
    }
    const { id } = to
    const go =
      isBuiltTown(id) && canTown(id)
        ? () => {
            toTown(id)
          }
        : null
    if (again) {
      go?.()
      return
    }
    play(go ? 'lift' : 'hover')
    showCard({
      name: to.name,
      line: to.line,
      action: valley?.where === id ? 'Go in' : 'Ride there',
      go,
      ...(isBuiltTown(id) && !go ? { not: townNote(id) } : {}),
    })
  }
  /** TS-65: what opens a world that is built. */
  function worldNote(n: number): [string, string?] {
    const p = progress(),
      left = p && rules.toGo(p, n)
    if (!left) return ['No safe way there yet. You can visit it in Explore.']
    const towns = (findWorld(data, n - 1)?.map?.towns ?? []).filter((t) => left.includes(t.id))
    return [
      `Do well at a shop in every town of ${worldName(n - 1)} to open the way.`,
      `Still to go: ${list(towns.map((t) => t.name))}.`,
    ]
  }
  /** TS-63: what opens a town that is built. */
  function townNote(id: TownId): [string, string?] {
    const p = progress(),
      lock = p && rules.locked(p, WORLD_OF[id], id)
    if (!lock) return ['Not built yet']
    if (lock.ways.length === 0) return [`Open ${either.format(lock.before.map(called))} first.`]
    const ways = lock.ways.map(({ town, takes }, i) =>
      takes === 1
        ? `any shop in ${called(town)}`
        : `any ${String(takes)}${i === 0 ? ' shops' : ''} in ${called(town)}`,
    )
    const its = findWorld(data, WORLD_OF[id])
    const done = lock.done.map((stall) => (its && findStall(its, stall)?.stall.name) ?? stall)
    return [
      `Do well at ${ways.join(', or ')}${ways.length > 1 ? ',' : ''} to open it.`,
      done.length > 0 ? `So far in ${called(lock.from)}: ${list(done)}.` : undefined,
    ].filter((x) => x !== undefined) as [string, string?]
  }
  /** TS-66: the ship goes to another world that is open, along the route, and then its card comes. */
  function travel(to: number): void {
    move(async () => {
      if (!sky) throw new Error('there is no chart to fly on')
      head(DEPTH.stars + 1) // and its card
      showCard(null)
      soon(() => loadMap(to))
      play('lift')
      hurrying(() => {
        sky?.skip()
      })
      await sky.travel(to)
      world = to
      arrive(onChart(to))
    })
  }

  // ── what the player has earned, said once (TS-64) ──
  interface Word {
    readonly title: string
    readonly line: string
    /** The towns and worlds that it says are open. */
    readonly opens?: readonly string[]
  }
  let words: Word[] = []
  const said = new Set<string>() // what the player has been told is open, in this game
  function earn(stall: string): void {
    const p = progress()
    if (!p) return
    const earned = rules.didWell(p, world, stall)
    if (earned.progress === p) return
    session?.update({ progress: earned.progress })
    words.push(...wordsFor(earned, stall))
  }
  function wordsFor({ opens, nearer }: Pick<Earned, 'opens' | 'nearer'>, stall = ''): Word[] {
    const worlds = opens.filter((id) => id.startsWith('world-')),
      towns = opens.filter((id) => !worlds.includes(id)),
      many = towns.length > 1
    const out: Word[] = []
    if (towns.length > 0)
      out.push({
        title: `${list(towns.map(called))} ${many ? 'are' : 'is'} open!`,
        line: `Find ${many ? 'them' : 'it'} on the map.`,
        opens: towns,
      })
    else if (nearer.length > 0)
      out.push({
        title: `You do well at ${stallName({ world, town: here, stall })}!`,
        line: `${list(nearer.map(called))} ${nearer.length > 1 ? 'are' : 'is'} a step nearer.`,
      })
    for (const id of worlds)
      out.push({
        title: `The way to ${worldName(Number(id.slice(6)))} is open!`,
        line: 'Find it on the star chart.',
        opens: [id],
      })
    return out
  }
  let saying = 0
  function sayNews(): void {
    const word = saying ? undefined : words.shift()
    if (!word) return
    for (const id of word.opens ?? []) said.add(id)
    const node = $('news')
    part('news', 'b').textContent = word.title
    part('news', 'span').textContent = word.line
    node.classList.remove('gone')
    for (const [i, note] of [4, 6, 8, 11].entries())
      scope.setTimeout(() => {
        play('jug', note)
      }, i * 130)
    saying = scope.setTimeout(() => {
      node.classList.add('gone')
      saying = scope.setTimeout(() => {
        saying = 0
        sayNews()
      }, 500)
    }, 5000)
  }
  /** What this place shows has been seen. */
  const told = (): void => {
    const where = at === 'valley' ? world : at === 'stars' ? 'stars' : null
    const p = progress()
    if (!p || where === null) return
    const next = rules.told(p, where)
    // opened, and the game was closed before it could be said
    const known = [...said, ...words.flatMap((w) => w.opens ?? [])]
    const unsaid = p.news.filter(
      (id) =>
        !next.news.includes(id) &&
        !known.includes(id) &&
        (id.startsWith('world-') || isBuiltTown(id)),
    )
    grow(() => next)
    words.push(...wordsFor({ opens: unsaid, nearer: [] }))
    sayNews()
  }

  async function land(on: number): Promise<void> {
    showCard(null)
    hurrying(() => {
      if (valley) valley.skip()
      else sky?.skip()
    })
    await sky?.land(on)
    world = on
    await cover(middle(), '#ffffff', 320)
    const map = await openValley('spaceport')
    const down = map.land()
    await uncover(middle(), 380)
    await down
  }
  /** rode: it came by boat. It still did where this is a second try, after the town's part didn't load. */
  async function ride(to: TownId, rode: boolean): Promise<void> {
    showCard(null)
    if (!valley) throw new Error('there is no map to ride on')
    if (valley.where !== to) {
      hurrying(() => {
        valley?.skip()
      })
      await valley.ride(to)
      hurrying(null)
    }
    const stand = playing().save.stands[to]
    await cover(middle(0.45))
    // Off the boat onto the landing stage, or where AST-3R last stood.
    if (rode || !stand) (await openTown(to, TOWNS[to].quay, null)).arrive()
    else await openTown(to, stand, null)
    await uncover()
  }
  const toValley = (on: number): void => {
    move(async () => {
      head(DEPTH.valley)
      await land(on)
      whereTo()
    })
  }
  const toTown = (to: TownId): void => {
    const rode = valley?.where !== to
    move(() => {
      head(DEPTH.town)
      return ride(to, rode)
    })
  }
  /** Straight to where a saved game is, with no trip (GF-05). */
  async function enter({ where, stands }: Save): Promise<void> {
    showCard(null)
    world = worldOf(where)
    head(DEPTH[where.place] + (where.place === 'town' && where.stall !== null ? 1 : 0))
    if (where.place === 'stars' && sky && at === 'menu') {
      hurrying(() => {
        sky?.skip()
      })
      sky.refresh()
      await sky.toStars(world)
      at = 'stars'
      return
    }
    await cover(middle(0.42))
    if (where.place === 'stars') {
      await openSky('stars')
      at = 'stars'
    } else if (where.place === 'valley') await openValley(where.spot)
    else await openTown(where.town, stands[where.town] ?? TOWNS[where.town].square, where.stall)
    await uncover()
    whereTo()
  }

  // ── and back out, one place at a time (GF-21, GF-22) ──
  /** Out of the town, where its ride waits: by the chevron, or aboard it (TS-55). */
  function toMap(): void {
    const from = here
    move(async () => {
      await cover()
      await openValley(from, true)
      await uncover(middle(0.45))
    })
  }
  let waiting = false
  function back(): void {
    waiting = false
    if (!$('sorry').hidden) {
      giveUp?.()
      return
    }
    if (busy) return
    if (!$('ask').hidden) {
      keepGame()
      return
    }
    if (asking) {
      play('back')
      stopAsking()
      return
    }
    if (bar.open) {
      bar.close()
      return
    }
    if (at === 'town' && town) {
      if (town.busy()) {
        if (town.boarding()) return
        // AST-3R is in the doorway: as soon as it is through. A second tap on the way out of the stall is not another step.
        waiting = !inside()
        return
      }
      const game = town.stall()
      if (game?.back()) return
      offer(null)
      if (town.where().stall !== null && cameFrom) {
        play('back')
        hop(cameFrom, null)
        return
      }
      if (town.where().stall !== null) {
        game?.rest()
        doorbell()
        town.leaveStall()
        return
      }
      if (inside()) {
        game?.rest()
        play('back')
        town.leaveStall()
        return
      }
      play('back')
      toMap()
    } else if (at === 'valley' && valley) {
      play('back')
      sayOpening(null)
      if (valley.unpick()) return
      const leaving = valley
      move(async () => {
        hurrying(() => {
          leaving.skip()
        })
        await leaving.leave()
        hurrying(null)
        await cover(middle(0.3), NIGHT, 320)
        await openSky('stars')
        at = 'stars'
        await uncover(middle(0.45))
      })
    } else if (at === 'stars' && sky) {
      play('back')
      if (sky.unpick()) return
      const chart = sky
      move(async () => {
        session = null // Explore ends here, and forgets (GF-06)
        at = 'menu'
        await chart.toMenu()
      })
    }
  }
  const DEPTH: Record<At, number> = { intro: 0, menu: 0, stars: 1, valley: 2, town: 3 }
  /** The way back is there from the start of a move in, so a step back during it is never the app's edge (GF-21). */
  const head = (to: number): void => {
    heading = to
    trail.sync()
  }
  const trail = createTrail(window, {
    depth: () => {
      if (at === 'intro') return DEPTH[at]
      const open = !$('ask').hidden || asking !== null || !!giveUp || bar.open || !!card
      // The menu over a tool is two steps: one added after a step back has no touch behind it, and may be skipped.
      const within = inside()
        ? 1 + Number(town?.stall()?.covered() ?? 0) + Number(cameFrom !== null)
        : 0
      return DEPTH[at] + within + Number(open)
    },
    ahead: () => heading,
    back,
    busy: () => busy || !!town?.busy(),
    // Going aboard is a step back already (TS-55).
    spent: () => !!town?.boarding(),
    playing: () => session?.kind === 'game',
  })
  scope.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return
    e.preventDefault()
    back()
  })
  // Steps back that came while the town was busy with a door, and AST-3R's place in it.
  scope.setInterval(() => {
    if (waiting && !busy && !town?.busy()) back()
    trail.sync()
  }, 200)
  scope.setInterval(() => {
    if (!busy) note()
  }, 2000)

  // ── the start menu's three choices (GF-03 to GF-06) ──
  const quiet = (on: boolean): void => {
    for (const id of ['title', 'menu', 'layers']) $(id).inert = on
  }
  /** To the star chart, where the player says which world to go to, and when. */
  function startNew(grade: number): void {
    towns = env.towns
    words = []
    said.clear()
    const save = newSave(grade)
    session = createSession('game', save, store)
    store.save(save) // as it starts, so closing the game before the first landing loses nothing
    move(() => enter(save))
  }
  $('new').addEventListener('click', () => {
    play('press')
    if (!store.load()) {
      askGrade('new')
      return
    }
    $('ask').hidden = false
    quiet(true)
    trail.sync()
    $('keep').focus({ preventScroll: true })
  })
  function shutAsk(): void {
    $('ask').hidden = true
    quiet(false)
  }
  function keepGame(): void {
    play('back')
    shutAsk()
    trail.sync()
    $('new').focus({ preventScroll: true })
  }
  $('keep').addEventListener('click', keepGame)
  $('start').addEventListener('click', () => {
    play('press')
    shutAsk()
    askGrade('new')
  })
  // ── which grade (GF-33, GF-34) ──
  const gradeName = (n: number): string => `Grade ${String(n)} - ${worldName(n)}`
  const twelve = data.worlds.map(({ world: n }) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = gradeName(n)
    b.disabled = !isBuiltWorld(n)
    b.addEventListener('click', () => {
      play('press')
      const why = asking
      if (why === 'change' && n === progress()?.grade) {
        stopAsking()
        return
      }
      // A step back from the grades is one from where the pick leads, so nothing of it is taken away and put back.
      asking = null
      quiet(false)
      if (why === 'new') startNew(n)
      else changeGrade(n)
      chrome()
      trail.sync()
    })
    $('twelve').append(b)
    return { n, b }
  })
  function askGrade(why: 'new' | 'change'): void {
    asking = why
    const now = why === 'change' ? progress()?.grade : undefined
    for (const { n, b } of twelve)
      if (n === now) b.setAttribute('aria-current', 'true')
      else b.removeAttribute('aria-current')
    quiet(true)
    chrome()
    trail.sync()
    const first = twelve.find(({ n }) => n === now) ?? twelve.find(({ b }) => !b.disabled)
    first?.b.focus({ preventScroll: now === undefined })
  }
  function stopAsking(): void {
    const from = asking === 'new' ? 'new' : 'menu'
    asking = null
    quiet(false)
    chrome()
    trail.sync()
    $(from).focus({ preventScroll: true })
  }
  /** What is open follows the new grade, and the ship goes to its world. */
  function changeGrade(grade: number): void {
    grow((p) => ({ ...p, grade }))
    arrive(onChart(grade))
    sky?.refresh()
    travel(grade)
  }
  function resume(): void {
    const save = store.load()
    if (!save) return
    towns = env.towns
    words = []
    session = createSession('game', save, store)
    move(() => enter(save))
  }
  $('resume').addEventListener('click', () => {
    play('press')
    resume()
  })
  $('explore').addEventListener('click', () => {
    play('press')
    const save = newSave()
    session = createSession('explore', save, store)
    words = []
    towns = createTownStore(null) // its own, and gone with it (GF-06)
    move(() => enter(save))
  })
  scope.addEventListener('storage', () => {
    if (at === 'menu' && !busy) showResume()
  })
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) {
        town?.stall()?.rest()
        note()
      } else town?.stall()?.front()
    },
    { signal },
  )
  scope.addEventListener('pagehide', note)

  // ── opening the game ──
  sound.begin()
  void document.fonts?.load(`700 1em Fredoka`).catch(() => undefined)
  const canvas = $<HTMLCanvasElement>('intro')
  if (env.opening === 'playing' && store.load()) resume()
  else
    move(async () => {
      if (env.opening === 'fresh' && !calm) {
        canvas.hidden = false
        const chart = openSky('menu').then((s) => {
          s.hero.setMood('calm')
          s.pause(true)
          return s
        })
        const { skipped } = await playIntro(scope, canvas, chart, play).finally(() => {
          canvas.hidden = true
        })
        if (skipped) sky?.skip()
        else {
          const enough = new Promise<void>((ok) => {
            scope.root.addEventListener(
              'pointerdown',
              () => {
                sky?.skip()
                ok()
              },
              { once: true, signal },
            )
          })
          await Promise.race([wait(620), enough])
        }
        at = 'menu'
      } else await openMenu()
      // what a saved game goes back into comes first (GF-26)
      const save = store.load()
      if (session === null && save) world = worldOf(save.where)
      soon(LOAD.valley, ...townParts(), ...stallParts())
    })

  return () => {
    town?.stall()?.rest()
    note()
    trail.stop()
    clear()
    scope.over()
    host.remove()
  }
}
