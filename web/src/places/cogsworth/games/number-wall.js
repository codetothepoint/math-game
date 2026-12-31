import * as THREE from 'three'
import { MOST, cellOf, multiples, read, tone, when } from '../../../town-games/number-wall/wall.ts'
import { clamp, ease } from '../../town/copies.js'
import { SIEVE, SPOTS } from '../land.js'
// The lights on the sieve wall (specs/games/w04-cogsworth.md CG-1010, TG-10). The wall is the town's own (../sieve.js); what is here is
// one clear pane before it, on which the tiles that are lit are painted, and which isn't there at all while none is.
export const at = { x: SPOTS.wall.x, z: SPOTS.wall.z },
  stand = SPOTS.wall.from
const { tile: T, y: LOW, a } = SIEVE,
  SIDE = T * 10,
  [cos, sin] = [Math.cos(a), Math.sin(a)],
  /** Somewhere on the wall, so far to the right of its middle and in front of it. */
  on = (u, v) => [at.x + u * cos + v * sin, at.z - u * sin + v * cos]
const [BX, BZ] = on(0, 0.35)
/** All of it, its pillars and the bed before it as well. */
export const box = { x: BX, z: BZ, a, w: SIDE / 2 + 0.6, d: 0.95, h: SIDE + 2.7 }

/** How long a light takes to come on, all of them stay, and they take to go. */
const [POP, HOLD, FADE] = [0.3, 1.4, 0.8],
  /** The view has leaned back out by then. */
  BACK = 0.9
/** The numbers whose lights glint by themselves: few enough of each to follow, and each a line or a slant of its own. */
const GLINTS = [9, 11, 12, 15, 19, 8]
/** The pane is so many tiles wide, with room for a glow at its edges, and so many dots to a tile. */
const [ACROSS, DOTS] = [11, 48]

export function make({ town, calm, play }) {
  const card = document.createElement('canvas')
  card.width = card.height = ACROSS * DOTS
  const pen = card.getContext('2d'),
    map = new THREE.CanvasTexture(card)
  map.colorSpace = THREE.NoColorSpace
  map.generateMipmaps = false
  map.minFilter = THREE.LinearFilter
  map.premultiplyAlpha = true
  const seen = { value: 1 },
    pane = new THREE.Mesh(
      new THREE.PlaneGeometry(T * ACROSS, T * ACROSS),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        uniforms: { map: { value: map }, seen },
        // nearer than it is by more than the ink lines are, so that the gold line on 1 lies under its light
        vertexShader:
          'varying vec2 vU;void main(){vU=uv;vec4 p=modelViewMatrix*vec4(position,1.);p.z+=.05;gl_Position=projectionMatrix*p;}',
        fragmentShader:
          'uniform sampler2D map;uniform float seen;varying vec2 vU;void main(){gl_FragColor=texture2D(map,vU)*seen;}',
      }),
    )
  pane.name = 'lights on the wall'
  // after everything painted in the town, the numbers on the wall too, and before anybody who stands in front of it
  pane.renderOrder = 0.5
  pane.rotation.y = a
  pane.visible = false
  {
    const [x, z] = on(0, 0.17)
    pane.position.set(x, at.y + LOW + SIDE / 2, z)
  }
  town.root.add(pane)

  let all = [],
    times = [],
    t = 99,
    end = 0,
    begun = false,
    before = true // AST-3R is on this side of the wall
  const run = (n, wait) => {
    all = multiples(n)
    times = calm ? all.map(() => 0) : when(n)
    end = Math.max(...times) + POP + (calm ? 3 : HOLD)
    t = -wait
  }
  /** A tile with light on it, a hundred wide. u: how far it has come on. */
  function light(n, u) {
    const [column, row] = cellOf(n),
      size = 1.04 + Math.sin(u * Math.PI) * 0.26,
      square = (r, c, w) => {
        pen.lineWidth = w
        pen.strokeStyle = c
        pen.strokeRect(-r, -r, 2 * r, 2 * r)
      }
    pen.save()
    pen.scale(DOTS / 100, DOTS / 100)
    pen.translate((column + (ACROSS - 9) / 2) * 100, (row + (ACROSS - 9) / 2) * 100)
    pen.scale(size, size)
    pen.globalAlpha = Math.min(1, u * 3)
    pen.lineJoin = 'round'
    square(44, 'rgba(255,232,130,.45)', 34)
    square(44, '#4a2318', 20)
    square(44, '#ffe15c', 12)
    square(42, '#fffbd0', 5)
    pen.fillStyle = tone(n)
    pen.fillRect(-38, -38, 76, 76)
    pen.font = `700 ${n === MOST ? 42 : 50}px Fredoka, "Trebuchet MS", sans-serif`
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.lineWidth = 12
    pen.strokeStyle = '#4a2318'
    pen.strokeText(String(n), 0, 4)
    pen.fillStyle = '#ffffff'
    pen.fillText(String(n), 0, 4)
    pen.restore()
  }
  return {
    // after it was played, what was lit last runs over it once more; what it keeps from another day doesn't
    show(text) {
      const n = text && read(text)
      if (begun && n) run(n, BACK)
      begun = true
    },
    stir() {
      // from behind nobody would see it, and it would hide how AST-3R shows through the wall (AD-10)
      if (t < end + FADE || !before) return
      run(GLINTS[Math.floor(Math.random() * GLINTS.length)], 0)
      play('star')
    },
    step(_, dt, me) {
      before = !me || (me.x - at.x) * sin + (me.z - at.z) * cos > 0
      const was = t
      t += dt
      pane.visible = t > 0 && t < end + (calm ? 0 : FADE)
      if (!pane.visible) return
      seen.value = 1 - ease(clamp((t - end) / FADE))
      if (was > Math.max(...times) + POP) return // all of it is there
      pen.clearRect(0, 0, card.width, card.height)
      all.forEach((n, i) => {
        const u = calm ? 1 : clamp((t - times[i]) / POP)
        if (u > 0) light(n, u)
      })
      map.needsUpdate = true
    },
    dispose() {
      map.dispose()
      pane.geometry.dispose()
      pane.material.dispose()
    },
  }
}
