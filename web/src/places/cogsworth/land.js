// The lie of Evenwheel (specs/design/world-04/cogsworth/evenwheel.md §3), as plain numbers. x runs east, z runs south, and (0, 0) is
// the middle of the ring, where all four cogs face each other.

/** The usual view looks north-west, from the gardens and the river. */
export const YAW = Math.PI / 4
const TAU = Math.PI * 2

/* ---- the ring ---- */
/** So much of a cog's radius goes to each tooth, so any two of them mesh. */
export const PER_TOOTH = 0.3
/** How far a tooth reaches past that radius, how deep the gaps go, and how wide it is at its foot and its tip, of the way to the next. */
export const TOOTH = { out: 0.42, deep: 0.52, foot: 0.62, tip: 0.36 }
/** The dark paving round the teeth goes so far past the radius. Where two cogs meet, it is what lies between their teeth. */
export const RIM = 0.72

/**
 * The four cogs. r: the radius at which they touch. turn: which way its first tooth points, from east towards south. Four circles that
 * touch in a ring can be pushed into many shapes; in this one a tooth lies in a gap at all four places. hub: how far its round
 * middle goes. bed: how far out the flowers are, of the lawns between its spokes. tone: by turns, all the way round.
 */
export const COGS = [
  { id: 'clock', teeth: 30, x: -8.5508, z: -7.7668, turn: 0, spokes: 6, hub: 3.55, tone: 0 },
  { id: 'hall', teeth: 24, x: 7.5682, z: -6.1495, turn: 0.0941, spokes: 4, hub: 2.3, tone: 1 },
  { id: 'garden', teeth: 20, x: 5.1499, z: 6.8271, turn: 0.1353, spokes: 5, hub: 2.25, tone: 0 },
  { id: 'barn', teeth: 18, x: -6.2438, z: 6.4472, turn: 0.0945, spokes: 3, hub: 1.75, tone: 1 },
].map((c) => ({ ...c, r: c.teeth * PER_TOOTH }))
export const COG = Object.fromEntries(COGS.map((c) => [c.id, c]))
/** Which way the gap between two teeth points that is nearest to this way. */
export const gapAt = ({ teeth, turn }, a) => {
  const step = TAU / teeth
  return turn + (Math.round((a - turn) / step - 0.5) + 0.5) * step
}

/* ---- the four stalls: the middle of each one's front, and the way it faces ---- */
export const TOWER = { x: -15.1, z: -19.6, w: 5, d: 5, a: 0.5 }
export const HALL = { x: 9.9, z: -18.6, w: 10, d: 6, a: 0, porch: 1.7 }
export const SHED = { x: 20.9, z: 5.3, w: 6.4, d: 3.8, a: 0 }
export const BARN = { x: -16, z: 7.2, w: 7.4, d: 9, a: Math.PI / 2 }

/** The sieve wall, a hundred tiles behind the ring: how big each is, and how high the lowest of them begin. */
export const SIEVE = { x: -3, z: -18.9, a: 0.22, tile: 0.44, y: 0.98 }

/* ---- the paddock: a fence all round, and one across it with a gap for the stile ---- */
export const PADDOCK = { x0: -35, x1: -14.8, z0: 15.4, z1: 24.6, across: -23.6, stile: 17.6 }

/** The clock's face, on the tower's front wall: how high its middle is, and how big. The camera looks down, so it has to be low to be seen from near by. */
export const FACE = { y: 5.44, r: 1.72 }

/* ---- where small games go (evenwheel.md §6). Those with an r are left empty, that far round, with room to go all the way round them;
   the others are part of something that is here. from: where AST-3R can stand to look ---- */
export const SPOTS = {
  middle: { x: 0, z: 0, r: 1.1 },
  bee: { x: COG.garden.x, z: COG.garden.z, r: 1.2 },
  /** The dovecote is long, and turned to the usual view. */
  doves: { x: -12.6, z: 14.8, r: 1.2 },
  /** The exact middle of the barn's cog: a pool, with a pump beside it. */
  pump: { x: COG.barn.x, z: COG.barn.z, from: [COG.barn.x + 2.6, COG.barn.z + 0.25] },
  /** The festival's tables, on the Hall's lawn. */
  tables: { x: 25, z: -11.4, from: [24.5, -13.5] },
  cats: { x: 16, z: -13.6, r: 1.5 },
  /** The sieve wall's front, over its bed of flowers. */
  wall: { x: SIEVE.x, z: SIEVE.z, from: [-2.55, -16.9] },
  /** The gap in the fence across the paddock, 1.6 wide, and the grass on both sides of it. */
  stile: { x: PADDOCK.across, z: PADDOCK.stile, from: [PADDOCK.across, PADDOCK.z0 - 1] },
  /** Thirteen in a row along x, `step` apart. */
  cabbages: { x: 19.7, z: 10.4, n: 13, step: 0.62, from: [19.7, 9.2] },
  /** A hole for a mouse would be at the foot of the tower's front, on its right corner stones, which are bare up to the face. From beside the door the whole face is on the screen. */
  mouse: { x: TOWER.x, z: TOWER.z, a: TOWER.a, u: 2.2, face: FACE, from: [-17, -15.9] },
}

/* ---- the river, along the east ---- */
const wave = (d, a, s) => a * (1 - Math.cos(d * s))
export const LANDING = { z: 14, w: 2.5, x1: 34.6 }
export const bank = (z) => {
  const d = z - LANDING.z
  return 32 + wave(d, 1.2, 0.08) + wave(d, 0.4, 0.21) + wave(d, 7, 0.018)
}
export const farBank = (z) => bank(z) + 9 + 0.7 * Math.sin(z * 0.13)

/** It is all level. */
export const height = () => 0
/** How far people go: past this it is only country. */
export const REACH = { x0: -39, z0: -33, z1: 30 }
export const GRID = { x0: -41, z0: -35, nx: 313, nz: 269 }
/** Where nobody can be, however little room they take beyond m: in the water, or off the edge of the town. */
export const blocked = (x, z, m) =>
  x < REACH.x0 + m ||
  z < REACH.z0 + m ||
  z > REACH.z1 - m ||
  (x > bank(z) - 0.25 - m && !(x < LANDING.x1 - 0.1 - m && Math.abs(z - LANDING.z) < LANDING.w - m))
