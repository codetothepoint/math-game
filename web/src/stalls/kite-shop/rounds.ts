// specs/stalls/w04-kite-shop.md §4: which kites hang on the wall, what can be asked about the lost one and how often, and what comes
// of what a player asked and turned over.
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'
import { ASKS, holds, shapeOf, type Ask, type Shape } from './shapes.ts'

export interface Hung {
  readonly shape: Shape
  /** How far it is turned on its card, in degrees, the way a clock goes. */
  readonly turn: number
}
export interface Job {
  readonly id: string
  readonly kites: readonly Hung[]
  /** What the board has, from its top. */
  readonly asks: readonly Ask[]
  /** How many of those can be asked. */
  readonly most: number
  /** KS-27. */
  readonly named: boolean
  /** Which one is the child's. */
  readonly lost: number
}
/**
 * A round as its id says it: `sq45.re.te:PSW:2n>1` has a square on its point, a rectangle and a triangle with their names, three
 * questions of which two can be asked, and the rectangle is the lost one.
 */
export function jobOf(id: string): Job {
  const [, kites = '', asks = '', most, n, lost] =
    /^([a-z\d.]+):([A-Z]+):(\d)(n?)>(\d)$/.exec(id) ?? []
  return Object.freeze<Job>({
    id,
    kites: kites.split('.').map((k) => {
      const [, shape = '', turn] = /^([a-z]+)(\d*)$/.exec(k) ?? []
      return { shape: shapeOf(shape), turn: Number(turn ?? 0) }
    }),
    asks: ASKS.filter((a) => asks.includes(a)).sort((a, b) => asks.indexOf(a) - asks.indexOf(b)),
    most: Number(most),
    named: n === 'n',
    lost: Number(lost),
  })
}

const POOLS: Readonly<Record<Level, readonly Job[]>> = {
  1: [
    'sq.te.pg.rt.ho:PSWET:3>4',
    'tz.sq.rk.rt.lo:PSWEM:3>3',
    'rh.te.fl.lo.re:PSWEM:3>4',
    'sq.rh.te.bu.re:PSWET:3>3',
    'tz.sq.fl.hx.bo:PSWET:3>4',
    'ct.bo.hx.rt.bu:PSWET:3>2',
    'rh.eq.bu.rt.rk:PSWET:3>3',
    'ct.fl.rk.bo.hx:PSWEM:3>0',
    'ho.rh.eq.ri.bu:PSWET:3>1',
    'hx.ct.rt.rh.eq:PSWEM:3>4',
    'rt.ct.bu.sq.rh:PSWET:3>2',
    'bu.bo.te.rt.rh:PSWET:3>4',
    'eq.bo.rh.sq.hx:PSWEM:3>1',
    'lo.re.hx.eq.fl:PSWET:3>3',
  ].map(jobOf),
  2: [
    'rk.re.fl330.sq45.ho.te.pg:PSWET:3>6',
    're345.hx30.rt90.fl330.eq45.ct340.sl330:PSWTM:3>0',
    'wi45.lo30.bo.kq45.ho330.sl340.eq20:PSWEM:3>2',
    'pg30.di45.wi45.kq330.hx15.ho340.te:PSWEM:3>1',
    'pg345.rk345.sq20.bo345.rt345.rh45.ho15:PSWET:3>6',
    'fl30.rh60.sq45.sl60.ct330.te340.rt345:PSWET:3>4',
    'fl330.eq345.lo15.ri30.bo90.ct345.di45:PSWEM:3>6',
    're30.ct330.hx30.eq15.pg60.ob30.sq30:PSWEM:3>3',
    'bu30.iq.di45.fl60.hx15.eq45.ct30:PSWEM:3>5',
    'rk345.ir.di45.sq45.eq20.ob30.ho:PSWTM:3>0',
    'bo.ho330.rk30.lo60.wi45.sq45.rt330:PSWET:3>4',
    'ct330.rh60.sq30.bu60.iq60.bo.fl330:PSWET:3>0',
    're30.tz60.ir.ho340.rk90.rt90.hx:PSWEM:3>0',
    'ri.eq330.iq.ho90.pg330.rh90.re345:PSWET:3>4',
  ].map(jobOf),
  3: [
    'rt20.te.fl330.ri225.eq15.ob330:SWNIE:3>3',
    'ob105.rt240.te225.fl30.eq60.ri105:SWIE:3>3',
    'te30.rt105.wi45.ob15.eq315.ri:SWNIE:3>4',
    'eq30.ob20.te315.rt.ri340.wi315:SNIE:3>5',
    'fl315.te105.eq120.rt240.ob105.ri20:SWIE:3>0',
    'fl300.te20.rt340.eq60.ob30.ri340:SWNIE:3>1',
    'rt160.ob300.ri.te30.eq340.wi45:SWIE:3>4',
    'eq60.ob200.ri105.te300.fl45.rt75:SNIE:3>2',
    'fl315.eq300.rt15.ob105.ri75.te30:SWIE:3>5',
    'ri.fl315.eq225.ob300.te30.rt15:WNIE:3>1',
    'ri340.ob30.rt160.wi135.eq345.te15:WNIE:3>3',
    'eq200.fl300.te15.ri200.rt345.ob105:SNIE:3>4',
    'te300.ri240.eq20.fl45.rt105.ob20:SNIE:3>0',
    'fl30.te105.ri120.ob300.rt15.eq160:WNIE:3>3',
  ].map(jobOf),
  4: [
    'rh75.sq20.rt300.tz180.pg15.te105.re15.ct75.fl:PDRWE:4n>4',
    'ri105.ct330.di240.ob315.te75.sq15.pg195.eq180.re345:PRWET:4n>5',
    'pg240.rh285.sq45.ct345.eq300.bu15.bo75.wi210.ri165:PDRWE:4n>0',
    'ct135.eq60.te300.wi150.re195.bu345.ri330.di75.sq15:PRWET:4n>4',
    'rh300.ct150.re15.rt105.wi330.eq120.te120.tz15.sq45:DRWET:4n>4',
    'rh105.rt150.ct300.wi30.bu195.eq240.sq45.re165.pg:PDRWE:4n>5',
    'bo285.sq30.te255.rh105.pg15.tz165.eq60.ri120.ct345:PDRET:4n>5',
    'di285.eq120.pg60.wi30.sq45.rt285.ct345.bo285.te240:PRWET:4n>4',
    'sl345.wi210.eq120.bo255.tz15.ri330.te255.di75.sq15:PDRWE:4n>2',
    'sq15.rt315.tz195.pg60.di300.ct315.bo105.ob120.te255:DRWET:4n>4',
    'pg45.bu165.wi210.te255.sq45.re195.ct150.rt285.di60:PDRWE:4n>2',
    'eq60.rt300.rh300.bo90.te105.sl30.wi30.sq45.ct330:PRWET:4n>2',
    'tz345.ct120.sl45.re345.te60.sq15.wi210.rh75.ri345:DRWET:4n>3',
    'ri105.wi150.sl15.sq30.re15.eq120.ct150.di255.tz345:DRWET:4n>7',
  ].map(jobOf),
  5: [
    'rh105.pg345.rk300.fl120.ct240.pa120.rt105.ir345.ge345:PSETM:4>6',
    'lo345.re300.ge345.ho300.di225.eq45.pg315.ob200.rt340.ir15:PSETM:4>0',
    'rh75.ir30.iq135.rt105.sq20.tz225.lo225.eq345.ob20.ct160:PSETM:4>5',
    'ri330.ob30.ct105.iq345.pg60.rh120.lo.te20.bo20.ge75:PSWEM:4>2',
    're60.ge60.kq300.bu30.wi225.lo105.ir.hx15.eq315.ho340:PSETM:4>9',
    'pg340.ct225.te160.lo15.rk315.ri15.ge30.ir200.rh105.hx:PSETM:4>5',
    'pa315.eq120.fl120.re300.ho315.sl345.rt15.sq30.rh300.ir200:PSETM:4>1',
    'tz330.iq45.re315.ho120.rt15.te20.lo15.ge60.di225.ir200:PSETM:4>0',
    'di225.ge200.bu240.hx30.te20.ri300.rk60.re45.pa.ir105:PSETM:4>5',
    'rk45.rh300.ob105.lo160.ct340.ir345.bo15.ho45.ge105.eq225:PSWTM:4>0',
    'bu15.ri240.ge345.eq330.ir200.fl225.rk225.bo.ct120.ho75:PSWTM:4>7',
    'te.ir200.rk20.pa300.rt330.eq60.pg60.rh300.re30.sq45:PSETM:4>6',
    'kq60.wi135.ir160.di135.tz45.ho160.ge330.re340.eq60.ri240:PSETM:4>1',
    'ct345.rt340.lo240.rh60.fl60.tz30.kq120.eq330.bo105.ho120:PSWEM:4>7',
    'ir345.rt60.rh135.sl345.ct105.pa340.re330.kq330.ho225.hx30:PSWEM:4>8',
    'te225.pg240.ge120.di225.ho120.kq240.ct345.ob30.eq300.ri300:PSWEM:4>0',
  ].map(jobOf),
}
export const ROUNDS: Rounds<Job> = {
  fixed: {
    1: 'sq.te.pg.rt.ho:PSWET:3>4',
    2: 'rk.re.fl330.sq45.ho.te.pg:PSWET:3>6',
    3: 'rt20.te.fl330.ri225.eq15.ob330:SWNIE:3>3',
    4: 'rh75.sq20.rt300.tz180.pg15.te105.re15.ct75.fl:PDRWE:4n>4',
    5: 'rh105.pg345.rk300.fl120.ct240.pa120.rt105.ir345.ge345:PSETM:4>6',
  },
  pool: (level) => POOLS[level],
}

// ── what a player did ──
export interface Work {
  /** The questions, in the order they were asked. */
  readonly asked: readonly Ask[]
  /** The kites that are turned over. */
  readonly over: readonly number[]
}
export const NOTHING: Work = { asked: [], over: [] }
export const hung = (j: Job, i: number): Hung => {
  const found = j.kites[i]
  if (!found) throw new Error(`no kite ${String(i)}`)
  return found
}
/** What the child says to a question: whether it is so of the lost one. */
export const answer = (j: Job, a: Ask): boolean => holds(hung(j, j.lost).shape, a)
/** Those that still face the player. */
export const facing = (j: Job, w: Work): number[] =>
  j.kites.flatMap((_, i) => (w.over.includes(i) ? [] : [i]))
export const left = (j: Job, w: Work): number => j.most - w.asked.length
export const canAsk = (j: Job, w: Work, a: Ask): boolean => left(j, w) > 0 && !w.asked.includes(a)
export const ask = (w: Work, a: Ask): Work => ({ ...w, asked: [...w.asked, a] })
export const turn = (w: Work, i: number): Work => ({
  ...w,
  over: w.over.includes(i) ? w.over.filter((q) => q !== i) : [...w.over, i],
})
/** KS-05: the one that is handed over, once it is the only one. */
export function given(j: Job, w: Work): number | null {
  const all = facing(j, w)
  return all.length === 1 ? (all[0] ?? null) : null
}
/** KS-10: what tells a kite from the lost one: the first that was asked about it, or else the first on the board. */
export function differs(j: Job, w: Work, i: number): Ask | null {
  const shape = hung(j, i).shape
  return [...w.asked, ...j.asks].find((a) => holds(shape, a) !== answer(j, a)) ?? null
}

/** What was kept, or null where this build can't read it. */
export function read(was: unknown, j: Job): Work | null {
  if (typeof was !== 'object' || was === null) return null
  const { asked, over } = was as { asked?: unknown; over?: unknown }
  if (!Array.isArray(asked) || !Array.isArray(over)) return null
  const fits = (all: unknown[], ok: (x: unknown) => boolean): boolean =>
    all.every(ok) && new Set(all).size === all.length
  if (asked.length > j.most || !fits(asked, (a) => j.asks.includes(a as Ask))) return null
  if (
    !fits(over, (i) => Number.isInteger(i) && (i as number) >= 0 && (i as number) < j.kites.length)
  )
    return null
  return { asked: asked as Ask[], over: over as number[] }
}
