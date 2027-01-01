// What the people of ./people.js have about them besides clothes: on the shoulder, at the waist, in the lap, on the knees and in
// the hand. b: how the body stands (X, D: where a place beside and before its middle is drawn, and how near it is).
export function makeThings({ line, ink, fill, P, fine }) {
  const TAU = Math.PI * 2,
    WOOD = ['#d99a4e', '#5e3112'],
    STEEL = ['#c9d3da', '#3a4650']
  const two = (c, d, [col, edge], w) => {
    line(c, d, edge, w + 3.4 * fine())
    line(c, d, col, w)
  }
  const box = (c, x, y, w, h, r, col, edge, lw = 1.9) => {
    const p = new Path2D()
    p.roundRect(x, y, w, h, r)
    fill(c, p, col)
    line(c, p, edge, lw)
  }

  /** Two pockets with the heads of wooden pegs in them. */
  function pegs(c, s, { X, D, neck, w1 }) {
    for (const u of [-0.6, 0.6]) {
      const a = u * w1,
        b = w1 * 0.62,
        k = D(a, b) / Math.hypot(a, b)
      if (k < 0.3) continue
      const x = X(a, b) * 0.94,
        y = neck + 19,
        m = 0.5 + 0.5 * k
      for (const [i, h] of [
        [-1, 6],
        [0, 8],
        [1, 5.4],
      ]) {
        const q = x + i * 3.2 * m
        line(c, `M${q} ${y + 2}V${y - h + 3}`, WOOD[1], 4.2)
        line(c, `M${q} ${y + 2}V${y - h + 3}`, s.pegs, 2.2)
      }
      box(c, x - 5.6 * m, y, 11.2 * m, 8, 1.6, s.vest[0], s.vest[2], 1.8)
      line(c, `M${x - 4.6 * m} ${y + 2.6}H${x + 4.6 * m}`, s.vest[2], 1.1)
    }
  }

  /** A tool belt: pouches round it, with a hammer, a rule and a screwdriver in them. */
  function belt(c, s, { X, D, neck, hem, w1 }) {
    const [k0, k2] = s.belt,
      y = (neck + hem) / 2 + 4,
      r = w1 * 0.99,
      d = `M${-r} ${y - 1}Q0 ${y + 4} ${r} ${y - 1}`
    line(c, d, k2, 4.4 + 3.6 * fine())
    line(c, d, k0, 4.4)
    for (const [az, tool] of [
      [-0.56, 'hammer'],
      [0.56, 'rule'],
      [-2.3, 'driver'],
      [2.3, 'rule'],
      [0, 'buckle'],
    ]) {
      const k = D(Math.sin(az), Math.cos(az))
      if (k < 0.3) continue
      const x = X(Math.sin(az), Math.cos(az)) * r,
        q = y + 1.6 * k,
        m = 0.55 + 0.45 * k
      if (tool === 'buckle') {
        box(c, x - 3.2 * m, q - 2.6, 6.4 * m, 5.6, 1, '#f1c34a', k2, 1.6)
        continue
      }
      if (tool === 'hammer') {
        two(c, `M${x} ${q + 2}V${q - 6.4}`, WOOD, 2)
        two(c, `M${x - 3.8 * m} ${q - 7.4}H${x + 3.6 * m}`, STEEL, 3.2)
      } else if (tool === 'rule') two(c, `M${x + 0.6} ${q + 2}V${q - 6}`, ['#ffdc5e', '#7d4a0c'], 3)
      else {
        two(c, `M${x} ${q + 2}V${q - 3.4}`, STEEL, 1.4)
        two(c, `M${x} ${q - 4}V${q - 7.6}`, ['#e4573d', '#6b1c10'], 2.8)
      }
      box(c, x - 4.8 * m, q - 1, 9.6 * m, 9, 2.2, k0, k2)
      line(c, `M${x - 4 * m} ${q + 2}H${x + 4 * m}`, k2, 1.1)
    }
  }

  /** Wide and soft: over both shoulders, crossed on the chest and pinned, with a point behind. */
  function shawl(c, s, { X, ph, W, neck }) {
    const [k0, k1, k2] = s.shawl,
      fx = Math.cos(ph),
      sx = Math.sin(ph),
      o = W * (1.28 - 0.3 * Math.abs(sx)),
      lo = neck + 13.4,
      tip = X(0, fx > 0.1 ? W * 0.5 : -W * 0.5),
      low = neck + (Math.abs(fx) < 0.1 ? 15.4 : fx > 0 ? 19 : 26),
      p = P(
        `M-8 ${neck - 1}C${-o * 0.8} ${neck} ${-o} ${neck + 6} ${-o - 1} ${lo - 1}Q${-o * 0.7} ${lo + 4} ${tip} ${low}Q${o * 0.7} ${lo + 4} ${o + 1} ${lo - 1}C${o} ${neck + 6} ${o * 0.8} ${neck} 8 ${neck - 1}z`,
      )
    // its fringe
    let d = ''
    for (let i = 0; i <= 12; i++) {
      const t = i / 12,
        side = t < 0.5 ? 1 - t * 2 : t * 2 - 1,
        e = t < 0.5 ? -o - 1 : o + 1,
        x = e * side + tip * (1 - side),
        y = (lo - 1) * side * side + 2 * (lo + 4) * side * (1 - side) + low * (1 - side) ** 2
      d += `M${x.toFixed(1)} ${(y - 1).toFixed(1)}v5.4`
    }
    line(c, d, k2, 3.6)
    line(c, d, k0, 1.5)
    fill(c, p, k0)
    c.save()
    c.clip(p)
    c.fillStyle = k1
    c.fill(
      P(
        `M${o * 0.42} ${neck - 4}Q${o * 0.8} ${neck + 12} ${o * 0.4} ${low + 6}H${o * 2}V${neck - 4}z`,
      ),
    )
    const hem = `M${-o - 2} ${lo - 5}Q${-o * 0.7} ${lo} ${tip} ${low - 4.6}Q${o * 0.7} ${lo} ${o + 2} ${lo - 5}`
    line(c, hem, '#bfeae2', 1.7)
    if (fx > 0.1) {
      const x = X(0, W * 0.5)
      line(c, `M${x + 8} ${neck - 2}Q${x + 3} ${neck + 10} ${x - 9} ${lo + 5}`, k2, 1.9)
      line(c, `M${x - 8} ${neck - 2}Q${x - 4} ${neck + 5} ${x + 1} ${neck + 9}`, k2, 1.9)
    } else if (Math.abs(fx) < 0.1)
      line(c, `M${sx * 5} ${neck}Q${sx * 8} ${neck + 9} ${sx * 7} ${low}`, k2, 1.7)
    c.restore()
    line(c, p, k2, 2.4)
    if (fx > 0.1) {
      c.beginPath()
      c.arc(X(0, W * 0.56) + 1, neck + 8, 2.7, 0, TAU)
      fill(c, 0, '#f1c34a')
      ink(c, '#6e4a08', 1.6)
    }
  }

  /** A hank of string, hung over the shoulder. */
  function coil(c, s, { X, ph, neck, w0 }) {
    const x = X(-w0 * 1.02, 0),
      r = 4.8 + 4 * Math.abs(Math.sin(ph)),
      y = neck + 8
    for (const [k, h] of [
      [1, 10.6],
      [0.6, 7.8],
    ]) {
      const p = new Path2D()
      p.ellipse(x, y, r * k, h, 0, 0, TAU)
      line(c, p, '#6b4a14', 3 + 3.6 * fine())
      line(c, p, s.coil, 3)
    }
    // tied round at its foot
    line(c, `M${x - r * 0.9} ${y + 7.4}l${r * 1.8} -1`, '#6b4a14', 5.4)
    line(c, `M${x - r * 0.9} ${y + 7.4}l${r * 1.8} -1`, '#fff1c9', 2.6)
  }

  /** A reel of kite string, lying across the lap. */
  function reel(c, s, { X, D, ph }) {
    const [thread, wood] = s.reel,
      LINE = '#5a160c',
      at = (u) => [X(u, 13), -26 + D(u, 13) * 0.22],
      turn = Math.abs(Math.sin(ph)),
      ends = [at(-8.4), at(8.4)],
      order = D(-1, 0) < D(1, 0) ? [0, 1] : [1, 0],
      [a, b] = ends,
      disc = ([x, y]) => {
        c.beginPath()
        c.ellipse(x, y, 2.7 + 4.8 * turn, 7.8, 0, 0, TAU)
        fill(c, 0, wood)
        ink(c, LINE, 2.1)
      }
    disc(ends[order[0]])
    c.lineCap = 'butt'
    for (const [col, w] of [
      ['#7a4b04', 12.6],
      [thread, 9],
    ]) {
      c.strokeStyle = col
      c.lineWidth = w
      c.stroke(P(`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`))
    }
    for (let i = 1; i < 6; i++) {
      const x = a[0] + ((b[0] - a[0]) * i) / 6,
        y = a[1] + ((b[1] - a[1]) * i) / 6
      if (turn < 0.9) line(c, `M${x - 0.6} ${y - 4}l1.2 8`, '#c98a12', 1.2)
    }
    const e = ends[order[1]]
    disc(e)
    if (turn > 0.3) {
      c.beginPath()
      c.ellipse(e[0], e[1], 0.8 + 1.6 * turn, 2.3, 0, 0, TAU)
      fill(c, 0, '#fff1c9')
      ink(c, LINE, 1.5)
    }
  }

  const grip = {
    /** A tall pole with a small flame at its tip, on the side where it hides nobody's face. */
    pole(s, { ph, neck, walk, st }) {
      const sn = Math.sin(ph),
        right = Math.abs(sn) < 0.1 ? Math.cos(ph) < 0 : sn > 0,
        x = right ? 33 : -33,
        far = Math.abs(sn) > 0.1
      return {
        u: right === Math.cos(ph) > -0.05 ? 1 : -1,
        at: [x, neck + 15, x * 0.62, neck + 19],
        d: far ? -9 : 1.2,
        draw(c) {
          const foot = walk ? -3 - Math.abs(Math.sin(st)) * 2 : -1,
            tip = foot - 116
          two(c, `M${x} ${foot}V${tip}`, WOOD, 2.8)
          two(c, `M${x} ${tip + 9}V${tip - 1}`, ['#f1c34a', '#5e3112'], 3.8)
          two(c, `M${x + 1} ${tip + 5}q6.4 .4 5.6 -5`, ['#f1c34a', '#5e3112'], 1.6) // its hook, for the lamp's tap
          const flame = P(
            `M${x} ${tip - 14}C${x + 1} ${tip - 9} ${x + 5.4} ${tip - 7.6} ${x + 4.4} ${tip - 3.4}C${x + 3.6} ${tip - 0.4} ${x - 3.6} ${tip - 0.4} ${x - 4.4} ${tip - 3.4}C${x - 5} ${tip - 6.4} ${x - 1.4} ${tip - 8} ${x} ${tip - 14}z`,
          )
          fill(c, flame, s.pole)
          line(c, flame, '#c8501c', 2)
          c.beginPath()
          c.ellipse(x, tip - 3.6, 1.9, 2.6, 0, 0, TAU)
          fill(c, 0, '#fffbe0')
        },
      }
    },
    /** A skateboard, held upright under the arm with its wheels out. */
    deck(s, { X, D, ph, W, neck, sw }) {
      const u = -1,
        x = X(u * W * 1.02, 1 + sw * 0.3),
        side = Math.sin(ph),
        y = neck + 18,
        near = D(u, 0)
      return {
        u,
        at: [X(u * W * 1.34, 3 + sw * 0.4), neck + 25, X(u * W * 1.62, -2), neck + 13],
        d: Math.abs(near) < 0.1 ? 1 : near > 0 ? W * near - 1.5 : -12,
        draw(c) {
          const m = 0.5 + 0.5 * Math.abs(side),
            out = Math.abs(side) < 0.1 ? (Math.cos(ph) > 0 ? -1 : 1) : 0
          c.save()
          c.translate(x + out * 2.6, y)
          c.rotate(out * -0.1 + side * 0.16)
          const wheel = (q, r) => {
            c.beginPath()
            c.ellipse(q, r, 2.6, 3, 0, 0, TAU)
            fill(c, 0, '#fff6e0')
            ink(c, '#33303a', 1.8)
          }
          if (out) for (const r of [-11.6, 11.6]) wheel(out * 6, r)
          const p = new Path2D()
          p.roundRect(-8 * m, -20, 16 * m, 40, 7.8 * m)
          fill(c, p, near < -0.1 ? '#33303a' : s.deck)
          line(c, p, '#5a160c', 2.3)
          if (!out && near > 0)
            for (const r of [-11.6, 11.6]) {
              line(c, `M-5 ${r}H5`, '#8b9aa6', 2.6)
              wheel(-6.4, r)
              wheel(6.4, r)
            }
          else line(c, `M${-2 * m} -14V13`, '#ffb199', 1.6)
          c.restore()
        },
      }
    },
    /** A child's pail, swinging from its handle. */
    bucket(s, { X, D, W, neck, sw }) {
      const u = -1,
        w = 4 + sw * 0.7,
        x = X(u * W * 1.5, w),
        y = neck + 15 - Math.abs(sw) * 0.2 + D(0, w) * 0.16
      return {
        u,
        at: [x, y, X(u * W * 1.45, 0), neck + 9],
        d: D(u * W * 1.5, w) + 0.4,
        draw(c) {
          const [k0, k1] = s.bucket,
            b = x - sw * 0.16,
            t = y + 7
          line(c, `M${b - 6.6} ${t}Q${x - 5} ${y} ${x} ${y}T${b + 6.6} ${t}`, '#4a3a35', 1.9)
          const p = P(
            `M${b - 7.6} ${t}L${b - 5.4} ${t + 11.4}Q${b} ${t + 14} ${b + 5.4} ${t + 11.4}L${b + 7.6} ${t}z`,
          )
          fill(c, p, k0)
          c.save()
          c.clip(p)
          line(c, `M${b - 9} ${t + 5.6}Q${b} ${t + 8.4} ${b + 9} ${t + 5.6}`, k1, 3)
          c.restore()
          line(c, p, '#5a160c', 2.2)
          c.beginPath()
          c.ellipse(b, t, 7.6, 2.5, 0, 0, TAU)
          fill(c, 0, '#f0d9a0') // full of sand
          ink(c, '#5a160c', 2)
        },
      }
    },
    /** Paper scissors, points down. */
    scissors(s, { X, D, W, neck, sw }) {
      const u = -1,
        x = X(u * W * 1.26, 7 + sw * 0.6),
        y = neck + 18
      return {
        u,
        at: [x, y, X(u * W * 1.5, -1), neck + 16],
        d: D(u * W, 0) + 2,
        draw(c) {
          for (const k of [-1, 1]) two(c, `M${x - k} ${y + 6}L${x + k * 2.4} ${y + 17}`, STEEL, 1.9)
          for (const k of [-1, 1]) {
            c.beginPath()
            c.ellipse(x + k * 3.4, y + 3, 3, 3.7, k * 0.3, 0, TAU)
            ink(c, '#4a1030', 4.2)
            ink(c, s.scissors, 2)
          }
        },
      }
    },
  }

  return {
    /** On the body itself, over its clothes. */
    on(c, s, b) {
      if (s.pegs) pegs(c, s, b)
      if (s.belt) belt(c, s, b)
    },
    /** Each with how near it is, to be drawn among the limbs. */
    over(s, b) {
      const out = [],
        add = (d, draw) => out.push({ d, f: () => draw(b.c, s, b) })
      if (s.shawl) add(Math.cos(b.ph) < -0.2 ? 6 : 22, shawl)
      if (s.coil) add(b.D(-b.W, 0) + 2, coil)
      if (s.reel) add(b.D(0, 13) > -1 ? 22.5 : -10, reel)
      return out
    },
    /** A pad on a knee, its strap behind. */
    knee(c, s, x, y, ph) {
      const k = Math.cos(ph)
      line(c, `M${x - 4.6} ${y}H${x + 4.6}`, s.pads, 4.6)
      if (k < -0.2) return
      c.beginPath()
      c.ellipse(x + Math.sin(ph) * 2, y, 5.6, 5, 0, 0, TAU)
      fill(c, 0, s.pads)
      ink(c, '#15121a', 2)
      line(c, `M${x - 2.4 + Math.sin(ph) * 2} ${y - 1.4}q2.2 -2 4.6 -.4`, '#8a8594', 1.8)
    },
    /** What is in a hand: which hand (u), where it is held (at), and how to draw it. */
    held(s, b) {
      for (const k in grip) if (s[k]) return grip[k](s, b)
      return null
    },
  }
}
