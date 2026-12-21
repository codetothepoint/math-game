// specs/platform/web/README.md "Stalls": the Bakery's art, imported so the build hashes and
// precaches it. Sizes are in bakery-art §7.
import adaUrl from './art/ada.png'
import bowlUrl from './art/bowl.png'
import cakeCrumblyUrl from './art/cake-crumbly.png'
import cakeProperUrl from './art/cake-proper.png'
import cakeSunkenUrl from './art/cake-sunken.png'
import rackUrl from './art/cooling-rack.png'
import doughUrl from './art/dough.png'
import puffUrl from './art/flour-puff.png'
import loafBrickUrl from './art/loaf-brick.png'
import loafFlatUrl from './art/loaf-flat.png'
import loafPancakeUrl from './art/loaf-pancake.png'
import loafProperUrl from './art/loaf-proper.png'
import loafTightUrl from './art/loaf-tight.png'
import peelUrl from './art/peel.png'
import plateUrl from './art/plate.png'
import cardUrl from './art/recipe-card.png'
import steamUrl from './art/steam.png'
import cupHalfUrl from './art/tray-cup-half.png'
import cupQuarterUrl from './art/tray-cup-quarter.png'
import cupThirdUrl from './art/tray-cup-third.png'
import eggBasketUrl from './art/tray-egg-basket.png'
import eggUrl from './art/tray-egg.png'
import sackUrl from './art/tray-sack.png'
import scoopEighthUrl from './art/tray-scoop-eighth.png'
import slotUrl from './art/tray-slot.png'
import type { MeasureId } from './logic/index.ts'

/** Scene sprites, drawn on the canvas in world pixels. */
export const SCENE_ART = {
  plate: plateUrl,
  ada: adaUrl,
  card: cardUrl,
  bowl: bowlUrl,
  dough: doughUrl,
  peel: peelUrl,
  steam: steamUrl,
  puff: puffUrl,
  rack: rackUrl,
  'loaf-proper': loafProperUrl,
  'loaf-flat': loafFlatUrl,
  'loaf-pancake': loafPancakeUrl,
  'loaf-tight': loafTightUrl,
  'loaf-brick': loafBrickUrl,
  'cake-proper': cakeProperUrl,
  'cake-crumbly': cakeCrumblyUrl,
  'cake-sunken': cakeSunkenUrl,
} as const

export type SceneArt = keyof typeof SCENE_ART

/** Tray pieces, drawn in the DOM at screen resolution (160 × 160 art at 56 dp). */
export const TRAY_ART = {
  sack: sackUrl,
  basket: eggBasketUrl,
  slot: slotUrl,
  egg: eggUrl,
  half: cupHalfUrl,
  third: cupThirdUrl,
  quarter: cupQuarterUrl,
  eighth: scoopEighthUrl,
} as const

export function measureArt(m: MeasureId): string {
  return TRAY_ART[m]
}

/** Something drawImage can draw. */
export type Drawable = CanvasImageSource

export type SceneImages = Partial<Record<SceneArt, Drawable>>

/** Loads every scene sprite; one that fails to load is left out (the scene draws without it). */
export async function loadSceneImages(): Promise<SceneImages> {
  const entries = await Promise.all(
    (Object.keys(SCENE_ART) as SceneArt[]).map(
      (key) =>
        new Promise<[SceneArt, Drawable | null]>((resolve) => {
          const img = new Image()
          img.decoding = 'async'
          img.onload = () => {
            resolve([key, img])
          }
          img.onerror = () => {
            resolve([key, null])
          }
          img.src = SCENE_ART[key]
        }),
    ),
  )
  const out: SceneImages = {}
  for (const [key, img] of entries) if (img) out[key] = img
  return out
}
