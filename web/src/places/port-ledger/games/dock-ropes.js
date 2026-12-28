import * as THREE from 'three'
import { NEW, read, right, SIDE } from '../../../town-games/dock-ropes/ropes.ts'
// A floor of numbers painted on the dock, and the ropes laid on it (specs/games/w04-port-ledger.md PG-101, PG-107). It lies flat, so
// anyone can roll over it. Its columns run south and its rows toward the water, as whoever comes from the water sees it.
export const at = { x: 7.4, z: -27 },
  stand = [5.35, -27]
const WIDE = 3,
  PIXELS = 384
/** The posts at the corners away from the water, one with the rope that isn't in use. */
const POSTS = [
  [WIDE / 2 + 0.25, -WIDE / 2 - 0.25],
  [WIDE / 2 + 0.25, WIDE / 2 + 0.25],
]
export const solids = POSTS.map(([x, z], i) => ({ x: at.x + x, z: at.z + z, r: i ? 0.16 : 0.42 }))
export const box = { x: at.x, z: at.z, a: 0, w: WIDE / 2 + 0.1, d: WIDE / 2 + 0.1, h: 0.12 }

export function still(k) {
  k.box(0, 0, 0, WIDE + 0.16, 0.014, WIDE + 0.16, { c: '#d9c7a2', ink: '#8a6a45', edge: 0 })
  POSTS.forEach(([x, z], i) => {
    k.lathe(
      x,
      0,
      z,
      [
        [0.13, 0],
        [0.1, 0.42],
        [0.16, 0.48],
        [0.15, 0.6],
        [0.05, 0.64],
      ],
      10,
      { c: '#2f9c93', ink: '#174b48' },
    )
    if (i) return
    for (let n = 0; n < 4; n++) {
      const r = n * 0.025
      k.lathe(
        x,
        n * 0.085,
        z,
        [
          [0.36 - r, 0],
          [0.41 - r, 0.043],
          [0.36 - r, 0.085],
          [0.2, 0.085],
          [0.17, 0.043],
          [0.2, 0],
        ],
        11,
        { c: '#e8c98f', ink: '#8a6a45', w: 0.7 },
      )
    }
  })
}

export function make({ town, calm }) {
  const card = document.createElement('canvas')
  card.width = card.height = PIXELS
  const pen = card.getContext('2d'),
    map = new THREE.CanvasTexture(card)
  map.colorSpace = THREE.NoColorSpace
  map.anisotropy = 4
  const flat = new THREE.PlaneGeometry(WIDE, WIDE).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2),
    paint = new THREE.MeshBasicMaterial({ map }),
    floor = new THREE.Mesh(flat, paint)
  floor.name = 'dock ropes'
  floor.position.set(at.x, at.y + 0.022, at.z)
  town.root.add(floor)
  const S = PIXELS / SIDE
  let t = 9
  return {
    show(text) {
      const now = (text && read(text)) || NEW
      pen.fillStyle = '#cdb892'
      pen.fillRect(0, 0, PIXELS, PIXELS)
      for (let i = 0; i < SIDE * SIDE; i++) {
        const [x, y] = [i % SIDE, Math.floor(i / SIDE)]
        pen.fillStyle = (x + y) % 2 ? '#f4e9d0' : '#efe2c4'
        pen.fillRect(x * S + 1.5, y * S + 1.5, S - 3, S - 3)
      }
      pen.lineJoin = 'round'
      for (const r of now.ropes) {
        const good = right(now.floor, r),
          at2 = [r.x0 * S + 8, r.y0 * S + 8, (r.x1 - r.x0 + 1) * S - 16, (r.y1 - r.y0 + 1) * S - 16]
        pen.fillStyle = good ? '#bfe3b4' : '#f3d9a4'
        pen.fillRect(...at2)
        for (const [c, w] of [
          ['#6b4a2a', 11],
          [good ? '#5da244' : '#dba868', 6],
        ]) {
          pen.strokeStyle = c
          pen.lineWidth = w
          pen.strokeRect(...at2)
        }
      }
      pen.textAlign = 'center'
      pen.textBaseline = 'middle'
      pen.fillStyle = '#174b48'
      now.floor.forEach((n, i) => {
        if (!n) return
        pen.font = `700 ${S * 0.66}px Fredoka, "Trebuchet MS", sans-serif`
        pen.fillText(String(n), ((i % SIDE) + 0.5) * S, (Math.floor(i / SIDE) + 0.54) * S)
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
      const v = t > 1 ? 1 : 1 + 0.3 * Math.sin(t * Math.PI)
      paint.color.setRGB(v, v, v)
    },
    dispose() {
      map.dispose()
      flat.dispose()
      paint.dispose()
    },
  }
}
