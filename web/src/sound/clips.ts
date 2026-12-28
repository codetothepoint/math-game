// The recorded sounds: where each version of each effect starts in effects.mp3 and how long it is, in seconds, and the
// five tunes (specs/towns-and-stalls.md TS-38, TS-49). CREDITS.md says where they come from.
import effects from './effects.mp3'
import { TOWN_CLIPS } from './town-clips.ts'
import town from './town.mp3'
import bake from './tune-bake.mp3'
import boats from './tune-boats.mp3'
import clouds from './tune-clouds.mp3'
import island from './tune-island.mp3'
import stars from './tune-stars.mp3'

export type Clip = readonly [start: number, length: number]

export const EFFECTS_URL = effects
/** The town games' sounds, in a file of their own (specs/town-games.md §5). */
export const TOWN_URL = town
export { TOWN_CLIPS }
/** A blip near the start of the file: browsers disagree about the silence an mp3 begins with. */
export const SYNC = 0.1
/** The jug's clips are this many rising steps, each with several versions. */
export const JUG_STEPS = 10

export const CLIPS = {
  lift: [
    [0.29, 0.3559],
    [0.7359, 0.3598],
    [1.1857, 0.3641],
    [1.6398, 0.3512],
    [2.0809, 0.3756],
    [2.5466, 0.3443],
    [2.9809, 0.3718],
    [3.4427, 0.3648],
    [3.8975, 0.3552],
    [4.3426, 0.3619],
    [4.7945, 0.3636],
    [5.2482, 0.3535],
  ],
  hover: [
    [5.6917, 0.2499],
    [6.0316, 0.2586],
    [6.3802, 0.2576],
    [6.7278, 0.2575],
    [7.0753, 0.2673],
    [7.4326, 0.2857],
    [7.8083, 0.2517],
    [8.15, 0.2665],
    [8.5065, 0.2652],
    [8.8617, 0.2577],
    [9.2094, 0.2544],
    [9.5538, 0.283],
  ],
  write: [
    [9.9268, 0.5336],
    [10.5505, 0.4878],
    [11.1283, 0.5251],
    [11.7434, 0.5108],
    [12.3442, 0.5116],
    [12.9459, 0.4769],
    [13.5128, 0.5295],
    [14.1323, 0.5092],
    [14.7314, 0.521],
    [15.3424, 0.5531],
    [15.9855, 0.5183],
    [16.5938, 0.5125],
    [17.1964, 0.4699],
    [17.7563, 0.5106],
    [18.3569, 0.5208],
    [18.9677, 0.5167],
  ],
  back: [
    [19.5744, 0.5351],
    [20.1994, 0.517],
    [20.8064, 0.4911],
    [21.3875, 0.5136],
    [21.9911, 0.5374],
    [22.6186, 0.5078],
    [23.2163, 0.5207],
  ],
  dig: [
    [23.8271, 0.2779],
    [24.195, 0.3185],
    [24.6035, 0.2647],
    [24.9582, 0.3295],
    [25.3778, 0.306],
    [25.7738, 0.2826],
    [26.1464, 0.358],
    [26.5944, 0.2759],
    [26.9603, 0.3204],
    [27.3708, 0.3099],
  ],
  pour: [
    [27.7706, 0.4093],
    [28.2699, 0.3852],
    [28.7451, 0.4683],
    [29.3034, 0.4089],
    [29.8022, 0.4429],
    [30.3351, 0.37],
    [30.7952, 0.4808],
    [31.3659, 0.4299],
    [31.8858, 0.3698],
    [32.3456, 0.4548],
  ],
  jug: [
    [32.8904, 0.6123],
    [33.5927, 0.6468],
    [34.3295, 0.6591],
    [35.0786, 0.6107],
    [35.7793, 0.6386],
    [36.5078, 0.6534],
    [37.2513, 0.6061],
    [37.9473, 0.6332],
    [38.6705, 0.6504],
    [39.4109, 0.6226],
    [40.1235, 0.6409],
    [40.8544, 0.6602],
    [41.6046, 0.6178],
    [42.3123, 0.6374],
    [43.0397, 0.6628],
    [43.7925, 0.5957],
    [44.4782, 0.628],
    [45.1963, 0.6475],
    [45.9337, 0.6065],
    [46.6303, 0.6303],
    [47.3505, 0.6571],
    [48.0976, 0.5932],
    [48.7809, 0.6087],
    [49.4796, 0.6454],
    [50.2149, 0.593],
    [50.8979, 0.6059],
    [51.5939, 0.6629],
    [52.3468, 0.5779],
    [53.0146, 0.5978],
    [53.7024, 0.6615],
  ],
  press: [
    [54.4539, 0.6886],
    [55.2324, 0.6871],
    [56.0096, 0.6621],
    [56.7617, 0.6582],
    [57.5099, 0.6915],
    [58.2914, 0.697],
  ],
  oven: [
    [59.0784, 1.2662],
    [60.4346, 1.2396],
    [61.7642, 1.2691],
    [63.1234, 1.2537],
  ],
  // The file holds two more loaves: no more versions than the oven, which is heard more often (TS-38).
  proper: [
    [64.467, 1.3001],
    [65.8572, 1.2615],
    [67.2087, 1.2902],
    [68.5889, 1.3396],
  ],
  flat: [
    [72.8943, 1.1023],
    [74.0865, 1.0862],
    [75.2627, 1.0519],
    [76.4046, 1.0163],
  ],
  pancake: [
    [77.5109, 0.6644],
    [78.2653, 0.6485],
    [79.0038, 0.7068],
    [79.8005, 0.6954],
  ],
  tight: [
    [80.5859, 0.7237],
    [81.3996, 0.6509],
    [82.1405, 0.6924],
    [82.9229, 0.7568],
  ],
  brick: [
    [83.7696, 0.5831],
    [84.4428, 0.5736],
    [85.1063, 0.5818],
    [85.7781, 0.5456],
  ],
} as const satisfies Readonly<Record<string, readonly Clip[]>>

export type Effect = keyof typeof CLIPS | keyof typeof TOWN_CLIPS
export const isTown = (effect: Effect): effect is keyof typeof TOWN_CLIPS => effect in TOWN_CLIPS
export const clipsOf = (effect: Effect): readonly Clip[] =>
  isTown(effect) ? TOWN_CLIPS[effect] : CLIPS[effect]
/** Effects that are notes: this many rising steps, each with several versions that never differ in pitch (TG-41). */
export const STEPS: Partial<Record<Effect, number>> = {
  jug: JUG_STEPS,
  stone: 10,
  quack: 3, // the big duck, the middle one, the small one
  bloom: 5,
  bottle: 8,
  buoy: 2, // the nearer one, and the farther
  beep: 5, // AST-3R's own, and its echoes, each half as loud as the one before
}
/** TG-43: while these notes are made, the tune fades to this part of itself. */
export const MAKES_ROOM: Partial<Record<Effect, number>> = { stone: 0.5, bloom: 0.5, bottle: 0.12 }

export type TuneId = 'bake' | 'boats' | 'clouds' | 'island' | 'stars'
export interface Tune {
  readonly id: TuneId
  readonly name: string
  readonly url: string
  /** Seconds before it comes round again. */
  readonly length: number
  /** Seconds of the end repeated before the start, and of the start after the end, so the loop has no seam. */
  readonly pad: number
}
export const TUNES: readonly Tune[] = [
  { id: 'bake', name: 'Morning Bake', url: bake, length: 166.95652083333334, pad: 0.6 },
  { id: 'boats', name: 'Paper Boats', url: boats, length: 152.3076875, pad: 0.6 },
  { id: 'clouds', name: 'Cozy Clouds', url: clouds, length: 155.67566666666667, pad: 0.6 },
  { id: 'island', name: 'Island Breeze', url: island, length: 150.58822916666668, pad: 0.6 },
  { id: 'stars', name: 'Star Drift', url: stars, length: 156.52172916666666, pad: 0.6 },
]
