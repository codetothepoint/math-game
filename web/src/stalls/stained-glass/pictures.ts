// The pictures of Stained Glass (specs/stalls/w04-stained-glass.md §4). Only as much of each is written down as the fold line
// leaves over, so that the rest can't be anything but its match.
import { CELLS, EMPTY, flip, N, twin, type Fold, type Pane } from './panes.ts'

export interface Picture {
  readonly name: string
  readonly folds: readonly Fold[]
  /** All of it, row by row. */
  readonly panes: readonly Pane[]
}
/** A half as wide as it is written: panes of one letter, or with spaces between them where there are half panes. */
const row = (s: string): Pane[] => (s.includes(' ') ? s.split(' ') : [...s])
function whole(name: string, folds: readonly Fold[], known: readonly (Pane | null)[]): Picture {
  const out = [...known]
  for (const f of folds)
    for (let k = 0; k < CELLS; k++) {
      const p = out[twin(k, f)]
      if (out[k] === null && p) out[k] = flip(p, f)
    }
  return { name, folds, panes: out.map((p) => p ?? EMPTY) }
}
const grid = (rows: readonly string[], at: (row: number) => number): (Pane | null)[] => {
  const out: (Pane | null)[] = Array.from({ length: CELLS }, () => null)
  rows.forEach((s, r) => {
    row(s).forEach((p, i) => {
      out[r * N + at(r) + i] = p
    })
  })
  return out
}
/** The left half of six rows. */
const upright = (name: string, ...rows: readonly string[]): Picture =>
  whole(
    name,
    [0],
    grid(rows, () => 0),
  )
/** The top three rows. */
const level = (name: string, ...rows: readonly string[]): Picture =>
  whole(
    name,
    [90],
    grid(rows, () => 0),
  )
/** Each row from the line on to the right: the line leans left, from the top left to the bottom right. */
const left = (name: string, ...rows: readonly string[]): Picture =>
  whole(
    name,
    [135],
    grid(rows, (r) => r),
  )
/** The same picture the other way round: the line leans right. */
const right = (name: string, ...rows: readonly string[]): Picture => {
  const { panes } = left(name, ...rows)
  return {
    name,
    folds: [45],
    panes: panes.map((_, k) => flip(panes[twin(k, 0)] ?? EMPTY, 0)),
  }
}
/** The top left quarter. */
const quarter = (name: string, ...rows: readonly string[]): Picture =>
  whole(
    name,
    [0, 90],
    grid(rows, () => 0),
  )

export const PICTURES = {
  // ── level 1 ──
  butterfly: upright('A butterfly', 'pp.', 'pvp', '.pb', '.ob', 'oyb', 'oo.'),
  crab: upright('A crab', 'r..', 'r.y', '.rr', 'rrr', '.ro', 'r..'),
  owl: upright('An owl', 'v..', 'vvv', 'vyv', 'vvo', 'vpp', '.vv'),
  mushroom: upright('A mushroom', '.rr', 'ryr', 'rrr', '..p', '..p', 'ggg'),
  boat: upright('A boat', '..o', '.yb', 'rrr', 'rrr', '.rr', 'bbb'),
  clown: upright('A clown', '..r', 'oyy', 'oby', '.yr', 'yrr', '.yy'),
  frog: upright('A frog', 'g..', 'gyg', 'ggg', 'grr', 'ggg', 'y.g'),
  cat: upright('A cat', 'o..', 'ooo', 'ogo', 'oop', 'opo', '.oo'),
  flower: upright('A flower', '.pp', 'ppy', 'ppy', '.pp', 'g.g', '.gg'),
  firtree: upright('A fir tree', '..y', '..g', '.gr', '.gg', 'gbg', '..o'),
  robot: upright('A robot', 'r..', 'bbb', 'byb', 'bbb', 'brr', '.bb'),
  heart: upright('A heart', 'pp.', 'prp', 'prr', '.pr', '..p', '...'),
  balloon: upright('A hot-air balloon', '.ry', 'rry', 'rry', '.ry', '...', '..o'),
  penguin: upright('A penguin', '.bb', 'bbb', 'byb', 'b.o', 'b..', '.oo'),
  // ── level 2 ──
  rocket: level('A rocket', 'r.....', 'orr...', 'yobrrr'),
  lake: level('Hills and a lake', '...y..', '.g..g.', 'gggggg'),
  airplane: level('An airplane', '.r....', '.rr...', 'rbbbby'),
  bee: level('A bee', '..bb..', '..bb..', 'yvyvyv'),
  car: level('A car', '.v..v.', 'rrrrrr', 'yrbrro'),
  candy: level('A candy', 'p....p', 'pprrpp', '.prrp.'),
  pencil: level('A pencil', '......', 'poooy.', 'poooyv'),
  koi: level('A goldfish', 'o..bb.', 'oobbbb', '.obbvb'),
  leaf: left('A leaf', '.ggg..', 'gggg.', 'ygg.', 'yg.', 'y.', 'o'),
  strawberry: left('A strawberry', 'ggg...', 'grrr.', 'ryr.', 'rr.', 'r.', '.'),
  sun: left('The sun', 'yyy.oo', 'yy..o', 'y...', 'o..', 'o.', '.'),
  carrot: right('A carrot', '.gg...', 'goo..', 'ooo.', 'oo.', 'o.', 'o'),
  icecream: right('An ice cream', 'ppp...', 'ppp..', 'vpo.', 'oo.', 'o.', 'o'),
  climber: right('A jet going up', 'y.....', 'bb...', 'brrr', 'bb.', 'br', 'b'),
  // ── level 3 ──
  ladybug: upright('A ladybug', '..v', '.vv', 'rrv', 'ryr', 'yrr', '.rr'),
  lion: upright('A lion', 'ooo', 'ooy', 'oby', 'oyr', 'oyy', '.oo'),
  turtle: upright('A turtle', '..y', 'y.g', '.gg', '.gb', 'ygg', '..y'),
  lamp: upright('A lamp', '.yy', '.yy', 'yyy', '..b', '..b', '.bb'),
  submarine: level('A submarine', '...o..', 'o.yyy.', 'oyybyy'),
  key: level('A key', '.yyy..', '.y.y..', '.yyyyo'),
  castle: level('A castle by a lake', 'v.v.v.', 'vvvvv.', 'vyvyvg'),
  dragonfly: level('A dragonfly', '..b.b.', '..bbb.', 'vvvvvy'),
  tulip: left('A tulip', 'r.rr..', 'prrr.', 'prr.', 'g.g', 'g.', 'g'),
  swallow: left('A swallow', 'o.....', 'bb..b', 'vbbb', 'vb.', '.b', '.'),
  squid: left('A squid', 'vv....', 'vvv..', 'yvv.', 'vvp', 'p.', 'p'),
  arrow: right('An arrow', 'rrrr..', 'y....', 'y...', 'y..', 'y.', 'y'),
  kite: right('A kite', 'rrr...', 'ybb..', 'yb..', 'y..', 'g.', 'g'),
  brush: right('A paintbrush', 'ppp...', 'ppp..', 'py..', 'o..', 'o.', 'o'),
  // ── level 4 ──
  fox: upright('A fox', 'o3 . .', 'o o3 .', 'o o o', 'o b o', 'o1 o y', '. o1 r'),
  house: upright('A house', '. . r2', '. r2 r', 'r2 r r', 'y y y', 'y b o', 'y y o'),
  spaceship: upright('A spaceship', '. . r2', '. v2 v', '. v y', '. v v', 'r2 v v', 'r . o1'),
  gem: upright('A gem', '. b2 b', 'b2 b v', 'b v v', 'b1 b v', '. b1 b', '. . b1'),
  bigheart: upright('A big heart', 'r2 r r3', 'r r r', 'r p r', 'r1 r r', '. r1 r', '. . r1'),
  ship: upright('A sailing ship', '. y2 y', '. y y', 'y2 y y', '. . o', 'r r r', 'r1 r r'),
  tent: upright('A circus tent', '. . y2', '. r2 y', 'r2 r y', 'r r y', 'r r v', 'r r v'),
  bat: upright('A bat', 'v3 . v3', 'v v3 v', 'v v y', 'v v v', 'v1 v1 v', '. . v1'),
  fish: level('A fish with fins', '. . b2 b3 . .', 'o3 b2 b b b3 .', 'o1 b b v b b3'),
  pen: level('A crayon', '. . . . . .', 'g g g g g3 .', 'g y y g g p3'),
  jet: level('A jet', 'r3 . . . . .', 'r r3 b3 . . .', '. b b b y b3'),
  bow: level('A bow', 'p3 . . . . p2', 'p p3 . . p2 p', 'p p v v p p'),
  bigpencil: left('A big pencil', 'p p3 . . . .', 'y y3 . . .', 'y y3 . .', 'y y3 .', 'y y3', 'v'),
  bigarrow: right('A big arrow', 'r r r r0 . .', 'r r0 . . .', 'y y3 . .', 'y y3 .', 'y y3', 'y'),
  // ── level 5 ──
  snowflake: quarter('A snowflake', 'b.b', '.bv', 'bvv'),
  sunflower: quarter('A sunflower', '.yy', 'yyo', 'yoo'),
  redflower: quarter('A red flower', 'g.r', '.ro', 'roy'),
  eye: quarter('An eye', '...', '.bb', 'bgv'),
  bowtie: quarter('A bow tie', 'r..', 'rr.', 'ryv'),
  drone: quarter('A drone', 'oo.', 'o.r', '.rr'),
  ball: quarter('A basketball', '..o', '.oo', 'ooy'),
  button: quarter('A button', '.pp', 'ppp', 'pp.'),
  web: quarter('A spider’s web', 'v.v', '.vb', 'vby'),
  goggles: quarter('Goggles', '...', 'ooo', 'obo'),
  rose: quarter('A rose window', 'ryb', 'yrv', 'bvy'),
  sandglass: quarter('An hourglass', 'vvv', '.py', '..y'),
  compass: quarter('A compass star', '..r', '.yr', 'rrb'),
  lollies: quarter('Two lollipops', '.rr', '.rp', '..g'),
} as const
export type PictureId = keyof typeof PICTURES
