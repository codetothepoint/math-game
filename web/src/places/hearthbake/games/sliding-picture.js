import * as THREE from 'three'
import { PICTURES, SIZE } from '../../../town-games/sliding-picture/pictures.ts'
import { gapOf, isWhole, pictureOf, read, side } from '../../../town-games/sliding-picture/slide.ts'
import { MONUMENT } from '../town.js'
// The picture in the tiled wall on the square (specs/games/w04-hearthbake.md HG-1601, HG-1606), its tiles as the player left them: the same
// on both faces, since the view goes all the way round.
export const at = { x: MONUMENT.x, z: MONUMENT.z },
  stand = MONUMENT.w(0.2, 1.5)
const WIDE = 1.5,
  PIXELS = 256

export const box = { x: at.x, z: at.z, a: MONUMENT.a, w: 1.4, d: 0.42, h: 3.2 }

/** The wall is the town's own. */
export function still() {}

export function make({ town, calm }) {
  const card = document.createElement('canvas')
  card.width = card.height = PIXELS
  const pen = card.getContext('2d'),
    map = new THREE.CanvasTexture(card)
  map.colorSpace = THREE.NoColorSpace
  map.anisotropy = 4
  const face = new THREE.PlaneGeometry(WIDE, WIDE),
    // cut out and not see-through, or it would be drawn over the dots that show where AST-3R is behind the wall (AD-10)
    glaze = new THREE.MeshBasicMaterial({ map, alphaTest: 0.5 }),
    wall = new THREE.Group()
  wall.name = 'tiled wall'
  for (const turn of [0, Math.PI]) {
    const side = new THREE.Mesh(face, glaze)
    side.rotation.y = turn
    side.position.set(0, 1.31, Math.cos(turn) * 0.262)
    wall.add(side)
  }
  wall.position.set(at.x, at.y, at.z)
  wall.rotation.y = MONUMENT.a
  town.root.add(wall)
  let t = 9
  function tile(picture, n, from, to) {
    const long = SIZE / n
    const spot = (i) => [(i % n) * long, Math.floor(i / n) * long]
    const [fx, fy] = spot(from),
      [x, y] = spot(to),
      gap = long * 0.02
    pen.save()
    pen.beginPath()
    pen.rect(x + gap, y + gap, long - 2 * gap, long - 2 * gap)
    pen.clip()
    pen.translate(x - fx, y - fy)
    pen.lineJoin = pen.lineCap = 'round'
    for (const s of picture) {
      const d = new Path2D(s.d)
      if (s.fill) {
        pen.fillStyle = s.fill
        pen.fill(d)
      }
      if (s.w) {
        pen.strokeStyle = s.ink
        pen.lineWidth = s.w * 1.3
        pen.stroke(d)
      }
    }
    pen.restore()
  }
  return {
    show(text) {
      // Before it has been played it is the first picture, with its last tile out.
      const s = (text && read(text)) || { tiles: [0, 1, 2, 3, 4, 5, 6, 8, 7], mended: 0 },
        n = side(s.tiles),
        done = isWhole(s.tiles),
        picture = PICTURES[pictureOf(s)]
      pen.setTransform(PIXELS / SIZE, 0, 0, PIXELS / SIZE, 0, 0)
      pen.clearRect(0, 0, SIZE, SIZE)
      s.tiles.forEach((from, to) => {
        if (done || to !== gapOf(s.tiles)) tile(picture, n, from, to)
      })
      map.needsUpdate = true
    },
    stir() {
      t = 0
    },
    // it glints
    step(now, dt) {
      if (calm || t > 1) return
      t = Math.min(1.01, t + dt)
      const v = t > 1 ? 1 : 1 + 0.35 * Math.sin(t * Math.PI)
      glaze.color.setRGB(v, v, v)
    },
    dispose() {
      map.dispose()
      face.dispose()
      glaze.dispose()
    },
  }
}
