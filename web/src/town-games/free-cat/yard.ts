// The rules of free the cat (specs/games/w04-port-ledger.md PG-301 to PG-307). A yard is written out row by row: a dot is an empty
// square, c the cat, and each letter a crate.
export const SIDE = 6
const SQUARES = SIDE * SIDE
/** The row the gap in the fence is at the end of. */
export const GAP = 2
/** Slides on the shortest way out: 3 or 4 on the first step, and two more on each after it (PG-305). */
export const STEPS: readonly (readonly string[])[] = [
  [
    'HH....EEECCCJJc.AGDD..AGB..FFFBKKKII',
    '....F.JJC.FIEECBFIHGCBAAHGcB..H..DDD',
    'GGGJJJFFDDD...cH..EIIHAAE..HCCE..BBB',
    'ID.GGGID.KKKI.cAH.JJ.AH.EEEA.FBBBCCF',
    'GGHAAA..H.II.JJJFKDDc.FKECCCFKE...BB',
  ],
  [
    'I.A..DIKAC.DHKACEDHKcCE.JF.GGGJF..BB',
    'HHDDD.IIIJJJG.AACCG..BBB...EE..cFF..',
    '.HHHBBAAA.DD..JJEG.FFFEGCCc.E....III',
    '..JJIIEEAACF..DKCFH.DKB.Hc..B.HGGGB.',
    'ICCCDDIGcF.HIGEFKH.GEFK..B.AJ..B.AJ.',
  ],
  [
    'FB.E..FBcEGGKBDDIIK.AHH.K.ACC...A.JJ',
    'JJI.AFEEI.AFHGGGAFH.....Hc.BDDCC.B..',
    'DDHA..FGHABBFG....FEECCCcKK....JJJII',
    '..HAAAE.H.IFEBBBIFC.c.IFC..GDDC..GJJ',
    '.IIIFFcGG..EACJHHEACJ.BD.CJ.BD....BD',
  ],
  [
    'HHc...A.FFG.AEEEGI.JKKGI.JLLBBDDCC..',
    'IFFF..I.CEJJc.CEDGBAAADGB.HHD....KKK',
    '.GGGFF..DDJJ...AAAcHH.K.E.B.KCE.BIIC',
    'HHHDD.FFAAA.GGG...JJBBB.E..CCCE.cII.',
    'BFFGIIBAAGJ..HCCJ..HKKJ.MM..DELLc.DE',
  ],
  [
    'EJDDK.EJA.K.ECALHH.CFL....FBGI.cFBGI',
    '.J.CCC.J.BAH..cBAHFFFBKKEGGGDDE..III',
    '.FFFHHAAIICBJLc.CBJLDGGBKKDE.....EMM',
    '.A.HH.KA.BCCKEEBJ.I..BJ.I.cFF.IGGGDD',
    'F.KJCCF.KJAGFcI.AGLHIDDDLHEEE.BBB...',
  ],
  [
    'JBBBC.Jc..C.E..FC.E.IFHHE.IFDDAAGG..',
    '.cJ.IB..J.IBG.EDIBG.EDFFKAADLLK.CCHH',
    '.I.....IAAGGHHBEE.C.BKDDCFFK..C.cJJJ',
    'EEKKG.LLc.G..A.III.A.BBFJA.DDFJHHCCF',
    'LAIIJJLAcE..LA.EBFDHHGBFD..GKKD.CC..',
  ],
]
/** Cats freed on a step before the next step. */
const ENOUGH = 2

export interface Crate {
  readonly id: string
  /** It slides up and down, not left and right. */
  readonly tall: boolean
  /** The row it lies in, or the column. */
  readonly line: number
  /** Where along that its first square is. */
  readonly from: number
  readonly long: number
}
export interface Yard {
  readonly step: number
  readonly which: number
  /** Every square as it is now. */
  readonly now: string
  /** Cats freed on this step. */
  readonly freed: number
}
const start = (step: number, which: number): string => STEPS[step]?.[which] ?? ''
export const NEW: Yard = { step: 0, which: 0, now: start(0, 0), freed: 0 }

export const crates = (now: string): Crate[] =>
  [...new Set(now)]
    .filter((c) => c !== '.' && c !== 'c')
    .sort()
    .map((id) => {
      const [a, b, z] = [now.indexOf(id), now.indexOf(id, now.indexOf(id) + 1), now.lastIndexOf(id)]
      const tall = b - a === SIDE
      const [x, y] = [a % SIDE, Math.floor(a / SIDE)]
      return {
        id,
        tall,
        line: tall ? x : y,
        from: tall ? y : x,
        long: (z - a) / (tall ? SIDE : 1) + 1,
      }
    })
const square = (c: Crate, i: number): number => (c.tall ? i * SIDE + c.line : c.line * SIDE + i)
export const cat = (now: string): readonly [x: number, y: number] => {
  const i = now.indexOf('c')
  return [i % SIDE, Math.floor(i / SIDE)]
}
/** How far a crate can go: the least and the most that `from` can be. */
export function room(now: string, c: Crate): readonly [number, number] {
  let [a, b] = [c.from, c.from]
  while (a > 0 && now[square(c, a - 1)] === '.') a--
  while (b + c.long < SIDE && now[square(c, b + c.long)] === '.') b++
  return [a, b]
}
export function slide(now: string, c: Crate, to: number): string {
  const [a, b] = room(now, c)
  const from = Math.max(a, Math.min(b, to))
  const all = [...now].map((s) => (s === c.id ? '.' : s))
  for (let i = 0; i < c.long; i++) all[square(c, from + i)] = c.id
  return all.join('')
}
/** The cat's way out, square by square, or null while it is boxed in (PG-302). */
export function wayOut(now: string): (readonly [x: number, y: number])[] | null {
  const from = now.indexOf('c')
  const came = new Map<number, number>([[from, from]])
  const line = [from]
  for (const i of line) {
    if (i === GAP * SIDE + SIDE - 1) {
      const way = [i]
      for (let j = i; j !== from;) {
        j = came.get(j) ?? from
        way.unshift(j)
      }
      return way.map((s) => [s % SIDE, Math.floor(s / SIDE)])
    }
    const x = i % SIDE
    for (const j of [x < SIDE - 1 ? i + 1 : -1, x > 0 ? i - 1 : -1, i + SIDE, i - SIDE])
      if (now[j] === '.' && !came.has(j)) {
        came.set(j, i)
        line.push(j)
      }
  }
  return null
}
export const isFree = (now: string): boolean => wayOut(now) !== null

export const again = (y: Yard): Yard => ({ ...y, now: start(y.step, y.which) })
/** Another yard of a step, never the one just played. */
export function another(random: () => number, y: Yard, step = y.step): Yard {
  const some = (STEPS[step] ?? []).map((_, i) => i).filter((i) => step !== y.step || i !== y.which)
  const which = some[Math.floor(random() * some.length)] ?? 0
  return { ...y, step, which, now: start(step, which) }
}
/** The yard after a cat is freed: two of them bring the next step, and the last step goes on (PG-305). */
export function next(random: () => number, y: Yard): Yard {
  const up = y.freed + 1 >= ENOUGH && y.step < STEPS.length - 1
  return up
    ? { ...another(random, y, y.step + 1), freed: 0 }
    : { ...another(random, y), freed: Math.min(ENOUGH, y.freed + 1) }
}

export const write = (y: Yard): string =>
  `${String(y.step)}:${String(y.which)}:${String(y.freed)}:${y.now}`
export function read(text: string): Yard | null {
  const m = /^(\d):(\d):(\d):([A-Zc.]{36})$/.exec(text)
  if (!m) return null
  const [step, which, freed, now] = [Number(m[1]), Number(m[2]), Number(m[3]), m[4] ?? '']
  const was = start(step, which)
  if (!was || freed > ENOUGH || now.length !== SQUARES || now.indexOf('c') !== was.indexOf('c'))
    return null
  // the same crates, each still in its own row or column
  const [a, b] = [crates(was), crates(now)]
  const same =
    a.length === b.length &&
    a.every((c, i) => {
      const d = b[i]
      const whole = d && [...now].filter((s) => s === d.id).length === d.long
      return whole && c.id === d.id && c.tall === d.tall && c.line === d.line && c.long === d.long
    })
  return same ? { step, which, freed, now } : null
}
