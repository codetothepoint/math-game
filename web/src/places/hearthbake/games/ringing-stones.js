import * as THREE from 'three'
import { noteOf, STONES, stoneAt } from '../../../town-games/ringing-stones/stones.ts'
import { PLAZA } from '../town.js'
// The square's round floor, ringing (specs/games/w04-hearthbake.md HG-101 to HG-104). The stones themselves are the town's; this
// is what lights up on them. One drawing shows them all, and nothing is drawn while they are quiet.
const INNER = 1.3,
  LIFE = 1.25, // seconds a stone goes on showing
  // one colour for each note of the scale, so stones an octave apart share it
  COLOURS = ['#ff7a5c', '#f7b52c', '#5cc46a', '#3fa9dd', '#a57be0']

const FLOOR = `
uniform float age[${STONES}];uniform vec3 tint[${STONES}];uniform float still;varying vec2 at;
void main(){
  float r=length(at);if(r<${INNER.toFixed(2)}||r>${PLAZA.r.toFixed(2)})discard;
  float turn=fract(atan(at.x,-at.y)/6.2831853+1.)*${STONES}.;int i=int(min(floor(turn),${STONES - 1}.));
  float t=age[i];if(t<0.)discard;
  float k=1.-t;
  float side=min((.5-abs(fract(turn)-.5))*6.2831853/${STONES}.*r,min(r-${INNER.toFixed(2)},${PLAZA.r.toFixed(2)}-r));
  float down=k*k*.13;                                     // pressed in: a dark edge that closes again
  float edge=1.-smoothstep(down-.03,down,side);
  float wave=still>.5?0.:1.-smoothstep(.07,.13,abs(r-mix(1.25,3.9,t)));
  vec3 c=mix(tint[i],vec3(1.,.99,.94),wave*.8);
  c=mix(c,vec3(.35,.2,.12),edge*.75);
  gl_FragColor=vec4(c,max(max(.72*k,wave*.8*k),edge*.7*k));
}`

function noteCard() {
  const c = document.createElement('canvas')
  c.width = c.height = 96
  const p = c.getContext('2d')
  p.lineJoin = p.lineCap = 'round'
  const draw = () => {
    p.beginPath()
    p.ellipse(36, 70, 16, 12, -0.35, 0, 7)
    p.moveTo(51, 66)
    p.lineTo(51, 18)
    p.quadraticCurveTo(56, 34, 72, 40)
  }
  draw()
  p.strokeStyle = '#3a2118'
  p.lineWidth = 17
  p.stroke()
  draw()
  p.strokeStyle = p.fillStyle = '#fff'
  p.lineWidth = 7
  p.fill()
  p.stroke()
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.NoColorSpace
  return map
}

export const at = { x: PLAZA.x, z: PLAZA.z }
/** One has been rung (HG-104). */
export const read = (text) => (text === '1' ? true : null)
/** All of the floor, and a little round it. */
export const beside = 5.2
/** Its opening line is over the near side of the floor: the fountain has the middle. */
export const front = 2.4

export function make({ scene, calm, play, keep }) {
  const age = new Float32Array(STONES).fill(-1),
    tint = Array.from({ length: STONES }, (_, i) => new THREE.Color(COLOURS[noteOf(i) % 5])),
    glow = new THREE.Mesh(
      new THREE.PlaneGeometry(PLAZA.r * 2, PLAZA.r * 2).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { age: { value: age }, tint: { value: tint }, still: { value: calm ? 1 : 0 } },
        vertexShader:
          'varying vec2 at;void main(){at=position.xz;vec4 p=modelViewMatrix*vec4(position,1.);p.z+=.05;gl_Position=projectionMatrix*p;}',
        fragmentShader: FLOOR,
      }),
    ),
    map = noteCard(),
    notes = Array.from({ length: 6 }, () => {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false }),
      )
      s.visible = false
      s.t = 9
      scene.add(s)
      return s
    })
  glow.position.set(PLAZA.x, 0.04, PLAZA.z)
  glow.visible = false
  scene.add(glow)
  let under = null, // the stone AST-3R is on
    known = false,
    rung = false, // ever
    turn = 0
  function ring(i) {
    play('stone', noteOf(i))
    if (!rung) keep('1')
    rung = true
    age[i] = 0
    glow.visible = true
    const a = ((i + 0.5) / STONES) * Math.PI * 2,
      s = notes[turn++ % notes.length]
    s.t = 0
    s.visible = true
    s.material.color.copy(tint[i])
    s.home = [PLAZA.x + Math.sin(a) * 2.5, PLAZA.z - Math.cos(a) * 2.5]
  }
  const stone = (x, z) => stoneAt(x - PLAZA.x, z - PLAZA.z, INNER, PLAZA.r)
  return {
    /** A tap on the floor. True where a stone took it. */
    tapped(x, z) {
      const i = stone(x, z)
      if (i === null) return false
      ring(i)
      return true
    },
    show(text) {
      rung = text !== null
    },
    /** Once round, a stone at a time, from wherever AST-3R is (TG-15). */
    lap(x, z) {
      const from = stone(x, z) ?? 0,
        at = (i) => {
          const a = ((i + 0.5) / STONES) * Math.PI * 2
          return [PLAZA.x + Math.sin(a) * 2.45, PLAZA.z - Math.cos(a) * 2.45]
        }
      return Array.from({ length: STONES + 1 }, (_, i) => at((from + i) % STONES))
    },
    step(now, dt, me) {
      const i = stone(me.x, me.z)
      if (i !== under && i !== null && known) ring(i)
      under = i
      known = true
      if (!glow.visible) return
      let on = false
      for (let k = 0; k < STONES; k++)
        if (age[k] >= 0) {
          age[k] += dt / LIFE
          if (age[k] >= 1) age[k] = -1
          else on = true
        }
      for (const s of notes) {
        if (!s.visible) continue
        s.t += dt / LIFE
        const t = calm ? 0.35 : s.t
        s.visible = s.t < 1
        s.position.set(
          s.home[0] + (calm ? 0 : Math.sin(t * 7) * 0.12),
          0.5 + 1.5 * (1 - (1 - t) ** 2),
          s.home[1],
        )
        s.scale.setScalar(0.72 * Math.min(1, 0.4 + s.t * 5))
        s.material.opacity = Math.min(1, (1 - s.t) * 2.5)
        on ||= s.visible
      }
      glow.visible = on
    },
    dispose() {
      map.dispose()
    },
  }
}
