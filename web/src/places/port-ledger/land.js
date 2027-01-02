// The lie of Port Myriad (specs/design/world-04/port-ledger/port-myriad.md §3), as plain numbers. x runs east, z runs south, and
// (0, 0) is on the edge of the quay, level with the middle of Napier's Landing. The harbor is west of it.
/** The usual view looks north-east, from the water; and which way the water is. */
export const YAW = -Math.PI / 4,
  WEST = -Math.PI / 2
/** The quay, along the water. */
export const QUAY = { x: 12.4, z: 36 }
/** The landing stage, out over the water and level with the quay (TS-43). */
export const STAGE = { x: -4.65, z: 4.3 }
/** The floor in the middle of town: its north-west corner, and how long a side is. */
export const FLOOR = { x: 1.7, z: -4, side: 8 }
/** Two beds of flowers behind it, each with a bench in front: the middle of a bed and how deep it is, and how far north and south of
 * the middle each one begins and ends. The way from the floor into town goes between them. */
export const SEATS = { x: 11.75, d: 0.72, way: 1.35, end: 4.6 }
/** Warehouse Floor: the middle of its front, which faces the water. */
export const STORE = { x: 14.2, z: -14.2, w: 10.6, d: 7.4 }
/** Loading Dock: the middle of its platform's front edge, and how high the platform is. Trucks back up to it from the west. */
export const DOCK = { x: 15, z: 14, w: 10, d: 6.4, h: 0.55 }
/** The slope up to it, in plain sight from the floor: about 1 in 12, and room on it for a cart and a wheelchair side by side. */
export const RAMP = { x0: 15.1, x1: 18.6, z0: 2.4, z1: 9 }
/** Counting House, on the south end of the quay: the middle of its row of pillars, which face the water. Its wall is so far in. */
export const HALL = { x: 14.4, z: 30, w: 9.4, d: 6.6, porch: 1.35 }
/** Harbor Board, on the north end: the middle of its door, which faces the water. The tower stands on a round room of radius r. */
export const TOWER = { x: 14.2, z: -29, r: 2.75 }
/** How big one crate of the cargo that can be counted is, and where the thousand stand that Zu is counting. */
export const CRATE = 0.27
export const THOUSAND = { x: 8.4, z: 23.2 }
/** Weigh Station, on the north side of the road out: the middle of its front, which faces the road. */
export const SCALE = { x: 32, z: -10.2, w: 10.4, d: 4.6 }
/** Its scale, a plate let into the road: whoever is on it is weighed. */
export const PLATE = { x0: 29.4, x1: 34.6, z0: -6.4, z1: -3.2 }
/** Ledger Office, across the yard: the middle of its front, which faces the water, but not squarely. */
export const OFFICE = { x: 30, z: 6, w: 4.6, d: 5.2, a: -Math.PI / 2 + 0.14 }
/** How far east the sandy yard goes: past the ramp to Ledger Office's door, and in again behind Loading Dock. */
export const yard = (z) => {
  const t = Math.min(1, Math.max(0, (z - 9) / 7))
  return 29.4 - 4.9 * t * t * (3 - 2 * t)
}
/** The homes behind the stalls: where each stands, and how far round it is turned. Pen pals (PG-9) is played at two of them. */
export const HOMES = {
  blue: { x: 28.6, z: -23.4, ry: -Math.PI / 2 + 0.2, s: 1 },
  red: { x: 41, z: 3.4, ry: -Math.PI / 2 + 0.1, s: 1 },
  gold: { x: 29.4, z: 18.4, ry: -Math.PI / 2 - 0.05, s: 1 },
  rose: { x: 27, z: 30.6, ry: -Math.PI / 2 + 0.25, s: 1 },
}
/** The harbor crane, and the barge it unloads. */
export const CRANE = { x: 2.6, z: -14.6 }
export const BARGE = { x: -4.6, z: -14.6 }

const curl = (d, wave, at, bend) => -(wave * Math.sin(d * at) + bend * d ** 1.28)
/** The water's edge on the town's side: the quay, straight, and beyond it a river bank that isn't. */
export const bank = (z) =>
  z < -QUAY.z
    ? curl(-QUAY.z - z, -1.5, 0.11, 0.045)
    : z > QUAY.z
      ? curl(z - QUAY.z, 1.7, 0.1, 0.036)
      : 0
/** And on the other side, where nothing is built yet. */
export const farBank = (z) => -29 + 2.6 * Math.sin(z * 0.07 + 1.1) + 1.4 * Math.sin(z * 0.19)

export function height(x, z) {
  const { x0, x1, z0, z1 } = RAMP
  return x > x0 && x < x1 && z > z0 && z < z1 ? DOCK.h * Math.min(1, (z - z0) / (z1 - 0.2 - z0)) : 0
}
/** How far people go: past this it is only country. */
const REACH = { x: 44, z: 38 }
export const GRID = { x0: -7, z0: -40, nx: 212, nz: 321 }
/** Where nobody can be, however little room they take beyond m: in the water, or off the edge of the town. */
export const blocked = (x, z, m) =>
  x > REACH.x - m ||
  Math.abs(z) > REACH.z - m ||
  (x < bank(z) + 0.2 + m && !(x > STAGE.x + 0.1 + m && Math.abs(z) < STAGE.z - m))
/** Where the road goes out to the ring road, and the yards beside it: nothing grows there. */
export const ROAD = [
  [12.4, -4.8],
  [34, -4.8],
  [47, -6.4],
  [60, -11.6],
  [76, -13.4],
  [98, -9.2],
  [130, -10.4],
]
