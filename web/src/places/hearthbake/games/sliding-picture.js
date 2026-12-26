import * as THREE from 'three'
import { PICTURES, SIZE } from '../../../town-games/sliding-picture/pictures.ts'
import { gapOf, isWhole, pictureOf, read, side } from '../../../town-games/sliding-picture/slide.ts'
import { rrect } from '../../../drawing/kit.js'
// The picture in the square's paving (specs/games/w04-hearthbake.md HG-1601), its tiles as the player left them. It lies flat:
// everyone goes over it as over the rest of the floor.
export const at = { x: -5, z: 0.25 },
  stand = [-4, 1.25]
const TURN = Math.PI / 4,
  WIDE = 1.5,
  EDGE = 0.11,
  PIXELS = 256

export const box = { x: at.x, z: at.z, a: TURN, w: WIDE / 2 + EDGE, d: WIDE / 2 + EDGE, h: 0.05 }

export function still(k) {
  const w = WIDE + 2 * EDGE
  k.push().ry(TURN)
  k.floor(rrect(w, w, 0.12), 0.02, '#b98c55')
  k.floor(rrect(WIDE + 0.05, WIDE + 0.05, 0.04), 0.024, '#7a5a36')
  k.pop()
}

export function make({ town, calm }) {
  const card = document.createElement('canvas')
  card.width = card.height = PIXELS
  const pen = card.getContext('2d'),
    map = new THREE.CanvasTexture(card)
  map.colorSpace = THREE.NoColorSpace
  map.anisotropy = 4
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(WIDE, WIDE).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map, transparent: true }),
  )
  floor.position.set(at.x, at.y + 0.03, at.z)
  floor.rotation.y = TURN
  town.root.add(floor)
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
      floor.material.color.setRGB(v, v, v)
    },
    dispose() {
      map.dispose()
      floor.geometry.dispose()
      floor.material.dispose()
    },
  }
}
