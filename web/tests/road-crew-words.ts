// RC-11 and RC-20 (specs/stalls/w04-road-crew.md): which thing on the field of Road Crew each proper word stands by, worked out from the drawing.
import type { Peg, Road } from '../src/stalls/road-crew/geo.ts'
import { laid, type Job, type Work } from '../src/stalls/road-crew/rounds.ts'
import { TAG } from '../src/stalls/road-crew/words.ts'
import type { Level } from '../src/stalls/shop/climb.ts'
import { answer, crossAt, jobOf, planOf, stand, type Size } from './road-crew-hands.ts'
import { inkOf, run, type Stand } from './shop-stand.ts'

type Box = readonly [x: number, y: number, w: number, h: number]
type Stretch = readonly [Size, Size]
const need = <T>(x: T | null | undefined): T => {
  if (x === null || x === undefined) throw new Error('nothing there')
  return x
}
/** Opens a round that is ready, and sees it to its end at once by a tap. */
export function shown(level: Level, window: Size, id?: string): Stand {
  const g = stand(level, window, answer(jobOf(level, id)), id, true)
  g.press('Open the roads')
  run(0.7)
  g.tap([window[0] / 2, window[1] / 2])
  run(0.1)
  return g
}
/** From the edge of a box to the nearest spot of a stretch. */
function off([x, y, w, h]: Box, [[x0, y0], [x1, y1]]: Stretch): number {
  let least = Infinity
  for (let i = 0; i <= 60; i++) {
    const [u, v] = [x0 + ((x1 - x0) * i) / 60, y0 + ((y1 - y0) * i) / 60]
    least = Math.min(
      least,
      Math.hypot(Math.max(x - u, 0, u - x - w), Math.max(y - v, 0, v - y - h)),
    )
  }
  return least
}
const turn = (o: Size, a: Size, b: Size): number => {
  const d =
    ((Math.atan2(b[1] - o[1], b[0] - o[0]) - Math.atan2(a[1] - o[1], a[0] - o[0])) * 180) / Math.PI
  return ((d + 540) % 360) - 180
}

/** Every word that stands by another thing than its own, or by nothing, in the round as it is drawn now. */
export function strays(
  g: Stand,
  job: Job,
  window: Size,
  work: Work = answer(job),
): readonly string[] {
  const p = planOf(job, window)
  const roads = laid(job, work)
  const at = (q: Peg | readonly [number, number]): Size => {
    const c = p.at(q)
    return [c.x, c.y]
  }
  const art = need(g.root.getElementById('art'))
  const svg = art.innerHTML
  const tags = inkOf(art)
    .filter((t) => Object.values<string>(TAG).includes(t.words))
    .flatMap((t) => (t.on ? [{ text: t.words, box: t.on.spot as Box }] : []))
  const field = p.field
  const inField = ([x, y]: Size): boolean =>
    x > field.x && x < field.x + field.w && y > field.y && y < field.y + field.h
  const ray = (r: Road): Stretch => {
    const [a, b] = [at(r.a), at(r.b)]
    const d = Math.hypot(b[0] - a[0], b[1] - a[1])
    const to = (t: number): Size => [a[0] + ((b[0] - a[0]) * t) / d, a[1] + ((b[1] - a[1]) * t) / d]
    let t = 0
    while (inField(to(t))) t += 4
    return [a, to(t)]
  }
  const arrows = [
    ...svg.matchAll(
      /translate\(([-\d.]+) ([-\d.]+)\)(?: rotate\(([-\d.]+)\))?"><path d="M0 0H([\d.]+)M/g,
    ),
  ].map((m): Stretch => {
    const [x = 0, y = 0, deg = 0, long = 0] = m.slice(1).map((v) => Number(v ?? 0))
    const a = (deg * Math.PI) / 180
    return [
      [x, y],
      [x + Math.cos(a) * long, y + Math.sin(a) * long],
    ]
  })
  const squares = [
    ...svg.matchAll(
      /d="M[-\d.]+ [-\d.]+L([-\d.]+) ([-\d.]+)L[-\d.]+ [-\d.]+" fill="none" stroke="#fffdf4"/g,
    ),
  ].map((m): Size => [Number(m[1]), Number(m[2])])
  /** How far a spot is from all of a line, in dp. */
  const from = (r: Road, [x, y]: Size): number => {
    const [[x0, y0], [x1, y1]] = [at(r.a), at(r.b)]
    return Math.abs((x1 - x0) * (y - y0) - (y1 - y0) * (x - x0)) / Math.hypot(x1 - x0, y1 - y0)
  }
  const near = (r: Road, q: Size): boolean => from(r, q) < 16 * p.s
  /** Each rule's own things: where its word belongs. */
  const things: { readonly text: string; readonly own: readonly Stretch[] }[] = []
  const wrong: string[] = []
  const corners: { readonly text: string; readonly o: Size; readonly u: Size; readonly v: Size }[] =
    []
  for (const rule of job.rules) {
    const [r, t] = [need(roads[rule.who]), need(roads[rule.to])]
    if (rule.is === 'beside')
      things.push({
        text: TAG.beside,
        own: arrows.filter(([a, b]) => (near(r, a) && near(t, b)) || (near(t, a) && near(r, b))),
      })
    else if (rule.is === 'joins') things.push({ text: TAG.segment, own: [[at(r.a), at(r.b)]] })
    else if (r.sort === 'ray' && t.sort === 'ray')
      corners.push({
        text: { narrow: TAG.narrow, wide: TAG.wide, square: TAG.right }[rule.is],
        o: at(r.a),
        u: at(r.b),
        v: at(t.b),
      })
    else {
      const c = at(need(crossAt(r, t)))
      const by = ([x, y]: Size): number => Math.hypot(x - c[0], y - c[1])
      const [q] = squares.toSorted((a, b) => by(a) - by(b))
      things.push({ text: TAG.square, own: q ? [[q, q]] : [] })
    }
    if (r.sort === 'ray' && t.sort !== 'ray') things.push({ text: TAG.ray, own: [ray(r)] })
  }
  for (const c of corners) {
    const tag = tags.find((t) => t.text === c.text)
    if (!tag) {
      wrong.push(`no ${c.text}`)
      continue
    }
    const [x, y, w, h] = tag.box
    const mid: Size = [x + w / 2, y + h / 2]
    const wide = turn(c.o, c.u, c.v)
    const inside = (v: Size): boolean => {
      const d = turn(c.o, c.u, v) * Math.sign(wide)
      return d > 0 && d < Math.abs(wide)
    }
    // As far out as its arc, and not in another that lies in it.
    const arcs = [...svg.matchAll(/A([\d.]+) [\d.]+ 0 0 [01] [-\d.]+ [-\d.]+"/g)].map((m) =>
      Number(m[1]),
    )
    const out = Math.max(...arcs, 62 * p.s)
    if (!inside(mid)) wrong.push(`${c.text} is outside its corner`)
    if (off(tag.box, [c.o, c.o]) > out) wrong.push(`${c.text} is past its arc`)
    for (const o of corners) {
      if (o === c || !inside(o.u)) continue
      const d = turn(c.o, o.u, mid) * turn(c.o, o.u, o.v)
      if (d > 0) wrong.push(`${c.text} is in ${o.text}`)
    }
  }
  for (const { text, own } of things) {
    const mine = tags.filter((t) => t.text === text)
    const to = (box: Box): number => Math.min(...own.map((q) => off(box, q)))
    const [tag] = mine.toSorted((a, b) => to(a.box) - to(b.box))
    if (!tag) {
      wrong.push(`no ${text}`)
      continue
    }
    const d = to(tag.box)
    // A house may stand between a square corner and its word.
    if (d > (text === TAG.square ? Math.max(80 * p.s, 50) + 4 : 44 * p.s + 4))
      wrong.push(`${text} is ${d.toFixed(0)} off`)
    // A square corner or a green road may be right beside anything, but nothing else is taken for the bridge, or for an arrow.
    for (const o of things)
      if (
        o.text !== text &&
        (o.text === TAG.segment || o.text === TAG.beside) &&
        Math.min(...o.own.map((q) => off(tag.box, q))) < Math.min(d, 20 * p.s) &&
        (text !== TAG.square || d > 36 * p.s)
      )
        wrong.push(`${text} is nearer to ${o.text}`)
  }
  return wrong
}
