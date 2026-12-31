// The people of Equilibria, drawn in code: about five and a half heads tall, with small calm faces
// (specs/design/world-09/look.md §3). One puppet draws anyone, from any side, at any point of a step, and answers to the same
// calls as Tessera's (../hearthbake/people.js), so a town, a stall or a front room takes either.
// Units: about 109 high for a grown-up, feet at (0,0), y up is negative.
export const People9 = (() => {
  const TAU = Math.PI * 2,
    INK = '#33294a',
    STEEL = '#8c97a8',
    STEEL_INK = '#343c55',
    TALL = 0.92 // drawn 118 high
  // base, shade, line
  const SKIN = {
    deep: ['#6f4534', '#55332a', '#2c1420'],
    brown: ['#9a6246', '#7d4c39', '#3d1c24'],
    tan: ['#c08d68', '#a2714f', '#5a3030'],
    olive: ['#d9ac84', '#bd8c66', '#6b3f38'],
    fair: ['#efcdb2', '#d6a98d', '#7b4c48'],
  }
  const P = (d) => (typeof d === 'string' ? new Path2D(d) : d)
  const round = (x, y, rx, ry = rx) => {
    const p = new Path2D()
    p.ellipse(x, y, Math.max(0.1, rx), ry, 0, 0, TAU)
    return p
  }
  let fine = 1 // finer lines when a figure is drawn big
  function st(c, d, f, l = INK, w = 2) {
    const p = P(d)
    if (f) {
      c.fillStyle = f
      c.fill(p)
    }
    if (l) {
      c.strokeStyle = l
      c.lineWidth = w * fine
      c.lineJoin = c.lineCap = 'round'
      c.stroke(p)
    }
  }
  function limb(c, d, w, f, l = INK) {
    const p = P(d)
    c.lineCap = c.lineJoin = 'round'
    c.strokeStyle = l
    c.lineWidth = w + 4 * fine
    c.stroke(p)
    c.strokeStyle = f
    c.lineWidth = w
    c.stroke(p)
  }

  /** The hair over the brow, for each way of wearing it. */
  const CAP = {
    short: 'M-12.6 -3Q-15 -19 0 -19.5T12.6 -3Q10 -9 6 -11Q-4 -9 -8 -12Q-11 -8 -12.6 -3z',
    long: 'M-12.8 2Q-15.5 -20 0 -20T12.8 2Q11 -8 3 -12.5Q-9 -10 -12.8 2z',
    bun: 'M-12.6 -3Q-14 -19 0 -19T12.6 -3Q9 -12 0 -12T-12.6 -3z',
    puff: 'M-12.4 -6Q-10 -14 0 -14T12.4 -6Q12 -18 0 -19T-12.4 -6z',
    locs: 'M-12.8 -1Q-15 -20 0 -20T12.8 -1Q9 -11 0 -12T-12.8 -1z',
    braid: 'M-12.8 0Q-15 -20 0 -20T12.8 0Q11 -9 2 -13Q-8 -10 -12.8 0z',
  }
  const SKULL = 'M-12.5 -4Q-13 -17 0 -17.5T12.5 -4Q12 9 0 12.5Q-12 9 -12.5 -4z',
    HEAD = 'M-12 -5Q-12.5 -17 0 -17T12 -5Q12 5 6 10Q0 14 -6 10Q-12 5 -12 -5z',
    FALLS =
      'M-14 -4Q-17 -20 0 -20T14 -4Q15.5 10 13.5 24Q10 27.5 6.6 24Q8.6 14 5.4 7H-5.4Q-8.6 14 -6.6 24Q-10 27.5 -13.5 24Q-15.5 10 -14 -4z',
    FALLS_SIDE =
      'M-14 -4Q-17 -20 0 -20Q11 -20 12.5 -6L3 4Q-2 13 -2.4 25Q-8 28.5 -13.4 25Q-16.5 10 -14 -4z',
    SCARF =
      'M-13 -1Q-15 -19.5 0 -19.5T13 -1Q12 10 5 14Q14 14 13 20Q0 24 -13 19Q-14 14 -5 14Q-12 9 -13 -1z',
    OPEN = 'M-9.8 -3Q-10 -12.5 0 -13T9.8 -3Q9 5 5 8.6Q0 11 -5 8.6Q-9 5 -9.8 -3z'

  // s: how far to the right they face, -1 to 1. q: how far toward us, -1 to 1.
  function head(c, look, o, s, q) {
    const [sk, sk2, skI] = SKIN[look.skin],
      H = look.hair || '#2a2030',
      HI = look.hairI || '#17101f',
      away = q < -0.1,
      side = Math.abs(s) > 0.9,
      dir = Math.sign(s),
      e = s * (side ? 6.2 : 5) // how far the face has turned
    // behind the head
    if (look.style === 'long' && !away) {
      // it falls over both shoulders, or from the side behind the near one, and leaves the neck to be seen
      c.save()
      if (side && s < 0) c.scale(-1, 1)
      st(c, side ? FALLS_SIDE : FALLS, H, HI)
      c.restore()
    }
    if (look.style === 'bun' && q > 0.4) st(c, round(-s * 5, -20, 7), H, HI)
    if (look.style === 'puff') st(c, round(-s * 4, -9, 19), H, HI)
    const locs = (n, from, by) => {
      for (let i = 0; i < n; i++)
        limb(
          c,
          `M${from + i * by} -6Q${from * 1.3 + i * by * 1.36} 8 ${from * 1.15 + i * by * 1.18} ${19 - (i % 2) * 3}`,
          4,
          H,
          HI,
        )
    }
    if (look.style === 'locs' && !away) locs(6, -11, 4.4)
    if (look.style === 'braid' && !away) {
      const x = side ? -dir * 10 : s < -0.2 ? 10 : s > 0.2 ? -10 : 10
      limb(c, `M${x} -4Q${x * 1.7} 8 ${x * 1.3} 24`, 5.5, H, HI)
    }
    if (away) {
      if (look.scarf) st(c, 'M-13 0Q-15 -19.5 0 -19.5T13 0L14 18Q0 23 -14 18z', look.scarf)
      else {
        st(c, SKULL, look.style === 'bald' ? sk : H, look.style === 'bald' ? skI : HI)
        if (look.style === 'long')
          st(c, 'M-13 -6Q-16 10 -12 24Q0 28 12 24Q16 10 13 -6Q8 4 0 4T-13 -6z', H, HI)
        if (look.style === 'locs') locs(6, -11, 4.4)
        if (look.style === 'bun') st(c, round(0, -17, 7), H, HI)
        if (look.style === 'braid') limb(c, 'M0 6V32', 5.5, H, HI)
        // a cheek, where they have half turned away
        if (Math.abs(s) > 0.5 && look.style !== 'long')
          st(
            c,
            `M${dir * 11.6} -6Q${dir * 13.4} 2 ${dir * 8} 8Q${dir * 7} 0 ${dir * 11.6} -6z`,
            sk,
            skI,
            1.5,
          )
      }
    } else {
      st(c, HEAD, sk, skI)
      c.save()
      c.clip(P(HEAD))
      if (side && !look.scarf && look.style !== 'bald') {
        // the hair down to the nape, and an ear in front of it
        st(c, round(-dir * 9, -6, 11, look.style === 'short' ? 12 : 16), H, HI, 1.6)
        if (look.style !== 'long') st(c, round(-dir * 0.5, -1, 2.3, 3.2), sk, skI, 1.3)
      }
      const eyes = side ? [dir * 7.6] : [-4.8 + e, 4.8 + e]
      const squash = (x) => (Math.abs(x) > 8 ? 0.62 : 1)
      for (const x of eyes) {
        const k = side ? 0.8 : squash(x)
        c.fillStyle = INK
        if (o.blink || o.mood === 'sigh')
          st(c, `M${x - 2.4 * k} -2.2q${2.4 * k} 1.8 ${4.8 * k} 0`, null, INK, 1.4)
        else c.fill(round(x, -2.4, 1.6 * k, 2.1))
        const up = o.mood === 'glad' ? 1 : 0
        st(c, `M${x - 2.6 * k} ${-6.9 - up}q${2.6 * k} -1.7 ${5.2 * k} 0`, null, HI, 1.4)
      }
      const nose = side ? dir * 11 : e * 1.25
      st(c, `M${nose} -1.5q${(dir || 1) * 1.6} 3 ${-(dir || 1) * 0.6} 3.4`, null, sk2, 1.3)
      const mx = side ? dir * 7.6 : e * 1.1,
        mw = side ? 2.2 : 3.5
      if (look.beard) {
        st(
          c,
          `M-12.4 -1Q-11 8 -5 12Q0 15 5 12Q11 8 12.4 -1Q${8 + e * 0.4} 4 ${5 + e} 3Q${e} 1.4 ${-5 + e} 3Q${-8 + e * 0.4} 4 -12.4 -1z`,
          look.beard,
          HI,
          1.4,
        )
      }
      if (o.mood === 'glad') {
        st(
          c,
          `M${mx - mw} 4.6q${mw} 1.2 ${mw * 2} 0q${-mw * 0.4} 3.8 ${-mw} 3.8t${-mw} -3.8z`,
          '#fff',
          skI,
          1.3,
        )
      } else if (o.mood === 'sigh') st(c, round(mx, 6.4, 1.6, 1.3), skI, skI, 0.8)
      else st(c, `M${mx - mw} 5.4q${mw} 2.8 ${mw * 2} -.2`, null, look.beard ? '#f0d8c8' : skI, 1.5)
      if (look.glasses) {
        for (const x of eyes)
          st(c, round(x, -2.2, 4.1 * (side ? 0.7 : squash(x)), 4.1), null, look.glasses, 1.4)
        st(
          c,
          side ? `M${dir * 4.8} -2.6h${-dir * 5}` : `M${-0.9 + e} -2.6h1.8`,
          null,
          look.glasses,
          1.4,
        )
      }
      c.restore()
      const cap = CAP[look.style]
      if (cap && !look.scarf) {
        c.save()
        c.translate(side ? -dir * 1.2 : 0, 0)
        if (s < -0.2 || (side && s < 0)) c.scale(-1, 1)
        st(c, cap, H, HI)
        // its parting
        if (look.style === 'long') st(c, 'M3 -12.8Q3.4 -16.5 1.6 -19.4', null, HI, 1.5)
        c.restore()
      }
      if (look.scarf) {
        const hole = new Path2D()
        hole.addPath(P(SCARF))
        const o9 = new Path2D(),
          m = { a: side ? 0.8 : 1, b: 0, c: 0, d: 1, e: e * 0.75, f: 0 }
        o9.addPath(P(OPEN), m)
        hole.addPath(o9)
        c.fillStyle = look.scarf
        c.fill(hole, 'evenodd')
        st(c, SCARF, null)
        st(c, o9, null, INK, 1.4)
      }
    }
    if (look.goggles) {
      // pushed up over the brow
      const x = side ? dir * 5.5 : e * 0.8
      st(c, 'M-13.4 -9Q0 -14.5 13.4 -9', null, INK, 5.4)
      st(c, 'M-13 -9Q0 -14.5 13 -9', null, '#6d4038', 2.6)
      if (!away)
        for (const u of side ? [0] : [-1, 1]) {
          st(c, round(x + u * 5.2, -12.4, 4.7, 4.4), look.goggles, INK, 1.8)
          st(c, round(x + u * 5.2, -12.4, 2.7, 2.5), '#7fb9c2', INK, 1)
        }
    }
    if (look.phones) {
      // round the neck
      st(c, 'M-8 13Q-10 20 0 21T8 13', null, look.phones, 2.6)
      for (const x of [-7.6, 7.6]) st(c, round(x, 15, 2.6, 3.6), look.phones, INK, 1.5)
    }
    if (look.hat)
      st(
        c,
        'M-19 -9Q0 -14 19 -9Q20 -5.5 17 -6Q0 -10 -17 -6Q-20 -5.5 -19 -9zM-10.5 -11Q-10 -21 0 -21T10.5 -11Q0 -14 -10.5 -11z',
        look.hat,
      )
  }

  /** pose: ../hearthbake/people.d.ts */
  function draw(c, look, pose = {}) {
    fine = pose.fine || 1
    const phi = pose.phi || 0,
      // eight ways to face
      ph = (Math.round(phi / (Math.PI / 4)) * Math.PI) / 4,
      s = Math.round(Math.sin(ph) * 100) / 100,
      q = Math.round(Math.cos(ph) * 100) / 100,
      away = q < -0.1,
      walk = pose.step != null,
      turn = (pose.step || 0) * TAU,
      t = pose.t || 0,
      [sk, sk2, skI] = SKIN[look.skin],
      T = look.top,
      sit = look.chair,
      bob = walk && !sit ? Math.abs(Math.sin(turn)) * 2.2 : Math.sin(t * 2.2) * 0.5,
      wf = 1 - 0.24 * Math.abs(s), // narrower from the side
      reach = (u) => (walk && !sit ? Math.sin(turn + (u > 0 ? 0 : Math.PI)) : 0)
    c.save()
    c.scale(TALL * (look.size || 1), TALL * (look.size || 1))

    // from the far side to the near one
    const order = s > 0 ? [1, -1] : [-1, 1]
    const wheel = (u) => {
      const x = u * 15 * Math.abs(q) + s * 1,
        rx = 15.5 * Math.abs(s) + 2.4
      st(c, round(x, -15.5, rx, 15.5), null, INK, 6.4)
      st(c, round(x, -15.5, rx, 15.5), null, STEEL, 2.6)
      if (Math.abs(s) > 0.3) {
        let d = ''
        for (let i = 0; i < 3; i++) {
          const a = (walk ? turn * 0.62 * Math.sign(s) : 0) + (i * TAU) / 6
          d += `M${x - Math.cos(a) * rx * 0.86} ${-15.5 - Math.sin(a) * 13}L${x + Math.cos(a) * rx * 0.86} ${-15.5 + Math.sin(a) * 13}`
        }
        st(c, d, null, STEEL, 1)
        st(c, round(x, -15.5, 2.6), sit)
      }
    }
    const shoe = (x, y, l = look.boots || look.shoe || '#f4f0e8') =>
      st(
        c,
        Math.abs(s) > 0.3
          ? `M${x - s * 5} ${y - 6}L${x + s * 4} ${y - 6}Q${x + s * 11} ${y - 1} ${x + s * 9.5} ${y + 2}L${x - s * 5.4} ${y + 2}z`
          : `M${x - 4.6} ${y - 6}h9.2q2.4 5 .6 ${away ? 7 : 8.4}h-10.4q-1.8 -3.4 .6 ${away ? -7 : -8.4}z`,
        l,
      )
    if (sit) {
      wheel(order[0])
      const back = `M${-12 * wf - s * 9} -20L${-12 * wf - s * 12} -56M${12 * wf - s * 9} -20L${12 * wf - s * 12} -56`
      if (!away) st(c, back, null, STEEL_INK, 4)
      for (const u of order) {
        const hx = u * 6 * Math.abs(q),
          kx = hx + s * 16,
          ky = -31 + q * 5,
          fx = kx + s * 3
        limb(
          c,
          `M${hx} -33Q${(hx + kx) / 2} ${ky - 4} ${kx} ${ky}L${fx} -9`,
          9,
          look.leg || '#46506e',
        )
        shoe(fx, -5)
      }
      st(c, round(s * 19 + (Math.abs(q) > 0.9 ? 8 : 0), -3.6, 3.6), '#fff', INK, 1.6)
    } else
      for (const u of order) {
        const g = reach(u),
          hx = u * 5 * (0.35 + 0.65 * Math.abs(q)),
          fx = u * 6 * (0.2 + 0.8 * Math.abs(q)) + s * g * 12,
          lift = walk ? Math.max(0, Math.cos(turn + (u > 0 ? 0 : Math.PI))) * 5 : 0,
          fy = -2 + q * g * 3.4 - lift
        if (look.skirt) {
          limb(c, `M${hx * 0.8} -30L${fx * 0.9} ${fy - 6}`, 7, sk, skI)
        } else {
          const leg = look.leg || '#46506e',
            kx = (hx + fx) / 2 + s * (1.5 + lift * 0.8)
          limb(c, `M${hx} ${-52 - bob}Q${kx} ${-29 + fy / 2} ${fx} ${fy - 6}`, 9.5, leg)
          if (look.boots) limb(c, `M${(kx + fx * 2) / 3} -20L${fx} ${fy - 6}`, 10.5, look.boots)
        }
        shoe(fx, fy)
      }
    if (look.skirt)
      st(
        c,
        `M${-10 * wf} -58L${-17 * wf + s * reach(-1) * 3} -20Q0 -14 ${17 * wf + s * reach(1) * 3} -20L${10 * wf} -58z`,
        look.skirt,
      )

    c.save()
    c.translate(0, (sit ? 20 : 0) - bob)
    const arm = (u) => {
      const g = -reach(u),
        near = Math.abs(q),
        x0 = u * 12 * (0.25 + 0.75 * near) * (away ? -1 : 1),
        side = away ? -u : u
      let hx = side * 17 * (0.2 + 0.8 * near) + s * g * 11,
        hy = -53 + Math.abs(g) * -2.5 + q * g * 3,
        ex = side * 19 * (0.15 + 0.85 * near) + s * g * 3,
        ey = -70
      if (sit) {
        // hands on the rims
        const r = walk ? Math.sin(turn + 1) * 5 : 0
        ;[ex, ey, hx, hy] = [
          side * 20 * (0.2 + 0.8 * near) - s * 4,
          -70,
          side * 16 * near + s * (3 + r),
          -52,
        ]
      } else if (pose.wave && u === 1) {
        const w = Math.sin(t * 9) * 5
        ;[ex, ey, hx, hy] = [side * 25, -84, side * 24 + w, -108]
      } else if (pose.carry) {
        ;[ex, ey, hx, hy] = [side * 18 * near - s * 2, -68, side * 9 * near + s * 14, -66]
      } else if (look.cane && u === 1) {
        hx += side * 3
      }
      limb(c, `M${x0} -84Q${ex} ${ey} ${hx} ${hy - 3}`, 7.5, look.sleeve || look.coat || T)
      if (look.rolled) {
        // from the elbow on it is their own arm, and the cloth ends in a roll
        const [mx, my] = [(x0 + 2 * ex + hx) / 4, (-84 + 2 * ey + hy - 3) / 4]
        limb(c, `M${mx} ${my}Q${(ex + hx) / 2} ${(ey + hy - 3) / 2} ${hx} ${hy - 3}`, 6, sk, skI)
        limb(c, `M${mx - 1.5} ${my + 0.6}L${mx + 1.5} ${my - 0.6}`, 8.5, look.sleeve || T)
      }
      st(c, round(hx, hy, 4), sk, skI, 1.8)
      if (look.cane && u === 1 && !pose.wave) {
        const tip = hx + s * (walk ? g * 6 : 2)
        st(
          c,
          `M${hx - s * 4 - (s ? 0 : 3)} ${hy - 2}q${s * 2 || 3} -3 ${s * 5 || 4} 1L${tip} ${-1 + bob}`,
          null,
          '#4d2f38',
          3,
        )
      }
    }
    // from the front or the back both arms hang behind the body; else only the far one does
    const waving = pose.wave ? [-1] : [-1, 1],
      behind = Math.abs(s) > 0.3 ? [order[0]] : waving
    for (const u of behind) arm(u)
    c.save()
    c.scale(wf, 1)
    st(c, 'M-13 -88Q0 -94 13 -88Q17 -84 15 -72L13 -49Q0 -45 -13 -49L-15 -72Q-17 -84 -13 -88z', T)
    if (look.over && !away) {
      const x = s * 4
      st(c, `M${-9 + x} -76h18l${3 - x * 0.6} 28h-24z`, look.over)
      st(c, `M${-8 + x} -76L-10 -89M${8 + x} -76L10 -89`, null, look.over, 4)
    } else if (look.over) {
      st(c, 'M-12 -66h24l1 18h-26z', look.over)
      st(c, 'M-8 -66L8 -89M8 -66L-8 -89', null, look.over, 4)
    }
    if (look.apron && !away)
      st(c, `M${-8 + s * 4} -80h16l2 16q2 14 1 26q-11 4 -22 0q-1 -12 1 -26z`, look.apron)
    if (look.coat) {
      if (away)
        st(
          c,
          'M-13 -88Q0 -94 13 -88Q17 -84 15 -72L16 -36Q0 -32 -16 -36L-15 -72Q-17 -84 -13 -88z',
          look.coat,
        )
      else {
        // it opens where they face
        const x = s * 9
        st(
          c,
          `M-13 -88Q-6 -91 ${-4 + x * 0.7} -90L${-1 + x} -46Q-8 -44 -16 -36L-15 -72Q-17 -84 -13 -88z`,
          look.coat,
        )
        st(
          c,
          `M13 -88Q6 -91 ${4 + x * 0.7} -90L${1 + x} -46Q8 -44 16 -36L15 -72Q17 -84 13 -88z`,
          look.coat,
        )
      }
    }
    c.restore()
    limb(c, `M${s} -92V-97`, 7, away ? sk : sk2, skI)
    c.save()
    c.translate(s * 2, -109)
    head(c, look, pose, s, q)
    c.restore()
    for (const u of order) if (!behind.includes(u)) arm(u)
    c.restore()
    if (sit) {
      if (away)
        st(
          c,
          `M${-12 * wf - s * 9} -20L${-12 * wf - s * 12} -56M${12 * wf - s * 9} -20L${12 * wf - s * 12} -56M${-12 * wf - s * 11} -40L${12 * wf - s * 11} -40`,
          null,
          STEEL_INK,
          4,
        )
      wheel(order[1])
    }
    c.restore()
  }

  // Named as TS-42 says; who they are is specs/design/world-09/growth/halflife-hollow.md §5.
  const CAST = {
    ynes: {
      name: 'Ynés',
      skin: 'tan',
      style: 'bun',
      hair: '#b9b2bd',
      hairI: '#5b5068',
      top: '#5f8f8a',
      coat: '#fbf6ec',
      leg: '#54486a',
      shoe: '#8a5a4a',
      glasses: '#7a4a18',
    },
    percy: {
      name: 'Percy',
      skin: 'deep',
      style: 'short',
      hair: '#2a2030',
      top: '#e0a94a',
      coat: '#fbf6ec',
      leg: '#46506e',
      shoe: '#f4f0e8',
      phones: '#c4705a',
    },
    sameera: {
      name: 'Sameera',
      skin: 'olive',
      scarf: '#4c7186',
      top: '#d8c3b0',
      over: '#b05f4e',
      sleeve: '#e9dccb',
      leg: '#b05f4e',
      boots: '#54403f',
    },
    sofya: {
      name: 'Sofya',
      skin: 'fair',
      style: 'braid',
      hair: '#8a4a34',
      hairI: '#4a2020',
      top: '#7a5f86',
      leg: '#3f5570',
      chair: '#e9ae3c',
    },
    emmett: {
      name: 'Emmett',
      skin: 'brown',
      style: 'locs',
      hair: '#3a2a34',
      top: '#3f6e63',
      leg: '#8a7a64',
      shoe: '#5a3a3a',
      beard: '#3a2a34',
    },
    chien: {
      name: 'Chien',
      skin: 'fair',
      style: 'long',
      hair: '#2a2438',
      top: '#c4705a',
      skirt: '#39415f',
      shoe: '#4a3550',
    },
    otis: {
      name: 'Otis',
      skin: 'brown',
      style: 'short',
      hair: '#d8d2d8',
      hairI: '#6b6078',
      top: '#8c97a8',
      coat: '#6b5570',
      leg: '#4b4458',
      cane: 1,
    },
    marie: {
      name: 'Marie',
      skin: 'deep',
      style: 'puff',
      hair: '#2a1c28',
      top: '#6fb8c6',
      leg: '#54486a',
      shoe: '#fff',
    },
    cesar: {
      name: 'Cesar',
      skin: 'tan',
      style: 'short',
      hair: '#4a3028',
      top: '#f3e8d6',
      leg: '#3d5f75',
      hat: '#e4cf9f',
      beard: '#4a3028',
    },
    griffith: {
      name: 'Griffith',
      skin: 'tan',
      style: 'bun',
      hair: '#2b2029',
      size: 1.05,
      beard: '#2b2029',
      top: '#c8704f',
      rolled: 1,
      apron: '#8a5a3a',
      goggles: '#f0b94a',
      leg: '#3f4a63',
      boots: '#54403f',
    },
    lise: {
      name: 'Lise',
      skin: 'fair',
      style: 'long',
      hair: '#caa56a',
      hairI: '#6b4a2a',
      top: '#9db98d',
      leg: '#54486a',
    },
    wangari: {
      name: 'Wangari',
      skin: 'deep',
      style: 'bun',
      hair: '#2a1c28',
      top: '#e9ae3c',
      skirt: '#3f6e63',
      shoe: '#54403f',
    },
    jagadish: {
      name: 'Jagadish',
      skin: 'brown',
      style: 'short',
      hair: '#b9b2bd',
      hairI: '#5b5068',
      beard: '#b9b2bd',
      glasses: '#33294a',
      top: '#f3e8d6',
      coat: '#8a6a58',
      leg: '#54486a',
      shoe: '#4a3550',
    },
    kiyoshi: {
      name: 'Kiyoshi',
      skin: 'fair',
      style: 'short',
      hair: '#2a2438',
      size: 0.8,
      top: '#4f9fb4',
      leg: '#8a7a64',
      shoe: '#fff',
    },
  }
  return { draw, CAST, SKIN }
})()
