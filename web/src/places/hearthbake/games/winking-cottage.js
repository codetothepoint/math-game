import { ALL, lit, next, say } from '../../../town-games/winking-cottage/lights.ts'
import { FOUND, read } from '../../../town-games/found.ts'
import { disc, rrect } from '../../../drawing/kit.js'
import { COTTAGES } from '../town.js'
import { cottageAt, doorOn } from '../../town/cottage.js'
// The red cottage, whose windows count (specs/games/w04-hearthbake.md HG-1901 to HG-1904).
export { read }
const home = cottageAt(COTTAGES.winking),
  WARM = '#ffbe3b',
  GLOW = '#ffd965',
  SHADE = '#9a5a22',
  // as ../../town/parts.js has them: where along its wall, how high, how wide and how tall. Both side walls have the second
  PANES = [
    [{ x: -0.8, y: 0.85, z: 0, w: 0.8, h: 0.8 }],
    [
      { x: 1.8, y: 0.9, z: -1.6, w: 0.9, h: 0.85, turn: Math.PI / 2 },
      { x: -1.8, y: 0.9, z: -1.6, w: 0.9, h: 0.85, turn: -Math.PI / 2 },
    ],
    [{ x: 0, y: 2.62, z: 0, w: 0.5, h: 0.5 }],
  ],
  BY = 1.1, // how long somebody takes to go by behind one
  MAE = {
    name: 'Mae',
    skin: 'deep',
    style: 'puffs',
    hair: '#3a2118',
    hairLine: '#1c0d07',
    hairHi: '#7a5040',
    brow: '#260d08',
    lash: 1,
    kid: 1,
    size: 0.8,
    body: 27,
    leg: 13,
    wide: 16,
    dress: 1,
    shirt: ['#cfe3b4', '#a9c586', '#4f6b33'],
    stripes: '#f4fae8',
    shoe: ['#f2a0b5', '#7a2c44'],
  }
// the middle of it
export const at = { x: home.box.x, z: home.box.z }
export const box = home.box

export function make({ add, town, calm, play, keep, crew }) {
  const house = home.frame(add, town),
    door = doorOn(home, house, add)
  const panes = PANES.map((walls) =>
    walls.map(({ x, y, z, w, h, turn = 0 }) => {
      const pane = add((k) => {
          k.face(rrect(w, h, 0.03, 1, 0, h / 2), 0, WARM)
          k.face(rrect(w * 0.62, h * 0.66, 0.1, 3, 0, h * 0.52), 0.002, GLOW)
        }),
        // somebody's head and shoulders, seen against the light, and an arm to wave with
        who = add((k) => {
          k.face(disc(h * 0.19, 16, 0, h * 0.52), 0, SHADE)
          k.face(disc(h * 0.3, 16, 0, 0.012, 0, Math.PI), 0, SHADE)
        }),
        arm = add((k) => {
          k.face(rrect(h * 0.1, h * 0.34, h * 0.045, 3, 0, h * 0.17), 0, SHADE)
          k.face(disc(h * 0.08, 10, 0, h * 0.36), 0, SHADE)
        })
      pane.position.set(x, y, z)
      pane.rotation.y = turn
      // in front of the painted glass, and behind its own bars
      pane.translateZ(0.1)
      who.position.z = 0.004
      arm.position.set(h * 0.24, h * 0.2, 0.002)
      who.add(arm)
      pane.add(who)
      house.add(pane)
      pane.visible = false
      return { pane, who, arm, w, h }
    }),
  )
  let count = 0,
    waving = false,
    ending = false,
    age = 0,
    act
  const since = [9, 9, 9]
  const light = (to) => {
    const was = lit(count),
      now = lit(to)
    count = to
    panes.forEach((walls, i) => {
      if (now[i] && !was[i]) since[i] = 0
      for (const p of walls) p.pane.visible = now[i]
    })
  }
  const out = () => {
    waving = true
    play('hello')
    act.after(2.4, () =>
      door.out(act, MAE, 0.8, (mae) => {
        mae.wave = true
        act.say(mae, 'That’s all of us! Good night, Aster!', 3.2)
        act.after(3.4, () =>
          door.back(act, mae, () => {
            waving = false
            const off = (i) => {
              if (i === panes.length) {
                keep(FOUND)
                act.stop()
                return
              }
              for (const p of panes[i]) p.pane.visible = false
              play('tick')
              act.after(0.55, () => off(i + 1))
            }
            act.after(0.5, () => off(0))
          }),
        )
      }),
    )
  }
  return {
    ready() {
      act = crew.act({
        id: 'winking-cottage',
        quiet: 60,
        end() {
          waving = ending = false
          light(0)
          door.shut()
        },
      })
    },
    touch() {
      act.start()
      if (ending) return ''
      light(next(count))
      play('tick')
      if (count === ALL) {
        ending = true
        act.after(0.9, out)
      }
      return say(count)
    },
    step(_, dt) {
      age += dt
      panes.forEach((walls, i) => {
        since[i] = Math.min(9, since[i] + dt)
        for (const { pane, who, arm, w } of walls) {
          if (!pane.visible) continue
          const t = since[i] / BY
          who.visible = waving || (t < 1 && !calm)
          arm.visible = waving
          who.position.x = waving ? 0 : (t - 0.5) * w * 0.4
          arm.rotation.z = -0.5 + (calm ? 0 : Math.sin(age * 9 + i * 2) * 0.35)
        }
      })
    },
    boxes: () => [{ ...box, y: at.y }],
  }
}
