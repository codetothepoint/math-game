import { answer, gap, WAIT } from '../../../town-games/copycat-door/knocks.ts'
import { FOUND, read } from '../../../town-games/found.ts'
import { COTTAGES } from '../town.js'
import { cottageAt, DOOR, doorOn } from '../../town/cottage.js'
// The blue cottage, whose door knocks back (specs/games/w04-hearthbake.md HG-1801 to HG-1804).
export { read }
const home = cottageAt(COTTAGES.copycat),
  [x, z] = home.at(DOOR, 0),
  SPOT = home.at(1.7, 1.3),
  PAJAMAS = ['#a9d3f2', '#7fb1d8', '#2c5878'],
  ZENO = {
    name: 'Zeno',
    skin: 'olive',
    style: 'short',
    hair: '#e9e6e2',
    hairLine: '#8b8580',
    hairHi: '#ffffff',
    brow: '#b9b2ab',
    thickBrow: 1,
    beard: '#f1eeea',
    old: 1,
    shirt: PAJAMAS,
    stripes: '#ffffff',
    legs: PAJAMAS,
    shoe: ['#c9584a', '#5f1f18'],
  }
// the middle of it
export const at = { x: home.box.x, z: home.box.z }
export const box = home.box
/** Where AST-3R knocks from. */
export const beside = SPOT

export function make({ add, town, play, keep, player, crew }) {
  const house = home.frame(add, town),
    door = doorOn(home, house, add)
  let knocks = 0, // so far in this go
    goes = 0,
    still = 0, // since the last of them
    answering = false,
    act
  // one to the left and one to the right, so that they can be read
  const noise = (text, i, high, big) => {
    const [u, v] = home.at(DOOR + (i % 2 ? 0.75 : -0.75), 0.1)
    act.noise(text, [u, at.y + high - (i % 2) * 0.3, v], big)
  }
  const knock = () => {
    act.start()
    if (answering) return void player('curious', 1.2) // HG-1804
    knocks++
    still = 0
    play('knock', knocks)
    noise('knock', knocks, 1.3)
    player('curious', 1)
  }
  const reply = () => {
    const back = answer(knocks, ++goes)
    answering = true
    knocks = 0
    const on = (i) => {
      if (i < back.knocks) {
        play('knock', i)
        door.rattle(act)
        noise('KNOCK', i, 1.6, true)
        act.after(gap(i, back), () => on(i + 1))
      } else if (back.gives) act.after(0.5, open)
      else {
        answering = false
        player('glad', 1.6)
      }
    }
    on(0)
  }
  const open = () =>
    door.out(act, ZENO, 0.95, (zeno) => {
      zeno.wave = true
      play('laugh')
      act.say(zeno, 'Ha ha! You win. My knuckles are tired.', 3.4)
      player('glad', 3)
      act.after(3.6, () =>
        door.back(act, zeno, () => {
          keep(FOUND)
          act.stop()
        }),
      )
    })
  return {
    ready() {
      act = crew.act({
        id: 'copycat-door',
        quiet: 60,
        end() {
          knocks = goes = 0
          answering = false
          door.shut()
        },
      })
    },
    touch(me) {
      const there = Math.hypot(me.x - SPOT[0], me.z - SPOT[1]) < 1
      const doIt = () => {
        me.face = Math.atan2(x - me.x, z - me.z)
        knock()
      }
      if (there) {
        me.path = []
        doIt()
      } else act.roll(SPOT, doIt)
      return 'AST-3R knocks on the door of the blue cottage.'
    },
    step(_, dt) {
      if (knocks && !answering && (still += dt) > WAIT) reply()
    },
    boxes: () => [{ ...box, y: at.y }],
  }
}
