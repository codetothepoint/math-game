// More that the people of ./people.js wear and hold: hats wound or shelled round the head, and things on the shoulder, at the
// waist, in the lap and in the hand. Each is placed on the round of the head or the body, so that one piece of code is right
// from every side. pen: the drawing helpers of ./people.js.
export function makeWear({ line, ink, fill, P, fine }) {
  const TAU = Math.PI * 2,
    LOOK = 0.16 // how far the near side of a ring hangs below its middle: the town is seen a little from above
  const f1 = (n) => n.toFixed(1)
  const curve = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f1(x)} ${f1(y)}`).join('')
  /** The near half of a ring round the head, from left to right. r, y: how wide and how high it is at each angle from the face. */
  const ring = (phi, r, y) => {
    const pts = []
    for (let i = 0; i <= 18; i++) {
      const a = (i / 18 - 0.5) * Math.PI,
        R = r(a - phi)
      pts.push([R * Math.sin(a), y(a - phi) + R * LOOK * Math.cos(a)])
    }
    return pts
  }
  /** From one number to the next round the head: keys are [angle from the face, number], the same on both sides. */
  const round = (keys) => (az) => {
    const a = Math.abs(Math.atan2(Math.sin(az), Math.cos(az)))
    let i = 1
    while (i < keys.length - 1 && keys[i][0] < a) i++
    const [a0, v0] = keys[i - 1],
      [a1, v1] = keys[i],
      t = (1 - Math.cos(Math.PI * Math.min(1, (a - a0) / (a1 - a0)))) / 2
    return v0 + (v1 - v0) * t
  }

  /** A long cloth wound round a small cap: each turn lies half over the last and crosses it in front, and its end hangs behind. */
  function turban(c, s, phi) {
    const [k0, k1, k2] = s.cloth,
      cap = P('M-15 -46C-15 -56.4 15 -56.4 15 -46Q0 -38 -15 -46z')
    fill(c, cap, s.cap || '#fff6e0')
    line(c, cap, k2, 2.2)
    line(c, 'M-8 -50.4Q-4.6 -52.4 0 -52.6', '#ffffff', 2)
    // from the crown down to the brow: how high in front, how much lower behind, how wide, how thick, how far it slants
    for (const [y, drop, r, w, slant] of [
      [-47, 2, 17, 11, 1.6],
      [-43, 4, 22.6, 13, -2.6],
      [-38.6, 7, 25.4, 14, 3.4],
      [-34, 11, 26, 14, -3.6],
      [-29.4, 16, 24.6, 12.4, 2.4],
    ]) {
      const pts = ring(
          phi,
          (az) => r * (1 + 0.04 * Math.cos(az) ** 2),
          (az) => y + (drop * (1 - Math.cos(az))) / 2 + slant * Math.sin(az),
        ),
        d = curve(pts),
        // a strip along it, at k of its thickness below its middle
        along = (k, a, b) => curve(pts.slice(a, b).map(([x, q]) => [x, q + k * w]))
      line(c, d, k2, w + 4.2 * fine())
      line(c, d, k0, w)
      // the shade: a little under each turn, and all of its far end
      const dark = pts.slice(3).map(([x, q], i) => [x, q + w * (0.34 - 0.74 * (i / 15) ** 3)])
      fill(
        c,
        P(
          `${curve([
            ...dark,
            ...pts
              .slice(3)
              .reverse()
              .map(([x, q]) => [x, q + w * 0.5]),
          ])}z`,
        ),
        k1,
      )
      line(c, along(-0.22, 2, 8), '#a9dcf0', 1.7)
    }
  }
  function turbanEnd(s, at, sway) {
    const [k0, k1, k2] = s.cloth
    return {
      ...at(Math.PI - 0.3, 20, -8),
      draw(c, x, y) {
        const b = sway || 0,
          p = P(
            `M${x - 5} ${y}C${x - 7} ${y + 12} ${x - 7.6 + b * 0.5} ${y + 24} ${x - 7 + b} ${y + 35}L${x + 6 + b} ${y + 37}C${x + 7 + b * 0.5} ${y + 24} ${x + 6} ${y + 12} ${x + 5} ${y}z`,
          )
        fill(c, p, k0)
        line(
          c,
          `M${x + 1.6} ${y + 4}Q${x + 2.6 + b * 0.5} ${y + 20} ${x + 2.4 + b} ${y + 33}`,
          k1,
          3.4,
        )
        line(c, `M${x - 6.4 + b} ${y + 30}l12.4 1.6`, '#fff6e0', 2)
        line(c, p, k2, 2.2)
      },
    }
  }

  // a helmet's rim: level over the brow, a little lower at the temple, clear of the ear, and low behind
  const RIM = round([
    [0, -22.4],
    [0.7, -21.6],
    [1.2, -18.4],
    [1.57, -19.2],
    [2.1, -15.8],
    [Math.PI, -14.4],
  ])
  function helmet(c, s, phi) {
    const [k0, k1, k2] = s.capCol,
      R = 29.4,
      // its straps: one before the ear and one behind, met under it, and on to the chin
      spot = (az, r, y) => [
        r * Math.sin(phi + az),
        y + Math.cos(phi + az) * r * LOOK,
        Math.cos(phi + az),
      ]
    for (const u of [-1, 1]) {
      const a = spot(u * 1.3, 24.5, -16),
        b = spot(u * 2.0, 24.5, -15),
        m = spot(u * 1.5, 23.2, 8.6),
        q = spot(u * 0.9, 21.4, 15),
        e = spot(0, 15, 18.4)
      if (m[2] < -0.35) continue
      const d = `M${f1(a[0])} ${f1(a[1])}L${f1(m[0])} ${f1(m[1])}${b[2] > -0.1 ? `L${f1(b[0])} ${f1(b[1])}M${f1(m[0])} ${f1(m[1])}` : ''}${phi < 2 ? `Q${f1(q[0])} ${f1(q[1])} ${f1(e[0])} ${f1(e[1])}` : ''}`
      line(c, d, '#2b2630', 3)
      c.beginPath()
      c.arc(m[0], m[1], 2, 0, TAU)
      fill(c, 0, '#e8e2da')
      ink(c, '#2b2630', 1.3)
    }
    const rim = ring(phi, () => R, RIM),
      [x0, y0] = rim[0],
      [x1, y1] = rim[rim.length - 1],
      shell = P(
        `${curve(rim)}C${x1 + 1.4} ${Math.min(y1 - 14, -27)} ${x1 - 6} -51.6 0 -51.6S${x0 - 1.4} ${Math.min(y0 - 14, -27)} ${f1(x0)} ${f1(y0)}z`,
      )
    fill(c, shell, k0)
    c.save()
    c.clip(shell)
    c.fillStyle = k1
    c.fill(P('M12 -56C25 -42 26 -24 17 8H50V-56z'))
    // its vents, in two rows round it
    for (const [el, step, w, h, from] of [
      [0.5, 0.7, 2.9, 4.2, 0],
      [0.94, 0.9, 2.7, 2.8, 0.45],
    ])
      for (let i = -4; i < 5; i++) {
        const az = i * step + from,
          a = phi + az,
          k = Math.cos(a)
        if (Math.abs(az) > Math.PI || k < 0.22) continue
        c.beginPath()
        c.ellipse(
          R * Math.cos(el) * Math.sin(a),
          -19.5 - 32 * Math.sin(el) + R * Math.cos(el) * LOOK * k,
          Math.max(0.9, w * k),
          h,
          Math.sin(a) * 0.4,
          0,
          TAU,
        )
        fill(c, 0, k2)
      }
    line(c, curve(rim), '#2b2630', 6.4) // the padding's edge
    c.restore()
    line(c, shell, k2, 2.5)
    line(c, 'M-22.4 -33Q-19 -43 -9.6 -47', '#ffffff', 2.8)
  }

  /** A soft cap of eight leather panels, full at the back and low to its short peak. */
  function flat(c, s, view) {
    const [k0, k1, k2] = s.capCol,
      cr = P(
        [
          'M-25 -16C-33 -19 -35.4 -28 -30 -35C-23 -43 -10 -46 0 -46S23 -43 30 -35C35.4 -28 33 -19 25 -16Q0 -10 -25 -16z',
          'M-25 -12C-34 -14 -38 -24 -33 -33C-26 -44 -10 -47.4 3 -46C17 -44.4 30 -34 33.6 -22C34.4 -18 31 -15.4 26 -15.4Q2 -9 -25 -12z',
          'M-24.6 -9C-35 -11 -39.6 -23 -34 -33C-27 -44.6 -10 -48 4 -45.6C18 -43 31 -32 35 -19.6C36 -16.4 32 -15 27 -15.4Q0 -11 -24.6 -9z',
          'M-26 -13C-33 -16 -35 -25 -31 -33C-25 -44 -11 -47.6 0 -47S25 -43 32 -33C37 -24 33 -12 24 -9Q0 -3 -26 -13z',
          'M-25 -9C-34 -12 -37 -24 -32 -33C-25 -44 -11 -47 0 -47S25 -44 32 -33C37 -24 34 -12 25 -9Q0 -2 -25 -9z',
        ][view],
      ),
      [bx, by] = [
        [0, -45],
        [0, -46],
        [-3, -46],
        [0, -46.4],
        [0, -46],
      ][view]
    fill(c, cr, k0)
    c.save()
    c.clip(cr)
    c.fillStyle = k1
    c.fill(P('M12 -50C26 -40 28 -24 18 0H50V-50z'))
    for (const x of [-44, -19, 17, 42])
      line(c, `M${bx} ${by}Q${bx + x * 0.72} ${by + 9} ${bx + x * 0.86} ${by + 42}`, k2, 1.5)
    c.restore()
    line(c, cr, k2, 2.5)
    line(c, 'M-27 -29Q-23 -37 -14 -40.6', '#d6a277', 2.6)
    c.beginPath()
    c.ellipse(bx, by - 0.6, 3.4, 2.2, 0, 0, TAU)
    fill(c, 0, k1)
    ink(c, k2, 1.8)
    const peak = [
      'M-22 -18C-15 -23 15 -23 22 -18C23.4 -14 20 -11.4 15 -12.2Q0 -14.6 -15 -12.2C-20 -11.4 -23.4 -14 -22 -18z',
      'M-5 -16C3 -22 24 -23 32.6 -18.4C36 -16 36 -12 32 -11.6C22 -12.6 6 -12 -2 -12C-5 -12.4 -6.4 -14.4 -5 -16z',
      'M12 -17C20 -21.6 31 -20.6 37.6 -14.6C39.6 -12 38 -10 35 -10.4C27 -12.4 19 -12.6 13.4 -12.6C10.4 -13 10 -15.4 12 -17z',
    ][view]
    if (peak) {
      fill(c, P(peak), k1)
      line(c, P(peak), k2, 2.4)
    }
  }

  /** Short curls all over, down to the ears and round the face. */
  function curls(c, s, phi) {
    const H = s.hair,
      HL = s.hairLine,
      all = []
    for (const [el, n] of [
      [-0.8, 9],
      [-0.42, 9],
      [0.02, 9],
      [0.46, 8],
      [0.92, 6],
      [1.4, 3],
    ])
      for (let i = 0; i < n; i++) {
        const az = ((i + (Math.round(el * 10) % 2 ? 0.5 : 0)) / n) * TAU,
          off = Math.abs(Math.atan2(Math.sin(az), Math.cos(az))),
          k = Math.cos(phi + az)
        if (k < -0.16 || (phi > 2 && off < 1)) continue
        if (phi < 2 && ((off < 1.56 && el < 0.3) || (off < 2.05 && el < -0.2))) continue // not over the face, nor the ears
        all.push([
          26.5 * Math.cos(el) * Math.sin(phi + az),
          -12.5 - 25 * Math.sin(el) + 26 * Math.cos(el) * LOOK * k,
          k + el,
        ])
      }
    for (const [x, y] of all.sort((a, b) => a[2] - b[2])) {
      c.beginPath()
      c.arc(x, y, 7.6, 0, TAU)
      fill(c, 0, H)
      ink(c, HL, 1.9)
      line(c, `M${f1(x - 3.6)} ${f1(y + 1)}a3.7 3.7 0 1 1 4.4 2.6a2 2 0 0 1 -1.4 -3`, s.curl, 1.4)
    }
  }

  /** Pushed up off the eyes, on a strap round the head. */
  function goggles(c, s, phi) {
    const [frame, glass] = s.goggles,
      INK = '#3a1c08',
      strap = curve(
        ring(
          phi,
          round([
            [0, 20.6],
            [Math.PI, 23.4],
          ]),
          (az) => -28.6 + 3.6 * (1 - Math.cos(az)),
        ),
      )
    line(c, strap, INK, 4.4 + 4 * fine())
    line(c, strap, '#8a5a34', 4.4)
    for (const az of [-0.42, 0.42].sort((a, b) => Math.cos(phi + a) - Math.cos(phi + b))) {
      const a = phi + az,
        k = Math.cos(a)
      if (k < 0.12) continue
      const x = 24 * Math.sin(a),
        y = -28.4 + 24 * LOOK * k,
        m = Math.max(0.34, k)
      c.beginPath()
      c.ellipse(x, y, 9.2 * m, 8.4, 0, 0, TAU)
      fill(c, 0, frame)
      ink(c, INK, 2.2)
      c.beginPath()
      c.ellipse(x + Math.sin(a) * 1.4, y, 6.2 * m, 5.6, 0, 0, TAU)
      fill(c, 0, glass)
      ink(c, INK, 1.5)
      line(
        c,
        `M${f1(x - 3 * m)} ${f1(y + 0.6)}Q${f1(x - 2.6 * m)} ${f1(y - 2.8)} ${f1(x + 0.6)} ${f1(y - 3.2)}`,
        '#ffffff',
        1.7,
      )
    }
  }

  const HATS = { turban, helmet }
  return {
    /** What hangs from the head, drawn before or behind it as it turns. */
    hangs: (s, at, sway) => (s.hat === 'turban' ? [turbanEnd(s, at, sway)] : []),
    /** What sits on it. */
    head(c, s, view, phi) {
      if (s.style === 'curls') curls(c, s, phi)
      if (s.goggles) goggles(c, s, phi)
      HATS[s.hat]?.(c, s, phi)
      if (s.hat === 'flat') flat(c, s, view)
    },
  }
}
