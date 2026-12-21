// specs/stalls/w04-bakery.md BK-110 to BK-112 and bakery.md §9: the motion beats of a round, as
// short tweens on the scene's sprites. Under reduced motion each beat is one 120 ms crossfade to
// where it ends (BK-111). Every await can throw Stopped (the player left), which ends the beat.
import type { SoundName, Sounds } from './audio.ts'
import type { SceneArt } from './assets.ts'
import { arc, CROSSFADE_MS, easeInOut, easeOut, lerp, linear, type Motion } from './motion.ts'
import type { Band, CakeMotion } from './logic/index.ts'
import {
  BOWL,
  LEDGE,
  ON_PEEL,
  OVEN_MOUTH,
  PEEL,
  PUFF_ADA,
  PUFF_BOWL,
  RACK_PLACES,
  STEAM,
} from './places.ts'
import { sprite, type Scene, type Sprite, type SpriteId } from './scene.ts'

export interface Beats {
  readonly motion: Motion
  readonly scene: Scene
  readonly sounds: Sounds
}

const touch = (b: Beats): void => {
  b.scene.invalidate()
}

/** Fade one sprite in or out over `ms`. */
async function fade(
  b: Beats,
  id: SpriteId,
  from: number,
  to: number,
  ms = CROSSFADE_MS,
): Promise<void> {
  const s = b.scene.get(id)
  if (!s) return
  await b.motion.tween(
    ms,
    (p) => {
      s.alpha = lerp(from, to, p)
      touch(b)
    },
    linear,
  )
}

/** A quick flour puff (BK-110): in and out. */
async function puff(b: Beats, id: 'puff-bowl' | 'puff-ada'): Promise<void> {
  if (b.motion.reduced) return
  const at = id === 'puff-bowl' ? PUFF_BOWL : PUFF_ADA
  const s = sprite('puff', at)
  s.alpha = 0
  b.scene.set(id, s)
  await b.motion.tween(
    320,
    (p) => {
      s.alpha = p < 0.35 ? p / 0.35 : 1 - (p - 0.35) / 0.65
      s.sx = s.sy = 0.7 + 0.5 * p
      s.y = at.y - 6 * p
      touch(b)
    },
    linear,
  )
  b.scene.set(id, null)
}

/** bakery.md §9 Greeting: Ada dusts her hands, a small flour puff. */
export async function greeting(b: Beats): Promise<void> {
  await puff(b, 'puff-ada')
}

/** BK-110 Into the bowl: the measures tip in one by one, left to right, each with a puff. */
export async function intoTheBowl(b: Beats, pieces: readonly HTMLElement[]): Promise<void> {
  if (b.motion.reduced) {
    for (const p of pieces) p.classList.add('bk-tipped')
    b.sounds.play('whump')
    await b.motion.wait(CROSSFADE_MS)
    return
  }
  for (const piece of pieces) {
    piece.classList.add('bk-tipped')
    void puff(b, 'puff-bowl').catch(() => undefined)
    await b.motion.wait(110)
  }
  b.sounds.play('whump')
  const bowl = b.scene.get('bowl')
  if (bowl) {
    // The spoon stirs: the crock rocks three times.
    await b.motion.tween(
      450,
      (p) => {
        bowl.x = BOWL.x + Math.sin(p * Math.PI * 6) * 1.5 * (1 - p)
        touch(b)
      },
      linear,
    )
    bowl.x = BOWL.x
  }
}

/** The dough plops onto the peel, which is brought out to load the oven. */
export async function doughToPeel(b: Beats): Promise<void> {
  const peel = sprite('peel', PEEL)
  const dough = sprite('dough', { ...LEDGE, x: PEEL.x + ON_PEEL.dx, y: PEEL.y + ON_PEEL.dy })
  if (b.motion.reduced) {
    peel.alpha = 0
    dough.alpha = 0
    b.scene.set('peel', peel)
    b.scene.set('dough', dough)
    await b.motion.tween(
      CROSSFADE_MS,
      (p) => {
        peel.alpha = dough.alpha = p
        touch(b)
      },
      linear,
    )
    return
  }
  peel.alpha = 0
  peel.x = PEEL.x + 30
  b.scene.set('peel', peel)
  await b.motion.tween(250, (p) => {
    peel.alpha = p
    peel.x = lerp(PEEL.x + 30, PEEL.x, p)
    touch(b)
  })
  const fromX = BOWL.x + 4
  const fromY = BOWL.y - 20
  const toX = PEEL.x + ON_PEEL.dx
  const toY = PEEL.y + ON_PEEL.dy
  dough.x = fromX
  dough.y = fromY
  b.scene.set('dough', dough)
  await b.motion.tween(
    320,
    (p) => {
      dough.x = lerp(fromX, toX, p)
      dough.y = arc(fromY, toY, 18, p)
      touch(b)
    },
    linear,
  )
}

/**
 * BK-112: the time-lapse in the oven mouth, as the dough's end scale [across, up] by band: a
 * proper or tight loaf grows, a flat or pancake loaf spreads, a brick stays (a touch smaller).
 */
export const TIME_LAPSE: Readonly<Record<Band, readonly [number, number]>> = {
  proper: [1.08, 1.3],
  flat: [1.2, 0.95],
  pancake: [1.35, 0.6],
  tight: [1.04, 1.12],
  brick: [0.88, 0.88],
}

/** BK-110, BK-112: the peel slides in, the door shuts, and a time-lapse in the oven mouth. */
export async function bakeInOven(
  b: Beats,
  result: { readonly band: Band; readonly sprite: SceneArt },
): Promise<void> {
  const dough = b.scene.get('dough')
  const peel = b.scene.get('peel')
  if (b.motion.reduced) {
    b.sounds.play('latch')
    const r = sprite(result.sprite, LEDGE)
    r.alpha = 0
    b.scene.set('result', r)
    await b.motion.tween(
      CROSSFADE_MS,
      (p) => {
        r.alpha = p
        if (dough) dough.alpha = 1 - p
        if (peel) peel.alpha = 1 - p
        touch(b)
      },
      linear,
    )
    b.scene.set('dough', null)
    b.scene.set('peel', null)
    return
  }
  if (dough && peel) {
    const dx = OVEN_MOUTH.x - dough.x
    const dy = OVEN_MOUTH.y - dough.y
    const px = peel.x
    const py = peel.y
    const ox = dough.x
    const oy = dough.y
    await b.motion.tween(
      420,
      (p) => {
        dough.x = ox + dx * p
        dough.y = oy + dy * p
        peel.x = px + dx * p
        peel.y = py + dy * p
        peel.alpha = p < 0.6 ? 1 : 1 - (p - 0.6) / 0.4
        touch(b)
      },
      easeInOut,
    )
  }
  b.scene.set('peel', null)
  b.sounds.play('latch')
  // BK-112: the dough grows, spreads or stays, then the result sprite.
  const [tx, ty] = TIME_LAPSE[result.band]
  if (dough) {
    await b.motion.tween(
      900,
      (p) => {
        dough.sx = lerp(1, tx, p)
        dough.sy = lerp(1, ty, p)
        touch(b)
      },
      easeOut,
    )
  }
  const r = sprite(result.sprite, OVEN_MOUTH)
  r.alpha = 0
  b.scene.set('result', r)
  await b.motion.tween(
    220,
    (p) => {
      r.alpha = p
      if (dough) dough.alpha = 1 - p
      touch(b)
    },
    linear,
  )
  b.scene.set('dough', null)
}

/**
 * bakery.md §10 and BK-100: the sounds a result makes on the ledge, by band, so every band sounds
 * different as well as looking different (D §11, acceptance 4), for a loaf and for a cake. D §10
 * lists no sound for the two slight misses: a bit flat gets a soft slump and a bit tight a short
 * crack (build choice).
 */
export function bandSounds(band: Band, cake: boolean): readonly SoundName[] {
  switch (band) {
    case 'proper':
      return cake ? ['counterBell'] : ['crackle', 'counterBell']
    case 'flat':
      return ['slump']
    case 'pancake':
      return ['pfff']
    case 'tight':
      return ['crack']
    case 'brick':
      return ['thunk', 'knocks']
  }
}

/** The result comes out onto the oven ledge, with its sound (bakery.md §10) and motion (§9). */
export async function onToLedge(
  b: Beats,
  result: { readonly band: Band; readonly motion: CakeMotion | null; readonly cake: boolean },
): Promise<void> {
  const r = b.scene.get('result')
  if (!r) return
  if (!b.motion.reduced) {
    b.sounds.play('latch')
    const fx = r.x
    const fy = r.y
    await b.motion.tween(
      360,
      (p) => {
        r.x = lerp(fx, LEDGE.x, p)
        r.y = arc(fy, LEDGE.y, 6, p)
        touch(b)
      },
      linear,
    )
  }
  r.x = LEDGE.x
  r.y = LEDGE.y
  touch(b)
  for (const name of bandSounds(result.band, result.cake)) b.sounds.play(name)
  if (result.band === 'proper') {
    await steam(b)
  } else if (result.band === 'brick') {
    if (!b.motion.reduced) {
      await b.motion.tween(
        240,
        (p) => {
          r.y = LEDGE.y + Math.sin(p * Math.PI * 4) * (1 - p)
          touch(b)
        },
        linear,
      )
      r.y = LEDGE.y
    }
  }
  // BK-42: a slight egg miss is the proper cake in motion.
  if (result.motion && !b.motion.reduced) {
    const crack = result.motion === 'rise-less-crack'
    await b.motion.tween(
      crack ? 500 : 800,
      (p) => {
        r.sy = lerp(1, crack ? 0.88 : 0.92, p)
        r.sx = crack ? 1 + Math.sin(p * Math.PI * 6) * 0.015 : 1
        touch(b)
      },
      easeOut,
    )
  } else if (result.motion) {
    r.sy = result.motion === 'rise-less-crack' ? 0.88 : 0.92
    touch(b)
  }
}

/** Steam curls off a proper loaf. */
async function steam(b: Beats): Promise<void> {
  const s = sprite('steam', STEAM)
  s.alpha = 0
  b.scene.set('steam', s)
  if (b.motion.reduced) {
    await fade(b, 'steam', 0, 0.8)
    return
  }
  await b.motion.tween(
    900,
    (p) => {
      s.alpha = 0.85 * Math.min(1, p * 2)
      s.y = lerp(STEAM.y + 10, STEAM.y - 4, p)
      touch(b)
    },
    easeOut,
  )
}

/**
 * The ledge is cleared for the next batch. BK-45: a proper loaf goes on the window rack when the
 * rack is in view; the rack holds 3, the oldest goes when a fourth arrives. Returns the rack's
 * new count.
 */
export async function clearLedge(b: Beats, toRack: boolean, rackCount: number): Promise<number> {
  const r = b.scene.get('result')
  const st = b.scene.get('steam')
  b.scene.set('steam', null)
  if (!r) return rackCount
  if (!toRack) {
    await b.motion.tween(
      b.motion.reduced ? CROSSFADE_MS : 200,
      (p) => {
        r.alpha = 1 - p
        if (st) st.alpha = 0
        touch(b)
      },
      linear,
    )
    if (b.scene.get('result') === r) b.scene.set('result', null)
    return rackCount
  }
  // A full rack: the oldest goes, the others move along.
  let count = rackCount
  if (count >= RACK_PLACES.length) {
    const oldest = b.scene.get('rack-0')
    if (oldest) await fade(b, 'rack-0', 1, 0)
    for (let i = 1; i < RACK_PLACES.length; i++) {
      const s = b.scene.get(`rack-${String(i)}` as SpriteId)
      const at = RACK_PLACES[i - 1]
      if (s && at) {
        s.x = at.x
        s.y = at.y
      }
      b.scene.set(`rack-${String(i - 1)}` as SpriteId, s ?? null)
    }
    count = RACK_PLACES.length - 1
  }
  const place = RACK_PLACES[count]
  if (!place) return count
  const loaf: Sprite = sprite(r.art, place)
  b.scene.set('result', null)
  if (b.motion.reduced) {
    loaf.alpha = 0
    b.scene.set(`rack-${String(count)}` as SpriteId, loaf)
    await fade(b, `rack-${String(count)}` as SpriteId, 0, 1)
  } else {
    const hop = sprite(r.art, LEDGE)
    b.scene.set('hop', hop)
    await b.motion.tween(
      650,
      (p) => {
        hop.x = lerp(LEDGE.x, place.x - place.w / 2, p)
        hop.y = arc(LEDGE.y, place.y - place.h, 40, p)
        hop.sx = hop.sy = lerp(1, 0.5, p)
        touch(b)
      },
      linear,
    )
    b.scene.set('hop', null)
    b.scene.set(`rack-${String(count)}` as SpriteId, loaf)
  }
  return count + 1
}
