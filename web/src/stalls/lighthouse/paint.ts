// How Lighthouse is drawn (specs/stalls/w04-lighthouse.md §2 and §3): in layers, each drawn again only when what it is made from is
// different, and everybody at sea in a group of their own that moves.
import type { Stage } from '../../town-games/stage.ts'
import { callCard, whyCard } from './card.ts'
import { arm, face, fromBuoy, knob, light, lighthouse, numbers, slice, turnTag } from './dial.ts'
import type { Plan } from './plan.ts'
import { onDial, type Job, type Work } from './rounds.ts'
import { beamOf, cleared, clearSea, clips, gallery, shore, signs } from './sea.ts'
import {
  flashAt,
  fogAt,
  joyAt,
  parade,
  part,
  party,
  rescue,
  TIMES,
  visit,
  waiting,
  type Sprite,
} from './show.ts'

/** What comes of a flash, as long as it can be seen. */
export interface Flash {
  readonly what: 'find' | 'miss'
  /** Where the lamp pointed, and which boat or which visitor comes up. */
  readonly place: number
  readonly i: number
  t: number
  rang: boolean
}
export interface Scene {
  readonly job: Job
  readonly plan: Plan
  /** Goes up with each window, so that everything is drawn again. */
  readonly window: number
  readonly work: Work
  readonly flash: Flash | null
  /** How far round the lamp is drawn, on its way to where it is. */
  readonly seen: number
  /** Seconds into the result, once there is one. */
  readonly end: number | null
  /** A boat at the pier that does it again, because somebody asked. */
  readonly again: { readonly i: number; readonly t: number } | null
  readonly held: boolean
  /** Seconds that the knob has been asking to be taken. */
  readonly called: number
}

export function painter(stage: Stage): (scene: Scene) => void {
  const layer = (): SVGGElement => stage.group()
  const clipG = layer()
  /** What the player has cleared of fog, what is being cleared, and the whole sea without any (§3). */
  const fogG = layer()
  const [lookedG, freshG, waterG] = Array.from({ length: 3 }, () => stage.group(fogG)) as [
    SVGGElement,
    SVGGElement,
    SVGGElement,
  ]
  /** The beam lies over the pier, and under the signs and whoever stands on the gallery. */
  const [landG, beamG, signG] = Array.from({ length: 3 }, layer) as [
    SVGGElement,
    SVGGElement,
    SVGGElement,
  ]
  for (const g of [lookedG, freshG]) g.setAttribute('clip-path', 'url(#lit)')
  beamG.setAttribute('clip-path', 'url(#beam)')
  /** The dial: its face, the turn so far, the arm, the numbers and the knob. Whoever is at sea is under the arm and the knob. */
  const [faceG, lightG, sliceG, lineG, waitG, overG, armG, numberG, tagG, knobG, lampG] =
    Array.from({ length: 11 }, layer) as [
      SVGGElement,
      SVGGElement,
      SVGGElement,
      SVGGElement,
      SVGGElement,
      SVGGElement,
      SVGGElement,
      SVGGElement,
      SVGGElement,
      SVGGElement,
      SVGGElement,
    ]
  const [partyG, cardG] = [layer(), layer()]
  const made = new WeakMap<Element, string>()
  /** A layer is only drawn again when what it is made from is different. */
  function once(g: Element, from: readonly unknown[], svg: () => string): void {
    const key = from.join()
    if (made.get(g) === key) return
    made.set(g, key)
    g.innerHTML = svg()
  }
  const shown = (g: SVGGElement, k: number): void => {
    g.style.display = k > 0 ? '' : 'none'
    g.style.opacity = k < 1 ? k.toFixed(2) : ''
  }
  /** Everybody in a layer, each in a group of their own. */
  function crowd(parent: SVGGElement, all: readonly Sprite[]): void {
    while (parent.children.length < all.length) stage.group(parent)
    for (const [i, g] of [...(parent.children as unknown as Iterable<SVGGElement>)].entries()) {
      const s = all[i]
      if (!s) {
        once(g, [], () => '')
        continue
      }
      once(g, [s.key], s.svg)
      shown(g, s.shows ?? 1)
      g.setAttribute(
        'transform',
        `translate(${s.x.toFixed(1)} ${s.y.toFixed(1)})${s.turn ? ` rotate(${s.turn.toFixed(1)})` : ''} scale(${s.k.toFixed(3)})`,
      )
    }
  }

  function fog({ job, plan: g, window, work, flash, seen, end }: Scene, left: number): void {
    const [miss, find] = [flash?.what === 'miss', flash?.what === 'find' ? flash : null]
    const t = end ?? flash?.t ?? 0
    once(clipG, [window], () => clips(g))
    once(landG, [window, job.id], () => shore(g))
    once(signG, [window, job.id, left > 0], () => (left > 0 ? signs(g, g.buoy) : '') + gallery(g))
    if (left < 1) once(waterG, [window], () => clearSea(g))
    shown(waterG, 1 - left)
    // The last one looked at is still clearing.
    const old = miss ? work.looked.slice(0, -1) : work.looked
    once(lookedG, [window, job.id, ...old], () => old.map((d) => cleared(g, d, job.beam)).join(''))
    const fresh =
      end !== null
        ? onDial(job.from + work.turned)
        : (find?.place ?? (miss ? work.looked.at(-1) : undefined))
    if (fresh !== undefined)
      once(freshG, [window, job.id, fresh], () => cleared(g, fresh, job.beam))
    shown(
      freshG,
      fresh === undefined
        ? 0
        : find
          ? part(t, 0, 0.2) - part(t, TIMES.joy, TIMES.home)
          : part(t, 0, 0.2),
    )
    const lit = end !== null || flash ? flashAt(t) : 0
    const still = find && t < TIMES.hold ? find.place : null
    const at = still ?? job.from + seen
    const clear = work.looked.includes(onDial(Math.round(at)))
    const bright = find && still === null ? 0 : Math.round(lit * 12) / 12
    once(beamG, [window, job.id, at, bright, clear], () => beamOf(g, at, job.beam, bright, clear))
    shown(beamG, left)
  }
  return (scene) => {
    const { job, plan: g, window, work, flash, seen, end, again, held, called } = scene
    const left = end === null ? 1 : fogAt(end)
    fog(scene, left)
    const key = [window, job.id]
    const call = job.calls[work.found]
    const points = job.from + seen
    once(faceG, key, () => face(g, job.marks))
    once(lineG, key, () => fromBuoy(g, job.from))
    once(lightG, [...key, points], () => light(g, points, job.beam))
    once(sliceG, [...key, seen, call?.back], () => slice(g, job.from, seen, call?.back ?? false))
    once(armG, [...key, seen], () => arm(g, points))
    once(numberG, key, () => numbers(g, job.from))
    // LH-19: where a turn starts at the buoy, the dial's own numbers don't say how far it was.
    const told = job.from > 0 && seen === work.turned && work.looked.at(-1) === onDial(points)
    once(tagG, [...key, told && seen], () => (told ? turnTag(g, job.from, seen) : ''))
    const wave =
      called > 9 || work.turned !== 0 || flash ? 0 : Math.max(0, Math.sin(called * 3.6)) ** 2
    once(knobG, [...key, seen, held, wave.toFixed(2)], () => knob(g, points, held, wave))
    for (const it of [faceG, sliceG, lightG, lineG, armG, numberG, tagG, knobG, lampG])
      shown(it, left)
    once(lampG, [...key, seen], () => lighthouse(g, points))
    const find = flash?.what === 'find' ? flash : null
    crowd(waitG, end === null ? waiting(g, job, work.found - (find ? 1 : 0)) : [])
    crowd(
      overG,
      end !== null
        ? parade(g, job, end, again && [again.i, again.t])
        : find
          ? rescue(g, job, find.i, find.t)
          : flash
            ? visit(g, flash.place, flash.i, flash.t)
            : [],
    )
    const fall = end === null ? 0 : Math.round(end * 25) / 25
    once(partyG, [window, fall], () => (fall ? party(g, fall) : ''))
    const pop = find ? part(find.t, TIMES.call, TIMES.call + 0.3) : 1
    const found = end === null ? work.found : 3
    const why =
      end === null
        ? null
        : [0, 1, 2].map((i) => Math.round(part(end ?? 0, joyAt(i), joyAt(i) + 0.6) * 16) / 16)
    once(cardG, [...key, found, pop, why?.[0] ? why : 0], () =>
      why?.[0] ? whyCard(g, job, why) : callCard(g, job, found, end === null ? pop : 0),
    )
  }
}
